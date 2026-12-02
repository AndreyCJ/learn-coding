import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['student', 'author', 'admin'] }).notNull(),
});

export const courses = pgTable('courses', {
  id: text('id').primaryKey(),
  authorId: text('author_id')
    .notNull()
    .references(() => users.id),
  title: text('title').notNull(),
  tier: text('tier', { enum: ['basic', 'pro', 'team'] }).notNull(),
  priceCents: integer('price_cents').notNull(),
  isCohortBased: boolean('is_cohort_based').notNull().default(false),
  status: text('status', { enum: ['draft', 'published', 'archived'] })
    .notNull()
    .default('published'),
});

export const cohorts = pgTable('cohorts', {
  id: text('id').primaryKey(),
  courseId: text('course_id')
    .notNull()
    .references(() => courses.id),
  startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
  endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
  status: text('status', { enum: ['upcoming', 'active', 'finished'] }).notNull(),
});

export const lessons = pgTable('lessons', {
  id: text('id').primaryKey(),
  courseId: text('course_id')
    .notNull()
    .references(() => courses.id),
  position: integer('position').notNull(),
  title: text('title').notNull(),
});

export const groupOrders = pgTable('group_orders', {
  id: text('id').primaryKey(),
  companyName: text('company_name').notNull(),
  courseId: text('course_id')
    .notNull()
    .references(() => courses.id),
  seats: integer('seats').notNull(),
  discountPct: integer('discount_pct').notNull(),
  purchasedAt: timestamp('purchased_at', { withTimezone: true }).notNull(),
  hasCertifiedSeat: boolean('has_certified_seat').notNull().default(false),
});

export const enrollments = pgTable('enrollments', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  courseId: text('course_id')
    .notNull()
    .references(() => courses.id),
  cohortId: text('cohort_id').references(() => cohorts.id),
  groupOrderId: text('group_order_id').references(() => groupOrders.id),
  purchasedAt: timestamp('purchased_at', { withTimezone: true }).notNull(),
  status: text('status', { enum: ['active', 'refunded', 'completed'] })
    .notNull()
    .default('active'),
});

export const payments = pgTable('payments', {
  id: text('id').primaryKey(),
  enrollmentId: text('enrollment_id')
    .notNull()
    .references(() => enrollments.id),
  amountCents: integer('amount_cents').notNull(),
  paidAt: timestamp('paid_at', { withTimezone: true }).notNull(),
});

export const refundRequests = pgTable('refund_requests', {
  id: text('id').primaryKey(),
  paymentId: text('payment_id')
    .notNull()
    .references(() => payments.id),
  requestedAt: timestamp('requested_at', { withTimezone: true }).notNull(),
  status: text('status', { enum: ['pending', 'approved', 'denied'] }).notNull(),
  resolvedAt: timestamp('resolved_at', { withTimezone: true }),
});

export const legacyProgress = pgTable('legacy_progress', {
  id: text('id').primaryKey(),
  enrollmentId: text('enrollment_id')
    .notNull()
    .references(() => enrollments.id),
  lessonPosition: integer('lesson_position').notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }).notNull(),
});

export const lessonProgress = pgTable('lesson_progress', {
  id: text('id').primaryKey(),
  enrollmentId: text('enrollment_id')
    .notNull()
    .references(() => enrollments.id),
  lessonId: text('lesson_id')
    .notNull()
    .references(() => lessons.id),
  completedAt: timestamp('completed_at', { withTimezone: true }).notNull(),
});

export const certificates = pgTable('certificates', {
  id: text('id').primaryKey(),
  enrollmentId: text('enrollment_id')
    .notNull()
    .references(() => enrollments.id),
  issuedAt: timestamp('issued_at', { withTimezone: true }).notNull(),
  templateId: text('template_id', { enum: ['v1', 'v2', 'v3'] }).notNull(),
});
