import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemo } from '../lib/demo.js';
import { applyAction } from '../lib/operations.js';

test('una venta reduce stock y conserva el precio aplicado', () => {
  const initial = createDemo();
  const next = applyAction(initial, {type:'sale',payment:'QR',items:[{productId:1,qty:2}]});
  assert.equal(next.products[0].stock, 16);
  assert.equal(initial.products[0].stock, 18);
  assert.equal(next.sales.at(-1).total, 330);
  assert.equal(next.sales.at(-1).items[0].cost, 120);
});
test('rechaza una venta sin stock suficiente', () => {
  assert.throws(() => applyAction(createDemo(), {type:'sale',payment:'Efectivo',items:[{productId:1,qty:19}]}), /Stock insuficiente/);
});
test('cierre y apertura de caja', () => {
  const closed = applyAction(createDemo(), {type:'cash'});
  assert.equal(closed.cash.open, false);
  assert.throws(() => applyAction(closed, {type:'sale',payment:'QR',items:[{productId:1,qty:1}]}), /Abre la caja/);
  assert.equal(applyAction(closed, {type:'cash',initial:100}).cash.initial,100);
});
test('ajuste de inventario', () => {
  const next = applyAction(createDemo(), {type:'stock',productId:1,qty:5,reason:'Compra'});
  assert.equal(next.products[0].stock,23);
  assert.equal(next.movements.at(-1).reason,'Compra');
});
