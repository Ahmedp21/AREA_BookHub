import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  canCancelBooking,
  getBookingCancellationMessage,
} from '../bookingCancellation.js';

describe('booking cancellation window', () => {
  const now = new Date(2026, 0, 1, 10);

  it('allows cancellation when the booking starts more than 72 hours away', () => {
    assert.equal(canCancelBooking('2026-01-04', 11, now), true);
  });

  it('disallows cancellation at or within 72 hours of the booking start', () => {
    assert.equal(canCancelBooking('2026-01-04', 10, now), false);
    assert.equal(canCancelBooking('2026-01-04', 9, now), false);
  });

  it('disallows cancellation when the booking date or start hour is invalid', () => {
    assert.equal(canCancelBooking('not-a-date', 11, now), false);
    assert.equal(canCancelBooking('2026-01-04', undefined, now), false);
  });

  it('explains that a reservation in the past cannot be cancelled', () => {
    assert.equal(
      getBookingCancellationMessage('2025-12-31', 11, now),
      'This reservation has already passed and can no longer be cancelled.'
    );
    assert.equal(
      getBookingCancellationMessage('2026-01-01', 9, now),
      'This reservation has already passed and can no longer be cancelled.'
    );
  });
});
