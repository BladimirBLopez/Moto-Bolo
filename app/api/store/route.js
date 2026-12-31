import { createEmployee } from '../../../lib/employeeCreate';
import { hashPassword } from '../../../lib/password';
import { requireAdmin } from '../../../lib/auth';
import { getDb } from '../../../lib/db.js';
import { productEditValues, insertProduct, updateProduct } from '../../../lib/productEdit';
import { catalogProductFields } from '../../../lib/catalog';
export const dynamic = 'force-dynamic';
const core=['product','sale','stock','cash'];
const commercial=['productDetails','supplier','purchase','expense','cashMovement','orderStatus','return'];
const staff=['employee','employeeActive','shiftStart','shiftEnd'];
const commerce=['customer','supplierPayment','promotion','promotionActive'];
const reporting=['supplier','supplierSave','supplierProduct','inventorySettings','inventorySnapshot'];
const supplierOrders=['supplierOrderCreate','supplierOrderStatus','supplierOrderReceive'];
async function handle(req,action) {
  const denied=await requireAdmin(req);if(denied)return denied;
  const headers={'Cache-Control':'no-store'};
  if(!process.env.DATABASE_URL)return action
    ? Response.json({error:'Configura DATABASE_URL para usar Neon.'},{status:400,headers})
    : Response.json({mode:'demo'},{headers});
  try {
    const sql=getDb();
    const [ready]=await sql`SELECT to_regprocedure('mb_business_state()') IS NOT NULL AS business,
      to_regprocedure('mb_employee_state()') IS NOT NULL AS staff,
      to_regprocedure('mb_commerce_state()') IS NOT NULL AS commerce,
      to_regprocedure('mb_product_content_state()') IS NOT NULL AS content,
      to_regprocedure('mb_banner_state()') IS NOT NULL AS banners,
      to_regprocedure('mb_store_settings_state()') IS NOT NULL AS settings,
      to_regprocedure('mb_reporting_state()') IS NOT NULL AS reporting,
      to_regprocedure('mb_supplier_order_apply(jsonb)') IS NOT NULL AS supplier_orders,
      to_regprocedure('mb_capital_apply(jsonb)') IS NOT NULL AS capital,
      to_regclass('mb_product_boxes') IS NOT NULL AS boxes,
      to_regclass('mb_voids') IS NOT NULL AS voids,
      to_regclass('mb_investment_purchases') IS NOT NULL AS investments,
      to_regprocedure('mb_daily_operations_run()') IS NOT NULL AS daily_operations`;
    let result={};
    if(action) {
      const body=await req.json();
      if(!body||![...core,...commercial,...staff,...commerce,...reporting,...supplierOrders,'purchaseInvestment','void','userSave','employeeCreate','employeeEdit','capitalEntry','productContent','productEdit','bannerSave','bannerActive','paymentQrSave'].includes(body.type))return Response.json({error:'Operación inválida.'},{status:400,headers});
      const box=['inventorySettings','product','productEdit'].includes(body.type)?Number(body.box||0):0;
      if(box&&(!Number.isInteger(box)||box<2||box>1000))return Response.json({error:'Una caja debe traer entre 2 y 1000 unidades.'},{status:400,headers});
      if(box&&!ready.boxes)return Response.json({error:'Ejecuta db/015_box_units.sql en Neon.'},{status:503,headers});
      if(body.type==='employeeCreate'){
        const name=String(body.name||'').trim(), key=String(body.requestId||'');
        const username=body.access?String(body.username||'').trim():null, password=String(body.password||'');
        if(!name||name.length>80||!key||key.length>100)return Response.json({error:'Datos inválidos.'},{status:400,headers});
        if(body.access&&(username.length<3||username.length>40||password.length<8||password.length>200))
          return Response.json({error:'Usuario de 3 letras y contraseña de 8 caracteres como mínimo.'},{status:400,headers});
        if(username&&!(await sql`SELECT 1 FROM mb_operation_requests WHERE id=${key}`).length
          &&(await sql`SELECT 1 FROM mb_users WHERE lower(username)=lower(${username})`).length)
          return Response.json({error:'Ese nombre de usuario ya existe.'},{status:400,headers});
        await createEmployee(sql,{key,name,username,hash:username?hashPassword(password):null});
      } else if(body.type==='employeeEdit'){
        const id=Number(body.employeeId), name=String(body.name||'').trim();
        if(!Number.isInteger(id)||!name||name.length>80)return Response.json({error:'Datos inválidos.'},{status:400,headers});
        await sql`UPDATE mb_employees SET name=${name} WHERE id=${id}`;
      } else if(body.type==='userSave'){
        const id=Number(body.employeeId), name=String(body.username||'').trim(), password=String(body.password||'');
        if(!Number.isInteger(id))return Response.json({error:'Datos inválidos.'},{status:400,headers});
        if(body.active===false){
          await sql`UPDATE mb_users SET active=false WHERE employee_id=${id} AND role='employee'`;
        } else {
          if(name.length<3||password.length<8||password.length>200)return Response.json({error:'Usuario de 3 letras y contraseña de 8 caracteres como mínimo.'},{status:400,headers});
          const [taken]=await sql`SELECT 1 FROM mb_users WHERE lower(username)=lower(${name}) AND employee_id IS DISTINCT FROM ${id}`;
          if(taken)return Response.json({error:'Ese nombre de usuario ya existe.'},{status:400,headers});
          await sql`INSERT INTO mb_users(username,password_hash,role,employee_id) VALUES(${name},${hashPassword(password)},'employee',${id})
            ON CONFLICT(employee_id) DO UPDATE SET username=EXCLUDED.username,password_hash=EXCLUDED.password_hash,active=true,failed_attempts=0,locked_until=NULL`;
        }
        // Cambiar o quitar el acceso cierra las sesiones abiertas.
        await sql`DELETE FROM mb_sessions WHERE user_id IN (SELECT id FROM mb_users WHERE employee_id=${id})`;
      } else if(body.type==='void'){
        if(!ready.voids)return Response.json({error:'Ejecuta db/018_void.sql en Neon.'},{status:503,headers});
        await sql`SELECT mb_void(${JSON.stringify(body)}::jsonb)`;
      } else if(body.type==='purchaseInvestment'){
        const id=Number(body.purchaseId);
        if(!ready.investments)return Response.json({error:'Ejecuta db/016_investment.sql en Neon.'},{status:503,headers});
        if(!Number.isInteger(id)||id<1)return Response.json({error:'Datos inválidos.'},{status:400,headers});
        if(body.investment===true)await sql`INSERT INTO mb_investment_purchases(purchase_id) SELECT id FROM mb_purchases WHERE id=${id} ON CONFLICT DO NOTHING`;
        else await sql`DELETE FROM mb_investment_purchases WHERE purchase_id=${id}`;
      } else if(['product','productEdit'].includes(body.type)&&body.product&&typeof body.product==='object'){
        const catalog=await sql`SELECT category,size FROM mb_products ORDER BY id`;
        body.product=catalogProductFields(body.product,catalog);
      }
      if(['purchaseInvestment','void','userSave','employeeCreate','employeeEdit'].includes(body.type)){/* ya guardado */}
      else if(body.type==='product'&&ready.business&&ready.content){
        const stock=Number(body.product?.stock),key=body.requestId;
        if(!Number.isInteger(stock)||stock<0||stock>2147483647||typeof key!=='string'||!key||key.length>100)
          return Response.json({error:'Datos inválidos.'},{status:400,headers});
        let p;try{p=productEditValues(body.product);}catch{return Response.json({error:'Datos inválidos.'},{status:400,headers});}
        const [created]=await insertProduct(sql,p,stock,key);
        result.productId=created?.result?.id||null;
      } else if(body.type==='productEdit'){
        if(!ready.business||!ready.content)return Response.json({error:'Faltan las migraciones de catálogo.'},{status:503,headers});
        const id=Number(body.productId),key=body.requestId;
        if(!Number.isInteger(id)||id<1||typeof key!=='string'||!key||key.length>100)
          return Response.json({error:'Datos inválidos.'},{status:400,headers});
        let p;try{p=productEditValues(body.product);}catch{return Response.json({error:'Datos inválidos.'},{status:400,headers});}
        const [edit]=await updateProduct(sql,p,id,key);
        if(edit?.result?.found===false||edit?.found===false)return Response.json({error:'Producto inexistente.'},{status:400,headers});
      } else if(['bannerSave','bannerActive'].includes(body.type)) {
        if(!ready.banners)return Response.json({error:'Ejecuta db/006_banners.sql en Neon.'},{status:503,headers});
        const rows=await sql`SELECT mb_banner_apply(${JSON.stringify(body)}::jsonb) AS result`;
        result=rows[0].result;
      } else if(body.type==='paymentQrSave') {
        if(!ready.settings)return Response.json({error:'Ejecuta db/010_payment_qr.sql en Neon.'},{status:503,headers});
        const rows=await sql`SELECT mb_store_settings_apply(${JSON.stringify(body)}::jsonb) AS result`;
        result=rows[0].result;
      } else if(supplierOrders.includes(body.type)) {
        if(!ready.supplier_orders)return Response.json({error:'Ejecuta db/013_supplier_orders.sql en Neon.'},{status:503,headers});
        const rows=await sql`SELECT mb_supplier_order_apply(${JSON.stringify(body)}::jsonb) AS result`;
        result=rows[0].result;
      } else if(body.type==='capitalEntry') {
        if(!ready.capital)return Response.json({error:'Ejecuta db/014_capital_and_daily_reports.sql en Neon.'},{status:503,headers});
        const rows=await sql`SELECT mb_capital_apply(${JSON.stringify(body)}::jsonb) AS result`;
        result=rows[0].result;
      } else {
      if(!ready.content&&body.type==='productContent')return Response.json({error:'Ejecuta db/005_catalog.sql en Neon.'},{status:503,headers});
      if(reporting.includes(body.type)&&!ready.reporting)return Response.json({error:'Ejecuta db/011_inventory_reporting.sql en Neon.'},{status:503,headers});
      if(!ready.commerce&&(commerce.includes(body.type)||body.customerId))return Response.json({error:'Ejecuta db/004_commerce.sql en Neon.'},{status:503,headers});
      if(!ready.business&&commercial.includes(body.type))return Response.json({error:'Ejecuta db/002_business.sql en Neon.'},{status:503,headers});
      if(!ready.staff&&(staff.includes(body.type)||body.employeeId))return Response.json({error:'Ejecuta db/003_employees.sql en Neon.'},{status:503,headers});
      if(ready.reporting||ready.business) {
        const rows=ready.reporting
          ?await sql`SELECT mb_reporting_apply(${JSON.stringify(body)}::jsonb) AS result`
          :await sql`SELECT mb_business_apply(${JSON.stringify(body)}::jsonb) AS result`;
        result=rows[0].result;
      } else await sql`SELECT mb_apply(${JSON.stringify(body)}::jsonb)`;
      }
      // Se guarda después de que la alerta y la meta se validaron sin errores.
      if(['inventorySettings','product','productEdit'].includes(body.type)&&ready.boxes&&body.box!==undefined) {
        const id=body.type==='product'
          ?(result.productId||(await sql`SELECT id FROM mb_products WHERE name=${body.product.name} ORDER BY id DESC LIMIT 1`)[0]?.id)
          :Number(body.productId);
        if(id&&box)await sql`INSERT INTO mb_product_boxes(product_id,units) VALUES(${id},${box}) ON CONFLICT(product_id) DO UPDATE SET units=EXCLUDED.units`;
        else await sql`DELETE FROM mb_product_boxes WHERE product_id=${id}`;
      }
    }
    if(!action&&ready.daily_operations)await sql`SELECT mb_daily_operations_run()`;
    const [rows,hiddenRows]=await Promise.all([
      sql`SELECT mb_state() AS data`,
      sql`SELECT id FROM mb_products p WHERE to_jsonb(p)->>'active'='false'`
    ]);
    const data=rows[0].data;
    const hidden=new Set(hiddenRows.map(p=>p.id));
    data.products=data.products.filter(p=>!hidden.has(p.id));
    const [businessRows,reportingRows,boxRows,voidRows,investmentRows,supplierOrderRows,capitalRows,staffRows,userRows,commerceRows,contentRows,bannerRows,settingsRows]=await Promise.all([
      ready.business?sql`SELECT mb_business_state() AS data`:Promise.resolve([]),
      ready.reporting?sql`SELECT mb_reporting_state() AS data`:Promise.resolve([]),
      ready.boxes?sql`SELECT product_id,units FROM mb_product_boxes`:Promise.resolve([]),
      ready.voids&&ready.business?sql`SELECT id,kind,detail,amount::float8 AS amount,reason,date FROM mb_voids ORDER BY id DESC LIMIT 50`:Promise.resolve([]),
      ready.investments&&ready.business?sql`SELECT purchase_id FROM mb_investment_purchases`:Promise.resolve([]),
      ready.supplier_orders?sql`SELECT mb_supplier_order_state() AS data`:Promise.resolve([]),
      ready.capital?sql`SELECT mb_capital_state() AS data`:Promise.resolve([]),
      ready.staff?sql`SELECT mb_employee_state() AS data`:Promise.resolve([]),
      ready.staff?sql`SELECT employee_id,username,active FROM mb_users WHERE role='employee'`:Promise.resolve([]),
      ready.commerce?sql`SELECT mb_commerce_state() AS data`:Promise.resolve([]),
      ready.content?sql`SELECT mb_product_content_state() AS data`:Promise.resolve([]),
      ready.banners?sql`SELECT mb_banner_state() AS data`:Promise.resolve([]),
      ready.settings?sql`SELECT mb_store_settings_state() AS data`:Promise.resolve([])
    ]);
    if(ready.business) {
      data.business=businessRows[0].data;data.products.forEach(p=>{p.barcode=data.business.barcodes[p.id]||'';});
    }
    if(ready.reporting) {
      const [r]=reportingRows;
      data.reporting=r.data;
      data.products.forEach(p=>{p.target=Number(r.data.targets?.[p.id]??Math.max(Number(p.min||0)*2,Number(p.stock||0)));});
      data.business.supplierProducts=r.data.supplierProducts;
      data.business.inventorySnapshots=r.data.inventorySnapshots;
    }
    if(ready.boxes) {
      const boxes=new Map(boxRows.map(r=>[r.product_id,r.units]));
      data.products.forEach(p=>{p.box=boxes.get(p.id)||0;});
    }
    if(ready.voids&&data.business) {
      data.business.voids=voidRows;
    }
    if(ready.investments&&data.business) {
      const marked=new Set(investmentRows.map(r=>r.purchase_id));
      data.business.purchases.forEach(p=>{p.investment=marked.has(p.id);});
    }
    if(ready.supplier_orders) {
      const [o]=supplierOrderRows;
      data.business.supplierOrders=o.data;
    } else data.business.supplierOrders=[];
    if(ready.capital) {
      const [c]=capitalRows;
      data.business.capital=c.data;
    } else data.business.capital={entries:[],contributions:0,withdrawals:0,netCapital:0};
    if(ready.staff) {
      const [s]=staffRows;
      data.staff=s.data;
      const users=userRows;
      data.staff.employees.forEach(e=>{e.user=users.find(u=>u.employee_id===e.id)||null;});
      data.sales.forEach(s=>{s.employeeId=data.staff.saleEmployees[s.id]||null;});
    }
    if(ready.commerce) {
      const [c]=commerceRows;
      data.commerce=c.data;
      data.sales.forEach(s=>{s.customerId=data.commerce.saleCustomers[s.id]||null;});
    }
    if(ready.content) {
      const [c]=contentRows;
      data.products.forEach(p=>Object.assign(p,c.data[p.id]||{}));
      data.catalogContent=true;
    }
    if(ready.banners) {
      const [b]=bannerRows;
      data.banners=b.data;
    }
    if(ready.settings) {
      const [s]=settingsRows;
      data.paymentQr=s.data?.paymentQr||'';
    }
    return Response.json({mode:'neon',data,result},{headers});
  } catch(e) {
    const known=['Stock insuficiente.','Abre la caja antes de vender.','Datos inválidos.','Indica el efectivo contado.',
      'Estado de pedido inválido.','Cantidad de devolución inválida.','Producto repetido.','Producto repetido o inexistente.',
      'Datos de empleado inválidos.','Empleado inexistente.','Cierra el turno antes de desactivar.',
      'El empleado ya tiene turno o está inactivo.','No hay turno abierto.','El operador necesita un turno abierto.','El pago supera el saldo.'];
    const message=known.find(m=>e.message?.includes(m));
    const duplicate=e.code==='23505';
    return Response.json({error:duplicate?'El código, nombre o referencia ya existe.':message||'No se pudo completar la operación en Neon.'},{status:duplicate||message?400:500,headers});
  }
}
export async function GET(req){return handle(req,false);}
export async function POST(req){return handle(req,true);}
