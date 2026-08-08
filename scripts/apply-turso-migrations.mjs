// Applies prisma/migrations/*/migration.sql (in order) to a Turso database.
//
// `prisma migrate deploy` can't be pointed at a remote libSQL/Turso URL — its
// schema engine speaks the SQLite file format directly, not libSQL's network
// protocol. This script is the deploy-to-Turso equivalent: it runs the exact
// same generated migration files, tracking what's applied in a small table
// so re-runs are safe.
//
// Usage:
//   TURSO_DATABASE_URL=libsql://... TURSO_AUTH_TOKEN=... npm run db:migrate:turso

import "dotenv/config";
import { createClient } from "@libsql/client";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.error("TURSO_DATABASE_URL is not set — nothing to do.");
  process.exit(1);
}

const migrationsDir = join(import.meta.dirname, "..", "prisma", "migrations");

function splitStatements(sql) {
  return sql
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean)
    .filter((statement) => {
      // Drop pragma-only statements — client.migrate() below already wraps
      // the whole batch with foreign_keys off/on, so Prisma's own
      // "PRAGMA foreign_keys=..." lines (used for SQLite's table-redefine
      // dance) would just be redundant here.
      const meaningful = statement
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("--"))
        .join(" ");
      return meaningful.length > 0 && !/^PRAGMA/i.test(meaningful);
    });
}

async function main() {
  const client = createClient({ url, authToken });

  await client.execute(`
    CREATE TABLE IF NOT EXISTS _turso_migrations (
      name TEXT NOT NULL PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const folders = readdirSync(migrationsDir)
    .filter((name) => statSync(join(migrationsDir, name)).isDirectory())
    .sort();

  for (const folder of folders) {
    const { rows } = await client.execute({
      sql: "SELECT 1 FROM _turso_migrations WHERE name = ?",
      args: [folder],
    });

    if (rows.length > 0) {
      console.log(`skip (already applied): ${folder}`);
      continue;
    }

    const sqlPath = join(migrationsDir, folder, "migration.sql");
    const statements = splitStatements(readFileSync(sqlPath, "utf8"));

    console.log(`applying: ${folder} (${statements.length} statement(s))`);
    await client.migrate(statements);
    await client.execute({
      sql: "INSERT INTO _turso_migrations (name) VALUES (?)",
      args: [folder],
    });
  }

  console.log("done.");
  client.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
