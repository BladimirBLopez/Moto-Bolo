import { BookOpen, MapPin, MessagesSquare, Layers, ShoppingBag } from 'lucide-react';

export const publicSections = {
  products: {url:'/#catalogo', label:'Productos', icon:ShoppingBag, hint:'Ver catálogo', color:'#fce7f6'},
  applications: {url:'/aplicaciones-cds', label:'Aplicaciones CDS', icon:Layers, hint:'Explorar temas', color:'#e1f3ff', description:'Explora las aplicaciones y sus protocolos relacionados.'},
  protocols: {url:'/protocolos', label:'Protocolos', icon:BookOpen, hint:'Ver relaciones', color:'#ede8ff', description:'Busca por nombre, aplicación o producto relacionado.'},
  reviews: {url:'/resenas', label:'Reseñas', icon:MessagesSquare, hint:'Leer opiniones', color:'#dff8ee', description:'Conoce las experiencias que comparte nuestra comunidad.'},
  branches: {url:'/sucursales', label:'Sucursales', icon:MapPin, hint:'Cómo llegar', color:'#fff0dc', description:'Encuentra un punto de atención y consulta cómo llegar.'}
};
