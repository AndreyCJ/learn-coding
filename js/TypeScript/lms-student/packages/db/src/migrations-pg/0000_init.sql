CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  role text NOT NULL CHECK (role IN ('student', 'author', 'admin'))
);

CREATE TABLE IF NOT EXISTS courses (
  id text PRIMARY KEY,
  author_id text NOT NULL REFERENCES users(id),
  title text NOT NULL,
  tier text NOT NULL CHECK (tier IN ('basic', 'pro', 'team')),
  price_cents integer NOT NULL,
  is_cohort_based boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived'))
);

CREATE TABLE IF NOT EXISTS cohorts (
  id text PRIMARY KEY,
  course_id text NOT NULL REFERENCES courses(id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('upcoming', 'active', 'finished'))
);

CREATE TABLE IF NOT EXISTS lessons (
  id text PRIMARY KEY,
  course_id text NOT NULL REFERENCES courses(id),
  position integer NOT NULL,
  title text NOT NULL
);

CREATE TABLE IF NOT EXISTS group_orders (
  id text PRIMARY KEY,
  company_name text NOT NULL,
  course_id text NOT NULL REFERENCES courses(id),
  seats integer NOT NULL,
  discount_pct integer NOT NULL,
  purchased_at timestamptz NOT NULL,
  has_certified_seat boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS enrollments (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id),
  course_id text NOT NULL REFERENCES courses(id),
  cohort_id text REFERENCES cohorts(id),
  group_order_id text REFERENCES group_orders(id),
  purchased_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'refunded', 'completed'))
);

CREATE TABLE IF NOT EXISTS payments (
  id text PRIMARY KEY,
  enrollment_id text NOT NULL REFERENCES enrollments(id),
  amount_cents integer NOT NULL,
  paid_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS refund_requests (
  id text PRIMARY KEY,
  payment_id text NOT NULL REFERENCES payments(id),
  requested_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('pending', 'approved', 'denied')),
  resolved_at timestamptz
);

CREATE TABLE IF NOT EXISTS legacy_progress (
  id text PRIMARY KEY,
  enrollment_id text NOT NULL REFERENCES enrollments(id),
  lesson_position integer NOT NULL,
  completed_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  id text PRIMARY KEY,
  enrollment_id text NOT NULL REFERENCES enrollments(id),
  lesson_id text NOT NULL REFERENCES lessons(id),
  completed_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS certificates (
  id text PRIMARY KEY,
  enrollment_id text NOT NULL REFERENCES enrollments(id),
  issued_at timestamptz NOT NULL,
  template_id text NOT NULL CHECK (template_id IN ('v1', 'v2', 'v3'))
);
