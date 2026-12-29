import test from 'node:test';
import assert from 'node:assert/strict';
import { stockMovement } from '../lib/movements.js';

test('movimiento de inventario reconstruye inicial y final del período', () => {
  const move = (day, qty, reason) => ({ productId: 1, qty, reason, date: `2026-12-${day}T12:00:00Z` });
  const [row] = stockMovement([{ id: 1, name: 'Coca-Cola', stock: 4 }],
    [move('10', 10, 'Compra #1'), move('11', -5, 'Venta'), move('20', -1, 'Venta')],
    new Date('2026-12-10T00:00:00Z'), d => d < '2026-12-15');
  assert.deepEqual([row.initial, row.bought, row.sold, row.final], [0, 10, 5, 5]);
});
