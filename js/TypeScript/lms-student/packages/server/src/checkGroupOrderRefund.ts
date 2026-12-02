import { eq } from 'drizzle-orm';
import { tables, type DbClient } from '@lms/db';

const GROUP_REFUND_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export async function checkGroupOrderRefund(
  db: DbClient,
  groupOrderId: string,
  now: Date,
): Promise<{ eligible: boolean; reason?: string }> {
  const rows = await db
    .select()
    .from(tables.groupOrders)
    .where(eq(tables.groupOrders.id, groupOrderId));
  const groupOrder = rows[0];
  if (!groupOrder) {
    return { eligible: false, reason: 'group_order_not_found' };
  }

  if (groupOrder.hasCertifiedSeat === true) {
    return { eligible: false, reason: 'seat_already_certified' };
  }

  const windowEndMs =
    new Date(groupOrder.purchasedAt).getTime() + GROUP_REFUND_WINDOW_MS;
  if (now.getTime() > windowEndMs) {
    return { eligible: false, reason: 'window_expired' };
  }

  // All-or-nothing: the caller refunds every seat of the order at once.
  return { eligible: true };
}
