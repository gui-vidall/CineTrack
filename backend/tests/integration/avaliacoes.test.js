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

const prefixo = `Integracao Avaliacoes ${Date.now()}`;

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
      `avaliacoes-1-${Date.now()}@cinetrack.test`,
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
      `avaliacoes-2-${Date.now()}@cinetrack.test`,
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
  if (filme) {
    await pool.query("DELETE FROM avaliacoes WHERE filme_id = $1", [filme.id]);
  }

  if (filme && filmeInativo) {
    await pool.query("DELETE FROM filmes WHERE id = ANY($1::bigint[])", [
      [filme.id, filmeInativo.id],
    ]);
  } else if (filme) {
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

describe("Integração da API - Avaliações", () => {
  it("deve rejeitar registro sem autenticação", async () => {
    const response = await request(app).post("/api/avaliacoes").send({
      filme_id: filme.id,
      nota: 4.5,
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve registrar uma avaliação e persistir no banco", async () => {
    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        filme_id: filme.id,
        nota: 4.5,
        comentario: "Excelente filme!",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Avaliação registrada com sucesso.");

    expect(Number(response.body.avaliacao.usuario_id)).toBe(Number(usuario.id));

    expect(Number(response.body.avaliacao.filme_id)).toBe(Number(filme.id));

    expect(Number(response.body.avaliacao.nota)).toBe(4.5);
    expect(response.body.avaliacao.comentario).toBe("Excelente filme!");

    const result = await pool.query(
      `SELECT usuario_id, filme_id, nota, comentario
       FROM avaliacoes
       WHERE usuario_id = $1 AND filme_id = $2`,
      [usuario.id, filme.id],
    );

    expect(result.rows).toHaveLength(1);
    expect(Number(result.rows[0].nota)).toBe(4.5);
  });

  it("deve atualizar uma avaliação existente sem duplicar registros", async () => {
    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        filme_id: filme.id,
        nota: 3.5,
        comentario: "Minha opinião mudou.",
      });

    expect(response.status).toBe(200);
    expect(Number(response.body.avaliacao.nota)).toBe(3.5);

    const result = await pool.query(
      `SELECT nota, comentario
       FROM avaliacoes
       WHERE usuario_id = $1 AND filme_id = $2`,
      [usuario.id, filme.id],
    );

    expect(result.rows).toHaveLength(1);
    expect(Number(result.rows[0].nota)).toBe(3.5);
    expect(result.rows[0].comentario).toBe("Minha opinião mudou.");
  });

  it.each([0, 5.5, 3.7, "abc"])(
    "deve rejeitar nota inválida: %s",
    async (nota) => {
      const response = await request(app)
        .post("/api/avaliacoes")
        .set("Authorization", `Bearer ${token}`)
        .send({
          filme_id: filme.id,
          nota,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "A nota deve estar entre 0,5 e 5,0, em intervalos de 0,5.",
      );
    },
  );

  it("deve rejeitar identificador de filme inválido", async () => {
    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        filme_id: "abc",
        nota: 4,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });

  it("deve rejeitar comentário com tipo inválido", async () => {
    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        filme_id: filme.id,
        nota: 4,
        comentario: 123,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "O comentário deve ser um texto válido.",
    );
  });

  it("deve rejeitar comentário com mais de 1000 caracteres", async () => {
    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        filme_id: filme.id,
        nota: 4,
        comentario: "A".repeat(1001),
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "O comentário deve ter no máximo 1000 caracteres.",
    );
  });

  it("deve rejeitar avaliação de filme inativo", async () => {
    const response = await request(app)
      .post("/api/avaliacoes")
      .set("Authorization", `Bearer ${token}`)
      .send({
        filme_id: filmeInativo.id,
        nota: 4,
      });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");
  });

  it("deve consultar as avaliações do usuário autenticado", async () => {
    const response = await request(app)
      .get("/api/avaliacoes/minhas")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.avaliacoes)).toBe(true);

    const avaliacao = response.body.avaliacoes.find(
      (item) => String(item.filme_id) === String(filme.id),
    );

    expect(avaliacao).toBeDefined();
    expect(Number(avaliacao.nota)).toBe(3.5);
    expect(avaliacao.titulo).toBe(filme.titulo);
  });

  it("deve rejeitar consulta pessoal sem autenticação", async () => {
    const response = await request(app).get("/api/avaliacoes/minhas");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve consultar as avaliações públicas de um filme", async () => {
    const response = await request(app).get(
      `/api/avaliacoes/filme/${filme.id}`,
    );

    expect(response.status).toBe(200);
    expect(String(response.body.filme_id)).toBe(String(filme.id));
    expect(response.body.total_avaliacoes).toBe(1);

    expect(response.body.avaliacoes[0]).toMatchObject({
      usuario_nome: usuario.nome,
      comentario: "Minha opinião mudou.",
    });

    expect(Number(response.body.avaliacoes[0].nota)).toBe(3.5);
  });

  it("deve rejeitar identificador inválido na consulta pública", async () => {
    const response = await request(app).get("/api/avaliacoes/filme/abc");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });

  it("deve retornar 404 ao consultar avaliações de filme inativo", async () => {
    const response = await request(app).get(
      `/api/avaliacoes/filme/${filmeInativo.id}`,
    );

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado ou inativo.");
  });
});
