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

const prefixo = `Integracao Historico ${Date.now()}`;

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
      `historico-1-${Date.now()}@cinetrack.test`,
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
      `historico-2-${Date.now()}@cinetrack.test`,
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
});

afterAll(async () => {
  const idsFilmes = [filme?.id, filmeInativo?.id].filter(Boolean);

  if (idsFilmes.length > 0) {
    await pool.query(
      "DELETE FROM historico_filmes WHERE filme_id = ANY($1::bigint[])",
      [idsFilmes],
    );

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

describe("Integração da API - Histórico", () => {
  it("deve rejeitar consulta do histórico sem autenticação", async () => {
    const response = await request(app).get("/api/historico");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar registro no histórico sem autenticação", async () => {
    const response = await request(app)
      .post("/api/historico")
      .send({ filme_id: filme.id });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar remoção do histórico sem autenticação", async () => {
    const response = await request(app).delete(`/api/historico/${filme.id}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar identificador inválido ao registrar filme", async () => {
    const response = await request(app)
      .post("/api/historico")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });

  it("deve rejeitar registro de filme inativo", async () => {
    const response = await request(app)
      .post("/api/historico")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filmeInativo.id });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");
  });

  it("deve registrar um filme no histórico e persistir no banco", async () => {
    const response = await request(app)
      .post("/api/historico")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Histórico atualizado com sucesso.");

    expect(Number(response.body.registro.usuario_id)).toBe(Number(usuario.id));

    expect(Number(response.body.registro.filme_id)).toBe(Number(filme.id));

    expect(response.body.registro.assistido_em).toBeDefined();

    const result = await pool.query(
      `SELECT usuario_id, filme_id, assistido_em
       FROM historico_filmes
       WHERE usuario_id = $1 AND filme_id = $2`,
      [usuario.id, filme.id],
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].assistido_em).toBeDefined();
  });

  it("deve atualizar a data ao registrar novamente sem duplicar", async () => {
    await pool.query(
      `UPDATE historico_filmes
       SET assistido_em = CURRENT_TIMESTAMP - INTERVAL '1 day'
       WHERE usuario_id = $1 AND filme_id = $2`,
      [usuario.id, filme.id],
    );

    const dataAnterior = await pool.query(
      `SELECT assistido_em
       FROM historico_filmes
       WHERE usuario_id = $1 AND filme_id = $2`,
      [usuario.id, filme.id],
    );

    const response = await request(app)
      .post("/api/historico")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(200);

    const resultado = await pool.query(
      `SELECT assistido_em
       FROM historico_filmes
       WHERE usuario_id = $1 AND filme_id = $2`,
      [usuario.id, filme.id],
    );

    expect(resultado.rows).toHaveLength(1);

    expect(new Date(resultado.rows[0].assistido_em).getTime()).toBeGreaterThan(
      new Date(dataAnterior.rows[0].assistido_em).getTime(),
    );
  });

  it("deve consultar o histórico do usuário autenticado", async () => {
    const response = await request(app)
      .get("/api/historico")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.historico)).toBe(true);
    expect(response.body.historico).toHaveLength(1);

    expect(String(response.body.historico[0].filme_id)).toBe(String(filme.id));

    expect(response.body.historico[0].titulo).toBe(filme.titulo);
    expect(response.body.historico[0].diretor).toBe(`${prefixo} Diretor`);
  });

  it("deve manter o histórico de outro usuário isolado", async () => {
    const response = await request(app)
      .get("/api/historico")
      .set("Authorization", `Bearer ${outroToken}`);

    expect(response.status).toBe(200);
    expect(response.body.historico).toHaveLength(0);
  });

  it("deve permitir que outro usuário registre o mesmo filme", async () => {
    const response = await request(app)
      .post("/api/historico")
      .set("Authorization", `Bearer ${outroToken}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(200);

    const result = await pool.query(
      "SELECT id FROM historico_filmes WHERE filme_id = $1",
      [filme.id],
    );

    expect(result.rows).toHaveLength(2);
  });

  it("deve remover o filme do histórico do usuário autenticado", async () => {
    const response = await request(app)
      .delete(`/api/historico/${filme.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
      "Filme removido do histórico com sucesso.",
    );

    const result = await pool.query(
      `SELECT id
       FROM historico_filmes
       WHERE usuario_id = $1 AND filme_id = $2`,
      [usuario.id, filme.id],
    );

    expect(result.rows).toHaveLength(0);
  });

  it("não deve remover o histórico pertencente a outro usuário", async () => {
    const response = await request(app)
      .delete(`/api/historico/${filme.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Filme não encontrado no seu histórico.",
    );

    const result = await pool.query(
      `SELECT id
       FROM historico_filmes
       WHERE usuario_id = $1 AND filme_id = $2`,
      [outroUsuario.id, filme.id],
    );

    expect(result.rows).toHaveLength(1);
  });

  it("deve rejeitar identificador inválido ao remover do histórico", async () => {
    const response = await request(app)
      .delete("/api/historico/abc")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });

  it("deve retornar 404 ao remover filme ausente do histórico", async () => {
    const response = await request(app)
      .delete(`/api/historico/${filmeInativo.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Filme não encontrado no seu histórico.",
    );
  });
});
