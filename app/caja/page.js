import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import CashierApp from '../../components/CashierApp';
import { COOKIE, getUser } from '../../lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Caja | Dioxilife Bolivia' };

export default async function CashierPage() {
  const user = process.env.DATABASE_URL && await getUser((await cookies()).get(COOKIE)?.value);
  if (!user) redirect('/login');
  return <CashierApp name={user.name || user.username}/>;
}
