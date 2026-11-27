import { describe, expect, it } from "vitest";
import { pool } from "../../src/config/database.js";

describe("Integração com PostgreSQL", () => {
  it("deve conectar exclusivamente ao banco cinetrack_test", async () => {
    const result = await pool.query("SELECT current_database() AS database");

    expect(result.rows[0].database).toBe("cinetrack_test");
  });

  it("deve possuir todas as tabelas esperadas", async () => {
    const result = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    const tables = result.rows.map((row) => row.table_name);

    expect(tables).toEqual(
      expect.arrayContaining([
        "avaliacoes",
        "diretores",
        "favoritos",
        "filme_genero",
        "filmes",
        "generos",
        "historico_filmes",
        "lista_filmes",
        "listas",
        "recuperacao_senhas",
        "usuarios",
      ]),
    );
  });

  it("deve inserir e consultar um usuário de teste", async () => {
    const email = `integracao-${Date.now()}@cinetrack.test`;

    try {
      const insertResult = await pool.query(
        `INSERT INTO usuarios (nome, email, senha_hash)
       VALUES ($1, $2, $3)
       RETURNING id, nome, email, perfil, ativo`,
        ["Usuário de Integração", email, "hash-ficticio-para-teste"],
      );

      expect(insertResult.rows).toHaveLength(1);
      expect(insertResult.rows[0]).toMatchObject({
        nome: "Usuário de Integração",
        email,
        perfil: "USER",
        ativo: true,
      });

      const selectResult = await pool.query(
        "SELECT id, nome, email FROM usuarios WHERE id = $1",
        [insertResult.rows[0].id],
      );

      expect(selectResult.rows).toHaveLength(1);
      expect(selectResult.rows[0].email).toBe(email);
    } finally {
      await pool.query("DELETE FROM usuarios WHERE email = $1", [email]);
    }
  });
});
