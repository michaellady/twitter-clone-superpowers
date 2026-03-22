/**
 * Prisma 7 driver adapter for postgres.js (postgres npm package).
 *
 * Prisma 7's client engine requires a driver adapter — it no longer reads
 * DATABASE_URL directly.  This adapter wraps a postgres.js Sql instance and
 * implements the SqlDriverAdapterFactory / SqlDriverAdapter interfaces so that
 * PrismaClient can be constructed with `adapter: createPostgresAdapter(sql)`.
 */

import type { Sql } from "postgres";

// ---------------------------------------------------------------------------
// Prisma column‑type enum values (copied from @prisma/client/runtime/client.d.ts)
// ---------------------------------------------------------------------------
const ColumnType = {
  Int32: 0,
  Int64: 1,
  Float: 2,
  Double: 3,
  Numeric: 4,
  Boolean: 5,
  Character: 6,
  Text: 7,
  Date: 8,
  Time: 9,
  DateTime: 10,
  Json: 11,
  Enum: 12,
  Bytes: 13,
  Set: 14,
  Uuid: 15,
  UnknownNumber: 128,
} as const;

/** Map PostgreSQL OID → Prisma ColumnType. */
const OID_TO_COLUMN_TYPE: Record<number, number> = {
  16: ColumnType.Boolean,    // bool
  17: ColumnType.Bytes,      // bytea
  20: ColumnType.Int64,      // int8 / bigint
  21: ColumnType.Int32,      // int2
  23: ColumnType.Int32,      // int4
  25: ColumnType.Text,       // text
  114: ColumnType.Json,      // json
  700: ColumnType.Float,     // float4
  701: ColumnType.Double,    // float8
  1043: ColumnType.Text,     // varchar
  1082: ColumnType.Date,     // date
  1083: ColumnType.Time,     // time
  1114: ColumnType.DateTime, // timestamp
  1184: ColumnType.DateTime, // timestamptz
  1700: ColumnType.Numeric,  // numeric / decimal
  2950: ColumnType.Uuid,     // uuid
  3802: ColumnType.Json,     // jsonb
};

function oidToColumnType(oid: number): number {
  return OID_TO_COLUMN_TYPE[oid] ?? ColumnType.Text;
}

// ---------------------------------------------------------------------------
// Types (minimal subset of the Prisma adapter interface)
// ---------------------------------------------------------------------------
interface SqlQuery {
  sql: string;
  args: unknown[];
  argTypes: unknown[];
}

interface SqlResultSet {
  columnTypes: number[];
  columnNames: string[];
  rows: unknown[][];
}

interface ConnectionInfo {
  schemaName?: string;
  maxBindValues?: number;
  supportsRelationJoins: boolean;
}

interface AdapterInfo {
  readonly provider: string;
  readonly adapterName: string;
}

interface SqlQueryable extends AdapterInfo {
  queryRaw(params: SqlQuery): Promise<SqlResultSet>;
  executeRaw(params: SqlQuery): Promise<number>;
}

interface TransactionOptions {
  usePhantomQuery: boolean;
}

interface Transaction extends SqlQueryable {
  readonly options: TransactionOptions;
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

interface SqlDriverAdapter extends SqlQueryable {
  executeScript(script: string): Promise<void>;
  startTransaction(isolationLevel?: string): Promise<Transaction>;
  getConnectionInfo?(): ConnectionInfo;
  dispose(): Promise<void>;
}

interface SqlDriverAdapterFactory extends AdapterInfo {
  connect(): Promise<SqlDriverAdapter>;
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

class PostgresQueryable implements SqlQueryable {
  // Prisma normalises "postgresql" to "postgres" when checking adapter compatibility
  readonly provider = "postgres";
  readonly adapterName = "postgres.js";

  constructor(
    protected sql: ReturnType<Sql>
  ) {}

  async queryRaw(params: SqlQuery): Promise<SqlResultSet> {
    const result = await (this.sql as unknown as { unsafe: (sql: string, params: unknown[], opts: unknown) => Promise<{ columns: Array<{ name: string; type: number }> } & unknown[]> })
      .unsafe(params.sql, params.args as unknown[], { prepare: false });

    const columns: Array<{ name: string; type: number }> =
      (result as unknown as { columns?: Array<{ name: string; type: number }> }).columns ?? [];

    const columnNames = columns.map((c) => c.name);
    const columnTypes = columns.map((c) => oidToColumnType(c.type));

    const rows = (result as unknown[]).map((row) =>
      columnNames.map((name) => (row as Record<string, unknown>)[name] ?? null)
    );

    return { columnNames, columnTypes, rows };
  }

