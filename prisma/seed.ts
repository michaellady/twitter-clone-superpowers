import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import postgres from "postgres";

// Replicate the adapter setup from src/lib/db.ts for the seed script
// (Prisma 7 requires a driver adapter; it no longer reads DATABASE_URL directly)
const ColumnType = {
  Int32: 0, Int64: 1, Float: 2, Double: 3, Numeric: 4, Boolean: 5,
  Character: 6, Text: 7, Date: 8, Time: 9, DateTime: 10, Json: 11,
  Enum: 12, Bytes: 13, Set: 14, Uuid: 15, UnknownNumber: 128,
} as const;

const OID_TO_COLUMN_TYPE: Record<number, number> = {
  16: ColumnType.Boolean, 17: ColumnType.Bytes, 20: ColumnType.Int64,
  21: ColumnType.Int32, 23: ColumnType.Int32, 25: ColumnType.Text,
  114: ColumnType.Json, 700: ColumnType.Float, 701: ColumnType.Double,
  1043: ColumnType.Text, 1082: ColumnType.Date, 1083: ColumnType.Time,
  1114: ColumnType.DateTime, 1184: ColumnType.DateTime, 1700: ColumnType.Numeric,
  2950: ColumnType.Uuid, 3802: ColumnType.Json,
};

function oidToColumnType(oid: number): number {
  return OID_TO_COLUMN_TYPE[oid] ?? ColumnType.Text;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySql = any;

class PostgresQueryable {
  readonly provider = "postgres";
  readonly adapterName = "postgres.js";
  constructor(protected sql: AnySql) {}

  async queryRaw(params: { sql: string; args: unknown[] }) {
    const result = await this.sql.unsafe(params.sql, params.args, { prepare: false });
    const columns: Array<{ name: string; type: number }> = result.columns ?? [];
    const columnNames = columns.map((c) => c.name);
    const columnTypes = columns.map((c) => oidToColumnType(c.type));
    const rows = (result as unknown[]).map((row) =>
      columnNames.map((name) => (row as Record<string, unknown>)[name] ?? null)
    );
    return { columnNames, columnTypes, rows };
  }

  async executeRaw(params: { sql: string; args: unknown[] }) {
    const result = await this.sql.unsafe(params.sql, params.args, { prepare: false });
    return (result as { count?: number }).count ?? 0;
  }
}

class PostgresTransaction extends PostgresQueryable {
  readonly options = { usePhantomQuery: false };
  constructor(sql: AnySql, private commitFn: () => Promise<void>, private rollbackFn: () => Promise<void>) {
    super(sql);
  }
  async commit() { await this.commitFn(); }
  async rollback() { await this.rollbackFn(); }
}

class PostgresAdapter extends PostgresQueryable {
  constructor(private sqlInstance: AnySql) { super(sqlInstance); }

  async executeScript(script: string) { await this.sqlInstance.unsafe(script); }

  async startTransaction(): Promise<PostgresTransaction> {
    return new Promise<PostgresTransaction>((resolve, reject) => {
      let resolveTx: (v: unknown) => void;
      let rejectTx: (e: unknown) => void;
      const txPromise = new Promise<void>((res, rej) => { resolveTx = res as (v: unknown) => void; rejectTx = rej; });
      let txSql: AnySql | null = null;
      let txReady: (tx: AnySql) => void;
      const txReadyPromise = new Promise<AnySql>((r) => (txReady = r));
      this.sqlInstance.begin(async (tx: AnySql) => {
        txSql = tx;
        txReady(txSql);
        await txPromise;
      }).catch((e: unknown) => {
        if (txSql) rejectTx(e); else reject(e);
      });
      txReadyPromise.then((tx) => {
        resolve(new PostgresTransaction(tx, async () => { resolveTx(undefined); }, async () => { rejectTx(new Error("Transaction rolled back")); }));
      });
    });
  }

  getConnectionInfo() { return { supportsRelationJoins: true }; }
  async dispose() { await this.sqlInstance.end(); }
}

class PostgresAdapterFactory {
  readonly provider = "postgres";
  readonly adapterName = "postgres.js";
  constructor(private sqlFn: () => AnySql) {}
  async connect() { return new PostgresAdapter(this.sqlFn()); }
}

function createAdapter(url: string) {
  return new PostgresAdapterFactory(() =>
    postgres(url, { max: 10, idle_timeout: 30, connect_timeout: 10 })
  );
}

async function main() {
  const rawUrl = process.env.DATABASE_URL ?? "postgresql://postgres@localhost:5432/chirp";
  // Strip Prisma-specific query params (e.g. ?schema=public) that postgres.js doesn't understand
  const urlObj = new URL(rawUrl);
  urlObj.searchParams.delete("schema");
  const url = urlObj.toString();
  const adapter = createAdapter(url);
  const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

  // Clean existing data
  await db.like.deleteMany();
  await db.follow.deleteMany();
  await db.post.deleteMany();
  await db.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  // Create users
  const alice = await db.user.create({
    data: {
      email: "alice@example.com",
      username: "alice",
      displayName: "Alice Chen",
      bio: "Full-stack developer. Building things with Next.js and Prisma. Coffee enthusiast.",
      passwordHash,
    },
  });

  const bob = await db.user.create({
    data: {
      email: "bob@example.com",
      username: "bob",
      displayName: "Bob Rivera",
      bio: "Open source contributor. Rust and TypeScript. Dog person.",
      passwordHash,
    },
  });

  const carol = await db.user.create({
    data: {
      email: "carol@example.com",
      username: "carol",
      displayName: "Carol Park",
      bio: "Product designer turned developer. Making the web more beautiful.",
      passwordHash,
    },
  });

  const dave = await db.user.create({
    data: {
      email: "dave@example.com",
      username: "dave",
      displayName: "Dave Kim",
      bio: "DevOps engineer. Automating everything. Currently obsessed with Kubernetes.",
      passwordHash,
    },
  });

  const eve = await db.user.create({
    data: {
      email: "eve@example.com",
      username: "eve",
      displayName: "Eve Johnson",
      bio: "Security researcher by day, indie hacker by night.",
      passwordHash,
    },
  });

  // Follow relationships
  await db.follow.createMany({
    data: [
      { followerId: alice.id, followingId: bob.id },
      { followerId: alice.id, followingId: carol.id },
      { followerId: alice.id, followingId: eve.id },
      { followerId: bob.id, followingId: alice.id },
      { followerId: bob.id, followingId: carol.id },
      { followerId: carol.id, followingId: alice.id },
      { followerId: carol.id, followingId: dave.id },
      { followerId: dave.id, followingId: alice.id },
      { followerId: dave.id, followingId: bob.id },
      { followerId: eve.id, followingId: alice.id },
      { followerId: eve.id, followingId: carol.id },
    ],
  });

  // Posts
  const post1 = await db.post.create({
    data: {
      content: "Just discovered that Next.js Server Components can fetch data directly in the component. No useEffect, no loading states to manage. The future is wild. 🤯",
      authorId: alice.id,
    },
  });

  const post2 = await db.post.create({
    data: {
      content: "Hot take: the best code is the code you delete. Just removed 400 lines and the app is faster and easier to understand.",
      authorId: bob.id,
    },
  });

  const post3 = await db.post.create({
    data: {
      content: "Pair programming with AI is like having a colleague who never gets tired, never judges your questions, and always remembers the docs. 10/10 would recommend.",
      authorId: carol.id,
    },
  });

  const post4 = await db.post.create({
    data: {
      content: "PSA: If your CI pipeline takes more than 10 minutes, it's too slow. We got ours down to 3 minutes by parallelizing tests and caching dependencies.",
      authorId: dave.id,
    },
  });

  const post5 = await db.post.create({
    data: {
      content: "Found a fun XSS vulnerability in a popular npm package today. Responsibly disclosed, patch incoming. Always sanitize your inputs, folks! 🔒",
      authorId: eve.id,
    },
  });

  await db.post.create({
    data: {
      content: "TypeScript tip: use `satisfies` instead of type annotations when you want type checking without widening. Game changer for config objects.",
      authorId: alice.id,
    },
  });

  await db.post.create({
    data: {
      content: "Just hit 1000 GitHub stars on my side project. Started it as a weekend hack 6 months ago. Consistency > inspiration.",
      authorId: bob.id,
    },
  });

  await db.post.create({
    data: {
      content: "Design systems aren't about making everything look the same. They're about making the right things consistent so you can be creative where it matters.",
      authorId: carol.id,
    },
  });

  await db.post.create({
    data: {
      content: "Kubernetes is just someone else's computer managing your containers that run on someone else's computers. We've come full circle. 😄",
      authorId: dave.id,
    },
  });

  await db.post.create({
    data: {
      content: "The best security feature is the one developers actually use. If your auth flow is annoying, people will find workarounds.",
      authorId: eve.id,
    },
  });

  // Replies
  await db.post.create({
    data: {
      content: "Completely agree! Server Components changed how I think about data fetching. No more waterfall requests.",
      authorId: bob.id,
      parentId: post1.id,
    },
  });

  await db.post.create({
    data: {
      content: "This is so true. I spent a week adding features nobody asked for, then spent a day removing them. The app was better after the removal.",
      authorId: alice.id,
      parentId: post2.id,
    },
  });

  await db.post.create({
    data: {
      content: "What tools do you use? I've been trying GitHub Copilot but curious about other options.",
      authorId: dave.id,
      parentId: post3.id,
    },
  });

  // Likes
  await db.like.createMany({
    data: [
      { userId: bob.id, postId: post1.id },
      { userId: carol.id, postId: post1.id },
      { userId: dave.id, postId: post1.id },
      { userId: eve.id, postId: post1.id },
      { userId: alice.id, postId: post2.id },
      { userId: carol.id, postId: post2.id },
      { userId: eve.id, postId: post2.id },
      { userId: alice.id, postId: post3.id },
      { userId: bob.id, postId: post3.id },
      { userId: dave.id, postId: post3.id },
      { userId: eve.id, postId: post3.id },
      { userId: alice.id, postId: post4.id },
      { userId: bob.id, postId: post4.id },
      { userId: alice.id, postId: post5.id },
      { userId: carol.id, postId: post5.id },
    ],
  });

  // Reposts
  await db.post.create({
    data: { content: null, authorId: carol.id, repostOf: post1.id },
  });

  await db.post.create({
    data: { content: null, authorId: alice.id, repostOf: post5.id },
  });

  console.log("Seed data created successfully!");
  console.log("Login credentials for all users: password123");
  console.log("Users: alice, bob, carol, dave, eve");

  await db.$disconnect();
}

main()
  .catch(async (e) => {
    console.error(e);
    process.exit(1);
  });
