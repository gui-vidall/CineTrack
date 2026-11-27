import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";

const router = Router();

// Consultar listas do usuário autenticado
router.get("/", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;

    const result = await pool.query(
      `
        SELECT
          l.id,
          l.nome,
          l.descricao,
          l.criada_em,
          l.atualizada_em,
          COUNT(lf.id)::INTEGER AS total_filmes
        FROM listas l
        LEFT JOIN lista_filmes lf
          ON lf.lista_id = l.id
        WHERE l.usuario_id = $1
        GROUP BY l.id
        ORDER BY l.atualizada_em DESC;
      `,
      [usuarioId],
    );

    return res.status(200).json({
      listas: result.rows,
    });
  } catch (error) {
    console.error("Erro ao consultar listas:", error);

    return res.status(500).json({
      message: "Não foi possível consultar suas listas.",
    });
  }
});

// Consultar filmes de uma lista específica
router.get("/:id/filmes", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioId = req.user.id;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        message: "Identificador de lista inválido.",
      });
    }

    // Verificar se a lista pertence ao usuário
    const lista = await pool.query(
      `
        SELECT id
        FROM listas
        WHERE id = $1 AND usuario_id = $2;
      `,
      [id, usuarioId],
    );

    if (lista.rowCount === 0) {
      return res.status(404).json({
        message: "Lista não encontrada.",
      });
    }

    // Consultar os filmes associados à lista
    const result = await pool.query(
      `
        SELECT
          f.id,
          f.titulo,
          f.data_lancamento,
          f.poster_url,
          lf.adicionado_em
        FROM lista_filmes lf
        INNER JOIN filmes f
          ON f.id = lf.filme_id
        WHERE lf.lista_id = $1
          AND f.ativo = TRUE
        ORDER BY lf.adicionado_em DESC;
      `,
      [id],
    );

    return res.status(200).json({
      filmes: result.rows,
    });
  } catch (error) {
    console.error("Erro ao consultar filmes da lista:", error);

    return res.status(500).json({
      message: "Não foi possível consultar os filmes da lista.",
    });
  }
});

// Adicionar um filme a uma lista
router.post("/:id/filmes", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { filme_id } = req.body;
    const usuarioId = req.user.id;

    const filmeIdNormalizado = String(filme_id ?? "");

    // Validar o identificador da lista
    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        message: "Identificador de lista inválido.",
      });
    }

    // Validar o identificador do filme
    if (!/^[1-9]\d*$/.test(filmeIdNormalizado)) {
      return res.status(400).json({
        message: "Identificador de filme inválido.",
      });
    }

    // Verificar se a lista pertence ao usuário
    const lista = await pool.query(
      `
        SELECT id
        FROM listas
        WHERE id = $1 AND usuario_id = $2;
      `,
      [id, usuarioId],
    );

    if (lista.rowCount === 0) {
      return res.status(404).json({
        message: "Lista não encontrada.",
      });
    }

    // Verificar se o filme existe e está ativo
    const filme = await pool.query(
      `
        SELECT id
        FROM filmes
        WHERE id = $1 AND ativo = TRUE;
      `,
      [filmeIdNormalizado],
    );

    if (filme.rowCount === 0) {
      return res.status(404).json({
        message: "Filme não encontrado ou inativo.",
      });
    }

    // Adicionar o filme à lista
    const result = await pool.query(
      `
        INSERT INTO lista_filmes (lista_id, filme_id)
        VALUES ($1, $2)
        RETURNING lista_id, filme_id;
      `,
      [id, filmeIdNormalizado],
    );

    return res.status(201).json({
      message: "Filme adicionado à lista com sucesso.",
      filme: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Este filme já está presente na lista.",
      });
    }

    console.error("Erro ao adicionar filme à lista:", error);

    return res.status(500).json({
      message: "Não foi possível adicionar o filme à lista.",
    });
  }
});

