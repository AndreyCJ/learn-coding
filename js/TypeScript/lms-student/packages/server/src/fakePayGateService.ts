import { Router } from 'express';
import { createHash } from 'node:crypto';
import type { PayGateRefundRequest } from '@lms/shared';

// Local stand-in for the external PayGate API. Fully deterministic: the
// refund id is derived from the payment id, the latency is fixed.
export function createFakePayGateService(): Router {
  const router = Router();

  router.post('/fake-paygate/refund', (req, res) => {
    const body = req.body as PayGateRefundRequest;
    if (!body?.paymentId || typeof body.amountCents !== 'number') {
      res.status(400).json({ error: 'paymentId and amountCents are required' });
      return;
    }
    const refundId = `refund-${createHash('sha256')
      .update(body.paymentId)
      .digest('hex')
      .slice(0, 12)}`;
    setTimeout(() => {
      res.json({ refundId, status: 'processed' });
    }, 300);
  });

  return router;
}
