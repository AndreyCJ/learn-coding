import { createHash, randomUUID } from 'node:crypto';
import type { DbClient } from './client';
import { tables } from './client';

export const DEMO_PASSWORD = 'password';

export function hashPassword(password: string): string {
  return createHash('sha256').update(password).digest('hex');
}

const DAY = 24 * 3600 * 1000;

function id(prefix: string): string {
  return `${prefix}-${randomUUID()}`;
}

/**
 * Canonical demo state. Idempotent: wipes all rows and re-creates them.
 * Every date that a "current window" scenario depends on is computed as an
 * offset from `now` (the moment the seed runs); the only absolute dates are
 * historical ones that must stay in the distant past by domain meaning.
 */
export async function seedDemoData(
  db: DbClient,
  now: Date = new Date(),
): Promise<void> {
  // Wipe in FK-safe order.
  await db.delete(tables.certificates);
  await db.delete(tables.lessonProgress);
  await db.delete(tables.legacyProgress);
  await db.delete(tables.refundRequests);
  await db.delete(tables.payments);
  await db.delete(tables.enrollments);
  await db.delete(tables.groupOrders);
  await db.delete(tables.lessons);
  await db.delete(tables.cohorts);
  await db.delete(tables.courses);
  await db.delete(tables.users);

  const pass = hashPassword(DEMO_PASSWORD);

  const staticUsers = [
    { id: 'admin-1', email: 'admin@school.test', role: 'admin' as const },
    { id: 'author-1', email: 'author@school.test', role: 'author' as const },
    { id: 'student-classic', email: 'classic@school.test', role: 'student' as const },
    { id: 'student-near-complete', email: 'near-complete@school.test', role: 'student' as const },
    { id: 'student-refund-window', email: 'refund-window@school.test', role: 'student' as const },
    { id: 'student-refund-grace', email: 'refund-grace@school.test', role: 'student' as const },
    { id: 'student-cert-loophole', email: 'cert-loophole@school.test', role: 'student' as const },
  ];
  for (const u of staticUsers) {
    await db.insert(tables.users).values({ ...u, passwordHash: pass });
  }

  await db.insert(tables.courses).values({
    id: 'course-frontend-basics',
    authorId: 'author-1',
    title: 'Основы фронтенда',
    tier: 'basic',
    priceCents: 490000,
    isCohortBased: false,
    status: 'published',
  });
  await db.insert(tables.courses).values({
    id: 'course-backend-advanced',
    authorId: 'author-1',
    title: 'Продвинутый бэкенд',
    tier: 'pro',
    priceCents: 990000,
    isCohortBased: true,
    status: 'published',
  });

  const frontendLessons: string[] = [];
  for (let i = 1; i <= 6; i++) {
    const lid = `lesson-frontend-${i}`;
    frontendLessons.push(lid);
    await db.insert(tables.lessons).values({
      id: lid,
      courseId: 'course-frontend-basics',
      position: i,
      title: `Урок ${i}. Основы фронтенда`,
    });
  }
  const backendLessons: string[] = [];
  for (let i = 1; i <= 10; i++) {
    const lid = `lesson-backend-${i}`;
    backendLessons.push(lid);
    await db.insert(tables.lessons).values({
      id: lid,
      courseId: 'course-backend-advanced',
      position: i,
      title: `Урок ${i}. Продвинутый бэкенд`,
    });
  }

  // Current cohort: started 3 days ago -> the 14-day refund window is open.
  const cohortCurrentStart = new Date(now.getTime() - 3 * DAY);
  await db.insert(tables.cohorts).values({
    id: 'cohort-current',
    courseId: 'course-backend-advanced',
    startsAt: cohortCurrentStart,
    endsAt: new Date(cohortCurrentStart.getTime() + 60 * DAY),
    status: 'active',
  });
  // Previous cohort: started 15 days ago -> the 14-day window expired 1 day ago.
  const cohortPreviousStart = new Date(now.getTime() - 15 * DAY);
  await db.insert(tables.cohorts).values({
    id: 'cohort-previous',
    courseId: 'course-backend-advanced',
    startsAt: cohortPreviousStart,
    endsAt: new Date(cohortPreviousStart.getTime() + 60 * DAY),
    status: 'active',
  });

  // student-classic: historical self-paced purchase, progress in the legacy
  // table. The purchase date is intentionally absolute: it must stay far
  // before PROGRESS_MIGRATION_DATE (2024-06-01) on any run.
  await db.insert(tables.enrollments).values({
    id: 'enr-classic',
    userId: 'student-classic',
    courseId: 'course-frontend-basics',
    cohortId: null,
    groupOrderId: null,
    purchasedAt: new Date('2023-09-01T00:00:00Z'),
    status: 'active',
  });
  await db.insert(tables.payments).values({
    id: 'pay-classic',
    enrollmentId: 'enr-classic',
    amountCents: 490000,
    paidAt: new Date('2023-09-01T00:00:00Z'),
  });
  for (let pos = 1; pos <= 3; pos++) {
    await db.insert(tables.legacyProgress).values({
      id: `legacy-classic-${pos}`,
      enrollmentId: 'enr-classic',
      lessonPosition: pos,
      completedAt: new Date('2023-10-01T00:00:00Z'),
    });
  }

  // student-near-complete: 9 of 10 lessons done (90%), used in E2E-1.
  await db.insert(tables.enrollments).values({
    id: 'enr-near-complete',
    userId: 'student-near-complete',
    courseId: 'course-backend-advanced',
    cohortId: 'cohort-current',
    groupOrderId: null,
    purchasedAt: new Date(cohortCurrentStart.getTime()),
    status: 'active',
  });
  await db.insert(tables.payments).values({
    id: 'pay-near-complete',
    enrollmentId: 'enr-near-complete',
    amountCents: 990000,
    paidAt: new Date(cohortCurrentStart.getTime()),
  });
  for (let i = 0; i < 9; i++) {
    await db.insert(tables.lessonProgress).values({
      id: `lp-near-complete-${i + 1}`,
      enrollmentId: 'enr-near-complete',
      lessonId: backendLessons[i],
      completedAt: new Date(cohortCurrentStart.getTime() + (i + 1) * 3600 * 1000),
    });
  }

  // student-refund-window: inside the 14-day window (cohort started 3 days ago).
  await db.insert(tables.enrollments).values({
    id: 'enr-refund-window',
    userId: 'student-refund-window',
    courseId: 'course-backend-advanced',
    cohortId: 'cohort-current',
    groupOrderId: null,
    purchasedAt: new Date(cohortCurrentStart.getTime()),
    status: 'active',
  });
  await db.insert(tables.payments).values({
    id: 'pay-refund-window',
    enrollmentId: 'enr-refund-window',
    amountCents: 990000,
    paidAt: new Date(cohortCurrentStart.getTime()),
  });

  // student-refund-grace: window expired 1 day ago, progress < 10%.
  await db.insert(tables.enrollments).values({
    id: 'enr-refund-grace',
    userId: 'student-refund-grace',
    courseId: 'course-backend-advanced',
    cohortId: 'cohort-previous',
    groupOrderId: null,
    purchasedAt: new Date(cohortPreviousStart.getTime()),
    status: 'active',
  });
  await db.insert(tables.payments).values({
    id: 'pay-refund-grace',
    enrollmentId: 'enr-refund-grace',
    amountCents: 990000,
    paidAt: new Date(cohortPreviousStart.getTime()),
  });

  // student-cert-loophole: v2 certificate already issued, still inside the
  // regular refund window.
  await db.insert(tables.enrollments).values({
    id: 'enr-cert-loophole',
    userId: 'student-cert-loophole',
    courseId: 'course-backend-advanced',
    cohortId: 'cohort-current',
    groupOrderId: null,
    purchasedAt: new Date(cohortCurrentStart.getTime()),
    status: 'active',
  });
  await db.insert(tables.payments).values({
    id: 'pay-cert-loophole',
    enrollmentId: 'enr-cert-loophole',
    amountCents: 990000,
    paidAt: new Date(cohortCurrentStart.getTime()),
  });
  for (const lid of backendLessons) {
    await db.insert(tables.lessonProgress).values({
      id: `lp-cert-loophole-${lid}`,
      enrollmentId: 'enr-cert-loophole',
      lessonId: lid,
      completedAt: new Date(now.getTime() - 2 * DAY),
    });
  }
  await db.insert(tables.certificates).values({
    id: 'cert-loophole',
    enrollmentId: 'enr-cert-loophole',
    issuedAt: new Date(now.getTime() - 2 * DAY),
    templateId: 'v2',
  });

  // group-acme-corp: 20 seats, inside the 30-day window, hasCertifiedSeat is
  // false, but seat #1 already holds a real v2 certificate.
  const groupPurchasedAt = new Date(now.getTime() - 5 * DAY);
  await db.insert(tables.groupOrders).values({
    id: 'group-acme-corp',
    companyName: 'Acme Corp',
    courseId: 'course-backend-advanced',
    seats: 20,
    discountPct: 15,
    purchasedAt: groupPurchasedAt,
    hasCertifiedSeat: false,
  });
  const seatPrice = Math.round(990000 * 0.85);
  for (let seat = 1; seat <= 20; seat++) {
    const n = String(seat).padStart(2, '0');
    await db.insert(tables.users).values({
      id: `student-acme-${n}`,
      email: `acme-${n}@school.test`,
      passwordHash: pass,
      role: 'student',
    });
    await db.insert(tables.enrollments).values({
      id: `enr-acme-${n}`,
      userId: `student-acme-${n}`,
      courseId: 'course-backend-advanced',
      cohortId: 'cohort-current',
      groupOrderId: 'group-acme-corp',
      purchasedAt: groupPurchasedAt,
      status: 'active',
    });
    await db.insert(tables.payments).values({
      id: `pay-acme-${n}`,
      enrollmentId: `enr-acme-${n}`,
      amountCents: seatPrice,
      paidAt: groupPurchasedAt,
    });
  }
  for (const lid of backendLessons) {
    await db.insert(tables.lessonProgress).values({
      id: `lp-acme-01-${lid}`,
      enrollmentId: 'enr-acme-01',
      lessonId: lid,
      completedAt: new Date(groupPurchasedAt.getTime() + DAY),
    });
  }
  await db.insert(tables.certificates).values({
    id: 'cert-acme-01',
    enrollmentId: 'enr-acme-01',
    issuedAt: new Date(groupPurchasedAt.getTime() + DAY),
    templateId: 'v2',
  });
}

export { id as makeSeedId };
