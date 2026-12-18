import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mapBookingConfirmationResponse,
  mapReadingSpacesResponse,
  toConfirmReadingSpaceBookingRequest,
} from '../readingSpacesAdapters.js';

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

test('toConfirmReadingSpaceBookingRequest includes normalized paymentMethod', () => {
  const payload = toConfirmReadingSpaceBookingRequest({
    listingId: 3,
    date: '2026-12-28',
    startHour: 10,
    durationHours: 2,
    readersCount: 1,
    paymentMethod: 'AREA Desk Cash',
  });

  assert.deepEqual(payload, {
    listingId: 3,
    date: '2026-12-28',
    startTime: '10:00:00',
    durationHours: 2,
    readersCount: 1,
    paymentMethod: 'AREA Desk Cash',
  });
});

test('mapBookingConfirmationResponse marks transactionRecorded only when orderId is returned', () => {
  const withoutOrder = mapBookingConfirmationResponse(
    {
      bookingId: 19,
      hubName: 'Readers Point',
      seatingType: 'Reading Space',
      date: '2026-12-28',
      startTime: '10:00:00',
      endTime: '12:00:00',
      totalPrice: 50,
    },
    {
      startHour: 10,
      durationHours: 2,
      readersCount: 1,
      locationName: 'Readers Point',
      spotName: 'Reading Space',
      paymentMethod: 'Card •• 4242',
    }
  );
  assert.equal(withoutOrder.id, '19');
  assert.equal(withoutOrder.orderId, '');
  assert.equal(withoutOrder.transactionRecorded, false);
  assert.equal(withoutOrder.paymentMethod, 'Card •• 4242');

  const withOrder = mapBookingConfirmationResponse(
    {
      bookingId: 20,
      orderId: 702,
      paymentMethod: 'AREA Desk Cash',
      hubName: 'Readers Point',
      seatingType: 'Reading Space',
      date: '2026-12-28',
      startTime: '10:00:00',
      endTime: '12:00:00',
      totalPrice: 50,
    },
    {
      startHour: 10,
      durationHours: 2,
      readersCount: 1,
      locationName: 'Readers Point',
      spotName: 'Reading Space',
      paymentMethod: 'Card •• 4242',
    }
  );
  assert.equal(withOrder.orderId, '702');
  assert.equal(withOrder.transactionRecorded, true);
  assert.equal(withOrder.paymentMethod, 'AREA Desk Cash');
});
