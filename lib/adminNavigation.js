const modules = [
  { id: 'dashboard', label: 'Resumen', icon: 'dashboard' },
  { id: 'sales', label: 'Punto de venta', icon: 'sales' },
  { id: 'returns', label: 'Devoluciones', icon: 'return' },
  { id: 'customers', label: 'Clientes', icon: 'people' },
  { id: 'applications', label: 'Aplicaciones CDS', icon: 'grid' },
  { id: 'banners', label: 'Banners y QR', icon: 'image' },
  { id: 'purchases', label: 'Compras', icon: 'truck' },
  { id: 'stock', label: 'Inventario', icon: 'inventory' },
  { id: 'multilevel', label: 'Multinivel', icon: 'people' },
  { id: 'orders', label: 'Pedidos web', icon: 'receipt' },
  { id: 'products', label: 'Productos', icon: 'box' },
  { id: 'protocols', label: 'Protocolos', icon: 'receipt' },
  { id: 'suppliers', label: 'Proveedores', icon: 'people' },
  { id: 'foodTests', label: 'Pruebas de alimentos', icon: 'check' },
  { id: 'reviews', label: 'Reseñas', icon: 'people' },
  { id: 'followUp', label: 'Seguimiento', icon: 'calendar' },
  { id: 'branches', label: 'Sucursales', icon: 'people' },
  { id: 'promotions', label: 'Promociones', icon: 'tags' },
  { id: 'payables', label: 'Cuentas por pagar', icon: 'dollar' },
  { id: 'cash', label: 'Caja', icon: 'cash' },
  { id: 'expenses', label: 'Gastos', icon: 'receipt' },
  { id: 'employees', label: 'Empleados', icon: 'people' },
  { id: 'reports', label: 'Reportes', icon: 'chart' },
];

export const adminGroups = [
  { id: 'home', label: 'Resumen', icon: 'dashboard', area: 'Operación', pages: ['dashboard'] },
  { id: 'selling', label: 'Ventas', icon: 'sales', area: 'Operación', pages: ['sales', 'orders', 'returns', 'customers'] },
  { id: 'patients', label: 'Pacientes', icon: 'calendar', area: 'Operación', pages: ['followUp', 'foodTests'] },
  { id: 'multilevel', label: 'Multinivel', icon: 'people', area: 'Operación', pages: ['multilevel'] },
  { id: 'catalog', label: 'Catálogo', icon: 'box', area: 'Inventario', pages: ['products', 'stock', 'promotions'] },
  { id: 'buying', label: 'Compras', icon: 'truck', area: 'Inventario', pages: ['purchases', 'suppliers', 'payables'] },
  { id: 'finance', label: 'Caja y gastos', icon: 'cash', area: 'Finanzas', pages: ['cash', 'expenses'] },
  { id: 'analysis', label: 'Reportes', icon: 'chart', area: 'Finanzas', pages: ['reports'] },
  { id: 'web', label: 'Tienda web', icon: 'image', area: 'Administración', pages: ['banners', 'applications', 'protocols', 'branches', 'reviews'] },
  { id: 'team', label: 'Empleados', icon: 'people', area: 'Administración', pages: ['employees'] },
];

export const navigationAreas = [...new Set(adminGroups.map(group=>group.area))];
export const groupFor = id => adminGroups.find(group => group.pages.includes(id));
export const adminModules = modules.map(item=>({...item,area:groupFor(item.id).area}));
export const moduleInfo = id => adminModules.find(module => module.id === id);

const moduleSlugs = {
  reviews: 'resenas', applications: 'aplicaciones-cds', protocols: 'protocolos', branches: 'sucursales',
  banners: 'banner', purchases: 'compras', stock: 'inventario',
  multilevel: 'multinivel', orders: 'pedidos', products: 'productos', suppliers: 'proveedores',
  foodTests: 'pruebas-alimentos', followUp: 'seguimiento',
  sales: 'ventas', returns: 'devoluciones', customers: 'clientes', promotions: 'promociones',
  payables: 'cuentas-por-pagar', cash: 'caja', expenses: 'gastos', employees: 'empleados', reports: 'reportes',
};

const idsBySlug = new Map(Object.entries(moduleSlugs).map(([id, slug]) => [slug, id]));
idsBySlug.set('opiniones', 'reviews');
idsBySlug.set('categorias', 'products');

export function adminModulePath(id) {
  if (id === 'dashboard') return '/admin';
  return Object.hasOwn(moduleSlugs, id) ? `/admin/${moduleSlugs[id]}` : null;
}

export const adminModuleFromSlug = slug => idsBySlug.get(slug) ?? null;
