import { beforeEach, describe, it, expect, vi } from "vitest";

import request from "supertest";
import crypto from "node:crypto";
import bcrypt from "bcrypt";

const tokenValido = "a".repeat(64);

const { mockQuery, mockClientQuery, mockRelease } = vi.hoisted(() => ({
  mockQuery: vi.fn(),
  mockClientQuery: vi.fn(),
  mockRelease: vi.fn(),
}));

vi.mock("../../src/config/database.js", () => ({
  pool: {
    query: mockQuery,
    connect: vi.fn(async () => ({
      query: mockClientQuery,
      release: mockRelease,
    })),
  },
}));

vi.mock("../../src/config/email.js", () => ({
  sendEmail: vi.fn(),
}));

import app from "../../src/app.js";

describe("POST /api/recuperacao/redefinir", () => {
  beforeEach(() => {
    mockQuery.mockReset();
    mockClientQuery.mockReset();
    mockRelease.mockReset();

    mockClientQuery.mockResolvedValue({ rows: [] });
  });

  it("deve redefinir senha com token válido", async () => {
    const token = tokenValido;

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    mockClientQuery.mockImplementation(async (sql) => {
      if (sql.includes("SELECT r.id, r.usuario_id")) {
        return {
          rows: [{ id: 1, usuario_id: 10 }],
        };
      }

      if (sql.includes("SELECT id") && sql.includes("FOR UPDATE")) {
        return {
          rows: [{ id: 1 }],
        };
      }

      if (sql.includes("UPDATE usuarios")) {
        return {
          rows: [{ id: 10 }],
        };
      }

      return { rows: [] };
    });

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token,
        nova_senha: "NovaSenha123",
        confirmar_senha: "NovaSenha123",
      });

    expect(response.status).toBe(200);

    expect(response.body.message).toBe(
      "Senha redefinida com sucesso. Faça login com sua nova senha.",
    );

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("BEGIN"),
    );

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("COMMIT"),
    );

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE usuarios"),
      [expect.any(String), 10],
    );

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE recuperacao_senhas"),
      [10],
    );

    const chamadaHash = mockClientQuery.mock.calls.find(([sql]) =>
      sql.includes("UPDATE usuarios"),
    );

    const senhaHash = chamadaHash[1][0];

    expect(senhaHash).not.toBe("NovaSenha123");
    expect(await bcrypt.compare("NovaSenha123", senhaHash)).toBe(true);

    expect(mockRelease).toHaveBeenCalledTimes(1);
    expect(tokenHash).toHaveLength(64);
  });

  it("deve rejeitar token inválido, expirado ou utilizado", async () => {
    mockClientQuery.mockImplementation(async (sql) => {
      if (sql.includes("SELECT r.id, r.usuario_id")) {
        return { rows: [] };
      }

      return { rows: [] };
    });

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: "b".repeat(64),
        nova_senha: "NovaSenha123",
        confirmar_senha: "NovaSenha123",
      });

    expect(response.status).toBe(400);

    expect(response.body.message).toBe(
      "Token inválido, expirado ou já utilizado.",
    );

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("ROLLBACK"),
    );

    expect(mockClientQuery).not.toHaveBeenCalledWith(
      expect.stringContaining("COMMIT"),
    );

    expect(mockRelease).toHaveBeenCalledTimes(1);
  });

  it("deve rejeitar senhas diferentes", async () => {
    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: tokenValido,
        nova_senha: "NovaSenha123",
        confirmar_senha: "OutraSenha123",
      });

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("As senhas não coincidem.");
  });

  it("deve rejeitar senha com menos de 8 caracteres", async () => {
    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: tokenValido,
        nova_senha: "1234567",
        confirmar_senha: "1234567",
      });

    expect(response.status).toBe(400);

    expect(response.body.message).toBe(
      "A senha deve possuir pelo menos 8 caracteres.",
    );
  });

  it("deve rejeitar senha acima de 72 bytes", async () => {
    const senha = "A".repeat(73);

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: tokenValido,
        nova_senha: senha,
        confirmar_senha: senha,
      });

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("A senha excede o limite permitido.");
  });

  it("deve rejeitar campos obrigatórios ausentes", async () => {
    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: "",
        nova_senha: "",
        confirmar_senha: "",
      });

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("Informe o token e os campos de senha.");
  });

  it("deve executar rollback quando ocorrer erro no banco", async () => {
    mockClientQuery.mockImplementation(async (sql) => {
      if (sql.includes("SELECT r.id, r.usuario_id")) {
        return {
          rows: [{ id: 1, usuario_id: 10 }],
        };
      }

      if (sql.includes("SELECT id") && sql.includes("FOR UPDATE")) {
        return {
          rows: [{ id: 1 }],
        };
      }

      if (sql.includes("UPDATE usuarios")) {
        throw new Error("Falha simulada no banco");
      }

      return { rows: [] };
    });

    const response = await request(app)
      .post("/api/recuperacao/redefinir")
      .send({
        token: tokenValido,
        nova_senha: "NovaSenha123",
        confirmar_senha: "NovaSenha123",
      });

    expect(response.status).toBe(500);

    expect(response.body.message).toBe("Não foi possível redefinir sua senha.");

    expect(mockClientQuery).toHaveBeenCalledWith(
      expect.stringContaining("ROLLBACK"),
    );

    expect(mockClientQuery).not.toHaveBeenCalledWith(
      expect.stringContaining("COMMIT"),
    );

    expect(mockRelease).toHaveBeenCalledTimes(1);
  });
});
