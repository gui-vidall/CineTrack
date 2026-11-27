import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import app from "../../src/app.js";
import { pool } from "../../src/config/database.js";

let admin;
let usuario;
let adminToken;
let usuarioToken;

let diretor;
let genero;
let generoSecundario;
let generoInativo;
let filme;

const prefixo = `Integracao Admin ${Date.now()}`;

const filmesCriados = [];
const diretoresCriados = [];
const generosCriados = [];

beforeAll(async () => {
  const senhaHash = await bcrypt.hash("SenhaTeste123", 10);

  const adminResult = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash, perfil)
     VALUES ($1, $2, $3, 'ADMIN')
     RETURNING id, nome, email`,
    [
      `${prefixo} Administrador`,
      `admin-${Date.now()}@cinetrack.test`,
      senhaHash,
    ],
  );

  admin = adminResult.rows[0];

  const usuarioResult = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash, perfil)
     VALUES ($1, $2, $3, 'USER')
     RETURNING id, nome, email`,
    [`${prefixo} Usuario`, `user-${Date.now()}@cinetrack.test`, senhaHash],
  );

  usuario = usuarioResult.rows[0];

  const loginAdmin = await request(app).post("/api/auth/login").send({
    email: admin.email,
    senha: "SenhaTeste123",
  });

  const loginUsuario = await request(app).post("/api/auth/login").send({
    email: usuario.email,
    senha: "SenhaTeste123",
  });

  if (loginAdmin.status !== 200 || loginUsuario.status !== 200) {
    throw new Error("Não foi possível autenticar os usuários de teste.");
  }

  adminToken = loginAdmin.body.token;
  usuarioToken = loginUsuario.body.token;

  const diretorResult = await pool.query(
    `INSERT INTO diretores (nome)
     VALUES ($1)
     RETURNING id, nome`,
    [`${prefixo} Diretor`],
  );

  diretor = diretorResult.rows[0];
  diretoresCriados.push(diretor.id);

  const generoResult = await pool.query(
    `INSERT INTO generos (nome)
     VALUES ($1)
     RETURNING id, nome, ativo`,
    [`${prefixo} Genero Principal`],
  );

  genero = generoResult.rows[0];
  generosCriados.push(genero.id);

  const generoSecundarioResult = await pool.query(
    `INSERT INTO generos (nome)
     VALUES ($1)
     RETURNING id, nome, ativo`,
    [`${prefixo} Genero Secundario`],
  );

  generoSecundario = generoSecundarioResult.rows[0];
  generosCriados.push(generoSecundario.id);

  const generoInativoResult = await pool.query(
    `INSERT INTO generos (nome, ativo)
     VALUES ($1, FALSE)
     RETURNING id, nome, ativo`,
    [`${prefixo} Genero Inativo`],
  );

  generoInativo = generoInativoResult.rows[0];
  generosCriados.push(generoInativo.id);

  const filmeResult = await pool.query(
    `INSERT INTO filmes (
      diretor_id,
      titulo,
      data_lancamento,
      duracao
    )
    VALUES ($1, $2, $3, $4)
    RETURNING id, titulo`,
    [diretor.id, `${prefixo} Filme`, "2025-01-01", 120],
  );

  filme = filmeResult.rows[0];
  filmesCriados.push(filme.id);
});

afterAll(async () => {
  if (filmesCriados.length > 0) {
    await pool.query(
      "DELETE FROM filme_genero WHERE filme_id = ANY($1::bigint[])",
      [filmesCriados],
    );

    await pool.query("DELETE FROM filmes WHERE id = ANY($1::bigint[])", [
      filmesCriados,
    ]);
  }

  if (generosCriados.length > 0) {
    await pool.query("DELETE FROM generos WHERE id = ANY($1::bigint[])", [
      generosCriados,
    ]);
  }

  if (diretoresCriados.length > 0) {
    await pool.query("DELETE FROM diretores WHERE id = ANY($1::bigint[])", [
      diretoresCriados,
    ]);
  }

  if (admin) {
    await pool.query("DELETE FROM usuarios WHERE id = $1", [admin.id]);
  }

  if (usuario) {
    await pool.query("DELETE FROM usuarios WHERE id = $1", [usuario.id]);
  }
});

