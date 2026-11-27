import { describe, it, expect, beforeEach, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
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

const configurarAutenticacao = () => {
  mockQuery.mockResolvedValueOnce({
    rows: [{ id: 2, ativo: true, perfil: "USER" }],
  });
};

const gerarToken = () => {
  return jwt.sign({ sub: "2" }, process.env.JWT_SECRET, { expiresIn: "1h" });
};

const dadosFavorito = () => ({
  id: 10,
  usuario_id: 2,
  filme_id: 1,
});

describe("Favoritos de filmes", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    process.env.JWT_SECRET = "segredo-teste-cinetrack";

    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0,
    });
  });

  it("deve inicializar a estrutura de testes de favoritos", () => {
    expect(app).toBeDefined();
    expect(mockQuery).toBeDefined();
  });

  it("deve listar os favoritos do usuário autenticado", async () => {
    configurarAutenticacao();

    const favoritos = [
      {
        filme_id: 1,
        titulo: "A Origem",
        data_lancamento: "2010-07-16",
        poster_url: "https://exemplo.com/poster.jpg",
        diretor: "Christopher Nolan",
      },
    ];

    mockQuery.mockResolvedValueOnce({
      rows: favoritos,
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .get("/api/favoritos")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.favoritos).toEqual(favoritos);

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("WHERE fav.usuario_id = $1");
    expect(mockQuery.mock.calls[1][0]).toContain("AND f.ativo = TRUE");
    expect(mockQuery.mock.calls[1][1]).toEqual(["2"]);
  });

  it("deve retornar uma lista vazia quando o usuário não possuir favoritos", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .get("/api/favoritos")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      favoritos: [],
    });
  });

  it("deve adicionar um filme aos favoritos com sucesso", async () => {
    configurarAutenticacao();

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({
        rows: [dadosFavorito()],
        rowCount: 1,
      });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Filme adicionado aos favoritos.");
    expect(response.body.favorito).toEqual(dadosFavorito());

    expect(mockQuery).toHaveBeenCalledTimes(3);

    expect(mockQuery.mock.calls[1][0]).toContain(
      "WHERE id = $1 AND ativo = TRUE",
    );

    expect(mockQuery.mock.calls[2][0]).toContain("INSERT INTO favoritos");
    expect(mockQuery.mock.calls[2][0]).toContain(
      "ON CONFLICT (usuario_id, filme_id)",
    );
    expect(mockQuery.mock.calls[2][0]).toContain("DO NOTHING");
    expect(mockQuery.mock.calls[2][1]).toEqual(["2", "1"]);
  });

  it("deve informar quando o filme já estiver nos favoritos", async () => {
    configurarAutenticacao();

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({
        rows: [],
        rowCount: 0,
      });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
      "Este filme já está nos seus favoritos.",
    );
    expect(response.body.favorito).toBeNull();

    expect(mockQuery.mock.calls[2][0]).toContain(
      "ON CONFLICT (usuario_id, filme_id)",
    );
    expect(mockQuery.mock.calls[2][0]).toContain("DO NOTHING");
  });

  it("deve rejeitar a adição com identificador de filme inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar a adição sem identificador de filme", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve retornar 404 quando o filme não existir ou estiver inativo", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 999 });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");

    expect(mockQuery).toHaveBeenCalledTimes(2);
  });

  it("deve remover um filme dos favoritos do usuário autenticado", async () => {
    configurarAutenticacao();

    const favorito = dadosFavorito();

    mockQuery.mockResolvedValueOnce({
      rows: [favorito],
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/favoritos/1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Filme removido dos favoritos.");
    expect(response.body.favorito).toEqual(favorito);

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("DELETE FROM favoritos");
    expect(mockQuery.mock.calls[1][0]).toContain("AND usuario_id = $2");
    expect(mockQuery.mock.calls[1][1]).toEqual(["1", "2"]);
  });

  it("deve rejeitar a remoção com identificador de filme inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/favoritos/abc")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve retornar 404 quando o filme não estiver nos favoritos do usuário", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/favoritos/999")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Filme não encontrado nos seus favoritos.",
    );

    expect(mockQuery.mock.calls[1][1]).toEqual(["999", "2"]);
  });

  it("deve retornar erro 500 quando falhar a consulta dos favoritos", async () => {
    configurarAutenticacao();

    mockQuery.mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const token = gerarToken();

    const response = await request(app)
      .get("/api/favoritos")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível consultar seus favoritos.",
    );
  });

  it("deve retornar erro 500 quando falhar a adição aos favoritos", async () => {
    configurarAutenticacao();

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      })
      .mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const token = gerarToken();

    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível adicionar o filme aos favoritos.",
    );
  });

  it("deve retornar erro 500 quando falhar a remoção dos favoritos", async () => {
    configurarAutenticacao();

    mockQuery.mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/favoritos/1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível remover o filme dos favoritos.",
    );
  });
});
