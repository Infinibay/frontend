'use client';

import { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Page,
  Alert,
  Button,
  EmptyState,
  ResponsiveStack,
} from '@infinibay/harbor';
import {
  ArrowLeft,
  MonitorPlay,
  PlayCircle,
} from 'lucide-react';

import { PageHeader } from '@/components/common/PageHeader';
import { usePageHeader } from '@/hooks/usePageHeader';

export default function SessionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params?.id ? String(params.id) : '';

  const helpConfig = useMemo(
    () => ({
      title: 'Session Control',
      description: 'Inspect live desktop agent session status and jump directly to desktop management.',
      icon: <PlayCircle size={20} />,
      sections: [
        {
          id: 'overview',
          title: 'Session controls',
          content: 'Interactive shadow view, operator messaging, and forced logoff will connect here as session tracking expands.',
        },
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Sessions', href: '/sessions' },
        { label: sessionId || 'Detail', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Session help',
    },
    [sessionId, helpConfig],
  );

  if (!sessionId) {
    return (
      <Page>
        <div className="studio-card p-10">
          <EmptyState
            icon={<PlayCircle size={22} />}
            title="Session not found"
            actions={
              <Button
                size="sm"
                variant="secondary"
                icon={<ArrowLeft size={14} />}
                onClick={() => router.push('/sessions')}
              >
                Back to sessions
              </Button>
            }
          />
        </div>
      </Page>
    );
  }

  return (
    <Page size="lg" gap="lg">
      <ResponsiveStack direction="col" gap={5}>
        <PageHeader
          title="Session Control"
          count={`Desktop ${sessionId.slice(0, 10)}`}
          description="Interactive VDI session controls are planned for a future release."
          secondary={
            <Button
              size="sm"
              variant="secondary"
              icon={<ArrowLeft size={14} />}
              onClick={() => router.push('/sessions')}
            >
              Back
            </Button>
          }
          primary={
            <Button
              size="sm"
              variant="primary"
              icon={<MonitorPlay size={14} />}
              onClick={() => router.push(`/desktops/${encodeURIComponent(sessionId)}`)}
            >
              Open Desktop
            </Button>
          }
        />

        <div className="studio-card p-5 space-y-3">
          <Alert tone="warning" icon={<PlayCircle size={14} />} title="Session control backend required">
            This route intentionally avoids preview-only shadow, message, takeover, and force-logoff actions. Production session management needs backend session tracking, user notification, audit events, and safe control APIs first.
          </Alert>
        </div>
      </ResponsiveStack>
    </Page>
  );
}
