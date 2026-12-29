import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('abrir la caja inicia el turno; solo su dueño vende; cerrarla lo termina', async () => {
  const db = new PGlite();
  const files = (await readdir('db')).filter(f => /^0\d\d_/.test(f)).sort();
  for (const f of ['schema.sql', ...files]) await db.exec(await readFile('db/' + f, 'utf8'));
  const rows = async q => (await db.query(q)).rows;
  const admin = a => db.query('SELECT mb_reporting_apply($1::jsonb)', [JSON.stringify(a)]);
  const cashier = (a, emp) => db.query('SELECT mb_cashier_apply($1::jsonb,$2)', [JSON.stringify(a), emp]);
  await admin({ type: 'product', product: { name: 'Vino', category: 'Vinos', size: '750', cost: 70, price: 100, stock: 10, min: 2 } });
  for (const [code, name] of [['1', 'Ana'], ['2', 'Luis']]) await admin({ type: 'employee', code, name });
  const sale = { type: 'sale', payment: 'QR', items: [{ productId: 1, qty: 1 }] };
  const open = async () => rows('SELECT employee_id FROM mb_employee_shifts WHERE ended_at IS NULL');
  await cashier({ type: 'cash', initial: 100, requestId: 'a' }, 1);
  assert.deepEqual(await open(), [{ employee_id: 1 }]);
  await cashier({ ...sale, requestId: 'b' }, 1);
  await assert.rejects(cashier({ ...sale, requestId: 'c' }, 2), /a nombre de Ana/);
  assert.equal((await rows('SELECT mb_employee_state() AS s'))[0].s.saleEmployees['1'] ?? null, 1);
  await admin({ type: 'cash', counted: 100, requestId: 'd' });
  assert.deepEqual(await open(), []);
});
