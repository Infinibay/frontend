'use client';

import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Badge, Card, Progress, ResponsiveStack } from '@infinibay/harbor';
import { AlertTriangle, Cpu, HardDrive, MemoryStick, Server } from 'lucide-react';
import { useGetSystemResourcesQuery } from '@/gql/hooks';
import { selectTemplatesState } from '@/state/slices/templates';
import {
  formatCount,
  formatMemoryPairGB,
  formatStorageGB,
  formatStoragePairGB,
} from '@/utils/formatMetrics';
import { useWizardContext } from './wizard/wizard';

const WARNING_THRESHOLD_PCT = 85;

function toPct(used, total) {
  if (!total || total <= 0) return 0;
  return Math.round((Math.max(0, used) / total) * 100);
}

function barTone(projectedPct, baseTone) {
  if (projectedPct > 100) return 'rose';
  if (projectedPct > WARNING_THRESHOLD_PCT) return 'amber';
  return baseTone;
}

export function HostCapacityImpactPanel() {
  const { values } = useWizardContext();
  const { items: templates = [] } = useSelector(selectTemplatesState);
  const { data, loading } = useGetSystemResourcesQuery({
    fetchPolicy: 'cache-and-network',
  });

  const blueprint = values?.blueprint || {};
  const isCustom = blueprint.mode === 'custom' || blueprint.templateId === 'custom';

  const selectedTemplate = useMemo(
    () => templates.find((t) => String(t.id) === String(blueprint.templateId)) || null,
    [templates, blueprint.templateId],
  );

  const requested = useMemo(() => {
    if (isCustom) {
      return {
        label: 'Custom hardware',
        cores: Number(blueprint.customCores) || 0,
        ram: Number(blueprint.customRam) || 0,
        storage: Number(blueprint.customStorage) || 0,
      };
    }
    if (selectedTemplate) {
      return {
        label: selectedTemplate.name || 'Selected blueprint',
        cores: Number(selectedTemplate.cores ?? blueprint.customCores) || 0,
        ram: Number(selectedTemplate.ram ?? blueprint.customRam) || 0,
        storage: Number(selectedTemplate.storage ?? blueprint.customStorage) || 0,
      };
    }
    return {
      label: 'No blueprint selected yet',
      cores: 0,
      ram: 0,
      storage: 0,
    };
  }, [isCustom, selectedTemplate, blueprint.customCores, blueprint.customRam, blueprint.customStorage]);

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
        baseTone: 'purple',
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
        baseTone: 'green',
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

  const statusBadge = metrics?.overCapacity ? (
    <Badge tone="danger" icon={<AlertTriangle size={12} />}>
      &gt;100%
    </Badge>
  ) : metrics?.highUtilization ? (
    <Badge tone="warning" icon={<AlertTriangle size={12} />}>
      &gt;85%
    </Badge>
  ) : metrics ? (
    <Badge tone="success">Healthy</Badge>
  ) : null;

  return (
    <Card
      variant="glass"
      spotlight={false}
      glow={false}
      leadingIcon={<Server size={16} />}
      leadingIconTone="sky"
      title={
        <span className="flex items-center justify-between gap-2">
          <span>Host Capacity Impact</span>
          {statusBadge}
        </span>
      }
      description={requested.label}
    >
      {!metrics ? (
        <p className="text-xs text-[rgb(var(--harbor-text-muted))]">
          {loading ? 'Loading host capacity…' : 'Host resource telemetry unavailable.'}
        </p>
      ) : (
        <ResponsiveStack direction="col" gap={4}>
          {metrics.highUtilization && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-2 text-xs text-amber-200">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-300" />
              <span>
                {metrics.overCapacity
                  ? 'Projected allocation exceeds available host capacity.'
                  : 'Projected utilization exceeds 85% on one or more host resources.'}
              </span>
            </div>
          )}

          {metrics.rows.map((row) => {
            const Icon = row.icon;
            const warns = row.projectedPct > WARNING_THRESHOLD_PCT;
            const tone = barTone(row.projectedPct, row.baseTone);
            return (
              <div key={row.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[rgb(var(--harbor-text))]">
                    <Icon size={13} className="text-[rgb(var(--harbor-text-muted))]" />
                    {row.label}
                  </span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    {row.deltaLabel ? (
                      <span className="rounded bg-[var(--harbor-surface-panel-muted)] px-1.5 py-0.5 font-mono text-[11px] text-[rgb(var(--harbor-text-muted))]">
                        {row.deltaLabel}
                      </span>
                    ) : null}
                    <span
                      className={
                        warns
                          ? 'font-mono font-semibold text-amber-300'
                          : 'font-mono text-[rgb(var(--harbor-text))]'
                      }
                    >
                      {hasSelection && row.projectedPct !== row.currentPct
                        ? `${row.currentPct}% → ${row.projectedPct}%`
                        : `${row.currentPct}%`}
                    </span>
                  </div>
                </div>

                <Progress
                  value={Math.min(100, row.projectedPct)}
                  max={100}
                  tone={tone}
                />

                <div className="flex items-center justify-between gap-2 text-[11px] text-[rgb(var(--harbor-text-muted))] tabular-nums">
                  <span>Now: {row.currentLabel}</span>
                  {hasSelection ? <span>After: {row.projectedLabel}</span> : null}
                </div>
              </div>
            );
          })}
        </ResponsiveStack>
      )}
    </Card>
  );
}

export default HostCapacityImpactPanel;
