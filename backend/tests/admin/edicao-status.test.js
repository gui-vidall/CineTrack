import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../../src/app.js";

const { mockQuery, mockConnect, mockClientQuery, mockRelease } = vi.hoisted(
  () => ({
    mockQuery: vi.fn(),
    mockConnect: vi.fn(),
    mockClientQuery: vi.fn(),
    mockRelease: vi.fn(),
  }),
);

vi.mock("../../src/config/database.js", () => ({
  pool: {
    query: mockQuery,
    connect: mockConnect,
  },
}));

vi.mock("../../src/config/email.js", () => ({
  sendEmail: vi.fn(),
}));

function gerarToken() {
  return jwt.sign({ sub: "2" }, process.env.JWT_SECRET);
}

function configurarAutenticacaoAdmin() {
  mockQuery.mockResolvedValueOnce({
    rows: [{ id: 2, ativo: true, perfil: "ADMIN" }],
  });
}

function configurarCliente() {
  mockConnect.mockResolvedValue({
    query: mockClientQuery,
    release: mockRelease,
  });

  mockClientQuery.mockResolvedValue({ rows: [] });
}

function dadosFilme() {
  return {
    titulo: "Duna: Parte Dois",
    titulo_original: "Dune: Part Two",
    sinopse: "Paul Atreides enfrenta novos desafios.",
    data_lancamento: "2024-02-29",
    duracao: 166,
    poster_url: "https://exemplo.com/duna2.jpg",
    diretor_id: 1,
    generos: [1, 2],
  };
}

describe("Edição e alteração de status do catálogo", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    process.env.JWT_SECRET = "segredo-teste-cinetrack";

    mockQuery.mockResolvedValue({ rows: [] });

    configurarCliente();
  });

  it("deve inicializar a estrutura de testes administrativos", () => {
    expect(mockQuery).toBeDefined();
    expect(mockConnect).toBeDefined();
    expect(mockClientQuery).toBeDefined();
    expect(mockRelease).toBeDefined();
  });

  it("deve atualizar um filme com dados válidos", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();
    const filme = dadosFilme();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({
        rows: [{ id: 10, ativo: true }],
      }) // Busca filme
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
      }) // Verifica diretor
      .mockResolvedValueOnce({
        rows: [{ id: 1 }, { id: 2 }],
      }) // Verifica gêneros
      .mockResolvedValueOnce({ rows: [] }) // UPDATE filme
      .mockResolvedValueOnce({ rows: [] }) // DELETE associações
      .mockResolvedValueOnce({ rows: [] }) // INSERT gênero 1
      .mockResolvedValueOnce({ rows: [] }) // INSERT gênero 2
      .mockResolvedValueOnce({ rows: [] }); // COMMIT

    const response = await request(app)
      .put("/api/admin/filmes/10")
      .set("Authorization", `Bearer ${token}`)
      .send(filme);

    expect(response.status).toBe(200);

    expect(mockClientQuery).toHaveBeenCalledWith("BEGIN");
    expect(mockClientQuery).toHaveBeenCalledWith("COMMIT");

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE filmes"),
      expect.any(Array),
    );

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("DELETE FROM filme_genero"),
      ["10"],
    );

    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar atualização com campos obrigatórios inválidos", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    const filme = {
      ...dadosFilme(),
      titulo: "",
    };

    const response = await request(app)
      .put("/api/admin/filmes/10")
      .set("Authorization", `Bearer ${token}`)
      .send(filme);

    expect(response.status).toBe(400);
    expect(mockConnect).not.toHaveBeenCalled();
  });

  it("deve rejeitar atualização com data inválida", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    const filme = {
      ...dadosFilme(),
      data_lancamento: "2024-02-30",
    };

    const response = await request(app)
      .put("/api/admin/filmes/10")
      .set("Authorization", `Bearer ${token}`)
      .send(filme);

    expect(response.status).toBe(400);
    expect(mockConnect).not.toHaveBeenCalled();
  });

  it("deve rejeitar atualização com duração inválida", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    const filme = {
      ...dadosFilme(),
      duracao: 0,
    };

    const response = await request(app)
      .put("/api/admin/filmes/10")
      .set("Authorization", `Bearer ${token}`)
      .send(filme);

    expect(response.status).toBe(400);
    expect(mockConnect).not.toHaveBeenCalled();
  });

  it("deve retornar 404 quando o filme não existir", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [] }); // Busca filme

    const response = await request(app)
      .put("/api/admin/filmes/999")
      .set("Authorization", `Bearer ${token}`)
      .send(dadosFilme());

    expect(response.status).toBe(404);
    expect(mockClientQuery).toHaveBeenCalledWith("ROLLBACK");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar atualização com diretor inexistente", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({
        rows: [{ id: 10 }],
      }) // Busca filme
      .mockResolvedValueOnce({ rows: [] }); // Busca diretor

    const filme = {
      ...dadosFilme(),
      diretor_id: 999,
    };

    const response = await request(app)
      .put("/api/admin/filmes/10")
      .set("Authorization", `Bearer ${token}`)
      .send(filme);

    expect(response.status).toBe(400);
    expect(mockClientQuery).toHaveBeenCalledWith("ROLLBACK");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar atualização com gêneros inexistentes ou inativos", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({
        rows: [{ id: 10 }],
      }) // Busca filme
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
      }) // Busca diretor
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
      }); // Busca gêneros: quantidade insuficiente

    const response = await request(app)
      .put("/api/admin/filmes/10")
      .set("Authorization", `Bearer ${token}`)
      .send(dadosFilme());

    expect(response.status).toBe(400);
    expect(mockClientQuery).toHaveBeenCalledWith("ROLLBACK");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve desativar um filme existente", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: 10,
          titulo: "Duna: Parte Dois",
          ativo: false,
          atualizado_em: "2026-11-17T10:00:00.000Z",
        },
      ],
    });

    const response = await request(app)
      .patch("/api/admin/filmes/10/status")
      .set("Authorization", `Bearer ${token}`)
      .send({ ativo: false });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("message");
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE filmes"),
      [false, "10"],
    );
  });

  it("deve reativar um filme existente", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: 10,
          titulo: "Duna: Parte Dois",
          ativo: true,
          atualizado_em: "2026-11-17T10:00:00.000Z",
        },
      ],
    });

    const response = await request(app)
      .patch("/api/admin/filmes/10/status")
      .set("Authorization", `Bearer ${token}`)
      .send({ ativo: true });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("message");
  });

  it("deve desativar um gênero existente", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: 5,
          nome: "Comédia",
          ativo: false,
        },
      ],
    });

    const response = await request(app)
      .patch("/api/admin/generos/5/status")
      .set("Authorization", `Bearer ${token}`)
      .send({ ativo: false });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("message");
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE generos"),
      [false, "5"],
    );
  });

  it("deve reativar um gênero existente", async () => {
    configurarAutenticacaoAdmin();

    const token = gerarToken();

    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          id: 5,
          nome: "Comédia",
          ativo: true,
        },
      ],
    });

    const response = await request(app)
      .patch("/api/admin/generos/5/status")
      .set("Authorization", `Bearer ${token}`)
      .send({ ativo: true });

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("message");
  });
});
