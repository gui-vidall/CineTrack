import { pool } from "../config/database.js";

export async function limparTokensExpirados() {
  try {
    const result = await pool.query(
      `DELETE FROM recuperacao_senhas
       WHERE expira_em <= CURRENT_TIMESTAMP
          OR utilizado_em IS NOT NULL`,
    );

    console.log(
      `Limpeza de tokens concluída: ${result.rowCount} registro(s) removido(s).`,
    );

    return result.rowCount;
  } catch (error) {
    console.error("Erro ao limpar tokens de recuperação:", error.message);
    return null;
  }
}
