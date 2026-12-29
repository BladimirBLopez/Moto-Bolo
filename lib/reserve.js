import { dayKey } from './date.js';

const sum = (list, value) => list.reduce((n, x) => n + value(x), 0);
const round = n => Math.round(n * 100) / 100;

// Fondo de reposición: costo de lo vendido (menos devoluciones) menos lo ya pagado en mercadería.
export function replacementFund({ sales, returns = [], purchases = [], payments = [] }, until) {
  const upTo = x => dayKey(x.date) <= until;
  const soldCost = sum(sales.filter(upTo), s => sum(s.items, i => i.cost * i.qty));
  const returnedCost = sum(returns.filter(upTo), r => {
    const sale = sales.find(s => s.id === r.saleId);
    return sum(r.items, i => (sale?.items.find(x => x.productId === i.productId)?.cost || 0) * i.qty);
  });
  const investment = new Set(purchases.filter(p => p.investment).map(p => p.id));
  const restocked = sum(purchases.filter(p => upTo(p) && !p.investment && p.payment !== 'Por pagar'), p => Number(p.total))
    + sum(payments.filter(p => upTo(p) && !investment.has(p.purchaseId)), p => Number(p.amount));
  const owed = sum(purchases.filter(p => upTo(p) && p.payment === 'Por pagar'), p => Number(p.total))
    - sum(payments.filter(upTo), p => Number(p.amount));
  const reserved = round(soldCost - returnedCost);
  return { reserved, restocked: round(restocked), balance: round(reserved - restocked), owed: round(owed) };
}

// Acumulado, total y promedio de los días ya transcurridos.
export function accumulate(daily, today) {
  let sales = 0, net = 0;
  const rows = daily.filter(d => d.key <= today).map(d => ({ ...d,
    runningSales: sales = round(sales + d.sales), runningNet: net = round(net + d.net) }));
  const total = Object.fromEntries(['sales', 'cost', 'profit', 'expenses', 'net'].map(k => [k, round(sum(rows, r => r[k]))]));
  const average = Object.fromEntries(Object.entries(total).map(([k, v]) => [k, round(v / (rows.length || 1))]));
  return { rows, total, average };
}
