import { getDb } from '../../../../lib/db.js';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { requireAdmin } from '../../../../lib/auth';
import { construirReporteIndividualAdmin } from '../../../../lib/pruebas-alimentos/reporte-individual-admin';

export const dynamic = 'force-dynamic';
const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  Vary: 'Cookie',
};

export async function GET(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  if (!process.env.DATABASE_URL) return Response.json({ error: 'Configura DATABASE_URL para consultar los registros.' }, { status: 503, headers });

  const type = new URL(request.url).searchParams.get('type');
  const sql = getDb();
  try {
    if (type === 'overview') {
      const [overview] = await sql`SELECT
        (SELECT count(*)::int FROM "SeguimientoCliente" WHERE estado='PENDIENTE') AS waiting,
        (SELECT count(*)::int FROM "SeguimientoCliente" WHERE estado='ACTIVO') AS ongoing,
        (SELECT count(*)::int FROM "Resena" WHERE aprobado=false) AS reviews,
        (SELECT count(*)::int FROM "Miembro" WHERE estado='ACTIVO' AND activado) AS members,
        (SELECT coalesce(sum(monto),0) FROM "ComisionMultinivel" WHERE estado='PENDIENTE') AS commissions`;
      return Response.json(overview,{headers});
    }
    if (type === 'multilevel') {
      const [members, commissions] = await Promise.all([
        sql`SELECT m.id, m.nombres AS name, m.apellidos AS surname, m.email, m.telefono AS phone,
          m."codigoReferido" AS referralCode, m.estado::text AS status, m."createdAt" AS "createdAt",
          m.activado AS activated,
          p.nombres AS sponsorName, p.apellidos AS "sponsorSurname",
          COALESCE(c.pending, 0) AS "pendingCommission"
          FROM "Miembro" m LEFT JOIN "Miembro" p ON p.id = m."patrocinadorId"
          LEFT JOIN (SELECT "beneficiarioId", sum(monto) AS pending FROM "ComisionMultinivel" WHERE estado::text = 'PENDIENTE' GROUP BY "beneficiarioId") c ON c."beneficiarioId" = m.id
          ORDER BY m."createdAt" DESC`,
        sql`SELECT c.id, c.nivel AS level, c.monto AS amount, c.estado::text AS status,
          c."createdAt" AS "createdAt", b.nombres AS "beneficiaryName", b.apellidos AS "beneficiarySurname",
          o.nombres AS "originName", o.apellidos AS "originSurname", c.concepto AS concept
          FROM "ComisionMultinivel" c JOIN "Miembro" b ON b.id = c."beneficiarioId"
          JOIN "Miembro" o ON o.id = c."origenMiembroId" ORDER BY c."createdAt" DESC LIMIT 100`,
      ]);
      const [memberSummary] = await sql`SELECT count(*)::int AS total, count(*) FILTER (WHERE estado::text = 'ACTIVO')::int AS active,
        count(*) FILTER (WHERE activado = true)::int AS activated FROM "Miembro"`;
      const [ordersSummary] = await sql`SELECT count(*)::int AS count, COALESCE(sum("totalCV"), 0) AS cv, COALESCE(sum("totalPV"), 0) AS pv
        FROM "Pedido" WHERE estado::text IN ('PAGADO', 'COMPLETADO')`;
      const commissionSummary = await sql`SELECT estado::text AS status, count(*)::int AS count, COALESCE(sum(monto), 0) AS amount
        FROM "ComisionMultinivel" GROUP BY estado ORDER BY estado`;
      const network = await sql`WITH RECURSIVE red AS (
        SELECT m.id, m.nombres AS name, m.apellidos AS surname, m.email, m."codigoReferido" AS "referralCode",
          m."patrocinadorId" AS "sponsorId", m.estado::text AS status, 0 AS level, ARRAY[m.id]::text[] AS visited
          FROM "Miembro" m WHERE m."patrocinadorId" IS NULL AND m.estado::text = 'ACTIVO' AND m.activado = true
        UNION ALL
        SELECT child.id, child.nombres, child.apellidos, child.email, child."codigoReferido", child."patrocinadorId",
          child.estado::text, red.level + 1, red.visited || child.id
          FROM "Miembro" child JOIN red ON child."patrocinadorId" = red.id
          WHERE red.level < 3 AND child.estado::text = 'ACTIVO' AND child.activado = true AND NOT child.id = ANY(red.visited)
      ) SELECT r.id, r.name, r.surname, r.email, r."referralCode", r."sponsorId", sponsor.nombres AS "sponsorName",
        sponsor.apellidos AS "sponsorSurname", r.status, r.level FROM red r
        LEFT JOIN "Miembro" sponsor ON sponsor.id = r."sponsorId" ORDER BY r.level, r.name LIMIT 500`;
      return Response.json({ members, commissions, network, summary: { members: memberSummary, orders: ordersSummary, commissions: commissionSummary } }, { headers });
    }
    if (type === 'foodTests') {
      const clientId = new URL(request.url).searchParams.get('clientId');
      if (clientId && !/^[A-Za-z0-9_-]{5,128}$/.test(clientId)) return Response.json({ error: 'Cliente no válido.' }, { status: 400, headers });
      const [clients, measurements] = await Promise.all([
        sql`SELECT c.id, c.nombre AS name, c.telefono AS phone, c."tokenExpiraAt" AS "tokenExpiresAt",
          c."tokenRevocadoAt" IS NULL AND c."tokenExpiraAt" > now() AS "accessActive",
          count(r.id)::int AS "measurementCount", max(r.fecha) AS "lastMeasurement"
          FROM "ClientePruebaAlimento" c LEFT JOIN "RegistroPruebaAlimento" r ON r."clienteId" = c.id
          GROUP BY c.id ORDER BY (c.id=${clientId}::text) DESC, c."createdAt" DESC LIMIT 100`,
        clientId
          ? sql`SELECT r.id, r."clienteId" AS "clientId", r.fecha AS date, r.alimento AS food, r.cantidad AS amount,
          r."horaMedicionDespues" AS "measuredAt",
          r."glucosaAntes" AS "glucoseBefore", r."glucosaDespues" AS "glucoseAfter",
          c.nombre AS "clientName", c.telefono AS phone FROM "RegistroPruebaAlimento" r
          JOIN "ClientePruebaAlimento" c ON c.id = r."clienteId" WHERE r."clienteId" = ${clientId} ORDER BY r.fecha DESC, r."createdAt" DESC LIMIT 500`
          : sql`SELECT r.id, r."clienteId" AS "clientId", r.fecha AS date, r.alimento AS food, r.cantidad AS amount,
          r."glucosaAntes" AS "glucoseBefore", r."glucosaDespues" AS "glucoseAfter",
          c.nombre AS "clientName", c.telefono AS phone FROM "RegistroPruebaAlimento" r
          JOIN "ClientePruebaAlimento" c ON c.id = r."clienteId" ORDER BY r.fecha DESC, r."createdAt" DESC LIMIT 100`,
      ]);
      if(!clientId)return Response.json({clients,measurements},{headers});
      const client=clients.find(item=>item.id===clientId);
      if(!client)return Response.json({error:'No se encontró el paciente.'},{status:404,headers});
      // Build the report from this same snapshot, without requerying patient data.
      let report=null;
      try {
        report=await construirReporteIndividualAdmin({
          buscarCliente:async()=>({id:client.id,nombre:client.name}),
          listarRegistros:async(id,limit)=>measurements.filter(row=>row.clientId===id).slice(0,limit).map(row=>({
            alimento:row.food,glucosaAntes:Number(row.glucoseBefore),
            glucosaDespues:row.glucoseAfter==null?null:Number(row.glucoseAfter),
            horaMedicionDespues:row.measuredAt?new Date(row.measuredAt):null
          }))
        },clientId);
      } catch {
        return Response.json({clients,measurements,reportError:'No se pudo preparar el PDF. Revisa los datos y las fechas de las mediciones.'},{headers});
      }
      return Response.json({clients,measurements,report},{headers});
    }
    if (type === 'followUp') {
      const [plans, clients, groups, activities, groupMembers] = await Promise.all([
        sql`SELECT p.id, p.nombre AS name, p.descripcion AS description, p."duracionDias" AS "durationDays",
          p.estado::text AS status, count(DISTINCT s.id)::int AS "clientCount", count(DISTINCT g.id)::int AS "groupCount",
          count(DISTINCT a.id)::int AS "activityCount",
          count(DISTINCT a.id) FILTER (WHERE a.activo = true)::int AS "activeActivityCount"
          FROM "PlanSeguimiento" p LEFT JOIN "SeguimientoCliente" s ON s."planId" = p.id
          LEFT JOIN "GrupoSeguimiento" g ON g."planId" = p.id
          LEFT JOIN "ActividadPlan" a ON a."planId" = p.id
          WHERE p."esCopiaGrupo" = false GROUP BY p.id ORDER BY p."ordenVisual" NULLS LAST, p."createdAt" DESC LIMIT 100`,
        sql`SELECT s.id, COALESCE(s."nombreCliente", p."nombreCliente", 'Sin nombre') AS name,
          COALESCE(s."telefonoCliente", p."telefonoCliente") AS phone, s."nombrePlan" AS plan,
          s.estado::text AS status, s."duracionDias" AS "durationDays", s."fechaInicio" AS "startDate",
          s."fechaFinalizado" AS "finishedAt", s."createdAt" AS "createdAt",
          EXISTS (SELECT 1 FROM "MiembroGrupoSeguimiento" mg WHERE mg."seguimientoId" = s.id) AS "isGroupMember",
          s."pausadoAt" AS "pausedAt"
          FROM "SeguimientoCliente" s LEFT JOIN "Pedido" p ON p.id = s."pedidoId"
          ORDER BY s."createdAt" DESC LIMIT 100`,
        sql`SELECT g.id, g.nombre AS name, g.objetivo AS objective, g."fechaInicio" AS "startDate",
          g."duracionDias" AS "durationDays", g.estado::text AS status, count(m.id)::int AS "memberCount"
          FROM "GrupoSeguimiento" g LEFT JOIN "MiembroGrupoSeguimiento" m ON m."grupoId" = g.id
          GROUP BY g.id ORDER BY g."createdAt" DESC LIMIT 100`,
        sql`SELECT a.id, a."planId" AS "planId", p.nombre AS "planName", a.tipo::text AS type, a.recordatorio::text AS reminder,
          a.seccion::text AS section, a.titulo AS title, a.descripcion AS description, a.momento AS moment,
          a.hora AS "time", a."diaInicio" AS "startDay", a."diaFin" AS "endDay", a.orden AS "order",
          a.activo AS active, count(i.id)::int AS "instructionCount",
          COALESCE(string_agg(i.hora || ' · ' || i.texto, ' | ' ORDER BY i.hora, i.orden) FILTER (WHERE i.activo = true), '') AS instructions
          FROM "ActividadPlan" a JOIN "PlanSeguimiento" p ON p.id = a."planId"
          LEFT JOIN "IndicacionActividadPlan" i ON i."actividadPlanId" = a.id AND i.activo = true
          GROUP BY a.id, p.nombre ORDER BY a."diaInicio", a.orden, a.hora NULLS LAST, a."createdAt"`,
        sql`SELECT m.id, m."grupoId" AS "groupId", m."seguimientoId" AS "followUpId",
          COALESCE(s."nombreCliente", p."nombreCliente", 'Sin nombre') AS name,
          COALESCE(s."telefonoCliente", p."telefonoCliente") AS phone,
          m."diaIngreso" AS "joinedDay", m."fechaIngreso" AS "joinedAt", m."fechaRetiro" AS "withdrawnAt",
          m.estado::text AS status, s.estado::text AS "followUpStatus"
          FROM "MiembroGrupoSeguimiento" m JOIN "SeguimientoCliente" s ON s.id = m."seguimientoId"
          LEFT JOIN "Pedido" p ON p.id = s."pedidoId"
          ORDER BY m."createdAt" DESC LIMIT 100`,
      ]);
      return Response.json({ plans, clients, groups, activities, groupMembers }, { headers });
    }
    return Response.json({ error: 'Módulo no válido.' }, { status: 400, headers });
  } catch {
    return Response.json({ error: 'No se pudieron cargar los registros. Vuelve a intentarlo.' }, { status: 503, headers });
  }
}

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  if (!process.env.DATABASE_URL) return Response.json({ error: 'No se puede guardar sin conexión a la base de datos.' }, { status: 503, headers });
  try {
    const body = await request.json();
    if (body?.type === 'followUp') {
      const sql = getDb();
      if (body.action === 'create-plan') {
        const name = String(body.name || '').trim(), description = String(body.description || '').trim();
        const days = Number(body.durationDays);
        if (!name || name.length > 200 || !Number.isInteger(days) || days < 1 || days > 365) return Response.json({ error: 'Indica un nombre y una duración entre 1 y 365 días.' }, { status: 400, headers });
        const [order] = await sql`SELECT COALESCE(max("ordenVisual"), 0) + 1 AS next FROM "PlanSeguimiento" WHERE "esCopiaGrupo" = false`;
        const [plan] = await sql`INSERT INTO "PlanSeguimiento" (id, nombre, descripcion, "duracionDias", estado, "esCopiaGrupo", "ordenVisual", "createdAt", "updatedAt")
          VALUES (${randomUUID()}, ${name}, ${description.slice(0, 1500) || null}, ${days}, 'BORRADOR', false, ${order.next}, now(), now())
          RETURNING id, nombre AS name, descripcion AS description, "duracionDias" AS "durationDays", estado::text AS status`;
        return Response.json({ ok: true, plan }, { status: 201, headers });
      }
      if (body.action === 'create-activity') {
        const planId = String(body.planId || '').trim(), title = String(body.title || '').trim();
        const startDay = Number(body.startDay), endDay = body.endDay === '' || body.endDay == null ? null : Number(body.endDay);
        const [plan] = await sql`SELECT id, "duracionDias" AS days, estado::text AS status, "esCopiaGrupo" AS "groupCopy" FROM "PlanSeguimiento" WHERE id = ${planId}`;
        if (!plan) return Response.json({ error: 'Plan no encontrado.' }, { status: 404, headers });
        if (plan.groupCopy && plan.status !== 'BORRADOR') return Response.json({ error: 'No se puede modificar el protocolo de un grupo activo desde aquí.' }, { status: 409, headers });
        const type = ['TAREA', 'INFORMACION', 'CONTROL'].includes(body.activityType) ? body.activityType : 'TAREA';
        const section = body.section === 'ADICIONAL' ? 'ADICIONAL' : 'PRINCIPAL';
        const reminder = ['NINGUNO', 'A_LA_HORA', 'MIN_15_ANTES', 'MIN_30_ANTES', 'MIN_60_ANTES'].includes(body.reminder) ? body.reminder : 'NINGUNO';
        const time = String(body.time || '').trim();
        const instructionLines = String(body.instructions || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        if (!title || title.length > 200) return Response.json({ error: 'El título de la actividad es obligatorio y no puede superar 200 caracteres.' }, { status: 400, headers });
        if (!Number.isInteger(startDay) || startDay < 1 || startDay > Number(plan.days) || (endDay !== null && (!Number.isInteger(endDay) || endDay < startDay || endDay > Number(plan.days)))) return Response.json({ error: `Los días deben estar entre 1 y ${plan.days}, y el día final no puede ser anterior al inicial.` }, { status: 400, headers });
        if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return Response.json({ error: 'La hora debe tener formato HH:MM.' }, { status: 400, headers });
        if (instructionLines.length > 30 || instructionLines.some(line => !/^(?:[01]\d|2[0-3]):[0-5]\d\s*[-–]\s*\S.{0,498}$/.test(line))) return Response.json({ error: 'Cada indicación debe ir en una línea con formato HH:MM - texto (máximo 30 indicaciones).' }, { status: 400, headers });
        const [order] = await sql`SELECT COALESCE(max(orden), 0) + 1 AS next FROM "ActividadPlan" WHERE "planId" = ${planId} AND "diaInicio" = ${startDay}`;
        const [activity] = await sql`INSERT INTO "ActividadPlan" (id, "planId", tipo, recordatorio, seccion, titulo, descripcion, momento, hora, "diaInicio", "diaFin", orden, activo, "createdAt", "updatedAt")
          VALUES (${randomUUID()}, ${planId}, ${type}::"TipoActividadSeguimiento", ${reminder}::"RecordatorioActividad", ${section}::"SeccionActividadSeguimiento", ${title}, ${String(body.description || '').trim().slice(0, 5000) || null}, ${String(body.moment || '').trim().slice(0, 60) || null}, ${time || null}, ${startDay}, ${endDay}, ${order.next}, true, now(), now())
          RETURNING id, "planId", tipo::text AS type, recordatorio::text AS reminder, seccion::text AS section, titulo AS title, descripcion AS description, momento AS moment, hora AS time, "diaInicio" AS "startDay", "diaFin" AS "endDay", orden AS "order", activo AS active`;
        if (instructionLines.length) {
          const instructions = instructionLines.map((line, index) => {
            const match = line.match(/^((?:[01]\d|2[0-3]):[0-5]\d)\s*[-–]\s*(.+)$/);
            return { id: randomUUID(), hora: match[1], texto: match[2].trim().slice(0, 500), orden: index };
          });
          await sql`INSERT INTO "IndicacionActividadPlan" (id, "actividadPlanId", hora, texto, orden, activo, "createdAt", "updatedAt")
            SELECT item.id, ${activity.id}, item.hora, item.texto, item.orden, true, now(), now()
            FROM jsonb_to_recordset(${JSON.stringify(instructions)}::jsonb) AS item(id text, hora text, texto text, orden integer)`;
        }
        return Response.json({ ok: true, activity }, { status: 201, headers });
      }
      return Response.json({ error: 'Acción no válida.' }, { status: 400, headers });
    }
    if (body?.type !== 'multilevel' || body?.action !== 'create-member') return Response.json({ error: 'Acción no válida.' }, { status: 400, headers });
    const name = String(body.name || '').trim(), surname = String(body.surname || '').trim();
    const email = String(body.email || '').trim().toLowerCase(), phone = String(body.phone || '').trim();
    const address = String(body.address || '').trim(), mapsUrl = String(body.mapsUrl || '').trim();
    const sponsorId = String(body.sponsorId || '').trim() || null;
    const publicDistributor = body.publicDistributor === true;
    if (!name || !email) return Response.json({ error: 'Nombre y correo son obligatorios.' }, { status: 400, headers });
    if (name.length > 120 || surname.length > 120 || email.length > 180 || phone.length > 30 || address.length > 500) return Response.json({ error: 'Uno o más datos superan el tamaño permitido.' }, { status: 400, headers });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: 'Ingresa un correo válido.' }, { status: 400, headers });
    if (publicDistributor && !mapsUrl) return Response.json({ error: 'Para publicar al distribuidor se necesita su ubicación de Google Maps.' }, { status: 400, headers });
    if (mapsUrl) { try { if (new URL(mapsUrl).protocol !== 'https:') throw new Error(); } catch { return Response.json({ error: 'La ubicación debe ser una URL HTTPS válida.' }, { status: 400, headers }); } }
    const sql = getDb();
    const [exists] = await sql`SELECT id FROM "Miembro" WHERE lower(email) = ${email} LIMIT 1`;
    if (exists) return Response.json({ error: 'Ya existe un miembro con ese correo.' }, { status: 409, headers });
    if (sponsorId) {
      const [sponsor] = await sql`SELECT id FROM "Miembro" WHERE id = ${sponsorId} AND estado::text = 'ACTIVO' AND activado = true`;
      if (!sponsor) return Response.json({ error: 'El patrocinador debe existir y tener la cuenta activa.' }, { status: 400, headers });
    }
    let referralCode = '';
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = randomBytes(4).toString('hex').toUpperCase();
      const [taken] = await sql`SELECT id FROM "Miembro" WHERE "codigoReferido" = ${candidate}`;
      if (!taken) { referralCode = candidate; break; }
    }
    if (!referralCode) return Response.json({ error: 'No se pudo generar un código de referido único. Intenta de nuevo.' }, { status: 503, headers });
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const passwordHash = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
    const [member] = await sql`INSERT INTO "Miembro" (id, nombres, apellidos, email, telefono, direccion, "googleMapsUrl", "esDistribuidorPublico", "passwordHash", "codigoReferido", "patrocinadorId", estado, activado, "tokenActivacionHash", "tokenActivacionExpira", "fechaActivacion", "updatedAt")
      VALUES (${randomUUID()}, ${name}, ${surname || null}, ${email}, ${phone || null}, ${address || null}, ${mapsUrl || null}, ${publicDistributor}, ${passwordHash}, ${referralCode}, ${sponsorId}, 'ACTIVO', false, ${tokenHash}, now() + interval '48 hours', null, now())
      RETURNING id, nombres AS name, apellidos AS surname, email, "codigoReferido" AS "referralCode", estado::text AS status`;
    return Response.json({ ok: true, member, activationUrl: `/activar/${token}`, expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() }, { status: 201, headers });
  } catch (error) {
    if (error?.code === '23505') return Response.json({ error: 'Ya existe un registro con ese correo o código de referido.' }, { status: 409, headers });
    return Response.json({ error: 'No se pudo registrar el miembro.' }, { status: 503, headers });
  }
}

