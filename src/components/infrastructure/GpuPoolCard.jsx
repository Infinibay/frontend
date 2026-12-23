'use client';

import { Badge, Progress, ResponsiveStack, Skeleton } from '@infinibay/harbor';
import { Cpu } from 'lucide-react';
import { useGpuPoolTelemetryQuery } from '@/gql/hooks';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';

function formatVramMb(mb) {
  if (mb == null || Number.isNaN(Number(mb))) return '—';
  const val = Number(mb);
  if (val >= 1024) {
    return `${(val / 1024).toFixed(1)} GB`;
  }
  return `${Math.round(val)} MB`;
}

function usageTone(pct) {
  if (pct >= 90) return 'rose';
  if (pct >= 70) return 'amber';
  return 'sky';
}

export function GpuPoolCard({ compact = false }) {
  const { data, loading, error, refetch } = useGpuPoolTelemetryQuery({
    fetchPolicy: 'cache-and-network',
  });

  useRealtimeRefetch('vms', refetch, { minIntervalMs: 3000 });

  const telemetry = data?.gpuPoolTelemetry;
  const gpus = telemetry?.gpus || [];

  return (
    <section
      className={
        compact
          ? 'flex flex-col gap-2'
          : 'rounded-md border border-border-subtle bg-surface-raised p-4 flex flex-col gap-3'
      }
      data-testid="gpu-pool-card"
    >
      <div
        className={
          compact
            ? 'flex items-center justify-between pb-2 border-b border-border-subtle'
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
          <Cpu size={compact ? 14 : 16} className="text-fg-muted" />
          InfiniGPU Pool
        </h2>
        {telemetry ? (
          <Badge tone={telemetry.enabled && gpus.length > 0 ? 'success' : 'neutral'}>
            {!telemetry.enabled
              ? 'Disabled'
              : gpus.length === 0
                ? 'No GPUs'
                : `${telemetry.totalActiveVms ?? 0} ${(telemetry.totalActiveVms ?? 0) === 1 ? 'Active Desktop' : 'Active Desktops'} · Elastic VRAM`}
          </Badge>
        ) : null}
      </div>

      {loading && !telemetry ? (
        <ResponsiveStack direction="col" gap={2}>
          <Skeleton height={24} />
          <Skeleton height={24} />
        </ResponsiveStack>
      ) : error && !telemetry ? (
        <span className="text-fg-muted text-xs py-1">
          GPU pool telemetry unavailable.
        </span>
      ) : !telemetry?.enabled ? (
        <span className="text-fg-muted text-xs py-1">
          Shared GPU pooling is disabled on this host.
        </span>
      ) : gpus.length === 0 ? (
        <span className="text-fg-muted text-xs py-1">
          No shared DRM render nodes detected in {telemetry.driDir || '/dev/dri'}.
        </span>
      ) : (
        <div
          className={
            compact
              ? 'flex flex-col gap-3'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3'
          }
        >
          {gpus.map((gpu) => {
            const vramTotal = Number(gpu.vramTotalMb) || 0;
            const vramUsable = Number(gpu.vramUsableMb ?? gpu.vramTotalMb) || 0;
            const vramReservedMin = gpu.vramReservedMinMb != null ? Number(gpu.vramReservedMinMb) : null;
            const vramUsed = Number(gpu.vramUsedMb) || 0;
            const vramAllocated = Number(gpu.vramAllocatedCurrentMb) || 0;
            const vramCurrent = Math.max(vramUsed, vramAllocated);
            const vramBurstFree = vramUsable > 0
              ? Math.max(0, vramUsable - vramCurrent)
              : (gpu.vramBurstFreeMb != null ? Number(gpu.vramBurstFreeMb) : null);
            const vramDenominator = vramUsable > 0 ? vramUsable : vramTotal;
            const vramPct = vramDenominator > 0
              ? Math.min(100, Math.round((vramCurrent / vramDenominator) * 100))
              : 0;
            const utilPct = gpu.utilizationPercent != null
              ? Math.min(100, Math.round(Number(gpu.utilizationPercent)))
              : null;
            const activeVms = gpu.activeVmCount ?? 0;

            return (
              <div
                key={gpu.renderNode || gpu.pciBus}
                className="rounded-md border border-border-subtle bg-surface-sunken p-3 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {gpu.model || 'GPU Controller'}
                    </div>
                    <div className="text-[11px] font-mono text-fg-muted truncate">
                      {[gpu.renderNode, gpu.pciBus].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <Badge tone={gpu.sharedReady ? 'success' : 'warning'}>
                    {gpu.sharedReady ? 'Shared' : 'Unavailable'}
                  </Badge>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-fg-muted tabular-nums">
                    <span>VRAM Used</span>
                    <span className="font-mono text-fg">
                      {vramDenominator > 0
                        ? `${formatVramMb(vramCurrent)} / ${formatVramMb(vramDenominator)}`
                        : '—'}
                    </span>
                  </div>
                  {vramDenominator > 0 && (
                    <Progress value={vramPct} max={100} tone={usageTone(vramPct)} />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-fg-muted tabular-nums pt-0.5">
                  <span>
                    Reserved (Min):{' '}
                    <span className="font-mono text-fg">
                      {vramReservedMin != null ? formatVramMb(vramReservedMin) : '—'}
                    </span>
                  </span>
                  <span className="text-right">
                    Burst Free:{' '}
                    <span className="font-mono text-fg">
                      {vramBurstFree != null ? formatVramMb(vramBurstFree) : '—'}
                    </span>
                  </span>
                  <span>
                    Utilization:{' '}
                    <span className="font-mono text-fg">
                      {utilPct != null ? `${utilPct}%` : '—'}
                    </span>
                  </span>
                  <span className="text-right">
                    Active Desktops:{' '}
                    <span className="font-mono text-fg">
                      {activeVms}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default GpuPoolCard;
