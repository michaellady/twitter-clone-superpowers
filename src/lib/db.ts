import { PrismaClient } from "@prisma/client";
import { createPostgresAdapterFactory } from "./postgres-adapter";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient() {
  // Read DATABASE_URL at creation time (deferred from module load via getter below)
  const url =
    process.env.DATABASE_URL ??
    "postgresql://postgres@localhost:5432/chirp";

  const adapter = createPostgresAdapterFactory(url);
  return new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);
}

// Use a lazy getter so that DATABASE_URL is read when db is first accessed
// rather than when this module is first imported.  This allows vitest's
// globalSetup to set DATABASE_URL before any test code runs.
let _db: PrismaClient | undefined;

Object.defineProperty(globalForPrisma, "__dbGetter", {
  configurable: true,
  enumerable: false,
  get: () => _db,
});

export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (!_db) {
      _db = globalForPrisma.prisma ?? createPrismaClient();
      if (process.env.NODE_ENV !== "production") {
        globalForPrisma.prisma = _db;
      }
    }
    return (_db as unknown as Record<string | symbol, unknown>)[prop];
  },
});
