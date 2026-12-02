import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { tables, type DbClient } from '@lms/db';
import { calculateProgress } from './calculateProgress';
import type { CertMintClient } from './certMintClient';

const TEMPLATE_BY_TIER = {
  basic: 'v1',
  pro: 'v2',
  team: 'v3',
} as const;

export async function issueCertificateIfEligible(
  db: DbClient,
  certMintClient: CertMintClient,
  enrollmentId: string,
): Promise<{ issued: boolean; certificateUrl?: string }> {
  const enrollmentRows = await db
    .select()
    .from(tables.enrollments)
    .where(eq(tables.enrollments.id, enrollmentId));
  const enrollment = enrollmentRows[0];
  if (!enrollment) {
    return { issued: false };
  }
  if (enrollment.status === 'refunded') {
    return { issued: false };
  }

  const existing = await db
    .select()
    .from(tables.certificates)
    .where(eq(tables.certificates.enrollmentId, enrollmentId));
  if (existing.length > 0) {
    return { issued: false };
  }

  const paymentRows = await db
    .select()
    .from(tables.payments)
    .where(eq(tables.payments.enrollmentId, enrollmentId));
  if (paymentRows.length === 0) {
    return { issued: false };
  }

  const progress = await calculateProgress(db, enrollmentId);
  if (progress.percent !== 100) {
    return { issued: false };
  }

  const courseRows = await db
    .select()
    .from(tables.courses)
    .where(eq(tables.courses.id, enrollment.courseId));
  const course = courseRows[0];
  if (!course) {
    return { issued: false };
  }

  const userRows = await db
    .select()
    .from(tables.users)
    .where(eq(tables.users.id, enrollment.userId));
  const user = userRows[0];

  const templateId = TEMPLATE_BY_TIER[course.tier];
  const minted = await certMintClient.issue({
    enrollmentId,
    studentName: user?.email ?? enrollment.userId,
    courseTitle: course.title,
    templateId,
  });

  await db.insert(tables.certificates).values({
    id: `certificate-${randomUUID()}`,
    enrollmentId,
    issuedAt: new Date(minted.issuedAt),
    templateId,
  });

  if (templateId === 'v1' && enrollment.groupOrderId) {
    await db
      .update(tables.groupOrders)
      .set({ hasCertifiedSeat: true })
      .where(eq(tables.groupOrders.id, enrollment.groupOrderId));
  }

  return { issued: true, certificateUrl: minted.certificateUrl };
}
