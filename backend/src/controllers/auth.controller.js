import bcrypt from "bcrypt";
import { pool } from "../config/database.js";
import jwt from "jsonwebtoken";

export async function register(req, res) {
  try {
    const { nome, email, senha } = req.body;

    // 1. Validar campos obrigatórios
    if (
      typeof nome !== "string" ||
      typeof email !== "string" ||
      typeof senha !== "string" ||
      !nome.trim() ||
      !email.trim() ||
      !senha
    ) {
      return res.status(400).json({
        message: "Nome, e-mail e senha são obrigatórios.",
      });
    }

    // 2. Normalizar os dados
    const nomeNormalizado = nome.trim();
    const emailNormalizado = email.trim().toLowerCase();

    // 3. Validar os dados
    if (nomeNormalizado.length > 100) {
      return res.status(400).json({
        message: "O nome deve ter no máximo 100 caracteres.",
      });
    }

    if (
      emailNormalizado.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNormalizado)
    ) {
      return res.status(400).json({
        message: "Informe um endereço de e-mail válido.",
      });
    }

    if (typeof senha !== "string" || senha.length < 8) {
      return res.status(400).json({
        message: "A senha deve ter pelo menos 8 caracteres.",
      });
    }

    if (Buffer.byteLength(senha, "utf8") > 72) {
      return res.status(400).json({
        message: "A senha deve respeitar o limite de 72 bytes.",
      });
    }

    // 4. Gerar o hash da senha
    const senhaHash = await bcrypt.hash(senha, 10);

    // 5. Inserir o usuário no banco de dados
    const result = await pool.query(
      `INSERT INTO usuarios (nome, email, senha_hash)
       VALUES ($1, $2, $3)
       RETURNING id, nome, email, perfil, criado_em`,
      [nomeNormalizado, emailNormalizado, senhaHash],
    );

    // 6. Retornar os dados do usuário cadastrado
    return res.status(201).json({
      message: "Usuário cadastrado com sucesso!",
      usuario: result.rows[0],
    });
  } catch (error) {
    // E-mail já cadastrado
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Este e-mail já está cadastrado.",
      });
    }

    console.error("Erro ao cadastrar usuário:", error.message);

    return res.status(500).json({
      message: "Erro interno ao realizar o cadastro.",
    });
  }
}

export async function login(req, res) {
  try {
    const { email, senha } = req.body;

    // 1. Validar campos obrigatórios
    if (
      typeof email !== "string" ||
      typeof senha !== "string" ||
      !email.trim() ||
      !senha
    ) {
      return res.status(400).json({
        message: "E-mail e senha são obrigatórios.",
      });
    }

    // 2. Normalizar o e-mail
    const emailNormalizado = email.trim().toLowerCase();

    // 3. Buscar usuário ativo no banco
    const result = await pool.query(
      `SELECT id, nome, email, senha_hash, perfil, token_version
       FROM usuarios
       WHERE lower(btrim(email)) = $1
         AND ativo = TRUE`,
      [emailNormalizado],
    );

    const usuario = result.rows[0];

    // 4. Verificar se o usuário existe e se a senha confere
    if (!usuario || !(await bcrypt.compare(senha, usuario.senha_hash))) {
      return res.status(401).json({
        message: "E-mail ou senha inválidos.",
      });
    }

    // 5. Verificar a configuração do JWT
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET não configurado.");
    }

    // 6. Gerar token de autenticação
    const token = jwt.sign(
      {
        token_version: usuario.token_version,
      },
      process.env.JWT_SECRET,
      {
        subject: String(usuario.id),
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      },
    );

    // 7. Retornar token e dados públicos do usuário
    return res.status(200).json({
      message: "Login realizado com sucesso!",
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
      },
    });
  } catch (error) {
    console.error("Erro ao realizar login:", error.message);

    return res.status(500).json({
      message: "Erro interno ao realizar login.",
    });
  }
}

export async function getCurrentUser(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, nome, email, perfil, avatar_url, criado_em
       FROM usuarios
       WHERE id = $1
         AND ativo = TRUE`,
      [req.user.id],
    );

    const usuario = result.rows[0];

    if (!usuario) {
      return res.status(404).json({
        message: "Usuário não encontrado ou inativo.",
      });
    }

    return res.status(200).json({
      usuario,
    });
  } catch (error) {
    console.error("Erro ao consultar usuário:", error.message);

    return res.status(500).json({
      message: "Erro interno ao consultar usuário.",
    });
  }
}
