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

const prefixo = `Integracao Favoritos ${Date.now()}`;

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
      `favoritos-1-${Date.now()}@cinetrack.test`,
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
      `favoritos-2-${Date.now()}@cinetrack.test`,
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
  if (filme && filmeInativo) {
    await pool.query(
      "DELETE FROM favoritos WHERE filme_id = ANY($1::bigint[])",
      [[filme.id, filmeInativo.id]],
    );

    await pool.query("DELETE FROM filmes WHERE id = ANY($1::bigint[])", [
      [filme.id, filmeInativo.id],
    ]);
  } else if (filme) {
    await pool.query("DELETE FROM favoritos WHERE filme_id = $1", [filme.id]);

    await pool.query("DELETE FROM filmes WHERE id = $1", [filme.id]);
  } else if (filmeInativo) {
    await pool.query("DELETE FROM filmes WHERE id = $1", [filmeInativo.id]);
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

describe("Integração da API - Favoritos", () => {
  it("deve rejeitar consulta de favoritos sem autenticação", async () => {
    const response = await request(app).get("/api/favoritos");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar adição de favorito sem autenticação", async () => {
    const response = await request(app)
      .post("/api/favoritos")
      .send({ filme_id: filme.id });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar remoção de favorito sem autenticação", async () => {
    const response = await request(app).delete(`/api/favoritos/${filme.id}`);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve rejeitar identificador de filme inválido ao adicionar favorito", async () => {
    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: "abc" });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });

  it("deve rejeitar adição de filme inativo", async () => {
    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filmeInativo.id });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");
  });

  it("deve adicionar um filme aos favoritos e persistir no banco", async () => {
    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Filme adicionado aos favoritos.");

    expect(Number(response.body.favorito.usuario_id)).toBe(Number(usuario.id));

    expect(Number(response.body.favorito.filme_id)).toBe(Number(filme.id));

    const result = await pool.query(
      `SELECT usuario_id, filme_id
       FROM favoritos
       WHERE usuario_id = $1 AND filme_id = $2`,
      [usuario.id, filme.id],
    );

    expect(result.rows).toHaveLength(1);
  });

  it("não deve duplicar um filme já favoritado pelo mesmo usuário", async () => {
    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${token}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
      "Este filme já está nos seus favoritos.",
    );
    expect(response.body.favorito).toBeNull();

    const result = await pool.query(
      `SELECT id
       FROM favoritos
       WHERE usuario_id = $1 AND filme_id = $2`,
      [usuario.id, filme.id],
    );

    expect(result.rows).toHaveLength(1);
  });

  it("deve permitir que outro usuário favorite o mesmo filme", async () => {
    const response = await request(app)
      .post("/api/favoritos")
      .set("Authorization", `Bearer ${outroToken}`)
      .send({ filme_id: filme.id });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Filme adicionado aos favoritos.");

    expect(Number(response.body.favorito.usuario_id)).toBe(
      Number(outroUsuario.id),
    );

    const result = await pool.query(
      "SELECT id FROM favoritos WHERE filme_id = $1",
      [filme.id],
    );

    expect(result.rows).toHaveLength(2);
  });

  it("deve consultar somente os favoritos do usuário autenticado", async () => {
    const response = await request(app)
      .get("/api/favoritos")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.favoritos)).toBe(true);
    expect(response.body.favoritos).toHaveLength(1);

    expect(String(response.body.favoritos[0].filme_id)).toBe(String(filme.id));

    expect(response.body.favoritos[0].titulo).toBe(filme.titulo);
    expect(response.body.favoritos[0].diretor).toBe(`${prefixo} Diretor`);
  });

  it("deve manter os favoritos do outro usuário isolados", async () => {
    const response = await request(app)
      .get("/api/favoritos")
      .set("Authorization", `Bearer ${outroToken}`);

    expect(response.status).toBe(200);
    expect(response.body.favoritos).toHaveLength(1);

    expect(String(response.body.favoritos[0].filme_id)).toBe(String(filme.id));
  });

  it("deve remover o favorito do usuário autenticado", async () => {
    const response = await request(app)
      .delete(`/api/favoritos/${filme.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Filme removido dos favoritos.");

    const result = await pool.query(
      "SELECT id FROM favoritos WHERE usuario_id = $1 AND filme_id = $2",
      [usuario.id, filme.id],
    );

    expect(result.rows).toHaveLength(0);
  });

  it("não deve remover o favorito pertencente a outro usuário", async () => {
    const response = await request(app)
      .delete(`/api/favoritos/${filme.id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Filme não encontrado nos seus favoritos.",
    );

    const result = await pool.query(
      "SELECT id FROM favoritos WHERE usuario_id = $1 AND filme_id = $2",
      [outroUsuario.id, filme.id],
    );

    expect(result.rows).toHaveLength(1);
  });

  it("deve rejeitar identificador inválido ao remover favorito", async () => {
    const response = await request(app)
      .delete("/api/favoritos/abc")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });
});
