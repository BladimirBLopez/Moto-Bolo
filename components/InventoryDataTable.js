'use client';
import { useMemo, useState } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowDown, ArrowDownUp, ArrowUp, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { money } from '../lib/format';

function SortLabel({column,children}) {
  const sorted=column.getIsSorted();
  return <button className="data-sort" onClick={column.getToggleSortingHandler()} aria-label={`Ordenar por ${children}`}>
    {children}{sorted==='asc'?<ArrowUp size={13}/>:sorted==='desc'?<ArrowDown size={13}/>:<ArrowDownUp size={13}/>}
  </button>;
}

import { inBoxes } from '../lib/boxes';

export default function InventoryDataTable({products,performance,act,busy}) {
  const [globalFilter,setGlobalFilter]=useState('');
  const [sorting,setSorting]=useState([{id:'identity',desc:false}]);
  const [pagination,setPagination]=useState({pageIndex:0,pageSize:10});
  const columns=useMemo(()=>[
    {id:'identity',accessorFn:p=>`${p.category} ${p.brand||''} ${p.name} ${p.size}`,header:({column})=><SortLabel column={column}>Producto</SortLabel>,cell:({row})=><div className="data-product"><b>{row.original.category}</b><small>{row.original.brand||'Sin marca'} · {row.original.name} · {row.original.size}</small></div>},
    {accessorKey:'stock',header:({column})=><SortLabel column={column}>Stock</SortLabel>,meta:{align:'right'},cell:({getValue,row})=><span className={getValue()<=row.original.min?'stock-pill':'pill'}>{inBoxes(getValue(),row.original.box)}</span>},
    {id:'threshold',accessorFn:p=>p.min,header:({column})=><SortLabel column={column}>Alerta / meta</SortLabel>,meta:{align:'right'},cell:({row})=><span>{row.original.min} / {row.original.target||row.original.min*2}</span>},
    {accessorKey:'cost',header:({column})=><SortLabel column={column}>Compra</SortLabel>,meta:{align:'right'},cell:({getValue})=>money(getValue())},
    {accessorKey:'price',header:({column})=><SortLabel column={column}>Venta</SortLabel>,meta:{align:'right'},cell:({getValue})=>money(getValue())},
    {id:'unitProfit',accessorFn:p=>p.price-p.cost,header:({column})=><SortLabel column={column}>Utilidad / ud.</SortLabel>,meta:{align:'right'},cell:({getValue,row})=>`${money(getValue())} (${row.original.price?Math.round(getValue()/row.original.price*100):0}%)`},
    {id:'sold',accessorFn:p=>performance.get(p.id)?.units||0,header:({column})=><SortLabel column={column}>Vendidas</SortLabel>,meta:{align:'right'}},
    {id:'periodProfit',accessorFn:p=>{const sold=performance.get(p.id)||{revenue:0,cost:0};return sold.revenue-sold.cost;},header:({column})=><SortLabel column={column}>Utilidad período</SortLabel>,meta:{align:'right'},cell:({getValue})=>money(getValue())},
    {id:'reorder',enableSorting:false,enableGlobalFilter:false,header:'Reposición',cell:({row})=>{const p=row.original;return <div className="data-reorder"><form className="reorder-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);act({type:'inventorySettings',productId:p.id,min:Number(f.get('min')),target:Number(f.get('target')),box:Number(f.get('box')||0)},'Alerta y meta de inventario actualizadas.');}}><input aria-label={`Alertar ${p.name} al llegar a`} name="min" type="number" min="0" defaultValue={p.min} required/><input aria-label={`Reponer ${p.name} hasta`} name="target" type="number" min={p.min} defaultValue={p.target||p.min*2} required/><input aria-label={`Unidades por caja de ${p.name}`} name="box" type="number" min="2" max="1000" placeholder="Uds./caja" title="Unidades por caja" defaultValue={p.box||''}/><button className="subtle" disabled={busy}>Guardar</button></form>{p.stock<=p.min&&<small className="reorder-warning">Comprar {inBoxes(Math.max(0,(p.target||p.min*2)-p.stock),p.box)}</small>}</div>;}}
  ],[act,busy,performance]);
  const table=useReactTable({data:products,columns,state:{globalFilter,sorting,pagination},onGlobalFilterChange:setGlobalFilter,onSortingChange:setSorting,onPaginationChange:setPagination,getCoreRowModel:getCoreRowModel(),getFilteredRowModel:getFilteredRowModel(),getSortedRowModel:getSortedRowModel(),getPaginationRowModel:getPaginationRowModel(),globalFilterFn:'includesString'});
  const visible=table.getFilteredRowModel().rows.length;
  return <div className="data-table-shell">
    <div className="data-table-toolbar"><label className="data-table-search"><Search size={16}/><input value={globalFilter} onChange={e=>{setGlobalFilter(e.target.value);table.setPageIndex(0);}} placeholder="Buscar producto, marca o categoría…" aria-label="Buscar inventario"/></label><span>{visible} {visible===1?'producto':'productos'}</span></div>
    <div className="table-scroll data-table-scroll"><table><thead>{table.getHeaderGroups().map(group=><tr key={group.id}>{group.headers.map(header=><th key={header.id} className={header.column.columnDef.meta?.align==='right'?'right':''}>{header.isPlaceholder?null:flexRender(header.column.columnDef.header,header.getContext())}</th>)}</tr>)}</thead><tbody>{table.getRowModel().rows.map(row=><tr key={row.id}>{row.getVisibleCells().map(cell=><td key={cell.id} className={cell.column.columnDef.meta?.align==='right'?'right':''}>{flexRender(cell.column.columnDef.cell,cell.getContext())}</td>)}</tr>)}{!table.getRowModel().rows.length&&<tr><td colSpan={columns.length} className="data-empty">No encontramos productos con esa búsqueda.</td></tr>}</tbody></table></div>
    <div className="data-table-footer"><span>Mostrando {visible?table.getState().pagination.pageIndex*table.getState().pagination.pageSize+1:0}–{Math.min((table.getState().pagination.pageIndex+1)*table.getState().pagination.pageSize,visible)} de {visible}</span><div className="data-table-paging"><label>Filas<select value={table.getState().pagination.pageSize} onChange={e=>table.setPageSize(Number(e.target.value))}><option value="10">10</option><option value="25">25</option><option value="50">50</option></select></label><button className="subtle" aria-label="Página anterior" onClick={()=>table.previousPage()} disabled={!table.getCanPreviousPage()}><ChevronLeft size={16}/></button><b>{table.getState().pagination.pageIndex+1} / {Math.max(1,table.getPageCount())}</b><button className="subtle" aria-label="Página siguiente" onClick={()=>table.nextPage()} disabled={!table.getCanNextPage()}><ChevronRight size={16}/></button></div></div>
  </div>;
}
