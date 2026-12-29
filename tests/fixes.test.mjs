import test from 'node:test';
import assert from 'node:assert/strict';
import { replacementFund } from '../lib/reserve.js';
import { replenishment } from '../lib/business.js';

test('la inversión nueva y sus pagos no descuentan del fondo', () => {
  const date = '2026-12-10T12:00:00-04:00';
  const f = replacementFund({
    sales: [{ id: 1, date, items: [{ productId: 1, qty: 4, cost: 70 }] }],
    purchases: [{ id: 1, date, payment: 'QR', total: 140 }, { id: 2, date, payment: 'QR', total: 700, investment: true },
      { id: 3, date, payment: 'Por pagar', total: 300, investment: true }],
    payments: [{ purchaseId: 3, date, amount: 100 }]
  }, '2026-12-28');
  assert.equal(f.balance, 140);
  assert.equal(f.owed, 200);
});

test('la sugerencia de compra usa la meta, igual que las alertas', () => {
  const sales = [{ date: new Date(), items: [{ productId: 1, qty: 100 }] }];
  assert.equal(replenishment([{ id: 1, stock: 2, min: 5, target: 6 }], sales)[0].suggested, 4);
});
