import type { DbClient } from '../client';
import { tables } from '../client';
import { makeId } from './ids';
import { insertCourse } from './insertCourse';

type Cohort = typeof tables.cohorts.$inferInsert;

export async function insertCohort(
  db: DbClient,
  overrides: Partial<Cohort> = {},
): Promise<Cohort> {
  let courseId = overrides.courseId;
  if (!courseId) {
    const course = await insertCourse(db, { tier: 'pro', isCohortBased: true });
    courseId = course.id!;
  }
  const startsAt = overrides.startsAt ?? new Date();
  const row: Cohort = {
    id: makeId('cohort'),
    startsAt,
    endsAt:
      overrides.endsAt ?? new Date(startsAt.getTime() + 60 * 24 * 3600 * 1000),
    status: 'active',
    ...overrides,
    courseId,
  };
  await db.insert(tables.cohorts).values(row);
  return row;
}
