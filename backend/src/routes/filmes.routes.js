import { Router } from "express";
import { pool } from "../config/database.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        f.id,
        f.titulo,
        f.titulo_original,
        f.sinopse,
        f.data_lancamento,
        f.duracao,
        f.poster_url,
        d.nome AS diretor,

        COALESCE(
          JSON_AGG(DISTINCT g.nome)
            FILTER (WHERE g.id IS NOT NULL),
          '[]'::json
        ) AS generos,

        COALESCE(a.media_avaliacoes, 0) AS media_avaliacoes,
        COALESCE(a.total_avaliacoes, 0) AS total_avaliacoes,

        COALESCE(a.total_avaliacoes, 0) >= 5 AS elegivel_ranking

      FROM filmes AS f

      INNER JOIN diretores AS d
        ON d.id = f.diretor_id

      LEFT JOIN filme_genero AS fg
        ON fg.filme_id = f.id

      LEFT JOIN generos AS g
        ON g.id = fg.genero_id

      LEFT JOIN (
        SELECT
          filme_id,
          ROUND(AVG(nota), 1) AS media_avaliacoes,
          COUNT(*) AS total_avaliacoes
        FROM avaliacoes
        GROUP BY filme_id
      ) AS a
        ON a.filme_id = f.id

      WHERE f.ativo = TRUE

      GROUP BY
        f.id,
        f.titulo,
        f.titulo_original,
        f.sinopse,
        f.data_lancamento,
        f.duracao,
        f.poster_url,
        d.nome,
        a.media_avaliacoes,
        a.total_avaliacoes

      ORDER BY f.titulo ASC;
    `);

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Erro ao buscar filmes:", error.message);

    res.status(500).json({
      message: "Erro interno ao buscar filmes.",
    });
  }
});

router.get("/ranking", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        f.id,
        f.titulo,
        f.poster_url,
        d.nome AS diretor,

        COALESCE(
          JSON_AGG(DISTINCT g.nome)
            FILTER (WHERE g.id IS NOT NULL),
          '[]'::json
        ) AS generos,

        a.media_avaliacoes,
        a.total_avaliacoes

      FROM filmes AS f

      INNER JOIN diretores AS d
        ON d.id = f.diretor_id

      LEFT JOIN filme_genero AS fg
        ON fg.filme_id = f.id

      LEFT JOIN generos AS g
        ON g.id = fg.genero_id

      INNER JOIN (
        SELECT
          filme_id,
          ROUND(AVG(nota), 1) AS media_avaliacoes,
          COUNT(*) AS total_avaliacoes
        FROM avaliacoes
        GROUP BY filme_id
        HAVING COUNT(*) >= 5
      ) AS a
        ON a.filme_id = f.id

      WHERE f.ativo = TRUE

      GROUP BY
        f.id,
        f.titulo,
        f.poster_url,
        d.nome,
        a.media_avaliacoes,
        a.total_avaliacoes

      ORDER BY
        a.media_avaliacoes DESC,
        a.total_avaliacoes DESC,
        f.titulo ASC;
    `);

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Erro ao buscar ranking:", error.message);

    res.status(500).json({
      message: "Erro interno ao buscar ranking.",
    });
  }
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;

  // Valida o identificador recebido
  if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
      message: "Identificador de filme inválido.",
    });
  }

  try {
    const result = await pool.query(
      `
        SELECT
          f.id,
          f.titulo,
          f.titulo_original,
          f.sinopse,
          f.data_lancamento,
          f.duracao,
          f.poster_url,
          d.nome AS diretor,

          COALESCE(
            JSON_AGG(DISTINCT g.nome)
              FILTER (WHERE g.id IS NOT NULL),
            '[]'::json
          ) AS generos,

          COALESCE(a.media_avaliacoes, 0) AS media_avaliacoes,
          COALESCE(a.total_avaliacoes, 0) AS total_avaliacoes,

          COALESCE(a.total_avaliacoes, 0) >= 5
            AS elegivel_ranking

        FROM filmes AS f

        INNER JOIN diretores AS d
          ON d.id = f.diretor_id

        LEFT JOIN filme_genero AS fg
          ON fg.filme_id = f.id

        LEFT JOIN generos AS g
          ON g.id = fg.genero_id

        LEFT JOIN (
          SELECT
            filme_id,
            ROUND(AVG(nota), 1) AS media_avaliacoes,
            COUNT(*) AS total_avaliacoes
          FROM avaliacoes
          GROUP BY filme_id
        ) AS a
          ON a.filme_id = f.id

        WHERE f.id = $1
          AND f.ativo = TRUE

        GROUP BY
          f.id,
          f.titulo,
          f.titulo_original,
          f.sinopse,
          f.data_lancamento,
          f.duracao,
          f.poster_url,
          d.nome,
          a.media_avaliacoes,
          a.total_avaliacoes;
      `,
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Filme não encontrado.",
      });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error("Erro ao buscar detalhes do filme:", error.message);

    res.status(500).json({
      message: "Erro interno ao buscar detalhes do filme.",
    });
  }
});

export default router;
