'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Page,
  Alert,
  Button,
  ResponsiveStack,
} from '@infinibay/harbor';
import { ArrowLeft, HardDrive } from 'lucide-react';

import { PageHeader } from '@/components/common/PageHeader';
import { usePageHeader } from '@/hooks/usePageHeader';

export default function StorageDetailPage() {
  const router = useRouter();

  const helpConfig = useMemo(
    () => ({
      title: 'Storage Backend',
      description: 'Inspect external storage mounts and cluster storage backends.',
      icon: <HardDrive size={20} />,
      sections: [
        {
          id: 'overview',
          title: 'Storage pools',
          content: 'Local host capacity and Smart Storage Reclaim are available on the main Storage page.',
        },
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Storage', href: '/storage' },
        { label: 'Backend', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Storage help',
    },
    [helpConfig],
  );

  return (
    <Page size="lg" gap="lg">
      <ResponsiveStack direction="col" gap={5}>
        <PageHeader
          title="Storage Backend"
          count="not connected"
          description="External storage backend configuration is planned for a future release."
          secondary={
            <Button
              size="sm"
              variant="secondary"
              icon={<ArrowLeft size={14} />}
              onClick={() => router.push('/storage')}
            >
              Back to Storage
            </Button>
          }
        />

        <div className="studio-card p-5">
          <Alert
            tone="warning"
            icon={<HardDrive size={14} />}
            title="Storage backend required"
          >
            External mount credentials, cloud buckets, and per-department storage quota policies are planned for a future release. Use the main Storage page to inspect active host pools and run Smart Storage Reclaim.
          </Alert>
        </div>
      </ResponsiveStack>
    </Page>
  );
}
