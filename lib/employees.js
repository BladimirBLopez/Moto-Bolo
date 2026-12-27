import { applyBusinessAction, withBusiness } from './business.js';
const nextId=rows=>Math.max(0,...rows.map(x=>x.id))+1;
export function withStaff(state) {
  const s=withBusiness(state);
  s.staff ||= {employees:[],shifts:[],saleEmployees:{}};
  return s;
}
export function applyStaffAction(state,a) {
  let s=withStaff(state), staff=s.staff;
  if(a.requestId&&s.business.requests?.[a.requestId])return s;
  const employee=staff.employees.find(e=>e.id===a.employeeId);
  const shift=staff.shifts.find(t=>t.employeeId===a.employeeId&&!t.endedAt);
  const now=new Date().toISOString();
  if(['employee','employeeActive','shiftStart','shiftEnd'].includes(a.type)) {
    if(a.type==='employee') {
      if(!a.code?.trim()||!a.name?.trim()||staff.employees.some(e=>e.code.toLowerCase()===a.code.trim().toLowerCase()))throw Error('El código es obligatorio y debe ser único.');
      staff.employees.push({id:nextId(staff.employees),code:a.code.trim(),name:a.name.trim(),active:true});
    } else {
      if(!employee)throw Error('Empleado inexistente.');
      if(a.type==='employeeActive') {
        if(typeof a.active!=='boolean'||(!a.active&&shift))throw Error('Cierra el turno antes de desactivar.');
        employee.active=a.active;
      } else if(a.type==='shiftStart') {
        if(!employee.active||shift)throw Error('El empleado ya tiene turno o está inactivo.');
        staff.shifts.unshift({id:nextId(staff.shifts),employeeId:employee.id,startedAt:now,endedAt:null});
      } else {
        if(!shift)throw Error('No hay turno abierto.');
        shift.endedAt=now;
      }
    }
    if(a.requestId)s.business.requests[a.requestId]=true;
    return s;
  }
  const assign=a.type==='sale'||(a.type==='orderStatus'&&a.status==='Entregado');
  if(assign&&a.employeeId&&(!employee?.active||!shift))throw Error('El operador necesita un turno abierto.');
  s=applyBusinessAction(s,a);staff=s.staff;
  if(assign&&a.employeeId) {
    const sale=a.type==='sale'?s.sales.at(-1):s.sales.find(x=>x.id===s.business.orders.find(o=>o.id===a.orderId)?.saleId);
    if(sale){sale.employeeId=a.employeeId;staff.saleEmployees[sale.id]=a.employeeId;}
  }
  return s;
}
export function employeeActivity(data,employeeId) {
  const sales=data.sales.filter(s=>(s.employeeId||null)===(employeeId||null));
  const ids=new Set(sales.map(s=>s.id));
  const returned=(data.business?.returns||[]).filter(r=>ids.has(r.saleId)).reduce((n,r)=>n+r.total,0);
  return {count:sales.length,net:sales.reduce((n,s)=>n+s.total,0)-returned};
}
