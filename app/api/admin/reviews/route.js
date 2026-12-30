import { neon } from '@neondatabase/serverless';
import { requireAdmin } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  if (!process.env.DATABASE_URL) return Response.json({ reviews: [] }, { headers: { 'Cache-Control': 'no-store' } });
  try {
    const sql = neon(process.env.DATABASE_URL);
    const reviews = await sql`SELECT r.id, r.tipo::text AS type, r."nombreCliente" AS name,
      r.calificacion AS rating, r.comentario AS comment, r."tiempoUso" AS "timeUsed",
      r.aprobado AS approved, r.destacado AS featured, r."createdAt" AS "createdAt",
      product.nombre AS "productName", application.nombre AS "applicationName"
      FROM "Resena" r
      LEFT JOIN "Producto" product ON product.id = r."productoId"
      LEFT JOIN "AplicacionCds" application ON application.id = r."aplicacionId"
      ORDER BY r.aprobado ASC, r."createdAt" DESC LIMIT 300`;
    return Response.json({ reviews }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return Response.json({ error: 'No se pudieron cargar las opiniones.' }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}

export async function PATCH(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  if (!process.env.DATABASE_URL) return Response.json({ error: 'No se puede guardar sin conexión a la base de datos.' }, { status: 503 });
  try {
    const body = await request.json();
    const id = String(body?.id || '');
    if (!id || id.length > 80 || typeof body?.approved !== 'boolean') {
      return Response.json({ error: 'Solicitud no válida.' }, { status: 400 });
    }
    const featured = body.approved && body.featured === true;
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`UPDATE "Resena" SET aprobado = ${body.approved}, destacado = ${featured}
      WHERE id = ${id} RETURNING id`;
    if (!rows.length) return Response.json({ error: 'Opinión no encontrada.' }, { status: 404 });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'No se pudo actualizar la opinión.' }, { status: 500 });
  }
}
