'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { DesktopDetailStudio } from './components/DesktopDetailStudio';
import DesktopDetailLoading from './loading';

function DesktopDetailRouteInner() {
  const params = useParams();
  const vmId = Array.isArray(params?.id) ? params.id[0] : params?.id;
  return <DesktopDetailStudio vmId={vmId} />;
}

export default function DesktopDetailPage() {
  return (
    <Suspense fallback={<DesktopDetailLoading />}>
      <DesktopDetailRouteInner />
    </Suspense>
  );
}
