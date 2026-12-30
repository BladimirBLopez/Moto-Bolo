import { neon } from '@neondatabase/serverless';
import { uniquePublicProtocolLabels } from '../../../../../lib/publicContent';

export const dynamic = 'force-dynamic';

export async function GET(_request, { params }) {
  const { id: rawId } = await params;
  const numericId = Number(rawId);
  const headers = { 'Cache-Control': 'no-store' };
  if (!/^[a-z0-9-]+$/i.test(rawId || '')) {
    return Response.json({ error: 'Producto no válido.' }, { status: 400, headers });
  }
  if (!process.env.DATABASE_URL) {
    return Response.json({ images: [], information: [], protocols: [], reviews: [] }, { headers });
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    const [product] = await sql`SELECT p.source_product_id FROM mb_products p
      LEFT JOIN "Producto" source ON source.id = p.source_product_id
      WHERE p.id = ${Number.isInteger(numericId) && numericId > 0 ? numericId : -1} OR source.slug = ${rawId}
      LIMIT 1`;
    if (!product) return Response.json({ error: 'Producto no encontrado.' }, { status: 404, headers });
    if (!product.source_product_id) {
      return Response.json({ images: [], information: [], protocols: [], reviews: [] }, { headers });
    }

    const sourceId = product.source_product_id;
    const [images, protocols, reviews, relatedProducts] = await Promise.all([
      sql`SELECT url FROM "ImagenProducto" WHERE "productoId" = ${sourceId}
          ORDER BY orden, "createdAt"`,
      sql`SELECT DISTINCT p.id, p.titulo, p."imagenUrl" AS image
          FROM "Protocolo" p
          WHERE p.activo AND (p."productoId" = ${sourceId} OR EXISTS (
            SELECT 1 FROM "ProductoProtocolo" pp
            WHERE pp."productoId" = ${sourceId} AND pp."protocoloId" = p.id
          ))
          ORDER BY p.titulo`,
      sql`SELECT id, "nombreCliente" AS name, calificacion AS rating, comentario AS comment, "tiempoUso" AS "timeUsed"
          FROM "Resena" WHERE "productoId" = ${sourceId} AND aprobado AND tipo::text = 'PRODUCTO'
          ORDER BY "createdAt" DESC LIMIT 6`,
      sql`SELECT related.id, related.name, source.slug, related.image, related.price::float8 AS price
          FROM "Producto" source
          JOIN mb_products related ON related.source_product_id = source.id
          WHERE source.activo AND source."categoriaId" = (SELECT "categoriaId" FROM "Producto" WHERE id = ${sourceId})
            AND source.id <> ${sourceId}
          ORDER BY source."createdAt" DESC LIMIT 4`,
    ]);

    return Response.json({ images, protocols: uniquePublicProtocolLabels(protocols), reviews, relatedProducts }, { headers });
  } catch {
    return Response.json({ error: 'No se pudo cargar el detalle del producto.' }, { status: 500, headers });
  }
}
