/**
 * Vitest global setup: start an in-process PGlite database exposed on a TCP
 * socket so that the postgres.js driver adapter (and therefore PrismaClient)
 * can connect to it during tests.
 *
 * The URL is written to process.env.DATABASE_URL so that db.ts picks it up.
 * Because globalSetup runs in a separate worker, we use the `provide()` helper
 * to pass the URL to test workers via `inject()`.
 */

import type { GlobalSetupContext } from "vitest/node";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { readFileSync, readdirSync, existsSync } from "fs";
import { resolve } from "path";

const TEST_DB_PORT = 15499;

let pglite: PGlite;
let server: PGLiteSocketServer;

export async function setup({ provide }: GlobalSetupContext) {
  pglite = new PGlite({ debug: 0 });
  await pglite.waitReady;

  server = new PGLiteSocketServer({
    db: pglite,
    port: TEST_DB_PORT,
    host: "127.0.0.1",
  });
  await server.start();

  const dbUrl = `postgresql://postgres@127.0.0.1:${TEST_DB_PORT}/postgres`;

  // Apply migration SQL directly against PGlite
  const migrationDir = resolve(process.cwd(), "prisma/migrations");

  if (existsSync(migrationDir)) {
    const migrations = readdirSync(migrationDir)
      .filter((d) => existsSync(resolve(migrationDir, d, "migration.sql")))
      .sort();

    for (const migration of migrations) {
      const sqlPath = resolve(migrationDir, migration, "migration.sql");
      const sql = readFileSync(sqlPath, "utf-8");

      // Strip single-line comments, then split on semicolons followed by newline
      // (Prisma migration SQL uses "; \n" as separator)
      const stripped = sql
        .split("\n")
        .map((line) => (line.trimStart().startsWith("--") ? "" : line))
        .join("\n");

      // Split on semicolons at end of statement (semicolon + optional whitespace + newline, or end of string)
      const statements = stripped
        .split(/;\s*(?:\n|$)/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);

      for (const stmt of statements) {
        try {
          await pglite.exec(stmt + ";");
        } catch (e) {
          const msg = (e as Error).message ?? "";
          // Ignore "already exists" errors for idempotent re-runs
          if (!msg.includes("already exists")) {
            console.error(`Migration error on: ${stmt.substring(0, 80)}...`);
            throw e;
          }
        }
      }
    }
  }

  provide("DATABASE_URL", dbUrl);
  // Set in main process env as well (belt-and-suspenders for workers that
  // inherit the main process environment before the provide() mechanism runs)
  process.env.DATABASE_URL = dbUrl;
}

export async function teardown() {
  try {
    await server?.stop();
  } catch {
    // ignore
  }
  try {
    await pglite?.close();
  } catch {
    // ignore
  }
}
