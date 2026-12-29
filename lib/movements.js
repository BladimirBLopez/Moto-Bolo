// Reconstruye el stock de un período desde el stock actual hacia atrás.
export function stockMovement(products, movements, start, inPeriod) {
  const rows = new Map(products.map(p => [p.id, { id: p.id, name: p.name, brand: p.brand || '', size: p.size || '',
    bought: 0, sold: 0, returned: 0, adjusted: 0, after: 0, current: p.stock }]));
  for (const m of movements) {
    const row = rows.get(m.productId);
    if (!row) continue;
    if (!inPeriod(m.date)) { if (new Date(m.date) >= start) row.after += m.qty; continue; }
    if (m.reason === 'Venta') row.sold -= m.qty;
    else if (m.reason.startsWith('Compra #')) row.bought += m.qty;
    else if (m.reason.startsWith('Devolución #')) row.returned += m.qty;
    else row.adjusted += m.qty;
  }
  return [...rows.values()].map(({ after, current, ...r }) => {
    const final = current - after;
    return { ...r, initial: final - r.bought + r.sold - r.returned - r.adjusted, final };
  });
}
