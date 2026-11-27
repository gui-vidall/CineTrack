import { beforeEach, describe, it, expect, vi } from "vitest";

import request from "supertest";
import jwt from "jsonwebtoken";

const { mockQuery } = vi.hoisted(() => ({
  mockQuery: vi.fn(),
}));

vi.mock("../../src/config/database.js", () => ({
  pool: {
    query: mockQuery,
  },
}));

vi.mock("../../src/config/email.js", () => ({
  sendEmail: vi.fn(),
}));

import app from "../../src/app.js";

const JWT_SECRET = "segredo-teste-cinetrack";

function gerarToken(usuarioId) {
  return jwt.sign({}, JWT_SECRET, {
    subject: String(usuarioId),
    expiresIn: "1h",
  });
}

describe("Autorização administrativa", () => {
  beforeEach(() => {
    mockQuery.mockReset();
    process.env.JWT_SECRET = JWT_SECRET;
  });

  it("deve rejeitar acesso sem token", async () => {
    const response = await request(app).get("/api/admin/verificar-acesso");

    expect(response.status).toBe(401);

    expect(response.body.message).toBe("Autenticação necessária.");

    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("deve rejeitar usuário comum", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          ativo: true,
          perfil: "USER",
        },
      ],
    });

    const token = gerarToken(1);

    const response = await request(app)
      .get("/api/admin/verificar-acesso")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);

    expect(response.body.message).toBe("Acesso restrito a administradores.");

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve permitir acesso ao administrador", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          ativo: true,
          perfil: "ADMIN",
        },
      ],
    });

    const token = gerarToken(2);

    const response = await request(app)
      .get("/api/admin/verificar-acesso")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);

    expect(response.body.message).toBe("Acesso administrativo autorizado.");

    expect(response.body.usuario).toEqual({
      id: "2",
      perfil: "ADMIN",
    });

    expect(mockQuery).toHaveBeenCalledTimes(1);
  });

  it("deve utilizar o perfil atual do banco, não um perfil informado no token", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          ativo: true,
          perfil: "USER",
        },
      ],
    });

    const token = jwt.sign({ perfil: "ADMIN" }, JWT_SECRET, {
      subject: "3",
      expiresIn: "1h",
    });

    const response = await request(app)
      .get("/api/admin/verificar-acesso")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);

    expect(response.body.message).toBe("Acesso restrito a administradores.");
  });

  it("deve reconhecer alteração de USER para ADMIN no banco", async () => {
    mockQuery.mockResolvedValueOnce({
      rows: [
        {
          ativo: true,
          perfil: "ADMIN",
        },
      ],
    });

    const token = gerarToken(4);

    const response = await request(app)
      .get("/api/admin/verificar-acesso")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.usuario.perfil).toBe("ADMIN");
  });
});
