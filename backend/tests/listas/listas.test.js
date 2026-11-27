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

const dadosLista = () => ({
  id: 10,
  nome: "Filmes favoritos",
  descricao: "Minha seleção de filmes.",
  criada_em: "2026-11-17T10:00:00.000Z",
  atualizada_em: "2026-11-17T10:00:00.000Z",
});

describe("Listas pessoais", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    process.env.JWT_SECRET = "segredo-teste-cinetrack";

    mockQuery.mockResolvedValue({
      rows: [],
      rowCount: 0,
    });
  });

  it("deve inicializar a estrutura de testes de listas", () => {
    expect(app).toBeDefined();
    expect(mockQuery).toBeDefined();
  });

  it("deve listar as listas do usuário autenticado", async () => {
    configurarAutenticacao();

    const listas = [
      {
        ...dadosLista(),
        total_filmes: 5,
      },
    ];

    mockQuery.mockResolvedValueOnce({
      rows: listas,
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .get("/api/listas")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.listas).toEqual(listas);

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("WHERE l.usuario_id = $1");
    expect(mockQuery.mock.calls[1][1]).toEqual(["2"]);
  });

  it("deve retornar uma lista vazia quando o usuário não possuir listas", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .get("/api/listas")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      listas: [],
    });
  });

  it("deve criar uma lista com dados válidos", async () => {
    configurarAutenticacao();

    const listaCriada = dadosLista();

    mockQuery.mockResolvedValueOnce({
      rows: [listaCriada],
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "  Filmes favoritos  ",
        descricao: "  Minha seleção de filmes.  ",
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Lista criada com sucesso.");

    expect(response.body.lista).toEqual({
      ...listaCriada,
      total_filmes: 0,
    });

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("INSERT INTO listas");
    expect(mockQuery.mock.calls[1][1]).toEqual([
      "2",
      "Filmes favoritos",
      "Minha seleção de filmes.",
    ]);
  });

  it("deve rejeitar a criação quando o nome não for informado", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({ descricao: "Minha seleção." });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O nome da lista é obrigatório.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar a criação quando o nome estiver vazio ou contiver apenas espaços", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "   " });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O nome da lista é obrigatório.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar a descrição quando não for um texto válido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "Filmes favoritos",
        descricao: 123,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A descrição deve ser um texto válido.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve retornar 409 quando o usuário já possuir uma lista com o mesmo nome", async () => {
    configurarAutenticacao();

    mockQuery.mockRejectedValueOnce({
      code: "23505",
    });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Filmes favoritos" });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "Você já possui uma lista com esse nome.",
    );
  });

  it("deve retornar 400 quando um campo ultrapassar o limite de caracteres", async () => {
    configurarAutenticacao();

    mockQuery.mockRejectedValueOnce({
      code: "22001",
    });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Uma lista válida" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Um dos campos ultrapassou o limite de caracteres permitido.",
    );
  });

  it("deve editar uma lista do usuário autenticado", async () => {
    configurarAutenticacao();

    const listaAtualizada = {
      ...dadosLista(),
      nome: "Ficção científica",
      descricao: "Filmes de ficção científica.",
    };

    mockQuery.mockResolvedValueOnce({
      rows: [listaAtualizada],
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .put("/api/listas/10")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "  Ficção científica  ",
        descricao: "  Filmes de ficção científica.  ",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Lista atualizada com sucesso.");
    expect(response.body.lista).toEqual(listaAtualizada);

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("UPDATE listas");
    expect(mockQuery.mock.calls[1][0]).toContain("AND usuario_id = $4");
    expect(mockQuery.mock.calls[1][1]).toEqual([
      "Ficção científica",
      "Filmes de ficção científica.",
      "10",
      "2",
    ]);
  });

  it("deve retornar 404 ao tentar editar uma lista inexistente ou de outro usuário", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .put("/api/listas/10")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "Nova lista",
        descricao: "Descrição.",
      });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");

    expect(mockQuery.mock.calls[1][1]).toEqual([
      "Nova lista",
      "Descrição.",
      "10",
      "2",
    ]);
  });

  it("deve rejeitar a edição com identificador de lista inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .put("/api/listas/abc")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "Nova lista",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de lista inválido.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar a edição quando o nome não for informado", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .put("/api/listas/10")
      .set("Authorization", `Bearer ${token}`)
      .send({ descricao: "Nova descrição." });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O nome da lista é obrigatório.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar a edição quando o nome estiver vazio", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .put("/api/listas/10")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "   " });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O nome da lista é obrigatório.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar a edição quando a descrição não for um texto válido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .put("/api/listas/10")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "Nova lista",
        descricao: 123,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A descrição deve ser um texto válido.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve retornar 409 ao editar uma lista para um nome já utilizado", async () => {
    configurarAutenticacao();

    mockQuery.mockRejectedValueOnce({
      code: "23505",
    });

    const token = gerarToken();

    const response = await request(app)
      .put("/api/listas/10")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Filmes favoritos" });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "Você já possui uma lista com esse nome.",
    );
  });

  it("deve excluir uma lista do usuário autenticado", async () => {
    configurarAutenticacao();

    const listaExcluida = {
      id: 10,
      nome: "Filmes favoritos",
    };

    mockQuery.mockResolvedValueOnce({
      rows: [listaExcluida],
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/10")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Lista excluída com sucesso.");
    expect(response.body.lista).toEqual(listaExcluida);

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockQuery.mock.calls[1][0]).toContain("DELETE FROM listas");
    expect(mockQuery.mock.calls[1][0]).toContain("AND usuario_id = $2");
    expect(mockQuery.mock.calls[1][1]).toEqual(["10", "2"]);
  });

  it("deve retornar 404 ao tentar excluir uma lista inexistente ou de outro usuário", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/10")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");
  });

  it("deve rejeitar a exclusão com identificador de lista inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/abc")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de lista inválido.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve listar os filmes de uma lista do usuário autenticado", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
    });

    const filmes = [
      { id: 1, titulo: "A Origem" },
      { id: 2, titulo: "Interestelar" },
    ];

    mockQuery.mockResolvedValueOnce({ rows: filmes });

    const token = gerarToken();

    const response = await request(app)
      .get("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.filmes).toEqual(filmes);
    expect(mockQuery).toHaveBeenCalledTimes(3);
    expect(mockQuery.mock.calls[1][1]).toEqual(["10", "2"]);
  });

  it("deve retornar uma lista vazia quando não houver filmes na lista", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
    });

    mockQuery.mockResolvedValueOnce({ rows: [] });

    const token = gerarToken();

    const response = await request(app)
      .get("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.filmes).toEqual([]);
  });

  it("deve retornar 404 ao consultar uma lista inexistente ou de outro usuário", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .get("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");
  });

  it("deve rejeitar a consulta de filmes com identificador de lista inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .get("/api/listas/abc/filmes")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de lista inválido.");
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve retornar 500 quando ocorrer um erro ao consultar os filmes da lista", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
    });

    mockQuery.mockRejectedValueOnce(new Error("Erro simulado no banco"));

    const token = gerarToken();

    const response = await request(app)
      .get("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível consultar os filmes da lista.",
    );
  });

  it("deve adicionar um filme ativo à lista do usuário", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
      rowCount: 1,
    });

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 1 }],
      rowCount: 1,
    });

    const associacao = {
      lista_id: 10,
      filme_id: 1,
    };

    mockQuery.mockResolvedValueOnce({
      rows: [associacao],
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty("filme");
    expect(mockQuery).toHaveBeenCalledTimes(4);
    expect(mockQuery.mock.calls[1][1]).toEqual(["10", "2"]);
    expect(mockQuery.mock.calls[2][1]).toEqual(["1"]);
    expect(mockQuery.mock.calls[3][1]).toEqual(["10", "1"]);
  });

  it("deve rejeitar a adição quando o identificador da lista for inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas/abc/filmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de lista inválido.");
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar a adição quando o identificador do filme for inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: "abc" });

    expect(response.status).toBe(400);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve retornar 404 ao tentar adicionar filme a uma lista inexistente ou de outro usuário", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");
    expect(mockQuery).toHaveBeenCalledTimes(2);
  });

  it("deve retornar 404 ao tentar adicionar um filme inexistente ou inativo", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
      rowCount: 1,
    });

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 999 });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");
    expect(mockQuery).toHaveBeenCalledTimes(3);
  });

  it("deve retornar 409 quando o filme já estiver presente na lista", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
      rowCount: 1,
    });

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 1 }],
      rowCount: 1,
    });

    mockQuery.mockRejectedValueOnce({
      code: "23505",
    });

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Este filme já está presente na lista.");
  });

  it("deve retornar 500 quando ocorrer um erro ao adicionar filme à lista", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
      rowCount: 1,
    });

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 1 }],
      rowCount: 1,
    });

    mockQuery.mockRejectedValueOnce(new Error("Erro simulado no banco"));

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas/10/filmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: 1 });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível adicionar o filme à lista.",
    );
  });

  it("deve remover um filme da lista do usuário autenticado", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
      rowCount: 1,
    });

    const associacaoRemovida = {
      lista_id: 10,
      filme_id: 1,
    };

    mockQuery.mockResolvedValueOnce({
      rows: [associacaoRemovida],
      rowCount: 1,
    });

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/10/filmes/1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(mockQuery).toHaveBeenCalledTimes(3);
    expect(mockQuery.mock.calls[1][1]).toEqual(["10", "2"]);
    expect(mockQuery.mock.calls[2][1]).toEqual(["10", "1"]);
  });

  it("deve rejeitar a remoção quando o identificador da lista for inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/abc/filmes/1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar a remoção quando o identificador do filme for inválido", async () => {
    configurarAutenticacao();

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/10/filmes/abc")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve retornar 404 ao tentar remover filme de uma lista inexistente ou de outro usuário", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/10/filmes/1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");
    expect(mockQuery).toHaveBeenCalledTimes(2);
  });

  it("deve retornar 404 quando o filme não estiver presente na lista", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
      rowCount: 1,
    });

    mockQuery.mockResolvedValueOnce({
      rows: [],
      rowCount: 0,
    });

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/10/filmes/1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(mockQuery).toHaveBeenCalledTimes(3);
  });

  it("deve retornar 500 quando ocorrer um erro ao remover filme da lista", async () => {
    configurarAutenticacao();

    mockQuery.mockResolvedValueOnce({
      rows: [{ id: 10 }],
      rowCount: 1,
    });

    mockQuery.mockRejectedValueOnce(new Error("Erro simulado no banco"));

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/10/filmes/1")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível remover o filme da lista.",
    );
  });

  it("deve retornar 500 quando ocorrer um erro ao listar as listas", async () => {
    configurarAutenticacao();
    mockQuery.mockRejectedValueOnce(new Error("Erro simulado no banco"));

    const token = gerarToken();

    const response = await request(app)
      .get("/api/listas")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível consultar suas listas.",
    );
  });

  it("deve retornar 500 quando ocorrer um erro ao criar uma lista", async () => {
    configurarAutenticacao();
    mockQuery.mockRejectedValueOnce(new Error("Erro simulado no banco"));

    const token = gerarToken();

    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Minha lista" });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Não foi possível criar a lista.");
  });

  it("deve retornar 500 quando ocorrer um erro ao editar uma lista", async () => {
    configurarAutenticacao();
    mockQuery.mockRejectedValueOnce(new Error("Erro simulado no banco"));

    const token = gerarToken();

    const response = await request(app)
      .put("/api/listas/10")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Lista atualizada" });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Não foi possível atualizar a lista.");
  });

  it("deve retornar 500 quando ocorrer um erro ao excluir uma lista", async () => {
    configurarAutenticacao();
    mockQuery.mockRejectedValueOnce(new Error("Erro simulado no banco"));

    const token = gerarToken();

    const response = await request(app)
      .delete("/api/listas/10")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(500);
    expect(response.body.message).toBe("Não foi possível excluir a lista.");
  });
});
