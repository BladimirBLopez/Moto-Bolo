import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('cinco pedidos por visitante cada diez minutos; los reintentos no cuentan', async () => {
  const db = new PGlite();
  await db.exec(await readFile('db/017_order_limit.sql', 'utf8'));
  const allow = async (v, r) => (await db.query('SELECT mb_order_allow($1,$2) AS ok', [v, r])).rows[0].ok;
  for (const r of ['1', '2', '3', '4', '5']) assert.equal(await allow('a', r), true);
  assert.equal(await allow('a', '6'), false);
  assert.equal(await allow('a', '5'), true);
  assert.equal(await allow('b', '1'), true);
});
