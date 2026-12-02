import type { DbClient } from '../client';
import { tables } from '../client';
import { makeId } from './ids';
import { insertUser } from './insertUser';
import { insertCourse } from './insertCourse';

type Enrollment = typeof tables.enrollments.$inferInsert;

export async function insertEnrollment(
  db: DbClient,
  overrides: Partial<Enrollment> = {},
): Promise<Enrollment> {
  let userId = overrides.userId;
  if (!userId) {
    const user = await insertUser(db);
    userId = user.id!;
  }
  let courseId = overrides.courseId;
  if (!courseId) {
    const course = await insertCourse(db);
    courseId = course.id!;
  }
  const row: Enrollment = {
    id: makeId('enrollment'),
    cohortId: null,
    groupOrderId: null,
    purchasedAt: new Date(),
    status: 'active',
    ...overrides,
    userId,
    courseId,
  };
  await db.insert(tables.enrollments).values(row);
  return row;
}
