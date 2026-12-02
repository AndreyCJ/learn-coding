import type { DbClient } from '../client';
import { tables } from '../client';
import { makeId } from './ids';
import { insertCourse } from './insertCourse';

type Lesson = typeof tables.lessons.$inferInsert;

export async function insertLesson(
  db: DbClient,
  overrides: Partial<Lesson> = {},
): Promise<Lesson> {
  let courseId = overrides.courseId;
  if (!courseId) {
    const course = await insertCourse(db);
    courseId = course.id!;
  }
  const row: Lesson = {
    id: makeId('lesson'),
    position: 1,
    title: 'Lesson',
    ...overrides,
    courseId,
  };
  await db.insert(tables.lessons).values(row);
  return row;
}
