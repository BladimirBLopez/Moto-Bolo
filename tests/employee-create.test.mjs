import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readdir, readFile } from 'node:fs/promises';
import { createEmployee } from '../lib/employeeCreate.js';

test('alta de empleado en un paso: código automático, sin duplicar ni dejar fichas a medias', async () => {
  const db = new PGlite();
  for (const f of ['schema.sql', ...(await readdir('db')).filter(f => /^0/.test(f)).sort()]) await db.exec(await readFile('db/' + f, 'utf8'));
  const sql = async (s, ...v) => (await db.query(s.reduce((q, p, i) => q + '$' + i + p), v)).rows;
  const ana = { key: 'a', name: 'Ana', username: 'ana', hash: 'x' };
  await createEmployee(sql, ana);
  await createEmployee(sql, ana);
  await createEmployee(sql, { key: 'b', name: 'Luis' });
  await assert.rejects(createEmployee(sql, { key: 'c', name: 'Otra', username: 'ana', hash: 'y' }));
  const { rows } = await db.query('SELECT name, code FROM mb_employees ORDER BY id');
  assert.deepEqual(rows.map(r => r.name), ['Ana', 'Luis']);
  assert.match(rows[0].code, /^EMP-\d{3}$/);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM mb_users WHERE role='employee'")).rows[0].n, 1);
});
