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

function gerarToken() {
  return jwt.sign({ sub: "2" }, process.env.JWT_SECRET);
}

function configurarAutenticacao() {
  mockQuery.mockResolvedValueOnce({
    rows: [
      {
        id: 2,
        ativo: true,
        perfil: "USER",
      },
    ],
  });
}

function dadosAvaliacao() {
  return {
    filme_id: 1,
    nota: 4.5,
    comentario: "Excelente filme!",
  };
}

describe("Avaliações de filmes", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    process.env.JWT_SECRET = "segredo-teste-cinetrack";

    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0,
    });
  });

  it("deve inicializar a estrutura de testes de avaliações", () => {
    expect(mockQuery).toBeDefined();
  });

  it("deve registrar uma avaliação com dados válidos", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      }) // Verifica filme ativo
      .mockResolvedValueOnce({
        rows: [
          {
            id: 15,
            usuario_id: 2,
            filme_id: 1,
            nota: 4.5,
            comentario: "Excelente filme!",
          },
        ],
        rowCount: 1,
      }); // Registra avaliação

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send(dadosAvaliacao());

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Avaliação registrada com sucesso.");

    expect(response.body.avaliacao.nota).toBe(4.5);
    expect(response.body.avaliacao.comentario).toBe("Excelente filme!");

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("ON CONFLICT (usuario_id, filme_id)"),
      ["2", "1", 4.5, "Excelente filme!"],
    );
  });

  it("deve rejeitar nota inferior a 0,5", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...dadosAvaliacao(),
        nota: 0,
      });

    expect(response.status).toBe(400);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar nota superior a 5", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...dadosAvaliacao(),
        nota: 5.5,
      });

    expect(response.status).toBe(400);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar nota fora dos intervalos de 0,5", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...dadosAvaliacao(),
        nota: 3.7,
      });

    expect(response.status).toBe(400);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar nota não numérica", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...dadosAvaliacao(),
        nota: "excelente",
      });

    expect(response.status).toBe(400);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar comentário que não seja texto", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...dadosAvaliacao(),
        comentario: 123,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "O comentário deve ser um texto válido.",
    );

    // Apenas a consulta de autenticação deve ocorrer.
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar comentário com mais de 1000 caracteres", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...dadosAvaliacao(),
        comentario: "A".repeat(1001),
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "O comentário deve ter no máximo 1000 caracteres.",
    );

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve converter comentário vazio em null", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 20,
            usuario_id: 2,
            filme_id: 1,
            nota: 4.5,
            comentario: null,
          },
        ],
        rowCount: 1,
      });

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...dadosAvaliacao(),
        comentario: "   ",
      });

    expect(response.status).toBe(200);
    expect(response.body.avaliacao.comentario).toBeNull();

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO avaliacoes"),
      ["2", "1", 4.5, null],
    );
  });

  it("deve atualizar uma avaliação existente sem duplicá-la", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      }) // Verifica filme ativo
      .mockResolvedValueOnce({
        rows: [
          {
            id: 15,
            usuario_id: 2,
            filme_id: 1,
            nota: 5,
            comentario: "Mudei de opinião: obra-prima!",
          },
        ],
        rowCount: 1,
      }); // Atualiza avaliação existente

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        filme_id: 1,
        nota: 5,
        comentario: "Mudei de opinião: obra-prima!",
      });

    expect(response.status).toBe(200);
    expect(response.body.avaliacao.id).toBe(15);
    expect(response.body.avaliacao.nota).toBe(5);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("ON CONFLICT (usuario_id, filme_id)"),
      ["2", "1", 5, "Mudei de opinião: obra-prima!"],
    );

    expect(mockQuery).toHaveBeenCalledTimes(3);
  });

  it("deve rejeitar avaliação de filme inexistente ou inativo", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send(dadosAvaliacao());

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");

    // Não deve tentar inserir a avaliação.
    expect(mockQuery).toHaveBeenCalledTimes(2);
  });

  it("deve rejeitar identificador de filme inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        ...dadosAvaliacao(),
        filme_id: -1,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");

    // Apenas a autenticação deve consultar o banco.
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve listar as avaliações do usuário autenticado", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const avaliacoes = [
      {
        id: 15,
        filme_id: 1,
        nota: 4.5,
        comentario: "Excelente filme!",
        titulo: "A Origem",
        titulo_original: "Inception",
      },
      {
        id: 16,
        filme_id: 2,
        nota: 5,
        comentario: null,
        titulo: "Interestelar",
        titulo_original: "Interstellar",
      },
    ];

    mockQuery.mockResolvedValueOnce({
      rows: avaliacoes,
      rowCount: 2,
    });

    const response = await request(app)
      .get("/api/avaliacoes/minhas")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.avaliacoes).toHaveLength(2);
    expect(response.body.avaliacoes[0].titulo).toBe("A Origem");
    expect(response.body.avaliacoes[1].titulo).toBe("Interestelar");

    expect(mockQuery).toHaveBeenLastCalledWith(
      expect.stringContaining("WHERE a.usuario_id = $1"),
      ["2"],
    );
  });

  it("deve listar as avaliações públicas de um filme", async () => {
    const avaliacoes = [
      {
        id: 15,
        nota: 4.5,
        comentario: "Excelente filme!",
        usuario_nome: "Usuário A",
      },
      {
        id: 16,
        nota: 5,
        comentario: "Obra-prima!",
        usuario_nome: "Usuário B",
      },
    ];

    mockQuery
      .mockResolvedValueOnce({
        rows: [{ id: 1 }],
        rowCount: 1,
      }) // Verifica filme ativo
      .mockResolvedValueOnce({
        rows: avaliacoes,
        rowCount: 2,
      }); // Consulta avaliações

    const response = await request(app).get("/api/avaliacoes/filme/1");

    expect(response.status).toBe(200);
    expect(response.body.filme_id).toBe("1");
    expect(response.body.total_avaliacoes).toBe(2);
    expect(response.body.avaliacoes).toHaveLength(2);
    expect(response.body.avaliacoes[0].usuario_nome).toBe("Usuário A");

    expect(mockQuery).toHaveBeenLastCalledWith(
      expect.stringContaining("AND u.ativo = TRUE"),
      ["1"],
    );
  });

  it("deve rejeitar consulta pública com identificador de filme inválido", async () => {
    const response = await request(app).get("/api/avaliacoes/filme/abc");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve retornar 404 ao consultar avaliações de filme inexistente ou inativo", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const response = await request(app).get("/api/avaliacoes/filme/999");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");

    // Não deve consultar avaliações após encontrar o filme ausente.
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve retornar erro 500 quando falhar a consulta das avaliações do usuário", async () => {
    configurarAutenticacao();

    mockQuery.mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const token = gerarToken();

    const response = await request(app)
      .get("/api/avaliacoes/minhas")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível consultar suas avaliações.",
    );
  });

  it("deve retornar erro 500 quando falhar a consulta pública das avaliações", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 1 }],
      rowCount: 1,
    });

    mockQuery.mockRejectedValueOnce(new Error("Falha simulada no banco"));

    const response = await request(app).get("/api/avaliacoes/filme/1");

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível consultar as avaliações do filme.",
    );
  });
});
