import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import crypto from "node:crypto";
import app from "../../src/app.js";
import { pool } from "../../src/config/database.js";

const mocks = vi.hoisted(() => ({
  sendEmail: vi.fn(),
}));

vi.mock("../../src/config/email.js", () => ({
  sendEmail: mocks.sendEmail,
}));

let usuario;
let usuarioInativo;

const prefixo = `Integracao Recuperacao ${Date.now()}`;

const mensagemGenerica =
  "Se existir uma conta ativa com esse e-mail, você receberá as instruções de recuperação.";

const senhaOriginal = "SenhaTeste123";

beforeAll(async () => {
  const senhaHash = await bcrypt.hash(senhaOriginal, 10);

  const usuarioResult = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash)
     VALUES ($1, $2, $3)
     RETURNING id, nome, email`,
    [
      `${prefixo} Usuario`,
      `recuperacao-${Date.now()}@cinetrack.test`,
      senhaHash,
    ],
  );

  usuario = usuarioResult.rows[0];

  const inativoResult = await pool.query(
    `INSERT INTO usuarios (nome, email, senha_hash, ativo)
     VALUES ($1, $2, $3, FALSE)
     RETURNING id, nome, email`,
    [
      `${prefixo} Usuario Inativo`,
      `recuperacao-inativo-${Date.now()}@cinetrack.test`,
      senhaHash,
    ],
  );

  usuarioInativo = inativoResult.rows[0];
});

beforeEach(() => {
  vi.clearAllMocks();
  mocks.sendEmail.mockResolvedValue({ id: "email-teste" });
});

afterAll(async () => {
  const ids = [usuario?.id, usuarioInativo?.id].filter(Boolean);

  if (ids.length > 0) {
    await pool.query(
      "DELETE FROM recuperacao_senhas WHERE usuario_id = ANY($1::bigint[])",
      [ids],
    );

    await pool.query("DELETE FROM usuarios WHERE id = ANY($1::bigint[])", [
      ids,
    ]);
  }
});

async function criarToken(usuarioId, opcoes = {}) {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const expiracao =
    opcoes.expirado === true
      ? new Date(Date.now() - 60 * 1000)
      : new Date(Date.now() + 30 * 60 * 1000);

  const result = await pool.query(
    `INSERT INTO recuperacao_senhas
      (usuario_id, token_hash, expira_em, utilizado_em)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [usuarioId, tokenHash, expiracao, opcoes.utilizado ? new Date() : null],
  );

  return {
    token,
    tokenHash,
    id: result.rows[0].id,
  };
}

