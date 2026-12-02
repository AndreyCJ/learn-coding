import { Router } from 'express';
import { createHash } from 'node:crypto';
import type { CertMintIssueRequest } from '@lms/shared';

// Local stand-in for the external CertMint API. Fully deterministic: the
// certificate URL is derived from the request payload, the latency is fixed.
export function createFakeCertMintService(): Router {
  const router = Router();

  router.post('/fake-certmint/issue', (req, res) => {
    const body = req.body as CertMintIssueRequest;
    if (!body?.enrollmentId || !body?.templateId) {
      res.status(400).json({ error: 'enrollmentId and templateId are required' });
      return;
    }
    const token = createHash('sha256')
      .update(`${body.enrollmentId}:${body.templateId}`)
      .digest('hex')
      .slice(0, 16);
    setTimeout(() => {
      res.json({
        certificateUrl: `/fake-certmint/certificates/${token}`,
        issuedAt: new Date().toISOString(),
      });
    }, 200);
  });

  router.get('/fake-certmint/certificates/:token', (req, res) => {
    res
      .status(200)
      .type('html')
      .send(
        `<html><body><h1>Certificate of Completion</h1><p>Verification token: ${req.params.token}</p></body></html>`,
      );
  });

  return router;
}
