'use client';

import { useRouter } from 'next/navigation';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import {
  Badge,
  Button,
  Card,
  ResponsiveStack,
  Skeleton,
  StatusDot,
} from '@infinibay/harbor';
import {
  ArrowUpRight,
  Cpu,
  HardDrive,
  Lightbulb,
  Moon,
  Trash2,
} from 'lucide-react';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';

const FLEET_RECOMMENDATIONS_SUMMARY = gql`
  query FleetRecommendationsSummary {
    fleetRecommendationsSummary {
      totalPending
      criticalCount
      highCount
      mediumCount
      lowCount
      reclaimableRamGB
      reclaimableCores
      reclaimableDiskGB
      unusedAppsCount
      idleVmsCount
      affectedVmCount
    }
  }
`;

function formatMetric(value, unit) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return '0';
  const formatted = Number.isInteger(num) ? String(num) : num.toFixed(1);
  return unit ? `${formatted} ${unit}` : formatted;
}

export function FleetRecommendationsCard({ compact = false }) {
  const router = useRouter();

  const { data, loading, error, refetch } = useQuery(FLEET_RECOMMENDATIONS_SUMMARY, {
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'ignore',
  });

  useRealtimeRefetch('recommendations', refetch, {
    actions: ['completed'],
    minIntervalMs: 2000,
  });

  const summary = data?.fleetRecommendationsSummary || null;
  const totalPending = summary?.totalPending ?? 0;
  const criticalCount = summary?.criticalCount ?? 0;
  const highCount = summary?.highCount ?? 0;
  const mediumCount = summary?.mediumCount ?? 0;
  const lowCount = summary?.lowCount ?? 0;
  const reclaimableRamGB = Number(summary?.reclaimableRamGB ?? 0);
  const reclaimableCores = Number(summary?.reclaimableCores ?? 0);
  const reclaimableDiskGB = Number(summary?.reclaimableDiskGB ?? 0);
  const unusedAppsCount = Number(summary?.unusedAppsCount ?? 0);
  const idleVmsCount = Number(summary?.idleVmsCount ?? 0);
  const affectedVmCount = Number(summary?.affectedVmCount ?? 0);

  const isOptimized = !summary || error || totalPending === 0;
  const statusTone =
    totalPending === 0
      ? 'success'
      : criticalCount > 0
        ? 'danger'
        : highCount > 0
          ? 'warning'
          : 'info';

  const savingsItems = [
    reclaimableRamGB > 0
      ? { label: 'Reclaimable RAM', value: formatMetric(reclaimableRamGB, 'GB'), icon: Cpu }
      : null,
    reclaimableCores > 0
      ? { label: 'Reclaimable vCPUs', value: `${reclaimableCores} vCPU`, icon: Cpu }
      : null,
    reclaimableDiskGB > 0
      ? { label: 'Reclaimable Disk', value: formatMetric(reclaimableDiskGB, 'GB'), icon: HardDrive }
      : null,
    idleVmsCount > 0
      ? { label: 'Idle VMs', value: String(idleVmsCount), icon: Moon }
      : null,
    unusedAppsCount > 0
      ? { label: 'Unused Apps', value: String(unusedAppsCount), icon: Trash2 }
      : null,
  ].filter(Boolean);

  return (
    <section
      className={
        compact
          ? 'flex flex-col gap-2'
          : 'rounded-md border border-border-subtle bg-surface-raised p-4 flex flex-col gap-3'
      }
      data-testid="fleet-recommendations-card"
    >
      <div
        className={
          compact
            ? 'flex items-center justify-between pb-2 border-b border-white/5'
            : 'flex items-center justify-between gap-2'
        }
      >
        <h2
          className={
            compact
              ? 'text-base font-semibold m-0 flex items-center gap-2'
              : 'text-sm font-medium m-0 flex items-center gap-2'
          }
        >
          <Lightbulb size={compact ? 14 : 16} className="text-fg-muted" />
          Fleet Optimization
        </h2>
        {!loading || summary ? (
          <Badge tone={statusTone}>
            {isOptimized ? 'Optimized' : `${totalPending} pending`}
          </Badge>
        ) : null}
      </div>

      {loading && !summary && !error ? (
        <ResponsiveStack direction="col" gap={2}>
          <Skeleton height={24} />
          <Skeleton height={24} />
        </ResponsiveStack>
      ) : isOptimized ? (
        <Card variant="default" spotlight={false} glow={false}>
          <div className="flex items-center gap-2.5 text-xs text-fg-muted">
            <StatusDot status="online" size={8} />
            <span>Fleet fully optimized · No pending recommendations</span>
          </div>
        </Card>
      ) : (
        <Card variant="default" spotlight={false} glow={false}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {criticalCount > 0 ? (
                <Badge tone="danger" pulse>
                  {criticalCount} Critical
                </Badge>
              ) : null}
              {highCount > 0 ? (
                <Badge tone="warning">{highCount} High</Badge>
              ) : null}
              {mediumCount > 0 ? (
                <Badge tone="info">{mediumCount} Medium</Badge>
              ) : null}
              {lowCount > 0 ? (
                <Badge tone="neutral">{lowCount} Low</Badge>
              ) : null}
            </div>

            {savingsItems.length > 0 ? (
              <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                {savingsItems.map((item) => {
                  const IconComp = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="rounded-md border border-white/10 bg-white/[0.02] px-2.5 py-2 flex flex-col gap-0.5"
                    >
                      <span className="text-[11px] text-fg-muted flex items-center gap-1 truncate">
                        <IconComp size={11} className="shrink-0" />
                        {item.label}
                      </span>
                      <span className="font-mono text-sm font-medium text-fg">
                        {item.value}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : null}

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/5">
              <span className="text-xs text-fg-muted flex items-center gap-2">
                <StatusDot
                  status={criticalCount > 0 || highCount > 0 ? 'degraded' : 'online'}
                  size={8}
                />
                {affectedVmCount > 0
                  ? `${affectedVmCount} desktop${affectedVmCount === 1 ? '' : 's'} affected`
                  : `${totalPending} recommendation${totalPending === 1 ? '' : 's'}`}
              </span>
              <Button
                size="sm"
                variant="ghost"
                icon={<ArrowUpRight size={14} />}
                onClick={() => router.push('/notification')}
              >
                Review
              </Button>
            </div>
          </div>
        </Card>
      )}
    </section>
  );
}

export default FleetRecommendationsCard;
