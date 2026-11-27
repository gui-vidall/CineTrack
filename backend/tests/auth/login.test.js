import { beforeEach, describe, it, expect, vi } from "vitest";

import request from "supertest";
import bcrypt from "bcrypt";

const { mockQuery } = vi.hoisted(() => ({
  mockQuery: vi.fn(),
}));

vi.mock("../../src/config/database.js", () => ({
  pool: {
    query: mockQuery,
  },
}));

vi.mock("../../src/config/email.js", () => ({
  sendEmail: vi.fn(),
}));

import app from "../../src/app.js";

describe("POST /api/auth/login", () => {
  beforeEach(() => {
    mockQuery.mockReset();
    process.env.JWT_SECRET = "segredo-teste-cinetrack";
  });

  it("deve realizar login com credenciais válidas", async () => {
    const senhaHash = await bcrypt.hash("Senha123", 10);

    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 1,
          nome: "Usuário Teste",
          email: "teste@cinetrack.com",
          senha_hash: senhaHash,
          perfil: "USER",
        },
      ],
    });

    const response = await request(app).post("/api/auth/login").send({
      email: "teste@cinetrack.com",
      senha: "Senha123",
    });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Login realizado com sucesso!");
    expect(response.body.token).toBeTruthy();

    expect(response.body.usuario).toEqual({
      id: 1,
      nome: "Usuário Teste",
      email: "teste@cinetrack.com",
      perfil: "USER",
    });

    expect(response.body.usuario.senha_hash).toBeUndefined();
  });

  it("deve rejeitar senha incorreta", async () => {
    const senhaHash = await bcrypt.hash("Senha123", 10);

    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 1,
          nome: "Usuário Teste",
          email: "teste@cinetrack.com",
          senha_hash: senhaHash,
          perfil: "USER",
        },
      ],
    });

    const response = await request(app).post("/api/auth/login").send({
      email: "teste@cinetrack.com",
      senha: "SenhaErrada",
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("E-mail ou senha inválidos.");
  });

  it("deve rejeitar e-mail inexistente", async () => {
    mockQuery.mockResolvedValue({
      rows: [],
    });

    const response = await request(app).post("/api/auth/login").send({
      email: "inexistente@cinetrack.com",
      senha: "Senha123",
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("E-mail ou senha inválidos.");
  });

  it("deve normalizar o e-mail antes da consulta", async () => {
    const senhaHash = await bcrypt.hash("Senha123", 10);

    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 1,
          nome: "Usuário Teste",
          email: "teste@cinetrack.com",
          senha_hash: senhaHash,
          perfil: "USER",
        },
      ],
    });

    const response = await request(app).post("/api/auth/login").send({
      email: "  TESTE@CINETRACK.COM  ",
      senha: "Senha123",
    });

    expect(response.status).toBe(200);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("lower(btrim(email))"),
      ["teste@cinetrack.com"],
    );
  });

  it("deve rejeitar campos obrigatórios ausentes", async () => {
    const response = await request(app).post("/api/auth/login").send({
      email: "",
      senha: "",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("E-mail e senha são obrigatórios.");

    expect(mockQuery).not.toHaveBeenCalled();
  });
});