describe("Integração da API - Administração e catálogo", () => {
  // Autorização

  it("deve rejeitar verificação administrativa sem autenticação", async () => {
    const response = await request(app).get("/api/admin/verificar-acesso");

    expect(response.status).toBe(401);
  });

  it("deve rejeitar acesso administrativo para usuário comum", async () => {
    const response = await request(app)
      .get("/api/admin/verificar-acesso")
      .set("Authorization", `Bearer ${usuarioToken}`);

    expect(response.status).toBe(403);
  });

  it("deve autorizar usuário com perfil ADMIN", async () => {
    const response = await request(app)
      .get("/api/admin/verificar-acesso")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Acesso administrativo autorizado.");
    expect(response.body.usuario.perfil).toBe("ADMIN");
  });

  it("deve bloquear usuário comum na listagem administrativa de filmes", async () => {
    const response = await request(app)
      .get("/api/admin/filmes")
      .set("Authorization", `Bearer ${usuarioToken}`);

    expect(response.status).toBe(403);
  });

  it("deve bloquear usuário comum no cadastro de diretores", async () => {
    const response = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${usuarioToken}`)
      .send({ nome: `${prefixo} Diretor Bloqueado` });

    expect(response.status).toBe(403);
  });

  it("deve bloquear usuário comum no cadastro de gêneros", async () => {
    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${usuarioToken}`)
      .send({ nome: `${prefixo} Genero Bloqueado` });

    expect(response.status).toBe(403);
  });

  it("deve bloquear usuário comum no cadastro de filmes", async () => {
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${usuarioToken}`)
      .send({ titulo: "Filme não autorizado" });

    expect(response.status).toBe(403);
  });

  // Listagens administrativas

  it("deve listar filmes para o administrador", async () => {
    const response = await request(app)
      .get("/api/admin/filmes")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const resultado = response.body.find(
      (item) => String(item.id) === String(filme.id),
    );

    expect(resultado).toBeDefined();
    expect(resultado.titulo).toBe(filme.titulo);
    expect(resultado.diretor).toBe(`${prefixo} Diretor`);
    expect(Array.isArray(resultado.generos)).toBe(true);
  });

  it("deve listar diretores para o administrador", async () => {
    const response = await request(app)
      .get("/api/admin/diretores")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    expect(
      response.body.some((item) => String(item.id) === String(diretor.id)),
    ).toBe(true);
  });

  it("deve listar gêneros e seus status", async () => {
    const response = await request(app)
      .get("/api/admin/generos")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const generoEncontrado = response.body.find(
      (item) => String(item.id) === String(genero.id),
    );

    const inativoEncontrado = response.body.find(
      (item) => String(item.id) === String(generoInativo.id),
    );

    expect(generoEncontrado.ativo).toBe(true);
    expect(inativoEncontrado.ativo).toBe(false);
  });

  // Diretores

  it("deve rejeitar cadastro de diretor sem nome", async () => {
    const response = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ nome: "   " });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O nome do diretor é obrigatório.");
  });

  it("deve rejeitar nome de diretor acima de 150 caracteres", async () => {
    const response = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ nome: "D".repeat(151) });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "O nome do diretor deve ter no máximo 150 caracteres.",
    );
  });

  it("deve cadastrar diretor e persistir no banco", async () => {
    const nome = `${prefixo} Novo Diretor`;

    const response = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ nome: `  ${nome}  ` });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Diretor cadastrado com sucesso.");
    expect(response.body.diretor.nome).toBe(nome);

    diretoresCriados.push(response.body.diretor.id);

    const result = await pool.query(
      "SELECT nome FROM diretores WHERE id = $1",
      [response.body.diretor.id],
    );

    expect(result.rows[0].nome).toBe(nome);
  });

  it("deve impedir cadastro de diretor duplicado ignorando maiúsculas", async () => {
    const response = await request(app)
      .post("/api/admin/diretores")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ nome: `${prefixo.toUpperCase()} DIRETOR` });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Este diretor já está cadastrado.");
  });

  // Gêneros

  it("deve rejeitar cadastro de gênero sem nome", async () => {
    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ nome: "" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O nome do gênero é obrigatório.");
  });

  it("deve rejeitar nome de gênero acima de 50 caracteres", async () => {
    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ nome: "G".repeat(51) });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "O nome do gênero deve ter no máximo 50 caracteres.",
    );
  });

  it("deve cadastrar gênero e persistir no banco", async () => {
    const nome = `${prefixo} Novo Genero`;

    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ nome: ` ${nome} ` });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Gênero cadastrado com sucesso.");
    expect(response.body.genero.nome).toBe(nome);
    expect(response.body.genero.ativo).toBe(true);

    generosCriados.push(response.body.genero.id);

    const result = await pool.query(
      "SELECT nome, ativo FROM generos WHERE id = $1",
      [response.body.genero.id],
    );

    expect(result.rows[0].nome).toBe(nome);
    expect(result.rows[0].ativo).toBe(true);
  });

  it("deve impedir cadastro de gênero duplicado ignorando maiúsculas", async () => {
    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ nome: `${prefixo.toUpperCase()} GENERO PRINCIPAL` });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe("Este gênero já está cadastrado.");
  });

  it("deve impedir novo cadastro de gênero desativado", async () => {
    const response = await request(app)
      .post("/api/admin/generos")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ nome: generoInativo.nome });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "Este gênero já existe, mas está desativado. Reative-o em vez de cadastrá-lo novamente.",
    );
  });

  it("deve desativar gênero", async () => {
    const response = await request(app)
      .patch(`/api/admin/generos/${genero.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: false });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Gênero desativado com sucesso.");
    expect(response.body.genero.ativo).toBe(false);

    const result = await pool.query("SELECT ativo FROM generos WHERE id = $1", [
      genero.id,
    ]);

    expect(result.rows[0].ativo).toBe(false);
  });

  it("deve reativar gênero", async () => {
    const response = await request(app)
      .patch(`/api/admin/generos/${genero.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: true });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Gênero reativado com sucesso.");
    expect(response.body.genero.ativo).toBe(true);
  });

  it("deve rejeitar identificador inválido ao alterar status do gênero", async () => {
    const response = await request(app)
      .patch("/api/admin/generos/abc/status")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: false });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de gênero inválido.");
  });

  it("deve rejeitar status de gênero que não seja booleano", async () => {
    const response = await request(app)
      .patch(`/api/admin/generos/${genero.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: "false" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O campo ativo deve ser true ou false.");
  });

  it("deve retornar 404 ao alterar status de gênero inexistente", async () => {
    const response = await request(app)
      .patch("/api/admin/generos/999999999/status")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: false });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Gênero não encontrado.");
  });

  // Cadastro de filmes

  it("deve rejeitar cadastro de filme sem campos obrigatórios", async () => {
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ titulo: "" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Verifique os campos obrigatórios do filme.",
    );
  });

  it("deve rejeitar data fora do formato YYYY-MM-DD no cadastro", async () => {
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: `${prefixo} Filme Inválido`,
        data_lancamento: "01/01/2025",
        duracao: 100,
        diretor_id: diretor.id,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "A data de lançamento deve estar no formato YYYY-MM-DD.",
    );
  });

  it("deve rejeitar lista de gêneros inválida no cadastro", async () => {
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: `${prefixo} Filme Inválido`,
        data_lancamento: "2025-01-01",
        duracao: 100,
        diretor_id: diretor.id,
        generos: "inválido",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A lista de gêneros é inválida.");
  });

  it("deve rejeitar gêneros duplicados no cadastro", async () => {
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: `${prefixo} Filme Inválido`,
        data_lancamento: "2025-01-01",
        duracao: 100,
        diretor_id: diretor.id,
        generos: [genero.id, genero.id],
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A lista de gêneros é inválida.");
  });

  it("deve rejeitar diretor inexistente no cadastro", async () => {
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: `${prefixo} Filme Inválido`,
        data_lancamento: "2025-01-01",
        duracao: 100,
        diretor_id: "999999999",
        generos: [],
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "O diretor informado não foi encontrado.",
    );
  });

  it("deve rejeitar gênero inexistente ou inativo no cadastro", async () => {
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: `${prefixo} Filme Inválido`,
        data_lancamento: "2025-01-01",
        duracao: 100,
        diretor_id: diretor.id,
        generos: [generoInativo.id],
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Um ou mais gêneros não existem ou estão desativados.",
    );
  });

  it("deve cadastrar filme com gêneros e persistir as associações", async () => {
    const response = await request(app)
      .post("/api/admin/filmes")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: `  ${prefixo} Filme Cadastrado  `,
        titulo_original: "  Original Title  ",
        sinopse: "  Sinopse de teste  ",
        data_lancamento: "2025-02-15",
        duracao: 130,
        poster_url: "  https://example.com/poster.jpg  ",
        diretor_id: diretor.id,
        generos: [genero.id, generoSecundario.id],
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe("Filme cadastrado com sucesso.");
    expect(response.body.filme.titulo).toBe(`${prefixo} Filme Cadastrado`);
    expect(response.body.filme.titulo_original).toBe("Original Title");
    expect(response.body.filme.sinopse).toBe("Sinopse de teste");
    expect(response.body.generos).toHaveLength(2);

    const novoFilme = response.body.filme;
    filmesCriados.push(novoFilme.id);

    const result = await pool.query(
      `SELECT genero_id
       FROM filme_genero
       WHERE filme_id = $1
       ORDER BY genero_id`,
      [novoFilme.id],
    );

    expect(result.rows).toHaveLength(2);
    expect(result.rows.map((item) => String(item.genero_id))).toEqual(
      [genero.id, generoSecundario.id]
        .map(String)
        .sort((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1)),
    );
  });

  // Edição de filmes

  it("deve rejeitar identificador inválido na edição de filme", async () => {
    const response = await request(app)
      .put("/api/admin/filmes/abc")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });

  it("deve rejeitar data inválida na edição de filme", async () => {
    const response = await request(app)
      .put(`/api/admin/filmes/${filme.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: "Filme atualizado",
        data_lancamento: "2025-02-30",
        duracao: 100,
        diretor_id: diretor.id,
        generos: [],
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Data de lançamento inválida.");
  });

  it("deve rejeitar campos opcionais que não sejam texto ou nulos", async () => {
    const response = await request(app)
      .put(`/api/admin/filmes/${filme.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: "Filme atualizado",
        titulo_original: 123,
        data_lancamento: "2025-01-01",
        duracao: 100,
        diretor_id: diretor.id,
        generos: [],
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Os campos opcionais devem ser textos ou nulos.",
    );
  });

  it("deve rejeitar lista de gêneros inválida na edição", async () => {
    const response = await request(app)
      .put(`/api/admin/filmes/${filme.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: "Filme atualizado",
        data_lancamento: "2025-01-01",
        duracao: 100,
        diretor_id: diretor.id,
        generos: "inválido",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A lista de gêneros é inválida.");
  });

  it("deve retornar 404 ao editar filme inexistente", async () => {
    const response = await request(app)
      .put("/api/admin/filmes/999999999")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: "Filme inexistente",
        data_lancamento: "2025-01-01",
        duracao: 100,
        diretor_id: diretor.id,
        generos: [],
      });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado.");
  });

  it("deve editar filme e substituir seus gêneros", async () => {
    const response = await request(app)
      .put(`/api/admin/filmes/${filme.id}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        titulo: `${prefixo} Filme Editado`,
        titulo_original: null,
        sinopse: "Nova sinopse",
        data_lancamento: "2025-03-20",
        duracao: 140,
        poster_url: null,
        diretor_id: diretor.id,
        generos: [generoSecundario.id],
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Filme atualizado com sucesso.");
    expect(response.body.filme.titulo).toBe(`${prefixo} Filme Editado`);

    const result = await pool.query(
      `SELECT genero_id
       FROM filme_genero
       WHERE filme_id = $1`,
      [filme.id],
    );

    expect(result.rows).toHaveLength(1);
    expect(String(result.rows[0].genero_id)).toBe(String(generoSecundario.id));
  });

  // Status de filmes

  it("deve rejeitar identificador inválido ao alterar status do filme", async () => {
    const response = await request(app)
      .patch("/api/admin/filmes/abc/status")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: false });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });

  it("deve rejeitar status de filme que não seja booleano", async () => {
    const response = await request(app)
      .patch(`/api/admin/filmes/${filme.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: "false" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("O campo ativo deve ser true ou false.");
  });

  it("deve desativar filme", async () => {
    const response = await request(app)
      .patch(`/api/admin/filmes/${filme.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: false });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Filme desativado com sucesso.");
    expect(response.body.filme.ativo).toBe(false);

    const result = await pool.query("SELECT ativo FROM filmes WHERE id = $1", [
      filme.id,
    ]);

    expect(result.rows[0].ativo).toBe(false);
  });

  it("deve reativar filme", async () => {
    const response = await request(app)
      .patch(`/api/admin/filmes/${filme.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: true });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Filme reativado com sucesso.");
    expect(response.body.filme.ativo).toBe(true);
  });

  it("deve retornar 404 ao alterar status de filme inexistente", async () => {
    const response = await request(app)
      .patch("/api/admin/filmes/999999999/status")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ ativo: false });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado.");
  });
});
