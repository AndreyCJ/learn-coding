import { Router } from 'express';
import { and, asc, eq } from 'drizzle-orm';
import { createHash } from 'node:crypto';
import { tables, type DbClient } from '@lms/db';
import { requireAuth, requireRole, getSessionUser } from '../auth';
import { calculateProgress } from '../calculateProgress';
import { issueCertificateIfEligible } from '../issueCertificateIfEligible';
import type { CertMintClient } from '../certMintClient';

function certificateUrlFor(enrollmentId: string, templateId: string): string {
  const token = createHash('sha256')
    .update(`${enrollmentId}:${templateId}`)
    .digest('hex')
    .slice(0, 16);
  return `/fake-certmint/certificates/${token}`;
}

export function createEnrollmentRoutes(
  db: DbClient,
  certMintClient: CertMintClient,
): Router {
  const router = Router();

  router.get('/api/courses', async (_req, res) => {
    const courses = await db
      .select()
      .from(tables.courses)
      .where(eq(tables.courses.status, 'published'));
    res.json({ courses });
  });

  router.get('/api/admin/analytics', requireRole('admin'), async (_req, res) => {
    const enrollments = await db.select().from(tables.enrollments);
    const payments = await db.select().from(tables.payments);
    const courses = await db.select().from(tables.courses);
    res.json({
      enrollmentsByCourse: courses.map((course) => ({
        courseId: course.id,
        title: course.title,
        count: enrollments.filter((e) => e.courseId === course.id).length,
      })),
      totalRevenueCents: payments.reduce((sum, p) => sum + p.amountCents, 0),
      paymentCount: payments.length,
    });
  });

  router.get('/api/enrollments/mine', requireAuth, async (req, res) => {
    const user = getSessionUser(req)!;
    const rows = await db
      .select()
      .from(tables.enrollments)
      .where(eq(tables.enrollments.userId, user.id));
    const result = [];
    for (const enrollment of rows) {
      const courseRows = await db
        .select()
        .from(tables.courses)
        .where(eq(tables.courses.id, enrollment.courseId));
      const progress = await calculateProgress(db, enrollment.id);
      const certificateRows = await db
        .select()
        .from(tables.certificates)
        .where(eq(tables.certificates.enrollmentId, enrollment.id));
      const certificate = certificateRows[0] ?? null;
      result.push({
        id: enrollment.id,
        status: enrollment.status,
        course: courseRows[0] ?? null,
        progress,
        certificateUrl: certificate
          ? certificateUrlFor(enrollment.id, certificate.templateId)
          : null,
      });
    }
    res.json({ enrollments: result });
  });

  router.get('/api/enrollments/:id/lessons', requireAuth, async (req, res) => {
    const user = getSessionUser(req)!;
    const enrollmentRows = await db
      .select()
      .from(tables.enrollments)
      .where(eq(tables.enrollments.id, req.params.id));
    const enrollment = enrollmentRows[0];
    if (!enrollment || enrollment.userId !== user.id) {
      res.status(404).json({ error: 'enrollment_not_found' });
      return;
    }
    const lessons = await db
      .select()
      .from(tables.lessons)
      .where(eq(tables.lessons.courseId, enrollment.courseId))
      .orderBy(asc(tables.lessons.position));
    const done = await db
      .select()
      .from(tables.lessonProgress)
      .where(eq(tables.lessonProgress.enrollmentId, enrollment.id));
    const doneIds = new Set(done.map((row) => row.lessonId));
    res.json({
      lessons: lessons.map((lesson) => ({
        ...lesson,
        completed: doneIds.has(lesson.id),
      })),
    });
  });

  router.post(
    '/api/enrollments/:id/lessons/:lessonId/complete',
    requireAuth,
    async (req, res) => {
      const user = getSessionUser(req)!;
      const enrollmentRows = await db
        .select()
        .from(tables.enrollments)
        .where(eq(tables.enrollments.id, req.params.id));
      const enrollment = enrollmentRows[0];
      if (!enrollment || enrollment.userId !== user.id) {
        res.status(404).json({ error: 'enrollment_not_found' });
        return;
      }
      const existing = await db
        .select()
        .from(tables.lessonProgress)
        .where(
          and(
            eq(tables.lessonProgress.enrollmentId, enrollment.id),
            eq(tables.lessonProgress.lessonId, req.params.lessonId),
          ),
        );
      if (existing.length === 0) {
        await db.insert(tables.lessonProgress).values({
          id: `lp-${enrollment.id}-${req.params.lessonId}`,
          enrollmentId: enrollment.id,
          lessonId: req.params.lessonId,
          completedAt: new Date(),
        });
      }
      const progress = await calculateProgress(db, enrollment.id);
      if (progress.percent === 100) {
        // Certificate issuance runs in the background; the client picks the
        // URL up via a follow-up fetch once CertMint has responded.
        void issueCertificateIfEligible(db, certMintClient, enrollment.id).catch(
          (error) => {
            console.error('certificate issuance failed', error);
          },
        );
      }
      res.json({ progress });
    },
  );

  return router;
}
