import { neon } from '@neondatabase/serverless';
export const dynamic = 'force-dynamic';
async function handle(req, action) {
  const headers = {'Cache-Control':'no-store'};
  if (!process.env.DATABASE_URL) return action
    ? Response.json({error:'Configura DATABASE_URL para usar Neon.'},{status:400,headers})
    : Response.json({mode:'demo'},{headers});
  try {
    const sql = neon(process.env.DATABASE_URL);
    if (action) {
      const body = await req.json();
      if (!body || !['product','sale','stock','cash'].includes(body.type)) return Response.json({error:'Operación inválida.'},{status:400,headers});
      await sql`SELECT mb_apply(${JSON.stringify(body)}::jsonb)`;
    }
    const rows = await sql`SELECT mb_state() AS data`;
    return Response.json({mode:'neon',data:rows[0].data},{headers});
  } catch(e) {
    const known = ['Stock insuficiente.','Abre la caja antes de vender.','Datos inválidos.'];
    const message = known.find(m => e.message?.includes(m));
    return Response.json({error:message || 'No se pudo consultar Neon. Comprueba la conexión y ejecuta db/schema.sql.'},{status:message?400:500,headers});
  }
}
export async function GET(req) { return handle(req,false); }
export async function POST(req) { return handle(req,true); }
