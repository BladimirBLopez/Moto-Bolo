import { createHash, randomBytes } from 'node:crypto';
import { neon } from '@neondatabase/serverless';

export const COOKIE = 'mb_session';
export const MAX_AGE = 60 * 60 * 12;
const sha = value => createHash('sha256').update(value).digest('hex');

export const readToken = req =>
  (req.headers.get('cookie') || '').match(/(?:^|;\s*)mb_session=([a-f0-9]{64})/)?.[1];

export async function getUser(token) {
  if (!token || !process.env.DATABASE_URL) return null;
  const sql = neon(process.env.DATABASE_URL);
  const [user] = await sql`SELECT u.id, u.username, u.role, u.employee_id, e.name FROM mb_sessions s
    JOIN mb_users u ON u.id = s.user_id LEFT JOIN mb_employees e ON e.id = u.employee_id
    WHERE s.token_hash = ${sha(token)} AND s.expires_at > now() AND u.active AND (u.role = 'super_admin' OR e.active)`;
  return user || null;
}

export async function createSession(sql, userId) {
  const token = randomBytes(32).toString('hex');
  await sql`DELETE FROM mb_sessions WHERE expires_at <= now()`;
  await sql`INSERT INTO mb_sessions(token_hash, user_id, expires_at)
    VALUES (${sha(token)}, ${userId}, now() + make_interval(secs => ${MAX_AGE}))`;
  return token;
}

export async function deleteSession(token) {
  if (!token) return;
  const sql = neon(process.env.DATABASE_URL);
  await sql`DELETE FROM mb_sessions WHERE token_hash = ${sha(token)}`;
}

// Cajeros y administrador.
export async function requireStaff(req) {
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const user = await getUser(readToken(req));
    return user ? { user } : { denied: Response.json({ error: 'Inicia sesión para continuar.' }, { status: 401, headers }) };
  } catch {
    return { denied: Response.json({ error: 'No se pudo comprobar la sesión.' }, { status: 503, headers }) };
  }
}
// Devuelve una respuesta de error si no es el super administrador, o null si puede pasar.
export async function requireAdmin(req) {
  // Modo demostración solo en desarrollo: publicado sin base de datos, no se permite nada.
  if (!process.env.DATABASE_URL) {
    return process.env.NODE_ENV === 'production'
      ? Response.json({ error: 'Falta configurar la base de datos.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
      : null;
  }
  const headers = { 'Cache-Control': 'no-store' };
  try {
    const user = await getUser(readToken(req));
    if (user?.role === 'super_admin') return null;
    return Response.json({ error: 'Inicia sesión para continuar.' }, { status: 401, headers });
  } catch {
    return Response.json({ error: 'No se pudo comprobar la sesión.' }, { status: 503, headers });
  }
}
