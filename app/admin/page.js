import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import MotoBoloApp from '../../components/MotoBoloApp';
import { COOKIE, getUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Administración | Moto Bolo' };

export default async function AdminPage() {
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === 'production') redirect('/login');
    return <MotoBoloApp/>;
  }
  const user = await getUser((await cookies()).get(COOKIE)?.value);
  if (!user) redirect('/login');
  if (user.role !== 'super_admin') redirect('/caja');
  return <MotoBoloApp/>;
}
