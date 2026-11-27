import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
  requestPasswordReset,
  resetPassword,
} from "../controllers/recuperacao.controller.js";

const router = Router();

// Limita solicitações de recuperação de senha
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === "test" ? 1000 : 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message:
      "Muitas solicitações de recuperação de senha. Tente novamente em 15 minutos.",
  },
});

router.post("/solicitar", passwordResetLimiter, requestPasswordReset);
router.post("/redefinir", resetPassword);

export default router;