export async function PATCH(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  if (!process.env.DATABASE_URL) return Response.json({ error: 'No se puede guardar sin conexión a la base de datos.' }, { status: 503, headers });
  try {
    const body = await request.json(), id = String(body?.id || '').trim();
    if (!id || id.length > 100) return Response.json({ error: 'Solicitud no válida.' }, { status: 400, headers });
    const sql = getDb();
    if (body?.type === 'followUp') {
      if (body.action === 'group-status') {
        const action = String(body.status || '').toUpperCase();
        if (!['ACTIVAR', 'FINALIZAR'].includes(action)) return Response.json({ error: 'Acción de grupo no válida.' }, { status: 400, headers });
        const [group] = await sql`SELECT g.id, g.estado::text AS status, g."fechaInicio" AS "startDate", g."duracionDias" AS "durationDays", g."planId" AS "planId",
          p."esCopiaGrupo" AS "groupPlanCopy", (g."fechaInicio" < (now() AT TIME ZONE 'America/La_Paz')::date) AS "startDatePassed"
          FROM "GrupoSeguimiento" g JOIN "PlanSeguimiento" p ON p.id = g."planId" WHERE g.id = ${id}`;
        if (!group) return Response.json({ error: 'Grupo no encontrado.' }, { status: 404, headers });
        if (action === 'FINALIZAR') {
          if (group.status === 'FINALIZADO') return Response.json({ ok: true, group: { id, status: 'FINALIZADO' } }, { headers });
          if (group.status !== 'ACTIVO') return Response.json({ error: 'Solo un grupo activo puede finalizarse.' }, { status: 409, headers });
          const members = await sql`SELECT "seguimientoId" FROM "MiembroGrupoSeguimiento" WHERE "grupoId" = ${id} AND estado::text = 'ACTIVO'`;
          const followUpIds = members.map(member => member.seguimientoId);
          const statements = [sql`UPDATE "GrupoSeguimiento" SET estado = 'FINALIZADO'::"EstadoGrupoSeguimiento", "fechaFinalizado" = now(), "updatedAt" = now() WHERE id = ${id} AND estado::text = 'ACTIVO'`];
          if (followUpIds.length) statements.push(sql`UPDATE "SeguimientoCliente" SET estado = 'COMPLETADO'::"EstadoSeguimientoCliente", "fechaFinalizado" = now(), "updatedAt" = now() WHERE id = ANY(${followUpIds}::text[]) AND estado::text = 'ACTIVO'`);
          await sql.transaction(statements);
          return Response.json({ ok: true, group: { id, status: 'FINALIZADO' } }, { headers });
        }
        if (group.status === 'ACTIVO') return Response.json({ ok: true, group: { id, status: 'ACTIVO' } }, { headers });
        if (['FINALIZADO', 'CANCELADO'].includes(group.status)) return Response.json({ error: 'Este grupo ya no puede iniciarse.' }, { status: 409, headers });
        const members = await sql`SELECT m."seguimientoId" FROM "MiembroGrupoSeguimiento" m JOIN "SeguimientoCliente" s ON s.id = m."seguimientoId"
          WHERE m."grupoId" = ${id} AND m.estado::text = 'ACTIVO' AND s.estado::text = 'PENDIENTE'`;
        if (!members.length) return Response.json({ error: 'Agrega al menos un participante activo antes de iniciar el grupo.' }, { status: 409, headers });
        const activities = await sql`SELECT a.id, a.tipo::text AS type, a.recordatorio::text AS reminder, a.seccion::text AS section, a.titulo AS title,
          a.descripcion AS description, a.momento AS moment, a.hora AS time, a."diaInicio" AS "startDay", a."diaFin" AS "endDay", a.orden AS "order",
          COALESCE(json_agg(json_build_object('time', i.hora, 'text', i.texto, 'order', i.orden) ORDER BY i.hora, i.orden) FILTER (WHERE i.id IS NOT NULL), '[]'::json) AS instructions
          FROM "ActividadPlan" a LEFT JOIN "IndicacionActividadPlan" i ON i."actividadPlanId" = a.id AND i.activo = true
          WHERE a."planId" = ${group.planId} AND a.activo = true GROUP BY a.id ORDER BY a."diaInicio", a.orden, a.hora NULLS LAST, a."createdAt"`;
        const protocolErrors = [];
        if (!activities.length) protocolErrors.push('Agrega al menos una actividad activa antes de iniciar el grupo.');
        for (const activity of activities) {
          if (!activity.title?.trim()) protocolErrors.push('Hay una actividad sin título.');
          if (!Number.isInteger(Number(activity.startDay)) || Number(activity.startDay) < 1 || Number(activity.startDay) > Number(group.durationDays)) protocolErrors.push(`${activity.title || 'Actividad'}: el día inicial no es válido.`);
          if (activity.endDay !== null && (!Number.isInteger(Number(activity.endDay)) || Number(activity.endDay) < Number(activity.startDay) || Number(activity.endDay) > Number(group.durationDays))) protocolErrors.push(`${activity.title}: el día final no es válido.`);
          if (activity.section === 'ADICIONAL' && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(activity.time || '')) protocolErrors.push(`${activity.title}: el protocolo adicional necesita un horario.`);
          for (const instruction of activity.instructions || []) if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(instruction.time || '') || !instruction.text?.trim()) protocolErrors.push(`${activity.title}: hay una indicación incompleta.`);
        }
        if (protocolErrors.length) return Response.json({ error: protocolErrors[0] }, { status: 409, headers });
        if (group.startDatePassed && !['HOY', 'MANTENER_FECHA'].includes(body.startMode)) return Response.json({ error: 'La fecha programada ya pasó. Elige comenzar hoy o mantener la fecha original.', requiresDateDecision: true }, { status: 409, headers });
        const effectiveStart = group.startDatePassed && body.startMode === 'HOY' ? 'hoy' : group.startDate;
        const followUpIds = members.map(member => member.seguimientoId);
        const activityCopies = [], instructionCopies = [];
        for (const memberId of followUpIds) for (const activity of activities) {
          const copyId = randomUUID();
          activityCopies.push({ id: copyId, followUpId: memberId, sourceId: activity.id, tipo: activity.type, recordatorio: activity.reminder, seccion: activity.section, titulo: activity.title, descripcion: activity.description, momento: activity.moment, hora: activity.time, startDay: activity.startDay, endDay: activity.endDay, orden: activity.order });
          for (const instruction of activity.instructions || []) instructionCopies.push({ id: randomUUID(), activityId: copyId, hora: instruction.time, texto: instruction.text, orden: instruction.order });
        }
        const statements = [
          sql`DELETE FROM "ActividadSeguimiento" WHERE "seguimientoId" = ANY(${followUpIds}::text[])`,
          sql`INSERT INTO "ActividadSeguimiento" (id, "seguimientoId", "actividadPlanOrigenId", tipo, recordatorio, seccion, titulo, descripcion, momento, hora, "diaInicio", "diaFin", orden, activo, "createdAt", "updatedAt")
            SELECT x.id, x."followUpId", x."sourceId", x.tipo::"TipoActividadSeguimiento", x.recordatorio::"RecordatorioActividad", x.seccion::"SeccionActividadSeguimiento", x.titulo, x.descripcion, x.momento, x.hora, x."startDay", x."endDay", x.orden, true, now(), now()
            FROM jsonb_to_recordset(${JSON.stringify(activityCopies)}::jsonb) AS x(id text, "followUpId" text, "sourceId" text, tipo text, recordatorio text, seccion text, titulo text, descripcion text, momento text, hora text, "startDay" integer, "endDay" integer, orden integer)`,
          sql`UPDATE "GrupoSeguimiento" SET estado = 'ACTIVO'::"EstadoGrupoSeguimiento", "fechaInicio" = CASE WHEN ${effectiveStart} = 'hoy' THEN (now() AT TIME ZONE 'America/La_Paz')::date ELSE "fechaInicio" END, "fechaFinalizado" = NULL, "updatedAt" = now() WHERE id = ${id} AND estado::text = 'BORRADOR'`,
          sql`UPDATE "MiembroGrupoSeguimiento" SET "diaIngreso" = 1, "updatedAt" = now() WHERE "grupoId" = ${id} AND estado::text = 'ACTIVO'`,
          sql`UPDATE "SeguimientoCliente" SET estado = 'ACTIVO'::"EstadoSeguimientoCliente", "duracionDias" = ${group.durationDays}, "fechaInicio" = CASE WHEN ${effectiveStart} = 'hoy' THEN (now() AT TIME ZONE 'America/La_Paz')::date ELSE ${group.startDate} END, "fechaInicioPrevista" = CASE WHEN ${effectiveStart} = 'hoy' THEN (now() AT TIME ZONE 'America/La_Paz')::date ELSE ${group.startDate} END, "updatedAt" = now() WHERE id = ANY(${followUpIds}::text[]) AND estado::text = 'PENDIENTE'`,
        ];
        if (instructionCopies.length) statements.splice(2, 0, sql`INSERT INTO "IndicacionActividadSeguimiento" (id, "actividadSeguimientoId", hora, texto, orden, activo, "createdAt", "updatedAt")
          SELECT x.id, x."activityId", x.hora, x.texto, x.orden, true, now(), now()
          FROM jsonb_to_recordset(${JSON.stringify(instructionCopies)}::jsonb) AS x(id text, "activityId" text, hora text, texto text, orden integer)`);
        if (group.groupPlanCopy) statements.push(sql`UPDATE "PlanSeguimiento" SET estado = 'ACTIVO'::"EstadoPlanSeguimiento", "updatedAt" = now() WHERE id = ${group.planId}`);
        await sql.transaction(statements);
        return Response.json({ ok: true, group: { id, status: 'ACTIVO' } }, { headers });
      }
      if (body.action === 'client-status') {
        const action = String(body.status || '').toUpperCase();
        if (!['PAUSAR', 'REANUDAR', 'CANCELAR'].includes(action)) return Response.json({ error: 'Acción de seguimiento no válida.' }, { status: 400, headers });
        const [client] = await sql`SELECT s.id, s.estado::text AS status, s."fechaInicio" AS "startDate", s."pausadoAt" AS "pausedAt",
          EXISTS (SELECT 1 FROM "MiembroGrupoSeguimiento" mg WHERE mg."seguimientoId" = s.id) AS "isGroupMember"
          FROM "SeguimientoCliente" s WHERE s.id = ${id}`;
        if (!client) return Response.json({ error: 'Seguimiento no encontrado.' }, { status: 404, headers });
        if (client.isGroupMember) return Response.json({ error: 'Este cliente pertenece a un grupo. Su estado se gestiona desde el grupo para conservar el calendario común.' }, { status: 409, headers });
        if (action === 'PAUSAR') {
          if (client.status !== 'ACTIVO') return Response.json({ error: 'Solo un seguimiento activo puede pausarse.' }, { status: 409, headers });
          if (!client.startDate) return Response.json({ error: 'Este seguimiento todavía no tiene una fecha de inicio válida.' }, { status: 409, headers });
          const rows = await sql`UPDATE "SeguimientoCliente" SET estado = 'PAUSADO'::"EstadoSeguimientoCliente", "pausadoAt" = now(), "updatedAt" = now()
            WHERE id = ${id} AND estado::text = 'ACTIVO' AND "fechaInicio" IS NOT NULL RETURNING id, estado::text AS status`;
          if (!rows.length) return Response.json({ error: 'El seguimiento cambió mientras se procesaba. Actualiza la lista.' }, { status: 409, headers });
          return Response.json({ ok: true, client: rows[0] }, { headers });
        }
        if (action === 'REANUDAR') {
          if (client.status !== 'PAUSADO' || !client.startDate || !client.pausedAt) return Response.json({ error: 'Este seguimiento no se encuentra pausado con fechas válidas.' }, { status: 409, headers });
          const rows = await sql`UPDATE "SeguimientoCliente" SET estado = 'ACTIVO'::"EstadoSeguimientoCliente",
            "fechaInicio" = "fechaInicio" + GREATEST((now() AT TIME ZONE 'America/La_Paz')::date - ("pausadoAt" AT TIME ZONE 'UTC' AT TIME ZONE 'America/La_Paz')::date, 0) * interval '1 day',
            "pausadoAt" = NULL, "updatedAt" = now()
            WHERE id = ${id} AND estado::text = 'PAUSADO' AND "fechaInicio" IS NOT NULL AND "pausadoAt" IS NOT NULL RETURNING id, estado::text AS status`;
          if (!rows.length) return Response.json({ error: 'No se pudo reanudar el seguimiento. Actualiza la lista e inténtalo nuevamente.' }, { status: 409, headers });
          return Response.json({ ok: true, client: rows[0] }, { headers });
        }
        if (client.status === 'CANCELADO') return Response.json({ error: 'Este seguimiento ya está cancelado.' }, { status: 409, headers });
        if (client.status === 'COMPLETADO') return Response.json({ error: 'Un seguimiento completado no puede cancelarse.' }, { status: 409, headers });
        const rows = await sql`UPDATE "SeguimientoCliente" SET estado = 'CANCELADO'::"EstadoSeguimientoCliente", "fechaFinalizado" = now(), "pausadoAt" = NULL, "updatedAt" = now()
          WHERE id = ${id} AND estado::text NOT IN ('COMPLETADO', 'CANCELADO') RETURNING id, estado::text AS status`;
        if (!rows.length) return Response.json({ error: 'El seguimiento cambió mientras se procesaba. Actualiza la lista.' }, { status: 409, headers });
        return Response.json({ ok: true, client: rows[0] }, { headers });
      }
      if (body.action === 'plan-edit') {
        const name = String(body.name || '').trim(), description = String(body.description || '').trim();
        const days = Number(body.durationDays);
        if (!name || name.length > 200 || !Number.isInteger(days) || days < 1 || days > 365) return Response.json({ error: 'Indica un nombre y una duración entre 1 y 365 días.' }, { status: 400, headers });
        const [plan] = await sql`SELECT id, "duracionDias" AS days FROM "PlanSeguimiento" WHERE id = ${id} AND "esCopiaGrupo" = false`;
        if (!plan) return Response.json({ error: 'Plantilla no encontrada o administrada por un grupo.' }, { status: 404, headers });
        if (days < Number(plan.days)) {
          const [conflict] = await sql`SELECT id, titulo AS title, GREATEST("diaInicio", COALESCE("diaFin", "diaInicio")) AS lastDay FROM "ActividadPlan"
            WHERE "planId" = ${id} AND ("diaInicio" > ${days} OR "diaFin" > ${days}) ORDER BY GREATEST("diaInicio", COALESCE("diaFin", "diaInicio")) DESC LIMIT 1`;
          if (conflict) return Response.json({ error: `Ajusta primero la actividad “${conflict.title}” (día ${conflict.lastDay}) antes de reducir la duración.` }, { status: 409, headers });
        }
        const [updated] = await sql`UPDATE "PlanSeguimiento" SET nombre = ${name}, descripcion = ${description.slice(0, 1500) || null}, "duracionDias" = ${days}, "updatedAt" = now()
          WHERE id = ${id} AND "esCopiaGrupo" = false RETURNING id, nombre AS name, descripcion AS description, "duracionDias" AS "durationDays", estado::text AS status`;
        return Response.json({ ok: true, plan: updated }, { headers });
      }
      if (body.action === 'plan-status') {
        const status = String(body.status || '').toUpperCase();
        if (!['BORRADOR', 'ACTIVO', 'INACTIVO'].includes(status)) return Response.json({ error: 'Estado de plan no válido.' }, { status: 400, headers });
        if (status === 'ACTIVO') {
          const [ready] = await sql`SELECT p.id FROM "PlanSeguimiento" p WHERE p.id = ${id} AND p."esCopiaGrupo" = false AND EXISTS (SELECT 1 FROM "ActividadPlan" a WHERE a."planId" = p.id AND a.activo = true)`;
          if (!ready) return Response.json({ error: 'Agrega al menos una actividad activa antes de activar la plantilla.' }, { status: 409, headers });
        }
        const rows = await sql`UPDATE "PlanSeguimiento" SET estado = ${status}::"EstadoPlanSeguimiento", "updatedAt" = now() WHERE id = ${id} AND "esCopiaGrupo" = false RETURNING id, estado::text AS status`;
        if (!rows.length) return Response.json({ error: 'Plantilla no encontrada o administrada por un grupo.' }, { status: 404, headers });
        return Response.json({ ok: true, plan: rows[0] }, { headers });
      }
      if (body.action === 'activity-status') {
        const active = body.active;
        const activityId = String(body.activityId || '').trim();
        if (typeof active !== 'boolean' || !activityId) return Response.json({ error: 'Solicitud de actividad no válida.' }, { status: 400, headers });
        const rows = await sql`UPDATE "ActividadPlan" a SET activo = ${active}, "updatedAt" = now()
          FROM "PlanSeguimiento" p WHERE a.id = ${activityId} AND a."planId" = ${id} AND p.id = a."planId"
            AND (p."esCopiaGrupo" = false OR p.estado::text = 'BORRADOR') RETURNING a.id, a.activo AS active`;
        if (!rows.length) return Response.json({ error: 'Actividad no encontrada o bloqueada porque pertenece a un grupo activo.' }, { status: 409, headers });
        return Response.json({ ok: true, activity: rows[0] }, { headers });
      }
      return Response.json({ error: 'Acción no válida.' }, { status: 400, headers });
    }
    if (body?.type !== 'multilevel') return Response.json({ error: 'Módulo no válido.' }, { status: 400, headers });
    if (body.action === 'member-status') {
      const state = String(body.status || '').toUpperCase();
      if (!['ACTIVO', 'INACTIVO', 'SUSPENDIDO'].includes(state)) return Response.json({ error: 'Estado de miembro no válido.' }, { status: 400, headers });
      const rows = await sql`UPDATE "Miembro" SET estado = ${state}::"EstadoMiembro", "updatedAt" = now() WHERE id = ${id} RETURNING id, estado::text AS status`;
      if (!rows.length) return Response.json({ error: 'Miembro no encontrado.' }, { status: 404, headers });
      return Response.json({ ok: true, member: rows[0] }, { headers });
    }
    if (body.action === 'commission-status') {
      const next = String(body.status || '').toUpperCase();
      const transitions = { APROBADA: ['PENDIENTE'], PAGADA: ['APROBADA'], ANULADA: ['PENDIENTE', 'APROBADA'] };
      const allowed = transitions[next];
      if (!allowed) return Response.json({ error: 'Estado de comisión no válido.' }, { status: 400, headers });
      const rows = await sql`UPDATE "ComisionMultinivel" SET estado = ${next}::"EstadoComision", "updatedAt" = now() WHERE id = ${id} AND estado::text = ANY(${allowed}::text[]) RETURNING id, estado::text AS status`;
      if (!rows.length) return Response.json({ error: 'No se pudo cambiar la comisión; revisa su estado actual.' }, { status: 409, headers });
      return Response.json({ ok: true, commission: rows[0] }, { headers });
    }
    if (body.action === 'activation-link') {
      const token = randomBytes(32).toString('hex'), tokenHash = createHash('sha256').update(token).digest('hex');
      const rows = await sql`UPDATE "Miembro" SET "tokenActivacionHash" = ${tokenHash}, "tokenActivacionExpira" = now() + interval '48 hours', "updatedAt" = now() WHERE id = ${id} AND activado = false RETURNING id`;
      if (!rows.length) return Response.json({ error: 'La cuenta ya está activada o el miembro no existe.' }, { status: 409, headers });
      return Response.json({ ok: true, activationUrl: `/activar/${token}`, expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() }, { headers });
    }
    return Response.json({ error: 'Acción no válida.' }, { status: 400, headers });
  } catch {
    return Response.json({ error: 'No se pudo actualizar el registro.' }, { status: 503, headers });
  }
}
