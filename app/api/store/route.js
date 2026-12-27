import { neon } from '@neondatabase/serverless';
export const dynamic = 'force-dynamic';
const core = ['product','sale','stock','cash'];
const extended = ['productDetails','supplier','purchase','expense','cashMovement','orderStatus','return'];
async function businessReady(sql) {
  const rows = await sql`SELECT to_regprocedure('mb_business_state()') IS NOT NULL AS ready`;
  return rows[0].ready;
}
async function handle(req, action) {
  const headers = {'Cache-Control':'no-store'};
  if (!process.env.DATABASE_URL) return action
    ? Response.json({error:'Configura DATABASE_URL para usar Neon.'},{status:400,headers})
    : Response.json({mode:'demo'},{headers});
  try {
    const sql=neon(process.env.DATABASE_URL);
    const ready=await businessReady(sql);
    let result={};
    if(action) {
      const body=await req.json();
      if(!body || ![...core,...extended].includes(body.type))return Response.json({error:'Operación inválida.'},{status:400,headers});
      if(!ready && extended.includes(body.type))return Response.json({error:'Ejecuta db/002_business.sql en Neon para habilitar este módulo.'},{status:503,headers});
      if(ready) {
        const rows=await sql`SELECT mb_business_apply(${JSON.stringify(body)}::jsonb) AS result`;
        result=rows[0].result;
      } else await sql`SELECT mb_apply(${JSON.stringify(body)}::jsonb)`;
    }
    const rows=await sql`SELECT mb_state() AS data`;
    const data=rows[0].data;
    if(ready) {
      const business=await sql`SELECT mb_business_state() AS data`;
      data.business=business[0].data;
      data.products.forEach(p=>{p.barcode=data.business.barcodes[p.id]||'';});
    }
    return Response.json({mode:'neon',data,result},{headers});
  } catch(e) {
    const known=['Stock insuficiente.','Abre la caja antes de vender.','Datos inválidos.','Indica el efectivo contado.','Estado de pedido inválido.','Cantidad de devolución inválida.','Producto repetido.','Producto repetido o inexistente.'];
    const message=known.find(m=>e.message?.includes(m));
    const duplicate=e.code==='23505';
    return Response.json({error:duplicate?'El código, nombre o referencia ya existe.':message||'No se pudo completar la operación en Neon.'},{status:duplicate||message?400:500,headers});
  }
}
export async function GET(req) { return handle(req,false); }
export async function POST(req) { return handle(req,true); }