describe("Integração da API - Recuperação de senha", () => {
  // Solicitação de recuperação

  it("deve rejeitar solicitação sem e-mail", async () => {
    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe um endereço de e-mail válido.");

    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("deve rejeitar e-mail que não seja texto", async () => {
    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({ email: 123 });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe um endereço de e-mail válido.");
  });

  it("deve retornar mensagem genérica para e-mail inexistente", async () => {
    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({ email: "inexistente@cinetrack.test" });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(mensagemGenerica);

    expect(mocks.sendEmail).not.toHaveBeenCalled();
  });

  it("deve retornar mensagem genérica para conta inativa", async () => {
    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({ email: usuarioInativo.email });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(mensagemGenerica);

    expect(mocks.sendEmail).not.toHaveBeenCalled();

    const result = await pool.query(
      "SELECT id FROM recuperacao_senhas WHERE usuario_id = $1",
      [usuarioInativo.id],
    );

    expect(result.rows).toHaveLength(0);
  });

  it("deve solicitar recuperação e enviar e-mail para conta ativa", async () => {
    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({ email: usuario.email });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(mensagemGenerica);

    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);

    const emailEnviado = mocks.sendEmail.mock.calls[0][0];

    expect(emailEnviado.to).toBe(usuario.email);
    expect(emailEnviado.subject).toBe("Recuperação de senha - CineTrack");
    expect(emailEnviado.html).toContain("Redefinir minha senha");
    expect(emailEnviado.html).toContain("/redefinir-senha?token=");

    const tokenExtraido = emailEnviado.html.match(/token=([a-f0-9]{64})/);

    expect(tokenExtraido).not.toBeNull();

    const token = tokenExtraido[1];
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const result = await pool.query(
      `SELECT token_hash, expira_em, utilizado_em
       FROM recuperacao_senhas
       WHERE usuario_id = $1 AND token_hash = $2`,
      [usuario.id, tokenHash],
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].token_hash).toBe(tokenHash);
    expect(result.rows[0].token_hash).not.toBe(token);
    expect(result.rows[0].utilizado_em).toBeNull();

    const tempoRestante =
      new Date(result.rows[0].expira_em).getTime() - Date.now();

    expect(tempoRestante).toBeGreaterThan(29 * 60 * 1000);
    expect(tempoRestante).toBeLessThanOrEqual(30 * 60 * 1000);
  });

  it("deve normalizar o e-mail antes de localizar a conta", async () => {
    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({ email: `  ${usuario.email.toUpperCase()}  ` });

    expect(response.status).toBe(200);
    expect(mocks.sendEmail).toHaveBeenCalledTimes(1);
    expect(mocks.sendEmail.mock.calls[0][0].to).toBe(usuario.email);
  });

  it("deve retornar erro interno se o envio de e-mail falhar", async () => {
    const tokensAntes = await pool.query(
      `SELECT COUNT(*)::int AS total
     FROM recuperacao_senhas
     WHERE usuario_id = $1`,
      [usuario.id],
    );

    mocks.sendEmail.mockRejectedValueOnce(
      new Error("Falha simulada no serviço de e-mail"),
    );

    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({ email: usuario.email });

    expect(response.status).toBe(500);
    expect(response.body.message).toBe(
      "Não foi possível processar a solicitação de recuperação.",
    );

    const tokensDepois = await pool.query(
      `SELECT COUNT(*)::int AS total
     FROM recuperacao_senhas
     WHERE usuario_id = $1`,
      [usuario.id],
    );

    expect(tokensDepois.rows[0].total).toBe(tokensAntes.rows[0].total);
  });

  // Validação da redefinição

  it("deve rejeitar redefinição sem token ou campos de senha", async () => {
    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Informe o token e os campos de senha.");
  });

  it("deve rejeitar senhas diferentes", async () => {
    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: "token-teste",
        nova_senha: "SenhaNova123",
        confirmar_senha: "SenhaDiferente123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("As senhas não coincidem.");
  });

  it("deve rejeitar senha com menos de 8 caracteres", async () => {
    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: "token-teste",
        nova_senha: "1234567",
        confirmar_senha: "1234567",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "A senha deve possuir pelo menos 8 caracteres.",
    );
  });

  it("deve rejeitar senha acima do limite de 72 bytes", async () => {
    const senhaLonga = "A".repeat(73);

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: "token-teste",
        nova_senha: senhaLonga,
        confirmar_senha: senhaLonga,
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("A senha excede o limite permitido.");
  });

  it("deve rejeitar token inexistente", async () => {
    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: crypto.randomBytes(32).toString("hex"),
        nova_senha: "SenhaNova123",
        confirmar_senha: "SenhaNova123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Token inválido, expirado ou já utilizado.",
    );
  });

  it("deve rejeitar token expirado", async () => {
    const token = await criarToken(usuario.id, { expirado: true });

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: token.token,
        nova_senha: "SenhaNova123",
        confirmar_senha: "SenhaNova123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Token inválido, expirado ou já utilizado.",
    );
  });

  it("deve rejeitar token já utilizado", async () => {
    const token = await criarToken(usuario.id, { utilizado: true });

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: token.token,
        nova_senha: "SenhaNova123",
        confirmar_senha: "SenhaNova123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Token inválido, expirado ou já utilizado.",
    );
  });

  it("deve rejeitar token associado a usuário inativo", async () => {
    const token = await criarToken(usuarioInativo.id);

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: token.token,
        nova_senha: "SenhaNova123",
        confirmar_senha: "SenhaNova123",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe(
      "Token inválido, expirado ou já utilizado.",
    );
  });

  // Redefinição e persistência

  it("deve redefinir senha e persistir o novo hash", async () => {
    const token = await criarToken(usuario.id);
    const novaSenha = "SenhaNova456";

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: token.token,
        nova_senha: novaSenha,
        confirmar_senha: novaSenha,
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
      "Senha redefinida com sucesso. Faça login com sua nova senha.",
    );

    const result = await pool.query(
      "SELECT senha_hash FROM usuarios WHERE id = $1",
      [usuario.id],
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].senha_hash).not.toBe(senhaOriginal);
    expect(await bcrypt.compare(novaSenha, result.rows[0].senha_hash)).toBe(
      true,
    );

    expect(await bcrypt.compare(senhaOriginal, result.rows[0].senha_hash)).toBe(
      false,
    );
  });

  it("deve marcar o token utilizado após a redefinição", async () => {
    const token = await criarToken(usuario.id);

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: token.token,
        nova_senha: "SenhaNova789",
        confirmar_senha: "SenhaNova789",
      });

    expect(response.status).toBe(200);

    const result = await pool.query(
      "SELECT utilizado_em FROM recuperacao_senhas WHERE id = $1",
      [token.id],
    );

    expect(result.rows[0].utilizado_em).not.toBeNull();
  });

  it("deve impedir a reutilização do token após redefinição", async () => {
    const token = await criarToken(usuario.id);

    const primeiraResposta = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: token.token,
        nova_senha: "SenhaNova111",
        confirmar_senha: "SenhaNova111",
      });

    expect(primeiraResposta.status).toBe(200);

    const segundaResposta = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: token.token,
        nova_senha: "SenhaNova222",
        confirmar_senha: "SenhaNova222",
      });

    expect(segundaResposta.status).toBe(400);
    expect(segundaResposta.body.message).toBe(
      "Token inválido, expirado ou já utilizado.",
    );
  });

  it("deve invalidar todos os tokens pendentes do usuário após redefinição", async () => {
    const primeiroToken = await criarToken(usuario.id);
    const segundoToken = await criarToken(usuario.id);

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: primeiroToken.token,
        nova_senha: "SenhaNova333",
        confirmar_senha: "SenhaNova333",
      });

    expect(response.status).toBe(200);

    const result = await pool.query(
      `SELECT utilizado_em
       FROM recuperacao_senhas
       WHERE id = ANY($1::bigint[])`,
      [[primeiroToken.id, segundoToken.id]],
    );

    expect(result.rows).toHaveLength(2);
    expect(result.rows.every((item) => item.utilizado_em !== null)).toBe(true);

    const tentativaSegundoToken = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: segundoToken.token,
        nova_senha: "SenhaNova444",
        confirmar_senha: "SenhaNova444",
      });

    expect(tentativaSegundoToken.status).toBe(400);
  });
});
