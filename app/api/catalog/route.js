import { normalizeBoliviaPhone } from '../../../lib/whatsapp';
import { getDb } from '../../../lib/db.js';
export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = {'Cache-Control':'no-store'};
  const whatsapp = normalizeBoliviaPhone(process.env.WHATSAPP_NUMBER);
  if (!process.env.DATABASE_URL) return Response.json({mode:'demo',whatsapp},{headers});
  try {
    const sql = getDb();
    const [schema] = await sql`SELECT
      to_regclass('"Producto"') IS NOT NULL AS source_products,
      to_regclass('"Banner"') IS NOT NULL AS source_banners`;
    const products = schema.source_products
      ? await sql`SELECT p.id, p.name, p.category, p.size, p.price::float8 AS price,
          p.stock, p.image, p.color, source.slug,
          COALESCE(source."enPromocion", false) AS source_promotion,
          source."precioPromocion"::float8 AS source_promotion_price
          FROM mb_products p
          LEFT JOIN "Producto" source ON source.id = p.source_product_id
          WHERE COALESCE(to_jsonb(p)->>'active','true')<>'false'
          ORDER BY source.orden NULLS LAST, p.name`
      : await sql`SELECT id, name, category, size, price::float8 AS price,
          stock, image, color, NULL::text AS slug,
          false AS source_promotion, NULL::float8 AS source_promotion_price
          FROM mb_products p WHERE COALESCE(to_jsonb(p)->>'active','true')<>'false' ORDER BY name`;
    const [ready]=await sql`SELECT to_regprocedure('mb_effective_price(integer)') IS NOT NULL AS ready,
      to_regprocedure('mb_product_content_state()') IS NOT NULL AS content,
      to_regprocedure('mb_public_banners()') IS NOT NULL AS banners`;
    let banners=[];
    if(ready.banners) {
      const [b]=await sql`SELECT mb_public_banners() AS data`;
      banners=b.data;
    }
    if(!banners.length && schema.source_banners) {
      const sourceBanners=await sql`SELECT id, COALESCE(NULLIF(trim(titulo), ''), NULLIF(trim(subtitulo), ''), 'Banner Dioxilife') AS name,
        titulo AS title, subtitulo AS subtitle,
        "textoBoton" AS "buttonLabel", "linkBoton" AS link, "mensajeWhatsapp" AS "whatsappMessage",
        "tipoBoton" AS "buttonType", "imagenUrl" AS image FROM "Banner"
        WHERE activo AND NULLIF(trim("imagenUrl"), '') IS NOT NULL ORDER BY "createdAt" DESC`;
      banners=sourceBanners;
    }
    if(ready.content) {
      const [content]=await sql`SELECT mb_product_content_state() AS data`;
      products.forEach(p=>Object.assign(p,content.data[p.id]||{}));
    }
    const localPrices=ready.ready
      ? await sql`SELECT id, mb_effective_price(id)::float8 AS price FROM mb_products`
      : [];
    const localPriceById=new Map(localPrices.map(p=>[p.id,p.price]));
    products.forEach(p=>{
      p.originalPrice=p.price;
      const localPrice=localPriceById.get(p.id);
      const sourcePrice=Number(p.source_promotion_price);
      p.price=localPrice<p.originalPrice
        ? localPrice
        : p.source_promotion&&sourcePrice>0&&sourcePrice<p.originalPrice
          ? sourcePrice
          : p.originalPrice;
      delete p.source_promotion;
      delete p.source_promotion_price;
    });
    return Response.json({mode:'neon',products,whatsapp,banners},{headers});
  } catch {
    return Response.json({error:'No se pudo cargar el catálogo.'},{status:500,headers});
  }
}
