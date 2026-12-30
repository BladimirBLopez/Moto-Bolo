export const adminModules=[
  {id:'reviews',label:'Opiniones',icon:'people',area:'Tienda'},
  {id:'dashboard',label:'Resumen',icon:'dashboard',area:'Operación'},
  {id:'sales',label:'Punto de venta',icon:'sales',area:'Operación'},
  {id:'orders',label:'Pedidos web',icon:'receipt',area:'Operación'},
  {id:'returns',label:'Devoluciones',icon:'return',area:'Operación'},
  {id:'customers',label:'Clientes',icon:'people',area:'Operación'},
  {id:'products',label:'Productos',icon:'box',area:'Gestión'},
  {id:'stock',label:'Inventario',icon:'inventory',area:'Gestión'},
  {id:'promotions',label:'Promociones',icon:'tags',area:'Gestión'},
  {id:'purchases',label:'Compras',icon:'truck',area:'Gestión'},
  {id:'suppliers',label:'Proveedores',icon:'people',area:'Gestión'},
  {id:'payables',label:'Cuentas por pagar',icon:'dollar',area:'Gestión'},
  {id:'cash',label:'Caja',icon:'cash',area:'Gestión'},
  {id:'expenses',label:'Gastos',icon:'receipt',area:'Gestión'},
  {id:'employees',label:'Empleados',icon:'people',area:'Gestión'},
  {id:'banners',label:'Banners web',icon:'image',area:'Gestión'},
  {id:'reports',label:'Reportes',icon:'chart',area:'Análisis'}
];
export const adminGroups=[
  {id:'reviews',label:'Opiniones',icon:'people',area:'Tienda',pages:['reviews']},
  {id:'home',label:'Resumen',icon:'dashboard',area:'Operación',pages:['dashboard']},
  {id:'selling',label:'Ventas',icon:'sales',area:'Operación',pages:['sales','orders','returns','customers']},
  {id:'catalog',label:'Catálogo',icon:'bottle',area:'Gestión',pages:['products','stock','promotions']},
  {id:'supply',label:'Compras',icon:'truck',area:'Gestión',pages:['purchases','suppliers','payables']},
  {id:'finance',label:'Caja y gastos',icon:'cash',area:'Gestión',pages:['cash','expenses']},
  {id:'team',label:'Empleados',icon:'people',area:'Gestión',pages:['employees']},
  {id:'web',label:'Tienda web',icon:'image',area:'Gestión',pages:['banners']},
  {id:'analysis',label:'Reportes',icon:'chart',area:'Análisis',pages:['reports']}
];
export const moduleInfo=id=>adminModules.find(m=>m.id===id);
export const groupFor=id=>adminGroups.find(g=>g.pages.includes(id));
const moduleSlugs={
  reviews:'opiniones',
  sales:'ventas',orders:'pedidos',returns:'devoluciones',customers:'clientes',
  products:'productos',stock:'inventario',promotions:'promociones',purchases:'compras',
  suppliers:'proveedores',payables:'cuentas-por-pagar',cash:'caja',expenses:'gastos',
  employees:'empleados',banners:'banners',reports:'reportes'
};
export const adminModulePath=id=>id==='dashboard'?'/admin':moduleSlugs[id]?`/admin/${moduleSlugs[id]}`:null;
export const adminModuleFromSlug=slug=>Object.keys(moduleSlugs).find(id=>moduleSlugs[id]===slug)||null;
