'use client';
import { useState } from 'react';
import AdminSelect from './AdminSelect';

export default function CatalogField({label,name,value,onChange,options,normalize}) {
  const [adding,setAdding]=useState(false);
  const uniqueOptions=[...new Map(options.map(option=>[normalize(option),option])).values()];
  const selected=uniqueOptions.findIndex(x=>normalize(x)===normalize(value));
  return <div className="catalog-field">
    <input type="hidden" name={name} value={value}/>
    {adding||!options.length?<><label>{label} nueva
      <input value={value} maxLength={100} required placeholder={name==='size'?'Ej. 6 × 330 ml':'Ej. Whisky'}
        onChange={e=>onChange(e.target.value)}/></label>
      {!!uniqueOptions.length&&<button type="button" className="subtle" onClick={()=>{setAdding(false);onChange('');}}>Elegir existente</button>}
    </>:<label>{label}<AdminSelect value={selected<0?'':String(selected)} required
      onChange={e=>{if(e.target.value==='new'){setAdding(true);onChange('');}else onChange(uniqueOptions[Number(e.target.value)]||'');}}>
      <option value="" disabled>Seleccionar</option>
      {uniqueOptions.map((option,i)=><option key={normalize(option)} value={i}>{option}</option>)}
      <option value="new">+ Crear {label.toLocaleLowerCase('es')}</option>
    </AdminSelect></label>}
  </div>;
}
