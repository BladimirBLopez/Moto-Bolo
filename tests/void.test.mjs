import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('anular gasto y compra devuelve caja, stock y costo, y guarda el historial', async () => {
  const db = new PGlite();
  const files = (await readdir('db')).filter(f => /^0\d\d_/.test(f)).sort();
  for (const f of ['schema.sql', ...files]) await db.exec(await readFile('db/' + f, 'utf8'));
  const run = (fn, a) => db.query(`SELECT ${fn}($1::jsonb)`, [JSON.stringify(a)]);
  const one = async q => (await db.query(q)).rows[0];
  const apply = a => run('mb_reporting_apply', a);
  await apply({ type: 'product', product: { name: 'Vino', category: 'Vinos', size: '750', cost: 70, price: 100, stock: 10, min: 2 } });
  await apply({ type: 'supplier', name: 'Prov' });
  await apply({ type: 'cash', initial: 500 });
  await apply({ type: 'expense', description: 'Luz', category: 'Fijo', amount: 50, payment: 'Efectivo' });
  await apply({ type: 'purchase', supplierId: 1, reference: 'A', payment: 'Efectivo', items: [{ productId: 1, qty: 10, cost: 90 }] });
  await run('mb_void', { kind: 'expense', id: 1, reason: 'Error' });
  await run('mb_void', { kind: 'purchase', id: 1, reason: 'Error' });
  const p = await one('SELECT stock, cost::float8 AS cost FROM mb_products');
  assert.deepEqual(p, { stock: 10, cost: 70 });
  assert.equal((await one("SELECT count(*)::int AS n FROM mb_cash_movements WHERE reason ~ '^(Gasto|Compra) #'")).n, 0);
  assert.equal((await one('SELECT count(*)::int AS n FROM mb_voids')).n, 2);
  await apply({ type: 'purchase', supplierId: 1, reference: 'B', payment: 'QR', items: [{ productId: 1, qty: 5, cost: 70 }] });
  await apply({ type: 'sale', payment: 'QR', items: [{ productId: 1, qty: 12 }] });
  await assert.rejects(run('mb_void', { kind: 'purchase', id: 2, reason: 'Error' }), /Ya se vendió/);
});
