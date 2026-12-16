'use client';

import { Skeleton, ResponsiveStack, Card } from '@infinibay/harbor';

export default function DesktopDetailLoading() {
  return (
    <ResponsiveStack direction="col" gap={6} className="w-full py-2">
      <Card variant="default" spotlight={false} glow={false}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Skeleton className="h-10 w-10 rounded-lg" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-5 w-40 rounded" />
              <Skeleton className="h-3.5 w-56 rounded" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-20 rounded-md" />
            <Skeleton className="h-8 w-20 rounded-md" />
          </div>
        </div>
      </Card>
      <div className="flex gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-24 rounded-md" />
        ))}
      </div>
      <Card variant="default" spotlight={false} glow={false}>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="h-24 w-full rounded-md" />
        </div>
      </Card>
    </ResponsiveStack>
  );
}
