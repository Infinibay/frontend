'use client';

import { useState } from 'react';
import { Badge, ResponsiveStack, Spinner } from '@infinibay/harbor';
import { ChevronDown, ChevronRight, Cpu, Zap } from 'lucide-react';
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

function vramBarColor(pct) {
  if (pct >= 90) return 'bg-danger';
  if (pct >= 75) return 'bg-warning';
  return 'bg-accent';
}

function formatVendorLabel(vendor) {
  if (!vendor) return null;
  const v = String(vendor).toLowerCase();
  if (v.includes('nvidia')) return 'NVIDIA';
  if (v.includes('amd') || v.includes('advanced micro')) return 'AMD';
  if (v.includes('intel')) return 'Intel';
  return vendor;
}

export function GpuPoolCard({ compact = false }) {
  const [showTech, setShowTech] = useState(false);
  const { data, loading, error, refetch } = useGpuPoolTelemetryQuery({
    fetchPolicy: 'cache-and-network',
  });

  useRealtimeRefetch('vms', refetch, { minIntervalMs: 3000 });

  const telemetry = data?.gpuPoolTelemetry;
  const gpus = telemetry?.gpus || [];
  const totalActiveVms = telemetry?.totalActiveVms ?? 0;

  return (
    <section
      className={
        compact
          ? 'flex flex-col gap-2.5'
          : 'studio-card p-5 flex flex-col gap-4'
      }
      data-testid="gpu-pool-card"
    >
      <div
        className={
          compact
            ? 'flex items-center justify-between pb-2 border-b border-border-subtle'
            : 'flex flex-wrap items-start justify-between gap-3'
        }
      >
        <div>
          <h2
            className={
              compact
                ? 'text-sm font-bold text-fg m-0 flex items-center gap-2'
                : 'text-sm font-bold text-fg m-0 flex items-center gap-2'
            }
          >
            <Zap size={15} className="text-accent shrink-0" />
            InfiniGPU Shared Pool
          </h2>
          {!compact && (
            <p className="text-xs text-fg-muted mt-0.5 m-0">
              Multi-vendor GPU pool ready for NVIDIA, AMD, and Intel accelerators with Elastic VRAM.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          {telemetry ? (
            <Badge tone={telemetry.enabled && gpus.length > 0 ? 'success' : 'neutral'}>
              {!telemetry.enabled
                ? 'Disabled'
                : gpus.length === 0
                  ? 'No GPUs detected'
                  : `${totalActiveVms} ${totalActiveVms === 1 ? 'Active Desktop' : 'Active Desktops'} · Elastic VRAM`}
            </Badge>
          ) : null}

          {!compact && gpus.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTech((v) => !v)}
              className="text-xs text-fg-muted hover:text-fg inline-flex items-center gap-1 transition-colors"
            >
              {showTech ? 'Hide PCI / render paths' : 'Hardware details'}
              {showTech ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            </button>
          )}
        </div>
      </div>

      {loading && !telemetry ? (
        <div className="rounded-lg border border-border-subtle bg-surface-1 px-4 py-5 flex items-center gap-2.5 text-xs text-fg-muted">
          <Spinner size="sm" />
          <span>Reading GPU pool telemetry…</span>
        </div>
      ) : error && !telemetry ? (
        <div className="rounded-lg border border-border-subtle bg-surface-1 px-4 py-4 text-xs text-fg-muted">
          GPU pool telemetry is currently unavailable on this host.
        </div>
      ) : !telemetry?.enabled ? (
        <div className="rounded-lg border border-border-subtle bg-surface-1 px-4 py-4 text-xs text-fg-muted">
          Shared GPU pooling is disabled on this host.
        </div>
      ) : gpus.length === 0 ? (
        <div className="rounded-lg border border-border-subtle bg-surface-1 px-4 py-4 flex items-center gap-2.5 text-xs text-fg-muted">
          <Cpu size={15} className="text-fg-subtle shrink-0" />
          <span>
            No shared DRM render nodes detected in{' '}
            <code className="font-mono text-fg">{telemetry.driDir || '/dev/dri'}</code>.
            Attach an NVIDIA, AMD, or Intel GPU to enable Elastic VRAM sharing.
          </span>
        </div>
      ) : (
        <div
          className={
            compact
              ? 'flex flex-col gap-3'
              : 'grid grid-cols-1 md:grid-cols-2 gap-3.5'
          }
        >
          {gpus.map((gpu, idx) => {
            const vramTotal = Number(gpu.vramTotalMb) || 0;
            const vramUsable = Number(gpu.vramUsableMb ?? gpu.vramTotalMb) || 0;
            const vramReservedMin =
              gpu.vramReservedMinMb != null ? Number(gpu.vramReservedMinMb) : null;
            const vramUsed = Number(gpu.vramUsedMb) || 0;
            const vramAllocated = Number(gpu.vramAllocatedCurrentMb) || 0;
            const vramCurrent = Math.max(vramUsed, vramAllocated);
            const vramBurstFree =
              vramUsable > 0
                ? Math.max(0, vramUsable - vramCurrent)
                : gpu.vramBurstFreeMb != null
                  ? Number(gpu.vramBurstFreeMb)
                  : null;
            const vramDenominator = vramUsable > 0 ? vramUsable : vramTotal;
            const vramPct =
              vramDenominator > 0
                ? Math.min(100, Math.round((vramCurrent / vramDenominator) * 100))
                : 0;
            const utilPct =
              gpu.utilizationPercent != null
                ? Math.min(100, Math.round(Number(gpu.utilizationPercent)))
                : null;
            const activeVms = gpu.activeVmCount ?? 0;
            const vendorLabel = formatVendorLabel(gpu.vendor);

            return (
              <div
                key={gpu.renderNode || gpu.pciBus || idx}
                className="rounded-lg border border-border-subtle bg-surface-1 p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-fg truncate">
                        GPU {idx} · {gpu.model || 'GPU Accelerator'}
                      </span>
                      {vendorLabel ? <Badge tone="neutral">{vendorLabel}</Badge> : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[11px] text-fg-muted">
                      {activeVms} {activeVms === 1 ? 'desktop' : 'desktops'}
                      {utilPct != null ? ` · ${utilPct}% util` : ''}
                    </span>
                    <Badge tone={gpu.sharedReady ? 'success' : 'warning'}>
                      {gpu.sharedReady ? 'Shared' : 'Unavailable'}
                    </Badge>
                  </div>
                </div>

                {/* Unified Telemetry Bar (amber >= 75%, red >= 90%) */}
                <div className="h-2 w-full rounded-full bg-surface-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${vramBarColor(vramPct)}`}
                    style={{ width: `${vramPct}%` }}
                  />
                </div>

                <ResponsiveStack
                  direction="row"
                  justify="between"
                  align="center"
                  gap={2}
                  wrap
                  className="text-[11px] font-mono text-fg-muted"
                >
                  <span>
                    {vramDenominator > 0
                      ? `${formatVramMb(vramCurrent)} / ${formatVramMb(vramDenominator)} used (${vramPct}%)`
                      : 'VRAM capacity unavailable'}
                  </span>
                  <span>
                    {vramReservedMin != null
                      ? `${formatVramMb(vramReservedMin)} guaranteed floor`
                      : vramBurstFree != null
                        ? `${formatVramMb(vramBurstFree)} burst free`
                        : '—'}
                  </span>
                </ResponsiveStack>

                {(showTech || compact) && (gpu.renderNode || gpu.pciBus) && (
                  <div className="pt-2 border-t border-border-subtle flex items-center justify-between gap-2 font-mono text-[10px] text-fg-subtle">
                    <span className="truncate">
                      {[gpu.renderNode, gpu.pciBus ? `PCI ${gpu.pciBus}` : null]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                    {vramBurstFree != null && (
                      <span className="shrink-0">{formatVramMb(vramBurstFree)} burst free</span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default GpuPoolCard;