  async executeRaw(params: SqlQuery): Promise<number> {
    const result = await (this.sql as unknown as { unsafe: (sql: string, params: unknown[], opts: unknown) => Promise<{ count?: number }> })
      .unsafe(params.sql, params.args as unknown[], { prepare: false });

    return (result as unknown as { count?: number }).count ?? 0;
  }
}

class PostgresTransaction extends PostgresQueryable implements Transaction {
  readonly options: TransactionOptions = { usePhantomQuery: false };

  constructor(
    sql: ReturnType<Sql>,
    private commitFn: () => Promise<void>,
    private rollbackFn: () => Promise<void>
  ) {
    super(sql);
  }

  async commit(): Promise<void> {
    await this.commitFn();
  }

  async rollback(): Promise<void> {
    await this.rollbackFn();
  }
}

class PostgresAdapter extends PostgresQueryable implements SqlDriverAdapter {
  constructor(private sqlInstance: ReturnType<Sql>) {
    super(sqlInstance);
  }

  async executeScript(script: string): Promise<void> {
    await (this.sqlInstance as unknown as { unsafe: (sql: string) => Promise<unknown> }).unsafe(script);
  }

  async startTransaction(_isolationLevel?: string): Promise<Transaction> {
    return new Promise<Transaction>((resolve, reject) => {
      let resolveTx: (v: unknown) => void;
      let rejectTx: (e: unknown) => void;

      const txPromise = new Promise<void>((res, rej) => {
        resolveTx = res as (v: unknown) => void;
        rejectTx = rej;
      });

      let txSql: ReturnType<Sql> | null = null;
      let txReady: (tx: ReturnType<Sql>) => void;
      const txReadyPromise = new Promise<ReturnType<Sql>>((r) => (txReady = r));

      (this.sqlInstance as unknown as { begin: (fn: (tx: unknown) => Promise<unknown>) => Promise<unknown> })
        .begin(async (tx: unknown) => {
          txSql = tx as ReturnType<Sql>;
          txReady(txSql);
          await txPromise;
        })
        .catch((e: unknown) => {
          if (txSql) rejectTx(e);
          else reject(e);
        });

      txReadyPromise.then((tx) => {
        const transaction = new PostgresTransaction(
          tx,
          async () => { resolveTx(undefined); },
          async () => { rejectTx(new Error("Transaction rolled back")); }
        );
        resolve(transaction);
      });
    });
  }

  getConnectionInfo(): ConnectionInfo {
    return { supportsRelationJoins: true };
  }

  async dispose(): Promise<void> {
    await (this.sqlInstance as unknown as { end: () => Promise<void> }).end();
  }
}

class PostgresAdapterFactory implements SqlDriverAdapterFactory {
  readonly provider = "postgres";
  readonly adapterName = "postgres.js";

  constructor(private sqlFn: () => ReturnType<Sql>) {}

  async connect(): Promise<SqlDriverAdapter> {
    const sql = this.sqlFn();
    return new PostgresAdapter(sql);
  }
}

/**
 * Create a Prisma driver adapter factory from a postgres.js connection URL.
 *
 * Usage in db.ts:
 *   import { createPostgresAdapterFactory } from "@/lib/postgres-adapter";
 *   const adapter = createPostgresAdapterFactory(process.env.DATABASE_URL!);
 *   export const db = new PrismaClient({ adapter });
 */
export function createPostgresAdapterFactory(
  url: string
): SqlDriverAdapterFactory {
  // Strip Prisma-specific query params (e.g. ?schema=public) that postgres.js
  // does not understand and will reject as unrecognized configuration parameters.
  const urlObj = new URL(url);
  urlObj.searchParams.delete("schema");
  const cleanUrl = urlObj.toString();

  // Lazily create the sql connection inside connect() so that the factory
  // can be created at module-load time without immediately opening a connection.
  const postgres = require("postgres") as Sql;
  return new PostgresAdapterFactory(() =>
    (postgres as unknown as (url: string, opts: unknown) => ReturnType<Sql>)(cleanUrl, {
      max: 10,
      idle_timeout: 30,
      connect_timeout: 10,
    })
  );
}
