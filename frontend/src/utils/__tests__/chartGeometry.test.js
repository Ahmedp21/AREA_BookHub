import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSmoothSvgPath } from '../chartGeometry.js';

test('buildSmoothSvgPath handles empty and single-point data', () => {
  assert.equal(buildSmoothSvgPath([]), '');
  assert.equal(buildSmoothSvgPath([{ x: 2, y: 3 }]), 'M 2 3');
});

test('buildSmoothSvgPath creates a cubic curve for multiple points', () => {
  assert.equal(
    buildSmoothSvgPath([
      { x: 0, y: 10 },
      { x: 10, y: 0 },
    ]),
    'M 0.00 10.00 C 1.67 8.33, 8.33 1.67, 10.00 0.00'
  );
});
