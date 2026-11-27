import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import app from "../../src/app.js";
import { pool } from "../../src/config/database.js";

let diretor;
let filme;
let filmeInativo;
let usuario;
let outroUsuario;
let token;
let outroToken;
let lista;
let segundaLista;
let listaOutroUsuario;

const prefixo = `Integracao Listas ${Date.now()}`;

beforeAll(async () => {
  const senhaHash = await bcrypt.hash("SenhaTeste123", 10);

  const diretorResult = await pool.query(
    `INSERT INTO diretores (nome)
     VALUES ($1)
     RETURNING id`,
    [`${prefixo} Diretor`],
  );

  diretor = diretorResult.rows[0];

  const usuarioResult = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash)
     VALUES ($1, $2, $3)
     RETURNING id, nome, email`,
    [
      `${prefixo} Usuario 1`,
      `listas-1-${Date.now()}@cinetrack.test`,
      senhaHash,
    ],
  );

  usuario = usuarioResult.rows[0];

  const outroUsuarioResult = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash)
     VALUES ($1, $2, $3)
     RETURNING id, nome, email`,
    [
      `${prefixo} Usuario 2`,
      `listas-2-${Date.now()}@cinetrack.test`,
      senhaHash,
    ],
  );

  outroUsuario = outroUsuarioResult.rows[0];

  const filmeResult = await pool.query(
    `INSERT INTO filmes (
      diretor_id,
      titulo,
      data_lancamento,
      duracao
    )
    VALUES ($1, $2, $3, $4)
    RETURNING id, titulo`,
    [diretor.id, `${prefixo} Filme Ativo`, "2025-01-01", 120],
  );

  filme = filmeResult.rows[0];

  const filmeInativoResult = await pool.query(
    `INSERT INTO filmes (
      diretor_id,
      titulo,
      data_lancamento,
      duracao,
      ativo
    )
    VALUES ($1, $2, $3, $4, FALSE)
    RETURNING id`,
    [diretor.id, `${prefixo} Filme Inativo`, "2025-01-01", 100],
  );

  filmeInativo = filmeInativoResult.rows[0];

  const login = await request(app).post("/api/auth/login").send({
    email: usuario.email,
    senha: "SenhaTeste123",
  });

  const outroLogin = await request(app).post("/api/auth/login").send({
    email: outroUsuario.email,
    senha: "SenhaTeste123",
  });

  if (login.status !== 200 || outroLogin.status !== 200) {
    throw new Error("Não foi possível autenticar os usuários de teste.");
  }

  token = login.body.token;
  outroToken = outroLogin.body.token;

  const listaResult = await pool.query(
    `INSERT INTO listas (usuario_id, nome, descricao)
     VALUES ($1, $2, $3)
     RETURNING id, nome`,
    [usuario.id, `${prefixo} Lista Principal`, "Lista de teste"],
  );

  lista = listaResult.rows[0];

  const segundaListaResult = await pool.query(
    `INSERT INTO listas (usuario_id, nome, descricao)
     VALUES ($1, $2, $3)
     RETURNING id, nome`,
    [usuario.id, `${prefixo} Segunda Lista`, "Outra lista de teste"],
  );

  segundaLista = segundaListaResult.rows[0];

  const listaOutroUsuarioResult = await pool.query(
    `INSERT INTO listas (usuario_id, nome, descricao)
     VALUES ($1, $2, $3)
     RETURNING id, nome`,
    [outroUsuario.id, `${prefixo} Lista Privada`, "Lista de outro usuário"],
  );

  listaOutroUsuario = listaOutroUsuarioResult.rows[0];
});

afterAll(async () => {
  const idsListas = [lista?.id, segundaLista?.id, listaOutroUsuario?.id].filter(
    Boolean,
  );

  if (idsListas.length > 0) {
    await pool.query(
      "DELETE FROM lista_filmes WHERE lista_id = ANY($1::bigint[])",
      [idsListas],
    );

    await pool.query("DELETE FROM listas WHERE id = ANY($1::bigint[])", [
      idsListas,
    ]);
  }

  const idsFilmes = [filme?.id, filmeInativo?.id].filter(Boolean);

  if (idsFilmes.length > 0) {
    await pool.query("DELETE FROM filmes WHERE id = ANY($1::bigint[])", [
      idsFilmes,
    ]);
  }

  if (usuario) {
    await pool.query("DELETE FROM usuarios WHERE id = $1", [usuario.id]);
  }

  if (outroUsuario) {
    await pool.query("DELETE FROM usuarios WHERE id = $1", [outroUsuario.id]);
  }

  if (diretor) {
    await pool.query("DELETE FROM diretores WHERE id = $1", [diretor.id]);
  }
});

