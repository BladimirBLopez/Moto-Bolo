import { PAYMENTS } from './payments.js';
export function applyAction(state, action) {
  const s = structuredClone(state);
  const now = new Date().toISOString();
  if (action.type === 'product') {
    const p = action.product;
    if (!p.name?.trim() || !p.category?.trim() || !Number.isFinite(p.price) || p.price <= 0 || !Number.isFinite(p.cost) || p.cost < 0 || !Number.isInteger(p.stock) || p.stock < 0 || !Number.isInteger(p.min) || p.min < 0) throw Error('Revisa los datos del producto.');
    s.products.push({ ...p, name: p.name.trim(), id: Math.max(0, ...s.products.map(x => x.id)) + 1, color: p.color || 'gold' });
  } else if (action.type === 'sale') {
    if (!s.cash.open) throw Error('Abre la caja antes de vender.');
    if (!PAYMENTS.includes(action.payment) || !action.items?.length) throw Error('Selecciona productos y método de pago.');
    const grouped = new Map();
    for (const item of action.items) {
      if (!Number.isInteger(item.qty) || item.qty < 1) throw Error('Cantidad inválida.');
      grouped.set(item.productId, (grouped.get(item.productId) || 0) + item.qty);
    }
    const items = [];
    for (const [id, qty] of grouped) {
      const p = s.products.find(x => x.id === id);
      if (!p || p.stock < qty) throw Error('Stock insuficiente.');
      p.stock -= qty;
      items.push({ productId: id, name: p.name, qty, price: p.price, cost: p.cost });
      s.movements.push({ productId: id, qty: -qty, date: now, reason: 'Venta' });
    }
    s.sales.push({ id: Math.max(1000, ...s.sales.map(x => x.id)) + 1, date: now, payment: action.payment, total: Math.round(items.reduce((n, i) => n + i.price * i.qty, 0) * 100) / 100, items });
  } else if (action.type === 'stock') {
    const p = s.products.find(x => x.id === action.productId);
    if (!p || !Number.isInteger(action.qty) || action.qty === 0 || p.stock + action.qty < 0 || !action.reason?.trim()) throw Error('Revisa la cantidad y el motivo.');
    p.stock += action.qty;
    s.movements.push({ productId: p.id, qty: action.qty, date: now, reason: action.reason.trim() });
  } else if (action.type === 'cash') {
    if (s.cash.open) s.cash = { ...s.cash, open: false, closedAt: now };
    else {
      if (!Number.isFinite(action.initial) || action.initial < 0) throw Error('Monto inicial inválido.');
      s.cash = { open: true, initial: action.initial, openedAt: now };
    }
  } else throw Error('Operación desconocida.');
  return s;
}
