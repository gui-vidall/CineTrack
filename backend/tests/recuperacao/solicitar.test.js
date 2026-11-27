import { beforeEach, describe, it, expect, vi } from "vitest";

import request from "supertest";
import crypto from "node:crypto";

const { mockQuery, mockSendEmail } = vi.hoisted(() => ({
  mockQuery: vi.fn(),
  mockSendEmail: vi.fn(),
}));

vi.mock("../../src/config/database.js", () => ({
  pool: {
    query: mockQuery,
  },
}));

vi.mock("../../src/config/email.js", () => ({
  sendEmail: mockSendEmail,
}));

import app from "../../src/app.js";

describe("POST /api/recuperacao/solicitar", () => {
  beforeEach(() => {
    mockQuery.mockReset();
    mockSendEmail.mockReset();

    process.env.FRONTEND_URL = "http://localhost:5173";

    mockSendEmail.mockResolvedValue({
      id: "email-teste",
    });
  });

  it("deve solicitar recuperação para usuário ativo", async () => {
    mockQuery
      .mockResolvedValueOnce({
        rows: [
          {
            id: 1,
            nome: "Usuário Teste",
            email: "teste@cinetrack.com",
          },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          {
            id: 123,
          },
        ],
      });

    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({
        email: "teste@cinetrack.com",
      });

    expect(response.status).toBe(200);

    expect(response.body.message).toBe(
      "Se existir uma conta ativa com esse e-mail, você receberá as instruções de recuperação.",
    );

    expect(mockQuery).toHaveBeenCalledTimes(2);
    expect(mockSendEmail).toHaveBeenCalledTimes(1);

    const parametros = mockQuery.mock.calls[1][1];
    const tokenHash = parametros[1];

    expect(tokenHash).toMatch(/^[a-f0-9]{64}$/);

    const html = mockSendEmail.mock.calls[0][0].html;
    const tokenEncontrado = html.match(/token=([a-f0-9]{64})/);

    expect(tokenEncontrado).not.toBeNull();

    const tokenOriginal = tokenEncontrado[1];

    expect(
      crypto.createHash("sha256").update(tokenOriginal).digest("hex"),
    ).toBe(tokenHash);
  });

  it("deve retornar resposta genérica quando o usuário não existir", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [],
    });

    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({
        email: "inexistente@cinetrack.com",
      });

    expect(response.status).toBe(200);

    expect(response.body.message).toBe(
      "Se existir uma conta ativa com esse e-mail, você receberá as instruções de recuperação.",
    );

    expect(mockQuery).toHaveBeenCalledTimes(1);
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("deve rejeitar e-mail ausente ou inválido", async () => {
    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({
        email: "",
      });

    expect(response.status).toBe(400);

    expect(response.body.message).toBe("Informe um endereço de e-mail válido.");

    expect(mockQuery).not.toHaveBeenCalled();
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("deve normalizar o e-mail antes da consulta", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [],
    });

    const response = await request(app)
      .post("/api/recuperacao/solicitar")
      .send({
        email: "  TESTE@CINETRACK.COM  ",
      });

    expect(response.status).toBe(200);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("WHERE email = $1 AND ativo = TRUE"),
      ["teste@cinetrack.com"],
    );
  });
});
