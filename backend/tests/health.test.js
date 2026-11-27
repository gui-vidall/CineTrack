import { beforeEach, describe, it, expect, vi } from "vitest";
import request from "supertest";

const { mockQuery } = vi.hoisted(() => ({
  mockQuery: vi.fn(),
}));

vi.mock("../src/config/database.js", () => ({
  pool: {
    query: mockQuery,
  },
}));

vi.mock("../src/config/email.js", () => ({
  sendEmail: vi.fn(),
}));

import app from "../src/app.js";

describe("GET /health", () => {
  beforeEach(() => {
    mockQuery.mockReset();
  });

  it("deve retornar 200 quando o banco estiver conectado", async () => {
    mockQuery.mockResolvedValue({ rows: [] });

    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "online",
      api: "operacional",
      database: "conectado",
    });
    expect(mockQuery).toHaveBeenCalledWith("SELECT 1");
  });

  it("deve retornar 503 quando o banco estiver indisponível", async () => {
    mockQuery.mockRejectedValue(new Error("Falha na conexão"));

    const response = await request(app).get("/health");

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      status: "degradado",
      api: "operacional",
      database: "indisponível",
    });
  });
});
