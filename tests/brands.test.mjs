import test from 'node:test';
import assert from 'node:assert/strict';
import { groupByBrand } from '../lib/brands.js';

test('agrupa por marca y suma inversión y utilidad', () => {
  const p = (name, brand) => ({ name, brand, stock: 2, cost: 10, price: 15 });
  const g = groupByBrand([p('B', 'Kohlberg'), p('C', ''), p('A', 'kohlberg')]);
  assert.deepEqual(g.map(x => [x.brand, x.cost, x.profit]), [['Kohlberg', 40, 20], ['Sin marca', 20, 10]]);
  assert.deepEqual(g[0].items.map(x => x.name), ['A', 'B']);
});