describe("Integração da API - Listas pessoais", () => {
  // Autenticação

  it("deve rejeitar consulta de listas sem autenticação", async () => {
    const response = await request(app).get("/api/listas");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar criação de lista sem autenticação", async () => {
    const response = await request(app)
      .post("/api/listas")
      .send({ nome: "Lista sem autenticação" });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar edição de lista sem autenticação", async () => {
    const response = await request(app)
      .put(`/api/listas/${lista.id}`)
      .send({ nome: "Nova lista" });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar exclusão de lista sem autenticação", async () => {
    const response = await request(app).delete(`/api/listas/${lista.id}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar consulta de filmes sem autenticação", async () => {
    const response = await request(app).get(`/api/listas/${lista.id}/filmes`);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar adição de filme sem autenticação", async () => {
    const response = await request(app)
      .post(`/api/listas/${lista.id}/filmes`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar remoção de filme sem autenticação", async () => {
    const response = await request(app).delete(
      `/api/listas/${lista.id}/filmes/${filme.id}`,
    );

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  // Criação e consulta de listas

  it("deve rejeitar criação sem nome", async () => {
    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({ descricao: "Sem nome" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O nome da lista é obrigatório.");
  });

  it("deve rejeitar nome composto apenas por espaços", async () => {
    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "   " });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O nome da lista é obrigatório.");
  });

  it("deve rejeitar descrição que não seja texto", async () => {
    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: `${prefixo} Lista Inválida`, descricao: 123 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A descrição deve ser um texto válido.");
  });

  it("deve criar lista normalizando espaços e persistir no banco", async () => {
    const nome = `${prefixo} Lista Criada`;

    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: `  ${nome}  `,
        descricao: "  Descrição de teste  ",
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Lista criada com sucesso.");
    expect(response.body.lista.nome).toBe(nome);
    expect(response.body.lista.descricao).toBe("Descrição de teste");
    expect(response.body.lista.total_filmes).toBe(0);

    const result = await pool.query(
      `SELECT nome, descricao
       FROM listas
       WHERE id = $1`,
      [response.body.lista.id],
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].nome).toBe(nome);
    expect(result.rows[0].descricao).toBe("Descrição de teste");

    await pool.query("DELETE FROM listas WHERE id = $1", [
      response.body.lista.id,
    ]);
  });

  it("deve rejeitar criação de lista com nome duplicado", async () => {
    const response = await request(app)
      .post("/api/listas")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: lista.nome });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "Você já possui uma lista com esse nome.",
    );
  });

  it("deve consultar somente as listas do usuário autenticado", async () => {
    const response = await request(app)
      .get("/api/listas")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.listas)).toBe(true);
    expect(response.body.listas).toHaveLength(2);

    const ids = response.body.listas.map((item) => String(item.id));

    expect(ids).toContain(String(lista.id));
    expect(ids).toContain(String(segundaLista.id));
    expect(ids).not.toContain(String(listaOutroUsuario.id));
  });

  // Edição de listas

  it("deve rejeitar edição com identificador inválido", async () => {
    const response = await request(app)
      .put("/api/listas/abc")
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Nome atualizado" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de lista inválido.");
  });

  it("deve rejeitar edição sem nome", async () => {
    const response = await request(app)
      .put(`/api/listas/${lista.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ descricao: "Descrição atualizada" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O nome da lista é obrigatório.");
  });

  it("deve editar lista e persistir as alterações", async () => {
    const response = await request(app)
      .put(`/api/listas/${lista.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: `  ${prefixo} Lista Editada  `,
        descricao: "  Nova descrição  ",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Lista atualizada com sucesso.");
    expect(response.body.lista.nome).toBe(`${prefixo} Lista Editada`);
    expect(response.body.lista.descricao).toBe("Nova descrição");

    const result = await pool.query(
      "SELECT nome, descricao FROM listas WHERE id = $1",
      [lista.id],
    );

    expect(result.rows[0].nome).toBe(`${prefixo} Lista Editada`);
    expect(result.rows[0].descricao).toBe("Nova descrição");

    lista.nome = `${prefixo} Lista Editada`;
  });

  it("deve rejeitar edição com nome já utilizado pelo mesmo usuário", async () => {
    const response = await request(app)
      .put(`/api/listas/${lista.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: segundaLista.nome });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "Você já possui uma lista com esse nome.",
    );
  });

  it("não deve permitir editar lista de outro usuário", async () => {
    const response = await request(app)
      .put(`/api/listas/${listaOutroUsuario.id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ nome: "Tentativa de alteração" });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");
  });

  // Filmes nas listas

  it("deve rejeitar adição com identificador de lista inválido", async () => {
    const response = await request(app)
      .post("/api/listas/abc/filmes")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de lista inválido.");
  });

  it("deve rejeitar adição com identificador de filme inválido", async () => {
    const response = await request(app)
      .post(`/api/listas/${lista.id}/filmes`)
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });

  it("deve rejeitar adição de filme inativo", async () => {
    const response = await request(app)
      .post(`/api/listas/${lista.id}/filmes`)
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filmeInativo.id });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");
  });

  it("deve adicionar filme à lista e persistir no banco", async () => {
    const response = await request(app)
      .post(`/api/listas/${lista.id}/filmes`)
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Filme adicionado à lista com sucesso.");

    expect(String(response.body.filme.lista_id)).toBe(String(lista.id));
    expect(String(response.body.filme.filme_id)).toBe(String(filme.id));

    const result = await pool.query(
      `SELECT lista_id, filme_id
       FROM lista_filmes
       WHERE lista_id = $1 AND filme_id = $2`,
      [lista.id, filme.id],
    );

    expect(result.rows).toHaveLength(1);
  });

  it("deve impedir a adição duplicada do mesmo filme na lista", async () => {
    const response = await request(app)
      .post(`/api/listas/${lista.id}/filmes`)
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Este filme já está presente na lista.");
  });

  it("deve consultar os filmes associados à lista", async () => {
    const response = await request(app)
      .get(`/api/listas/${lista.id}/filmes`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.filmes)).toBe(true);
    expect(response.body.filmes).toHaveLength(1);
    expect(String(response.body.filmes[0].id)).toBe(String(filme.id));
    expect(response.body.filmes[0].titulo).toBe(filme.titulo);
  });

  it("deve rejeitar consulta de filmes com identificador inválido", async () => {
    const response = await request(app)
      .get("/api/listas/abc/filmes")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de lista inválido.");
  });

  it("não deve permitir consultar filmes de lista de outro usuário", async () => {
    const response = await request(app)
      .get(`/api/listas/${listaOutroUsuario.id}/filmes`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");
  });

  it("não deve permitir adicionar filme à lista de outro usuário", async () => {
    const response = await request(app)
      .post(`/api/listas/${listaOutroUsuario.id}/filmes`)
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");
  });

  it("deve rejeitar remoção com identificadores inválidos", async () => {
    const response = await request(app)
      .delete(`/api/listas/abc/filmes/${filme.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Identificador de lista ou filme inválido.",
    );
  });

  it("deve remover filme da lista e persistir a remoção", async () => {
    const response = await request(app)
      .delete(`/api/listas/${lista.id}/filmes/${filme.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Filme removido da lista com sucesso.");

    const result = await pool.query(
      `SELECT id
       FROM lista_filmes
       WHERE lista_id = $1 AND filme_id = $2`,
      [lista.id, filme.id],
    );

    expect(result.rows).toHaveLength(0);
  });

  it("deve retornar 404 ao remover filme ausente da lista", async () => {
    const response = await request(app)
      .delete(`/api/listas/${lista.id}/filmes/${filme.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Este filme não está presente na lista.",
    );
  });

  it("não deve permitir remover filme de lista de outro usuário", async () => {
    const response = await request(app)
      .delete(`/api/listas/${listaOutroUsuario.id}/filmes/${filme.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");
  });

  // Exclusão de listas

  it("deve rejeitar exclusão com identificador inválido", async () => {
    const response = await request(app)
      .delete("/api/listas/abc")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de lista inválido.");
  });

  it("não deve permitir excluir lista de outro usuário", async () => {
    const response = await request(app)
      .delete(`/api/listas/${listaOutroUsuario.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");

    const result = await pool.query("SELECT id FROM listas WHERE id = $1", [
      listaOutroUsuario.id,
    ]);

    expect(result.rows).toHaveLength(1);
  });

  it("deve excluir lista e seus relacionamentos com filmes", async () => {
    await pool.query(
      `INSERT INTO lista_filmes (lista_id, filme_id)
       VALUES ($1, $2)`,
      [segundaLista.id, filme.id],
    );

    const response = await request(app)
      .delete(`/api/listas/${segundaLista.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Lista excluída com sucesso.");

    const listaResult = await pool.query(
      "SELECT id FROM listas WHERE id = $1",
      [segundaLista.id],
    );

    const relacionamentoResult = await pool.query(
      "SELECT id FROM lista_filmes WHERE lista_id = $1",
      [segundaLista.id],
    );

    expect(listaResult.rows).toHaveLength(0);
    expect(relacionamentoResult.rows).toHaveLength(0);

    segundaLista = null;
  });

  it("deve retornar 404 ao excluir lista inexistente", async () => {
    const response = await request(app)
      .delete(`/api/listas/${segundaLista?.id ?? "999999999"}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Lista não encontrada.");
  });
});
