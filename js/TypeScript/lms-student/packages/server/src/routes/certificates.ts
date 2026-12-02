import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { createHash } from 'node:crypto';
import { tables, type DbClient } from '@lms/db';
import { requireAuth, getSessionUser } from '../auth';

export function createCertificateRoutes(db: DbClient): Router {
  const router = Router();

  router.get('/api/certificates/mine', requireAuth, async (req, res) => {
    const user = getSessionUser(req)!;
    const enrollments = await db
      .select()
      .from(tables.enrollments)
      .where(eq(tables.enrollments.userId, user.id));
    const result = [];
    for (const enrollment of enrollments) {
      const certificateRows = await db
        .select()
        .from(tables.certificates)
        .where(eq(tables.certificates.enrollmentId, enrollment.id));
      for (const certificate of certificateRows) {
        const token = createHash('sha256')
          .update(`${enrollment.id}:${certificate.templateId}`)
          .digest('hex')
          .slice(0, 16);
        result.push({
          id: certificate.id,
          enrollmentId: enrollment.id,
          issuedAt: certificate.issuedAt,
          templateId: certificate.templateId,
          certificateUrl: `/fake-certmint/certificates/${token}`,
        });
      }
    }
    res.json({ certificates: result });
  });

  return router;
}
