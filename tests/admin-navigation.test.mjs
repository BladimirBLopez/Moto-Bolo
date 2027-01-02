import test from 'node:test';
import { existsSync } from 'node:fs';
import { publicSections } from '../lib/publicSections.js';
import { sections, sectionDestination } from '../lib/adminSections.js';

test('los enlaces originales abren una sola pestaña en el módulo correspondiente',()=>{
  for(const [type,tabs] of Object.entries(sections)){
    const base=adminModulePath(type);
    const slug=base.split('/').pop();
    assert.equal(new Set(tabs.map(tab=>tab[2])).size,tabs.length);
    for(const [, ,path] of tabs)assert.equal(sectionDestination(slug,path),base+'?seccion='+path);
  }
  assert.equal(sectionDestination('pruebas-alimentos','reportes','abc123'),'/admin/pruebas-alimentos?seccion=reportes&clienteId=abc123');
  assert.equal(sectionDestination('pruebas-alimentos','clientes','abc123'),'/admin/pruebas-alimentos?seccion=clientes');
  assert.equal(sectionDestination('seguimiento','comisiones'),null);
});
import { publicProtocolCards } from '../lib/publicContent.js';
import { parseShopping, changeQuantity } from '../lib/shopping.js';
import assert from 'node:assert/strict';
import { adminGroups, adminModules, adminModulePath, adminModuleFromSlug, groupFor, moduleInfo } from '../lib/adminNavigation.js';

test('cada sección de tienda tiene un módulo y una ruta pública única',()=>{
  const urls=new Set();
  for(const [id,{url}] of Object.entries(publicSections)){
    assert.ok(moduleInfo(id),id);
    assert.ok(!urls.has(url),url);
    urls.add(url);
    const path=url.split('#')[0].replace(/\/$/,'');
    assert.ok(existsSync('app'+path+'/page.js'),url);
  }
});

test('las fichas equivalentes conservan enlaces antiguos sin mezclar relaciones distintas',()=>{
  const base={titulo:'Protocolo E',products:[],applications:[]};
  const cards=publicProtocolCards([{...base,id:'a'},{...base,id:'b',image:'foto'},{...base,id:'c',products:[{id:5}]}]);
  assert.equal(cards.length,2);
  assert.deepEqual(cards[0].sourceIds,['a','b']);
  assert.equal(cards[0].image,'foto');
  assert.deepEqual(cards[1].sourceIds,['c']);
});

test('el pedido compartido limpia cantidades inválidas, respeta stock y no duplica favoritos',()=>{
  assert.deepEqual(parseShopping('{'),{cart:{},favorites:[]});
  const saved=parseShopping(JSON.stringify({cart:{1:1,2:-1,3:0,4:1.5},favorites:[1,1,2]}));
  assert.deepEqual(saved,{cart:{1:1},favorites:[1,2]});
  const product={id:1,stock:2};
  const full=changeQuantity(saved.cart,product,1);
  assert.deepEqual(changeQuantity(full,product,1),{1:2});
  assert.deepEqual(changeQuantity(saved.cart,product,-1),{});
});

test('cada módulo administrativo aparece una sola vez en la navegación',()=>{
  const pages=adminGroups.flatMap(g=>g.pages);
  assert.equal(new Set(pages).size,pages.length);
  assert.deepEqual([...pages].sort(),adminModules.map(m=>m.id).sort());
  for(const page of pages){
    assert.ok(groupFor(page));
    assert.ok(moduleInfo(page)?.label);
  }
});

test('el menú queda agrupado y conserva todas las direcciones',()=>{
  assert.equal(adminGroups.length,10);
  assert.ok(!adminGroups.some(g=>g.area==='Dioxilife'));
  assert.equal(groupFor('followUp').area,'Operación');
  assert.equal(groupFor('multilevel').area,'Operación');
  assert.equal(groupFor('branches').area,'Administración');
  for(const module of adminModules){
    const path=adminModulePath(module.id);
    assert.ok(path);
    if(module.id!=='dashboard')assert.equal(adminModuleFromSlug(path.split('/').pop()),module.id);
    assert.equal(module.area,groupFor(module.id).area);
  }
  assert.equal(adminModuleFromSlug('categorias'),'products');
  assert.equal(adminModulePath('products'),'/admin/productos');
  assert.equal(moduleInfo('products')?.label,'Productos');
});

test('los nombres heredados de Object no son rutas administrativas', () => {
  for (const name of ['constructor', 'toString', '__proto__']) {
    assert.equal(adminModuleFromSlug(name), null);
    assert.equal(adminModulePath(name), null);
  }
});
