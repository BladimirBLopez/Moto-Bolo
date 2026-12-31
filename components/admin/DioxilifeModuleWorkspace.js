'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { sections } from '../../lib/adminSections';
import { useCallback, useEffect, useState, useRef } from 'react';

import { moduleInfo } from '../../lib/adminNavigation';

const MeasurementChart = dynamic(()=>import('../pruebas-alimentos/GraficaMedicionesAdmin'),{ssr:false});
const ReportDownload = dynamic(()=>import('../pruebas-alimentos/BotonDescargarReporteAlimentosPDF'),{ssr:false});
const modules = {
  multilevel: { description: 'Gestiona miembros, referidos y comisiones.', sections: sections.multilevel },
  foodTests: { description: 'Gestiona accesos y consulta las mediciones de cada paciente.', sections: sections.foodTests },
  followUp: { description: 'Organiza planes y actividades para pacientes y grupos.', sections: sections.followUp },
};

const date = value => value ? new Date(value).toLocaleDateString('es-BO', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
const fullName = (name, surname) => [name, surname].filter(Boolean).join(' ') || 'Sin nombre';
const money = value => new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' }).format(Number(value || 0));
const statusLabel = value => String(value || '—').replaceAll('_', ' ').toLowerCase().replace(/\b\p{L}/gu, c => c.toUpperCase());

function columnsFor(type, key) {
  if (type === 'multilevel' && key === 'summary') return [ ['Indicador', x => x.label], ['Cantidad', x => x.count], ['Detalle', x => x.detail] ];
  if (type === 'multilevel' && key === 'members') return [ ['Miembro', x => fullName(x.name, x.surname)], ['Correo', x => x.email], ['Código referido', x => x.referralCode], ['Patrocinador', x => fullName(x.sponsorName, x.sponsorSurname)], ['Cuenta', x => x.activated ? 'Activada' : 'Pendiente'], ['Estado', x => statusLabel(x.status)], ['Comisión pendiente', x => money(x.pendingCommission)] ];
  if (type === 'multilevel' && key === 'network') return [ ['Nivel', x => x.level === 0 ? 'Raíz' : x.level], ['Miembro', x => fullName(x.name, x.surname)], ['Correo', x => x.email], ['Código referido', x => x.referralCode], ['Patrocinador', x => fullName(x.sponsorName, x.sponsorSurname)], ['Estado', x => statusLabel(x.status)] ];
  if (type === 'multilevel') return [ ['Beneficiario', x => fullName(x.beneficiaryName, x.beneficiarySurname)], ['Origen', x => fullName(x.originName, x.originSurname)], ['Nivel', x => x.level], ['Monto', x => money(x.amount)], ['Estado', x => statusLabel(x.status)], ['Fecha', x => date(x.createdAt)] ];
  if (type === 'foodTests' && key === 'clients') return [ ['Cliente', x => x.name], ['Teléfono', x => x.phone || '—'], ['Acceso', x => x.accessActive ? 'Vigente' : 'Vencido / revocado'], ['Mediciones', x => x.measurementCount], ['Última medición', x => date(x.lastMeasurement)] ];
  if (type === 'foodTests') return [ ['Cliente', x => x.clientName], ['Alimento', x => x.food], ['Cantidad', x => x.amount || '—'], ['Glucosa antes', x => `${x.glucoseBefore} mg/dL`], ['Después', x => x.glucoseAfter == null ? 'Pendiente' : `${x.glucoseAfter} mg/dL`], ['Fecha', x => date(x.date)] ];
  if (key === 'plans') return [ ['Plan', x => x.name], ['Duración', x => `${x.durationDays} días`], ['Estado', x => statusLabel(x.status)], ['Actividades', x => `${x.activeActivityCount || 0} activas / ${x.activityCount || 0}`], ['Clientes', x => x.clientCount], ['Grupos', x => x.groupCount] ];
  if (key === 'library') return [ ['Actividad', x => x.title], ['Plan', x => x.planName], ['Tipo', x => statusLabel(x.type)], ['Días', x => `${x.startDay}${x.endDay ? `–${x.endDay}` : ''}`], ['Hora', x => x.time || '—'], ['Estado', x => x.active ? 'Activa' : 'Inactiva'], ['Indicaciones', x => x.instructions || '—'] ];
  if (key === 'groupMembers') return [ ['Participante', x => x.name], ['Teléfono', x => x.phone || '—'], ['Día de ingreso', x => `Día ${x.joinedDay}`], ['Fecha de ingreso', x => date(x.joinedAt)], ['Participación', x => statusLabel(x.status)], ['Seguimiento', x => statusLabel(x.followUpStatus)], ['Retiro', x => date(x.withdrawnAt)] ];
  if (key === 'groups') return [ ['Grupo', x => x.name], ['Objetivo', x => x.objective], ['Inicio', x => date(x.startDate)], ['Duración', x => `${x.durationDays} días`], ['Miembros', x => x.memberCount], ['Estado', x => statusLabel(x.status)] ];
  return [ ['Cliente', x => x.name], ['Teléfono', x => x.phone || '—'], ['Plan asignado', x => x.plan], ['Inicio', x => date(x.startDate)], ['Estado', x => statusLabel(x.status)], ['Duración', x => `${x.durationDays} días`] ];
}

export default function DioxilifeModuleWorkspace({ type }) {
  const config = modules[type];
  const [data, setData] = useState({});
  const params=useSearchParams();
  const section=(config.sections.find(([, ,slug])=>slug===params.get('seccion'))||config.sections[0])[0];
  const selectedFoodClientId=type==='foodTests'&&section==='measurements'?params.get('clienteId')||'':'';
  const requestVersion=useRef(0);
  function setSection(id,clientId='') {
    const url=new URL(window.location.href);
    url.searchParams.set('seccion',config.sections.find(([key])=>key===id)[2]);
    if(type==='foodTests'&&id==='measurements'&&clientId)url.searchParams.set('clienteId',clientId);
    else url.searchParams.delete('clienteId');
    if(url.href!==window.location.href)window.history.pushState(null,'',url);
  }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activationUrl, setActivationUrl] = useState('');

  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [showPlanForm, setShowPlanForm] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState('');
  const [showActivityForm, setShowActivityForm] = useState(false);
  const refresh = useCallback(async () => {
    const version=++requestVersion.current;
    setLoading(true); setError('');
    try {
      const clientQuery = type === 'foodTests' && selectedFoodClientId ? `&clientId=${encodeURIComponent(selectedFoodClientId)}` : '';
      const response = await fetch(`/api/admin/dioxilife-modules?type=${type}${clientQuery}`, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudieron cargar los registros.');
      if(version===requestVersion.current)setData(result);
    } catch (requestError) { if(version===requestVersion.current)setError(requestError.message || 'No se pudo conectar con el servidor.'); }
    finally { if(version===requestVersion.current)setLoading(false); }
  }, [type, selectedFoodClientId]);
  useEffect(() => { refresh(); }, [refresh]);
  if (!config) return null;

  const summaryRows = type === 'multilevel' && data.summary ? [
    { id: 'members', label: 'Miembros', count: data.summary.members?.total || 0, detail: `${data.summary.members?.active || 0} activos · ${data.summary.members?.activated || 0} cuentas activadas` },
    { id: 'paid-orders', label: 'Pedidos pagados / completados', count: data.summary.orders?.count || 0, detail: `Volumen CV ${money(data.summary.orders?.cv)} · PV ${money(data.summary.orders?.pv)}` },
    ...(data.summary.commissions || []).map(item => ({ id: `commission-${item.status}`, label: `Comisiones ${statusLabel(item.status).toLowerCase()}`, count: item.count, detail: money(item.amount) })),
  ] : [];
  const records = section === 'summary' && type === 'multilevel' ? summaryRows
    : type === 'foodTests' && section === 'measurements' && selectedFoodClientId
      ? (data.measurements || []).filter(item => item.clientId === selectedFoodClientId)
      : type === 'followUp' && section === 'library'
        ? (data.activities || []).filter(item => !selectedPlanId || item.planId === selectedPlanId)
      : type === 'followUp' && section === 'groups' && selectedGroupId
        ? (data.groupMembers || []).filter(item => item.groupId === selectedGroupId)
      : data[section] || [];
  const selectedFoodClient = (data.clients || []).find(item => item.id === selectedFoodClientId);
  const planBeingEdited = (data.plans || []).find(item => item.id === editingPlanId);
  const report=selectedFoodClientId && data.report?.cliente.id===selectedFoodClientId?data.report:null;
  const measurements=report?records.slice(0,report.registrosRevisados).filter(item=>item.glucoseAfter!=null&&item.measuredAt).map(item=>({
    fecha:item.measuredAt,alimento:item.food,glucosaAntes:Number(item.glucoseBefore),glucosaDespues:Number(item.glucoseAfter),
    diferencia:Number(item.glucoseAfter)-Number(item.glucoseBefore)
  })):[];
  const average=key=>measurements.length?(measurements.reduce((sum,item)=>sum+item[key],0)/measurements.length).toFixed(1)+' mg/dL':'—';
  const selectedPlan = (data.plans || []).find(item => item.id === selectedPlanId);
  const selectedGroup = (data.groups || []).find(item => item.id === selectedGroupId);
  const columns = columnsFor(type, type === 'followUp' && section === 'groups' && selectedGroupId ? 'groupMembers' : section);
  async function patchRecord(payload, success) {
    setError(''); setNotice('');
    try {
      const response = await fetch('/api/admin/dioxilife-modules', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, type }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'No se pudo actualizar.');
      if (result.activationUrl) setActivationUrl(new URL(result.activationUrl, window.location.origin).toString());
      setNotice(success); await refresh();
    } catch (reason) { setError(reason.message || 'No se pudo actualizar.'); }
  }

  async function createMember(event) {
    event.preventDefault(); const form = event.currentTarget;
    const raw = Object.fromEntries(new FormData(form));
    const payload = { type, action: 'create-member', name: raw.name, surname: raw.surname, email: raw.email, phone: raw.phone, address: raw.address, mapsUrl: raw.mapsUrl, sponsorId: raw.sponsorId, publicDistributor: form.elements.publicDistributor.checked };
    setSaving(true); setError(''); setNotice(''); setActivationUrl('');
    try {
      const response = await fetch('/api/admin/dioxilife-modules', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'No se pudo crear el miembro.');
      setActivationUrl(new URL(result.activationUrl, window.location.origin).toString()); setNotice('Miembro creado. Comparte el enlace de activación de forma privada; vence en 48 horas.'); form.reset(); setShowCreate(false); await refresh();
    } catch (reason) { setError(reason.message || 'No se pudo crear el miembro.'); }
    finally { setSaving(false); }
  }

  async function moveMember(member) {
    const next = member.status === 'ACTIVO' ? 'SUSPENDIDO' : 'ACTIVO';
    if (!window.confirm(`${next === 'ACTIVO' ? 'Reactivar' : 'Suspender'} a ${fullName(member.name, member.surname)}?`)) return;
    await patchRecord({ action: 'member-status', id: member.id, status: next }, `Miembro ${next === 'ACTIVO' ? 'reactivado' : 'suspendido'}.`);
  }

  async function commissionAction(item, status) {
    const label = status === 'PAGADA' ? 'Marcar como pagada' : status === 'ANULADA' ? 'Anular' : 'Aprobar';
    if (!window.confirm(`${label} la comisión de ${fullName(item.beneficiaryName, item.beneficiarySurname)} por ${money(item.amount)}?`)) return;
    await patchRecord({ action: 'commission-status', id: item.id, status }, `Comisión ${statusLabel(status).toLowerCase()}.`);
  }

  async function createActivationLink(member) {
    await patchRecord({ action: 'activation-link', id: member.id }, 'Enlace de activación nuevo generado; vence en 48 horas.');
  }

  async function copyActivationLink() {
    try { await navigator.clipboard.writeText(activationUrl); setNotice('Enlace copiado. Compártelo de forma privada; vence en 48 horas.'); }
    catch { setError('No se pudo copiar automáticamente. Selecciona el enlace y cópialo manualmente.'); }
  }

  async function createPlan(event) {
    event.preventDefault(); const form = event.currentTarget; const raw = Object.fromEntries(new FormData(form));
    const editingPlan = Boolean(editingPlanId);
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/admin/dioxilife-modules', { method: editingPlan ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, action: editingPlan ? 'plan-edit' : 'create-plan', id: editingPlanId, name: raw.name, description: raw.description, durationDays: Number(raw.durationDays) }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'No se pudo crear la plantilla.');
      setNotice(editingPlan ? 'Cambios de plantilla guardados.' : 'Plantilla guardada como borrador. Agrega actividades antes de activarla.'); setSelectedPlanId(result.plan.id); setSection('library'); setShowPlanForm(false); setEditingPlanId(''); form.reset(); await refresh();
    } catch (reason) { setError(reason.message || 'No se pudo crear la plantilla.'); }
    finally { setSaving(false); }
  }

  async function createActivity(event) {
    event.preventDefault(); const form = event.currentTarget; const raw = Object.fromEntries(new FormData(form));
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/admin/dioxilife-modules', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type, action: 'create-activity', planId: raw.planId, title: raw.title, activityType: raw.activityType, section: raw.section, reminder: raw.reminder, description: raw.description, moment: raw.moment, time: raw.time, instructions: raw.instructions, startDay: Number(raw.startDay), endDay: raw.endDay || null }) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'No se pudo crear la actividad.');
      setSelectedPlanId(result.activity.planId); setSection('library'); setShowActivityForm(false); setNotice('Actividad agregada a la plantilla.'); form.reset(); await refresh();
    } catch (reason) { setError(reason.message || 'No se pudo crear la actividad.'); }
    finally { setSaving(false); }
  }

  async function setPlanStatus(plan, status) {
    if (status === 'ACTIVO' && Number(plan.activeActivityCount || 0) < 1) {
      setError('Agrega al menos una actividad activa antes de activar la plantilla.');
      return;
    }
    if (!window.confirm(`${status === 'ACTIVO' ? 'Activar' : status === 'INACTIVO' ? 'Inactivar' : 'Devolver a borrador'} la plantilla “${plan.name}”?`)) return;
    await patchRecord({ type, action: 'plan-status', id: plan.id, status }, `Plantilla actualizada: ${statusLabel(status)}.`);
  }

  function editPlan(plan) {
    setEditingPlanId(plan.id); setShowPlanForm(true); setShowActivityForm(false); setError('');
  }

  async function setActivityActive(activity) {
    await patchRecord({ type, action: 'activity-status', id: activity.planId, activityId: activity.id, active: !activity.active }, `Actividad ${activity.active ? 'desactivada' : 'activada'}.`);
  }

  async function setClientStatus(client, status) {
    const labels = { PAUSAR: 'Pausar', REANUDAR: 'Reanudar', CANCELAR: 'Cancelar' };
    if (!window.confirm(`${labels[status]} el seguimiento de ${client.name}?${status === 'CANCELAR' ? ' Se conservará el historial, pero no se podrá reactivar.' : ''}`)) return;
    await patchRecord({ type, action: 'client-status', id: client.id, status }, `Seguimiento ${status === 'PAUSAR' ? 'pausado' : status === 'REANUDAR' ? 'reanudado' : 'cancelado'}.`);
  }

  async function setGroupStatus(group, status) {
    if (!window.confirm(`${status === 'ACTIVAR' ? 'Iniciar' : 'Finalizar'} el grupo ${group.name}?${status === 'FINALIZAR' ? ' Sus seguimientos activos quedarán completados y se conservará su historial.' : ' Se sincronizará el protocolo actual con los participantes activos.'}`)) return;
    let startMode;
    if (status === 'ACTIVAR' && new Date(group.startDate).getTime() < Date.now()) {
      startMode = window.confirm('La fecha programada ya pasó. ¿Comenzar hoy? Presiona Cancelar para conservar la fecha original.') ? 'HOY' : 'MANTENER_FECHA';
    }
    await patchRecord({ type, action: 'group-status', id: group.id, status, startMode }, `Grupo ${status === 'ACTIVAR' ? 'iniciado' : 'finalizado'}.`);
  }

  return <>
    <div className="page-head dioxilife-module-head"><div><h1>{moduleInfo(type).label}</h1><p>{config.description}</p></div><div className="dioxilife-module-header-actions">{type === 'multilevel' && <button className="primary" type="button" onClick={() => { setShowCreate(value => !value); setError(''); }}>{showCreate ? 'Cerrar' : 'Nuevo miembro'}</button>}{type === 'followUp' && <><button className="primary" type="button" onClick={() => { const opening = !showPlanForm; setShowPlanForm(opening); setShowActivityForm(false); if (opening) setEditingPlanId(''); }}>{showPlanForm ? 'Cerrar' : 'Nueva plantilla'}</button><button className="subtle" type="button" onClick={() => { setShowActivityForm(value => !value); setShowPlanForm(false); setEditingPlanId(''); }}>{showActivityForm ? 'Cerrar' : 'Nueva actividad'}</button></>}<button className="subtle" type="button" onClick={refresh} disabled={loading}>{loading ? 'Actualizando…' : 'Actualizar'}</button></div></div>
    {notice && <div className="notice" role="status">{notice}{activationUrl && <div className="dioxilife-activation-link"><a href={activationUrl} target="_blank" rel="noreferrer">Abrir enlace de activación</a><button type="button" className="subtle" onClick={copyActivationLink}>Copiar enlace</button><code>{activationUrl}</code></div>}</div>}
    {error && <div className="error" role="alert">{error}</div>}
    {type === 'multilevel' && showCreate && <form className="card dioxilife-member-form" onSubmit={createMember}>
      <div><h2>Registrar miembro</h2><p>La cuenta quedará pendiente de activación. El código de referido se genera automáticamente.</p></div>
      <label>Nombre<input name="name" required maxLength={120} /></label><label>Apellidos<input name="surname" maxLength={120} /></label><label>Correo electrónico<input name="email" type="email" required maxLength={180} /></label><label>Teléfono<input name="phone" type="tel" maxLength={30} /></label><label>Dirección<input name="address" maxLength={500} /></label>
      <label>Patrocinador<select name="sponsorId" defaultValue=""><option value="">Sin patrocinador · nueva raíz</option>{(data.members || []).filter(member => member.status === 'ACTIVO' && member.activated).map(member => <option key={member.id} value={member.id}>{fullName(member.name, member.surname)} · {member.referralCode}</option>)}</select></label>
      <label className="dioxilife-checkbox-field"><input name="publicDistributor" type="checkbox" /> Mostrar como distribuidor público</label><label className="dioxilife-map-field">Ubicación Google Maps (HTTPS)<input name="mapsUrl" type="url" placeholder="https://maps.google.com/…" /></label>
      <div className="dioxilife-form-actions"><button type="button" className="subtle" onClick={() => setShowCreate(false)}>Cancelar</button><button className="primary" disabled={saving}>{saving ? 'Creando…' : 'Crear y generar activación'}</button></div>
    </form>}
    {type === 'followUp' && showPlanForm && <form className="card dioxilife-member-form" onSubmit={createPlan}>
      <div><h2>{planBeingEdited ? 'Editar plantilla' : 'Nueva plantilla de seguimiento'}</h2><p>{planBeingEdited ? 'La duración no puede reducirse por debajo del último día usado por sus actividades.' : 'Se crea como borrador; podrás activarla cuando tenga al menos una actividad activa.'}</p></div>
      <label>Nombre<input name="name" required maxLength={200} defaultValue={planBeingEdited?.name || ''} /></label><label>Duración en días<input name="durationDays" type="number" min="1" max="365" defaultValue={planBeingEdited?.durationDays || 30} required /></label><label className="dioxilife-map-field">Descripción<textarea name="description" rows="3" maxLength={1500} defaultValue={planBeingEdited?.description || ''} /></label>
      <div className="dioxilife-form-actions"><button type="button" className="subtle" onClick={() => { setShowPlanForm(false); setEditingPlanId(''); }}>Cancelar</button><button className="primary" disabled={saving}>{saving ? 'Guardando…' : planBeingEdited ? 'Guardar cambios' : 'Crear borrador'}</button></div>
    </form>}
    {type === 'followUp' && showActivityForm && <form className="card dioxilife-member-form" onSubmit={createActivity}>
      <div><h2>Nueva actividad</h2><p>Define tipo, sección y los días del plan en los que aplica.</p></div>
      <label>Plantilla<select name="planId" value={selectedPlanId} onChange={event => setSelectedPlanId(event.target.value)} required><option value="" disabled>Selecciona una plantilla</option>{(data.plans || []).filter(plan => plan.status !== 'INACTIVO').map(plan => <option key={plan.id} value={plan.id}>{plan.name} · {plan.durationDays} días</option>)}</select></label>
      <label>Título<input name="title" required maxLength={200} /></label><label>Tipo<select name="activityType" defaultValue="TAREA"><option value="TAREA">Tarea</option><option value="INFORMACION">Información</option><option value="CONTROL">Control</option></select></label><label>Sección<select name="section" defaultValue="PRINCIPAL"><option value="PRINCIPAL">Principal</option><option value="ADICIONAL">Adicional</option></select></label>
      <label>Día inicial<input name="startDay" type="number" min="1" max={selectedPlan?.durationDays || 365} defaultValue="1" required /></label><label>Día final (opcional)<input name="endDay" type="number" min="1" max={selectedPlan?.durationDays || 365} /></label><label>Momento<input name="moment" maxLength={60} placeholder="Ej. Desayuno" /></label><label>Hora (opcional)<input name="time" type="time" /></label><label>Recordatorio<select name="reminder" defaultValue="NINGUNO"><option value="NINGUNO">Sin recordatorio</option><option value="A_LA_HORA">A la hora</option><option value="MIN_15_ANTES">15 minutos antes</option><option value="MIN_30_ANTES">30 minutos antes</option><option value="MIN_60_ANTES">1 hora antes</option></select></label><label className="dioxilife-map-field">Descripción<textarea name="description" rows="3" maxLength={5000} /></label><label className="dioxilife-map-field">Indicaciones adicionales<textarea name="instructions" rows="4" placeholder={'07:00 - Indicación para esta hora\n12:30 - Otra indicación'} /></label>
      <div className="dioxilife-form-actions"><button type="button" className="subtle" onClick={() => setShowActivityForm(false)}>Cancelar</button><button className="primary" disabled={saving || !data.plans?.length}>{saving ? 'Guardando…' : 'Guardar actividad'}</button></div>
    </form>}
    <div className="dioxilife-module-tabs" role="tablist" aria-label={`Secciones de ${moduleInfo(type).label}`}>
      {config.sections.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={section === id} className={section === id ? 'active' : ''} onClick={() => setSection(id)}>{label}<span>{id === 'summary' && type === 'multilevel' ? summaryRows.length : data[id === 'library' ? 'activities' : id]?.length ?? '—'}</span></button>)}
    </div>
    {type === 'foodTests' && section === 'measurements' && selectedFoodClient && !loading && !error && <section className="dioxilife-food-report-summary"><div><strong>{selectedFoodClient.name}</strong><span>{selectedFoodClient.measurementCount} mediciones totales · última {date(selectedFoodClient.lastMeasurement)}</span></div><article><span>Promedio antes</span><strong>{average('glucosaAntes')}</strong></article><article><span>Promedio después</span><strong>{average('glucosaDespues')}</strong></article><button className="subtle" type="button" onClick={() => { setSection('clients'); }}>Volver a clientes</button></section>}
    {section==='measurements' && selectedFoodClient && !loading && !error &&
      (data.reportError?<p role="alert">{data.reportError}</p>:report&&
        <section className="card food-export">
          <div><strong>Reporte individual</strong>
            <p>{report.pruebasCompletas} pruebas completas en los últimos {report.registrosRevisados} registros revisados (máximo 50).</p>
          </div>
          {report.pruebasCompletas>0?<ReportDownload key={selectedFoodClientId} reporte={report}/>:<small>Se necesita una medición completa para descargar el PDF.</small>}
        </section>)}
    {section==='measurements' && selectedFoodClient && !loading && !error && measurements.length>0 &&
      <div className="card measurement-chart"><MeasurementChart key={selectedFoodClientId} mediciones={measurements} mostrarDetalle={false}/></div>}
    {error && !loading ? <section className="card dioxilife-module-error" role="alert"><strong>No se pudieron cargar los datos</strong><p>{error}</p><button className="subtle" type="button" onClick={refresh}>Reintentar</button></section> : loading ? <section className="card dioxilife-module-loading" aria-live="polite">Cargando registros…</section> : <section className="card dioxilife-module-table-card"><div className="dioxilife-module-table-head"><div><h2>{selectedFoodClient && section === 'measurements' ? `Mediciones de ${selectedFoodClient.name}` : section === 'library' && selectedPlan ? `Actividades · ${selectedPlan.name}` : section === 'groups' && selectedGroup ? `Participantes · ${selectedGroup.name}` : config.sections.find(([id]) => id === section)?.[1]}</h2><p>{records.length ? `${records.length} registros recientes · máximo ${selectedFoodClientId?500:100}` : 'No hay registros para mostrar.'}</p></div>{type === 'foodTests' && section === 'measurements' && <select aria-label="Filtrar mediciones por cliente" value={selectedFoodClientId} onChange={event => setSection('measurements',event.target.value)}><option value="">Todos los clientes</option>{(data.clients || []).map(client => <option key={client.id} value={client.id}>{client.name}</option>)}</select>}{type === 'followUp' && section === 'library' && selectedPlan && <div className="dioxilife-row-actions"><button className="subtle" type="button" onClick={() => editPlan(selectedPlan)}>Editar plantilla</button><button className="subtle" type="button" onClick={() => setSelectedPlanId('')}>Ver toda la biblioteca</button></div>}</div>{type === 'followUp' && section === 'groups' && selectedGroup && <button className="subtle" type="button" onClick={() => setSelectedGroupId('')}>Volver a grupos</button>}{records.length > 0 && <div className="dioxilife-module-table-scroll"><table className="dioxilife-module-table"><thead><tr>{columns.map(([label]) => <th key={label}>{label}</th>)}{type === 'multilevel' && ['members', 'commissions'].includes(section) && <th>Acciones</th>}{type === 'foodTests' && section === 'clients' && <th>Reporte</th>}{type === 'followUp' && (['plans', 'library', 'clients'].includes(section) || section === 'groups' && !selectedGroupId) && <th>Acciones</th>}</tr></thead><tbody>{records.map((record, index) => <tr key={record.id || index}>{columns.map(([label, value]) => <td key={label}>{value(record)}</td>)}{type === 'multilevel' && section === 'members' && <td><div className="dioxilife-row-actions"><button type="button" className="subtle" onClick={() => moveMember(record)}>{record.status === 'ACTIVO' ? 'Suspender' : 'Reactivar'}</button>{!record.activated && <button type="button" className="subtle" onClick={() => createActivationLink(record)}>Nuevo enlace</button>}</div></td>}{type === 'multilevel' && section === 'commissions' && <td><div className="dioxilife-row-actions">{record.status === 'PENDIENTE' && <><button type="button" className="subtle" onClick={() => commissionAction(record, 'APROBADA')}>Aprobar</button><button type="button" className="subtle" onClick={() => commissionAction(record, 'ANULADA')}>Anular</button></>}{record.status === 'APROBADA' && <><button type="button" className="subtle" onClick={() => commissionAction(record, 'PAGADA')}>Marcar pagada</button><button type="button" className="subtle" onClick={() => commissionAction(record, 'ANULADA')}>Anular</button></>}</div></td>}{type === 'foodTests' && section === 'clients' && <td><button type="button" className="subtle" onClick={() => { setSection('measurements',record.id); }}>Ver reporte</button></td>}{type === 'followUp' && section === 'plans' && <td><div className="dioxilife-row-actions"><button type="button" className="subtle" onClick={() => { setSelectedPlanId(record.id); setSection('library'); }}>Actividades</button><button type="button" className="subtle" disabled={record.status !== 'ACTIVO' && record.activeActivityCount < 1} onClick={() => setPlanStatus(record, record.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO')}>{record.status === 'ACTIVO' ? 'Inactivar' : 'Activar'}</button></div></td>}{type === 'followUp' && section === 'library' && <td><button type="button" className="subtle" onClick={() => setActivityActive(record)}>{record.active ? 'Desactivar' : 'Activar'}</button></td>}{type === 'followUp' && section === 'groups' && !selectedGroupId && <td><div className="dioxilife-row-actions"><button type="button" className="subtle" onClick={() => setSelectedGroupId(record.id)}>Ver participantes</button>{record.status === 'BORRADOR' && <button type="button" className="subtle" onClick={() => setGroupStatus(record, 'ACTIVAR')}>Iniciar</button>}{record.status === 'ACTIVO' && <button type="button" className="subtle" onClick={() => setGroupStatus(record, 'FINALIZAR')}>Finalizar</button>}</div></td>}{type === 'followUp' && section === 'clients' && <td><div className="dioxilife-row-actions">{!record.isGroupMember && record.status === 'ACTIVO' && <button type="button" className="subtle" onClick={() => setClientStatus(record, 'PAUSAR')}>Pausar</button>}{!record.isGroupMember && record.status === 'PAUSADO' && <button type="button" className="subtle" onClick={() => setClientStatus(record, 'REANUDAR')}>Reanudar</button>}{!record.isGroupMember && !['COMPLETADO', 'CANCELADO'].includes(record.status) && <button type="button" className="subtle" onClick={() => setClientStatus(record, 'CANCELAR')}>Cancelar</button>}{record.isGroupMember && <span className="muted">Gestionar desde grupo</span>}</div></td>}</tr>)}</tbody></table></div>}</section>}
  </>;
}
