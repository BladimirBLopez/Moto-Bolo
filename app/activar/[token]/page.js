import MemberActivationForm from '../../../components/MemberActivationForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Activar cuenta | Dioxilife Bolivia' };

export default async function ActivateMemberPage({ params }) {
  const { token } = await params;
  return <MemberActivationForm token={token} />;
}
