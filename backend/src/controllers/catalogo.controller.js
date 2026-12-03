import { pool } from "../config/database.js";

export async function listarFilmesAdmin(req, res) {
  try {
    const result = await pool.query(`
        SELECT
            f.id,
            f.diretor_id,
            f.titulo,
            f.titulo_original,
            f.sinopse,
            f.data_lancamento,
            f.duracao,
            f.poster_url,
            f.ativo,
            d.nome AS diretor,
            COALESCE(
                JSON_AGG(
                    JSON_BUILD_OBJECT(
                        'id', g.id,
                        'nome', g.nome
                    )
                ) FILTER (WHERE g.id IS NOT NULL),
                '[]'
            ) AS generos
        FROM filmes AS f
        INNER JOIN diretores AS d
            ON d.id = f.diretor_id
        LEFT JOIN filme_genero AS fg
            ON fg.filme_id = f.id
        LEFT JOIN generos AS g
            ON g.id = fg.genero_id
        GROUP BY f.id, d.nome
        ORDER BY f.titulo ASC;
    `);

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Erro ao listar filmes administrativamente:", error);

    return res.status(500).json({
      message: "Erro interno ao listar filmes.",
    });
  }
}

export async function listarDiretoresAdmin(req, res) {
  try {
    const result = await pool.query(`
      SELECT id, nome, ativo
  FROM diretores
  ORDER BY nome ASC;
    `);

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Erro ao listar diretores:", error);

    return res.status(500).json({
      message: "Erro interno ao listar diretores.",
    });
  }
}

export async function listarGenerosAdmin(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        id,
        nome,
        ativo
      FROM generos
      ORDER BY nome ASC;
    `);

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Erro ao listar gêneros:", error);

    return res.status(500).json({
      message: "Erro interno ao listar gêneros.",
    });
  }
}

export async function listarGeneros(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        id,
        nome
      FROM generos
      WHERE ativo = TRUE
      ORDER BY nome ASC;
    `);

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Erro ao listar gêneros públicos:", error);

    return res.status(500).json({
      message: "Erro interno ao listar gêneros.",
    });
  }
}

