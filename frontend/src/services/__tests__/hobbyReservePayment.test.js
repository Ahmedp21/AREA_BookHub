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

const { hobbyService } = await import('../hobbyService.js');

test('hobbyService.createHobbyBooking forwards paymentMethod to POST /api/HobbyHub/rooms/reserve', async () => {
  const requests = [];
  globalThis.fetch = async (url, init = {}) => {
    const method = init.method || 'GET';
    requests.push({
      url,
      method,
      body: init.body ? JSON.parse(init.body) : null,
    });

    if (url === '/api/HobbyHub') {
      return new Response(
        JSON.stringify({
          categories: [{ categoryId: 1, name: 'Pottery' }],
          hubs: [
            {
              hubId: 4,
              hubName: 'Hobbies',
              location: 'Maadi',
              openingHours: 'Daily 10:00 AM - 10:00 PM',
              categoryIds: [1],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url === '/api/HobbyHub/4/rooms') {
      return new Response(
        JSON.stringify([
          {
            listingId: 10,
            hubId: 4,
            roomName: 'Pottery Room',
            type: 'Studio Room',
            capacity: 40,
            pricePerHour: 300,
            availableDates: ['2026-12-25'],
            isClosed: false,
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url === '/api/HobbyHub/4/equipments') {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url === '/api/HobbyHub/rooms/reserve') {
      return new Response(
        JSON.stringify({
          message: 'Reservation made successfully.',
          bookingId: 91,
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } }
      );
    }

    throw new Error(`Unexpected URL in test: ${url}`);
  };

  await hobbyService.loadCatalog();
  const created = await hobbyService.createHobbyBooking('client@example.com', {
    listingId: 10,
    date: '2026-12-25',
    startHour: 12,
    durationHours: 2,
    bookedPlaces: 40,
    equipmentSelections: [],
    paymentMethod: 'AREA Desk Cash',
  });

  const reserveCall = requests.find((r) => r.url === '/api/HobbyHub/rooms/reserve');
  assert.ok(reserveCall);
  assert.equal(reserveCall.method, 'POST');
  assert.equal(reserveCall.body.paymentMethod, 'AREA Desk Cash');
  assert.equal(created.bookingId, '91');
  assert.equal(created.paymentMethod, 'AREA Desk Cash');
  assert.equal(created.transactionRecorded, false);
});
