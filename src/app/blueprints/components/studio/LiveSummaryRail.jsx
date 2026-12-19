'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Server,
  Layers,
  Clock,
  ShieldCheck,
  HardDrive,
  AlertTriangle,
} from 'lucide-react';
import { Card, Badge, Progress, Select, Spinner } from '@infinibay/harbor';
import { useEstimateBlueprintDensityQuery } from '@/gql/hooks';
import { osLabel, formatVramRange } from '../../lib/blueprint-model';

function formatBootTime(sec) {
  if (!sec || sec <= 0) return '~9m';
  if (sec < 60) return `~${sec}s`;
  const mins = Math.round(sec / 60);
  return `~${mins}m`;
}

function formatImageSize(form) {
  const bytes = form.goldenImage?.sizeBytes;
  if (bytes && bytes > 0) {
    const gb = bytes / (1024 ** 3);
    return `${gb.toFixed(1)} GB`;
  }
  const base = String(form.osType || '').startsWith('windows') ? 16 : 6;
  const appGb = (form.applicationIds?.length ?? 0) * 0.8;
  return `~${(base + appGb).toFixed(1)} GB`;
}

function computeBaselineScore(form) {
  let score = 55;
  if (form.encryptDisk) score += 20;
  const scriptCount = form.scriptIds?.length ?? 0;
  score += Math.min(20, scriptCount * 5);
  if (form.copyOnWrite) score += 5;
  return Math.min(100, score);
}

function barTone(pct) {
  if (pct >= 90) return 'rose';
  if (pct >= 75) return 'amber';
  return 'purple';
}

/**
 * Sticky right-hand Live Blueprint Inspector rail.
 * Queries backend `estimateBlueprintDensity` (debounced) for real host CPU/RAM/VRAM density.
 */
