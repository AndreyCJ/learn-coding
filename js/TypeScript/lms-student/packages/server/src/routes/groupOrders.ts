import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { tables, type DbClient } from '@lms/db';
import { requireRole } from '../auth';
import { checkGroupOrderRefund } from '../checkGroupOrderRefund';
import type { PayGateClient } from '../payGateClient';

export function createGroupOrderRoutes(
  db: DbClient,
  payGateClient: PayGateClient,
): Router {
  const router = Router();

  router.get('/api/group-orders', requireRole('admin'), async (_req, res) => {
    const orders = await db.select().from(tables.groupOrders);
    res.json({ groupOrders: orders });
  });

  router.post(
    '/api/group-orders/:id/refund',
    requireRole('admin'),
    async (req, res) => {
      const decision = await checkGroupOrderRefund(
        db,
        req.params.id,
        new Date(),
      );
      if (!decision.eligible) {
        res.status(422).json({ decision });
        return;
      }
      // All-or-nothing: refund every seat of the order.
      const seats = await db
        .select()
        .from(tables.enrollments)
        .where(eq(tables.enrollments.groupOrderId, req.params.id));
      const refunds = [];
      for (const seat of seats) {
        const paymentRows = await db
          .select()
          .from(tables.payments)
          .where(eq(tables.payments.enrollmentId, seat.id));
        const payment = paymentRows[0];
        if (payment) {
          const refund = await payGateClient.refund({
            paymentId: payment.id,
            amountCents: payment.amountCents,
          });
          refunds.push(refund);
        }
        await db
          .update(tables.enrollments)
          .set({ status: 'refunded' })
          .where(eq(tables.enrollments.id, seat.id));
      }
      res.json({ decision, refunds });
    },
  );

  return router;
}
