import "dotenv/config";
import pg from "pg";
import fs from "node:fs";
import path from "node:path";

const { Pool } = pg;

const poolConfig = {
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
};

if (process.env.DB_SSL === "true") {
  const caPath = process.env.DB_SSL_CA;

  poolConfig.ssl = {
    rejectUnauthorized: true,
    ...(caPath && {
      ca: fs.readFileSync(path.resolve(caPath), "utf8"),
    }),
  };
}

export const pool = new Pool(poolConfig);

pool.on("error", (error) => {
  console.error("Erro inesperado em cliente ocioso do PostgreSQL:", error);
});
