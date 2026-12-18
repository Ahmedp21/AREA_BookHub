import test from 'node:test';
import assert from 'node:assert/strict';
import { toCompleteCartPaymentRequest } from '../clientLendingsAdapters.js';

test('toCompleteCartPaymentRequest maps Purchase and Rent items without client prices', () => {
  const payload = toCompleteCartPaymentRequest({
    paymentMethod: 'Card •• 4242',
    todayIso: '2026-12-18',
    cartItems: [
      {
        id: 'buy-101',
        kind: 'book-buy',
        listingId: 101,
        title: 'Clean Code',
        unitPrice: 39.99,
        quantity: 2,
      },
      {
        id: 'rent-202',
        kind: 'book-borrow',
        listingId: '202',
        title: 'Design Patterns',
        weeklyPrice: 8.5,
        startDate: '2026-12-18',
        endDate: '2027-01-01',
        total: 17,
      },
    ],
  });

  assert.deepEqual(payload, {
    paymentMethod: 'Card •• 4242',
    items: [
      {
        listedBookId: 101,
        type: 'Purchase',
        quantity: 2,
      },
      {
        listedBookId: 202,
        type: 'Rent',
        startDate: '2026-12-18',
        endDate: '2027-01-01',
      },
    ],
  });
});

test('toCompleteCartPaymentRequest rejects empty cart, missing paymentMethod, and past rental dates', () => {
  assert.throws(
    () => toCompleteCartPaymentRequest({ cartItems: [], paymentMethod: 'Card •• 4242' }),
    /no book purchase or rental items/i
  );

  assert.throws(
    () =>
      toCompleteCartPaymentRequest({
        cartItems: [{ kind: 'book-buy', listingId: 1, quantity: 1 }],
        paymentMethod: '   ',
      }),
    /payment method/i
  );

  assert.throws(
    () =>
      toCompleteCartPaymentRequest({
        paymentMethod: 'AREA Desk Cash',
        todayIso: '2026-12-18',
        cartItems: [
          {
            kind: 'book-borrow',
            listingId: 15,
            title: 'Refactoring',
            startDate: '2026-12-17',
            endDate: '2026-12-24',
          },
        ],
      }),
    /cannot be in the past/i
  );

  assert.throws(
    () =>
      toCompleteCartPaymentRequest({
        paymentMethod: 'AREA Desk Cash',
        todayIso: '2026-12-18',
        cartItems: [
          {
            kind: 'book-borrow',
            listingId: 15,
            title: 'Refactoring',
            startDate: '2026-12-20',
            endDate: '2026-12-20',
          },
        ],
      }),
    /must be after the start date/i
  );
});
