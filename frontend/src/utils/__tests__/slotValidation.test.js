import test from 'node:test';
import assert from 'node:assert/strict';
import { getPlacesFreeValidationError } from '../slotValidation.js';

test('getPlacesFreeValidationError rejects zero or negative values', () => {
  assert.ok(getPlacesFreeValidationError(0, 30));
  assert.ok(getPlacesFreeValidationError(-5, 30));
  assert.ok(getPlacesFreeValidationError('', 30));
});

test('getPlacesFreeValidationError rejects Places Free greater than Space Capacity', () => {
  const message = getPlacesFreeValidationError(31, 30);
  assert.match(message, /30/);
});

test('getPlacesFreeValidationError allows Places Free less than or equal to capacity', () => {
  assert.equal(getPlacesFreeValidationError(25, 30), '');
  assert.equal(getPlacesFreeValidationError(30, 30), '');
});
