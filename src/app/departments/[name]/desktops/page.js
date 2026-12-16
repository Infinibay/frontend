import { redirect } from 'next/navigation';

export default async function DepartmentDesktopsRedirectPage({ params }) {
  const { name } = await params;
  redirect(`/departments/${encodeURIComponent(name)}`);
}
