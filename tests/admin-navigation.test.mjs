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

test('source modules are represented in order and duplicate catalog functions are consolidated',()=>{
  const ids=adminModules.filter(module=>module.area==='Dioxilife').map(module=>module.id);
  assert.deepEqual(ids,['applications','banners','purchases','stock','multilevel','orders','products','protocols','suppliers','foodTests','reviews','followUp','branches']);
  for(const id of ids){
    const group=groupFor(id);
    assert.equal(group?.area,'Dioxilife');
    assert.deepEqual(group?.pages,[id]);
    assert.ok(adminModulePath(id));
    assert.equal(adminModuleFromSlug(adminModulePath(id).split('/').pop()),id);
  }
  assert.equal(adminModuleFromSlug('categorias'),'products');
  assert.equal(adminModulePath('products'),'/admin/productos');
  assert.equal(moduleInfo('products')?.label,'Productos y Categorías');
  assert.equal(adminGroups.some(group=>group.label==='Contenido Dioxilife'),false);
});
