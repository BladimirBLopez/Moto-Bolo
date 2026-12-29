'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

function snapshot(form){
  return JSON.stringify([...new FormData(form)].map(([key,value])=>[
    key,typeof value==='string'?value:value.name?[value.name,value.size,value.lastModified]:''
  ]));
}
export function useUnsavedForms(){
  const baseline=useRef(new WeakMap()), dirty=useRef(new Set()), submitted=useRef(null);
  const decision=useRef(null), replay=useRef(false);
  const [prompt,setPrompt]=useState(false);
  const confirmLeave=useCallback((scope=null)=>{
    for(const form of dirty.current)if(!form.isConnected)dirty.current.delete(form);
    const affected=[...dirty.current].filter(form=>!scope||scope.contains(form));
    if(!affected.length)return Promise.resolve(true);
    if(decision.current)return Promise.resolve(false);
    return new Promise(resolve=>{decision.current={resolve,affected};setPrompt(true);});
  },[]);
  const answer=useCallback(discard=>{
    const d=decision.current;if(!d)return;
    if(discard)for(const form of d.affected){dirty.current.delete(form);baseline.current.set(form,snapshot(form));}
    decision.current=null;setPrompt(false);d.resolve(discard);
  },[]);
  const saved=useCallback(()=>{
    const s=submitted.current;submitted.current=null;
    if(!s||!s.form.isConnected)return true;
    baseline.current.set(s.form,s.value);
    const clean=snapshot(s.form)===s.value;
    if(clean)dirty.current.delete(s.form);else dirty.current.add(s.form);
    return clean;
  },[]);
  const failed=useCallback(()=>{submitted.current=null;},[]);
  useEffect(()=>{
    const focused=new WeakSet();
    // Al abrir una ventana, el cursor queda listo en el primer campo (en celular no, para no abrir el teclado).
    function focusDialog(){
      const dialog=document.querySelector('.overlay .dialog');
      if(!dialog||focused.has(dialog))return;
      focused.add(dialog);
      if(matchMedia('(pointer: fine)').matches&&!dialog.contains(document.activeElement))
        dialog.querySelector('form input:not([type=hidden]):not([type=file]):not([type=checkbox]),form textarea,form .admin-select-trigger')?.focus();
    }
    function register(){
      focusDialog();
      document.querySelectorAll('form').forEach(form=>{if(!baseline.current.has(form))baseline.current.set(form,snapshot(form));});
      for(const form of dirty.current)if(!form.isConnected)dirty.current.delete(form);
    }
    function update(form){
      if(!form)return;
      if(!baseline.current.has(form))baseline.current.set(form,snapshot(form));
      queueMicrotask(()=>{
        if(snapshot(form)===baseline.current.get(form))dirty.current.delete(form);
        else dirty.current.add(form);
      });
    }
    function change(e){update(e.target.closest?.('form'));}
    function submit(e){submitted.current={form:e.target,value:snapshot(e.target)};}
    function click(e){
      if(e.target.closest?.('[data-mark-dirty]'))update(e.target.closest('form'));
      const button=e.target.closest?.('[data-discard]');
      if(!button||replay.current)return;
      const scope=button.closest('[data-form-scope]');
      if(!scope||![...dirty.current].some(f=>f.isConnected&&scope.contains(f)))return;
      e.preventDefault();e.stopImmediatePropagation();
      confirmLeave(scope).then(ok=>{if(ok&&button.isConnected){replay.current=true;try{button.click();}finally{replay.current=false;}}});
    }
    function unload(e){if([...dirty.current].some(f=>f.isConnected)){e.preventDefault();e.returnValue='';}}
    function key(e){if(e.key==='Escape'&&decision.current){e.preventDefault();answer(false);}}
    register();
    const observer=new MutationObserver(register);
    observer.observe(document.body,{childList:true,subtree:true});
    document.addEventListener('input',change,true);document.addEventListener('change',change,true);
    document.addEventListener('submit',submit,true);document.addEventListener('click',click,true);
    document.addEventListener('keydown',key);window.addEventListener('beforeunload',unload);
    return ()=>{observer.disconnect();document.removeEventListener('input',change,true);document.removeEventListener('change',change,true);
      document.removeEventListener('submit',submit,true);document.removeEventListener('click',click,true);
      document.removeEventListener('keydown',key);window.removeEventListener('beforeunload',unload);
      decision.current?.resolve(false);decision.current=null;};
  },[answer,confirmLeave]);
  return {confirmLeave,saved,failed,prompt,answer};
}
export function UnsavedPrompt({answer}){
  const cancel=useRef(null), dialog=useRef(null);
  useEffect(()=>{const previous=document.activeElement;cancel.current?.focus();
    return ()=>{if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};
  },[]);
  return <div className="unsaved-overlay"><section className="unsaved-dialog" role="alertdialog" aria-modal="true"
    ref={dialog} onKeyDown={e=>{if(e.key!=='Tab')return;const buttons=[...dialog.current.querySelectorAll('button')];
      if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus();}
    }}
    aria-labelledby="unsaved-title" aria-describedby="unsaved-description">
    <h2 id="unsaved-title">Cambios sin guardar</h2>
    <p id="unsaved-description">Si sales ahora, se perderán los cambios que todavía no guardaste.</p>
    <div><button ref={cancel} className="subtle" onClick={()=>answer(false)}>Seguir editando</button>
      <button className="primary" onClick={()=>answer(true)}>Descartar cambios</button></div>
  </section></div>;
}
