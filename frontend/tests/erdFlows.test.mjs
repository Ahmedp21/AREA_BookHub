import assert from 'node:assert/strict';
import test, { beforeEach } from 'node:test';

// Minimal localStorage + window polyfill for Node service tests
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};
globalThis.window = {
  dispatchEvent: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
};
globalThis.CustomEvent = class CustomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
};

const { getTodayIso, offsetIso, setMockedClock } = await import('../src/utils/clock.js');
const { createUndoManager } = await import('../src/utils/undoQueue.js');
const {
  computeRentalNotices,
  getCatalogBooks,
  getSourcesForBook,
  resolveProtectedSoftCopy,
} = await import('../src/services/bookCatalogService.js');
const { hobbyService } = await import('../src/services/hobbyService.js');
const { sellService } = await import('../src/services/sellService.js');
const { accountService } = await import('../src/services/accountService.js');

beforeEach(() => {
  localStorage.clear();
  setMockedClock(null);
});

test('Physical sources list groups Listed_Books by Provider, sorts, hides URLs, and includes Private sellers', async () => {
  setMockedClock('2026-12-03T10:00:00Z');
  const catalog = getCatalogBooks();
  assert.ok(catalog.length >= 8);
  catalog.forEach((b) => {
    assert.equal(b.url, undefined, 'Public Book DTO must not expose Book.url');
  });

  // Publish a Private seller Listed_Book for book-botanical
  await sellService.createListing('clara@area.library', {
    bookId: 'book-botanical',
    title: 'The Botanical Sketchbook',
    author: 'Clara Lindholm',
    categoryName: 'Volumes',
    digitalOrPhysical: 'Physical',
    description: 'Gently read copy on oak shelf.',
    price: 9,
    quantity: 1,
    status: 'Available',
    rentCapability: true,
    rentPricePerWeek: 2,
  });

  const byPrice = getSourcesForBook('book-botanical', { sortBy: 'price' });
  assert.ok(byPrice.some((s) => s.providerType === 'Library'));
  assert.ok(byPrice.some((s) => s.providerName === 'Private seller'));
  assert.ok(byPrice.some((s) => !s.availableForBuy && s.disabledReason));
  assert.ok(byPrice[0].price <= byPrice[byPrice.length - 1].price);

  const byNearest = getSourcesForBook('book-botanical', { sortBy: 'nearest' });
  assert.ok(byNearest[0].distanceKm <= byNearest[byNearest.length - 1].distanceKm);
});

test('Guarded Soft Copy reader enforces active Rent dates, fires 2-day & expiry notices, and blocks expired URL resolution', async () => {
  setMockedClock('2026-12-03T10:00:00Z');
  const dash = await accountService.getAccountDashboard('clara@area.library');

  // Seeded digital rental LIB-DIG-5 ends in +2 days (2026-12-05)
  const noticesSoon = computeRentalNotices(dash.rentals, getTodayIso());
  const dueNotice = noticesSoon.find((n) => n.listingId === 'LIB-DIG-5');
  assert.ok(dueNotice);
  assert.equal(dueNotice.kind, 'due-soon');

  // Allowed while today <= endDate
  const activeAccess = resolveProtectedSoftCopy({
    listingId: 'LIB-DIG-5',
    clientEmail: 'clara@area.library',
    orders: dash.orders,
    rentals: dash.rentals,
    todayIso: getTodayIso(),
  });
  assert.equal(activeAccess.allowed, true);
  assert.ok(activeAccess.url);

  // Advance mocked clock past endDate (2026-12-06)
  setMockedClock('2026-12-06T10:00:00Z');
  const expiredNotices = computeRentalNotices(dash.rentals, getTodayIso());
  const exp = expiredNotices.find((n) => n.listingId === 'LIB-DIG-5');
  assert.equal(exp.kind, 'expired');

  const revokedAccess = resolveProtectedSoftCopy({
    listingId: 'LIB-DIG-5',
    clientEmail: 'clara@area.library',
    orders: dash.orders,
    rentals: dash.rentals,
    todayIso: getTodayIso(),
  });
  assert.equal(revokedAccess.allowed, false);
  assert.equal(revokedAccess.reason, 'expired');
  assert.equal(revokedAccess.url, null);

  // Purchased digital listing LIB-DIG-3 remains unlocked regardless of clock
  const purchasedAccess = resolveProtectedSoftCopy({
    listingId: 'LIB-DIG-3',
    clientEmail: 'clara@area.library',
    orders: dash.orders,
    rentals: dash.rentals,
    todayIso: getTodayIso(),
  });
  assert.equal(purchasedAccess.allowed, true);
  assert.equal(purchasedAccess.accessType, 'purchased');
});

