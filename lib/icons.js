import {
  Users, LayoutDashboard, ShoppingCart, Package, Store, Wallet, ChartNoAxesCombined,
  Banknote, ReceiptText, TriangleAlert, Plus, ArrowRight, CalendarDays, Wine,
  Check, X, Menu, Search, Download, QrCode
} from 'lucide-react';

const icons={
  people:Users,dashboard:LayoutDashboard,sales:ShoppingCart,box:Package,stock:Store,
  cash:Wallet,chart:ChartNoAxesCombined,dollar:Banknote,receipt:ReceiptText,
  alert:TriangleAlert,plus:Plus,arrow:ArrowRight,calendar:CalendarDays,bottle:Wine,
  check:Check,close:X,menu:Menu,search:Search,download:Download,qr:QrCode
};
export function Icon({name,size=20,className=''}) {
  const Symbol=icons[name]||Package;
  return <Symbol className={className} size={size} strokeWidth={1.75} aria-hidden="true"/>;
}
