import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import app from "../../src/app.js";
import { pool } from "../../src/config/database.js";

let usuario;
let token;
let outroUsuario;
let diretor;
let filme;

beforeAll(async () => {
  const senhaHash = await bcrypt.hash("SenhaTeste123", 10);

  const result = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash)
     VALUES ($1, $2, $3)
     RETURNING id, nome, email`,
    ["Usuário Perfil Teste", `perfil-${Date.now()}@cinetrack.test`, senhaHash],
  );

  usuario = result.rows[0];

  const outroResultado = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash)
   VALUES ($1, $2, $3)
   RETURNING id, nome, email`,
    [
      "Segundo Usuário Teste",
      `perfil-outro-${Date.now()}@cinetrack.test`,
      senhaHash,
    ],
  );

  outroUsuario = outroResultado.rows[0];

  const diretorResult = await pool.query(
    `INSERT INTO diretores (nome)
   VALUES ($1)
   RETURNING id`,
    ["Diretor Integração Teste"],
  );

  diretor = diretorResult.rows[0];

  const filmeResult = await pool.query(
    `INSERT INTO filmes (
    diretor_id,
    titulo,
    data_lancamento,
    duracao
  )
  VALUES ($1, $2, $3, $4)
  RETURNING id`,
    [diretor.id, "Filme Integração Teste", "2025-01-01", 120],
  );

  filme = filmeResult.rows[0];

  await pool.query(
    `INSERT INTO avaliacoes (usuario_id, filme_id, nota)
   VALUES ($1, $2, $3)`,
    [usuario.id, filme.id, 4.5],
  );

  await pool.query(
    `INSERT INTO favoritos (usuario_id, filme_id)
   VALUES ($1, $2)`,
    [usuario.id, filme.id],
  );

  await pool.query(
    `INSERT INTO historico_filmes (usuario_id, filme_id)
   VALUES ($1, $2)`,
    [usuario.id, filme.id],
  );

  await pool.query(
    `INSERT INTO listas (usuario_id, nome, descricao)
   VALUES ($1, $2, $3)`,
    [usuario.id, "Lista de Integração", "Lista temporária de teste"],
  );

  const login = await request(app).post("/api/auth/login").send({
    email: usuario.email,
    senha: "SenhaTeste123",
  });

  if (login.status !== 200) {
    throw new Error("Não foi possível autenticar o usuário de teste.");
  }

  token = login.body.token;
});

afterAll(async () => {
  if (usuario && filme) {
    await pool.query("DELETE FROM avaliacoes WHERE usuario_id = $1", [
      usuario.id,
    ]);

    await pool.query("DELETE FROM favoritos WHERE usuario_id = $1", [
      usuario.id,
    ]);

    await pool.query("DELETE FROM historico_filmes WHERE usuario_id = $1", [
      usuario.id,
    ]);

    await pool.query("DELETE FROM listas WHERE usuario_id = $1", [usuario.id]);

    await pool.query("DELETE FROM filmes WHERE id = $1", [filme.id]);

    await pool.query("DELETE FROM diretores WHERE id = $1", [diretor.id]);
  }

  if (usuario) {
    await pool.query("DELETE FROM usuarios WHERE id = $1", [usuario.id]);
  }

  if (outroUsuario) {
    await pool.query("DELETE FROM usuarios WHERE id = $1", [outroUsuario.id]);
  }
});

