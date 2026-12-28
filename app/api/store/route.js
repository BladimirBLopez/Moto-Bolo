import { requireAdmin } from '../../../lib/auth';
import { neon } from '@neondatabase/serverless';
import { productEditValues, insertProduct, updateProduct } from '../../../lib/productEdit';
import { catalogProductFields } from '../../../lib/catalog';
export const dynamic = 'force-dynamic';
const core=['product','sale','stock','cash'];
const commercial=['productDetails','supplier','purchase','expense','cashMovement','orderStatus','return'];
const staff=['employee','employeeActive','shiftStart','shiftEnd'];
const commerce=['customer','supplierPayment','promotion','promotionActive'];
async function handle(req,action) {
  const denied=await requireAdmin(req);if(denied)return denied;
  const headers={'Cache-Control':'no-store'};
  if(!process.env.DATABASE_URL)return action
    ? Response.json({error:'Configura DATABASE_URL para usar Neon.'},{status:400,headers})
    : Response.json({mode:'demo'},{headers});
  try {
    const sql=neon(process.env.DATABASE_URL);
    const [ready]=await sql`SELECT to_regprocedure('mb_business_state()') IS NOT NULL AS business,
      to_regprocedure('mb_employee_state()') IS NOT NULL AS staff,
      to_regprocedure('mb_commerce_state()') IS NOT NULL AS commerce,
      to_regprocedure('mb_product_content_state()') IS NOT NULL AS content,
      to_regprocedure('mb_banner_state()') IS NOT NULL AS banners,
      to_regprocedure('mb_store_settings_state()') IS NOT NULL AS settings`;
    let result={};
    if(action) {
      const body=await req.json();
      if(!body||![...core,...commercial,...staff,...commerce,'productContent','productEdit','bannerSave','bannerActive','paymentQrSave'].includes(body.type))return Response.json({error:'Operación inválida.'},{status:400,headers});
      if(['product','productEdit'].includes(body.type)&&body.product&&typeof body.product==='object'){
        const catalog=await sql`SELECT category,size FROM mb_products ORDER BY id`;
        body.product=catalogProductFields(body.product,catalog);
      }
      if(body.type==='product'&&ready.business&&ready.content){
        const stock=Number(body.product?.stock),key=body.requestId;
        if(!Number.isInteger(stock)||stock<0||stock>2147483647||typeof key!=='string'||!key||key.length>100)
          return Response.json({error:'Datos inválidos.'},{status:400,headers});
        let p;try{p=productEditValues(body.product);}catch{return Response.json({error:'Datos inválidos.'},{status:400,headers});}
        await insertProduct(sql,p,stock,key);
      } else if(body.type==='productEdit'){
        if(!ready.business||!ready.content)return Response.json({error:'Faltan las migraciones de catálogo.'},{status:503,headers});
        const id=Number(body.productId),key=body.requestId;
        if(!Number.isInteger(id)||id<1||typeof key!=='string'||!key||key.length>100)
          return Response.json({error:'Datos inválidos.'},{status:400,headers});
        let p;try{p=productEditValues(body.product);}catch{return Response.json({error:'Datos inválidos.'},{status:400,headers});}
        const [edit]=await updateProduct(sql,p,id,key);
        if(!edit.found)return Response.json({error:'Producto inexistente.'},{status:400,headers});
      } else if(['bannerSave','bannerActive'].includes(body.type)) {
        if(!ready.banners)return Response.json({error:'Ejecuta db/006_banners.sql en Neon.'},{status:503,headers});
        const rows=await sql`SELECT mb_banner_apply(${JSON.stringify(body)}::jsonb) AS result`;
        result=rows[0].result;
      } else if(body.type==='paymentQrSave') {
        if(!ready.settings)return Response.json({error:'Ejecuta db/010_payment_qr.sql en Neon.'},{status:503,headers});
        const rows=await sql`SELECT mb_store_settings_apply(${JSON.stringify(body)}::jsonb) AS result`;
        result=rows[0].result;
      } else {
      if(!ready.content&&body.type==='productContent')return Response.json({error:'Ejecuta db/005_catalog.sql en Neon.'},{status:503,headers});
      if(!ready.commerce&&(commerce.includes(body.type)||body.customerId))return Response.json({error:'Ejecuta db/004_commerce.sql en Neon.'},{status:503,headers});
      if(!ready.business&&commercial.includes(body.type))return Response.json({error:'Ejecuta db/002_business.sql en Neon.'},{status:503,headers});
      if(!ready.staff&&(staff.includes(body.type)||body.employeeId))return Response.json({error:'Ejecuta db/003_employees.sql en Neon.'},{status:503,headers});
      if(ready.business) {
        const rows=await sql`SELECT mb_business_apply(${JSON.stringify(body)}::jsonb) AS result`;
        result=rows[0].result;
      } else await sql`SELECT mb_apply(${JSON.stringify(body)}::jsonb)`;
      }
    }
    const rows=await sql`SELECT mb_state() AS data`;
    const data=rows[0].data;
    if(ready.business) {
      const [b]=await sql`SELECT mb_business_state() AS data`;
      data.business=b.data;data.products.forEach(p=>{p.barcode=data.business.barcodes[p.id]||'';});
    }
    if(ready.staff) {
      const [s]=await sql`SELECT mb_employee_state() AS data`;
      data.staff=s.data;
      data.sales.forEach(s=>{s.employeeId=data.staff.saleEmployees[s.id]||null;});
    }
    if(ready.commerce) {
      const [c]=await sql`SELECT mb_commerce_state() AS data`;
      data.commerce=c.data;
      data.sales.forEach(s=>{s.customerId=data.commerce.saleCustomers[s.id]||null;});
    }
    if(ready.content) {
      const [c]=await sql`SELECT mb_product_content_state() AS data`;
      data.products.forEach(p=>Object.assign(p,c.data[p.id]||{}));
      data.catalogContent=true;
    }
    if(ready.banners) {
      const [b]=await sql`SELECT mb_banner_state() AS data`;
      data.banners=b.data;
    }
    if(ready.settings) {
      const [s]=await sql`SELECT mb_store_settings_state() AS data`;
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
