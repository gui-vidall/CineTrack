import app from "./app.js";
import { pool } from "./config/database.js";
import { limparTokensExpirados } from "./services/limpezaTokens.service.js";

const PORT = process.env.PORT || 3000;

let server;
let cleanupInterval;
let isShuttingDown = false;

async function startServer() {
  try {
    // Testa a conexão com PostgreSQL
    const result = await pool.query("SELECT current_database()");

    console.log(`Conectado ao banco: ${result.rows[0].current_database}`);

    // Executa a limpeza inicial
    await limparTokensExpirados();

    // Agenda a limpeza para cada 24 horas
    cleanupInterval = setInterval(
      async () => {
        try {
          await limparTokensExpirados();
        } catch (error) {
          console.error("Erro na limpeza agendada de tokens:", error);
        }
      },
      24 * 60 * 60 * 1000,
    );

    // Inicia o servidor somente após confirmar a conexão
    server = app.listen(PORT, () => {
      console.log(`Servidor CineTrack executando na porta ${PORT}`);
    });
  } catch (error) {
    console.error("Erro ao iniciar servidor CineTrack:", error);

    try {
      await pool.end();
    } catch (poolError) {
      console.error("Erro ao encerrar pool PostgreSQL:", poolError);
    }

    process.exitCode = 1;
  }
}

async function shutdown(signal) {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`Sinal ${signal} recebido. Encerrando servidor...`);

  clearInterval(cleanupInterval);

  if (server) {
    server.close(async (error) => {
      if (error) {
        console.error("Erro ao encerrar servidor HTTP:", error);
      }

      try {
        await pool.end();
        console.log("Conexões com PostgreSQL encerradas.");
      } catch (poolError) {
        console.error("Erro ao encerrar pool PostgreSQL:", poolError);
        error = error || poolError;
      }

      process.exitCode = error ? 1 : 0;
    });
  } else {
    try {
      await pool.end();
      process.exitCode = 0;
    } catch (error) {
      console.error("Erro ao encerrar pool PostgreSQL:", error);
      process.exitCode = 1;
    }
  }
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

startServer();
