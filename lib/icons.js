import {
  Users, LayoutDashboard, ShoppingCart, Package, Wallet, ChartNoAxesCombined,
  Banknote, ReceiptText, TriangleAlert, Plus, ArrowRight, ArrowUpRight, ArrowLeft,
  CalendarDays, Wine, Check, X, Menu, Search, Download, QrCode, PackageSearch,
  Undo2, Tags, Truck, Images, LayoutGrid, ShoppingBag, MessageCircle, LockKeyhole,
  UserRound, ShieldCheck, Play, Pause
} from 'lucide-react';

const icons={
  people:Users,dashboard:LayoutDashboard,sales:ShoppingCart,box:Package,stock:PackageSearch,
  cash:Wallet,chart:ChartNoAxesCombined,dollar:Banknote,receipt:ReceiptText,
  alert:TriangleAlert,plus:Plus,arrow:ArrowRight,calendar:CalendarDays,bottle:Wine,
  check:Check,close:X,menu:Menu,search:Search,download:Download,qr:QrCode,
  inventory:PackageSearch,return:Undo2,tags:Tags,truck:Truck,image:Images,
  grid:LayoutGrid,bag:ShoppingBag,chat:MessageCircle,external:ArrowUpRight,
  arrowLeft:ArrowLeft,user:UserRound,lock:LockKeyhole,secure:ShieldCheck,
  play:Play,pause:Pause
};
export function Icon({name,size=20,className='',strokeWidth=1.75}) {
  const Symbol=icons[name]||Package;
  return <Symbol className={className} size={size} strokeWidth={strokeWidth} aria-hidden="true"/>;
}
