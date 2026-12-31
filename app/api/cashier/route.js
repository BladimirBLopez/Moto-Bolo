import { neon } from '@neondatabase/serverless';
import { requireStaff } from '../../../lib/auth';
import { cashierAction } from '../../../lib/cashier';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// Nunca envía costos, utilidades ni el efectivo esperado (cierre a ciegas).
async function view(sql, user) {
  const products = await sql`SELECT id, name, size, stock, mb_effective_price(id)::float8 AS price FROM mb_products p WHERE COALESCE(to_jsonb(p)->>'active','true')<>'false' ORDER BY name`;
  const [cash] = await sql`SELECT is_open AS open FROM mb_cash WHERE id = 1`;
  const [shift] = await sql`SELECT s.employee_id, e.name FROM mb_employee_shifts s
    JOIN mb_employees e ON e.id = s.employee_id WHERE s.ended_at IS NULL LIMIT 1`;
  const owner = cash?.open && user.employee_id && shift && shift.employee_id !== user.employee_id ? shift.name : null;
  return { products, open: !!cash?.open, owner };
}

export async function GET(req) {
  const { user, denied } = await requireStaff(req);
  if (denied) return denied;
  try { return reply(await view(neon(process.env.DATABASE_URL), user)); }
  catch { return reply({ error: 'No se pudo cargar la caja.' }, 500); }
}

export async function POST(req) {
  const { user, denied } = await requireStaff(req);
  if (denied) return denied;
  try {
    const action = cashierAction(await req.json());
    if (!action) return reply({ error: 'Operación no permitida.' }, 400);
    const sql = neon(process.env.DATABASE_URL);
    if (!user.employee_id) await sql`SELECT mb_reporting_apply(${JSON.stringify(action)}::jsonb)`; // administrador
    else {
      const [ready] = await sql`SELECT to_regprocedure('mb_cashier_apply(jsonb,integer)') IS NOT NULL AS ok`;
      if (!ready.ok) return reply({ error: 'Falta ejecutar db/019_cash_shift.sql en Neon.' }, 503);
      await sql`SELECT mb_cashier_apply(${JSON.stringify(action)}::jsonb, ${user.employee_id})`;
    }
    return reply(await view(sql, user));
  } catch (error) {
    return reply({ error: error.code === 'P0001' ? error.message : 'No se pudo completar la operación.' }, 400);
  }
}
