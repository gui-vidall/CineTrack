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

  if (!caPath) {
    throw new Error("DB_SSL_CA deve ser configurado quando DB_SSL=true.");
  }

  poolConfig.ssl = {
    ca: fs.readFileSync(path.resolve(caPath), "utf8"),
    rejectUnauthorized: true,
  };
}

export const pool = new Pool(poolConfig);
