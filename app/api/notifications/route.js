import { requireAdmin } from '../../../lib/auth';
import { neon } from '@neondatabase/serverless';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'no-store'};
export async function GET(req){
  const denied=await requireAdmin(req);if(denied)return denied;
  if(!process.env.DATABASE_URL)return Response.json({demo:true,items:[]},{headers});
  try {
    const sql=neon(process.env.DATABASE_URL);
    const [ready]=await sql`SELECT to_regclass('mb_notifications') IS NOT NULL AS ready`;
    if(!ready.ready)return Response.json({migration:true,items:[]},{headers});
    const items=await sql`SELECT id::text,kind,reference_id AS "referenceId",message,
      created_at AS "createdAt",read_at AS "readAt" FROM mb_notifications ORDER BY id DESC LIMIT 100`;
    const [count]=await sql`SELECT count(*)::integer AS unread FROM mb_notifications WHERE read_at IS NULL`;
    return Response.json({items,unread:count.unread},{headers});
  } catch {return Response.json({error:'No se pudieron cargar las notificaciones.'},{status:500,headers});}
}
export async function POST(req){
  const denied=await requireAdmin(req);if(denied)return denied;
  if(!process.env.DATABASE_URL)return Response.json({error:'Modo demostración.'},{status:400,headers});
  try {
    const body=await req.json();
    const sql=neon(process.env.DATABASE_URL);
    if(body.all===true)await sql`UPDATE mb_notifications SET read_at=now() WHERE read_at IS NULL`;
    else if(typeof body.id==='string'&&/^\d+$/.test(body.id))
      await sql`UPDATE mb_notifications SET read_at=now() WHERE id=${body.id}::bigint AND read_at IS NULL`;
    else return Response.json({error:'Aviso inválido.'},{status:400,headers});
    return Response.json({ok:true},{headers});
  } catch {return Response.json({error:'No se pudo actualizar el aviso.'},{status:500,headers});}
}
