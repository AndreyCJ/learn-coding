import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull(),
});

export const courses = sqliteTable('courses', {
  id: text('id').primaryKey(),
  authorId: text('author_id').notNull(),
  title: text('title').notNull(),
  tier: text('tier').notNull(),
  priceCents: integer('price_cents').notNull(),
  isCohortBased: integer('is_cohort_based', { mode: 'boolean' })
    .notNull()
    .default(false),
  status: text('status').notNull().default('published'),
});

export const cohorts = sqliteTable('cohorts', {
  id: text('id').primaryKey(),
  courseId: text('course_id').notNull(),
  startsAt: integer('starts_at', { mode: 'timestamp_ms' }).notNull(),
  endsAt: integer('ends_at', { mode: 'timestamp_ms' }).notNull(),
  status: text('status').notNull(),
});

export const lessons = sqliteTable('lessons', {
  id: text('id').primaryKey(),
  courseId: text('course_id').notNull(),
  position: integer('position').notNull(),
  title: text('title').notNull(),
});

export const groupOrders = sqliteTable('group_orders', {
  id: text('id').primaryKey(),
  companyName: text('company_name').notNull(),
  courseId: text('course_id').notNull(),
  seats: integer('seats').notNull(),
  discountPct: integer('discount_pct').notNull(),
  purchasedAt: integer('purchased_at', { mode: 'timestamp_ms' }).notNull(),
  hasCertifiedSeat: integer('has_certified_seat', { mode: 'boolean' })
    .notNull()
    .default(false),
});

export const enrollments = sqliteTable('enrollments', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  courseId: text('course_id').notNull(),
  cohortId: text('cohort_id'),
  groupOrderId: text('group_order_id'),
  purchasedAt: integer('purchased_at', { mode: 'timestamp_ms' }).notNull(),
  status: text('status').notNull().default('active'),
});

export const payments = sqliteTable('payments', {
  id: text('id').primaryKey(),
  enrollmentId: text('enrollment_id').notNull(),
  amountCents: integer('amount_cents').notNull(),
  paidAt: integer('paid_at', { mode: 'timestamp_ms' }).notNull(),
});

export const refundRequests = sqliteTable('refund_requests', {
  id: text('id').primaryKey(),
  paymentId: text('payment_id').notNull(),
  requestedAt: integer('requested_at', { mode: 'timestamp_ms' }).notNull(),
  status: text('status').notNull(),
  resolvedAt: integer('resolved_at', { mode: 'timestamp_ms' }),
});

export const legacyProgress = sqliteTable('legacy_progress', {
  id: text('id').primaryKey(),
  enrollmentId: text('enrollment_id').notNull(),
  lessonPosition: integer('lesson_position').notNull(),
  completedAt: integer('completed_at', { mode: 'timestamp_ms' }).notNull(),
});

export const lessonProgress = sqliteTable('lesson_progress', {
  id: text('id').primaryKey(),
  enrollmentId: text('enrollment_id').notNull(),
  lessonId: text('lesson_id').notNull(),
  completedAt: integer('completed_at', { mode: 'timestamp_ms' }).notNull(),
});

export const certificates = sqliteTable('certificates', {
  id: text('id').primaryKey(),
  enrollmentId: text('enrollment_id').notNull(),
  issuedAt: integer('issued_at', { mode: 'timestamp_ms' }).notNull(),
  templateId: text('template_id').notNull(),
});
