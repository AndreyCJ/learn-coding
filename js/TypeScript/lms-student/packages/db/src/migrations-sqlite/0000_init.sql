CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL
);

CREATE TABLE IF NOT EXISTS courses (
  id text PRIMARY KEY,
  author_id text NOT NULL,
  title text NOT NULL,
  tier text NOT NULL,
  price_cents integer NOT NULL,
  is_cohort_based integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'published'
);

CREATE TABLE IF NOT EXISTS cohorts (
  id text PRIMARY KEY,
  course_id text NOT NULL,
  starts_at integer NOT NULL,
  ends_at integer NOT NULL,
  status text NOT NULL
);

CREATE TABLE IF NOT EXISTS lessons (
  id text PRIMARY KEY,
  course_id text NOT NULL,
  position integer NOT NULL,
  title text NOT NULL
);

CREATE TABLE IF NOT EXISTS group_orders (
  id text PRIMARY KEY,
  company_name text NOT NULL,
  course_id text NOT NULL,
  seats integer NOT NULL,
  discount_pct integer NOT NULL,
  purchased_at integer NOT NULL,
  has_certified_seat integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS enrollments (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  course_id text NOT NULL,
  cohort_id text,
  group_order_id text,
  purchased_at integer NOT NULL,
  status text NOT NULL DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS payments (
  id text PRIMARY KEY,
  enrollment_id text NOT NULL,
  amount_cents integer NOT NULL,
  paid_at integer NOT NULL
);

CREATE TABLE IF NOT EXISTS refund_requests (
  id text PRIMARY KEY,
  payment_id text NOT NULL,
  requested_at integer NOT NULL,
  status text NOT NULL,
  resolved_at integer
);

CREATE TABLE IF NOT EXISTS legacy_progress (
  id text PRIMARY KEY,
  enrollment_id text NOT NULL,
  lesson_position integer NOT NULL,
  completed_at integer NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  id text PRIMARY KEY,
  enrollment_id text NOT NULL,
  lesson_id text NOT NULL,
  completed_at integer NOT NULL
);

CREATE TABLE IF NOT EXISTS certificates (
  id text PRIMARY KEY,
  enrollment_id text NOT NULL,
  issued_at integer NOT NULL,
  template_id text NOT NULL
);
