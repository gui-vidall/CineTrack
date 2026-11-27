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

const dadosHistorico = () => ({
  id: 10,
  usuario_id: 2,
  filme_id: 1,
  assistido_em: "2026-11-17T10:00:00.000Z",
});

describe("Histórico de filmes", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    process.env.JWT_SECRET = "segredo-teste-cinetrack";

    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0,
    });
  });

  it("deve inicializar a estrutura de testes do histórico", () => {
    expect(app).toBeDefined();
    expect(mockQuery).toBeDefined();
  });

  it("deve listar o histórico do usuário autenticado", async () => {
    configurarAutenticacao();

    const registros = [
      {
        ...dadosHistorico(),
        titulo: "A Origem",
        data_lancamento: "2010-07-16",
        poster_url: "https://exemplo.com/poster.jpg",
        diretor: "Christopher Nolan",
      },
    ];

    mockQuery.mockResolvedValueOnce({
      rows: registros,
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .get("/api/historico")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.historico).toEqual(registros);

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("WHERE h.usuario_id = $1");
    expect(mockQuery.mock.calls[1][1]).toEqual(["2"]);
  });

  it("deve retornar uma lista vazia quando o usuário não possuir histórico", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .get("/api/historico")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      historico: [],
    });
  });

  it("deve registrar um filme no histórico com sucesso", async () => {
    configurarAutenticacao();

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({
        rows: [dadosHistorico()],
        rowCount: 1,
      });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/historico")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Histórico atualizado com sucesso.");
    expect(response.body.registro).toEqual(dadosHistorico());

    expect(mockQuery).toHaveBeenCalledTimes(3);

    expect(mockQuery.mock.calls[1][0]).toContain(
      "WHERE id = $1 AND ativo = TRUE",
    );

    expect(mockQuery.mock.calls[2][0]).toContain(
      "ON CONFLICT (usuario_id, filme_id)",
    );

    expect(mockQuery.mock.calls[2][0]).toContain("DO UPDATE SET");

    expect(mockQuery.mock.calls[2][1]).toEqual(["2", "1"]);
  });

  it("deve atualizar o registro existente sem duplicar o filme no histórico", async () => {
    configurarAutenticacao();

    const registroAtualizado = {
      ...dadosHistorico(),
      assistido_em: "2026-11-17T12:00:00.000Z",
    };

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({
        rows: [registroAtualizado],
        rowCount: 1,
      });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/historico")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(200);
    expect(response.body.registro).toEqual(registroAtualizado);

    const sqlRegistro = mockQuery.mock.calls[2][0];

    expect(sqlRegistro).toContain("ON CONFLICT (usuario_id, filme_id)");
    expect(sqlRegistro).toContain("assistido_em = CURRENT_TIMESTAMP");
  });

  it("deve rejeitar o registro com identificador de filme inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/historico")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");

    // Apenas o middleware de autenticação deve consultar o banco.
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar o registro sem identificador de filme", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/historico")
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
      .post("/api/historico")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 999 });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");

    // Não deve tentar inserir o filme no histórico.
    expect(mockQuery).toHaveBeenCalledTimes(2);
  });

  it("deve remover um filme do histórico do usuário autenticado", async () => {
    configurarAutenticacao();

    const registro = dadosHistorico();

    mockQuery.mockResolvedValueOnce({
      rows: [registro],
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/historico/1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
      "Filme removido do histórico com sucesso.",
    );
    expect(response.body.registro).toEqual(registro);

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain(
      "DELETE FROM historico_filmes",
    );
    expect(mockQuery.mock.calls[1][0]).toContain("AND usuario_id = $2");
    expect(mockQuery.mock.calls[1][1]).toEqual(["1", "2"]);
  });

  it("deve rejeitar a remoção com identificador de filme inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/historico/abc")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve retornar 404 quando o filme não estiver no histórico do usuário", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/historico/999")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Filme não encontrado no seu histórico.",
    );

    expect(mockQuery.mock.calls[1][1]).toEqual(["999", "2"]);
  });

  it("deve retornar erro 500 quando falhar a consulta do histórico", async () => {
    configurarAutenticacao();

    mockQuery.mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const token = gerarToken();

    const response = await request(app)
      .get("/api/historico")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível consultar seu histórico.",
    );
  });

  it("deve retornar erro 500 quando falhar o registro no histórico", async () => {
    configurarAutenticacao();

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      })
      .mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const token = gerarToken();

    const response = await request(app)
      .post("/api/historico")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível registrar o filme no histórico.",
    );
  });

  it("deve retornar erro 500 quando falhar a remoção do histórico", async () => {
    configurarAutenticacao();

    mockQuery.mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/historico/1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível remover o filme do histórico.",
    );
  });
});
