import type { DbClient } from '../client';
import { tables } from '../client';
import { makeId } from './ids';
import { insertCourse } from './insertCourse';

type GroupOrder = typeof tables.groupOrders.$inferInsert;

export async function insertGroupOrder(
  db: DbClient,
  overrides: Partial<GroupOrder> = {},
): Promise<GroupOrder> {
  let courseId = overrides.courseId;
  if (!courseId) {
    const course = await insertCourse(db, { tier: 'team' });
    courseId = course.id!;
  }
  const row: GroupOrder = {
    id: makeId('group-order'),
    companyName: 'Acme Inc',
    seats: 5,
    discountPct: 15,
    purchasedAt: new Date(),
    hasCertifiedSeat: false,
    ...overrides,
    courseId,
  };
  await db.insert(tables.groupOrders).values(row);
  return row;
}
