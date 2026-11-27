import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import { authorizeAdmin } from "../middlewares/authorize.middleware.js";
import {
  listarFilmesAdmin,
  listarDiretoresAdmin,
  listarGenerosAdmin,
  cadastrarFilme,
  atualizarFilme,
  alterarStatusFilme,
  cadastrarDiretor,
  cadastrarGenero,
  alterarStatusGenero,
} from "../controllers/catalogo.controller.js";

const router = Router();

router.get(
  "/verificar-acesso",
  authenticateToken,
  authorizeAdmin,
  (req, res) => {
    return res.status(200).json({
      message: "Acesso administrativo autorizado.",
      usuario: req.user,
    });
  },
);

router.get("/filmes", authenticateToken, authorizeAdmin, listarFilmesAdmin);

router.get(
  "/diretores",
  authenticateToken,
  authorizeAdmin,
  listarDiretoresAdmin,
);

router.post("/diretores", authenticateToken, authorizeAdmin, cadastrarDiretor);

router.get("/generos", authenticateToken, authorizeAdmin, listarGenerosAdmin);

router.post("/generos", authenticateToken, authorizeAdmin, cadastrarGenero);

router.post("/filmes", authenticateToken, authorizeAdmin, cadastrarFilme);

router.put("/filmes/:id", authenticateToken, authorizeAdmin, atualizarFilme);

router.patch(
  "/filmes/:id/status",
  authenticateToken,
  authorizeAdmin,
  alterarStatusFilme,
);

router.patch(
  "/generos/:id/status",
  authenticateToken,
  authorizeAdmin,
  alterarStatusGenero,
);

export default router;
