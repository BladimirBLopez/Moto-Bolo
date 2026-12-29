import test from 'node:test';
import assert from 'node:assert/strict';
import { replacementFund, accumulate } from '../lib/reserve.js';

test('fondo de reposición: ventas, devoluciones, compras y deuda', () => {
  const date = '2026-12-10T12:00:00-04:00';
  const f = replacementFund({
    sales: [{ id: 1, date, items: [{ productId: 1, qty: 3, cost: 70 }] }],
    returns: [{ saleId: 1, date, items: [{ productId: 1, qty: 1 }] }],
    purchases: [{ date, payment: 'QR', total: 50 }, { date, payment: 'Por pagar', total: 100 }],
    payments: [{ date, amount: 30 }]
  }, '2026-12-28');
  assert.deepEqual(f, { reserved: 140, restocked: 80, balance: 60, owed: 70 });
});

test('acumulado y promedio ignoran días futuros', () => {
  const day = (key, sales) => ({ key, sales, cost: 0, profit: sales, expenses: 0, net: sales });
  const r = accumulate([day('2026-12-01', 10), day('2026-12-02', 20), day('2026-12-03', 0)], '2026-12-02');
  assert.equal(r.rows[1].runningSales, 30);
  assert.equal(r.average.sales, 15);
});
