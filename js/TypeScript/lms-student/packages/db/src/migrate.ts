import type { DbClient } from './client';
import { readMigrationSql, isSqliteMode } from './client';
import { sql } from 'drizzle-orm';

export async function applyMigrations(db: DbClient): Promise<void> {
  const ddl = readMigrationSql();
  if (isSqliteMode()) {
    // better-sqlite3 executes multi-statement SQL only via the raw driver.
    const session = (db as unknown as { $client: { exec(s: string): void } })
      .$client;
    session.exec(ddl);
    return;
  }
  const statements = ddl
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
  for (const statement of statements) {
    await db.execute(sql.raw(statement));
  }
}
