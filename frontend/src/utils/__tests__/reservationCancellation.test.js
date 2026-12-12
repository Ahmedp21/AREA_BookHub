import assert from 'node:assert/strict';
import test from 'node:test';
import { canCancelBooking } from '../reservationCancellation.js';

test('cancellation is allowed at exactly 72 hours before the reservation', () => {
  const start = new Date(2026, 11, 20, 12);
  const booking = { Date: '2026-12-20', Start_Time: '12:00' };
  const now = new Date(start.getTime() - 72 * 60 * 60 * 1000);

  assert.equal(canCancelBooking(booking, now), true);
});

test('cancellation is blocked when fewer than 72 hours remain', () => {
  const start = new Date(2026, 11, 20, 12);
  const booking = { Date: '2026-12-20', Start_Time: '12:00' };
  const now = new Date(start.getTime() - 72 * 60 * 60 * 1000 + 1);

  assert.equal(canCancelBooking(booking, now), false);
});

test('cancellation is blocked for invalid or missing reservation times', () => {
  assert.equal(canCancelBooking({ Date: 'invalid', Start_Time: '12:00' }), false);
  assert.equal(canCancelBooking({ Date: '2026-12-20' }), false);
});
