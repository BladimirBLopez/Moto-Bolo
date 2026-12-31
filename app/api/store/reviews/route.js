import { createHash, randomUUID } from 'node:crypto';
import { getDb } from '../../../../lib/db.js';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const headers = { 'Cache-Control': 'no-store' };
  if (!process.env.DATABASE_URL) return Response.json({ reviews: [] }, { headers });
  try {
    const sql = getDb();
    const filter=new URL(request.url).searchParams.get('tipo');
    const type=filter==='experiencias'?'EXPERIENCIA':filter==='productos'?'PRODUCTO':null;
    const reviews = await sql`SELECT r.id, r."nombreCliente" AS name, r.calificacion AS rating,
      r.comentario AS comment, r."tiempoUso" AS "timeUsed", r.tipo::text AS type,
      mp.name AS "productName", a.nombre AS "applicationName"
      FROM "Resena" r
      LEFT JOIN "Producto" p ON p.id = r."productoId" AND p.activo
      LEFT JOIN mb_products mp ON mp.source_product_id = p.id
      LEFT JOIN "AplicacionCds" a ON a.id = r."aplicacionId" AND a.activo
      WHERE r.aprobado AND (${type}::text IS NULL OR r.tipo::text=${type})
      ORDER BY r.destacado DESC, r."createdAt" DESC LIMIT 100`;
    return Response.json({ reviews }, { headers });
  } catch {
    return Response.json({ error: 'No se pudieron cargar las opiniones.' }, { status: 500, headers });
  }
}

export async function POST(request) {
  const headers = { 'Cache-Control': 'no-store' };
  if (!process.env.DATABASE_URL) return Response.json({ error: 'No se puede recibir opiniones ahora.' }, { status: 503, headers });
  try {
    const body = await request.json();
    if (String(body?.website || '').trim()) return Response.json({ ok: true }, { headers });
    const name = String(body?.name || '').trim();
    const comment = String(body?.comment || '').trim();
    const rating = Number(body?.rating);
    const productId = Number(body?.productId);
    const timeUsed = String(body?.timeUsed || '').trim();
    if (name.length < 2 || name.length > 80) return Response.json({ error: 'Ingresa un nombre de 2 a 80 caracteres.' }, { status: 400, headers });
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return Response.json({ error: 'Selecciona una calificación de 1 a 5 estrellas.' }, { status: 400, headers });
    if (comment.length < 5 || comment.length > 1000) return Response.json({ error: 'Escribe una opinión de 5 a 1000 caracteres.' }, { status: 400, headers });
    if (!Number.isInteger(productId) || productId < 1) return Response.json({ error: 'Producto no válido.' }, { status: 400, headers });
    if (timeUsed && !['Menos de 1 mes', '1 a 3 meses', 'Más de 3 meses'].includes(timeUsed)) return Response.json({ error: 'Tiempo de uso no válido.' }, { status: 400, headers });

    const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const ip = forwarded || request.headers.get('x-real-ip') || 'desconocida';
    const ipHash = createHash('sha256').update(ip).digest('hex');
    const sql = getDb();
    const [product] = await sql`SELECT mp.source_product_id FROM mb_products mp
      JOIN "Producto" source ON source.id = mp.source_product_id AND source.activo
      WHERE mp.id = ${productId} LIMIT 1`;
    if (!product?.source_product_id) return Response.json({ error: 'Producto no encontrado.' }, { status: 404, headers });
    const [existing] = await sql`SELECT 1 FROM "Resena" WHERE "ipHash" = ${ipHash} AND tipo::text = 'PRODUCTO'
      AND "productoId" = ${product.source_product_id} AND "createdAt" >= now() - interval '24 hours' LIMIT 1`;
    if (existing) return Response.json({ error: 'Ya recibimos una opinión para este producto durante las últimas 24 horas.' }, { status: 409, headers });
    await sql`INSERT INTO "Resena" (id, tipo, "nombreCliente", calificacion, comentario, "tiempoUso", "productoId", "ipHash", aprobado, destacado)
      VALUES (${`rev_${randomUUID()}`}, 'PRODUCTO'::"TipoResena", ${name}, ${rating}, ${comment}, ${timeUsed || null}, ${product.source_product_id}, ${ipHash}, false, false)`;
    return Response.json({ ok: true }, { status: 201, headers });
  } catch {
    return Response.json({ error: 'No se pudo enviar la opinión. Intenta nuevamente.' }, { status: 500, headers });
  }
}
