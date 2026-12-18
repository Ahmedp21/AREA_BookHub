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

const { clientService } = await import('../clientService.js');

test('cancelReadingSpaceBooking calls the client reading-space cancel PATCH endpoint', async () => {
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url, method: init.method, headers: init.headers });
    return new Response(
      JSON.stringify({ message: 'Booking cancelled successfully.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  await clientService.cancelReadingSpaceBooking('42');

  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'PATCH');
  assert.equal(
    requests[0].url,
    '/api/ClientAccount/bookings/reading-space/42/cancel'
  );
  assert.equal(requests[0].headers.Authorization, 'Bearer client-token');
});

test('rescheduleReadingSpaceBooking calls the client reading-space reschedule PATCH endpoint', async () => {
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({
      url,
      method: init.method,
      headers: init.headers,
      body: JSON.parse(init.body),
    });
    return new Response(
      JSON.stringify({ message: 'Booking rescheduled successfully.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  await clientService.rescheduleReadingSpaceBooking('42', {
    newDate: '2026-12-25',
    newStartTime: '14:00:00',
    durationHours: 2,
    readersCount: 3,
  });

  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'PATCH');
  assert.equal(
    requests[0].url,
    '/api/ClientAccount/bookings/reading-space/42/reschedule'
  );
  assert.deepEqual(requests[0].body, {
    newDate: '2026-12-25',
    newStartTime: '14:00:00',
    durationHours: 2,
    readersCount: 3,
  });
});
