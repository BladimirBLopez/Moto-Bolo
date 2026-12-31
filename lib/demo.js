export function createDemo() {
  const now = new Date();
  const day = (offset, hour, minute = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() - offset);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };
  const products = [
    { id: 1, name: 'Kit de cuidado personal', category: 'Kits', size: '4 piezas', cost: 120, price: 165, stock: 18, min: 5, color: 'red' },
    { id: 2, name: 'Kit de higiene diaria', category: 'Kits', size: '3 piezas', cost: 85, price: 120, stock: 12, min: 5, color: 'blue' },
    { id: 3, name: 'Estuche organizador', category: 'Accesorios', size: '1 unidad', cost: 72, price: 105, stock: 4, min: 5, color: 'cream' },
    { id: 4, name: 'Frasco con gotero', category: 'Envases', size: '30 ml', cost: 7, price: 12, stock: 48, min: 12, color: 'gold' },
    { id: 5, name: 'Kit de viaje', category: 'Kits', size: '5 piezas', cost: 105, price: 145, stock: 3, min: 5, color: 'green' },
    { id: 6, name: 'Dispensador con bomba', category: 'Envases', size: '250 ml', cost: 68, price: 95, stock: 9, min: 4, color: 'purple' },
    { id: 7, name: 'Organizador semanal', category: 'Accesorios', size: '7 compartimentos', cost: 145, price: 195, stock: 2, min: 4, color: 'dark' },
    { id: 8, name: 'Neceser de viaje', category: 'Accesorios', size: '1 unidad', cost: 100, price: 140, stock: 8, min: 3, color: 'gold' }
  ];
  let id = 1000;
  const sales = [];
  const counts = [9, 7, 11, 8, 12, 10, 8];
  for (let offset = 6; offset >= 0; offset--) {
    for (let i = 0; i < counts[6 - offset]; i++) {
      const p = products[(i + offset) % products.length];
      const qty = i % 3 + 1;
      sales.push({ id: ++id, date: day(offset, 9 + i % 12, (i * 7) % 60), payment: ['Efectivo', 'QR', 'Transferencia'][i % 3], total: p.price * qty, items: [{ productId: p.id, name: p.name, qty, price: p.price, cost: p.cost }] });
    }
  }
  return { products, sales, movements: [], cash: { open: true, initial: 200, openedAt: day(0, 8) } };
}
