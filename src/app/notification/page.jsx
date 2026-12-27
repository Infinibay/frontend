'use client';

import { useMemo } from 'react';
import {
  Page,
  Alert,
  Badge,
  EmptyState,
  ResponsiveStack,
  Spinner,
  Button,
} from '@infinibay/harbor';
import {
  Bell,
  AlertTriangle,
  CheckCircle,
  Info,
  RefreshCw,
} from 'lucide-react';

import { useGlobalPendingRecommendationsQuery } from '@/gql/hooks';
import { RecommendationCard } from '@/components/recommendations/RecommendationCard';
import { PageHeader } from '@/components/common/PageHeader';
import { usePageHeader } from '@/hooks/usePageHeader';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { fetchVms } from '@/state/slices/vms';

const severityTone = (severity) => {
  switch ((severity || '').toUpperCase()) {
    case 'CRITICAL':
    case 'ERROR':
      return 'danger';
    case 'HIGH':
    case 'WARNING':
      return 'warning';
    case 'MEDIUM':
    case 'INFO':
      return 'info';
    case 'LOW':
    case 'SUCCESS':
      return 'success';
    default:
      return 'neutral';
  }
};

/**
 * Notifications center. Reads fleet-wide pending recommendations from the
 * backend via the same Apollo query that powers the header bell/dropdown
 * (globalPendingRecommendations) and renders them inside elevated studio cards.
 */
export default function NotificationsPage() {
  const { data, loading, error, refetch } =
    useGlobalPendingRecommendationsQuery({
      notifyOnNetworkStatusChange: true,
    });

  useRealtimeRefetch('recommendations', refetch, {
    actions: ['completed'],
    minIntervalMs: 1000,
  });

  useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 2 * 60 * 1000,
  });

  const recommendations = useMemo(
    () => data?.globalPendingRecommendations ?? [],
    [data],
  );

  const isLoading = loading && recommendations.length === 0;
  const hasError = Boolean(error) && recommendations.length === 0;

  const stats = useMemo(() => {
    const byTone = {
      danger: 0,
      warning: 0,
      info: 0,
      success: 0,
      total: recommendations.length,
    };
    recommendations.forEach((r) => {
      const tone = severityTone(r.severity);
      if (byTone[tone] !== undefined) byTone[tone] += 1;
    });
    return byTone;
  }, [recommendations]);

  const helpConfig = useMemo(
    () => ({
      title: 'Notifications',
      description: 'Everything the system flagged across your fleet.',
      icon: <Bell size={20} />,
      sections: [
        {
          id: 'stream',
          title: 'Notifications feed',
          icon: <Bell size={16} />,
          content: (
            <p>
              Recommendations and alerts surfaced by the backend arrive here
              and refresh automatically. Snooze or dismiss an item with its
              inline actions.
            </p>
          ),
        },
      ],
      quickTips: [
        'Click "Open Desktop →" on any item to jump straight to that desktop',
        'Critical items stay until dismissed or snoozed',
        'The bell icon in the header shows the pending count',
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Notifications', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Notifications help',
    },
    [helpConfig],
  );

  const countText = isLoading
    ? 'loading…'
    : hasError
      ? 'unavailable'
      : stats.total === 0
        ? 'all clear'
        : `${stats.total} pending`;

  return (
    <Page size="xl" gap="lg">
      <ResponsiveStack direction="col" gap={5}>
        <PageHeader
          title="Notifications"
          count={countText}
          description="Fleet-wide recommendations, health alerts, and actionable self-heal notices."
          secondary={
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={14} />}
              onClick={() => refetch().catch(() => {})}
              disabled={loading}
            >
              Refresh
            </Button>
          }
        />

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="studio-card p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
                Critical
              </div>
              <div className="text-2xl font-bold font-mono text-fg mt-1">
                {stats.danger}
              </div>
            </div>
            <span className="h-9 w-9 rounded-lg bg-danger/10 text-danger flex items-center justify-center shrink-0">
              <AlertTriangle size={18} />
            </span>
          </div>

          <div className="studio-card p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
                Warnings
              </div>
              <div className="text-2xl font-bold font-mono text-fg mt-1">
                {stats.warning}
              </div>
            </div>
            <span className="h-9 w-9 rounded-lg bg-warning/10 text-warning flex items-center justify-center shrink-0">
              <Bell size={18} />
            </span>
          </div>

          <div className="studio-card p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
                Info
              </div>
              <div className="text-2xl font-bold font-mono text-fg mt-1">
                {stats.info}
              </div>
            </div>
            <span className="h-9 w-9 rounded-lg bg-info/10 text-info flex items-center justify-center shrink-0">
              <Info size={18} />
            </span>
          </div>

          <div className="studio-card p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
                Low / Advisory
              </div>
              <div className="text-2xl font-bold font-mono text-fg mt-1">
                {stats.success}
              </div>
            </div>
            <span className="h-9 w-9 rounded-lg bg-success/10 text-success flex items-center justify-center shrink-0">
              <CheckCircle size={18} />
            </span>
          </div>
        </div>

        {/* Feed */}
        {isLoading ? (
          <div className="studio-card p-10 flex items-center justify-center gap-3">
            <Spinner />
            <span className="text-sm text-fg-muted">Loading notifications…</span>
          </div>
        ) : hasError ? (
          <div className="studio-card p-8 flex flex-col items-center gap-4">
            <EmptyState
              icon={<AlertTriangle size={32} />}
              title="Couldn't load notifications"
              description={
                error?.message ||
                'Something went wrong fetching your notifications. Please try again.'
              }
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={14} />}
              onClick={() => refetch().catch(() => {})}
            >
              Retry
            </Button>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="studio-card p-10">
            <EmptyState
              icon={<CheckCircle size={32} />}
              title="All clear"
              description="No notifications right now. Your fleet is in a healthy state."
            />
          </div>
        ) : (
          <div className="studio-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-fg">Active Recommendations</span>
              <Badge tone={stats.danger > 0 ? 'danger' : stats.warning > 0 ? 'warning' : 'info'}>
                {stats.total} {stats.total === 1 ? 'item' : 'items'}
              </Badge>
            </div>
            <div className="divide-y divide-border-subtle">
              {recommendations.map((rec) => (
                <RecommendationCard
                  key={rec.id}
                  recommendation={rec}
                  onActionComplete={() => refetch()}
                />
              ))}
            </div>
          </div>
        )}

        <Alert tone="info">
          Snooze and dismiss actions apply immediately and update the header
          bell. Click &ldquo;Open Desktop →&rdquo; on any item to jump
          directly to that desktop and resolve it.
        </Alert>
      </ResponsiveStack>
    </Page>
  );
}
