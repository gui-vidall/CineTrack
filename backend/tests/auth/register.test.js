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

describe("POST /api/auth/register", () => {
  beforeEach(() => {
    mockQuery.mockReset();
  });

  it("deve cadastrar usuário com dados válidos", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 10,
          nome: "Usuário Teste",
          email: "teste@cinetrack.com",
          perfil: "USER",
          criado_em: "2026-01-01T10:00:00.000Z",
        },
      ],
    });

    const response = await request(app).post("/api/auth/register").send({
      nome: "Usuário Teste",
      email: "teste@cinetrack.com",
      senha: "Senha123",
    });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Usuário cadastrado com sucesso!");

    expect(response.body.usuario).toMatchObject({
      id: 10,
      nome: "Usuário Teste",
      email: "teste@cinetrack.com",
      perfil: "USER",
    });

    expect(response.body.usuario.senha_hash).toBeUndefined();

    const valoresInseridos = mockQuery.mock.calls[0][1];

    expect(valoresInseridos[0]).toBe("Usuário Teste");
    expect(valoresInseridos[1]).toBe("teste@cinetrack.com");
    expect(valoresInseridos[2]).not.toBe("Senha123");

    expect(await bcrypt.compare("Senha123", valoresInseridos[2])).toBe(true);
  });

  it("deve rejeitar campos obrigatórios ausentes", async () => {
    const response = await request(app).post("/api/auth/register").send({
      nome: "",
      email: "",
      senha: "",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Nome, e-mail e senha são obrigatórios.",
    );
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve rejeitar nome acima de 100 caracteres", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        nome: "A".repeat(101),
        email: "teste@cinetrack.com",
        senha: "Senha123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "O nome deve ter no máximo 100 caracteres.",
    );
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve rejeitar e-mail inválido", async () => {
    const response = await request(app).post("/api/auth/register").send({
      nome: "Usuário Teste",
      email: "email-invalido",
      senha: "Senha123",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe um endereço de e-mail válido.");
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve rejeitar senha com menos de 8 caracteres", async () => {
    const response = await request(app).post("/api/auth/register").send({
      nome: "Usuário Teste",
      email: "teste@cinetrack.com",
      senha: "1234567",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "A senha deve ter pelo menos 8 caracteres.",
    );
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve rejeitar senha acima de 72 bytes", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        nome: "Usuário Teste",
        email: "teste@cinetrack.com",
        senha: "A".repeat(73),
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "A senha deve respeitar o limite de 72 bytes.",
    );
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve rejeitar e-mail já cadastrado", async () => {
    mockQuery.mockRejectedValue({
      code: "23505",
    });

    const response = await request(app).post("/api/auth/register").send({
      nome: "Usuário Teste",
      email: "teste@cinetrack.com",
      senha: "Senha123",
    });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Este e-mail já está cadastrado.");
  });

  it("deve normalizar nome e e-mail antes do cadastro", async () => {
    mockQuery.mockResolvedValue({
      rows: [
        {
          id: 11,
          nome: "Usuário Teste",
          email: "teste@cinetrack.com",
          perfil: "USER",
          criado_em: "2026-01-01T10:00:00.000Z",
        },
      ],
    });

    const response = await request(app).post("/api/auth/register").send({
      nome: "  Usuário Teste  ",
      email: "  TESTE@CINETRACK.COM  ",
      senha: "Senha123",
    });

    expect(response.status).toBe(201);

    expect(mockQuery.mock.calls[0][1][0]).toBe("Usuário Teste");

    expect(mockQuery.mock.calls[0][1][1]).toBe("teste@cinetrack.com");
  });
});
