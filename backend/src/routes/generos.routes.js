import { Router } from "express";
import { listarGeneros } from "../controllers/catalogo.controller.js";

const router = Router();

router.get("/", listarGeneros);

export default router;
