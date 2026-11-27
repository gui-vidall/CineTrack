import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import app from "../../src/app.js";
import { pool } from "../../src/config/database.js";
import jwt from "jsonwebtoken";

const usuariosLogin = {
  ativo: null,
  inativo: null,
};

beforeAll(async () => {
  const senhaHash = await bcrypt.hash("SenhaTeste123", 10);

  const usuarioAtivo = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash)
     VALUES ($1, $2, $3)
     RETURNING id, email`,
    ["Usuário Login Teste", `login-${Date.now()}@cinetrack.test`, senhaHash],
  );

  usuariosLogin.ativo = usuarioAtivo.rows[0];
  usuariosCriados.push(usuariosLogin.ativo.id);

  const usuarioInativo = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash, ativo)
     VALUES ($1, $2, $3, FALSE)
     RETURNING id, email`,
    [
      "Usuário Inativo Teste",
      `inativo-${Date.now()}@cinetrack.test`,
      senhaHash,
    ],
  );

  usuariosLogin.inativo = usuarioInativo.rows[0];
  usuariosCriados.push(usuariosLogin.inativo.id);
});

const usuariosCriados = [];

afterAll(async () => {
  if (usuariosCriados.length > 0) {
    await pool.query("DELETE FROM usuarios WHERE id = ANY($1::bigint[])", [
      usuariosCriados,
    ]);
  }
});

describe("Integração da API - Cadastro", () => {
  it("deve cadastrar um usuário e persistir os dados corretamente", async () => {
    const email = `integracao-${Date.now()}@cinetrack.test`;
    const senha = "SenhaTeste123";

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        nome: " Usuário Integração ",
        email: ` ${email.toUpperCase()} `,
        senha,
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Usuário cadastrado com sucesso!");

    expect(response.body.usuario).toMatchObject({
      nome: "Usuário Integração",
      email,
      perfil: "USER",
    });

    const usuarioId = response.body.usuario.id;
    usuariosCriados.push(usuarioId);

    const result = await pool.query(
      `SELECT id, nome, email, senha_hash, perfil, ativo
       FROM usuarios
       WHERE id = $1`,
      [usuarioId],
    );

    expect(result.rows).toHaveLength(1);

    const usuario = result.rows[0];

    expect(usuario.nome).toBe("Usuário Integração");
    expect(usuario.email).toBe(email);
    expect(usuario.perfil).toBe("USER");
    expect(usuario.ativo).toBe(true);

    expect(usuario.senha_hash).not.toBe(senha);

    const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);

    expect(senhaValida).toBe(true);
  });

  it("deve realizar login com credenciais válidas e gerar JWT", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: ` ${usuariosLogin.ativo.email.toUpperCase()} `,
        senha: "SenhaTeste123",
      });

    expect(response.status).toBe(200);
    expect(response.body.token).toBeDefined();

    expect(response.body.usuario).toMatchObject({
      id: usuariosLogin.ativo.id,
      email: usuariosLogin.ativo.email,
      perfil: "USER",
    });

    const decoded = jwt.verify(response.body.token, process.env.JWT_SECRET);

    expect(decoded.sub).toBe(String(usuariosLogin.ativo.id));
  });

  it("não deve realizar login com senha incorreta", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: usuariosLogin.ativo.email,
      senha: "SenhaErrada123",
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("E-mail ou senha inválidos.");
  });

  it("não deve realizar login com usuário inexistente", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: "naoexiste@cinetrack.test",
      senha: "SenhaTeste123",
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("E-mail ou senha inválidos.");
  });

  it("não deve realizar login com usuário inativo", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: usuariosLogin.inativo.email,
      senha: "SenhaTeste123",
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("E-mail ou senha inválidos.");
  });

  describe("Integração da API - Usuário autenticado", () => {
    it("deve consultar os dados do usuário com token válido", async () => {
      const login = await request(app).post("/api/auth/login").send({
        email: usuariosLogin.ativo.email,
        senha: "SenhaTeste123",
      });

      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${login.body.token}`);

      expect(response.status).toBe(200);

      expect(response.body.usuario).toMatchObject({
        id: usuariosLogin.ativo.id,
        email: usuariosLogin.ativo.email,
        perfil: "USER",
      });
    });

    it("deve rejeitar requisição sem token", async () => {
      const response = await request(app).get("/api/auth/me");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Autenticação necessária.");
    });

    it("deve rejeitar token inválido", async () => {
      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer token-invalido");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Token inválido ou expirado.");
    });

    it("deve rejeitar token expirado", async () => {
      const token = jwt.sign({}, process.env.JWT_SECRET, {
        subject: String(usuariosLogin.ativo.id),
        expiresIn: "-1s",
      });

      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(401);
      expect(response.body.message).toBe(
        "Sua sessão expirou. Faça login novamente.",
      );
    });

    it("deve bloquear usuário desativado após emissão do token", async () => {
      const login = await request(app).post("/api/auth/login").send({
        email: usuariosLogin.ativo.email,
        senha: "SenhaTeste123",
      });

      expect(login.status).toBe(200);

      await pool.query("UPDATE usuarios SET ativo = FALSE WHERE id = $1", [
        usuariosLogin.ativo.id,
      ]);

      const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${login.body.token}`);

      expect(response.status).toBe(401);
      expect(response.body.message).toBe(
        "Sua conta está desativada ou não está disponível.",
      );
    });
  });
});