describe("Integração da API - Perfil", () => {
  it("deve consultar o perfil do usuário autenticado", async () => {
    const response = await request(app)
      .get("/api/perfil")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);

    expect(response.body.usuario).toMatchObject({
      id: usuario.id,
      nome: "Usuário Perfil Teste",
      email: usuario.email,
      perfil: "USER",
    });
  });

  it("não deve consultar o perfil sem autenticação", async () => {
    const response = await request(app).get("/api/perfil");

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Autenticação necessária.");
  });

  it("deve atualizar nome e e-mail do perfil", async () => {
    const response = await request(app)
      .put("/api/perfil")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "  Novo Nome Teste  ",
        email: `  atualizado-${usuario.id}@cinetrack.test  `,
      });

    expect(response.status).toBe(200);
    expect(response.body.usuario.nome).toBe("Novo Nome Teste");
    expect(response.body.usuario.email).toBe(
      `atualizado-${usuario.id}@cinetrack.test`,
    );

    // Atualiza o e-mail utilizado pelos testes seguintes.
    usuario.email = response.body.usuario.email;

    const result = await pool.query(
      "SELECT nome, email FROM usuarios WHERE id = $1",
      [usuario.id],
    );

    expect(result.rows[0]).toMatchObject({
      nome: "Novo Nome Teste",
      email: `atualizado-${usuario.id}@cinetrack.test`,
    });
  });

  it("deve atualizar o avatar com URL válida", async () => {
    const response = await request(app)
      .put("/api/perfil")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "Novo Nome Teste",
        email: `atualizado-${usuario.id}@cinetrack.test`,
        avatar_url: "https://example.com/avatar.png",
      });

    expect(response.status).toBe(200);
    expect(response.body.usuario.avatar_url).toBe(
      "https://example.com/avatar.png",
    );

    const result = await pool.query(
      "SELECT avatar_url FROM usuarios WHERE id = $1",
      [usuario.id],
    );

    expect(result.rows[0].avatar_url).toBe("https://example.com/avatar.png");
  });

  it("deve remover o avatar quando receber null", async () => {
    const response = await request(app)
      .put("/api/perfil")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "Novo Nome Teste",
        email: `atualizado-${usuario.id}@cinetrack.test`,
        avatar_url: null,
      });

    expect(response.status).toBe(200);
    expect(response.body.usuario.avatar_url).toBeNull();
  });

  it("deve rejeitar endereço de e-mail inválido", async () => {
    const response = await request(app)
      .put("/api/perfil")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "Novo Nome Teste",
        email: "email-invalido",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe um endereço de e-mail válido.");
  });

  it("não deve permitir utilizar o e-mail de outra conta", async () => {
    const response = await request(app)
      .put("/api/perfil")
      .set("Authorization", `Bearer ${token}`)
      .send({
        nome: "Usuário Perfil Teste",
        email: outroUsuario.email,
      });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe(
      "Este e-mail já está sendo utilizado por outra conta.",
    );
  });

  it("deve rejeitar alteração com senha atual incorreta", async () => {
    const response = await request(app)
      .patch("/api/perfil/senha")
      .set("Authorization", `Bearer ${token}`)
      .send({
        senha_atual: "SenhaErrada123",
        nova_senha: "NovaSenha123",
        confirmar_senha: "NovaSenha123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A senha atual está incorreta.");
  });

  it("deve rejeitar confirmação de senha divergente", async () => {
    const response = await request(app)
      .patch("/api/perfil/senha")
      .set("Authorization", `Bearer ${token}`)
      .send({
        senha_atual: "SenhaTeste123",
        nova_senha: "NovaSenha123",
        confirmar_senha: "OutraSenha123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "A confirmação da nova senha não corresponde.",
    );
  });

  it("não deve permitir reutilizar a senha atual", async () => {
    const response = await request(app)
      .patch("/api/perfil/senha")
      .set("Authorization", `Bearer ${token}`)
      .send({
        senha_atual: "SenhaTeste123",
        nova_senha: "SenhaTeste123",
        confirmar_senha: "SenhaTeste123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "A nova senha deve ser diferente da atual.",
    );
  });

  it("deve alterar a senha, invalidar o token anterior e persistir o novo hash", async () => {
    const tokenAnterior = token;

    const response = await request(app)
      .patch("/api/perfil/senha")
      .set("Authorization", `Bearer ${tokenAnterior}`)
      .send({
        senha_atual: "SenhaTeste123",
        nova_senha: "NovaSenha123",
        confirmar_senha: "NovaSenha123",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Senha alterada com sucesso!");

    const result = await pool.query(
      "SELECT senha_hash, token_version FROM usuarios WHERE id = $1",
      [usuario.id],
    );

    expect(
      await bcrypt.compare("NovaSenha123", result.rows[0].senha_hash),
    ).toBe(true);

    expect(
      await bcrypt.compare("SenhaTeste123", result.rows[0].senha_hash),
    ).toBe(false);

    // Confirma que a versão de autenticação foi incrementada.
    expect(result.rows[0].token_version).toBe(1);

    // Confirma que o token anterior foi invalidado.
    const acessoAnterior = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${tokenAnterior}`);

    expect(acessoAnterior.status).toBe(401);

    // Obtém um novo token usando a senha atualizada.
    const novoLogin = await request(app).post("/api/auth/login").send({
      email: usuario.email,
      senha: "NovaSenha123",
    });

    expect(novoLogin.status).toBe(200);

    // Atualiza o token compartilhado pelos testes seguintes.
    token = novoLogin.body.token;
  });

  it("deve retornar as estatísticas reais do usuário", async () => {
    const response = await request(app)
      .get("/api/perfil/estatisticas")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);

    expect(response.body.estatisticas).toMatchObject({
      avaliacoes: "1",
      favoritos: "1",
      historico: "1",
      listas: "1",
    });
  });

  it("não deve desativar a conta com senha incorreta", async () => {
    const response = await request(app)
      .delete("/api/perfil")
      .set("Authorization", `Bearer ${token}`)
      .send({
        senha_atual: "SenhaErrada123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A senha atual está incorreta.");

    const result = await pool.query(
      "SELECT ativo FROM usuarios WHERE id = $1",
      [usuario.id],
    );

    expect(result.rows[0].ativo).toBe(true);
  });

  it("não deve desativar a conta sem informar a senha", async () => {
    const response = await request(app)
      .delete("/api/perfil")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A senha atual é obrigatória.");

    const result = await pool.query(
      "SELECT ativo FROM usuarios WHERE id = $1",
      [usuario.id],
    );

    expect(result.rows[0].ativo).toBe(true);
  });

  it("deve desativar a conta e bloquear o acesso posterior", async () => {
    const response = await request(app)
      .delete("/api/perfil")
      .set("Authorization", `Bearer ${token}`)
      .send({
        senha_atual: "NovaSenha123",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Conta desativada com sucesso.");

    const result = await pool.query(
      "SELECT ativo FROM usuarios WHERE id = $1",
      [usuario.id],
    );

    expect(result.rows[0].ativo).toBe(false);

    const acesso = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(acesso.status).toBe(401);
    expect(acesso.body.message).toBe(
      "Sua conta está desativada ou não está disponível.",
    );
  });
});
