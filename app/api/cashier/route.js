import { neon } from '@neondatabase/serverless';
import { requireStaff } from '../../../lib/auth';
import { cashierAction } from '../../../lib/cashier';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// Nunca envía costos, utilidades ni el efectivo esperado (cierre a ciegas).
async function view(sql) {
  const products = await sql`SELECT id, name, size, stock, mb_effective_price(id)::float8 AS price FROM mb_products ORDER BY name`;
  const [cash] = await sql`SELECT is_open AS open FROM mb_cash WHERE id = 1`;
  return { products, open: !!cash?.open };
}

export async function GET(req) {
  const { denied } = await requireStaff(req);
  if (denied) return denied;
  try { return reply(await view(neon(process.env.DATABASE_URL))); }
  catch { return reply({ error: 'No se pudo cargar la caja.' }, 500); }
}

export async function POST(req) {
  const { user, denied } = await requireStaff(req);
  if (denied) return denied;
  try {
    const action = cashierAction(await req.json());
    if (!action) return reply({ error: 'Operación no permitida.' }, 400);
    const sql = neon(process.env.DATABASE_URL);
    if (action.type === 'sale' && user.employee_id) {
      const [shift] = await sql`SELECT 1 FROM mb_employee_shifts WHERE employee_id = ${user.employee_id} AND ended_at IS NULL`;
      if (shift) action.employeeId = user.employee_id;
    }
    await sql`SELECT mb_reporting_apply(${JSON.stringify(action)}::jsonb)`;
    return reply(await view(sql));
  } catch (error) {
    return reply({ error: error.code === 'P0001' ? error.message : 'No se pudo completar la operación.' }, 400);
  }
}
