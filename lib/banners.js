import { businessDate } from './commerce.js';
export function publicBanners(banners=[],day=businessDate()) {
  return banners.filter(b=>b.active&&b.startsOn<=day&&(!b.endsOn||b.endsOn>=day))
    .sort((a,b)=>a.position-b.position||a.id-b.id);
}
