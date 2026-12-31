import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemo } from '../lib/demo.js';
import { applyBusinessAction, withBusiness, expectedCash, replenishment, workQueue } from '../lib/business.js';

test('prioridades: no duplica agotados, omite finalizados y atiende primero el pedido más antiguo',()=>{
  const products=[{id:1,stock:2,min:2},{id:2,stock:0,min:0},{id:3,stock:5,min:2}];
  const orders=['Preparando','Pendiente','Entregado','Cancelado','Confirmado'].map((status,id)=>({id,status,date:'2026-01-0'+(5-id)}));
  const queue=workQueue(products,orders);
  assert.deepEqual(queue.active.map(o=>o.id),[4,1,0]);
  assert.deepEqual(queue.out.map(p=>p.id),[2]);
  assert.deepEqual(queue.restock.map(p=>p.id),[1]);
  assert.equal(queue.low.length,queue.out.length+queue.restock.length);
  assert.deepEqual(orders.map(o=>o.id),[0,1,2,3,4]);
  assert.equal(workQueue().active.length,0);
});

test('compras, gastos y caja comparten el inventario existente',()=>{
  let s=withBusiness(createDemo());
  s=applyBusinessAction(s,{type:'supplier',name:'Proveedor'});
  assert.throws(()=>applyBusinessAction(s,{type:'supplier',name:'proveedor'}));
  const purchase={type:'purchase',requestId:'p1',supplierId:1,reference:'F1',payment:'Efectivo',items:[{productId:1,qty:2,cost:100}]};
  s=applyBusinessAction(s,purchase);
  const stock=s.products[0].stock;
  s=applyBusinessAction(s,purchase);
  assert.equal(s.products[0].stock,stock);
  assert.equal(s.business.purchases.length,1);
  s=applyBusinessAction(s,{type:'expense',description:'Transporte',category:'Operación',amount:10,payment:'Efectivo'});
  const session=s.business.sessions.find(c=>!c.closedAt);
  const expected=expectedCash(s,session);
  s=applyBusinessAction(s,{type:'cash',counted:expected});
  assert.equal(s.business.sessions[0].expected,expected);
  assert.equal(s.cash.open,false);
});

test('pedido entregado genera una sola venta y conserva su precio',()=>{
  let s=withBusiness(createDemo());
  const price=s.products[0].price, stock=s.products[0].stock;
  s=applyBusinessAction(s,{type:'order',requestId:'o1',items:[{productId:1,qty:2}]});
  assert.equal(s.products[0].stock,stock);
  s.products[0].price=price+10;
  for(const status of ['Confirmado','Preparando','Entregado'])s=applyBusinessAction(s,{type:'orderStatus',orderId:1,status,payment:'QR'});
  assert.equal(s.products[0].stock,stock-2);
  assert.equal(s.sales.at(-1).total,price*2);
  assert.throws(()=>applyBusinessAction(s,{type:'orderStatus',orderId:1,status:'Entregado',payment:'QR'}));
  s=applyBusinessAction(s,{type:'return',saleId:s.sales.at(-1).id,reason:'Devolución',items:[{productId:1,qty:1}]});
  assert.equal(s.products[0].stock,stock-1);
  assert.throws(()=>applyBusinessAction(s,{type:'return',saleId:s.sales.at(-1).id,reason:'Exceso',items:[{productId:1,qty:2}]}));
  assert.ok(replenishment(s.products,s.sales,s.business.returns).every(p=>p.suggested>0));
});
