import MotoBoloApp from '../../../components/MotoBoloApp';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administración | Dioxilife Bolivia' };

export default function AdminPage() {
  return <MotoBoloApp key="dashboard" initialPage="dashboard" />;
}
