'use client';

import { useMemo } from 'react';
import { Badge, Progress } from '@infinibay/harbor';
import { AlertTriangle, Cpu, HardDrive, MemoryStick, Server } from 'lucide-react';
import { useGetSystemResourcesQuery } from '@/gql/hooks';
import {
  formatCount,
  formatMemoryPairGB,
  formatStorageGB,
  formatStoragePairGB,
} from '@/utils/formatMetrics';

const WARNING_THRESHOLD_PCT = 85;

function toPct(used, total) {
  if (!total || total <= 0) return 0;
  return Math.round((Math.max(0, used) / total) * 100);
}

function barTone(projectedPct, baseTone) {
  if (projectedPct >= 90) return 'rose';
  if (projectedPct >= 75) return 'amber';
  return baseTone;
}

export function HostCapacityImpactPanel({ requested: requestedProp = null }) {
  const { data, loading } = useGetSystemResourcesQuery({
    fetchPolicy: 'cache-and-network',
  });

  const requested = useMemo(
    () => ({
      label: requestedProp?.label || 'Selected configuration',
      cores: Number(requestedProp?.cores) || 0,
      ram: Number(requestedProp?.ram) || 0,
      storage: Number(requestedProp?.storage) || 0,
    }),
    [requestedProp],
  );

  const metrics = useMemo(() => {
    const res = data?.getSystemResources;
    if (!res) return null;

    const cpuTotal = Number(res.cpu?.total) || 0;
    const cpuAvailable = Number(res.cpu?.available) || 0;
    const cpuUsed = Math.max(0, cpuTotal - cpuAvailable);
    const cpuProjected = cpuUsed + requested.cores;

    const memTotal = Number(res.memory?.total) || 0;
    const memAvailable = Number(res.memory?.available) || 0;
    const memUsed = Math.max(0, memTotal - memAvailable);
    const memProjected = memUsed + requested.ram;

    const diskTotal = Number(res.disk?.total) || 0;
    const diskUsed =
      res.disk?.used != null
        ? Math.max(0, Number(res.disk.used) || 0)
        : Math.max(0, diskTotal - (Number(res.disk?.available) || 0));
    const diskProjected = diskUsed + requested.storage;

    const rows = [
      {
        key: 'cpu',
        label: 'vCPU',
        icon: Cpu,
        baseTone: 'sky',
        currentPct: toPct(cpuUsed, cpuTotal),
        projectedPct: toPct(cpuProjected, cpuTotal),
        currentLabel: `${formatCount(cpuUsed)} / ${formatCount(cpuTotal)} vCPU`,
        projectedLabel: `${formatCount(cpuProjected)} / ${formatCount(cpuTotal)} vCPU`,
        deltaLabel: requested.cores > 0 ? `+${formatCount(requested.cores)} vCPU` : null,
      },
      {
        key: 'memory',
        label: 'Memory',
        icon: MemoryStick,
        baseTone: 'sky',
        currentPct: toPct(memUsed, memTotal),
        projectedPct: toPct(memProjected, memTotal),
        currentLabel: formatMemoryPairGB(memUsed, memTotal),
        projectedLabel: formatMemoryPairGB(memProjected, memTotal),
        deltaLabel: requested.ram > 0 ? `+${formatStorageGB(requested.ram)}` : null,
      },
      {
        key: 'disk',
        label: 'Disk',
        icon: HardDrive,
        baseTone: 'sky',
        currentPct: toPct(diskUsed, diskTotal),
        projectedPct: toPct(diskProjected, diskTotal),
        currentLabel: formatStoragePairGB(diskUsed, diskTotal),
        projectedLabel: formatStoragePairGB(diskProjected, diskTotal),
        deltaLabel: requested.storage > 0 ? `+${formatStorageGB(requested.storage)}` : null,
      },
    ];

    const overCapacity = rows.some((r) => r.projectedPct > 100);
    const highUtilization = rows.some((r) => r.projectedPct > WARNING_THRESHOLD_PCT);

    return { rows, overCapacity, highUtilization };
  }, [data, requested]);

  const hasSelection = requested.cores > 0 || requested.ram > 0 || requested.storage > 0;

  return (
    <div className="studio-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-border-subtle">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
            <Server size={15} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-fg truncate">Host Capacity Impact</div>
            <div className="text-xs text-fg-muted truncate">{requested.label}</div>
          </div>
        </div>
        {metrics?.overCapacity ? (
          <Badge tone="danger" icon={<AlertTriangle size={12} />}>
            &gt;100%
          </Badge>
        ) : metrics?.highUtilization ? (
          <Badge tone="warning" icon={<AlertTriangle size={12} />}>
            &gt;85%
          </Badge>
        ) : metrics ? (
          <Badge tone="success">Healthy</Badge>
        ) : null}
      </div>

      {!metrics ? (
        <p className="text-xs text-fg-muted m-0">
          {loading ? 'Loading host capacity…' : 'Host resource telemetry unavailable.'}
        </p>
      ) : (
        <div className="space-y-4">
          {metrics.highUtilization && (
            <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                {metrics.overCapacity
                  ? 'Projected allocation exceeds available host capacity.'
                  : 'Projected utilization exceeds 85% on one or more host resources.'}
              </span>
            </div>
          )}

          {metrics.rows.map((row) => {
            const Icon = row.icon;
            const tone = barTone(row.projectedPct, row.baseTone);
            const isDanger = row.projectedPct >= 90;
            const isWarn = row.projectedPct >= 75 && !isDanger;
            return (
              <div key={row.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                    <Icon size={13} className="text-fg-muted" />
                    {row.label}
                  </span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    {row.deltaLabel ? (
                      <span className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[11px] text-fg-muted">
                        {row.deltaLabel}
                      </span>
                    ) : null}
                    <span
                      className={`font-mono ${
                        isDanger
                          ? 'font-semibold text-danger'
                          : isWarn
                            ? 'font-semibold text-warning'
                            : 'text-fg'
                      }`}
                    >
                      {hasSelection && row.projectedPct !== row.currentPct
                        ? `${row.currentPct}% → ${row.projectedPct}%`
                        : `${row.currentPct}%`}
                    </span>
                  </div>
                </div>

                <Progress value={Math.min(100, row.projectedPct)} max={100} tone={tone} />

                <div className="flex items-center justify-between gap-2 text-[11px] text-fg-muted tabular-nums">
                  <span>Now: {row.currentLabel}</span>
                  {hasSelection ? <span>After: {row.projectedLabel}</span> : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default HostCapacityImpactPanel;
