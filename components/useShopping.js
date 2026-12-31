'use client';

import { useEffect, useRef, useState } from 'react';
import { parseShopping, shoppingKey } from '../lib/shopping';

export function useShopping() {
  const [state,setState] = useState({cart:{},favorites:[]});
  const current = useRef(state);
  useEffect(()=>{
    function restore(event) {
      if(event?.type==='storage' && event.key!==null && event.key!==shoppingKey) return;
      try {
        current.current=parseShopping(localStorage.getItem(shoppingKey));
        setState(current.current);
      } catch {}
    }
    restore();
    window.addEventListener('storage',restore);
    window.addEventListener('pageshow',restore);
    return ()=>{
      window.removeEventListener('storage',restore);
      window.removeEventListener('pageshow',restore);
    };
  },[]);

  function update(key,value) {
    const previous=current.current;
    const next={...previous,[key]:typeof value==='function'?value(previous[key]):value};
    current.current=next;
    setState(next);
    try { localStorage.setItem(shoppingKey,JSON.stringify(next)); return true; }
    catch { return false; }
  }
  return {...state,setCart:value=>update('cart',value),setFavorites:value=>update('favorites',value)};
}
