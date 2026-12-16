'use client';

import { Page, ResponsiveGrid, ResponsiveStack, Skeleton } from '@infinibay/harbor';

export default function DepartmentLoading() {
  return (
    <Page>
      <ResponsiveStack direction="col" gap={4}>
        <Skeleton height={36} />
        <Skeleton height={44} />
        <ResponsiveGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} height={108} />
          ))}
        </ResponsiveGrid>
      </ResponsiveStack>
    </Page>
  );
}
