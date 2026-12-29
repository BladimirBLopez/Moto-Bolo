const total = (list, value) => Math.round(list.reduce((n, p) => n + value(p), 0) * 100) / 100;

// Agrupa el inventario por marca, con su inversión y utilidad posible.
export function groupByBrand(products) {
  const groups = new Map();
  for (const p of products) {
    const brand = p.brand?.trim() || 'Sin marca', key = brand.toLocaleLowerCase('es');
    if (!groups.has(key)) groups.set(key, { brand, items: [] });
    groups.get(key).items.push(p);
  }
  return [...groups.values()].sort((a, b) => a.brand.localeCompare(b.brand, 'es')).map(g => ({ ...g,
    items: g.items.sort((a, b) => a.name.localeCompare(b.name, 'es')),
    cost: total(g.items, p => p.cost * p.stock),
    profit: total(g.items, p => (p.price - p.cost) * p.stock) }));
}
