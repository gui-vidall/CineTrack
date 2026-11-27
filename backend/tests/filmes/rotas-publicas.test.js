import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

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

describe("Rotas públicas de filmes", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockQuery.mockResolvedValue({
      rows: [],
    });
  });

  it("deve inicializar a estrutura de testes públicos", () => {
    expect(mockQuery).toBeDefined();
  });

  it("deve listar os filmes ativos com sucesso", async () => {
    const filmes = [
      {
        id: "1",
        titulo: "A Origem",
        titulo_original: "Inception",
        diretor: "Christopher Nolan",
        generos: [
          { id: 1, nome: "Ficção Científica" },
          { id: 2, nome: "Ação" },
        ],
        media_avaliacoes: "8.5",
        total_avaliacoes: "10",
        elegivel_ranking: true,
      },
      {
        id: "2",
        titulo: "Interestelar",
        titulo_original: "Interstellar",
        diretor: "Christopher Nolan",
        generos: [{ id: 1, nome: "Ficção Científica" }],
        media_avaliacoes: null,
        total_avaliacoes: "0",
        elegivel_ranking: false,
      },
    ];

    mockQuery.mockResolvedValueOnce({
      rows: filmes,
    });

    const response = await request(app).get("/api/filmes");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body[0].titulo).toBe("A Origem");
    expect(response.body[1].titulo).toBe("Interestelar");
  });

  it("deve listar somente filmes elegíveis para o ranking", async () => {
    const filmes = [
      {
        id: "1",
        titulo: "A Origem",
        media_avaliacoes: "8.5",
        total_avaliacoes: "10",
      },
      {
        id: "2",
        titulo: "Interestelar",
        media_avaliacoes: "9.0",
        total_avaliacoes: "5",
      },
    ];

    mockQuery.mockResolvedValueOnce({
      rows: filmes,
    });

    const response = await request(app).get("/api/filmes/ranking");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(
      response.body.every((filme) => Number(filme.total_avaliacoes) >= 5),
    ).toBe(true);
  });

  it("deve retornar os detalhes de um filme existente", async () => {
    const filme = {
      id: "1",
      titulo: "A Origem",
      titulo_original: "Inception",
      sinopse: "Um ladrão invade os sonhos das pessoas.",
      data_lancamento: "2010-07-16",
      duracao: 148,
      poster_url: "https://exemplo.com/inception.jpg",
      diretor: "Christopher Nolan",
      generos: [
        { id: 1, nome: "Ficção Científica" },
        { id: 2, nome: "Ação" },
      ],
      media_avaliacoes: "8.5",
      total_avaliacoes: "10",
    };

    mockQuery.mockResolvedValueOnce({
      rows: [filme],
    });

    const response = await request(app).get("/api/filmes/1");

    expect(response.status).toBe(200);
    expect(response.body.titulo).toBe("A Origem");
    expect(response.body.diretor).toBe("Christopher Nolan");
    expect(response.body.generos).toHaveLength(2);
    expect(response.body.media_avaliacoes).toBe("8.5");
  });

  it("deve retornar 404 quando o filme não existir", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [],
    });

    const response = await request(app).get("/api/filmes/999999");

    expect(response.status).toBe(404);
  });
});
