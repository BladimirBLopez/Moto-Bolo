import { neon } from '@neondatabase/serverless';
import { randomUUID } from 'node:crypto';
import { requireAdmin } from '../../../../lib/auth';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
const departments = new Set(['LA_PAZ','SANTA_CRUZ','COCHABAMBA','ORURO','POTOSI','CHUQUISACA','TARIJA','BENI','PANDO']);
const text = (value, max = 5000) => typeof value === 'string' && value.trim().length <= max ? value.trim() : '';
const validUrl = value => {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === 'https:' ? url.toString() : null; } catch { return null; }
};

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  if (!process.env.DATABASE_URL) return Response.json({ items: [] }, { headers });
  const type = new URL(request.url).searchParams.get('type');
  try {
    const sql = neon(process.env.DATABASE_URL);
    let items;
    if (type === 'branches') {
      items = await sql`SELECT id, departamento::text AS department, nombre AS name, direccion AS address,
        telefono AS phone, "googleMapsUrl" AS maps, "facebookUrl" AS facebook,
        "instagramUrl" AS instagram, "tiktokUrl" AS tiktok, activo AS active
        FROM "Sucursal" ORDER BY departamento, nombre`;
    } else if (type === 'applications') {
      items = await sql`SELECT id, nombre AS name, descripcion AS description, tratamiento AS treatment,
        "imagenUrl" AS image, activo AS active FROM "AplicacionCds" ORDER BY "createdAt" DESC`;
    } else if (type === 'protocols') {
      items = await sql`SELECT id, titulo AS title, contenido AS content, "imagenUrl" AS image,
        "videoUrl" AS video, activo AS active FROM "Protocolo" ORDER BY "createdAt" DESC`;
    } else return Response.json({ error: 'Módulo no válido.' }, { status: 400, headers });
    return Response.json({ items }, { headers });
  } catch {
    return Response.json({ error: 'No se pudo cargar el contenido. Verifica que las tablas de Dioxilife estén disponibles en DATABASE_URL.' }, { status: 503, headers });
  }
}

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  if (!process.env.DATABASE_URL) return Response.json({ error: 'Configura DATABASE_URL para guardar.' }, { status: 503, headers });
  try {
    const body = await request.json();
    const sql = neon(process.env.DATABASE_URL);
    if (body.type === 'branches') {
      if (!departments.has(body.department)) return Response.json({ error: 'Selecciona un departamento válido.' }, { status: 400, headers });
      const name = text(body.name, 120), address = text(body.address, 500), phone = text(body.phone, 80);
      const maps = validUrl(text(body.maps, 2048));
      if (body.maps && !maps) return Response.json({ error: 'El mapa debe usar una URL HTTPS válida.' }, { status: 400, headers });
      const [item] = await sql`INSERT INTO "Sucursal" (id, departamento, nombre, direccion, telefono, "googleMapsUrl", "facebookUrl", "instagramUrl", "tiktokUrl", activo)
        VALUES (${randomUUID()}, ${body.department}::"Departamento", ${name || null}, ${address || null}, ${phone || null}, ${maps},
          ${validUrl(text(body.facebook, 2048))}, ${validUrl(text(body.instagram, 2048))}, ${validUrl(text(body.tiktok, 2048))}, false)
        RETURNING id`;
      return Response.json({ id: item.id, ok: true }, { headers });
    }
    if (body.type === 'applications') {
      const name = text(body.name, 180);
      if (!name) return Response.json({ error: 'El nombre es obligatorio.' }, { status: 400, headers });
      const image = validUrl(text(body.image, 2048));
      if (body.image && !image) return Response.json({ error: 'La imagen debe usar una URL HTTPS válida.' }, { status: 400, headers });
      const [item] = await sql`INSERT INTO "AplicacionCds" (id, nombre, descripcion, tratamiento, "imagenUrl", activo)
        VALUES (${randomUUID()}, ${name}, ${text(body.description, 4000) || null}, ${text(body.treatment, 4000) || null}, ${image}, false) RETURNING id`;
      return Response.json({ id: item.id, ok: true }, { headers });
    }
    if (body.type === 'protocols') {
      const title = text(body.title, 180), content = text(body.content, 20000);
      if (!title || !content) return Response.json({ error: 'El título y el contenido son obligatorios.' }, { status: 400, headers });
      const image = validUrl(text(body.image, 2048)), video = validUrl(text(body.video, 2048));
      if ((body.image && !image) || (body.video && !video)) return Response.json({ error: 'Imagen y video deben usar URL HTTPS válidas.' }, { status: 400, headers });
      const [item] = await sql`INSERT INTO "Protocolo" (id, titulo, contenido, "imagenUrl", "fotoPerfilUrl", "videoUrl", activo, "updatedAt")
        VALUES (${randomUUID()}, ${title}, ${content}, ${image}, ${image}, ${video}, false, now()) RETURNING id`;
      return Response.json({ id: item.id, ok: true }, { headers });
    }
    return Response.json({ error: 'Módulo no válido.' }, { status: 400, headers });
  } catch {
    return Response.json({ error: 'No se pudo guardar. Comprueba el esquema de Dioxilife y vuelve a intentar.' }, { status: 503, headers });
  }
}

export async function PATCH(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  if (!process.env.DATABASE_URL) return Response.json({ error: 'Configura DATABASE_URL para guardar.' }, { status: 503, headers });
  try {
    const body = await request.json();
    const id = text(body.id, 100);
    if (!id || typeof body.active !== 'boolean') return Response.json({ error: 'Estado no válido.' }, { status: 400, headers });
    const sql = neon(process.env.DATABASE_URL);
    let rows;
    if (body.type === 'branches') rows = await sql`UPDATE "Sucursal" SET activo = ${body.active} WHERE id = ${id} RETURNING id`;
    else if (body.type === 'applications') rows = await sql`UPDATE "AplicacionCds" SET activo = ${body.active} WHERE id = ${id} RETURNING id`;
    else if (body.type === 'protocols' && body.active === false) rows = await sql`UPDATE "Protocolo" SET activo = false, "updatedAt" = now() WHERE id = ${id} RETURNING id`;
    else if (body.type === 'protocols') return Response.json({ error: 'La publicación de protocolos requiere la validación clínica del módulo Dioxilife.' }, { status: 400, headers });
    else return Response.json({ error: 'Módulo no válido.' }, { status: 400, headers });
    if (!rows.length) return Response.json({ error: 'No se encontró el registro.' }, { status: 404, headers });
    return Response.json({ ok: true }, { headers });
  } catch {
    return Response.json({ error: 'No se pudo actualizar el registro.' }, { status: 503, headers });
  }
}
