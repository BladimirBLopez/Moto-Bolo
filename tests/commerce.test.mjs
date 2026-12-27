import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createDemo } from '../lib/demo.js';
import { applyCommerceAction, effectivePrice, purchaseBalance } from '../lib/commerce.js';
import { publicBanners } from '../lib/banners.js';
import { catalogCategories, catalogPresentations, catalogProductFields, presentationKey, duplicateProductGroups, normalizeCatalogText } from '../lib/catalog.js';

test('descuentos y saldos en modo demo',()=>{
  let s=createDemo();
  const product=s.products[0];
  s=applyCommerceAction(s,{type:'promotion',productId:product.id,percent:25,startsOn:'2000-01-01',endsOn:'2100-12-31'});
  assert.equal(effectivePrice(product,s.commerce.promotions),Math.round(product.price*75)/100);
  const p={id:1,payment:'Por pagar',total:100};
  assert.equal(purchaseBalance(p,[{purchaseId:1,amount:35}]),65);
  s=applyCommerceAction(s,{type:'customer',name:'Cliente',phone:'12345678'});
  assert.throws(()=>applyCommerceAction(s,{type:'customer',name:'Otro',phone:'1234 5678'}));
});

test('banners respetan fechas y orden',()=>{
  const banners=[{id:1,active:true,startsOn:'2026-01-01',endsOn:null,position:2},
    {id:2,active:true,startsOn:'2026-01-01',endsOn:'2026-12-31',position:1},
    {id:3,active:false,startsOn:'2026-01-01',position:0}];
  assert.deepEqual(publicBanners(banners,'2026-06-01').map(b=>b.id),[2,1]);
  assert.deepEqual(publicBanners(banners,'2027-01-01').map(b=>b.id),[1]);
  const s=applyCommerceAction(createDemo(),{type:'bannerSave',name:'Portada',image:'https://example.com/banner.webp',target:'catalog',startsOn:'2026-01-01'});
  assert.equal(s.banners.length,1);
});

test('categorías y posibles duplicados se agrupan sin alterar productos',()=>{
  const products=[{id:1,name:'Ron Reserva',size:'750 ml',category:'Ron'},
    {id:2,name:' ron  reserva ',size:'750 ML',category:' RON '},
    {id:3,name:'Ron Reserva',size:'1 L',category:'Ron'},
    {id:4,name:'Vino',size:'700 ml',category:'VÍNO'}];
  assert.equal(normalizeCatalogText(' VÍNO '),'vino');
  assert.equal(catalogCategories(products).length,2);
  assert.deepEqual(duplicateProductGroups(products).map(g=>g.map(p=>p.id)),[[1,2]]);
  assert.equal(products.length,4);
});
test('el catálogo reutiliza categorías y presentaciones equivalentes',()=>{
  const products=[{name:'Vino',category:'Vino',size:'750 ml'},{name:'Otro',category:'VÍNO',size:'0,75 L'}];
  assert.equal(presentationKey('1 litro'),presentationKey('1000ML'));
  assert.equal(presentationKey('6 x 330 ml'),presentationKey('6×330ML'));
  assert.deepEqual(catalogPresentations(products),['750 ml']);
  assert.deepEqual(catalogProductFields({category:' vino ',size:'0.75 L'},products),{category:'Vino',size:'750 ml'});
  assert.equal(catalogProductFields({category:'Cerveza',size:'Lata especial'},products).size,'Lata especial');
});

test('clientes, promociones, pagos y pedidos integrados en PostgreSQL',async()=>{
  const db=new PGlite();
  try {
    for(const file of ['schema.sql','002_business.sql','003_employees.sql','004_commerce.sql','004_commerce.sql','005_catalog.sql','005_catalog.sql','006_banners.sql','006_banners.sql'])
      await db.exec(await readFile(new URL('../db/'+file,import.meta.url),'utf8'));
    const apply=async a=>(await db.query('SELECT mb_business_apply($1::jsonb) AS result',[JSON.stringify(a)])).rows[0].result;
    const bannerApply=async a=>(await db.query('SELECT mb_banner_apply($1::jsonb) AS result',[JSON.stringify(a)])).rows[0].result;
    const banner={type:'bannerSave',requestId:'banner-1',name:'Portada',image:'https://example.com/banner.webp',target:'offers',startsOn:'2000-01-01',active:true};
    const saved=await bannerApply(banner);
    assert.deepEqual(await bannerApply(banner),saved);
    assert.equal((await db.query('SELECT mb_public_banners() AS b')).rows[0].b.length,1);
    await bannerApply({type:'bannerActive',id:saved.id,active:false});
    assert.equal((await db.query('SELECT mb_public_banners() AS b')).rows[0].b.length,0);
    await apply({type:'product',product:{name:'Producto',category:'Prueba',size:'Unidad',cost:10,price:20,stock:20,min:2}});
    const content={type:'productContent',productId:1,brand:'Marca',description:'Presentación de prueba',requestId:'ficha'};
    await apply(content);await apply(content);
    assert.equal((await db.query('SELECT mb_product_content_state() AS c')).rows[0].c['1'].brand,'Marca');
    const customer=await apply({type:'customer',name:'Cliente',phone:'12345678'});
    const promo=await apply({type:'promotion',productId:1,percent:25,startsOn:'2000-01-01',endsOn:'2100-12-31'});
    await apply({type:'cash',initial:100});
    const sale={type:'sale',customerId:customer.id,requestId:'venta',payment:'Efectivo',items:[{productId:1,qty:2}]};
    const result=await apply(sale);
    assert.deepEqual(await apply(sale),result);
    assert.equal(Number((await db.query('SELECT total FROM mb_sales WHERE id=$1',[result.saleId])).rows[0].total),30);
    const order=await apply({type:'order',adult:true,items:[{productId:1,qty:1}]});
    await apply({type:'promotionActive',promotionId:promo.id,active:false});
    for(const status of ['Confirmado','Preparando','Entregado'])await apply({type:'orderStatus',orderId:order.orderId,status,payment:'QR'});
    assert.equal(Number((await db.query('SELECT total FROM mb_orders WHERE id=$1',[order.orderId])).rows[0].total),15);
    assert.equal(Number((await db.query('SELECT total FROM mb_sales ORDER BY id DESC LIMIT 1')).rows[0].total),15);
    await apply({type:'supplier',name:'Proveedor'});
    const purchase=await apply({type:'purchase',supplierId:1,payment:'Por pagar',items:[{productId:1,qty:5,cost:10}]});
    const payment={type:'supplierPayment',purchaseId:purchase.purchaseId,amount:20,payment:'Efectivo',requestId:'pago'};
    await apply(payment);await apply(payment);
    await assert.rejects(()=>apply({...payment,requestId:'exceso',amount:31}));
    assert.equal(Number((await db.query('SELECT mb_cash_expected(1) AS n')).rows[0].n),110);
    const c=(await db.query('SELECT mb_commerce_state() AS c')).rows[0].c;
    assert.equal(c.payments.length,1);assert.equal(c.saleCustomers[result.saleId],customer.id);
  } finally {await db.close();}
});
