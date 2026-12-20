import assert from 'node:assert/strict';
import test from 'node:test';
import { getBackendVenueType, HUB_TYPES, ROLES } from '../../config/roles.js';
import { buildRegisterPayload } from '../apiClient.js';

test('buildRegisterPayload sends locations array and valid venueType for Library, Hobby Hub, and Reading Space', () => {
  const libraryPayload = buildRegisterPayload({
    name: 'Nadia Farouk',
    email: 'library@example.com',
    phone: '01000000000',
    password: 'Password1',
    userType: ROLES.LIBRARY_ADMIN,
    venueName: 'Northgate Library',
    locations: ['Haram', ''],
    openingHours: '9:00 AM – 8:00 PM',
    venueType: getBackendVenueType(ROLES.LIBRARY_ADMIN),
    verificationNotes: 'verification',
  });

  assert.deepEqual(libraryPayload.locations, ['Haram']);
  assert.equal(libraryPayload.venueType, 'Library');
  assert.equal('address' in libraryPayload, false);

  const hobbyPayload = buildRegisterPayload({
    name: 'Omar Ali',
    email: 'hobby@example.com',
    phone: '01000000001',
    password: 'Password1',
    userType: ROLES.HUB_ADMIN,
    venueName: 'Linden Craft Hub',
    locations: ['Maadi', 'Zamalek'],
    openingHours: '10:00 AM – 9:00 PM',
    venueType: getBackendVenueType(ROLES.HUB_ADMIN, HUB_TYPES.HOBBY),
    verificationNotes: 'craft studio verification',
  });

  assert.deepEqual(hobbyPayload.locations, ['Maadi', 'Zamalek']);
  assert.equal(hobbyPayload.venueType, 'hobby_hub');

  const readingPayload = buildRegisterPayload({
    name: 'Rojan Admin',
    email: 'reading@example.com',
    phone: '01000000002',
    password: 'Password1',
    userType: ROLES.HUB_ADMIN,
    venueName: 'Rojan',
    address: 'Haram',
    openingHours: '9:00 AM – 8:00 PM',
    venueType: getBackendVenueType(ROLES.HUB_ADMIN, HUB_TYPES.READING_SPACE),
    verificationNotes: 'verification',
  });

  assert.deepEqual(readingPayload.locations, ['Haram']);
  assert.equal(readingPayload.venueType, 'reading_space');
});

test('buildRegisterPayload includes trimmed street and city for Reader and Admin signups', () => {
  const readerPayload = buildRegisterPayload({
    name: 'Clara Vance',
    email: 'clara@example.com',
    phone: '(555) 123-4567',
    street: '  123 Main St  ',
    city: '  Cairo ',
    password: 'Password1',
    userType: ROLES.CLIENT,
  });

  assert.equal(readerPayload.street, '123 Main St');
  assert.equal(readerPayload.city, 'Cairo');
});
