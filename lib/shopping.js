export const shoppingKey = 'motobolo-shopping-v1';

export function parseShopping(raw) {
  let saved;
  try { saved = JSON.parse(raw); } catch {}
  const cart = Object.fromEntries(Object.entries(saved?.cart || {}).filter(([id,qty])=>
    /^[1-9]\d*$/.test(id) && Number.isSafeInteger(qty) && qty>0));
  const favorites = Array.isArray(saved?.favorites) ? saved.favorites : [];
  return {cart,favorites:[...new Set(favorites.filter(id=>Number.isSafeInteger(id)&&id>0))]};
}

export function changeQuantity(cart,product,delta) {
  const next = {...cart};
  const qty = Math.min(product.stock,(next[product.id] || 0)+delta);
  if(qty>0) next[product.id]=qty;
  else delete next[product.id];
  return next;
}