export function LiveSummaryRail({ form }) {
  const [debouncedInput, setDebouncedInput] = useState({
    cores: Number(form.cores) || 4,
    ram: Number(form.ram) || 8,
    storage: Number(form.storage) || 60,
    gpuEnabled: Boolean(form.gpuEnabled),
    gpuMode: form.gpuEnabled ? form.gpuMode || 'shared' : 'none',
    gpuVramMinMb: form.gpuEnabled && form.gpuMode !== 'vfio'
      ? Number(form.gpuVramMinMb || 4096)
      : null,
    goldenImageId: form.goldenImageId || null,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      const cores = Math.min(64, Math.max(1, parseInt(form.cores, 10) || 1));
      const ram = Math.min(512, Math.max(1, parseInt(form.ram, 10) || 1));
      const storage = Math.min(1024, Math.max(1, parseInt(form.storage, 10) || 1));
      const gpuEnabled = Boolean(form.gpuEnabled);
      const gpuMode = gpuEnabled ? (form.gpuMode === 'vfio' ? 'vfio' : 'shared') : 'none';
      const gpuVramMinMb =
        gpuEnabled && gpuMode === 'shared'
          ? Math.min(65536, Math.max(512, parseInt(form.gpuVramMinMb, 10) || 4096))
          : null;

      setDebouncedInput({
        cores,
        ram,
        storage,
        gpuEnabled,
        gpuMode,
        gpuVramMinMb,
        goldenImageId: form.goldenImageId || null,
      });
    }, 220);

    return () => clearTimeout(timer);
  }, [
    form.cores,
    form.ram,
    form.storage,
    form.gpuEnabled,
    form.gpuMode,
    form.gpuVramMinMb,
    form.goldenImageId,
  ]);

  const { data, loading } = useEstimateBlueprintDensityQuery({
    variables: { input: debouncedInput },
    fetchPolicy: 'cache-and-network',
  });

  const nodes = useMemo(() => data?.estimateBlueprintDensity ?? [], [data]);
  const [selectedNodeId, setSelectedNodeId] = useState('');

  const activeNode = useMemo(() => {
    if (nodes.length === 0) return null;
    return nodes.find((n) => n.nodeId === selectedNodeId) ?? nodes[0];
  }, [nodes, selectedNodeId]);

  const securityScore = computeBaselineScore(form);
  const appsCount = form.applicationIds?.length ?? 0;
  const scriptsCount = form.scriptIds?.length ?? 0;
  const isBaked = form.goldenImage?.status === 'published' || Boolean(form.goldenImageId);
  const bootSec = activeNode?.estimatedBootSec ?? (isBaked ? 14 : 540);

  const layerStack = useMemo(() => {
    const layers = [];
    if (scriptsCount > 0 || form.encryptDisk) {
      layers.push({
        num: 4,
        label: 'Hardening & Policies',
        detail: `+${scriptsCount + (form.encryptDisk ? 1 : 0)}`,
      });
    }
    if (appsCount > 0) {
      layers.push({
        num: 3,
        label: 'Apps & Packages',
        detail: `+${appsCount}`,
      });
    }
    layers.push({
      num: 2,
      label: form.gpuEnabled ? 'VirtIO + InfiniGPU Drivers' : 'VirtIO & Guest Agent',
      detail: form.gpuEnabled
        ? formatVramRange(form.gpuVramMinMb, form.gpuVramMaxMb, form.gpuMode)
        : 'Base',
    });
    layers.push({
      num: 1,
      label: form.osType ? `${osLabel(form.osType)} Base` : 'Operating System Base',
      detail: isBaked ? 'Golden' : 'ISO',
    });
    return layers;
  }, [scriptsCount, form.encryptDisk, appsCount, form.gpuEnabled, form.gpuMode, form.gpuVramMinMb, form.gpuVramMaxMb, form.osType, isBaked]);

  return (
    <aside className="flex flex-col gap-4 xl:sticky xl:top-4">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
          Live Blueprint Summary
        </span>
        {loading ? <Spinner size="xs" /> : null}
      </div>

      {/* ----------------- Cluster Density Estimator ----------------- */}
      <Card spotlight={false} className="p-4">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-fg">
            <Server size={14} className="text-[rgb(var(--harbor-accent))]" />
            <span>Cluster Density Estimator</span>
          </div>
          {activeNode && activeNode.maxVmsFit === 0 ? (
            <Badge tone="warning" size="sm">
              {activeNode.bottleneck.toUpperCase()} limit
            </Badge>
          ) : null}
        </div>

        {nodes.length > 1 ? (
          <div className="mb-3">
            <Select
              size="sm"
              value={activeNode?.nodeId ?? ''}
              onChange={setSelectedNodeId}
              options={nodes.map((n) => ({
                value: n.nodeId,
                label: `${n.nodeName} (${n.totalCores}c · ${n.totalRamGb} GB)`,
              }))}
            />
          </div>
        ) : activeNode ? (
          <div className="text-[11px] text-fg-muted mb-3 truncate">
            Host: <span className="text-fg font-medium">{activeNode.nodeName}</span> (
            {activeNode.totalCores}c · {activeNode.totalRamGb} GB
            {activeNode.gpuCount > 0 ? ` · ${activeNode.gpuSummary}` : ''})
          </div>
        ) : (
          <div className="text-[11px] text-fg-muted mb-3">
            Calculating host density…
          </div>
        )}

        {activeNode ? (
          <>
            <div className="flex items-baseline gap-2 mb-4">
              <span className="text-2xl font-bold tracking-tight text-fg tabular-nums">
                {activeNode.maxVmsFit} {activeNode.maxVmsFit === 1 ? 'VM' : 'VMs'}
              </span>
              <span className="text-xs text-fg-muted">
                {activeNode.maxVmsFit > 0
                  ? 'fit comfortably per host'
                  : 'exceeds available host capacity'}
              </span>
            </div>

            {form.gpuEnabled && activeNode.gpuCount === 0 ? (
              <div className="flex items-start gap-2 mb-3 p-2.5 rounded-[var(--harbor-radius-sm)] bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-300">
                <AlertTriangle size={13} className="shrink-0 mt-0.5" />
                <span>
                  No shared GPU detected on {activeNode.nodeName}. VMs will fall back to SPICE unless scheduled on a GPU node.
                </span>
              </div>
            ) : null}

            <div className="flex flex-col gap-2.5">
              <Progress
                label="CPU"
                value={activeNode.cpuUsagePct}
                showValue
                tone={barTone(activeNode.cpuUsagePct)}
              />
              <Progress
                label="RAM"
                value={activeNode.ramUsagePct}
                showValue
                tone={barTone(activeNode.ramUsagePct)}
              />
              {form.gpuEnabled || activeNode.gpuCount > 0 ? (
                <Progress
                  label="VRAM"
                  value={activeNode.vramUsagePct}
                  showValue
                  tone={barTone(activeNode.vramUsagePct)}
                />
              ) : null}
            </div>
          </>
        ) : null}
      </Card>

      {/* ----------------- Estimated Performance ----------------- */}
      <Card spotlight={false} className="p-4">
        <div className="text-sm font-semibold text-fg mb-3">
          Estimated Performance
        </div>

        <div className="flex flex-col gap-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-fg-muted">
              <Clock size={13} />
              Boot time
            </span>
            <span className="flex items-center gap-1.5 font-medium text-fg tabular-nums">
              {formatBootTime(bootSec)}
              <Badge tone={isBaked ? 'success' : 'neutral'} size="sm">
                {isBaked ? 'Baked' : 'Cold ISO'}
              </Badge>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-fg-muted">
              <HardDrive size={13} />
              Image footprint
            </span>
            <span className="font-medium text-fg tabular-nums">
              {formatImageSize(form)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-fg-muted">
              <ShieldCheck size={13} />
              Security baseline
            </span>
            <span
              className={[
                'font-semibold tabular-nums',
                securityScore >= 80
                  ? 'text-emerald-400'
                  : securityScore >= 65
                    ? 'text-amber-400'
                    : 'text-fg',
              ].join(' ')}
            >
              {securityScore}/100
            </span>
          </div>
        </div>
      </Card>

      {/* ----------------- Image Layer Stack ----------------- */}
      <Card spotlight={false} className="p-4">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-fg mb-3">
          <Layers size={14} className="text-[rgb(var(--harbor-accent))]" />
          <span>Image Layer Stack</span>
        </div>

        <div className="flex flex-col gap-1.5">
          {layerStack.map((layer, idx) => (
            <div
              key={`${layer.num}-${layer.label}`}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[var(--harbor-radius-sm)] bg-white/[0.03] border border-[color:var(--harbor-border-subtle)] text-xs"
            >
              <span className="truncate text-fg">
                <span className="text-fg-muted mr-1.5 tabular-nums">
                  {layerStack.length - idx}.
                </span>
                {layer.label}
              </span>
              <span className="shrink-0 text-[11px] font-medium text-fg-muted tabular-nums">
                {layer.detail}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </aside>
  );
}
