import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import MotoBoloApp from '../../components/MotoBoloApp';
import LogoutButton from '../../components/LogoutButton';
import { COOKIE, getUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administración | Moto Bolo' };

export default async function AdminPage() {
  if (!process.env.DATABASE_URL) return <MotoBoloApp/>;
  const user = await getUser((await cookies()).get(COOKIE)?.value);
  if (user?.role !== 'super_admin') redirect('/login');
  return <><MotoBoloApp/><LogoutButton/></>;
}
