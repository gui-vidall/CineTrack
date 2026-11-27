import app from "./app.js";
import { pool } from "./config/database.js";
import { limparTokensExpirados } from "./services/limpezaTokens.service.js";

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Testa a conexão com PostgreSQL
    const result = await pool.query("SELECT current_database()");

    console.log(`Conectado ao banco: ${result.rows[0].current_database}`);

    // Executa a limpeza inicial
    await limparTokensExpirados();

    // Agenda a limpeza para cada 24 horas
    setInterval(
      () => {
        limparTokensExpirados();
      },
      24 * 60 * 60 * 1000,
    );

    // Inicia o servidor somente após confirmar a conexão
    app.listen(PORT, () => {
      console.log(`Servidor CineTrack executando na porta ${PORT}`);
    });
  } catch (error) {
    console.error("Erro ao conectar ao PostgreSQL:", error.message);
    process.exit(1);
  }
}

startServer();