// Remover um filme de uma lista
router.delete("/:id/filmes/:filmeId", authenticateToken, async (req, res) => {
  try {
    const { id, filmeId } = req.params;
    const usuarioId = req.user.id;

    const filmeIdNormalizado = String(filmeId ?? "");

    // Validar os identificadores
    if (!/^[1-9]\d*$/.test(id) || !/^[1-9]\d*$/.test(filmeIdNormalizado)) {
      return res.status(400).json({
        message: "Identificador de lista ou filme inválido.",
      });
    }

    // Verificar se a lista pertence ao usuário
    const lista = await pool.query(
      `
        SELECT id
        FROM listas
        WHERE id = $1 AND usuario_id = $2;
      `,
      [id, usuarioId],
    );

    if (lista.rowCount === 0) {
      return res.status(404).json({
        message: "Lista não encontrada.",
      });
    }

    // Remover o relacionamento entre lista e filme
    const result = await pool.query(
      `
        DELETE FROM lista_filmes
        WHERE lista_id = $1
          AND filme_id = $2
        RETURNING lista_id, filme_id;
      `,
      [id, filmeIdNormalizado],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Este filme não está presente na lista.",
      });
    }

    return res.status(200).json({
      message: "Filme removido da lista com sucesso.",
      filme: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao remover filme da lista:", error);

    return res.status(500).json({
      message: "Não foi possível remover o filme da lista.",
    });
  }
});

// Criar uma nova lista
router.post("/", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;
    const { nome, descricao } = req.body;

    // Validar o nome
    if (typeof nome !== "string" || !nome.trim()) {
      return res.status(400).json({
        message: "O nome da lista é obrigatório.",
      });
    }

    // Validar a descrição
    if (
      descricao !== undefined &&
      descricao !== null &&
      typeof descricao !== "string"
    ) {
      return res.status(400).json({
        message: "A descrição deve ser um texto válido.",
      });
    }

    const nomeNormalizado = nome.trim();
    const descricaoNormalizada = descricao?.trim() || null;

    const result = await pool.query(
      `
        INSERT INTO listas (usuario_id, nome, descricao)
        VALUES ($1, $2, $3)
        RETURNING
          id,
          nome,
          descricao,
          criada_em,
          atualizada_em;
      `,
      [usuarioId, nomeNormalizado, descricaoNormalizada],
    );

    return res.status(201).json({
      message: "Lista criada com sucesso.",
      lista: {
        ...result.rows[0],
        total_filmes: 0,
      },
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Você já possui uma lista com esse nome.",
      });
    }

    if (error.code === "22001") {
      return res.status(400).json({
        message: "Um dos campos ultrapassou o limite de caracteres permitido.",
      });
    }

    console.error("Erro ao criar lista:", error);

    return res.status(500).json({
      message: "Não foi possível criar a lista.",
    });
  }
});

// Editar uma lista existente
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioId = req.user.id;
    const { nome, descricao } = req.body;

    // Validar o identificador
    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        message: "Identificador de lista inválido.",
      });
    }

    // Validar o nome
    if (typeof nome !== "string" || !nome.trim()) {
      return res.status(400).json({
        message: "O nome da lista é obrigatório.",
      });
    }

    // Validar a descrição
    if (
      descricao !== undefined &&
      descricao !== null &&
      typeof descricao !== "string"
    ) {
      return res.status(400).json({
        message: "A descrição deve ser um texto válido.",
      });
    }

    const nomeNormalizado = nome.trim();
    const descricaoNormalizada = descricao?.trim() || null;

    const result = await pool.query(
      `
        UPDATE listas
        SET
          nome = $1,
          descricao = $2
        WHERE id = $3
          AND usuario_id = $4
        RETURNING
          id,
          nome,
          descricao,
          criada_em,
          atualizada_em;
      `,
      [nomeNormalizado, descricaoNormalizada, id, usuarioId],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Lista não encontrada.",
      });
    }

    return res.status(200).json({
      message: "Lista atualizada com sucesso.",
      lista: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Você já possui uma lista com esse nome.",
      });
    }

    if (error.code === "22001") {
      return res.status(400).json({
        message: "Um dos campos ultrapassou o limite de caracteres permitido.",
      });
    }

    console.error("Erro ao atualizar lista:", error);

    return res.status(500).json({
      message: "Não foi possível atualizar a lista.",
    });
  }
});

// Excluir uma lista existente
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const usuarioId = req.user.id;

    // Validar o identificador
    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        message: "Identificador de lista inválido.",
      });
    }

    const result = await pool.query(
      `
        DELETE FROM listas
        WHERE id = $1
          AND usuario_id = $2
        RETURNING id, nome;
      `,
      [id, usuarioId],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Lista não encontrada.",
      });
    }

    return res.status(200).json({
      message: "Lista excluída com sucesso.",
      lista: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao excluir lista:", error);

    return res.status(500).json({
      message: "Não foi possível excluir a lista.",
    });
  }
});

export default router;
