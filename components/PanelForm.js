'use client';
import { useState } from 'react';
import { formUx } from './formUx';

export function FormDialog({ title, onClose, onSubmit, busy, blocked = false, submitLabel = 'Guardar', dialogClassName = '', children }) {
  return <div className="overlay"><div className={`dialog ${dialogClassName}`} data-form-scope role="dialog" aria-modal="true" aria-label={title}>
    <div className="dialog-head form-head"><h3>{title}</h3>
      <button type="button" className="form-close" data-discard="" aria-label="Cerrar" onClick={onClose}>×</button></div>
    <form className="business-form" onSubmit={onSubmit} {...formUx}>{children}
      <div className="form-actions"><button type="button" className="subtle" data-discard="" onClick={onClose}>Cancelar</button>
        <button className="primary" disabled={busy || blocked}>{submitLabel}</button></div>
    </form>
  </div></div>;
}

export default function PanelForm({ title, onSubmit, busy, disabled = false, label, triggerClass = 'primary', children }) {
  const [open, setOpen] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (await onSubmit(new FormData(e.currentTarget))) setOpen(false);
  }
  return <>
    <button className={triggerClass} type="button" onClick={() => setOpen(true)} disabled={disabled}>{label || `+ ${title}`}</button>
    {open && <FormDialog title={title} busy={busy} onSubmit={submit} onClose={() => setOpen(false)}>{children}</FormDialog>}
  </>;
}
