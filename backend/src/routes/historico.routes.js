import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";

const router = Router();

// Consultar histórico do usuário autenticado
router.get("/", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;

    const result = await pool.query(
      `
        SELECT
          h.id,
          h.filme_id,
          h.assistido_em,
          f.titulo,
          f.data_lancamento,
          f.poster_url,
          d.nome AS diretor
        FROM historico_filmes h
        INNER JOIN filmes f ON f.id = h.filme_id
        INNER JOIN diretores d ON d.id = f.diretor_id
        WHERE h.usuario_id = $1
        ORDER BY h.assistido_em DESC;
      `,
      [usuarioId],
    );

    return res.status(200).json({
      historico: result.rows,
    });
  } catch (error) {
    console.error("Erro ao consultar histórico:", error);

    return res.status(500).json({
      message: "Não foi possível consultar seu histórico.",
    });
  }
});

// Registrar filme assistido ou atualizar a data do registro
router.post("/", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;
    const { filme_id } = req.body;

    // Validar o identificador do filme
    const filmeIdNormalizado = String(filme_id ?? "");

    if (!/^[1-9]\d*$/.test(filmeIdNormalizado)) {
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
      [filmeIdNormalizado],
    );

    if (filme.rowCount === 0) {
      return res.status(404).json({
        message: "Filme não encontrado ou inativo.",
      });
    }

    // Registrar ou atualizar a data de visualização
    const result = await pool.query(
      `
        INSERT INTO historico_filmes (
          usuario_id,
          filme_id,
          assistido_em
        )
        VALUES ($1, $2, CURRENT_TIMESTAMP)
        ON CONFLICT (usuario_id, filme_id)
        DO UPDATE SET
          assistido_em = CURRENT_TIMESTAMP
        RETURNING *;
      `,
      [usuarioId, filmeIdNormalizado],
    );

    return res.status(200).json({
      message: "Histórico atualizado com sucesso.",
      registro: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao registrar filme no histórico:", error);

    return res.status(500).json({
      message: "Não foi possível registrar o filme no histórico.",
    });
  }
});

// Remover filme do histórico do usuário autenticado
router.delete("/:filmeId", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;
    const { filmeId } = req.params;

    // Validar o identificador do filme
    if (!/^[1-9]\d*$/.test(filmeId)) {
      return res.status(400).json({
        message: "Identificador de filme inválido.",
      });
    }

    const result = await pool.query(
      `
        DELETE FROM historico_filmes
        WHERE filme_id = $1
          AND usuario_id = $2
        RETURNING id, filme_id, assistido_em;
      `,
      [filmeId, usuarioId],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Filme não encontrado no seu histórico.",
      });
    }

    return res.status(200).json({
      message: "Filme removido do histórico com sucesso.",
      registro: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao remover filme do histórico:", error);

    return res.status(500).json({
      message: "Não foi possível remover o filme do histórico.",
    });
  }
});

export default router;
