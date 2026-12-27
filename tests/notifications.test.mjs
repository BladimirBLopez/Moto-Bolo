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
