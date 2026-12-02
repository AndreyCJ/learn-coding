import { tables } from '@lms/db';

type EnrollmentRow = typeof tables.enrollments.$inferSelect;
type PaymentRow = typeof tables.payments.$inferSelect;
type CohortRow = typeof tables.cohorts.$inferSelect;
type CertificateRow = typeof tables.certificates.$inferSelect;
type RefundRequestRow = typeof tables.refundRequests.$inferSelect;

export interface RefundEligibilityInput {
  enrollment: EnrollmentRow | null;
  payment: PaymentRow | null;
  cohort: CohortRow | null;
  certificate: CertificateRow | null;
  nonDeniedRefundRequests: RefundRequestRow[];
  courseProgressPercent: number;
}

export type RefundEligibilityResult = { eligible: boolean; reason?: string };

const REFUND_WINDOW_DAYS = 14;
const GRACE_PERIOD_MS = 48 * 60 * 60 * 1000;
const GRACE_PERIOD_MAX_PROGRESS_PERCENT = 10;

/**
 * Pure decision logic for refund eligibility. No I/O: it only reads the
 * already-loaded rows and `now`, so it can be unit-tested without a database.
 */
export function computeRefundEligibility(
  input: RefundEligibilityInput,
  now: Date,
): RefundEligibilityResult {
  const {
    enrollment,
    payment,
    cohort,
    certificate,
    nonDeniedRefundRequests,
    courseProgressPercent,
  } = input;

  if (!enrollment) {
    return { eligible: false, reason: 'enrollment_not_found' };
  }

  // Seats bought as part of a company order go through the group refund flow.
  if (enrollment.groupOrderId) {
    return { eligible: false, reason: 'group_seat_use_group_refund' };
  }

  if (!payment) {
    return { eligible: false, reason: 'payment_not_found' };
  }

  if (certificate && certificate.templateId === 'v1') {
    return { eligible: false, reason: 'certificate_already_issued' };
  }

  const windowEnd = new Date(cohort ? cohort.startsAt : payment.paidAt);
  windowEnd.setDate(windowEnd.getDate() + REFUND_WINDOW_DAYS);
  if (now > windowEnd) {
    const graceEnd = new Date(windowEnd.getTime() + GRACE_PERIOD_MS);
    const withinGrace = now <= graceEnd && courseProgressPercent < GRACE_PERIOD_MAX_PROGRESS_PERCENT;
    if (!withinGrace) {
      return { eligible: false, reason: 'window_expired' };
    }
  }

  if (nonDeniedRefundRequests.length > 0) {
    return { eligible: false, reason: 'already_requested' };
  }

  return { eligible: true };
}