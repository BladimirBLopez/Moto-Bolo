import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('avisos persistentes sin duplicar y nuevo aviso al volver a bajar el stock',async()=>{
  const db=new PGlite();
  try{
    for(const file of ['schema.sql','002_business.sql','007_notifications.sql','007_notifications.sql'])
      await db.exec(await readFile(new URL('../db/'+file,import.meta.url),'utf8'));
    await db.exec("INSERT INTO mb_products(name,category,cost,price,stock,min_stock) VALUES ('Prueba','Vino',5,10,5,2)");
    await db.exec("UPDATE mb_products SET stock=2 WHERE id=1; UPDATE mb_products SET stock=1 WHERE id=1");
    const count=async()=>Number((await db.query('SELECT count(*) AS n FROM mb_notifications')).rows[0].n);
    assert.equal(await count(),1);
    await db.exec("UPDATE mb_notifications SET read_at=now(); UPDATE mb_products SET stock=5 WHERE id=1; UPDATE mb_products SET stock=2 WHERE id=1");
    assert.equal(await count(),2);
    await db.exec("INSERT INTO mb_orders(customer,phone,total) VALUES ('Cliente','',10)");
    assert.equal(await count(),3);
    await db.exec(await readFile(new URL('../db/007_notifications.sql',import.meta.url),'utf8'));
    assert.equal(await count(),3);
  }finally{await db.close();}
});

test('el servicio muestra el recordatorio y abre la aplicación al tocarlo', async () => {
  const { runInNewContext } = await import('node:vm');
  const listeners = new Map();
  let shown;
  let opened;
  let closed = false;
  const self = {
    addEventListener: (name, listener) => listeners.set(name, listener),
    registration: { showNotification: async (title, options) => { shown = { title, ...options }; } },
    clients: { openWindow: async url => { opened = url; } },
  };
  runInNewContext(await readFile(new URL('../public/sw.js', import.meta.url), 'utf8'), { self });
  const payload = { title: 'DioxiLife Bolivia', body: 'Recordatorio', tag: 'recordatorio' };
  let pending;
  const waitUntil = promise => { pending = promise; };
  listeners.get('push')({ data: { json: () => payload }, waitUntil });
  await pending;
  assert.deepEqual(shown, { ...payload, icon: '/icon.png' });
  listeners.get('notificationclick')({ notification: { close: () => { closed = true; } }, waitUntil });
  await pending;
  assert.ok(closed);
  assert.equal(opened, '/');
});
