import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { eq } from 'drizzle-orm';
import { connectTestDb, type TestDbConnection } from '../testHarness';
import { tables } from '../client';
import { insertUser, insertCourse, insertEnrollment } from '../fixtures';

let conn: TestDbConnection;

beforeAll(async () => {
  conn = await connectTestDb();
});
afterAll(async () => {
  await conn.close();
});
beforeEach(async () => {
  await conn.begin();
});
afterEach(async () => {
  await conn.rollback();
});

describe('test harness', () => {
  it('exposes the canonical seed data', async () => {
    const admin = await conn.db
      .select()
      .from(tables.users)
      .where(eq(tables.users.id, 'admin-1'));
    expect(admin).toHaveLength(1);

    const group = await conn.db
      .select()
      .from(tables.groupOrders)
      .where(eq(tables.groupOrders.id, 'group-acme-corp'));
    expect(group).toHaveLength(1);
    expect(group[0].seats).toBe(20);
    expect(group[0].hasCertifiedSeat).toBe(false);
  });

  it('rolls back writes between tests (write side)', async () => {
    const user = await insertUser(conn.db, { id: 'harness-tmp-user' });
    const course = await insertCourse(conn.db, { authorId: user.id });
    await insertEnrollment(conn.db, { userId: user.id, courseId: course.id });
    const found = await conn.db
      .select()
      .from(tables.users)
      .where(eq(tables.users.id, 'harness-tmp-user'));
    expect(found).toHaveLength(1);
  });

  it('rolls back writes between tests (verify side)', async () => {
    const found = await conn.db
      .select()
      .from(tables.users)
      .where(eq(tables.users.id, 'harness-tmp-user'));
    expect(found).toHaveLength(0);
  });
});
