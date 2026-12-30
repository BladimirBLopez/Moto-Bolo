import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, getUser } from '../../../lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardLayout({ children }) {
  if (!process.env.DATABASE_URL) {
    if (process.env.NODE_ENV === 'production') redirect('/login');
    return children;
  }

  const user = await getUser((await cookies()).get(COOKIE)?.value);
  if (!user) redirect('/login');
  if (user.role !== 'super_admin') redirect('/caja');

  return children;
}