test('Deferred-commit Undo restores before timer commit and flushes immediately on flushAll()', async () => {
  const manager = createUndoManager({ defaultDelayMs: 5000 });
  let committed = 0;

  manager.schedule({
    key: 'booking:BK-1',
    label: 'Booking cancelled',
    commit: () => {
      committed += 1;
    },
  });
  assert.equal(manager.isPending('booking:BK-1'), true);
  assert.equal(committed, 0);

  // Undo stops commit
  assert.equal(manager.undo('booking:BK-1'), true);
  assert.equal(manager.isPending('booking:BK-1'), false);
  assert.equal(committed, 0);

  // Schedule another and flushAll() (simulates signOut/beforeunload)
  manager.schedule({
    key: 'booking:BK-2',
    label: 'Booking 2 cancelled',
    commit: () => {
      committed += 1;
    },
  });
  await manager.flushAll();
  assert.equal(committed, 1);
  assert.equal(manager.isPending('booking:BK-2'), false);
});

test('Hobby_Booking deducts Available_Places & Available_Equipment and deletion restores them without a Booking status column', async () => {
  setMockedClock('2026-12-03T10:00:00Z');
  const date = offsetIso(4);

  const beforeSnap = await hobbyService.getAvailabilitySnapshot({
    listingId: 'LB-301',
    date: date,
    startHour: 10,
    durationHours: 2,
  });

  const created = await hobbyService.createHobbyBooking('clara@area.library', {
    listingId: 'LB-301',
    date: date,
    startHour: 10,
    durationHours: 2,
    bookedPlaces: 2,
    equipmentSelections: [{ availableEquipmentId: 'AE-101', bookedQuantity: 2 }],
  });
  assert.equal(created.bookingSubtype, 'Hobby_Booking');
  assert.equal('status' in created, false);

  const duringSnap = await hobbyService.getAvailabilitySnapshot({
    listingId: 'LB-301',
    date: date,
    startHour: 10,
    durationHours: 2,
  });
  assert.equal(duringSnap.remainingPlaces, beforeSnap.remainingPlaces - 2);
  const eqDuring = duringSnap.equipment.find((e) => e.availableEquipmentId === 'AE-101');
  const eqBefore = beforeSnap.equipment.find((e) => e.availableEquipmentId === 'AE-101');
  assert.equal(eqDuring.remainingQuantity, eqBefore.remainingQuantity - 2);

  await hobbyService.deleteHobbyBooking('clara@area.library', created.bookingId);
  const afterSnap = await hobbyService.getAvailabilitySnapshot({
    listingId: 'LB-301',
    date: date,
    startHour: 10,
    durationHours: 2,
  });
  assert.equal(afterSnap.remainingPlaces, beforeSnap.remainingPlaces);
});

test('Rent Renewal creates a NEW Rent row (composite key) + NEW Order + NEW Transaction, extends soft copy, and detects conflicts', async () => {
  setMockedClock('2026-12-03T10:00:00Z');
  const dash = await accountService.getAccountDashboard('clara@area.library');

  // 1) Renewal succeeds for active LIB-DIG-5
  const digRent = dash.rentals.find((r) => r.listingId === 'LIB-DIG-5');
  const initialCount = dash.rentals.length;
  const res = await accountService.renewRent('clara@area.library', digRent.rentKey, {
    weeks: 1,
    paymentMethod: 'Card •• 4242',
  });
  assert.equal(res.rentals.length, initialCount + 1);
  assert.equal(res.newRent.startDate, digRent.endDate);
  assert.equal(res.newOrder.itemCount, 1);
  assert.equal(res.newOrder.transaction.totalPrice, res.newRent.totalPrice);

  // Verify old endDate + 2 days stays unlocked seamlessly!
  setMockedClock('2026-12-07T10:00:00Z');
  const extendedAccess = resolveProtectedSoftCopy({
    listingId: 'LIB-DIG-5',
    clientEmail: 'clara@area.library',
    orders: res.orders,
    rentals: res.rentals,
    todayIso: getTodayIso(),
  });
  assert.equal(extendedAccess.allowed, true);

  // 2) Conflict check blocks renewal when Tomasz reserved LIB-RIV-8
  setMockedClock('2026-12-03T10:00:00Z');
  const conflictRent = dash.rentals.find((r) => r.listingId === 'LIB-RIV-8');
  const blockedConflict = accountService.checkRenewalEligibility(
    'clara@area.library',
    conflictRent.rentKey,
    1
  );
  assert.equal(blockedConflict.eligible, false);
  assert.equal(blockedConflict.reason, 'reserved-conflict');

  // 3) Expired check blocks renewal for LIB-OAK-4
  const expiredRent = dash.rentals.find((r) => r.listingId === 'LIB-OAK-4');
  const blockedExpired = accountService.checkRenewalEligibility(
    'clara@area.library',
    expiredRent.rentKey,
    1
  );
  assert.equal(blockedExpired.eligible, false);
  assert.equal(blockedExpired.reason, 'expired');
});
