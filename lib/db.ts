import { mkdirSync } from "node:fs";

type Db = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }>;
  exec: (sql: string) => Promise<unknown>;
  close: () => Promise<void>;
};

// Kept on globalThis so hot reloads in development reuse one connection.
const store = globalThis as unknown as { ragDb?: Promise<Db> };

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    const ca = process.env.DATABASE_CA;
    const pool = new Pool({
      connectionString: url,
      max: 5,
      // Give up on a dead connection instead of waiting forever.
      connectionTimeoutMillis: 10_000,
      query_timeout: 10_000,
      keepAlive: true,
      // Without DATABASE_CA the connection is encrypted, but the server's
      // certificate is not verified.
      ssl: local ? undefined : ca ? { ca } : { rejectUnauthorized: false },
    });
    // Without this, a dropped idle connection would crash the server.
    pool.on("error", (error) => console.error("database connection lost", error.message));
    return {
      query: (sql, params) => pool.query(sql, params),
      exec: (sql) => pool.query(sql),
      close: () => pool.end(),
    };
  }

  if (process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is not set");

  const { PGlite } = await import("@electric-sql/pglite");
  const { vector } = await import("@electric-sql/pglite-pgvector");
  const dir = process.env.PGLITE_DIR ?? ".data/pg";
  if (!dir.startsWith("memory://")) mkdirSync(dir, { recursive: true });
  const db = await PGlite.create(dir, { extensions: { vector } });
  return {
    query: (sql, params) => db.query(sql, params),
    exec: (sql) => db.exec(sql),
    close: () => db.close(),
  };
}

function getDb(): Promise<Db> {
  store.ragDb ??= connect().catch((error) => {
    store.ragDb = undefined;
    throw error;
  });
  return store.ragDb;
}

export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  return (await (await getDb()).query(sql, params)).rows as T[];
}

export async function exec(sql: string): Promise<void> {
  await (await getDb()).exec(sql);
}

export async function closeDb(): Promise<void> {
  if (store.ragDb) await (await store.ragDb).close();
  store.ragDb = undefined;
}
