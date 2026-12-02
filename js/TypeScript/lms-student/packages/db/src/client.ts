import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import Database from 'better-sqlite3';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { drizzle as drizzleSqlite } from 'drizzle-orm/better-sqlite3';
import * as schemaPg from './schema.pg';
import * as schemaSqlite from './schema.sqlite';

const here = path.dirname(fileURLToPath(import.meta.url));

export type DbSchema = typeof schemaPg;
export type DbClient = NodePgDatabase<DbSchema>;

export function isSqliteMode(): boolean {
  return process.env.DB_MODE === 'sqlite';
}

// Canonical table objects for queries. In sqlite mode the sqlite tables are
// structurally identical (same table/column names), so they are exposed under
// the pg-typed surface.
export const tables: DbSchema = (isSqliteMode()
  ? (schemaSqlite as unknown as DbSchema)
  : schemaPg) as DbSchema;

export interface CreatedDb {
  db: DbClient;
  close: () => Promise<void>;
}

export function defaultSqlitePath(): string {
  return (
    process.env.SQLITE_PATH ??
    path.resolve(here, '../../../.data/lms.sqlite')
  );
}

export function createDb(): CreatedDb {
  if (isSqliteMode()) {
    const file = defaultSqlitePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const sqlite = new Database(file);
    sqlite.pragma('journal_mode = WAL');
    const db = drizzleSqlite(sqlite, {
      schema: schemaSqlite,
    }) as unknown as DbClient;
    return {
      db,
      close: async () => {
        sqlite.close();
      },
    };
  }
  const connectionString =
    process.env.DATABASE_URL ?? 'postgres://lms:lms@localhost:5442/lms';
  const pool = new pg.Pool({ connectionString });
  const db = drizzlePg(pool, { schema: schemaPg });
  return {
    db,
    close: async () => {
      await pool.end();
    },
  };
}

export function readMigrationSql(): string {
  const dir = isSqliteMode()
    ? path.join(here, 'migrations-sqlite')
    : path.join(here, 'migrations-pg');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  return files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
}
