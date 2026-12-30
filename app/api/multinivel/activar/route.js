import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
const hash = token => createHash('sha256').update(token).digest('hex');

export async function GET(request) {
  const token = new URL(request.url).searchParams.get('token') || '';
  if (!/^[a-f0-9]{64}$/.test(token)) return Response.json({ error: 'El enlace de activación no es válido.' }, { status: 400, headers });
  if (!process.env.DATABASE_URL) return Response.json({ error: 'No se pudo validar el enlace.' }, { status: 503, headers });
  try {
    const sql = neon(process.env.DATABASE_URL);
    const [member] = await sql`SELECT nombres AS name, apellidos AS surname, email FROM "Miembro"
      WHERE "tokenActivacionHash" = ${hash(token)} AND "tokenActivacionExpira" > now() AND activado = false LIMIT 1`;
    if (!member) return Response.json({ error: 'El enlace venció o ya fue utilizado. Solicita uno nuevo al administrador.' }, { status: 410, headers });
    return Response.json({ member }, { headers });
  } catch { return Response.json({ error: 'No se pudo validar el enlace.' }, { status: 503, headers }); }
}

export async function POST(request) {
  if (!process.env.DATABASE_URL) return Response.json({ error: 'No se pudo activar la cuenta.' }, { status: 503, headers });
  try {
    const body = await request.json();
    const token = String(body?.token || ''), password = String(body?.password || '');
    if (!/^[a-f0-9]{64}$/.test(token) || password.length < 8 || password.length > 128) return Response.json({ error: 'El enlace o la contraseña no son válidos.' }, { status: 400, headers });
    const passwordHash = await bcrypt.hash(password, 12);
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`UPDATE "Miembro" SET "passwordHash" = ${passwordHash}, activado = true,
      "fechaActivacion" = now(), "tokenActivacionHash" = null, "tokenActivacionExpira" = null, "updatedAt" = now()
      WHERE "tokenActivacionHash" = ${hash(token)} AND "tokenActivacionExpira" > now() AND activado = false RETURNING id`;
    if (!rows.length) return Response.json({ error: 'El enlace venció o ya fue utilizado. Solicita uno nuevo al administrador.' }, { status: 410, headers });
    return Response.json({ ok: true }, { headers });
  } catch { return Response.json({ error: 'No se pudo activar la cuenta.' }, { status: 503, headers }); }
}
