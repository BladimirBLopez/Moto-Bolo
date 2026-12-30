export const adminModules = [
  { id: 'dashboard', label: 'Resumen', icon: 'dashboard', area: 'Operación' },
  { id: 'sales', label: 'Punto de venta', icon: 'sales', area: 'Operación' },
  { id: 'returns', label: 'Devoluciones', icon: 'return', area: 'Operación' },
  { id: 'customers', label: 'Clientes', icon: 'people', area: 'Operación' },
  { id: 'applications', label: 'Aplicaciones CDS', icon: 'grid', area: 'Dioxilife' },
  { id: 'banners', label: 'Banners', icon: 'image', area: 'Dioxilife' },
  { id: 'purchases', label: 'Compras', icon: 'truck', area: 'Dioxilife' },
  { id: 'stock', label: 'Inventario', icon: 'inventory', area: 'Dioxilife' },
  { id: 'multilevel', label: 'Multinivel', icon: 'people', area: 'Dioxilife' },
  { id: 'orders', label: 'Pedidos', icon: 'receipt', area: 'Dioxilife' },
  { id: 'products', label: 'Productos y Categorías', icon: 'box', area: 'Dioxilife' },
  { id: 'protocols', label: 'Protocolos', icon: 'receipt', area: 'Dioxilife' },
  { id: 'suppliers', label: 'Proveedores', icon: 'people', area: 'Dioxilife' },
  { id: 'foodTests', label: 'Pruebas de alimentos', icon: 'check', area: 'Dioxilife' },
  { id: 'reviews', label: 'Reseñas', icon: 'people', area: 'Dioxilife' },
  { id: 'followUp', label: 'Seguimiento', icon: 'calendar', area: 'Dioxilife' },
  { id: 'branches', label: 'Sucursales', icon: 'people', area: 'Dioxilife' },
  { id: 'promotions', label: 'Promociones', icon: 'tags', area: 'Gestión' },
  { id: 'payables', label: 'Cuentas por pagar', icon: 'dollar', area: 'Gestión' },
  { id: 'cash', label: 'Caja', icon: 'cash', area: 'Gestión' },
  { id: 'expenses', label: 'Gastos', icon: 'receipt', area: 'Gestión' },
  { id: 'employees', label: 'Empleados', icon: 'people', area: 'Gestión' },
  { id: 'reports', label: 'Reportes', icon: 'chart', area: 'Análisis' },
];

export const adminGroups = [
  { id: 'home', label: 'Resumen', icon: 'dashboard', area: 'Operación', pages: ['dashboard'] },
  { id: 'selling', label: 'Ventas', icon: 'sales', area: 'Operación', pages: ['sales', 'returns', 'customers'] },
  { id: 'applications', label: 'Aplicaciones CDS', icon: 'grid', area: 'Dioxilife', pages: ['applications'] },
  { id: 'banners', label: 'Banners', icon: 'image', area: 'Dioxilife', pages: ['banners'] },
  { id: 'purchases', label: 'Compras', icon: 'truck', area: 'Dioxilife', pages: ['purchases'] },
  { id: 'inventory', label: 'Inventario', icon: 'inventory', area: 'Dioxilife', pages: ['stock'] },
  { id: 'multilevel', label: 'Multinivel', icon: 'people', area: 'Dioxilife', pages: ['multilevel'] },
  { id: 'orders', label: 'Pedidos', icon: 'receipt', area: 'Dioxilife', pages: ['orders'] },
  { id: 'products', label: 'Productos y Categorías', icon: 'box', area: 'Dioxilife', pages: ['products'] },
  { id: 'protocols', label: 'Protocolos', icon: 'receipt', area: 'Dioxilife', pages: ['protocols'] },
  { id: 'suppliers', label: 'Proveedores', icon: 'people', area: 'Dioxilife', pages: ['suppliers'] },
  { id: 'food-tests', label: 'Pruebas de alimentos', icon: 'check', area: 'Dioxilife', pages: ['foodTests'] },
  { id: 'reviews', label: 'Reseñas', icon: 'people', area: 'Dioxilife', pages: ['reviews'] },
  { id: 'follow-up', label: 'Seguimiento', icon: 'calendar', area: 'Dioxilife', pages: ['followUp'] },
  { id: 'branches', label: 'Sucursales', icon: 'people', area: 'Dioxilife', pages: ['branches'] },
  { id: 'promotions', label: 'Promociones', icon: 'tags', area: 'Gestión', pages: ['promotions'] },
  { id: 'payables', label: 'Cuentas por pagar', icon: 'dollar', area: 'Gestión', pages: ['payables'] },
  { id: 'finance', label: 'Caja y gastos', icon: 'cash', area: 'Gestión', pages: ['cash', 'expenses'] },
  { id: 'team', label: 'Empleados', icon: 'people', area: 'Gestión', pages: ['employees'] },
  { id: 'analysis', label: 'Reportes', icon: 'chart', area: 'Análisis', pages: ['reports'] },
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
