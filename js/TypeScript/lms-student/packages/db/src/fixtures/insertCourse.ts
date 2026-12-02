import type { DbClient } from '../client';
import { tables } from '../client';
import { makeId } from './ids';
import { insertUser } from './insertUser';

type Course = typeof tables.courses.$inferInsert;

export async function insertCourse(
  db: DbClient,
  overrides: Partial<Course> = {},
): Promise<Course> {
  let authorId = overrides.authorId;
  if (!authorId) {
    const author = await insertUser(db, { role: 'author' });
    authorId = author.id!;
  }
  const row: Course = {
    id: makeId('course'),
    title: 'Untitled course',
    tier: 'basic',
    priceCents: 490000,
    isCohortBased: false,
    status: 'published',
    ...overrides,
    authorId,
  };
  await db.insert(tables.courses).values(row);
  return row;
}
