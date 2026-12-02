/**
 * Characterization (pinning) tests for `checkRefundEligibility`.
 *
 * These tests do NOT assert whether the behaviour is *correct*. They only
 * freeze the function's *current* observable behaviour across the different
 * input shapes so that any accidental change to the control flow (check
 * ordering, window arithmetic, reason strings, boundary handling) fails here.
 *
 * The scenarios cover:
 *   - ordinary self-paced purchase (no cohort, no group order)
 *   - flow / cohort purchase (enrollment.cohortId set)
 *   - purchase that already has an issued certificate
 *   - group-order seat (enrollment.groupOrderId set)
 *   - plus the "missing enrollment / missing payment" edge shapes.
 *
 * All data is written against the shared test DB (`testDb`); each test runs in
 * a rolled-back transaction, so fixtures never leak between tests.
 */
import { describe, it, expect } from 'vitest';
import { testDb } from './setupTestDb';
import {
  insertEnrollment,
  insertPayment,
  insertCohort,
  insertCertificate,
  insertGroupOrder,
  tables,
} from '@lms/db';
import { checkRefundEligibility } from '../checkRefundEligibility';

// A fixed reference instant so the suite is fully deterministic (no wall clock).
const NOW = new Date('2025-06-10T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

/**
 * Mirrors the window computation inside checkRefundEligibility so that the
 * "now" we pass in lines up exactly with the window end the function derives
 * (same Date arithmetic, same timezone rules). This keeps the boundary tests
 * robust regardless of the process timezone / DST.
 */
function windowFrom(base: Date): Date {
  const w = new Date(base);
  w.setDate(w.getDate() + 14);
  return w;
}

let refundSeq = 0;
async function insertRefundRequest(
  paymentId: string,
  status: 'pending' | 'approved' | 'denied',
) {
  await testDb.insert(tables.refundRequests).values({
    id: `refund-req-${++refundSeq}`,
    paymentId,
    requestedAt: NOW,
    status,
    resolvedAt: null,
  });
}

describe('checkRefundEligibility — pinning / characterization tests', () => {
  describe('ordinary (self-paced) purchase', () => {
    it('returns eligible:true when inside the window, no certificate, no refund requests', async () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const enrollment = await insertEnrollment(testDb);
      await insertPayment(testDb, { enrollmentId: enrollment.id!, paidAt });

      const now = new Date(windowFrom(paidAt).getTime() - 3600_000);

      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: true });
      expect(result.reason).toBeUndefined();
    });

    it('returns window_expired when now is just past the 14-day window from paidAt', async () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const enrollment = await insertEnrollment(testDb);
      await insertPayment(testDb, { enrollmentId: enrollment.id!, paidAt });

      const now = new Date(windowFrom(paidAt).getTime() + 3600_000);

      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: false, reason: 'window_expired' });
    });

    it('is NOT treated as expired when now is exactly at the window end (strict > comparison)', async () => {
      const paidAt = new Date(NOW.getTime() - 14 * DAY);
      const enrollment = await insertEnrollment(testDb);
      await insertPayment(testDb, { enrollmentId: enrollment.id!, paidAt });

      // now === window end exactly -> `now > windowEnd` is false.
      const now = new Date(windowFrom(paidAt).getTime());

      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: true });
      expect(result.reason).toBeUndefined();
    });

    it('returns certificate_already_issued for a v1 certificate (checked before the window)', async () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const enrollment = await insertEnrollment(testDb);
      await insertPayment(testDb, { enrollmentId: enrollment.id!, paidAt });
      await insertCertificate(testDb, {
        enrollmentId: enrollment.id!,
        templateId: 'v1',
        issuedAt: NOW,
      });

      // Inside the window, but the v1 certificate wins.
      const now = new Date(windowFrom(paidAt).getTime() - 3600_000);
      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: false, reason: 'certificate_already_issued' });
    });

    it('returns certificate_already_issued for a v1 certificate even when the window has expired (cert precedes window)', async () => {
      const paidAt = new Date(NOW.getTime() - 30 * DAY);
      const enrollment = await insertEnrollment(testDb);
      await insertPayment(testDb, { enrollmentId: enrollment.id!, paidAt });
      await insertCertificate(testDb, {
        enrollmentId: enrollment.id!,
        templateId: 'v1',
        issuedAt: NOW,
      });

      // Window is expired, but the v1 certificate is reported first.
      const now = new Date(windowFrom(paidAt).getTime() + 3600_000);
      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: false, reason: 'certificate_already_issued' });
    });

    it('does NOT block on a non-v1 (v2) certificate -> still eligible inside the window', async () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const enrollment = await insertEnrollment(testDb);
      await insertPayment(testDb, { enrollmentId: enrollment.id!, paidAt });
      await insertCertificate(testDb, {
        enrollmentId: enrollment.id!,
        templateId: 'v2',
        issuedAt: NOW,
      });

      const now = new Date(windowFrom(paidAt).getTime() - 3600_000);
      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: true });
    });

    it('returns already_requested when a non-denied (pending) refund request exists', async () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const enrollment = await insertEnrollment(testDb);
      const payment = await insertPayment(testDb, {
        enrollmentId: enrollment.id!,
        paidAt,
      });
      await insertRefundRequest(payment.id!, 'pending');

      const now = new Date(windowFrom(paidAt).getTime() - 3600_000);
      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: false, reason: 'already_requested' });
    });

    it('does NOT block on a denied refund request -> still eligible inside the window', async () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const enrollment = await insertEnrollment(testDb);
      const payment = await insertPayment(testDb, {
        enrollmentId: enrollment.id!,
        paidAt,
      });
      await insertRefundRequest(payment.id!, 'denied');

      const now = new Date(windowFrom(paidAt).getTime() - 3600_000);
      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: true });
    });

    it('reports certificate_already_issued over already_requested (certificate precedes the refund-request check)', async () => {
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      const enrollment = await insertEnrollment(testDb);
      const payment = await insertPayment(testDb, {
        enrollmentId: enrollment.id!,
        paidAt,
      });
      await insertCertificate(testDb, {
        enrollmentId: enrollment.id!,
        templateId: 'v1',
        issuedAt: NOW,
      });
      await insertRefundRequest(payment.id!, 'pending');

      const now = new Date(windowFrom(paidAt).getTime() - 3600_000);
      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: false, reason: 'certificate_already_issued' });
    });
  });

  describe('missing rows', () => {
    it('returns enrollment_not_found for an unknown enrollment id', async () => {
      const result = await checkRefundEligibility(testDb, 'does-not-exist', NOW);
      expect(result).toEqual({ eligible: false, reason: 'enrollment_not_found' });
    });

    it('returns payment_not_found for an ordinary enrollment that has no payment row', async () => {
      const enrollment = await insertEnrollment(testDb);
      const result = await checkRefundEligibility(testDb, enrollment.id!, NOW);
      expect(result).toEqual({ eligible: false, reason: 'payment_not_found' });
    });
  });

  describe('flow (cohort) purchase', () => {
    it('returns eligible:true when now is inside the window from cohort.startsAt', async () => {
      const startsAt = new Date(NOW.getTime() - 3 * DAY);
      const cohort = await insertCohort(testDb, { startsAt });
      const enrollment = await insertEnrollment(testDb, { cohortId: cohort.id! });
      // paidAt is recent on purpose; 1h before the cohort window end is inside.
      await insertPayment(testDb, {
        enrollmentId: enrollment.id!,
        paidAt: new Date(NOW.getTime() - 1 * DAY),
      });

      const now = new Date(windowFrom(startsAt).getTime() - 3600_000);
      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: true });
    });

    it('governs the window by cohort.startsAt (not paidAt): expired cohort window -> window_expired', async () => {
      // Cohort started 20 days ago -> its 14-day window closed 6 days ago.
      const startsAt = new Date(NOW.getTime() - 20 * DAY);
      const cohort = await insertCohort(testDb, { startsAt });
      const enrollment = await insertEnrollment(testDb, { cohortId: cohort.id! });
      // paidAt is *recent* (would be inside a paidAt-based window). The function
      // must still use the cohort window, which is expired.
      await insertPayment(testDb, {
        enrollmentId: enrollment.id!,
        paidAt: new Date(NOW.getTime() - 1 * DAY),
      });

      const now = new Date(windowFrom(startsAt).getTime() + 3600_000);
      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: false, reason: 'window_expired' });
    });
  });

  describe('group order seat', () => {
    it('returns group_seat_use_group_refund for a group-seat enrollment (payment present)', async () => {
      const groupOrder = await insertGroupOrder(testDb);
      const enrollment = await insertEnrollment(testDb, {
        groupOrderId: groupOrder.id!,
      });
      const paidAt = new Date(NOW.getTime() - 3 * DAY);
      await insertPayment(testDb, { enrollmentId: enrollment.id!, paidAt });

      const now = new Date(windowFrom(paidAt).getTime() - 3600_000);
      const result = await checkRefundEligibility(testDb, enrollment.id!, now);
      expect(result).toEqual({ eligible: false, reason: 'group_seat_use_group_refund' });
    });

    it('returns group_seat_use_group_refund even with no payment row (group check precedes the payment lookup)', async () => {
      const groupOrder = await insertGroupOrder(testDb);
      const enrollment = await insertEnrollment(testDb, {
        groupOrderId: groupOrder.id!,
      });
      // No payment inserted on purpose.

      const result = await checkRefundEligibility(testDb, enrollment.id!, NOW);
      expect(result).toEqual({ eligible: false, reason: 'group_seat_use_group_refund' });
    });
  });
});