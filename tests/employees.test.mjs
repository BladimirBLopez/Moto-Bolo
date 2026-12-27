import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('empleados, turnos y atribución comercial en PostgreSQL',async()=>{
  const db=new PGlite();
  try {
    for(const file of ['schema.sql','002_business.sql','003_employees.sql','003_employees.sql'])
      await db.exec(await readFile(new URL('../db/'+file,import.meta.url),'utf8'));
    const apply=async a=>(await db.query('SELECT mb_business_apply($1::jsonb) AS result',[JSON.stringify(a)])).rows[0].result;
    await apply({type:'product',product:{name:'Producto',category:'Prueba',size:'Unidad',cost:10,price:20,stock:10,min:2}});
    const {employeeId}=await apply({type:'employee',code:'E01',name:'Operador'});
    await assert.rejects(()=>apply({type:'employee',code:'e01',name:'Duplicado'}));
    await apply({type:'cash',initial:100});
    const sale={type:'sale',employeeId,requestId:'venta-empleado',payment:'Efectivo',items:[{productId:1,qty:1}]};
    await assert.rejects(()=>apply(sale));
    await apply({type:'shiftStart',employeeId});
    await assert.rejects(()=>apply({type:'shiftStart',employeeId}));
    const result=await apply(sale);
    const order=await apply({type:'order',adult:true,items:[{productId:1,qty:1}]});
    for(const status of ['Confirmado','Preparando','Entregado'])
      await apply({type:'orderStatus',orderId:order.orderId,status,payment:'QR',employeeId});
    await apply({type:'shiftEnd',employeeId});
    assert.deepEqual(await apply(sale),result);
    await apply({type:'employeeActive',employeeId,active:false});
    const state=(await db.query('SELECT mb_employee_state() AS data')).rows[0].data;
    assert.equal(state.employees[0].active,false);
    assert.ok(state.shifts[0].endedAt);
    assert.equal(Object.keys(state.saleEmployees).length,2);
    assert.equal(state.saleEmployees[result.saleId],employeeId);
  } finally {await db.close();}
});
