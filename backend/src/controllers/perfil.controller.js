import { pool } from "../config/database.js";
import bcrypt from "bcrypt";

export async function getProfile(req, res) {
  try {
    const usuarioId = req.user.id;

    const result = await pool.query(
      `SELECT
        id,
        nome,
        email,
        perfil,
        avatar_url,
        criado_em
      FROM usuarios
      WHERE id = $1
        AND ativo = TRUE`,
      [usuarioId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Usuário não encontrado.",
      });
    }

    return res.status(200).json({
      usuario: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao consultar perfil:", error);

    return res.status(500).json({
      message: "Erro interno ao consultar perfil.",
    });
  }
}

export async function updateProfile(req, res) {
  try {
    const usuarioId = req.user.id;
    const { nome, email, avatar_url } = req.body ?? {};

    // 1. Validar campos obrigatórios
    if (
      typeof nome !== "string" ||
      typeof email !== "string" ||
      !nome.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        message: "Nome e e-mail são obrigatórios.",
      });
    }

    // 2. Normalizar os dados
    const nomeNormalizado = nome.trim();
    const emailNormalizado = email.trim().toLowerCase();

    // 3. Validar nome e e-mail
    if (nomeNormalizado.length > 100) {
      return res.status(400).json({
        message: "O nome deve ter no máximo 100 caracteres.",
      });
    }

    if (
      emailNormalizado.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)
    ) {
      return res.status(400).json({
        message: "Informe um endereço de e-mail válido.",
      });
    }

    // 4. Validar avatar
    let avatarNormalizado;

    if (avatar_url !== undefined && avatar_url !== null) {
      if (typeof avatar_url !== "string") {
        return res.status(400).json({
          message: "O endereço do avatar é inválido.",
        });
      }

      avatarNormalizado = avatar_url.trim() || null;

      if (avatarNormalizado && avatarNormalizado.length > 500) {
        return res.status(400).json({
          message: "O endereço do avatar deve ter no máximo 500 caracteres.",
        });
      }

      if (avatarNormalizado) {
        try {
          const url = new URL(avatarNormalizado);

          if (!["http:", "https:"].includes(url.protocol)) {
            throw new Error("Protocolo inválido");
          }
        } catch {
          return res.status(400).json({
            message: "Informe uma URL válida para o avatar.",
          });
        }
      }
    }

    // 5. Atualizar os dados do usuário
    const result = await pool.query(
      `UPDATE usuarios
   SET nome = $1,
       email = $2,
       avatar_url = CASE
         WHEN $4 = TRUE THEN $3
         ELSE avatar_url
       END
   WHERE id = $5
     AND ativo = TRUE
   RETURNING id, nome, email, perfil, avatar_url, criado_em`,
      [
        nomeNormalizado,
        emailNormalizado,
        avatarNormalizado,
        avatar_url !== undefined,
        usuarioId,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Usuário não encontrado.",
      });
    }

    return res.status(200).json({
      message: "Perfil atualizado com sucesso!",
      usuario: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Este e-mail já está sendo utilizado por outra conta.",
      });
    }

    console.error("Erro ao atualizar perfil:", error);

    return res.status(500).json({
      message: "Erro interno ao atualizar perfil.",
    });
  }
}

