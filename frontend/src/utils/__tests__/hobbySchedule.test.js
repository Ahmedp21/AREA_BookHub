import test from 'node:test';
import assert from 'node:assert/strict';
import {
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

test('getOpenDatesForListing excludes past listed dates and closed hub weekdays', () => {
  const today = new Date('2026-12-17T10:00:00');
  const open = getOpenDatesForListing(
    {
      listingId: '10',
      source: 'api',
      scheduledDates: ['2026-12-16', '2026-12-17', '2026-12-18'],
    },
    { closedWeekdays: [5] }, // Friday closed
    { today }
  );

  assert.deepEqual(
    open.map((d) => toIsoDateString(d)),
    ['2026-12-17']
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