export async function cadastrarFilme(req, res) {
  const {
    titulo,
    titulo_original,
    sinopse,
    data_lancamento,
    duracao,
    poster_url,
    diretor_id,
    generos = [],
  } = req.body ?? {};

  // Validação dos campos obrigatórios
  if (
    typeof titulo !== "string" ||
    !titulo.trim() ||
    !data_lancamento ||
    (typeof duracao !== "number" && typeof duracao !== "string") ||
    String(duracao).trim() === "" ||
    !Number.isInteger(Number(duracao)) ||
    Number(duracao) <= 0 ||
    !/^[1-9]\d*$/.test(String(diretor_id))
  ) {
    return res.status(400).json({
      message: "Verifique os campos obrigatórios do filme.",
    });
  }

  // Validação da data
  const dataValida =
    /^\d{4}-\d{2}-\d{2}$/.test(data_lancamento) &&
    !Number.isNaN(Date.parse(`${data_lancamento}T00:00:00Z`)) &&
    new Date(`${data_lancamento}T00:00:00Z`)
      .toISOString()
      .startsWith(data_lancamento);

  if (!dataValida) {
    return res.status(400).json({
      message: "Data de lançamento inválida.",
    });
  }

  // Validação dos gêneros
  if (
    !Array.isArray(generos) ||
    generos.some((id) => !/^[1-9]\d*$/.test(String(id))) ||
    new Set(generos.map(String)).size !== generos.length
  ) {
    return res.status(400).json({
      message: "A lista de gêneros é inválida.",
    });
  }

  let client;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    // Verifica se o diretor existe
    const diretor = await client.query(
      `SELECT id
   FROM diretores
   WHERE id = $1
     AND ativo = TRUE`,
      [diretor_id],
    );

    if (diretor.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "O diretor informado não foi encontrado ou está desativado.",
      });
    }

    // Verifica se todos os gêneros existem e estão ativos
    if (generos.length > 0) {
      const generosAtivos = await client.query(
        `SELECT id
         FROM generos
         WHERE id = ANY($1::bigint[])
           AND ativo = TRUE`,
        [generos],
      );

      if (generosAtivos.rows.length !== generos.length) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          message: "Um ou mais gêneros não existem ou estão desativados.",
        });
      }
    }

    // Validação dos campos opcionais
    const opcionais = [titulo_original, sinopse, poster_url];

    if (
      opcionais.some(
        (valor) =>
          valor !== undefined && valor !== null && typeof valor !== "string",
      )
    ) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "Os campos opcionais devem ser textos ou nulos.",
      });
    }

    // Insere o filme
    const filme = await client.query(
      `INSERT INTO filmes (
        diretor_id,
        titulo,
        titulo_original,
        sinopse,
        data_lancamento,
        duracao,
        poster_url
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        diretor_id,
        titulo.trim(),
        titulo_original?.trim() || null,
        sinopse?.trim() || null,
        data_lancamento,
        Number(duracao),
        poster_url?.trim() || null,
      ],
    );

    const novoFilme = filme.rows[0];

    // Associa os gêneros ao filme
    for (const generoId of generos) {
      await client.query(
        `INSERT INTO filme_genero (filme_id, genero_id)
         VALUES ($1, $2)`,
        [novoFilme.id, generoId],
      );
    }

    await client.query("COMMIT");

    return res.status(201).json({
      message: "Filme cadastrado com sucesso.",
      filme: novoFilme,
      generos,
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Erro ao reverter cadastro do filme:", rollbackError);
      }
    }

    console.error("Erro ao cadastrar filme:", error);

    return res.status(500).json({
      message: "Erro interno ao cadastrar filme.",
    });
  } finally {
    client?.release();
  }
}

export async function atualizarFilme(req, res) {
  const { id } = req.params;

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      message: "Identificador de filme inválido.",
    });
  }

  const {
    titulo,
    titulo_original,
    sinopse,
    data_lancamento,
    duracao,
    poster_url,
    diretor_id,
    generos,
  } = req.body ?? {};

  // Validação dos campos obrigatórios
  if (
    typeof titulo !== "string" ||
    !titulo.trim() ||
    typeof data_lancamento !== "string" ||
    (typeof duracao !== "number" && typeof duracao !== "string") ||
    String(duracao).trim() === "" ||
    !Number.isInteger(Number(duracao)) ||
    Number(duracao) <= 0 ||
    !/^[1-9]\d*$/.test(String(diretor_id))
  ) {
    return res.status(400).json({
      message: "Verifique os campos obrigatórios do filme.",
    });
  }

  // Validação da data
  const dataValida =
    /^\d{4}-\d{2}-\d{2}$/.test(data_lancamento) &&
    !Number.isNaN(Date.parse(`${data_lancamento}T00:00:00Z`)) &&
    new Date(`${data_lancamento}T00:00:00Z`)
      .toISOString()
      .startsWith(data_lancamento);

  if (!dataValida) {
    return res.status(400).json({
      message: "Data de lançamento inválida.",
    });
  }

  // Validação dos campos opcionais
  const opcionais = [titulo_original, sinopse, poster_url];

  if (
    opcionais.some(
      (valor) =>
        valor !== undefined && valor !== null && typeof valor !== "string",
    )
  ) {
    return res.status(400).json({
      message: "Os campos opcionais devem ser textos ou nulos.",
    });
  }

  // Validação dos gêneros
  if (
    !Array.isArray(generos) ||
    generos.some((generoId) => !/^[1-9]\d*$/.test(String(generoId))) ||
    new Set(generos.map(String)).size !== generos.length
  ) {
    return res.status(400).json({
      message: "A lista de gêneros é inválida.",
    });
  }

  let client;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    // Verifica se o filme existe e bloqueia sua edição simultânea
    const filmeExistente = await client.query(
      `SELECT id
       FROM filmes
       WHERE id = $1
       FOR UPDATE`,
      [id],
    );

    if (filmeExistente.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        message: "Filme não encontrado.",
      });
    }

    // Verifica se o diretor existe
    const diretor = await client.query(
      `SELECT id
   FROM diretores
   WHERE id = $1
     AND ativo = TRUE`,
      [diretor_id],
    );

    if (diretor.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "O diretor informado não foi encontrado ou está desativado.",
      });
    }

    // Verifica se todos os gêneros existem e estão ativos
    if (generos.length > 0) {
      const generosAtivos = await client.query(
        `SELECT id
         FROM generos
         WHERE id = ANY($1::bigint[])
           AND ativo = TRUE`,
        [generos],
      );

      if (generosAtivos.rows.length !== generos.length) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          message: "Um ou mais gêneros não existem ou estão desativados.",
        });
      }
    }

    // Atualiza os dados do filme
    const resultado = await client.query(
      `UPDATE filmes
       SET
         diretor_id = $1,
         titulo = $2,
         titulo_original = $3,
         sinopse = $4,
         data_lancamento = $5,
         duracao = $6,
         poster_url = $7,
         atualizado_em = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING *`,
      [
        diretor_id,
        titulo.trim(),
        titulo_original?.trim() || null,
        sinopse?.trim() || null,
        data_lancamento,
        Number(duracao),
        poster_url?.trim() || null,
        id,
      ],
    );

    // Substitui as associações anteriores de gêneros
    await client.query("DELETE FROM filme_genero WHERE filme_id = $1", [id]);

    for (const generoId of generos) {
      await client.query(
        `INSERT INTO filme_genero (filme_id, genero_id)
         VALUES ($1, $2)`,
        [id, generoId],
      );
    }

    await client.query("COMMIT");

    return res.status(200).json({
      message: "Filme atualizado com sucesso.",
      filme: resultado.rows[0],
      generos,
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Erro ao reverter atualização do filme:", rollbackError);
      }
    }

    console.error("Erro ao atualizar filme:", error);

    return res.status(500).json({
      message: "Erro interno ao atualizar filme.",
    });
  } finally {
    client?.release();
  }
}

export async function alterarStatusFilme(req, res) {
  const { id } = req.params;
  const { ativo } = req.body ?? {};

  // Valida o identificador
  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      message: "Identificador de filme inválido.",
    });
  }

  // Valida o status
  if (typeof ativo !== "boolean") {
    return res.status(400).json({
      message: "O campo ativo deve ser true ou false.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE filmes
       SET
         ativo = $1,
         atualizado_em = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, titulo, ativo, atualizado_em`,
      [ativo, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Filme não encontrado.",
      });
    }

    return res.status(200).json({
      message: ativo
        ? "Filme reativado com sucesso."
        : "Filme desativado com sucesso.",
      filme: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao alterar status do filme:", error);

    return res.status(500).json({
      message: "Erro interno ao alterar status do filme.",
    });
  }
}

