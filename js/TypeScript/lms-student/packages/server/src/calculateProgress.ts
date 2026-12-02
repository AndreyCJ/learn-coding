import { eq, asc } from 'drizzle-orm';
import { tables, type DbClient } from '@lms/db';

// Date of the progress schema migration (legacy_progress -> lesson_progress).
export const PROGRESS_MIGRATION_DATE = new Date('2024-06-01T00:00:00Z');

export async function calculateProgress(
  db: DbClient,
  enrollmentId: string,
): Promise<{ completed: number; total: number; percent: number }> {
  const enrollmentRows = await db
    .select()
    .from(tables.enrollments)
    .where(eq(tables.enrollments.id, enrollmentId));
  const enrollment = enrollmentRows[0];
  if (!enrollment) {
    return { completed: 0, total: 0, percent: 0 };
  }

  const courseLessons = await db
    .select()
    .from(tables.lessons)
    .where(eq(tables.lessons.courseId, enrollment.courseId))
    .orderBy(asc(tables.lessons.position));
  const total = courseLessons.length;
  if (total === 0) {
    return { completed: 0, total: 0, percent: 0 };
  }

  let completed: number;
  if (enrollment.purchasedAt < PROGRESS_MIGRATION_DATE) {
    // Enrollments from before the migration keep their rows in the old table,
    // keyed by the lesson position captured at the time.
    const legacyRows = await db
      .select()
      .from(tables.legacyProgress)
      .where(eq(tables.legacyProgress.enrollmentId, enrollmentId));
    completed = legacyRows.length;
  } else {
    const rows = await db
      .select()
      .from(tables.lessonProgress)
      .where(eq(tables.lessonProgress.enrollmentId, enrollmentId));
    completed = rows.length;
  }

  const percent = Math.round((completed / total) * 100);
  return { completed, total, percent };
}
