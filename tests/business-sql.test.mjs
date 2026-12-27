import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('migración comercial y operaciones integradas',async()=>{
  const db=new PGlite();
  try {
    await db.exec(await readFile(new URL('../db/schema.sql',import.meta.url),'utf8'));
    const migration=await readFile(new URL('../db/002_business.sql',import.meta.url),'utf8');
    await db.exec(migration);
    await db.exec(migration);
    const apply=async a=>(await db.query('SELECT mb_business_apply($1::jsonb) AS result',[JSON.stringify(a)])).rows[0].result;
    await apply({type:'product',product:{name:'Producto',category:'Prueba',size:'Unidad',cost:10,price:20,stock:5,min:2,barcode:'123'}});
    await apply({type:'supplier',name:'Proveedor'});
    await apply({type:'purchase',supplierId:1,reference:'F1',items:[{productId:1,qty:5,cost:14}]});
    await apply({type:'cash',initial:100});
    const sale=await apply({type:'sale',requestId:'sale-1',payment:'Efectivo',items:[{productId:1,qty:2}]});
    assert.deepEqual(await apply({type:'sale',requestId:'sale-1',payment:'Efectivo',items:[{productId:1,qty:2}]}),sale);
    await apply({type:'expense',description:'Transporte',category:'Operación',amount:10,payment:'Efectivo'});
    await apply({type:'return',saleId:sale.saleId,reason:'Devolución',items:[{productId:1,qty:1}]});
    await assert.rejects(()=>apply({type:'return',saleId:sale.saleId,reason:'Exceso',items:[{productId:1,qty:2}]}));
    const order=await apply({type:'order',requestId:'order-1',adult:true,items:[{productId:1,qty:1}]});
    for(const status of ['Confirmado','Preparando','Entregado'])await apply({type:'orderStatus',orderId:order.orderId,status,payment:'QR'});
    assert.equal((await db.query('SELECT stock FROM mb_products WHERE id=1')).rows[0].stock,8);
    assert.equal(Number((await db.query('SELECT mb_cash_expected(1) AS n')).rows[0].n),110);
    await apply({type:'purchase',supplierId:1,reference:'F2',payment:'Efectivo',items:[{productId:1,qty:2,cost:5}]});
    assert.equal(Number((await db.query('SELECT mb_cash_expected(1) AS n')).rows[0].n),100);
    await apply({type:'cash',counted:99});
    assert.equal((await db.query('SELECT closed_at IS NOT NULL AS closed FROM mb_cash_sessions WHERE id=1')).rows[0].closed,true);
    const state=(await db.query('SELECT mb_business_state() AS data')).rows[0].data;
    assert.equal(state.purchases.length,2);assert.equal(state.orders[0].status,'Entregado');
    assert.equal(state.returns.length,1);assert.equal(state.expenses.length,1);
  } finally {await db.close();}
});
