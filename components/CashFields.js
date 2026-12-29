'use client';
import { useState } from 'react';
import { money } from '../lib/format';

// Mismos campos para administrador y cajero. Solo el administrador pasa el esperado: el cajero cuenta a ciegas.
export default function CashFields({ open, expected }) {
  const [counted, setCounted] = useState('');
  if (!open) return <label>Efectivo inicial (Bs)<input name="initial" type="number" min="0" step="0.01" required defaultValue="0"/></label>;
  const difference = counted === '' || expected == null ? null : Math.round((Number(counted) - expected) * 100) / 100;
  return <>
    {expected != null && <div className="cash-expected"><span>Efectivo esperado</span><b>{money(expected)}</b></div>}
    <label>Efectivo contado (Bs)<input name="counted" type="number" min="0" step="0.01" required value={counted} onChange={e => setCounted(e.target.value)}/></label>
    {difference != null && <p className={'cash-difference' + (difference ? ' off' : '')} role="status">
      {difference === 0 ? 'La caja cuadra.' : `${difference > 0 ? 'Sobran' : 'Faltan'} ${money(Math.abs(difference))}`}</p>}
  </>;
}
