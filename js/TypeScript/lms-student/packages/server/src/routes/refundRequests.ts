import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { tables, type DbClient } from '@lms/db';
import { requireAuth, requireRole, getSessionUser } from '../auth';
import { checkRefundEligibility } from '../checkRefundEligibility';
import type { PayGateClient } from '../payGateClient';

export function createRefundRequestRoutes(
  db: DbClient,
  payGateClient: PayGateClient,
): Router {
  const router = Router();

  router.post('/api/refund-requests', requireAuth, async (req, res) => {
    const user = getSessionUser(req)!;
    const { enrollmentId } = req.body ?? {};
    if (!enrollmentId) {
      res.status(400).json({ error: 'enrollmentId_required' });
      return;
    }
    const enrollmentRows = await db
      .select()
      .from(tables.enrollments)
      .where(eq(tables.enrollments.id, enrollmentId));
    const enrollment = enrollmentRows[0];
    if (!enrollment || enrollment.userId !== user.id) {
      res.status(404).json({ error: 'enrollment_not_found' });
      return;
    }
    const decision = await checkRefundEligibility(db, enrollmentId, new Date());
    if (!decision.eligible) {
      res.status(422).json({ decision });
      return;
    }
    const paymentRows = await db
      .select()
      .from(tables.payments)
      .where(eq(tables.payments.enrollmentId, enrollmentId));
    const payment = paymentRows[0];
    const request = {
      id: `rr-${randomUUID()}`,
      paymentId: payment.id,
      requestedAt: new Date(),
      status: 'pending' as const,
      resolvedAt: null,
    };
    await db.insert(tables.refundRequests).values(request);
    res.status(201).json({ decision, request });
  });

  router.get(
    '/api/refund-requests',
    requireRole('admin'),
    async (_req, res) => {
      const requests = await db.select().from(tables.refundRequests);
      const result = [];
      for (const request of requests) {
        const paymentRows = await db
          .select()
          .from(tables.payments)
          .where(eq(tables.payments.id, request.paymentId));
        const payment = paymentRows[0];
        const enrollmentRows = await db
          .select()
          .from(tables.enrollments)
          .where(eq(tables.enrollments.id, payment.enrollmentId));
        const enrollment = enrollmentRows[0];
        const userRows = await db
          .select()
          .from(tables.users)
          .where(eq(tables.users.id, enrollment.userId));
        const courseRows = await db
          .select()
          .from(tables.courses)
          .where(eq(tables.courses.id, enrollment.courseId));
        result.push({
          id: request.id,
          status: request.status,
          requestedAt: request.requestedAt,
          resolvedAt: request.resolvedAt,
          amountCents: payment.amountCents,
          studentEmail: userRows[0]?.email ?? enrollment.userId,
          courseTitle: courseRows[0]?.title ?? enrollment.courseId,
        });
      }
      res.json({ requests: result });
    },
  );

  router.post(
    '/api/refund-requests/:id/approve',
    requireRole('admin'),
    async (req, res) => {
      const requestRows = await db
        .select()
        .from(tables.refundRequests)
        .where(eq(tables.refundRequests.id, req.params.id));
      const request = requestRows[0];
      if (!request) {
        res.status(404).json({ error: 'refund_request_not_found' });
        return;
      }
      if (request.status !== 'pending') {
        res.status(422).json({ error: 'already_resolved' });
        return;
      }
      const paymentRows = await db
        .select()
        .from(tables.payments)
        .where(eq(tables.payments.id, request.paymentId));
      const payment = paymentRows[0];
      const refund = await payGateClient.refund({
        paymentId: payment.id,
        amountCents: payment.amountCents,
      });
      await db
        .update(tables.refundRequests)
        .set({ status: 'approved', resolvedAt: new Date() })
        .where(eq(tables.refundRequests.id, request.id));
      await db
        .update(tables.enrollments)
        .set({ status: 'refunded' })
        .where(eq(tables.enrollments.id, payment.enrollmentId));
      res.json({ refund });
    },
  );

  router.post(
    '/api/refund-requests/:id/deny',
    requireRole('admin'),
    async (req, res) => {
      const requestRows = await db
        .select()
        .from(tables.refundRequests)
        .where(eq(tables.refundRequests.id, req.params.id));
      const request = requestRows[0];
      if (!request) {
        res.status(404).json({ error: 'refund_request_not_found' });
        return;
      }
      if (request.status !== 'pending') {
        res.status(422).json({ error: 'already_resolved' });
        return;
      }
      await db
        .update(tables.refundRequests)
        .set({ status: 'denied', resolvedAt: new Date() })
        .where(eq(tables.refundRequests.id, request.id));
      res.json({ ok: true });
    },
  );

  return router;
}
