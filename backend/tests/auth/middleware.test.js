import { beforeEach, describe, it, expect, vi } from "vitest";

import request from "supertest";
import jwt from "jsonwebtoken";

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

const JWT_SECRET = "segredo-teste-cinetrack";

function gerarToken(usuarioId, expiresIn = "1h") {
  return jwt.sign({}, JWT_SECRET, {
    subject: String(usuarioId),
    expiresIn,
  });
}

describe("Middleware de autenticação JWT", () => {
  beforeEach(() => {
    mockQuery.mockReset();
    process.env.JWT_SECRET = JWT_SECRET;
  });

  it("deve rejeitar requisição sem token", async () => {
    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve rejeitar token inválido", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer token-invalido");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Token inválido ou expirado.");

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve rejeitar token expirado", async () => {
    const token = jwt.sign({}, JWT_SECRET, {
      subject: "1",
      expiresIn: -1,
    });

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
      "Sua sessão expirou. Faça login novamente.",
    );

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve permitir acesso com token válido e usuário ativo", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [{ ativo: true, perfil: "USER" }],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            nome: "Usuário Teste",
            email: "teste@cinetrack.com",
            perfil: "USER",
            avatar_url: null,
            criado_em: "2026-01-01T10:00:00.000Z",
          },
        ],
      });

    const token = gerarToken(1);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.usuario.id).toBe(1);
    expect(response.body.usuario.perfil).toBe("USER");

    expect(mockQuery).toHaveBeenCalledTimes(2);
  });

  it("deve rejeitar usuário desativado", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ ativo: false, perfil: "USER" }],
    });

    const token = gerarToken(1);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
      "Sua conta está desativada ou não está disponível.",
    );

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar usuário inexistente", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [],
    });

    const token = gerarToken(999);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
      "Sua conta está desativada ou não está disponível.",
    );

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });
});
