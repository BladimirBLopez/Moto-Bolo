import test from 'node:test';
import assert from 'node:assert/strict';
import { cashierAction } from '../lib/cashier.js';

test('el cajero solo vende y abre o cierra caja', () => {
  const requestId = 'x';
  for (const type of ['void', 'product', 'expense', 'userSave', 'cash']) assert.equal(cashierAction({ type, requestId }), null);
  const sale = cashierAction({ type: 'sale', payment: 'QR', requestId, employeeId: 9, items: [{ productId: 1, qty: 2, price: 1 }] });
  assert.deepEqual(sale, { type: 'sale', payment: 'QR', items: [{ productId: 1, qty: 2 }], requestId });
  assert.equal(cashierAction({ type: 'close', counted: -1, requestId }), null);
});
