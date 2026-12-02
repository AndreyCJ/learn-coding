/**
 * Unit tests for the pure `computeRefundEligibility` decision function.
 *
 * Because the function performs no I/O, each case builds its `input` rows
 * in-memory and asserts the exact `{ eligible, reason }` result. The assertions
 * use deep `toEqual` so that both the `reason` string and its presence/absence
 * are pinned.
 *
 * The suite is intentionally exhaustive over the decision branches (enrollment
 * presence, group seat, payment presence, v1 certificate, window expiry
 * including the exact boundary, cohort-vs-paidAt window source, and existing
 * refund requests) so that Stryker's default mutators (equality, boolean,
 * conditional, number, date, object, string) are all killed.
 */
import { describe, it, expect } from 'vitest';
import {
  computeRefundEligibility,
  type RefundEligibilityInput,
} from '../computeRefundEligibility';

// Row types are derived from the exported input contract, so these builders
// can never drift out of sync with the function's signature.
type EnrollmentRow = NonNullable<RefundEligibilityInput['enrollment']>;
type PaymentRow = NonNullable<RefundEligibilityInput['payment']>;
type CohortRow = NonNullable<RefundEligibilityInput['cohort']>;
type CertificateRow = NonNullable<RefundEligibilityInput['certificate']>;
type RefundRequestRow = NonNullable<
  RefundEligibilityInput['nonDeniedRefundRequests'][number]
>;

