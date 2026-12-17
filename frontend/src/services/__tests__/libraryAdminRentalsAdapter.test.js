import assert from 'node:assert/strict';
import test from 'node:test';
import { mapRentalsOverview } from '../libraryAdminAdapters.js';

const rent = {
  rentId: 12,
  listingId: 4,
  bookTitle: 'Cosmos & Quiet Hours',
  borrowerId: 'client-1',
  borrowerName: 'Clara Vance',
  borrowerEmail: 'clara@example.com',
  startDate: '2026-12-18T00:00:00',
  endDate: '2026-12-25T00:00:00',
  weeklyRate: 5,
  totalPrice: 10,
  status: 'Pending',
};

test('mapRentalsOverview maps GET /api/library-admin/rentals response', () => {
  const mapped = mapRentalsOverview({ overdueCount: 1, rentals: [rent] });

  assert.equal(mapped.overdueCount, 1);
  assert.equal(mapped.rentals.length, 1);
  assert.deepEqual(mapped.rentals[0], {
    rentId: '12',
    listingId: '4',
    bookTitle: 'Cosmos & Quiet Hours',
    borrowerId: 'client-1',
    borrowerName: 'Clara Vance',
    borrowerEmail: 'clara@example.com',
    startDate: '2026-12-18',
    endDate: '2026-12-25',
    weeklyPrice: 5,
    totalPrice: 10,
    status: 'Pending',
  });
});

test('mapRentalsOverview accepts PascalCase and array payloads', () => {
  const pascal = mapRentalsOverview({
    OverdueCount: 0,
    Rentals: [
      {
        RentId: 3,
        ListingId: 9,
        BookTitle: 'Modern Watercolor Studies',
        BorrowerId: 'client-2',
        BorrowerName: 'Tomasz Kowalski',
        BorrowerEmail: 'tomasz@example.com',
        StartDate: '2026-12-20',
        EndDate: '2026-12-27',
        WeeklyRate: 4,
        TotalPrice: 4,
        Status: 'Active',
      },
    ],
  });
  assert.equal(pascal.rentals[0].rentId, '3');
  assert.equal(pascal.rentals[0].weeklyPrice, 4);

  const fromArray = mapRentalsOverview([rent]);
  assert.equal(fromArray.rentals.length, 1);
  assert.equal(fromArray.rentals[0].rentId, '12');
});
