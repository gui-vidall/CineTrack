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

describe("Listagem administrativa do catálogo", () => {
  beforeEach(() => {
    mockQuery.mockReset();
    process.env.JWT_SECRET = JWT_SECRET;

    mockQuery.mockResolvedValue({
      rows: [],
    });
  });

  it("deve listar filmes com seus respectivos gêneros", async () => {
    configurarAutenticacaoAdmin();
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: 1,
          titulo: "A Origem",
          diretor: "Christopher Nolan",
          ativo: true,
          generos: [
            { id: 1, nome: "Ficção Científica" },
            { id: 2, nome: "Drama" },
          ],
        },
      ],
    });

    const response = await request(app)
      .get("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`);

    expect(response.status).toBe(200);

    expect(response.body).toHaveLength(1);

    expect(response.body[0]).toMatchObject({
      id: 1,
      titulo: "A Origem",
      diretor: "Christopher Nolan",
      ativo: true,
      generos: [
        { id: 1, nome: "Ficção Científica" },
        { id: 2, nome: "Drama" },
      ],
    });

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("JSON_AGG");
    expect(mockQuery.mock.calls[1][0]).toContain("ORDER BY f.titulo ASC");
  });

  it("deve listar diretores ordenados pelo nome", async () => {
    configurarAutenticacaoAdmin();
    mockQuery.mockResolvedValueOnce({
      rows: [
        { id: 1, nome: "Christopher Nolan" },
        { id: 2, nome: "Wes Anderson" },
      ],
    });

    const response = await request(app)
      .get("/api/admin/diretores")
      .set("Authorization", `Bearer ${gerarToken()}`);

    expect(response.status).toBe(200);

    expect(response.body).toEqual([
      { id: 1, nome: "Christopher Nolan" },
      { id: 2, nome: "Wes Anderson" },
    ]);

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("ORDER BY nome ASC");
  });

  it("deve listar gêneros ativos e inativos", async () => {
    configurarAutenticacaoAdmin();
    mockQuery.mockResolvedValueOnce({
      rows: [
        { id: 1, nome: "Drama", ativo: true },
        { id: 2, nome: "Suspense", ativo: false },
      ],
    });

    const response = await request(app)
      .get("/api/admin/generos")
      .set("Authorization", `Bearer ${gerarToken()}`);

    expect(response.status).toBe(200);

    expect(response.body).toEqual([
      { id: 1, nome: "Drama", ativo: true },
      { id: 2, nome: "Suspense", ativo: false },
    ]);

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("ORDER BY nome ASC");
  });

  it("deve retornar erro quando ocorrer falha ao listar filmes", async () => {
    configurarAutenticacaoAdmin();
    mockQuery.mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const response = await request(app)
      .get("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`);

    expect(response.status).toBe(500);

    expect(response.body.message).toBe("Erro interno ao listar filmes.");
  });

  it("deve retornar erro quando ocorrer falha ao listar diretores", async () => {
    configurarAutenticacaoAdmin();
    mockQuery.mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const response = await request(app)
      .get("/api/admin/diretores")
      .set("Authorization", `Bearer ${gerarToken()}`);

    expect(response.status).toBe(500);

    expect(response.body.message).toBe("Erro interno ao listar diretores.");
  });

  it("deve retornar erro quando ocorrer falha ao listar gêneros", async () => {
    configurarAutenticacaoAdmin();
    mockQuery.mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const response = await request(app)
      .get("/api/admin/generos")
      .set("Authorization", `Bearer ${gerarToken()}`);

    expect(response.status).toBe(500);

    expect(response.body.message).toBe("Erro interno ao listar gêneros.");
  });
});
