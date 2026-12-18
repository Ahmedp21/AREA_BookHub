import assert from 'node:assert/strict';
import test from 'node:test';

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear(),
};

const { hobbyService } = await import('../hobbyService.js');

function getFutureDateIso(offsetDays) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

test('getListingAvailableDates closes dates where backend returns 500 Listing not found and binds slots', async () => {
  const openIso = getFutureDateIso(16);

  globalThis.fetch = async (url, init = {}) => {
    if (url === '/api/HobbyHub') {
      return new Response(
        JSON.stringify({
          categories: [{ categoryId: 1, name: 'Studio' }],
          hubs: [
            {
              hubId: 2,
              hubName: 'Craft House Studio',
              location: 'New Cairo, Fifth Settlement',
              openingHours: 'Daily 10:00 AM - 09:00 PM',
              categoryIds: [1],
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url === '/api/HobbyHub/2/rooms') {
      return new Response(
        JSON.stringify([
          {
            listingId: 5,
            hubId: 2,
            roomName: 'Multipurpose Studio',
            type: 'Studio Room',
            capacity: 10,
            pricePerHour: 160,
            availablePlaces: 10,
          },
        ]),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (url === '/api/HobbyHub/2/equipments') {
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (url === '/api/HobbyHub/rooms/available-slots') {
      const body = JSON.parse(init.body);
      if (body.date === openIso) {
        return new Response(
          JSON.stringify({
            listingId: 5,
            date: openIso,
            slots: [
              { startTime: '10:00:00', endTime: '11:00:00', availablePlaces: 10 },
              { startTime: '11:00:00', endTime: '12:00:00', availablePlaces: 0 },
              { startTime: '12:00:00', endTime: '13:00:00', availablePlaces: 10 },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(JSON.stringify({ message: 'Listing not found.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    throw new Error(`Unexpected request: ${url}`);
  };

  await hobbyService.loadCatalog();
  const availableDates = await hobbyService.getListingAvailableDates('5');
  assert.equal(availableDates.length, 1);
  const actualIso = [
    availableDates[0].getFullYear(),
    String(availableDates[0].getMonth() + 1).padStart(2, '0'),
    String(availableDates[0].getDate()).padStart(2, '0'),
  ].join('-');
  assert.equal(actualIso, openIso);

  const snapshot = await hobbyService.getAvailabilitySnapshot({
    listingId: '5',
    date: openIso,
    startHour: 10,
    durationHours: 1,
  });
  assert.equal(snapshot.isClosed, false);
  assert.deepEqual(snapshot.slotHours, [10, 11, 12]);
  assert.deepEqual(snapshot.fullHours, [11]);
});
