import test from 'node:test';
import assert from 'node:assert/strict';
import { mapReadingSpacesResponse } from '../readingSpacesAdapters.js';

test('mapReadingSpacesResponse normalizes, deduplicates, and sorts backend AvailableDates', () => {
  const mapped = mapReadingSpacesResponse([
    {
      hubId: 3,
      hubName: 'Quiet Loft',
      openingHours: 'Daily 9:00 AM - 8:00 PM',
      pricePerHour: 25,
      capacity: 60,
      locations: ['Zamalek'],
      seatingOptions: [{ listingId: 3, type: 'Reading Space', availablePlaces: 60 }],
      availableDates: ['2026-12-28', '0001-01-01', '2026-12-21', '2026-12-28'],
    },
  ]);

  assert.equal(mapped.length, 1);
  assert.equal(mapped[0].hasAvailableDatesSchedule, true);
  assert.deepEqual(mapped[0].availableDates, ['2026-12-21', '2026-12-28']);
});
