import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware.js";
import {
  getProfile,
  updateProfile,
  changePassword,
  getProfileStats,
  deactivateAccount,
} from "../controllers/perfil.controller.js";

const router = Router();

// Consultar o perfil do usuário autenticado
router.get("/", authenticateToken, getProfile);

// Atualizar os dados do perfil autenticado
router.put("/", authenticateToken, updateProfile);

// Alterar a senha do usuário autenticado
router.patch("/senha", authenticateToken, changePassword);

// Consultar estatísticas do usuário autenticado
router.get("/estatisticas", authenticateToken, getProfileStats);

// Desativar a conta do usuário autenticado
router.delete("/", authenticateToken, deactivateAccount);

export default router;
