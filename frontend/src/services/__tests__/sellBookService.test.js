import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';

const store = new Map();
globalThis.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
  removeItem: (key) => store.delete(key),
  clear: () => store.clear(),
};

const { sellBookService } = await import('../sellBookService.js');
const { adaptClientListingsResponse } = await import(
  '../clientListingsAdapters.js'
);

const listingForm = {
  title: 'Test Book',
  author: 'Test Author',
  categoryName: 'Fiction',
  digitalOrPhysical: 'Physical',
  description: 'A test copy.',
  price: 12,
  quantity: 2,
  status: 'Active',
  rentCapability: false,
  rentPricePerWeek: 0,
  url: '',
};

beforeEach(() => {
  store.clear();
  localStorage.setItem(
    'area_api_session_v1',
    JSON.stringify({ token: 'test-token', account: { email: 'client@example.com' } })
  );
});

test('publish adds a new listing with POST /api/sell-book/published', async () => {
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ url, method: init.method, body: JSON.parse(init.body) });
    return new Response(
      JSON.stringify({ message: 'Book listed successfully.', listedBookId: 42 }),
      { status: 201, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const created = await sellBookService.publish(listingForm);

  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, '/api/sell-book/published');
  assert.equal(requests[0].method, 'POST');
  assert.equal(requests[0].body.status, 'Active');
  assert.equal(requests[0].body.salePrice, 12);
  assert.equal(created.listingId, '42');
  assert.equal(created.status, 'Active');
});

test('update persists all four statuses exactly through PUT', async () => {
  const requests = [];
  globalThis.fetch = async (url, init) => {
    requests.push({
      url,
      method: init.method,
      body: init.body ? JSON.parse(init.body) : null,
    });
    return new Response(
      JSON.stringify({ message: 'Listing updated successfully.' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  await sellBookService.update(42, { ...listingForm, status: 'Active' });
  await sellBookService.update(42, { ...listingForm, status: 'Out of Stock' });
  await sellBookService.update(42, { ...listingForm, status: 'Paused' });
  await sellBookService.update(42, { ...listingForm, status: 'Unlisted' });

  const puts = requests.filter((request) => request.method === 'PUT');
  assert.deepEqual(
    puts.map((request) => request.body.status),
    ['Active', 'Out of Stock', 'Paused', 'Unlisted']
  );
  puts.forEach((request) => {
    assert.equal(request.url, '/api/ClientAccount/listed-books/42');
  });

  const patches = requests.filter((request) => request.method === 'PATCH');
  assert.deepEqual(
    patches.map((request) => request.url),
    [
      '/api/ClientAccount/my-listings/42/status?status=Active',
      '/api/ClientAccount/my-listings/42/status?status=Unlisted',
    ]
  );
});

test('listing adapter shows raw status and fills category from public books', () => {
  const adapted = adaptClientListingsResponse(
    {
      availableListings: 1,
      copiesInStock: 2,
      rentableListings: 0,
      listings: [
        {
          listedBookId: 42,
          title: 'Test Book',
          author: 'Test Author',
          description: 'A test copy.',
          format: 'Physical',
          status: 'Available',
          quantity: 2,
          price: 12,
          rentCapability: false,
          rentPricePerWeek: 0,
        },
      ],
    },
    [
      {
        bookId: 9,
        title: 'Test Book',
        author: 'Test Author',
        categories: ['Novels'],
        listings: [{ listedBookId: 42, status: 'Paused' }],
      },
    ]
  );

  assert.equal(adapted.listings[0].status, 'Paused');
  assert.equal(adapted.listings[0].categoryName, 'Novels');
});
