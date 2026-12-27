'use client';

import { Skeleton } from '@infinibay/harbor';

export default function DesktopDetailLoading() {
  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-5 space-y-6">
      <Skeleton width={130} height={18} />
      <div className="studio-card p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Skeleton width={144} height={82} />
          <div className="space-y-2">
            <Skeleton width={220} height={24} />
            <Skeleton width={320} height={14} />
          </div>
        </div>
        <div className="flex gap-2">
          <Skeleton width={120} height={32} />
          <Skeleton width={180} height={32} />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 xl:col-span-2 space-y-2">
          <Skeleton width="100%" height={36} />
          <Skeleton width="100%" height={36} />
          <Skeleton width="100%" height={36} />
          <Skeleton width="100%" height={36} />
        </div>
        <div className="lg:col-span-9 xl:col-span-10 space-y-4">
          <Skeleton width="100%" height={220} />
          <Skeleton width="100%" height={180} />
        </div>
      </div>
    </div>
  );
}
