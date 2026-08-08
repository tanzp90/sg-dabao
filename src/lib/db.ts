import "dotenv/config";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaLibSql } from "@prisma/adapter-libsql";

// Reuse a single PrismaClient across hot reloads in dev so we don't
// exhaust SQLite connections / file handles.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  // On Vercel (and other serverless hosts) there's no writable local disk to
  // keep a SQLite file on, so production points at a Turso (libSQL) database
  // instead — same SQL, hosted, free-tier friendly. Plain local dev keeps
  // using a SQLite file on disk with no extra setup required.
  if (process.env.TURSO_DATABASE_URL) {
    const adapter = new PrismaLibSql({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
    return new PrismaClient({ adapter });
  }

  const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
