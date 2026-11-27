import { Router } from "express";
import { pool } from "../config/database.js";
import { authenticateToken } from "../middlewares/auth.middleware.js";

const router = Router();

// Consultar favoritos do usuário autenticado
router.get("/", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;

    const result = await pool.query(
      `
        SELECT
          f.id AS filme_id,
          f.titulo,
          f.data_lancamento,
          f.poster_url,
          d.nome AS diretor
        FROM favoritos fav
        INNER JOIN filmes f ON f.id = fav.filme_id
        INNER JOIN diretores d ON d.id = f.diretor_id
        WHERE fav.usuario_id = $1
          AND f.ativo = TRUE
        ORDER BY f.titulo ASC;
      `,
      [usuarioId],
    );

    return res.status(200).json({
      favoritos: result.rows,
    });
  } catch (error) {
    console.error("Erro ao consultar favoritos:", error);

    return res.status(500).json({
      message: "Não foi possível consultar seus favoritos.",
    });
  }
});

// Adicionar filme aos favoritos
router.post("/", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;
    const { filme_id } = req.body;

    const filmeIdNormalizado = String(filme_id ?? "");

    if (!/^[1-9]\d*$/.test(filmeIdNormalizado)) {
      return res.status(400).json({
        message: "Identificador de filme inválido.",
      });
    }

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

    const result = await pool.query(
      `
        INSERT INTO favoritos (usuario_id, filme_id)
        VALUES ($1, $2)
        ON CONFLICT (usuario_id, filme_id)
        DO NOTHING
        RETURNING *;
      `,
      [usuarioId, filmeIdNormalizado],
    );

    return res.status(200).json({
      message:
        result.rowCount > 0
          ? "Filme adicionado aos favoritos."
          : "Este filme já está nos seus favoritos.",
      favorito: result.rows[0] || null,
    });
  } catch (error) {
    console.error("Erro ao adicionar favorito:", error);

    return res.status(500).json({
      message: "Não foi possível adicionar o filme aos favoritos.",
    });
  }
});

// Remover filme dos favoritos
router.delete("/:filmeId", authenticateToken, async (req, res) => {
  try {
    const usuarioId = req.user.id;
    const { filmeId } = req.params;

    if (!/^[1-9]\d*$/.test(filmeId)) {
      return res.status(400).json({
        message: "Identificador de filme inválido.",
      });
    }

    const result = await pool.query(
      `
        DELETE FROM favoritos
        WHERE filme_id = $1
          AND usuario_id = $2
        RETURNING *;
      `,
      [filmeId, usuarioId],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Filme não encontrado nos seus favoritos.",
      });
    }

    return res.status(200).json({
      message: "Filme removido dos favoritos.",
      favorito: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao remover favorito:", error);

    return res.status(500).json({
      message: "Não foi possível remover o filme dos favoritos.",
    });
  }
});

export default router;
