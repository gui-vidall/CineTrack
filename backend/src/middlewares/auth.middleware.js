import jwt from "jsonwebtoken";
import { pool } from "../config/database.js";

export async function authenticateToken(req, res, next) {
  try {
    // 1. Recuperar o cabeçalho Authorization
    const authHeader = req.headers.authorization;

    // 2. Verificar se o token foi enviado
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Autenticação necessária.",
      });
    }

    // 3. Extrair o token
    const token = authHeader.split(" ")[1];

    // 4. Verificar a assinatura e validade do token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 5. Consultar a situação da conta no banco
    const result = await pool.query(
      `SELECT ativo, perfil, token_version
       FROM usuarios
       WHERE id = $1`,
      [decoded.sub],
    );

    // 6. Verificar se o usuário existe e está ativo
    if (result.rows.length === 0 || !result.rows[0].ativo) {
      return res.status(401).json({
        message: "Sua conta está desativada ou não está disponível.",
      });
    }

    // 7. Verificar se a versão do token continua válida
    if (decoded.token_version !== result.rows[0].token_version) {
      return res.status(401).json({
        message: "Sua sessão foi invalidada. Faça login novamente.",
      });
    }

    // 8. Disponibilizar o ID do usuário na requisição
    req.user = {
      id: decoded.sub,
      perfil: result.rows[0].perfil,
    };

    // 9. Continuar para a próxima etapa
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Sua sessão expirou. Faça login novamente.",
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        message: "Token inválido ou expirado.",
      });
    }

    console.error("Erro ao validar autenticação:", error);

    return res.status(500).json({
      message: "Erro interno ao validar autenticação.",
    });
  }
}