export async function cadastrarDiretor(req, res) {
  const { nome } = req.body ?? {};

  if (typeof nome !== "string" || !nome.trim()) {
    return res.status(400).json({
      message: "O nome do diretor é obrigatório.",
    });
  }

  if (nome.trim().length > 150) {
    return res.status(400).json({
      message: "O nome do diretor deve ter no máximo 150 caracteres.",
    });
  }

  try {
    const existente = await pool.query(
      `SELECT id, ativo
   FROM diretores
   WHERE LOWER(nome) = LOWER($1)`,
      [nome.trim()],
    );

    if (existente.rows.length > 0) {
      return res.status(409).json({
        message: existente.rows[0].ativo
          ? "Este diretor já está cadastrado."
          : "Este diretor já existe, mas está desativado. Reative-o em vez de cadastrá-lo novamente.",
      });
    }

    const result = await pool.query(
      `INSERT INTO diretores (nome)
       VALUES ($1)
       RETURNING id, nome`,
      [nome.trim()],
    );

    return res.status(201).json({
      message: "Diretor cadastrado com sucesso.",
      diretor: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Este diretor já está cadastrado.",
      });
    }

    console.error("Erro ao cadastrar diretor:", error);

    return res.status(500).json({
      message: "Erro interno ao cadastrar diretor.",
    });
  }
}

