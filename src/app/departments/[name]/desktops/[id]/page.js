'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { DesktopDetailStudio } from '@/app/desktops/[id]/components/DesktopDetailStudio';
import DesktopDetailLoading from '@/app/desktops/[id]/loading';

function DepartmentDesktopDetailInner() {
  const params = useParams();
  const vmId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  const rawDept = Array.isArray(params?.name) ? params.name[0] : params?.name;
  const departmentName = rawDept ? decodeURIComponent(rawDept) : null;

  return <DesktopDetailStudio vmId={vmId} departmentName={departmentName} />;
}

export default function DepartmentDesktopDetailPage() {
  return (
    <Suspense fallback={<DesktopDetailLoading />}>
      <DepartmentDesktopDetailInner />
    </Suspense>
  );
}
