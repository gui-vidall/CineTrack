import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { pool } from "../../src/config/database.js";
import app from "../../src/app.js";

let diretor;
let generos = [];
let usuarios = [];
let filmes = [];

const prefixo = `Integracao Filmes ${Date.now()}`;

async function criarFilme(titulo, ativo = true) {
  const result = await pool.query(
    `INSERT INTO filmes (
      diretor_id,
      titulo,
      data_lancamento,
      duracao,
      ativo
    )
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, titulo`,
    [diretor.id, `${prefixo} ${titulo}`, "2025-01-01", 120, ativo],
  );

  const filme = result.rows[0];
  filmes.push(filme);

  return filme;
}

async function adicionarAvaliacoes(filme, notas) {
  for (let i = 0; i < notas.length; i++) {
    await pool.query(
      `INSERT INTO avaliacoes (usuario_id, filme_id, nota)
       VALUES ($1, $2, $3)`,
      [usuarios[i].id, filme.id, notas[i]],
    );
  }
}

beforeAll(async () => {
  const diretorResult = await pool.query(
    `INSERT INTO diretores (nome)
     VALUES ($1)
     RETURNING id`,
    [`${prefixo} Diretor`],
  );

  diretor = diretorResult.rows[0];

  for (const nome of ["Drama", "Ficção"]) {
    const result = await pool.query(
      `INSERT INTO generos (nome)
       VALUES ($1)
       RETURNING id, nome`,
      [`${prefixo} ${nome}`],
    );

    generos.push(result.rows[0]);
  }

  for (let i = 1; i <= 6; i++) {
    const result = await pool.query(
      `INSERT INTO usuarios (nome, email, senha_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [
        `${prefixo} Usuário ${i}`,
        `filmes-${Date.now()}-${i}@cinetrack.test`,
        "hash-ficticio-para-teste",
      ],
    );

    usuarios.push(result.rows[0]);
  }

  const filmeSemAvaliacoes = await criarFilme("Sem Avaliações");
  const filmeCincoAvaliacoes = await criarFilme("Cinco Avaliações");
  const filmeSeisAvaliacoes = await criarFilme("Seis Avaliações");
  const filmeQuatroAvaliacoes = await criarFilme("Quatro Avaliações");
  const filmeInativo = await criarFilme("Inativo", false);

  await pool.query(
    `INSERT INTO filme_genero (filme_id, genero_id)
     VALUES ($1, $2), ($1, $3)`,
    [filmeCincoAvaliacoes.id, generos[0].id, generos[1].id],
  );

  await adicionarAvaliacoes(filmeCincoAvaliacoes, [5, 4, 4.5, 3.5, 5]);

  await adicionarAvaliacoes(filmeSeisAvaliacoes, [5, 5, 4.5, 5, 4.5, 5]);

  await adicionarAvaliacoes(filmeQuatroAvaliacoes, [5, 5, 5, 5]);

  await adicionarAvaliacoes(filmeInativo, [5, 5, 5, 5, 5]);

  // Mantém referências explícitas para os cenários de teste.
  filmes = [
    filmeSemAvaliacoes,
    filmeCincoAvaliacoes,
    filmeSeisAvaliacoes,
    filmeQuatroAvaliacoes,
    filmeInativo,
  ];
});

afterAll(async () => {
  const idsFilmes = filmes.map((filme) => filme.id);
  const idsUsuarios = usuarios.map((usuario) => usuario.id);
  const idsGeneros = generos.map((genero) => genero.id);

  if (idsFilmes.length > 0) {
    await pool.query(
      "DELETE FROM avaliacoes WHERE filme_id = ANY($1::bigint[])",
      [idsFilmes],
    );

    await pool.query(
      "DELETE FROM filme_genero WHERE filme_id = ANY($1::bigint[])",
      [idsFilmes],
    );

    await pool.query("DELETE FROM filmes WHERE id = ANY($1::bigint[])", [
      idsFilmes,
    ]);
  }

  if (idsUsuarios.length > 0) {
    await pool.query("DELETE FROM usuarios WHERE id = ANY($1::bigint[])", [
      idsUsuarios,
    ]);
  }

  if (idsGeneros.length > 0) {
    await pool.query("DELETE FROM generos WHERE id = ANY($1::bigint[])", [
      idsGeneros,
    ]);
  }

  if (diretor) {
    await pool.query("DELETE FROM diretores WHERE id = $1", [diretor.id]);
  }
});

describe("Integração da API - Filmes", () => {
  it("deve listar somente filmes ativos", async () => {
    const response = await request(app).get("/api/filmes");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const ids = response.body.map((filme) => String(filme.id));

    expect(ids).toContain(String(filmes[0].id));
    expect(ids).toContain(String(filmes[1].id));
    expect(ids).not.toContain(String(filmes[4].id));
  });

  it("deve retornar os filmes em ordem alfabética", async () => {
    const response = await request(app).get("/api/filmes");

    const titulos = response.body.map((filme) => filme.titulo);
    const ordenados = [...titulos].sort((a, b) => a.localeCompare(b, "pt-BR"));

    expect(titulos).toEqual(ordenados);
  });

  it("deve retornar os gêneros e os dados do diretor", async () => {
    const response = await request(app).get("/api/filmes");

    const filme = response.body.find(
      (item) => String(item.id) === String(filmes[1].id),
    );

    expect(filme).toBeDefined();
    expect(filme.diretor).toBe(`${prefixo} Diretor`);
    expect(filme.generos).toEqual(
      expect.arrayContaining([`${prefixo} Drama`, `${prefixo} Ficção`]),
    );
  });

  it("deve calcular corretamente a média e a elegibilidade para ranking", async () => {
    const response = await request(app).get("/api/filmes");

    const filmeCinco = response.body.find(
      (item) => String(item.id) === String(filmes[1].id),
    );

    const filmeQuatro = response.body.find(
      (item) => String(item.id) === String(filmes[3].id),
    );

    expect(Number(filmeCinco.media_avaliacoes)).toBe(4.4);
    expect(Number(filmeCinco.total_avaliacoes)).toBe(5);
    expect(filmeCinco.elegivel_ranking).toBe(true);

    expect(Number(filmeQuatro.media_avaliacoes)).toBe(5);
    expect(Number(filmeQuatro.total_avaliacoes)).toBe(4);
    expect(filmeQuatro.elegivel_ranking).toBe(false);
  });

  it("deve retornar zero para filmes sem avaliações", async () => {
    const response = await request(app).get("/api/filmes");

    const filme = response.body.find(
      (item) => String(item.id) === String(filmes[0].id),
    );

    expect(Number(filme.media_avaliacoes)).toBe(0);
    expect(Number(filme.total_avaliacoes)).toBe(0);
    expect(filme.elegivel_ranking).toBe(false);
  });

  it("deve listar somente filmes elegíveis no ranking", async () => {
    const response = await request(app).get("/api/filmes/ranking");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const ids = response.body.map((filme) => String(filme.id));

    expect(ids).toContain(String(filmes[1].id));
    expect(ids).toContain(String(filmes[2].id));
    expect(ids).not.toContain(String(filmes[3].id));
    expect(ids).not.toContain(String(filmes[4].id));
    expect(ids).not.toContain(String(filmes[0].id));
  });

  it("deve ordenar o ranking pela média das avaliações", async () => {
    const response = await request(app).get("/api/filmes/ranking");

    const posicaoCinco = response.body.findIndex(
      (item) => String(item.id) === String(filmes[1].id),
    );

    const posicaoSeis = response.body.findIndex(
      (item) => String(item.id) === String(filmes[2].id),
    );

    expect(posicaoSeis).toBeLessThan(posicaoCinco);
  });

  it("deve consultar os detalhes de um filme existente", async () => {
    const response = await request(app).get(`/api/filmes/${filmes[1].id}`);

    expect(response.status).toBe(200);
    expect(String(response.body.id)).toBe(String(filmes[1].id));
    expect(response.body.titulo).toBe(filmes[1].titulo);
    expect(response.body.diretor).toBe(`${prefixo} Diretor`);
    expect(Number(response.body.total_avaliacoes)).toBe(5);
    expect(Number(response.body.media_avaliacoes)).toBe(4.4);
  });

  it("deve rejeitar identificador inválido", async () => {
    const response = await request(app).get("/api/filmes/abc");

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Identificador de filme inválido.");
  });

  it("deve retornar 404 para filme inexistente", async () => {
    const response = await request(app).get("/api/filmes/999999999999999");

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado.");
  });

  it("deve retornar 404 para filme inativo", async () => {
    const response = await request(app).get(`/api/filmes/${filmes[4].id}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Filme não encontrado.");
  });
});