export async function atualizarDiretor(req, res) {
  const { id } = req.params;
  const { nome } = req.body ?? {};

  if (!/^\d+$/.test(id) || Number(id) <= 0) {
    return res.status(400).json({
      message: "ID do diretor inválido.",
    });
  }

  if (typeof nome !== "string" || !nome.trim()) {
    return res.status(400).json({
      message: "O nome do diretor é obrigatório.",
    });
  }

  if (nome.trim().length > 150) {
    return res.status(400).json({
      message: "O nome do diretor deve ter no máximo 150 caracteres.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE diretores
       SET nome = $1
       WHERE id = $2
       RETURNING id, nome, ativo`,
      [nome.trim(), id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Diretor não encontrado.",
      });
    }

    return res.status(200).json({
      message: "Diretor atualizado com sucesso.",
      diretor: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Já existe um diretor cadastrado com este nome.",
      });
    }

    console.error("Erro ao atualizar diretor:", error);

    return res.status(500).json({
      message: "Erro interno ao atualizar diretor.",
    });
  }
}

export async function alterarStatusDiretor(req, res) {
  const { id } = req.params;
  const { ativo } = req.body ?? {};

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      message: "Identificador de diretor inválido.",
    });
  }

  if (typeof ativo !== "boolean") {
    return res.status(400).json({
      message: "O campo ativo deve ser true ou false.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE diretores
       SET ativo = $1
       WHERE id = $2
       RETURNING id, nome, ativo`,
      [ativo, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Diretor não encontrado.",
      });
    }

    return res.status(200).json({
      message: ativo
        ? "Diretor reativado com sucesso."
        : "Diretor desativado com sucesso.",
      diretor: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao alterar status do diretor:", error);

    return res.status(500).json({
      message: "Erro interno ao alterar status do diretor.",
    });
  }
}

export async function cadastrarGenero(req, res) {
  const { nome } = req.body ?? {};

  if (typeof nome !== "string" || !nome.trim()) {
    return res.status(400).json({
      message: "O nome do gênero é obrigatório.",
    });
  }

  if (nome.trim().length > 50) {
    return res.status(400).json({
      message: "O nome do gênero deve ter no máximo 50 caracteres.",
    });
  }

  try {
    const existente = await pool.query(
      `SELECT id, ativo
       FROM generos
       WHERE LOWER(nome) = LOWER($1)`,
      [nome.trim()],
    );

    if (existente.rows.length > 0) {
      return res.status(409).json({
        message: existente.rows[0].ativo
          ? "Este gênero já está cadastrado."
          : "Este gênero já existe, mas está desativado. Reative-o em vez de cadastrá-lo novamente.",
      });
    }

    const result = await pool.query(
      `INSERT INTO generos (nome)
       VALUES ($1)
       RETURNING id, nome, ativo`,
      [nome.trim()],
    );

    return res.status(201).json({
      message: "Gênero cadastrado com sucesso.",
      genero: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Este gênero já está cadastrado.",
      });
    }

    console.error("Erro ao cadastrar gênero:", error);

    return res.status(500).json({
      message: "Erro interno ao cadastrar gênero.",
    });
  }
}

export async function atualizarGenero(req, res) {
  const { id } = req.params;
  const { nome } = req.body ?? {};

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      message: "Identificador de gênero inválido.",
    });
  }

  if (typeof nome !== "string" || !nome.trim()) {
    return res.status(400).json({
      message: "O nome do gênero é obrigatório.",
    });
  }

  if (nome.trim().length > 50) {
    return res.status(400).json({
      message: "O nome do gênero deve ter no máximo 50 caracteres.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE generos
       SET
         nome = $1,
         atualizado_em = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, nome, ativo, atualizado_em`,
      [nome.trim(), id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Gênero não encontrado.",
      });
    }

    return res.status(200).json({
      message: "Gênero atualizado com sucesso.",
      genero: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Já existe um gênero com esse nome.",
      });
    }

    console.error("Erro ao atualizar gênero:", error);

    return res.status(500).json({
      message: "Erro interno ao atualizar gênero.",
    });
  }
}

export async function alterarStatusGenero(req, res) {
  const { id } = req.params;
  const { ativo } = req.body ?? {};

  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      message: "Identificador de gênero inválido.",
    });
  }

  if (typeof ativo !== "boolean") {
    return res.status(400).json({
      message: "O campo ativo deve ser true ou false.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE generos
       SET
         ativo = $1,
         atualizado_em = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, nome, ativo, atualizado_em`,
      [ativo, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Gênero não encontrado.",
      });
    }

    return res.status(200).json({
      message: ativo
        ? "Gênero reativado com sucesso."
        : "Gênero desativado com sucesso.",
      genero: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao alterar status do gênero:", error);

    return res.status(500).json({
      message: "Erro interno ao alterar status do gênero.",
    });
  }
}
