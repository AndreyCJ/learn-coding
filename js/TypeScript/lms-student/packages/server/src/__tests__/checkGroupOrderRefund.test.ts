import { describe, it, expect } from 'vitest';
import { insertCourse, insertGroupOrder } from '@lms/db';
import { checkGroupOrderRefund } from '../checkGroupOrderRefund';
import { testDb } from './setupTestDb';

const DAY = 24 * 3600 * 1000;

describe('checkGroupOrderRefund', () => {
  it('allows a refund inside the 30-day window when no seat is certified', async () => {
    const course = await insertCourse(testDb, { tier: 'team' });
    const order = await insertGroupOrder(testDb, {
      courseId: course.id,
      purchasedAt: new Date(Date.now() - 10 * DAY),
      hasCertifiedSeat: false,
    });

    const result = await checkGroupOrderRefund(testDb, order.id!, new Date());

    expect(result).toEqual({ eligible: true });
  });

  it('allows a refund right up to the edge of the window', async () => {
    const course = await insertCourse(testDb, { tier: 'team' });
    const order = await insertGroupOrder(testDb, {
      courseId: course.id,
      purchasedAt: new Date(Date.now() - 29 * DAY),
      hasCertifiedSeat: false,
    });

    const result = await checkGroupOrderRefund(testDb, order.id!, new Date());

    expect(result).toEqual({ eligible: true });
  });

  it('denies a refund after the 30-day window', async () => {
    const course = await insertCourse(testDb, { tier: 'team' });
    const order = await insertGroupOrder(testDb, {
      courseId: course.id,
      purchasedAt: new Date(Date.now() - 31 * DAY),
      hasCertifiedSeat: false,
    });

    const result = await checkGroupOrderRefund(testDb, order.id!, new Date());

    expect(result).toEqual({ eligible: false, reason: 'window_expired' });
  });

  it('denies a refund when the order is marked as having a certified seat', async () => {
    const course = await insertCourse(testDb, { tier: 'team' });
    const order = await insertGroupOrder(testDb, {
      courseId: course.id,
      purchasedAt: new Date(Date.now() - 10 * DAY),
      hasCertifiedSeat: true,
    });

    const result = await checkGroupOrderRefund(testDb, order.id!, new Date());

    expect(result).toEqual({
      eligible: false,
      reason: 'seat_already_certified',
    });
  });

  it('reports a missing group order', async () => {
    const result = await checkGroupOrderRefund(
      testDb,
      'no-such-group-order',
      new Date(),
    );

    expect(result).toEqual({
      eligible: false,
      reason: 'group_order_not_found',
    });
  });
});
