import { eq, ne, and } from 'drizzle-orm';
import { tables, type DbClient } from '@lms/db';
import {
  computeRefundEligibility,
  type RefundEligibilityInput,
  type RefundEligibilityResult,
} from './computeRefundEligibility';
import { calculateProgress } from './calculateProgress';

/**
 * Impure wrapper: loads the rows `computeRefundEligibility` needs from the DB
 * and delegates the decision to it. Query conditions mirror the original
 * early-return structure so no query runs unless the decision would have
 * needed it (e.g. payment/cohort/certificate are only fetched for an
 * existing, non-group enrollment; refund requests only when a payment exists).
 */
export async function checkRefundEligibility(
  db: DbClient,
  enrollmentId: string,
  now: Date,
): Promise<RefundEligibilityResult> {
  const enrollmentRows = await db
    .select()
    .from(tables.enrollments)
    .where(eq(tables.enrollments.id, enrollmentId));
  const enrollment = enrollmentRows[0] ?? null;

  const input: RefundEligibilityInput = {
    enrollment,
    payment: null,
    cohort: null,
    certificate: null,
    nonDeniedRefundRequests: [],
    courseProgressPercent: 0,
  };

  if (enrollment && !enrollment.groupOrderId) {
    const paymentRows = await db
      .select()
      .from(tables.payments)
      .where(eq(tables.payments.enrollmentId, enrollmentId));
    input.payment = paymentRows[0] ?? null;
  }

  if (enrollment && enrollment.cohortId) {
    const cohortRows = await db
      .select()
      .from(tables.cohorts)
      .where(eq(tables.cohorts.id, enrollment.cohortId));
    input.cohort = cohortRows[0] ?? null;
  }

  if (enrollment) {
    const certificateRows = await db
      .select()
      .from(tables.certificates)
      .where(eq(tables.certificates.enrollmentId, enrollmentId));
    input.certificate = certificateRows[0] ?? null;

    // Load course progress for the grace-period check.
    const progress = await calculateProgress(db, enrollmentId);
    input.courseProgressPercent = progress.percent;
  }

  if (input.payment) {
    input.nonDeniedRefundRequests = await db
      .select()
      .from(tables.refundRequests)
      .where(
        and(
          eq(tables.refundRequests.paymentId, input.payment.id),
          ne(tables.refundRequests.status, 'denied'),
        ),
      );
  }

  return computeRefundEligibility(input, now);
}