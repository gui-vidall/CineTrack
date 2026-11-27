import { describe, it, expect, vi } from "vitest";
import request from "supertest";

const { mockQuery } = vi.hoisted(() => ({
  mockQuery: vi.fn(),
}));

vi.mock("../../src/config/database.js", () => ({
  pool: {
    query: mockQuery,
    connect: vi.fn(),
  },
}));

vi.mock("../../src/config/email.js", () => ({
  sendEmail: vi.fn(),
}));

import app from "../../src/app.js";

describe("Proteção das rotas administrativas", () => {
  const rotas = [
    {
      metodo: "get",
      caminho: "/api/admin/filmes",
    },
    {
      metodo: "get",
      caminho: "/api/admin/diretores",
    },
    {
      metodo: "post",
      caminho: "/api/admin/diretores",
    },
    {
      metodo: "get",
      caminho: "/api/admin/generos",
    },
    {
      metodo: "post",
      caminho: "/api/admin/generos",
    },
    {
      metodo: "post",
      caminho: "/api/admin/filmes",
    },
    {
      metodo: "put",
      caminho: "/api/admin/filmes/1",
    },
    {
      metodo: "patch",
      caminho: "/api/admin/filmes/1/status",
    },
    {
      metodo: "patch",
      caminho: "/api/admin/generos/1/status",
    },
  ];

  it.each(rotas)(
    "$metodo $caminho deve exigir autenticação",
    async ({ metodo, caminho }) => {
      mockQuery.mockReset();

      const response = await request(app)[metodo](caminho);

      expect(response.status).toBe(401);

      expect(response.body.message).toBe("Autenticação necessária.");

      expect(mockQuery).not.toHaveBeenCalled();
    },
  );
});
