'use client';

import { Children, isValidElement, useEffect, useMemo, useRef, useState } from 'react';

// Las opciones pueden traer varios trozos de texto, por ejemplo {nombre} · {código}.
const textOf = option => Children.toArray(option?.props?.children)
  .filter(part => typeof part === 'string' || typeof part === 'number')
  .join('');

export default function AdminSelect({ children, value, defaultValue, onChange, name, required, disabled, className = '', ...rest }) {
  const root = useRef(null);
  const options = useMemo(() => Children.toArray(children).filter(child => isValidElement(child) && child.type === 'option'), [children]);
  const menuOptions = useMemo(() => options.map((option, index) => ({ option, index })).filter(({ option }) => {
    const optionValue = String(option.props.value ?? textOf(option));
    return !(option.props.disabled && optionValue === '');
  }), [options]);
  const firstValue = options[0] ? String(options[0].props.value ?? textOf(options[0])) : '';
  const controlled = value !== undefined;
  const [internalValue, setInternalValue] = useState(String(defaultValue ?? firstValue));
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const currentValue = controlled ? String(value ?? '') : internalValue;
  const selectedIndex = Math.max(0, options.findIndex(option => String(option.props.value ?? textOf(option)) === currentValue));
  const selected = options[selectedIndex];
  const selectedText = selected ? textOf(selected) : 'Seleccionar';

  useEffect(() => {
    const close = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  useEffect(() => {
    if (open) setHighlighted(Math.max(0, menuOptions.findIndex(item => item.index === selectedIndex)));
  }, [open, selectedIndex, menuOptions]);

  function choose(option, index) {
    if (option.props.disabled) return;
    const next = String(option.props.value ?? textOf(option));
    if (!controlled) setInternalValue(next);
    setOpen(false);
    onChange?.({ target: { value: next } });
  }

  function keyDown(event) {
    if (disabled) return;
    if (event.key === 'Escape') { setOpen(false); return; }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) { setOpen(true); return; }
      if (!menuOptions.length) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setHighlighted(index => (index + step + menuOptions.length) % menuOptions.length);
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) setOpen(true);
      else if (menuOptions[highlighted]) choose(menuOptions[highlighted].option, menuOptions[highlighted].index);
    }
  }

  return <div ref={root} className={`admin-select ${open ? 'is-open' : ''} ${className}`.trim()}>
    <select className="admin-select-native" tabIndex={-1} aria-hidden="true" name={name} value={currentValue} required={required} disabled={disabled} onChange={() => {}}>
      {options.map((option, index) => <option key={option.key ?? index} value={option.props.value ?? textOf(option)} disabled={option.props.disabled}>{textOf(option)}</option>)}
    </select>
    <button type="button" className="admin-select-trigger" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(opened => !opened)} onKeyDown={keyDown} {...rest}>
      <span className={!selected ? 'is-placeholder' : ''}>{selectedText}</span>
      <span className="admin-select-chevron" aria-hidden="true" />
    </button>
    {open && <div className="admin-select-menu" role="listbox" aria-label={rest['aria-label']}>
      {menuOptions.map(({ option, index }, menuIndex) => {
        const optionValue = String(option.props.value ?? textOf(option));
        const active = optionValue === currentValue;
        return <button key={option.key ?? index} type="button" role="option" aria-selected={active} disabled={option.props.disabled} className={`admin-select-option ${active ? 'is-selected' : ''} ${highlighted === menuIndex ? 'is-highlighted' : ''}`} onMouseEnter={() => setHighlighted(menuIndex)} onClick={() => choose(option, index)}>
          <span>{textOf(option)}</span>{active && <span className="admin-select-check" aria-hidden="true">✓</span>}
        </button>;
      })}
    </div>}
  </div>;
}
