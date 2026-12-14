import { SCHEMA_SQL } from "./schema-sql";

/**
 * Tiny database abstraction.
 *  - DATABASE_URL set  → node-postgres pool (Supabase / any Postgres)
 *  - otherwise         → embedded PGlite (real Postgres in WASM) stored in ./.data — dev & tests only
 */
export interface Queryable {
  query<T = any>(sql: string, params?: any[]): Promise<T[]>;
}
export interface Db extends Queryable {
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
}

type G = typeof globalThis & { __cgDb?: Promise<Db>; __cgReady?: Promise<void> };
const g = globalThis as G;

async function makePg(url: string): Promise<Db> {
  const { Pool, types } = await import("pg");
  // Return timestamptz as Date (default) and int8/numeric as numbers.
  types.setTypeParser(20, (v: string) => parseInt(v, 10));
  types.setTypeParser(1700, (v: string) => parseFloat(v));
  const local = /localhost|127\.0\.0\.1/.test(url);
  const pool = new Pool({
    connectionString: url,
    max: Number(process.env.PG_POOL_MAX || 3),
    ssl: local ? undefined : { rejectUnauthorized: false },
    idleTimeoutMillis: 20_000,
  });
  return {
    async query(sql, params) {
      const r = await pool.query(sql, params);
      return r.rows;
    },
    async tx(fn) {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        const out = await fn({ query: async (s, p) => (await c.query(s, p)).rows });
        await c.query("COMMIT");
        return out;
      } catch (e) {
        await c.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        c.release();
      }
    },
  };
}

async function makeLite(): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = process.env.PGLITE_DIR ?? "./.data/pglite";
  if (dir !== "memory") (await import("node:fs")).mkdirSync(dir, { recursive: true });
  const lite = dir === "memory" ? new PGlite() : new PGlite(dir);
  await lite.waitReady;
  return {
    async query(sql, params) {
      const r = await lite.query(sql, params);
      return r.rows as any[];
    },
    async tx(fn) {
      return lite.transaction(async (t) => fn({ query: async (s, p) => (await t.query(s, p)).rows as any[] }));
    },
  };
}

export function getDb(): Promise<Db> {
  if (!g.__cgDb) {
    if (!process.env.DATABASE_URL && (process.env.VERCEL || process.env.NODE_ENV === "production" && !process.env.ALLOW_LOCAL_DB))
      throw new Error("DATABASE_URL is not set. Add your Supabase/Postgres connection string in the Vercel project’s Environment Variables.");
    g.__cgDb = (process.env.DATABASE_URL ? makePg(process.env.DATABASE_URL) : makeLite()).then(async (db) => {
      // Apply schema (idempotent). Statements are run one by one for driver compatibility.
      for (const stmt of splitSql(SCHEMA_SQL)) await db.query(stmt);
      return db;
    });
  }
  return g.__cgDb;
}

function splitSql(sql: string): string[] {
  return sql
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.replace(/--[^\n]*/g, "").trim())
    .filter(Boolean);
}

/** Convenience helpers */
export async function query<T = any>(sql: string, params?: any[]): Promise<T[]> {
  return (await getDb()).query<T>(sql, params);
}
export async function one<T = any>(sql: string, params?: any[]): Promise<T | null> {
  const r = await query<T>(sql, params);
  return r[0] ?? null;
}
export async function tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T> {
  return (await getDb()).tx(fn);
}

export function isUniqueViolation(e: any): string | null {
  const msg = String(e?.message ?? "");
  if (e?.code === "23505" || /duplicate key value|unique constraint/i.test(msg)) {
    return e?.constraint ?? (msg.match(/"([^"]+)"/)?.[1] ?? "unique");
  }
  return null;
}
