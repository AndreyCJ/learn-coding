import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import Database from 'better-sqlite3';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { drizzle as drizzleSqlite } from 'drizzle-orm/better-sqlite3';
import * as schemaPg from './schema.pg';
import * as schemaSqlite from './schema.sqlite';
import type { DbClient } from './client';
import { isSqliteMode } from './client';
import { applyMigrations } from './migrate';
import { seedDemoData } from './seedData';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../..');
const stateFile = path.join(repoRoot, '.data', 'test-db.json');

interface TestDbState {
  mode: 'pg' | 'sqlite';
  url?: string;
  file?: string;
}

/**
 * Vitest globalSetup: one fresh database for the whole test run.
 * Postgres via testcontainers by default; a throwaway sqlite file when
 * DB_MODE=sqlite. Applies migrations and seeds the canonical demo data.
 */
export async function setupGlobalTestDb(): Promise<() => Promise<void>> {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });

  if (isSqliteMode()) {
    const file = path.join(repoRoot, '.data', `test-${process.pid}.sqlite`);
    if (fs.existsSync(file)) fs.rmSync(file);
    const sqlite = new Database(file);
    const db = drizzleSqlite(sqlite, {
      schema: schemaSqlite,
    }) as unknown as DbClient;
    await applyMigrations(db);
    await seedDemoData(db);
    sqlite.close();
    const state: TestDbState = { mode: 'sqlite', file };
    fs.writeFileSync(stateFile, JSON.stringify(state));
    return async () => {
      if (fs.existsSync(file)) fs.rmSync(file);
    };
  }

  const { PostgreSqlContainer } = await import('@testcontainers/postgresql');
  const container = await new PostgreSqlContainer('postgres:16-alpine').start();
  const url = container.getConnectionUri();
  const pool = new pg.Pool({ connectionString: url });
  const db = drizzlePg(pool, { schema: schemaPg });
  await applyMigrations(db);
  await seedDemoData(db);
  await pool.end();
  const state: TestDbState = { mode: 'pg', url };
  fs.writeFileSync(stateFile, JSON.stringify(state));
  return async () => {
    await container.stop();
  };
}

export interface TestDbConnection {
  db: DbClient;
  begin: () => Promise<void>;
  rollback: () => Promise<void>;
  close: () => Promise<void>;
}

/**
 * Per-test-file connection to the database created by setupGlobalTestDb.
 * Isolation contract: begin() before each test, rollback() after each test.
 */
export async function connectTestDb(): Promise<TestDbConnection> {
  const state: TestDbState = JSON.parse(fs.readFileSync(stateFile, 'utf8'));

  if (state.mode === 'sqlite') {
    const sqlite = new Database(state.file!);
    const db = drizzleSqlite(sqlite, {
      schema: schemaSqlite,
    }) as unknown as DbClient;
    return {
      db,
      begin: async () => {
        sqlite.exec('BEGIN');
      },
      rollback: async () => {
        sqlite.exec('ROLLBACK');
      },
      close: async () => {
        sqlite.close();
      },
    };
  }

  const client = new pg.Client({ connectionString: state.url });
  await client.connect();
  const db = drizzlePg(client, { schema: schemaPg });
  return {
    db,
    begin: async () => {
      await client.query('BEGIN');
    },
    rollback: async () => {
      await client.query('ROLLBACK');
    },
    close: async () => {
      await client.end();
    },
  };
}
