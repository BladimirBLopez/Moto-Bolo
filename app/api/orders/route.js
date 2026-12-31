import { createHash } from 'node:crypto';
import { getDb } from '../../../lib/db.js';
export const dynamic='force-dynamic';
export async function POST(req) {
  if(!process.env.DATABASE_URL)return Response.json({error:'Modo demostración.'},{status:400});
  try {
    const body=await req.json();
    if(typeof body.requestId!=='string'||!body.requestId||body.requestId.length>100||!Array.isArray(body.items)||!body.items.length)
      return Response.json({error:'Revisa el pedido.'},{status:400});
    const items=body.items.map(i=>({productId:Number(i.productId),qty:Number(i.qty)}));
    if(items.some(i=>!Number.isInteger(i.productId)||!Number.isInteger(i.qty)||i.qty<1))
      return Response.json({error:'Revisa las cantidades.'},{status:400});
    const sql=getDb();
    const [limit]=await sql`SELECT to_regprocedure('mb_order_allow(text,text)') IS NOT NULL AS ready`;
    if(limit.ready){
      // Se guarda un resumen de la IP, no la IP.
      const ip=req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'desconocida';
      const visitor=createHash('sha256').update(ip).digest('hex');
      const [check]=await sql`SELECT mb_order_allow(${visitor},${body.requestId}) AS ok`;
      if(!check.ok)return Response.json({error:'Recibimos varios pedidos seguidos. Espera 10 minutos e inténtalo de nuevo.'},{status:429});
    }
    // Compatibility flag required by older mb_business_apply installations, not customer data.
    const action={type:'order',requestId:body.requestId,customer:'Cliente web',phone:'',adult:true,items};
    const rows=await sql`SELECT mb_business_apply(${JSON.stringify(action)}::jsonb) AS result`;
    const orderId=rows[0].result.orderId;
    const [receipt]=await sql`SELECT o.total::float8 AS total,
      COALESCE((SELECT jsonb_agg(jsonb_build_object('name',i.name,'qty',i.qty,'price',i.price) ORDER BY i.id)
        FROM mb_order_items i WHERE i.order_id=o.id),'[]'::jsonb) AS items
      FROM mb_orders o WHERE o.id=${orderId}`;
    return Response.json({orderId,...receipt});
  } catch(e) {
    const error=e.message?.includes('Stock insuficiente.')?'La disponibilidad cambió. Revisa tu pedido.':'No se pudo registrar el pedido. Comprueba que la migración esté aplicada.';
    return Response.json({error},{status:400});
  }
}