const NOW = new Date('2025-06-10T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

/** Mirrors the window arithmetic in the function (calendar-day based). */
function windowFrom(base: Date): Date {
  const w = new Date(base);
  w.setDate(w.getDate() + 14);
  return w;
}

function enrollment(
  over: Partial<EnrollmentRow> = {},
): EnrollmentRow {
  return {
    id: 'enr-1',
    userId: 'user-1',
    courseId: 'course-1',
    cohortId: null,
    groupOrderId: null,
    purchasedAt: NOW,
    status: 'active',
    ...over,
  };
}

function payment(
  over: Partial<PaymentRow> = {},
): PaymentRow {
  return {
    id: 'pay-1',
    enrollmentId: 'enr-1',
    amountCents: 490000,
    paidAt: NOW,
    ...over,
  };
}

function cohort(
  over: Partial<CohortRow> = {},
): CohortRow {
  const startsAt = over.startsAt ?? NOW;
  return {
    id: 'cohort-1',
    courseId: 'course-1',
    startsAt,
    endsAt: new Date(startsAt.getTime() + 60 * DAY),
    status: 'active',
    ...over,
  };
}

function certificate(
  over: Partial<CertificateRow> = {},
): CertificateRow {
  return {
    id: 'cert-1',
    enrollmentId: 'enr-1',
    issuedAt: NOW,
    templateId: 'v1',
    ...over,
  };
}

function refundRequest(
  over: Partial<RefundRequestRow> = {},
): RefundRequestRow {
  return {
    id: 'req-1',
    paymentId: 'pay-1',
    requestedAt: NOW,
    status: 'pending',
    resolvedAt: null,
    ...over,
  };
}

function input(
  over: Partial<RefundEligibilityInput> = {},
): RefundEligibilityInput {
  return {
    enrollment: null,
    payment: null,
    cohort: null,
    certificate: null,
    nonDeniedRefundRequests: [],
    courseProgressPercent: 0,
    ...over,
  };
}

describe('computeRefundEligibility — pure unit tests', () => {
  describe('enrollment presence', () => {
    it('returns enrollment_not_found when enrollment is null', () => {
      const result = computeRefundEligibility(
        input({ enrollment: null, payment: payment() }),
        NOW,
      );
      expect(result).toEqual({ eligible: false, reason: 'enrollment_not_found' });
    });

    it('reports group_seat_use_group_refund for a group-seat enrollment even when a payment exists and the window is open', () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment({ groupOrderId: 'go-1' }),
          payment: payment({ paidAt }),
        }),
        new Date(windowFrom(paidAt).getTime() - 3600_000),
      );
      expect(result).toEqual({
        eligible: false,
        reason: 'group_seat_use_group_refund',
      });
    });
  });

  describe('payment presence', () => {
    it('returns payment_not_found for an ordinary enrollment with no payment', () => {
      const result = computeRefundEligibility(
        input({ enrollment: enrollment() }),
        NOW,
      );
      expect(result).toEqual({ eligible: false, reason: 'payment_not_found' });
    });
  });

  describe('certificate', () => {
    it('returns certificate_already_issued for a v1 certificate inside the window', () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          certificate: certificate({ templateId: 'v1' }),
        }),
        new Date(windowFrom(paidAt).getTime() - 3600_000),
      );
      expect(result).toEqual({
        eligible: false,
        reason: 'certificate_already_issued',
      });
    });

    it('returns certificate_already_issued for a v1 certificate even when the window has expired (certificate precedes the window check)', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          certificate: certificate({ templateId: 'v1' }),
        }),
        new Date(windowFrom(paidAt).getTime() + 3600_000),
      );
      expect(result).toEqual({
        eligible: false,
        reason: 'certificate_already_issued',
      });
    });

    it('does not block on a non-v1 (v2) certificate -> eligible inside the window', () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          certificate: certificate({ templateId: 'v2' }),
        }),
        new Date(windowFrom(paidAt).getTime() - 3600_000),
      );
      expect(result).toEqual({ eligible: true });
    });
  });

  describe('refund window (paidAt-based, no cohort)', () => {
    it('is eligible when now is inside the 14-day window', () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const result = computeRefundEligibility(
        input({ enrollment: enrollment(), payment: payment({ paidAt }) }),
        new Date(windowFrom(paidAt).getTime() - 3600_000),
      );
      expect(result).toEqual({ eligible: true });
    });

    it('is eligible when now is just inside the window end (window length is 14, not 13)', () => {
      const paidAt = new Date(NOW.getTime() - 14 * DAY);
      const result = computeRefundEligibility(
        input({ enrollment: enrollment(), payment: payment({ paidAt }) }),
        new Date(windowFrom(paidAt).getTime() - 12 * 3600_000),
      );
      expect(result).toEqual({ eligible: true });
    });

    it('is eligible when now is exactly at the window end (strict > comparison)', () => {
      const paidAt = new Date(NOW.getTime() - 14 * DAY);
      const result = computeRefundEligibility(
        input({ enrollment: enrollment(), payment: payment({ paidAt }) }),
        new Date(windowFrom(paidAt).getTime()),
      );
      expect(result).toEqual({ eligible: true });
    });

    it('is not eligible just past the window end (window length is 14, not 15)', () => {
      const paidAt = new Date(NOW.getTime() - 14 * DAY);
      const result = computeRefundEligibility(
        input({ enrollment: enrollment(), payment: payment({ paidAt }), courseProgressPercent: 100 }),
        new Date(windowFrom(paidAt).getTime() + 12 * 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'window_expired' });
    });

    it('returns window_expired when now is past the 14-day window', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const result = computeRefundEligibility(
        input({ enrollment: enrollment(), payment: payment({ paidAt }), courseProgressPercent: 100 }),
        new Date(windowFrom(paidAt).getTime() + 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'window_expired' });
    });
  });

  describe('refund window source (cohort vs paidAt)', () => {
    it('governs the window by cohort.startsAt: expired cohort window -> window_expired even with a recent paidAt', () => {
      const startsAt = new Date(NOW.getTime() - 20 * DAY);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment({ cohortId: 'cohort-1' }),
          payment: payment({ paidAt: new Date(NOW.getTime() - 1 * DAY) }),
          cohort: cohort({ startsAt }),
          courseProgressPercent: 100,
        }),
        new Date(windowFrom(startsAt).getTime() + 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'window_expired' });
    });

    it('governs the window by cohort.startsAt: inside the cohort window -> eligible even with an old paidAt', () => {
      const startsAt = new Date(NOW.getTime() - 3 * DAY);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment({ cohortId: 'cohort-1' }),
          payment: payment({ paidAt: new Date(NOW.getTime() - 40 * DAY) }),
          cohort: cohort({ startsAt }),
        }),
        new Date(windowFrom(startsAt).getTime() - 3600_000),
      );
      expect(result).toEqual({ eligible: true });
    });
  });

  describe('existing refund requests', () => {
    it('returns already_requested when a non-denied refund request exists (inside the window, no certificate)', () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          nonDeniedRefundRequests: [refundRequest()],
        }),
        new Date(windowFrom(paidAt).getTime() - 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'already_requested' });
    });

    it('is eligible when there are no refund requests', () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          nonDeniedRefundRequests: [],
        }),
        new Date(windowFrom(paidAt).getTime() - 3600_000),
      );
      expect(result).toEqual({ eligible: true });
    });
  });

  describe('grace period (48h after window end, <10% progress)', () => {
    const GRACE_HOURS = 48;

    it('allows refund when now is 24h past window end and progress is 5%', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const windowEnd = windowFrom(paidAt);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          courseProgressPercent: 5,
        }),
        new Date(windowEnd.getTime() + 24 * 3600_000),
      );
      expect(result).toEqual({ eligible: true });
    });

    it('allows refund when now is exactly at window end + 48h and progress is 9%', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const windowEnd = windowFrom(paidAt);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          courseProgressPercent: 9,
        }),
        new Date(windowEnd.getTime() + GRACE_HOURS * 3600_000),
      );
      expect(result).toEqual({ eligible: true });
    });

    it('denies refund when progress is exactly 10% (strict <)', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const windowEnd = windowFrom(paidAt);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          courseProgressPercent: 10,
        }),
        new Date(windowEnd.getTime() + 24 * 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'window_expired' });
    });

    it('denies refund when progress is 50% even within 48h grace window', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const windowEnd = windowFrom(paidAt);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          courseProgressPercent: 50,
        }),
        new Date(windowEnd.getTime() + 12 * 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'window_expired' });
    });

    it('denies refund when now is just past window end + 48h (even with 0% progress)', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const windowEnd = windowFrom(paidAt);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          courseProgressPercent: 0,
        }),
        new Date(windowEnd.getTime() + (GRACE_HOURS + 1) * 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'window_expired' });
    });

    it('denies refund when now is 30 days past window end (far outside grace window)', () => {
      const paidAt = new Date(NOW.getTime() - 60 * DAY);
      const windowEnd = windowFrom(paidAt);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          courseProgressPercent: 0,
        }),
        new Date(windowEnd.getTime() + 30 * DAY),
      );
      expect(result).toEqual({ eligible: false, reason: 'window_expired' });
    });

    it('grace period respects already_requested: an existing refund request blocks even within grace', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const windowEnd = windowFrom(paidAt);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          courseProgressPercent: 3,
          nonDeniedRefundRequests: [refundRequest()],
        }),
        new Date(windowEnd.getTime() + 24 * 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'already_requested' });
    });

    it('grace period does not apply to group seats (redirected earlier)', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const windowEnd = windowFrom(paidAt);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment({ groupOrderId: 'go-1' }),
          payment: payment({ paidAt }),
          courseProgressPercent: 0,
        }),
        new Date(windowEnd.getTime() + 24 * 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'group_seat_use_group_refund' });
    });

    it('grace period does not override certificate_already_issued', () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const windowEnd = windowFrom(paidAt);
      const result = computeRefundEligibility(
        input({
          enrollment: enrollment(),
          payment: payment({ paidAt }),
          certificate: certificate({ templateId: 'v1' }),
          courseProgressPercent: 0,
        }),
        new Date(windowEnd.getTime() + 24 * 3600_000),
      );
      expect(result).toEqual({ eligible: false, reason: 'certificate_already_issued' });
    });
  });

  it('returns eligible:true with no reason when every check passes', () => {
    const paidAt = new Date(NOW.getTime() - 3 * DAY);
    const result = computeRefundEligibility(
      input({ enrollment: enrollment(), payment: payment({ paidAt }) }),
      new Date(windowFrom(paidAt).getTime() - 3600_000),
    );
    expect(result).toEqual({ eligible: true });
    expect(result.reason).toBeUndefined();
  });
});