export async function changePassword(req, res) {
  try {
    const usuarioId = req.user.id;
    const { senha_atual, nova_senha, confirmar_senha } = req.body ?? {};

    // 1. Validar campos obrigatórios
    if (
      typeof senha_atual !== "string" ||
      typeof nova_senha !== "string" ||
      typeof confirmar_senha !== "string" ||
      !senha_atual ||
      !nova_senha ||
      !confirmar_senha ||
      Buffer.byteLength(senha_atual, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Todos os campos são obrigatórios.",
      });
    }

    // 2. Validar a nova senha
    if (nova_senha.length < 8) {
      return res.status(400).json({
        message: "A nova senha deve ter pelo menos 8 caracteres.",
      });
    }

    if (Buffer.byteLength(nova_senha, "utf8") > 72) {
      return res.status(400).json({
        message: "A nova senha excede o limite permitido.",
      });
    }

    // 3. Confirmar a nova senha
    if (nova_senha !== confirmar_senha) {
      return res.status(400).json({
        message: "A confirmação da nova senha não corresponde.",
      });
    }

    // 4. Buscar o hash da senha atual
    const result = await pool.query(
      `SELECT senha_hash
       FROM usuarios
       WHERE id = $1
         AND ativo = TRUE`,
      [usuarioId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Usuário não encontrado.",
      });
    }

    // 5. Verificar a senha atual
    const senhaValida = await bcrypt.compare(
      senha_atual,
      result.rows[0].senha_hash,
    );

    if (!senhaValida) {
      return res.status(400).json({
        message: "A senha atual está incorreta.",
      });
    }

    // 6. Impedir reutilização da senha atual
    const mesmaSenha = await bcrypt.compare(
      nova_senha,
      result.rows[0].senha_hash,
    );

    if (mesmaSenha) {
      return res.status(400).json({
        message: "A nova senha deve ser diferente da atual.",
      });
    }

    // 7. Gerar novo hash
    const novoHash = await bcrypt.hash(nova_senha, 10);

    // 8. Atualizar a senha no banco
    const updateResult = await pool.query(
      `UPDATE usuarios
   SET senha_hash = $1,
       token_version = token_version + 1
   WHERE id = $2
     AND ativo = TRUE
   RETURNING id`,
      [novoHash, usuarioId],
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json({
        message: "Usuário não encontrado ou conta desativada.",
      });
    }

    return res.status(200).json({
      message: "Senha alterada com sucesso!",
    });
  } catch (error) {
    console.error("Erro ao alterar senha:", error);

    return res.status(500).json({
      message: "Erro interno ao alterar senha.",
    });
  }
}

export async function getProfileStats(req, res) {
  try {
    const usuarioId = req.user.id;

    const result = await pool.query(
      `SELECT
  (SELECT COUNT(*)
   FROM avaliacoes AS a
   INNER JOIN filmes AS f ON f.id = a.filme_id
   WHERE a.usuario_id = $1
     AND f.ativo = TRUE) AS avaliacoes,

  (SELECT COUNT(*)
   FROM favoritos AS fav
   INNER JOIN filmes AS f ON f.id = fav.filme_id
   WHERE fav.usuario_id = $1
     AND f.ativo = TRUE) AS favoritos,

  (SELECT COUNT(*)
   FROM historico_filmes AS h
   INNER JOIN filmes AS f ON f.id = h.filme_id
   WHERE h.usuario_id = $1
     AND f.ativo = TRUE) AS historico,

  (SELECT COUNT(*)
   FROM listas
   WHERE usuario_id = $1) AS listas`,
      [usuarioId],
    );

    return res.status(200).json({
      estatisticas: result.rows[0],
    });
  } catch (error) {
    console.error("Erro ao consultar estatísticas:", error);

    return res.status(500).json({
      message: "Erro interno ao consultar estatísticas.",
    });
  }
}

export async function deactivateAccount(req, res) {
  try {
    const usuarioId = req.user.id;
    const { senha_atual } = req.body ?? {};

    // 1. Validar a senha informada
    if (
      typeof senha_atual !== "string" ||
      !senha_atual ||
      Buffer.byteLength(senha_atual, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "A senha atual é obrigatória.",
      });
    }

    // 2. Buscar o hash da senha
    const result = await pool.query(
      `SELECT senha_hash
       FROM usuarios
       WHERE id = $1
         AND ativo = TRUE`,
      [usuarioId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Usuário não encontrado ou conta já desativada.",
      });
    }

    // 3. Confirmar a senha atual
    const senhaValida = await bcrypt.compare(
      senha_atual,
      result.rows[0].senha_hash,
    );

    if (!senhaValida) {
      return res.status(400).json({
        message: "A senha atual está incorreta.",
      });
    }

    // 4. Desativar a conta
    const updateResult = await pool.query(
      `UPDATE usuarios
   SET ativo = FALSE,
       token_version = token_version + 1
   WHERE id = $1
     AND ativo = TRUE
   RETURNING id`,
      [usuarioId],
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json({
        message: "Não foi possível localizar a conta ativa.",
      });
    }

    return res.status(200).json({
      message: "Conta desativada com sucesso.",
    });
  } catch (error) {
    console.error("Erro ao desativar conta:", error);

    return res.status(500).json({
      message: "Erro interno ao desativar a conta.",
    });
  }
}
