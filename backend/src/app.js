import express from "express";
import cors from "cors";
import { pool } from "./config/database.js";
import filmesRoutes from "./routes/filmes.routes.js";
import authRoutes from "./routes/auth.routes.js";
import listasRoutes from "./routes/listas.routes.js";
import avaliacoesRoutes from "./routes/avaliacoes.routes.js";
import historicoRoutes from "./routes/historico.routes.js";
import favoritosRoutes from "./routes/favoritos.routes.js";
import perfilRoutes from "./routes/perfil.routes.js";
import recuperacaoRoutes from "./routes/recuperacao.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import helmet from "helmet";
import generosRoutes from "./routes/generos.routes.js";

const app = express();

// Middlewares globais
app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
  }),
);

app.use(express.json({ limit: "10kb" }));

// Rotas da API
app.use("/api/filmes", filmesRoutes);
app.use("/api/generos", generosRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/listas", listasRoutes);
app.use("/api/avaliacoes", avaliacoesRoutes);
app.use("/api/historico", historicoRoutes);
app.use("/api/favoritos", favoritosRoutes);
app.use("/api/perfil", perfilRoutes);
app.use("/api/recuperacao", recuperacaoRoutes);
app.use("/api/admin", adminRoutes);

// Rota inicial para verificar se a API está funcionando
app.get("/", (req, res) => {
  res.status(200).json({
    message: "API CineTrack está funcionando!",
  });
});

// Verificação da API e do banco

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      status: "online",
      api: "operacional",
      database: "conectado",
    });
  } catch (error) {
    res.status(503).json({
      status: "degradado",
      api: "operacional",
      database: "indisponível",
    });
  }
});

export default app;
