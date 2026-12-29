import test from 'node:test';
import assert from 'node:assert/strict';
import { inBoxes } from '../lib/boxes.js';

test('muestra el stock en cajas y unidades sueltas', () => {
  assert.equal(inBoxes(63, 12), '5 cajas + 3 uds.');
  assert.equal(inBoxes(12, 12), '1 caja');
  assert.equal(inBoxes(8, 12), '8 uds.');
  assert.equal(inBoxes(8, 0), '8 uds.');
});
