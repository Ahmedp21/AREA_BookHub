import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canRoleAccessPath,
  getBackendVenueType,
  getDashboardPathForRole,
  getHubAdminType,
  HUB_TYPES,
  normalizeHubType,
  ROLES,
} from '../roles.js';

test('hobby hub admins route only to the hobby hub console', () => {
  const account = {
    role: ROLES.HUB_ADMIN,
    hubAdminType: HUB_TYPES.HOBBY,
  };

  assert.equal(getDashboardPathForRole(account), '/hobby-hub-admin');
  assert.equal(canRoleAccessPath(account, '/hobby-hub-admin/schedules'), true);
  assert.equal(canRoleAccessPath(account, '/reading-space-admin'), false);
});

test('reading space admins route only to the reading space console', () => {
  const account = {
    role: ROLES.HUB_ADMIN,
    pendingVenueApplication: { hubType: HUB_TYPES.READING_SPACE },
  };

  assert.equal(getHubAdminType(account), HUB_TYPES.READING_SPACE);
  assert.equal(getDashboardPathForRole(account), '/reading-space-admin');
  assert.equal(canRoleAccessPath(account, '/reading-space-admin/reservations'), true);
  assert.equal(canRoleAccessPath(account, '/hobby-hub-admin'), false);
});

test('getBackendVenueType maps library, hobby hub, and reading space to backend values', () => {
  assert.equal(getBackendVenueType(ROLES.LIBRARY_ADMIN), 'Library');
  assert.equal(getBackendVenueType(ROLES.HUB_ADMIN, HUB_TYPES.HOBBY), 'hobby_hub');
  assert.equal(
    getBackendVenueType(ROLES.HUB_ADMIN, HUB_TYPES.READING_SPACE),
    'reading_space'
  );
  assert.equal(getBackendVenueType(ROLES.CLIENT), undefined);
  assert.equal(normalizeHubType('reading_space'), HUB_TYPES.READING_SPACE);
});
