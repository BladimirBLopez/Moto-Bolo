import { neon } from '@neondatabase/serverless';
import { COOKIE, MAX_AGE, createSession, deleteSession, getUser, readToken } from '../../../lib/auth';
import { verifyPassword } from '../../../lib/password';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const reply = (body, status = 200, cookie) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store', ...(cookie && { 'Set-Cookie': cookie }) },
});
const cookie = (value, age) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}`
  + (process.env.NODE_ENV === 'production' ? '; Secure' : '');

export async function GET(req) {
  if (!process.env.DATABASE_URL) return reply({ ok: process.env.NODE_ENV !== 'production', mode: 'demo' });
  try {
    const user = await getUser(readToken(req));
    return reply({ ok: Boolean(user), user: user ? { username: user.username, role: user.role } : null });
  } catch {
    return reply({ ok: false, user: null });
  }
}

export async function POST(req) {
  if (!process.env.DATABASE_URL) return reply({ error: 'Configura DATABASE_URL.' }, 503);
  try {
    const { username, password } = await req.json();
    if (typeof username !== 'string' || typeof password !== 'string' || password.length > 200)
      return reply({ error: 'Datos inválidos.' }, 400);
    const sql = neon(process.env.DATABASE_URL);
    // Cuenta el intento antes de comprobar la clave: 5 intentos y bloqueo de 15 minutos.
    const [user] = await sql`UPDATE mb_users SET
        failed_attempts = CASE WHEN locked_until <= now() THEN 1 ELSE failed_attempts + 1 END,
        locked_until = CASE WHEN locked_until <= now() THEN NULL
          WHEN failed_attempts >= 4 THEN now() + interval '15 minutes' ELSE NULL END
      WHERE lower(username) = lower(${username.trim()}) AND active
        AND (locked_until IS NULL OR locked_until <= now())
      RETURNING id, password_hash, role`;
    if (!user || !verifyPassword(password, user.password_hash))
      return reply({ error: 'Usuario o contraseña incorrectos, o acceso bloqueado por 15 minutos.' }, 401);
    await sql`UPDATE mb_users SET failed_attempts = 0, locked_until = NULL WHERE id = ${user.id}`;
    return reply({ ok: true }, 200, cookie(await createSession(sql, user.id), MAX_AGE));
  } catch {
    return reply({ error: 'No se pudo iniciar sesión.' }, 500);
  }
}

export async function DELETE(req) {
  try { await deleteSession(readToken(req)); }
  catch { return reply({ error: 'No se pudo cerrar la sesión.' }, 500); }
  return reply({ ok: true }, 200, cookie('', 0));
}
