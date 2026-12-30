import { neon } from '@neondatabase/serverless';
import { uniquePublicProtocolLabels } from '../../../../lib/publicContent';

export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  if (!process.env.DATABASE_URL) return Response.json({ protocols: [] }, { headers });
  try {
    const sql = neon(process.env.DATABASE_URL);
    const protocols = await sql`SELECT p.id, p.titulo, p."imagenUrl" AS image,
      COALESCE(products.items, '[]'::json) AS products,
      COALESCE(applications.items, '[]'::json) AS applications
      FROM "Protocolo" p
      LEFT JOIN LATERAL (
        SELECT json_agg(json_build_object('id', linked.id, 'name', linked.name, 'slug', linked.slug)) AS items FROM (
          SELECT DISTINCT mp.id, mp.name, product.slug FROM "Producto" product
          JOIN mb_products mp ON mp.source_product_id = product.id
          WHERE product.activo AND (product.id = p."productoId" OR EXISTS (
            SELECT 1 FROM "ProductoProtocolo" pp
            WHERE pp."productoId" = product.id AND pp."protocoloId" = p.id
          ))
        ) linked
      ) products ON true
      LEFT JOIN LATERAL (
        SELECT json_agg(json_build_object('id', a.id, 'name', a.nombre) ORDER BY ap.orden) AS items
        FROM "AplicacionProtocolo" ap
        JOIN "AplicacionCds" a ON a.id = ap."aplicacionId" AND a.activo
        WHERE ap."protocoloId" = p.id
      ) applications ON true
      WHERE p.activo ORDER BY p."createdAt" DESC`;
    return Response.json({ protocols: uniquePublicProtocolLabels(protocols) }, { headers });
  } catch {
    return Response.json({ error: 'No se pudieron cargar los protocolos.' }, { status: 500, headers });
  }
}
