import { getDb } from '../../../../lib/db.js';
import { readPublicProtocols } from '../../../../lib/readPublicProtocols';

export const dynamic = 'force-dynamic';

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  if (!process.env.DATABASE_URL) return Response.json({ protocols: [] }, { headers });
  try {
    const sql = getDb();
    const protocols = await readPublicProtocols(sql);

    return Response.json({ protocols }, { headers });
  } catch {
    return Response.json({ error: 'No se pudieron cargar los protocolos.' }, { status: 500, headers });
  }
}
