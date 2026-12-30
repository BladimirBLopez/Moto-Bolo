import test from 'node:test';
import assert from 'node:assert/strict';
import { adminGroups, adminModules, adminModulePath, adminModuleFromSlug, groupFor, moduleInfo } from '../lib/adminNavigation.js';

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
  assert.deepEqual(adminGroups.filter(g=>g.area==='Dioxilife').map(g=>g.id),['patients','multilevel','web']);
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
