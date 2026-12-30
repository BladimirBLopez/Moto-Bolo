import { neon } from '@neondatabase/serverless';
import { uniquePublicProtocolLabels } from '../../../../lib/publicContent';

export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  if (!process.env.DATABASE_URL) return Response.json({ applications: [] }, { headers });
  try {
    const sql = neon(process.env.DATABASE_URL);
    const applications = await sql`SELECT a.id, a.nombre, a."imagenUrl" AS image,
      COALESCE(rel.protocols, '[]'::json) AS protocols
      FROM "AplicacionCds" a
      LEFT JOIN LATERAL (
        SELECT json_agg(json_build_object('id', p.id, 'title', p.titulo) ORDER BY ap.orden) AS protocols
        FROM "AplicacionProtocolo" ap
        JOIN "Protocolo" p ON p.id = ap."protocoloId" AND p.activo
        WHERE ap."aplicacionId" = a.id
      ) rel ON true
      WHERE a.activo ORDER BY a.nombre`;
    const safeApplications = applications.map(item => ({
      ...item,
      protocols: uniquePublicProtocolLabels(item.protocols || [], 'title'),
    }));
    return Response.json({ applications: safeApplications }, { headers });
  } catch {
    return Response.json({ error: 'No se pudieron cargar las aplicaciones.' }, { status: 500, headers });
  }
}
