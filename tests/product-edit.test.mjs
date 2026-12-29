import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { productEditValues, editDemoProduct, insertProduct, updateProduct } from '../lib/productEdit.js';

const product={name:'Producto',category:'Vinos',size:'750 ml',cost:10,price:20,min:2,
  barcode:'123',image:'',brand:'Marca',description:'Descripción'};

test('edición conserva existencias y rechaza códigos repetidos',()=>{
  const state={products:[{...product,id:1,stock:7},{...product,id:2,stock:3,barcode:'456'}]};
  editDemoProduct(state,1,{...product,name:'Nuevo',price:25});
  assert.equal(state.products[0].stock,7);
  assert.equal(state.products[0].price,25);
  assert.throws(()=>editDemoProduct(state,1,{...product,barcode:'456'}));
  assert.throws(()=>productEditValues({...product,price:-1}));
});

test('crear y editar catálogo en PostgreSQL conserva stock e idempotencia',async()=>{
  const db=new PGlite();
  const sql=(strings,...values)=>db.query(strings.reduce((s,part,i)=>s+(i?'$'+i:'')+part,''),values).then(r=>r.rows);
  try {
    for(const file of ['schema.sql','002_business.sql','003_employees.sql','004_commerce.sql','005_catalog.sql','006_banners.sql','007_notifications.sql','008_operation_retries.sql','011_inventory_reporting.sql'])
      await db.exec(await readFile(new URL('../db/'+file,import.meta.url),'utf8'));
    await db.exec(await readFile(new URL('../db/008_operation_retries.sql',import.meta.url),'utf8'));
    await insertProduct(sql,{...product,target:4},7,'create-1');
    await insertProduct(sql,{...product,target:4},7,'create-1');
    await updateProduct(sql,{...product,target:4,name:'Nuevo',price:25},1,'edit-1');
    await updateProduct(sql,{...product,target:4,name:'No aplicar'},1,'edit-1');
    const rows=await db.query('SELECT name,price,stock,brand,description FROM mb_products');
    assert.equal(rows.rows.length,1);
    assert.equal(rows.rows[0].name,'Nuevo');
    assert.equal(Number(rows.rows[0].price),25);
    assert.equal(rows.rows[0].stock,7);
    assert.equal(rows.rows[0].brand,'Marca');
    assert.equal(rows.rows[0].description,'Descripción');
    assert.equal((await updateProduct(sql,{...product,target:4},999,'missing'))[0].found,false);
    const apply=async a=>(await db.query('SELECT mb_business_apply($1::jsonb) AS result',[JSON.stringify(a)])).rows[0].result;
    const order={type:'order',requestId:'order-retry',adult:true,items:[{productId:1,qty:1}]};
    const first=await apply(order);
    await updateProduct(sql,{...product,target:4,price:35},1,'edit-2');
    assert.deepEqual(await apply(order),first);
    assert.equal(Number((await db.query('SELECT total FROM mb_orders WHERE id=$1',[first.orderId])).rows[0].total),25);
  } finally {await db.close();}
});
