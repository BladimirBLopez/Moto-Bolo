import { neon } from '@neondatabase/serverless';
import { uniquePublicProtocolLabels } from '../../../../lib/publicContent';

export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  if (!process.env.DATABASE_URL) {
    return Response.json({ applications: [], protocols: [], reviews: [], branches: [] }, { headers });
  }

  try {
    const sql = neon(process.env.DATABASE_URL);
    const [applications, protocols, reviews, branches] = await Promise.all([
      sql`SELECT a.id, a.nombre, a."imagenUrl" AS image,
                 COALESCE(rel.protocols, '[]'::json) AS protocols
          FROM "AplicacionCds" a
          LEFT JOIN LATERAL (
            SELECT json_agg(json_build_object('id', p.id, 'title', p.titulo) ORDER BY ap.orden) AS protocols
            FROM "AplicacionProtocolo" ap JOIN "Protocolo" p ON p.id = ap."protocoloId" AND p.activo
            WHERE ap."aplicacionId" = a.id
          ) rel ON true
          WHERE a.activo ORDER BY a."createdAt" DESC LIMIT 4`,
      sql`SELECT p.id, p.titulo, p."imagenUrl" AS image,
                 COALESCE(rel.products, '[]'::json) AS products
          FROM "Protocolo" p
          LEFT JOIN LATERAL (
            SELECT json_agg(json_build_object('id', linked.id, 'name', linked.name)) AS products
            FROM (
              SELECT DISTINCT mp.id, mp.name FROM "Producto" product
              JOIN mb_products mp ON mp.source_product_id = product.id
              WHERE product.activo AND (product.id = p."productoId" OR EXISTS (
                SELECT 1 FROM "ProductoProtocolo" pp
                WHERE pp."productoId" = product.id AND pp."protocoloId" = p.id
              ))
            ) linked
          ) rel ON true
          WHERE p.activo ORDER BY p."createdAt" DESC LIMIT 3`,
      sql`SELECT r.id, r."nombreCliente" AS name, r.calificacion AS rating, r.comentario AS comment,
                 r."tiempoUso" AS "timeUsed", r.tipo::text AS type, mp.name AS "productName", a.nombre AS "applicationName"
          FROM "Resena" r
          LEFT JOIN "Producto" p ON p.id = r."productoId" AND p.activo
          LEFT JOIN mb_products mp ON mp.source_product_id = p.id
          LEFT JOIN "AplicacionCds" a ON a.id = r."aplicacionId" AND a.activo
          WHERE r.aprobado AND r.destacado AND r.tipo::text = 'EXPERIENCIA'
          ORDER BY r."createdAt" DESC LIMIT 3`,
      sql`SELECT id, departamento, nombre, direccion, telefono, "googleMapsUrl" AS maps,
                 "facebookUrl" AS facebook, "instagramUrl" AS instagram, "tiktokUrl" AS tiktok
          FROM "Sucursal" WHERE activo
          ORDER BY departamento, nombre`,
    ]);

    const publicApplications = applications.map(item => ({
      ...item,
      protocols: uniquePublicProtocolLabels(item.protocols || [], 'title'),
    }));
    const publicProtocols = uniquePublicProtocolLabels(protocols);
    const departmentNames = { LA_PAZ: 'La Paz', SANTA_CRUZ: 'Santa Cruz', COCHABAMBA: 'Cochabamba', ORURO: 'Oruro', POTOSI: 'Potosí', CHUQUISACA: 'Chuquisaca', TARIJA: 'Tarija', BENI: 'Beni', PANDO: 'Pando' };
    const publicBranches = branches.map(item => ({ ...item, departamento: departmentNames[item.departamento] || item.departamento }));
    return Response.json({ applications: publicApplications, protocols: publicProtocols, reviews, branches: publicBranches }, { headers });
  } catch {
    return Response.json({ error: 'No se pudo cargar el contenido de la tienda.' }, { status: 500, headers });
  }
}
