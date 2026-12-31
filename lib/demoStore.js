import { createDemo } from './demo.js';
import { effectivePrice, withCommerce } from './commerce.js';

const key = 'dioxilife-demo-v1';

export function loadDemo() {
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved?.products)) return withCommerce(saved);
  } catch {}
  return withCommerce(createDemo());
}

export function saveDemo(state) {
  localStorage.setItem(key,JSON.stringify(state));
}

export function demoProducts(state) {
  return state.products.map(product=>{
    const {id,name,category,size,brand,description,price,stock,image}=product;
    return {id,name,category,size,brand,description,originalPrice:price,stock,image,
      price:effectivePrice(product,state.commerce.promotions)};
  });
}
