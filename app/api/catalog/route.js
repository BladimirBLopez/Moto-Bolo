import { neon } from '@neondatabase/serverless';
export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = {'Cache-Control':'no-store'};
  const whatsapp = (process.env.WHATSAPP_NUMBER || '').replace(/\D/g, '');
  if (!process.env.DATABASE_URL) return Response.json({mode:'demo',whatsapp},{headers});
  try {
    const sql = neon(process.env.DATABASE_URL);
    const products = await sql`SELECT id, name, category, size, price::float8 AS price, stock, image, color FROM mb_products ORDER BY name`;
    return Response.json({mode:'neon',products,whatsapp},{headers});
  } catch {
    return Response.json({error:'No se pudo cargar el catálogo.'},{status:500,headers});
  }
}
