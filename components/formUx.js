// Errores bajo cada campo y teclado numérico, igual en todos los formularios.
const keyboard = ({ target: f }) => { if (f.type === 'number') f.inputMode = f.step.includes('.') ? 'decimal' : 'numeric'; };
const clear = ({ target: f }) => { f.removeAttribute('aria-invalid'); f.parentElement.querySelector(':scope>.field-error')?.remove(); };

export const formUx = {
  onFocusCapture: keyboard,
  onPointerDownCapture: keyboard,
  onInput: clear,
  onInvalidCapture: e => {
    e.preventDefault();
    const f = e.target;
    clear(e);
    const note = document.createElement('small');
    note.className = 'field-error';
    note.textContent = f.validity.valueMissing ? 'Completa este campo.' : f.validationMessage;
    f.setAttribute('aria-invalid', 'true');
    f.parentElement.append(note);
    if (f === f.form.querySelector('input:invalid,select:invalid,textarea:invalid')) f.focus();
  }
};
