export const adminModules = [
  { id: 'dashboard', label: 'Resumen', icon: 'dashboard', area: 'Operación' },
  { id: 'sales', label: 'Punto de venta', icon: 'sales', area: 'Operación' },
  { id: 'returns', label: 'Devoluciones', icon: 'return', area: 'Operación' },
  { id: 'customers', label: 'Clientes', icon: 'people', area: 'Operación' },
  { id: 'applications', label: 'Aplicaciones CDS', icon: 'grid', area: 'Dioxilife' },
  { id: 'banners', label: 'Banners y QR', icon: 'image', area: 'Dioxilife' },
  { id: 'purchases', label: 'Compras', icon: 'truck', area: 'Inventario' },
  { id: 'stock', label: 'Inventario', icon: 'inventory', area: 'Inventario' },
  { id: 'multilevel', label: 'Multinivel', icon: 'people', area: 'Dioxilife' },
  { id: 'orders', label: 'Pedidos web', icon: 'receipt', area: 'Operación' },
  { id: 'products', label: 'Productos', icon: 'box', area: 'Inventario' },
  { id: 'protocols', label: 'Protocolos', icon: 'receipt', area: 'Dioxilife' },
  { id: 'suppliers', label: 'Proveedores', icon: 'people', area: 'Inventario' },
  { id: 'foodTests', label: 'Pruebas de alimentos', icon: 'check', area: 'Dioxilife' },
  { id: 'reviews', label: 'Reseñas', icon: 'people', area: 'Dioxilife' },
  { id: 'followUp', label: 'Seguimiento', icon: 'calendar', area: 'Dioxilife' },
  { id: 'branches', label: 'Sucursales', icon: 'people', area: 'Dioxilife' },
  { id: 'promotions', label: 'Promociones', icon: 'tags', area: 'Inventario' },
  { id: 'payables', label: 'Cuentas por pagar', icon: 'dollar', area: 'Inventario' },
  { id: 'cash', label: 'Caja', icon: 'cash', area: 'Finanzas' },
  { id: 'expenses', label: 'Gastos', icon: 'receipt', area: 'Finanzas' },
  { id: 'employees', label: 'Empleados', icon: 'people', area: 'Administración' },
  { id: 'reports', label: 'Reportes', icon: 'chart', area: 'Finanzas' },
];

export const adminGroups = [
  { id: 'home', label: 'Resumen', icon: 'dashboard', area: 'Operación', pages: ['dashboard'] },
  { id: 'selling', label: 'Ventas', icon: 'sales', area: 'Operación', pages: ['sales', 'orders', 'returns', 'customers'] },
  { id: 'catalog', label: 'Catálogo', icon: 'box', area: 'Inventario', pages: ['products', 'stock', 'promotions'] },
  { id: 'buying', label: 'Compras', icon: 'truck', area: 'Inventario', pages: ['purchases', 'suppliers', 'payables'] },
  { id: 'finance', label: 'Caja y gastos', icon: 'cash', area: 'Finanzas', pages: ['cash', 'expenses'] },
  { id: 'analysis', label: 'Reportes', icon: 'chart', area: 'Finanzas', pages: ['reports'] },
  { id: 'patients', label: 'Pacientes', icon: 'calendar', area: 'Dioxilife', pages: ['followUp', 'foodTests'] },
  { id: 'multilevel', label: 'Multinivel', icon: 'people', area: 'Dioxilife', pages: ['multilevel'] },
  { id: 'web', label: 'Tienda web', icon: 'image', area: 'Dioxilife', pages: ['banners', 'applications', 'protocols', 'branches', 'reviews'] },
  { id: 'team', label: 'Empleados', icon: 'people', area: 'Administración', pages: ['employees'] },
];

export const moduleInfo = id => adminModules.find(module => module.id === id);
export const groupFor = id => adminGroups.find(group => group.pages.includes(id));

const moduleSlugs = {
  reviews: 'resenas', applications: 'aplicaciones-cds', protocols: 'protocolos', branches: 'sucursales',
  banners: 'banner', purchases: 'compras', stock: 'inventario',
  multilevel: 'multinivel', orders: 'pedidos', products: 'productos', suppliers: 'proveedores',
  foodTests: 'pruebas-alimentos', followUp: 'seguimiento',
  sales: 'ventas', returns: 'devoluciones', customers: 'clientes', promotions: 'promociones',
  payables: 'cuentas-por-pagar', cash: 'caja', expenses: 'gastos', employees: 'empleados', reports: 'reportes',
};

export const adminModulePath = id => id === 'dashboard' ? '/admin' : moduleSlugs[id] ? `/admin/${moduleSlugs[id]}` : null;
export const adminModuleFromSlug = slug => ({ opiniones: 'reviews', categorias: 'products' }[slug] || Object.keys(moduleSlugs).find(id => moduleSlugs[id] === slug) || null);
