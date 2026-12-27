'use client';
import { useState } from 'react';
import { employeeActivity } from '../lib/employees';
const money=n=>'Bs '+Number(n||0).toLocaleString('es-BO',{minimumFractionDigits:2,maximumFractionDigits:2});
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
  const [form,setForm]=useState(false);
  const staff=data.staff;
  if(!staff)return <section className="card"><p>Ejecuta db/003_employees.sql en Neon para habilitar empleados y turnos.</p></section>;
  async function create(e) {
    e.preventDefault();const f=new FormData(e.currentTarget);
    if(await act({type:'employee',code:String(f.get('code')).trim(),name:String(f.get('name')).trim()},'Ficha registrada.'))setForm(false);
  }
  return <div className="business-stack">
    <section className="card business-form" data-form-scope>
      <button className="subtle" data-discard={form?'':undefined} onClick={()=>setForm(!form)}>{form?'Cerrar formulario':'+ Nueva ficha'}</button>
      {form&&<form onSubmit={create}><label>Código interno<input name="code" required maxLength="30"/></label>
        <label>Nombre visible<input name="name" required maxLength="80"/></label>
        <button className="primary" disabled={busy}>Guardar ficha</button></form>}
    </section>
    <section className="card business-list"><h3>Empleados y turnos</h3>
      {!staff.employees.length&&<p className="business-empty">Todavía no hay fichas.</p>}
      {staff.employees.map(e=>{
        const shift=staff.shifts.find(s=>s.employeeId===e.id&&!s.endedAt);
        return <div className="business-entry" key={e.id}><div className="business-entry-head"><b>{e.name} · {e.code}</b>
          <span className="pill">{!e.active?'Inactivo':shift?'Turno abierto':'Sin turno'}</span></div>
          {shift&&<small>Inicio {date(shift.startedAt)}</small>}
          <div className="business-actions">
            {e.active&&<button className="primary" disabled={busy} onClick={()=>act({type:shift?'shiftEnd':'shiftStart',employeeId:e.id},shift?'Turno cerrado.':'Turno iniciado.')}>{shift?'Cerrar turno':'Iniciar turno'}</button>}
            {!shift&&<button className="subtle" disabled={busy} onClick={()=>act({type:'employeeActive',employeeId:e.id,active:!e.active},'Ficha actualizada.')}>{e.active?'Desactivar':'Activar'}</button>}
          </div>
        </div>;
      })}
    </section>
    <section className="card business-list"><h3>Actividad comercial acumulada</h3>
      <p className="business-empty">La atribución se selecciona manualmente al vender o entregar un pedido.</p>
      {[...staff.employees,{id:null,name:'Sin asignar',code:''}].map(e=>{const a=employeeActivity(data,e.id);
        return <div className="business-entry" key={e.id||'none'}><b>{e.name}</b><small>{a.count} ventas · Neto tras devoluciones {money(a.net)}</small></div>;
      })}
    </section>
    <section className="card business-list"><h3>Historial de turnos</h3>
      {staff.shifts.length?staff.shifts.map(s=><div className="business-entry" key={s.id}>
        <b>{staff.employees.find(e=>e.id===s.employeeId)?.name}</b>
        <small>{date(s.startedAt)} · {s.endedAt?date(s.endedAt):'Abierto'}</small>
      </div>):<p className="business-empty">Todavía no hay turnos.</p>}
    </section>
  </div>;
}
