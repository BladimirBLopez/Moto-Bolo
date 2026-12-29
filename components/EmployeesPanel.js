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
  const [query,setQuery]=useState('');
  const staff=data.staff;
  if(!staff)return <section className="card"><p>Ejecuta db/003_employees.sql en Neon para habilitar empleados y turnos.</p></section>;
  const text=v=>v.toLocaleLowerCase('es');
  const visible=staff.employees.filter(e=>text(e.name+' '+e.code).includes(text(query.trim())))
    .sort((a,b)=>b.active-a.active||a.name.localeCompare(b.name,'es'));
  const create=f=>act({type:'employee',code:String(f.get('code')).trim(),name:String(f.get('name')).trim()},'Empleado registrado.');
  return <div className="business-stack">
    <div className="staff-toolbar">
      <input type="search" aria-label="Buscar empleado" placeholder="Buscar por nombre o código" value={query} onChange={e=>setQuery(e.target.value)}/>
      <PanelForm title="Nuevo empleado" busy={busy} onSubmit={create}>
        <label>Nombre<input name="name" required maxLength="80"/></label>
        <label>Código interno<input name="code" required maxLength="30"/></label></PanelForm>
    </div>
    <section className="card">
      {!visible.length?<p className="business-empty">{staff.employees.length?'Nadie coincide con la búsqueda.':'Todavía no hay empleados.'}</p>:
      <div className="table-scroll movement-table"><table><thead><tr><th>Empleado</th><th>Turno</th><th>Usuario</th><th className="right">Ventas</th><th>Acciones</th></tr></thead>
        <tbody>{visible.map(e=>{
          const shift=staff.shifts.find(s=>s.employeeId===e.id&&!s.endedAt), activity=employeeActivity(data,e.id), access=e.user?.active;
          return <tr key={e.id}>
            <td><b>{e.name}</b><small>{e.code}{e.active?'':' · Inactivo'}</small></td>
            <td data-label="Turno">{shift?`Desde ${date(shift.startedAt)}`:'—'}</td>
            <td data-label="Usuario">{access?e.user.username:'Sin acceso'}</td>
            <td data-label="Ventas" className="right">{activity.count} · {money(activity.net)}</td>
            <td data-label="Acciones"><div className="staff-actions">
              {e.active&&<button type="button" className="subtle" disabled={busy} onClick={()=>act({type:shift?'shiftEnd':'shiftStart',employeeId:e.id},shift?'Turno cerrado.':'Turno iniciado.')}>{shift?'Cerrar turno':'Iniciar turno'}</button>}
              <details className="staff-more"><summary>Más</summary><div>
                {e.active&&<PanelForm title={access?'Cambiar contraseña':'Dar acceso'} label={access?'Cambiar contraseña':'Dar acceso'} triggerClass="subtle" busy={busy} onSubmit={f=>act({type:'userSave',employeeId:e.id,username:f.get('username'),password:f.get('password')},'Acceso guardado.')}>
                  <label>Usuario<input name="username" required minLength="3" maxLength="40" autoComplete="off" defaultValue={e.user?.username||''}/></label>
                  <label>Contraseña nueva<input name="password" type="password" required minLength="8" maxLength="200" autoComplete="new-password"/></label></PanelForm>}
                {access&&<button type="button" className="subtle" disabled={busy} onClick={()=>act({type:'userSave',employeeId:e.id,active:false},'Acceso quitado.')}>Quitar acceso</button>}
                {!shift&&<button type="button" className="subtle" disabled={busy} onClick={()=>act({type:'employeeActive',employeeId:e.id,active:!e.active},'Ficha actualizada.')}>{e.active?'Dar de baja':'Reactivar'}</button>}
              </div></details>
            </div></td>
          </tr>;})}</tbody></table></div>}
    </section>
    {!!staff.shifts.length&&<details className="card"><summary>Historial de turnos (últimos 20)</summary>
      {staff.shifts.slice(0,20).map(s=><div className="business-entry" key={s.id}><b>{staff.employees.find(e=>e.id===s.employeeId)?.name}</b>
        <small>{date(s.startedAt)} · {s.endedAt?date(s.endedAt):'Abierto'}</small></div>)}
    </details>}
  </div>;
}
