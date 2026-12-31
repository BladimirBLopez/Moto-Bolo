import { ChevronRight, CircleCheck, PackageX, PackageOpen, ClipboardList } from 'lucide-react';

export default function WorkQueue({queue,go}) {
  const {active,out,restock}=queue;
  const first=active[0];
  const tasks=[
    {label:'Pedidos por atender',count:active.length,icon:ClipboardList,tone:'orders',
      detail:first && 'Primero: pedido #'+first.id+' · '+first.status,action:()=>go('orders')},
    {label:'Sin existencias',count:out.length,icon:PackageX,tone:'out',
      detail:out[0]?.name,action:()=>go('stock','agotados')},
    {label:'Por reponer',count:restock.length,icon:PackageOpen,tone:'restock',
      detail:restock[0]?.name,action:()=>go('stock','reponer')}
  ].filter(task=>task.count);
  return <section className="card work-queue" aria-labelledby="queue-title">
    <div className="card-head"><div><div className="kicker">OPERACIÓN</div><h3 id="queue-title">Prioridades</h3></div></div>
    {tasks.length?tasks.map(({label,count,icon:Symbol,tone,detail,action})=>
      <button key={tone} onClick={action}>
        <span className={'queue-icon '+tone}><Symbol size={20}/></span>
        <span className="queue-label">{label}<small>{detail}</small></span>
        <strong>{count}</strong><ChevronRight size={16}/>
      </button>):<p><CircleCheck size={20}/> Pedidos e inventario al día</p>}
  </section>;
}
