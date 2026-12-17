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

test('cancelReadingSpaceBooking calls the reservation cancel PATCH endpoint', async () => {
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url, method: init.method, headers: init.headers });
    return new Response(
      JSON.stringify({ message: 'Reservation cancelled successfully.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  await clientService.cancelReadingSpaceBooking('42');

  assert.equal(requests.length, 1);
  assert.equal(requests[0].method, 'PATCH');
  assert.equal(
    requests[0].url,
    '/api/ReadingSpaceAdmin/reservations/42/cancel'
  );
  assert.equal(requests[0].headers.Authorization, 'Bearer client-token');
});
