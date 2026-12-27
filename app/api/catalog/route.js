import { neon } from '@neondatabase/serverless';
export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = {'Cache-Control':'no-store'};
  const whatsapp = (process.env.WHATSAPP_NUMBER || '').replace(/\D/g, '');
  if (!process.env.DATABASE_URL) return Response.json({mode:'demo',whatsapp},{headers});
  try {
    const sql = neon(process.env.DATABASE_URL);
    const products = await sql`SELECT id, name, category, size, price::float8 AS price, stock, image, color FROM mb_products ORDER BY name`;
    const [ready]=await sql`SELECT to_regprocedure('mb_effective_price(integer)') IS NOT NULL AS ready,
      to_regprocedure('mb_product_content_state()') IS NOT NULL AS content,
      to_regprocedure('mb_public_banners()') IS NOT NULL AS banners`;
    let banners=[];
    if(ready.banners) {
      const [b]=await sql`SELECT mb_public_banners() AS data`;
      banners=b.data;
    }
    if(ready.content) {
      const [content]=await sql`SELECT mb_product_content_state() AS data`;
      products.forEach(p=>Object.assign(p,content.data[p.id]||{}));
    }
    if(ready.ready) {
      const prices=await sql`SELECT id, mb_effective_price(id)::float8 AS price FROM mb_products`;
      const map=new Map(prices.map(p=>[p.id,p.price]));
      products.forEach(p=>{p.originalPrice=p.price;p.price=map.get(p.id);});
    }
    return Response.json({mode:'neon',products,whatsapp,banners},{headers});
  } catch {
    return Response.json({error:'No se pudo cargar el catálogo.'},{status:500,headers});
  }
}
