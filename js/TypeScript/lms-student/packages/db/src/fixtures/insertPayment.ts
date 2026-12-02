import type { DbClient } from '../client';
import { tables } from '../client';
import { makeId } from './ids';
import { insertEnrollment } from './insertEnrollment';

type Payment = typeof tables.payments.$inferInsert;

export async function insertPayment(
  db: DbClient,
  overrides: Partial<Payment> = {},
): Promise<Payment> {
  let enrollmentId = overrides.enrollmentId;
  if (!enrollmentId) {
    const enrollment = await insertEnrollment(db);
    enrollmentId = enrollment.id!;
  }
  const row: Payment = {
    id: makeId('payment'),
    amountCents: 490000,
    paidAt: new Date(),
    ...overrides,
    enrollmentId,
  };
  await db.insert(tables.payments).values(row);
  return row;
}
