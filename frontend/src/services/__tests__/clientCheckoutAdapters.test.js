import assert from 'node:assert/strict';
import test from 'node:test';

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear(),
};
localStorage.setItem(
  'area_api_session_v1',
  JSON.stringify({ token: 'client-token', account: { email: 'client@example.com' } })
);

const { toClientCheckoutRequest, adaptClientCheckoutResponse } = await import(
  '../clientLendingsAdapters.js'
);
const { clientService } = await import('../clientService.js');

test('toClientCheckoutRequest maps buy and rental cart items with paymentMethod', () => {
  const payload = toClientCheckoutRequest({
    paymentMethod: 'Card •• 4242',
    cartItems: [
      {
        kind: 'book-buy',
        listingId: '14',
        title: 'Clean Craft',
        quantity: 2,
      },
      {
        kind: 'book-borrow',
        listingId: 22,
        title: 'Modern Watercolor Studies',
        startDate: '2026-12-18',
        endDate: '2027-01-01',
        weeks: 2,
      },
    ],
  });

  assert.deepEqual(payload, {
    paymentMethod: 'Card •• 4242',
    buyItems: [{ listedBookId: 14, quantity: 2 }],
    rentalItems: [
      {
        listedBookId: 22,
        startDate: '2026-12-18',
        endDate: '2027-01-01',
        weeks: 2,
      },
    ],
  });
});

test('toClientCheckoutRequest rejects missing or non-numeric listingId', () => {
  assert.throws(
    () =>
      toClientCheckoutRequest({
        paymentMethod: 'Card •• 4242',
        cartItems: [{ kind: 'book-borrow', listingId: 'LST-1', title: 'Fallback Book' }],
      }),
    /valid database listing ID/i
  );
});

test('adaptClientCheckoutResponse maps backend orders and rentals', () => {
  const adapted = adaptClientCheckoutResponse({
    orders: [
      {
        orderId: 501,
        paymentDate: '2026-12-18T10:30:00Z',
        paymentMethod: 'Card •• 4242',
        totalPrice: 10,
        itemCount: 1,
        status: 'Paid',
        canCancel: true,
        items: [],
      },
    ],
    rentals: [
      {
        rentId: 88,
        listedBookId: 22,
        bookTitle: 'Modern Watercolor Studies',
        author: 'Hannah Okafor',
        providerName: 'AREA Library',
        startDate: '2026-12-18',
        endDate: '2027-01-01',
        weeklyPrice: 5,
        totalPrice: 10,
        status: 'Active',
        canRenew: true,
      },
    ],
  });

  assert.equal(adapted.createdOrders.length, 1);
  assert.equal(adapted.createdOrders[0].orderId, '501');
  assert.equal(adapted.createdOrders[0].transaction.paymentMethod, 'Card •• 4242');
  assert.equal(adapted.createdRentals.length, 1);
  assert.equal(adapted.createdRentals[0].rentId, '88');
  assert.equal(adapted.createdRentals[0].title, 'Modern Watercolor Studies');
});

test('clientService.checkout calls POST /api/client/lendings/checkout and surfaces missing endpoint clearly', async () => {
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url, method: init.method, body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ message: 'Not Found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  await assert.rejects(
    () =>
      clientService.checkout({
        paymentMethod: 'Card •• 4242',
        cartItems: [
          {
            kind: 'book-borrow',
            listingId: 22,
            title: 'Modern Watercolor Studies',
            startDate: '2026-12-18',
            endDate: '2027-01-01',
            weeks: 2,
          },
        ],
      }),
    /POST \/api\/client\/lendings\/checkout/i
  );

  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'POST');
  assert.equal(requests[0].url, '/api/client/lendings/checkout');
  assert.equal(requests[0].body.paymentMethod, 'Card •• 4242');
});
