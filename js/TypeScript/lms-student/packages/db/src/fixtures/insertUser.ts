import type { DbClient } from '../client';
import { tables } from '../client';
import { makeId } from './ids';

type User = typeof tables.users.$inferInsert;

export async function insertUser(
  db: DbClient,
  overrides: Partial<User> = {},
): Promise<User> {
  const id = overrides.id ?? makeId('user');
  const row: User = {
    id,
    email: `${id}@example.com`,
    passwordHash: 'x',
    role: 'student',
    ...overrides,
  };
  await db.insert(tables.users).values(row);
  return row;
}
