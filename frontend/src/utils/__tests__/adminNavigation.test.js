import assert from 'node:assert/strict';
import test from 'node:test';
import { getAdminSectionFromPath } from '../adminNavigation.js';

test('getAdminSectionFromPath resolves the overview route', () => {
  assert.equal(getAdminSectionFromPath('/library-admin', '/library-admin'), 'overview');
  assert.equal(getAdminSectionFromPath('/library-admin/', '/library-admin'), 'overview');
});

test('getAdminSectionFromPath resolves nested admin sections', () => {
  assert.equal(
    getAdminSectionFromPath('/hobby-hub-admin/reservations/calendar', '/hobby-hub-admin'),
    'reservations'
  );
});

test('getAdminSectionFromPath supports a custom default section', () => {
  assert.equal(getAdminSectionFromPath('/admin', '/admin', 'dashboard'), 'dashboard');
});
