import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterValidOpenIsoDates,
  getOpenDatesForListing,
  normalizeIsoDate,
  resolveListingIdForDate,
  toIsoDateString,
} from '../hobbySchedule.js';

test('normalizeIsoDate ignores SQL Server DateOnly default 0001-01-01', () => {
  assert.equal(normalizeIsoDate('0001-01-01'), '');
  assert.equal(normalizeIsoDate('2026-12-17T00:00:00'), '2026-12-17');
});

test('getOpenDatesForListing closes all unlisted dates when schedule metadata exists', () => {
  const today = new Date('2026-12-17T10:00:00');
  const open = getOpenDatesForListing(
    {
      listingId: '10',
      hasScheduleMetadata: true,
      scheduledDates: ['2026-12-17', '2026-12-20'],
    },
    { closedWeekdays: [] },
    { today }
  );

  assert.deepEqual(
    open.map((d) => toIsoDateString(d)),
    ['2026-12-17', '2026-12-20']
  );
});

test('getOpenDatesForListing returns no open dates when schedule metadata lists zero dates', () => {
  const today = new Date('2026-12-17T10:00:00');
  const open = getOpenDatesForListing(
    {
      listingId: '10',
      hasScheduleMetadata: true,
      scheduledDates: [],
    },
    { closedWeekdays: [] },
    { today }
  );

  assert.deepEqual(open, []);
});

test('getOpenDatesForListing keeps explicitly listed dates even on closed hub weekdays and drops past dates', () => {
  const today = new Date('2026-12-17T10:00:00');
  const open = getOpenDatesForListing(
    {
      listingId: '10',
      hasScheduleMetadata: true,
      scheduledDates: ['2026-12-16', '2026-12-17', '2026-12-25'],
    },
    { closedWeekdays: [5] }, // Friday normally closed, but Dec 25 is explicitly listed
    { today }
  );

  assert.deepEqual(
    open.map((d) => toIsoDateString(d)),
    ['2026-12-17', '2026-12-25']
  );
});

test('resolveListingIdForDate returns date-specific listing ID when grouped', () => {
  const listing = {
    listingId: '10',
    listingIdByDate: {
      '2026-12-17': '10',
      '2026-12-20': '15',
    },
  };
  assert.equal(resolveListingIdForDate(listing, '2026-12-20'), '15');
  assert.equal(resolveListingIdForDate(listing, '2026-12-18'), '10');
});

test('filterValidOpenIsoDates deduplicates, sorts, and drops closed weekdays or past dates', () => {
  assert.deepEqual(
    filterValidOpenIsoDates(
      ['2026-12-20', '2026-12-18', '2026-12-17', '2026-12-16', '2026-12-20', '0001-01-01'],
      [5],
      '2026-12-17'
    ),
    ['2026-12-17', '2026-12-20']
  );
});
