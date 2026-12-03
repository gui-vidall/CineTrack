import { beforeEach, describe, it, expect, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

const { mockQuery } = vi.hoisted(() => ({
  mockQuery: vi.fn(),
}));

vi.mock("../../src/config/database.js", () => ({
  pool: {
    query: mockQuery,
    connect: vi.fn(),
  },
}));

vi.mock("../../src/config/email.js", () => ({
  sendEmail: vi.fn(),
}));

import app from "../../src/app.js";

const JWT_SECRET = "segredo-teste-cinetrack";

function gerarToken() {
  return jwt.sign({}, JWT_SECRET, {
    subject: "2",
    expiresIn: "1h",
  });
}

function configurarAutenticacaoAdmin() {
  mockQuery.mockResolvedValueOnce({
    rows: [
      {
        id: 2,
        ativo: true,
        perfil: "ADMIN",
      },
    ],
  });
}

describe("Cadastro administrativo de diretores e gêneros", () => {
  beforeEach(() => {
    mockQuery.mockReset();
    process.env.JWT_SECRET = JWT_SECRET;

    mockQuery.mockResolvedValue({
      rows: [],
    });
  });

  // CADASTRO DE DIRETORES

  it("deve cadastrar um diretor com dados válidos", async () => {
    configurarAutenticacaoAdmin();

    mockQuery.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({
      rows: [{ id: 10, nome: "Denis Villeneuve" }],
    });

    const response = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send({ nome: "Denis Villeneuve" });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Diretor cadastrado com sucesso.");
    expect(response.body.diretor).toEqual({
      id: 10,
      nome: "Denis Villeneuve",
    });

    expect(mockQuery).toHaveBeenCalledTimes(3);
    expect(mockQuery.mock.calls[1][0]).toContain("LOWER(nome)");
    expect(mockQuery.mock.calls[2][0]).toContain("INSERT INTO diretores");
  });

  it("deve rejeitar diretor com nome vazio ou acima de 150 caracteres", async () => {
    const token = gerarToken();

    configurarAutenticacaoAdmin();

    const nomeVazio = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "   " });

    expect(nomeVazio.status).toBe(400);
    expect(nomeVazio.body.message).toBe("O nome do diretor é obrigatório.");

    configurarAutenticacaoAdmin();

    const nomeExcedido = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "D".repeat(151) });

    expect(nomeExcedido.status).toBe(400);
    expect(nomeExcedido.body.message).toBe(
      "O nome do diretor deve ter no máximo 150 caracteres.",
    );

    expect(mockQuery).not.toHaveBeenCalledTimes(0);
  });

  it("deve impedir o cadastro de diretor duplicado ignorando maiúsculas e minúsculas", async () => {
    configurarAutenticacaoAdmin();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 1, ativo: true }],
    });

    const response = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send({ nome: "christopher nolan" });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Este diretor já está cadastrado.");

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("LOWER(nome)");
  });

  // CADASTRO DE GÊNEROS

  it("deve cadastrar um gênero com dados válidos", async () => {
    configurarAutenticacaoAdmin();

    mockQuery.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({
      rows: [{ id: 10, nome: "Documentário", ativo: true }],
    });

    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send({ nome: "Documentário" });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Gênero cadastrado com sucesso.");
    expect(response.body.genero).toEqual({
      id: 10,
      nome: "Documentário",
      ativo: true,
    });

    expect(mockQuery).toHaveBeenCalledTimes(3);
    expect(mockQuery.mock.calls[1][0]).toContain("LOWER(nome)");
    expect(mockQuery.mock.calls[2][0]).toContain("INSERT INTO generos");
  });

  it("deve rejeitar gênero com nome vazio ou acima de 50 caracteres", async () => {
    const token = gerarToken();

    configurarAutenticacaoAdmin();

    const nomeVazio = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "   " });

    expect(nomeVazio.status).toBe(400);
    expect(nomeVazio.body.message).toBe("O nome do gênero é obrigatório.");

    configurarAutenticacaoAdmin();

    const nomeExcedido = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "G".repeat(51) });

    expect(nomeExcedido.status).toBe(400);
    expect(nomeExcedido.body.message).toBe(
      "O nome do gênero deve ter no máximo 50 caracteres.",
    );

    expect(mockQuery).not.toHaveBeenCalledTimes(0);
  });

  it("deve impedir o cadastro de gênero duplicado ativo", async () => {
    configurarAutenticacaoAdmin();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 1, ativo: true }],
    });

    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send({ nome: "drama" });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Este gênero já está cadastrado.");

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("LOWER(nome)");
  });

  it("deve impedir novo cadastro de gênero já existente e desativado", async () => {
    configurarAutenticacaoAdmin();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 5, ativo: false }],
    });

    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send({ nome: "suspense" });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "Este gênero já existe, mas está desativado. Reative-o em vez de cadastrá-lo novamente.",
    );

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("LOWER(nome)");
  });

  // TRATAMENTO DE ERROS

  it("deve retornar erro 500 quando ocorrer falha ao cadastrar diretor", async () => {
    configurarAutenticacaoAdmin();

    mockQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const response = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send({ nome: "Denis Villeneuve" });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Erro interno ao cadastrar diretor.");
  });

  it("deve retornar erro 500 quando ocorrer falha ao cadastrar gênero", async () => {
    configurarAutenticacaoAdmin();

    mockQuery
      .mockResolvedValueOnce({ rows: [] })
      .mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send({ nome: "Documentário" });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Erro interno ao cadastrar gênero.");
  });
});
