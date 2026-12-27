import test from 'node:test';
import assert from 'node:assert/strict';
import { adminGroups, adminModules, groupFor, moduleInfo } from '../lib/adminNavigation.js';

test('cada módulo administrativo aparece una sola vez en la navegación',()=>{
  const pages=adminGroups.flatMap(g=>g.pages);
  assert.equal(new Set(pages).size,pages.length);
  assert.deepEqual([...pages].sort(),adminModules.map(m=>m.id).sort());
  for(const page of pages){
    assert.ok(groupFor(page));
    assert.ok(moduleInfo(page)?.label);
  }
});
