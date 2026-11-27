import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";

const router = Router();

// Registrar ou atualizar uma avaliação

// Consultar avaliações do usuário autenticado
router.get("/minhas", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;

    const result = await pool.query(
      `
        SELECT
          a.id,
          a.filme_id,
          a.nota,
          a.comentario,
          a.criado_em,
          a.atualizado_em,
          f.titulo,
          f.titulo_original,
          f.data_lancamento,
          f.poster_url
        FROM avaliacoes a
        INNER JOIN filmes f
          ON f.id = a.filme_id
        WHERE a.usuario_id = $1
        ORDER BY a.atualizado_em DESC;
      `,
      [usuarioId],
    );

    return res.status(200).json({
      avaliacoes: result.rows,
    });
  } catch (error) {
    console.error("Erro ao consultar avaliações:", error);

    return res.status(500).json({
      message: "Não foi possível consultar suas avaliações.",
    });
  }
});

// Consultar avaliações de um filme
router.get("/filme/:filmeId", async (req, res) => {
  try {
    const { filmeId } = req.params;

    // Validar o identificador
    if (!/^[1-9]\d*$/.test(filmeId)) {
      return res.status(400).json({
        message: "Identificador de filme inválido.",
      });
    }

    // Verificar se o filme existe e está ativo
    const filme = await pool.query(
      `
        SELECT id
        FROM filmes
        WHERE id = $1 AND ativo = TRUE;
      `,
      [filmeId],
    );

    if (filme.rowCount === 0) {
      return res.status(404).json({
        message: "Filme não encontrado ou inativo.",
      });
    }

    // Consultar avaliações e nomes dos usuários
    const result = await pool.query(
      `
        SELECT
          a.id,
          a.nota,
          a.comentario,
          a.criado_em,
          a.atualizado_em,
          u.nome AS usuario_nome
        FROM avaliacoes a
        INNER JOIN usuarios u
          ON u.id = a.usuario_id
        WHERE a.filme_id = $1
          AND u.ativo = TRUE
        ORDER BY a.atualizado_em DESC;
      `,
      [filmeId],
    );

    return res.status(200).json({
      filme_id: filmeId,
      total_avaliacoes: result.rows.length,
      avaliacoes: result.rows,
    });
  } catch (error) {
    console.error("Erro ao consultar avaliações do filme:", error);

    return res.status(500).json({
      message: "Não foi possível consultar as avaliações do filme.",
    });
  }
});

router.post("/", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;
    const { filme_id, nota, comentario } = req.body;

    // Validar o identificador do filme
    const filmeIdNormalizado = String(filme_id ?? "");

    if (!/^[1-9]\d*$/.test(filmeIdNormalizado)) {
      return res.status(400).json({
        message: "Identificador de filme inválido.",
      });
    }

    // Validar a nota
    const notaNormalizada = Number(nota);

    if (
      !Number.isFinite(notaNormalizada) ||
      notaNormalizada < 0.5 ||
      notaNormalizada > 5 ||
      !Number.isInteger(notaNormalizada * 2)
    ) {
      return res.status(400).json({
        message: "A nota deve estar entre 0,5 e 5,0, em intervalos de 0,5.",
      });
    }

    // Validar o comentário
    if (
      comentario !== undefined &&
      comentario !== null &&
      typeof comentario !== "string"
    ) {
      return res.status(400).json({
        message: "O comentário deve ser um texto válido.",
      });
    }

    const comentarioNormalizado = comentario?.trim() || null;

    if (comentarioNormalizado?.length > 1000) {
      return res.status(400).json({
        message: "O comentário deve ter no máximo 1000 caracteres.",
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

    // Inserir ou atualizar a avaliação
    const result = await pool.query(
      `
        INSERT INTO avaliacoes (
          usuario_id,
          filme_id,
          nota,
          comentario
        )
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (usuario_id, filme_id)
        DO UPDATE SET
          nota = EXCLUDED.nota,
          comentario = EXCLUDED.comentario
        RETURNING *;
      `,
      [usuarioId, filmeIdNormalizado, notaNormalizada, comentarioNormalizado],
    );

    return res.status(200).json({
      message: "Avaliação registrada com sucesso.",
      avaliacao: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao registrar avaliação:", error);

    return res.status(500).json({
      message: "Não foi possível registrar a avaliação.",
    });
  }
});

export default router;
