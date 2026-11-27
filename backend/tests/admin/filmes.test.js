import { beforeEach, describe, it, expect, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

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

function configurarCliente() {
  mockClientQuery.mockReset();
  mockRelease.mockReset();

  mockConnect.mockResolvedValue({
    query: mockClientQuery,
    release: mockRelease,
  });

  mockClientQuery.mockResolvedValue({
    rows: [],
  });
}

function dadosFilme(overrides = {}) {
  return {
    titulo: "Duna",
    titulo_original: "Dune",
    sinopse: "Uma jornada pelo planeta Arrakis.",
    data_lancamento: "2021-10-21",
    duracao: 155,
    poster_url: "https://exemplo.com/duna.jpg",
    diretor_id: 1,
    generos: [1, 2],
    ...overrides,
  };
}

describe("Cadastro administrativo de filmes", () => {
  beforeEach(() => {
    mockQuery.mockReset();
    mockConnect.mockReset();
    mockClientQuery.mockReset();
    mockRelease.mockReset();

    process.env.JWT_SECRET = JWT_SECRET;

    mockQuery.mockResolvedValue({
      rows: [],
    });

    configurarCliente();
  });

  it("deve cadastrar um filme com dados válidos e associar seus gêneros", async () => {
    configurarAutenticacaoAdmin();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // diretor
      .mockResolvedValueOnce({
        rows: [{ id: 1 }, { id: 2 }],
      }) // gêneros ativos
      .mockResolvedValueOnce({
        rows: [
          {
            id: 10,
            titulo: "Duna",
            diretor_id: 1,
            duracao: 155,
          },
        ],
      }) // INSERT filme
      .mockResolvedValueOnce({ rows: [] }) // gênero 1
      .mockResolvedValueOnce({ rows: [] }) // gênero 2
      .mockResolvedValueOnce({ rows: [] }); // COMMIT

    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send(dadosFilme());

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Filme cadastrado com sucesso.");

    expect(response.body.filme).toMatchObject({
      id: 10,
      titulo: "Duna",
      diretor_id: 1,
      duracao: 155,
    });

    expect(response.body.generos).toEqual([1, 2]);

    expect(mockConnect).toHaveBeenCalledTimes(1);
    expect(mockClientQuery).toHaveBeenCalledWith("BEGIN");
    expect(mockClientQuery).toHaveBeenCalledWith("COMMIT");
    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO filme_genero"),
      [10, 1],
    );
    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO filme_genero"),
      [10, 2],
    );

    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve permitir cadastrar um filme sem gêneros", async () => {
    configurarAutenticacaoAdmin();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // diretor
      .mockResolvedValueOnce({
        rows: [{ id: 11, titulo: "Interestelar" }],
      }) // INSERT filme
      .mockResolvedValueOnce({ rows: [] }); // COMMIT

    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send(
        dadosFilme({
          titulo: "Interestelar",
          diretor_id: 1,
          generos: [],
        }),
      );

    expect(response.status).toBe(201);
    expect(response.body.generos).toEqual([]);

    expect(mockClientQuery).toHaveBeenCalledWith("COMMIT");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar campos obrigatórios inválidos", async () => {
    configurarAutenticacaoAdmin();
    const token = gerarToken();

    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${token}`)
      .send(
        dadosFilme({
          titulo: "   ",
        }),
      );

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Verifique os campos obrigatórios do filme.",
    );

    expect(mockConnect).not.toHaveBeenCalled();
  });

  it("deve rejeitar data fora do formato YYYY-MM-DD", async () => {
    configurarAutenticacaoAdmin();
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send(
        dadosFilme({
          data_lancamento: "21/10/2021",
        }),
      );

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "A data de lançamento deve estar no formato YYYY-MM-DD.",
    );

    expect(mockConnect).not.toHaveBeenCalled();
  });

  it("deve rejeitar duração inválida ou menor que um", async () => {
    configurarAutenticacaoAdmin();
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send(
        dadosFilme({
          duracao: 0,
        }),
      );

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Verifique os campos obrigatórios do filme.",
    );

    expect(mockConnect).not.toHaveBeenCalled();
  });

  it("deve rejeitar diretor inexistente", async () => {
    configurarAutenticacaoAdmin();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [] }) // diretor inexistente
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send(dadosFilme());

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "O diretor informado não foi encontrado.",
    );

    expect(mockClientQuery).toHaveBeenCalledWith("ROLLBACK");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar gêneros inexistentes ou desativados", async () => {
    configurarAutenticacaoAdmin();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // diretor
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
      }) // apenas um gênero ativo
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send(dadosFilme());

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Um ou mais gêneros não existem ou estão desativados.",
    );

    expect(mockClientQuery).toHaveBeenCalledWith("ROLLBACK");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar lista de gêneros com identificadores duplicados", async () => {
    configurarAutenticacaoAdmin();
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send(
        dadosFilme({
          generos: [1, 1],
        }),
      );

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A lista de gêneros é inválida.");

    expect(mockConnect).not.toHaveBeenCalled();
  });

  it("deve executar rollback e retornar erro quando ocorrer falha no banco", async () => {
    configurarAutenticacaoAdmin();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockResolvedValueOnce({ rows: [{ id: 1 }] }) // diretor
      .mockResolvedValueOnce({
        rows: [{ id: 1 }, { id: 2 }],
      }) // gêneros
      .mockRejectedValueOnce(new Error("Falha simulada no banco")) // INSERT filme
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send(dadosFilme());

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Erro interno ao cadastrar filme.");

    expect(mockClientQuery).toHaveBeenCalledWith("ROLLBACK");
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve liberar a conexão mesmo quando ocorrer erro no banco", async () => {
    configurarAutenticacaoAdmin();

    mockClientQuery
      .mockResolvedValueOnce({ rows: [] }) // BEGIN
      .mockRejectedValueOnce(new Error("Falha simulada no banco")) // consulta diretor
      .mockResolvedValueOnce({ rows: [] }); // ROLLBACK

    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${gerarToken()}`)
      .send(dadosFilme());

    expect(response.status).toBe(500);
    expect(mockRelease).toHaveBeenCalledTimes(1);
  });
});
