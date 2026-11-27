import { beforeAll, afterAll } from "vitest";
import { pool } from "../../src/config/database.js";

beforeAll(() => {
  const databaseName = process.env.DB_NAME;

  if (databaseName !== "cinetrack_test") {
    throw new Error(
      `Testes de integração bloqueados: banco configurado "${databaseName}". ` +
        'O banco permitido é exclusivamente "cinetrack_test".',
    );
  }
});

afterAll(async () => {
  await pool.end();
});
