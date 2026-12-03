import crypto from "node:crypto";
import { pool } from "../config/database.js";
import { sendEmail } from "../config/email.js";

function escapeHtml(valor) {
  return String(valor).replace(/[&<>"']/g, (caractere) => {
    const entidades = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entidades[caractere];
  });
}

export async function requestPasswordReset(req, res) {
  let tokenId = null;

  try {
    const { email } = req.body ?? {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      email.trim().length > 254
    ) {
      return res.status(400).json({
        message: "Informe um endereço de e-mail válido.",
      });
    }

    const emailNormalizado = email.trim().toLowerCase();

    const usuarioResult = await pool.query(
      `SELECT id, nome, email
       FROM usuarios
       WHERE email = $1 AND ativo = TRUE`,
      [emailNormalizado],
    );

    // Resposta genérica para não revelar se a conta existe.
    if (usuarioResult.rows.length === 0) {
      return res.status(200).json({
        message:
          "Se existir uma conta ativa com esse e-mail, você receberá as instruções de recuperação.",
      });
    }

    const usuario = usuarioResult.rows[0];

    const nomeSeguro = escapeHtml(usuario.nome);

    // Gera um token aleatório criptograficamente seguro.
    const token = crypto.randomBytes(32).toString("hex");

    // Armazena somente o hash SHA-256 do token.
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    // O token terá validade de 30 minutos.
    const expiracao = new Date(Date.now() + 30 * 60 * 1000);

    const result = await pool.query(
      `INSERT INTO recuperacao_senhas
   (usuario_id, token_hash, expira_em)
   VALUES ($1, $2, $3)
   RETURNING id`,
      [usuario.id, tokenHash, expiracao],
    );

    tokenId = result.rows[0].id;

    const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, "");

    if (!frontendUrl) {
      throw new Error("A variável FRONTEND_URL não foi configurada.");
    }

    const linkRecuperacao = `${frontendUrl}/redefinir-senha?token=${token}`;

    await sendEmail({
      to: usuario.email,
      subject: "Recuperação de senha - CineTrack",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h1>CineTrack</h1>

          <p>Olá, ${nomeSeguro}!</p>

          <p>Recebemos uma solicitação para redefinir a senha da sua conta.</p>

          <p>
            <a href="${linkRecuperacao}"
               style="display:inline-block;padding:12px 20px;background:#b89b62;color:#fff;text-decoration:none;border-radius:6px;">
              Redefinir minha senha
            </a>
          </p>

          <p>Este link expira em 30 minutos e só pode ser utilizado uma vez.</p>

          <p>Se você não solicitou essa alteração, ignore este e-mail.</p>

          <p>Equipe CineTrack</p>
        </div>
      `,
    });

    return res.status(200).json({
      message:
        "Se existir uma conta ativa com esse e-mail, você receberá as instruções de recuperação.",
    });
  } catch (error) {
    console.error("Erro ao solicitar recuperação de senha:", error);

    if (tokenId !== null) {
      try {
        await pool.query(
          `DELETE FROM recuperacao_senhas
         WHERE id = $1`,
          [tokenId],
        );
      } catch (cleanupError) {
        console.error(
          "Erro ao remover token após falha no envio:",
          cleanupError.message,
        );
      }
    }

    return res.status(500).json({
      message: "Não foi possível processar a solicitação de recuperação.",
    });
  }
}

export async function resetPassword(req, res) {
  let client;

  try {
    const { token, nova_senha, confirmar_senha } = req.body ?? {};

    if (
      typeof token !== "string" ||
      !token.trim() ||
      typeof nova_senha !== "string" ||
      !nova_senha ||
      typeof confirmar_senha !== "string" ||
      !confirmar_senha
    ) {
      return res.status(400).json({
        message: "Informe o token e os campos de senha.",
      });
    }

    if (!/^[a-f0-9]{64}$/.test(token)) {
      return res.status(400).json({
        message: "Token inválido, expirado ou já utilizado.",
      });
    }

    if (nova_senha !== confirmar_senha) {
      return res.status(400).json({
        message: "As senhas não coincidem.",
      });
    }

    if (nova_senha.length < 8) {
      return res.status(400).json({
        message: "A senha deve possuir pelo menos 8 caracteres.",
      });
    }

    if (Buffer.byteLength(nova_senha, "utf8") > 72) {
      return res.status(400).json({
        message: "A senha excede o limite permitido.",
      });
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    client = await pool.connect();

    await client.query("BEGIN");

    const result = await client.query(
      `SELECT r.id, r.usuario_id
       FROM recuperacao_senhas r
       INNER JOIN usuarios u ON u.id = r.usuario_id
       WHERE r.token_hash = $1
         AND r.utilizado_em IS NULL
         AND r.expira_em > CURRENT_TIMESTAMP
         AND u.ativo = TRUE
       FOR UPDATE OF u`,
      [tokenHash],
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "Token inválido, expirado ou já utilizado.",
      });
    }

    const recuperacao = result.rows[0];

    const tokenAtualResult = await client.query(
      `SELECT id
   FROM recuperacao_senhas
   WHERE id = $1
     AND usuario_id = $2
     AND utilizado_em IS NULL
     AND expira_em > CURRENT_TIMESTAMP
   FOR UPDATE`,
      [recuperacao.id, recuperacao.usuario_id],
    );

    if (tokenAtualResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "Token inválido, expirado ou já utilizado.",
      });
    }

    const bcrypt = (await import("bcrypt")).default;
    const senhaHash = await bcrypt.hash(nova_senha, 10);

    const updateResult = await client.query(
      `UPDATE usuarios
   SET senha_hash = $1,
       token_version = token_version + 1,
       atualizado_em = CURRENT_TIMESTAMP
   WHERE id = $2
     AND ativo = TRUE
   RETURNING id`,
      [senhaHash, recuperacao.usuario_id],
    );

    if (updateResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        message: "Token inválido, expirado ou já utilizado.",
      });
    }

    await client.query(
      `UPDATE recuperacao_senhas
   SET utilizado_em = CURRENT_TIMESTAMP
   WHERE usuario_id = $1
     AND utilizado_em IS NULL`,
      [recuperacao.usuario_id],
    );

    await client.query("COMMIT");

    return res.status(200).json({
      message: "Senha redefinida com sucesso. Faça login com sua nova senha.",
    });
  } catch (error) {
    if (client) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Erro ao reverter redefinição de senha:", rollbackError);
      }
    }

    console.error("Erro ao redefinir senha:", error);

    return res.status(500).json({
      message: "Não foi possível redefinir sua senha.",
    });
  } finally {
    client?.release();
  }
}
