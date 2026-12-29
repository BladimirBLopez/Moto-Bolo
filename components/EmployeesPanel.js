'use client';
import PanelForm from './PanelForm';
import { useState } from 'react';
import { employeeActivity } from '../lib/employees';
import { money } from '../lib/format';

const date=d=>new Date(d).toLocaleString('es-BO',{dateStyle:'short',timeStyle:'short'});
export function EmployeeSelect({staff,value,onChange}) {
  const ids=new Set((staff?.shifts||[]).filter(s=>!s.endedAt).map(s=>s.employeeId));
  const available=(staff?.employees||[]).filter(e=>e.active&&ids.has(e.id));
  if(!available.length)return null;
  return <label>Operador registrado
    <select value={value} onChange={e=>onChange(e.target.value)}>
      <option value="">Sin asignar</option>
      {available.map(e=><option key={e.id} value={e.id}>{e.name} · {e.code}</option>)}
    </select>
  </label>;
}
export default function EmployeesPanel({data,act,busy}) {
  const [query,setQuery]=useState(''), [filter,setFilter]=useState('all');
  const [historyLimit,setHistoryLimit]=useState(10);
  const staff=data.staff;
  if(!staff)return <section className="card"><p>Ejecuta db/003_employees.sql en Neon para habilitar empleados y turnos.</p></section>;
  const create=f=>act({type:'employee',code:String(f.get('code')).trim(),name:String(f.get('name')).trim()},'Ficha registrada.');
  const openShifts=staff.shifts.filter(s=>!s.endedAt);
  const activeCount=staff.employees.filter(e=>e.active).length;
  const visible=staff.employees.filter(e=>
    (e.name+' '+e.code).toLocaleLowerCase('es').includes(query.trim().toLocaleLowerCase('es'))&&
    (filter==='all'||(filter==='inactive'?!e.active:filter==='on'?openShifts.some(s=>s.employeeId===e.id):e.active&&!openShifts.some(s=>s.employeeId===e.id))));
  return <div className="business-stack staff-workspace">
    <div className="staff-summary">
      <div className="card"><small>Empleados activos</small><strong>{activeCount}</strong></div>
      <div className="card"><small>Turnos abiertos</small><strong>{openShifts.length}</strong></div>
      <div className="card"><small>Fichas inactivas</small><strong>{staff.employees.length-activeCount}</strong></div>
    </div>
    <PanelForm title="Nueva ficha" busy={busy} onSubmit={create}><label>Código interno<input name="code" required maxLength="30"/></label>
        <label>Nombre visible<input name="name" required maxLength="80"/></label></PanelForm>
    <section className="card business-list"><h3>Equipo y turnos</h3>
      <div className="staff-filters">
        <label>Buscar empleado<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nombre o código"/></label>
        <label>Estado<select value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="all">Todos</option><option value="on">Con turno abierto</option>
          <option value="off">Activos sin turno</option><option value="inactive">Inactivos</option>
        </select></label>
      </div>
      {!staff.employees.length&&<p className="business-empty">Todavía no hay fichas.</p>}
      {!!staff.employees.length&&!visible.length&&<p className="business-empty">No hay empleados que coincidan con los filtros.</p>}
      {visible.map(e=>{
        const shift=staff.shifts.find(s=>s.employeeId===e.id&&!s.endedAt);
        const activity=employeeActivity(data,e.id);
        return <div className="business-entry" key={e.id}><div className="business-entry-head"><b>{e.name} · {e.code}</b>
          <span className="pill">{!e.active?'Inactivo':shift?'Turno abierto':'Sin turno'}</span></div>
          {shift&&<small>Inicio {date(shift.startedAt)}</small>}
          <small>{e.user?.active?`Acceso de cajero: ${e.user.username}`:'Sin acceso al sistema'}</small>
          {e.active&&<div className="business-actions"><PanelForm title={e.user?.active?'Cambiar acceso':'Dar acceso'} busy={busy} onSubmit={f=>act({type:'userSave',employeeId:e.id,username:f.get('username'),password:f.get('password')},'Acceso guardado.')}>
            <label>Usuario<input name="username" required minLength="3" maxLength="40" autoComplete="off" defaultValue={e.user?.username||''}/></label>
            <label>Contraseña nueva<input name="password" type="password" required minLength="8" maxLength="200" autoComplete="new-password"/></label></PanelForm>
            {e.user?.active&&<button type="button" className="subtle" disabled={busy} onClick={()=>act({type:'userSave',employeeId:e.id,active:false},'Acceso quitado.')}>Quitar acceso</button>}</div>}
          <details className="staff-activity"><summary>Actividad comercial</summary>
            <small>{activity.count} ventas · Neto tras devoluciones {money(activity.net)}</small>
          </details>
          <div className="business-actions">
            {e.active&&<button className="primary" disabled={busy} onClick={()=>act({type:shift?'shiftEnd':'shiftStart',employeeId:e.id},shift?'Turno cerrado.':'Turno iniciado.')}>{shift?'Cerrar turno':'Iniciar turno'}</button>}
            {!shift&&<button className="subtle" disabled={busy} onClick={()=>act({type:'employeeActive',employeeId:e.id,active:!e.active},'Ficha actualizada.')}>{e.active?'Desactivar':'Activar'}</button>}
          </div>
        </div>;
      })}
    </section>
    <section className="card business-list"><details><summary className="staff-history-title">Historial de turnos</summary>
      {staff.shifts.length?staff.shifts.slice(0,historyLimit).map(s=><div className="business-entry" key={s.id}>
        <b>{staff.employees.find(e=>e.id===s.employeeId)?.name}</b>
        <small>{date(s.startedAt)} · {s.endedAt?date(s.endedAt):'Abierto'}</small>
      </div>):<p className="business-empty">Todavía no hay turnos.</p>}
      {staff.shifts.length>historyLimit&&<button className="subtle" onClick={()=>setHistoryLimit(n=>n+10)}>Ver más turnos</button>}
    </details>
    <details className="staff-activity"><summary>Ventas sin asignar</summary>
      <small>{employeeActivity(data,null).count} ventas · Neto tras devoluciones {money(employeeActivity(data,null).net)}</small>
    </details>
    </section>
  </div>;
}
