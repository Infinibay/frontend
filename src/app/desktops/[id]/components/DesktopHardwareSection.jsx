'use client';

import { useEffect, useMemo, useState } from 'react';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button } from '@infinibay/harbor';
import { Cpu, HardDrive, MemoryStick, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { useUpdateMachineHardwareMutation } from '@/gql/hooks';
import { extractGqlError } from '../utils/gqlErrors';

const UPDATE_MACHINE_GPU_VRAM = gql`
  mutation UpdateMachineGpuVramStudio(
    $machineId: String!
    $gpuVramMinMb: Int!
    $gpuVramMaxMb: Int!
  ) {
    updateMachineGpuVram(
      machineId: $machineId
      gpuVramMinMb: $gpuVramMinMb
      gpuVramMaxMb: $gpuVramMaxMb
    ) {
      id
      configuration
    }
  }
`;

const GPU_POOL_TELEMETRY_QUERY = gql`
  query DesktopHardwareGpuPool {
    gpuPoolTelemetry {
      enabled
      totalVramMb
      totalUsableVramMb
      gpus {
        model
        vramTotalMb
      }
    }
  }
`;

function formatGbFromMb(mb) {
  const safe = Number(mb || 0);
  if (!safe) return '0 GB';
  const gb = safe / 1024;
  return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
}

export function DesktopHardwareSection({
  vm,
  isRunning,
  isAdmin,
  diskGB,
  diskUsedGB,
  onHardwareSaved,
  onDirtyChange,
}) {
  const isSharedGpuInitial =
    vm?.configuration?.gpuMode === 'shared' ||
    vm?.configuration?.graphicProtocol === 'infinigpu' ||
    (typeof vm?.configuration?.graphic === 'string' &&
      vm.configuration.graphic.startsWith('infinigpu://'));

  const initialGpuMode = isSharedGpuInitial
    ? 'shared'
    : vm?.gpuPciAddress
      ? 'vfio'
      : 'none';

  const initialCpu = Number(vm?.cpuCores || vm?.template?.cores || 4);
  const initialRam = Number(vm?.ramGB || vm?.template?.ram || 8);
  const initialDisk = Number(diskGB || vm?.diskSizeGB || vm?.template?.storage || vm?.configuration?.storage || 60);
  const initialVramMin = Number(vm?.configuration?.gpuVramMinMb || 2048);
  const initialVramMax = Number(vm?.configuration?.gpuVramMaxMb || 8192);

  const [hwCpu, setHwCpu] = useState(initialCpu);
  const [hwRam, setHwRam] = useState(initialRam);
  const [hwDisk, setHwDisk] = useState(initialDisk);
  const [hwGpuMode, setHwGpuMode] = useState(initialGpuMode);
  const [hwVramMinMb, setHwVramMinMb] = useState(initialVramMin);
  const [hwVramMaxMb, setHwVramMaxMb] = useState(initialVramMax);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHwCpu(initialCpu);
    setHwRam(initialRam);
    setHwDisk(initialDisk);
    setHwGpuMode(initialGpuMode);
    setHwVramMinMb(initialVramMin);
    setHwVramMaxMb(initialVramMax);
  }, [vm?.id, initialCpu, initialRam, initialDisk, initialGpuMode, initialVramMin, initialVramMax]);

  const { data: gpuPoolData } = useQuery(GPU_POOL_TELEMETRY_QUERY, {
    fetchPolicy: 'cache-first',
    errorPolicy: 'ignore',
  });

  const poolTelemetry = gpuPoolData?.gpuPoolTelemetry;
  const primaryGpu = poolTelemetry?.gpus?.[0];
  const poolTotalMb = Math.max(
    8192,
    Math.round(primaryGpu?.vramTotalMb || poolTelemetry?.totalVramMb || 24576),
  );
  const poolCeilingMb = Math.max(
    4096,
    Math.round(poolTelemetry?.totalUsableVramMb || Math.min(poolTotalMb, 22528)),
  );
  const poolLabel = primaryGpu?.model
    ? `Host ${primaryGpu.model} Pool (${formatGbFromMb(poolTotalMb)} total)`
    : `Host Shared GPU Pool (${formatGbFromMb(poolTotalMb)} total)`;

  const [updateHardware] = useUpdateMachineHardwareMutation();
  const [updateGpuVram] = useMutation(UPDATE_MACHINE_GPU_VRAM);

  const cpuRamDirty = hwCpu !== initialCpu || hwRam !== initialRam;
  const vramDirty =
    hwGpuMode === 'shared' &&
    (hwVramMinMb !== initialVramMin || hwVramMaxMb !== initialVramMax);
  const gpuDetachDirty = initialGpuMode === 'vfio' && hwGpuMode === 'none';
  const diskDirty = !isRunning && hwDisk !== initialDisk;
  const hwDirty = cpuRamDirty || vramDirty || gpuDetachDirty || diskDirty;

  useEffect(() => {
    onDirtyChange?.(hwDirty);
  }, [hwDirty, onDirtyChange]);

  const diskPresets = useMemo(
    () => [60, 120, 250, 500, 1000].filter((s) => s >= initialDisk).slice(0, 4),
    [initialDisk],
  );

  const handleReset = () => {
    setHwCpu(initialCpu);
    setHwRam(initialRam);
    setHwDisk(initialDisk);
    setHwGpuMode(initialGpuMode);
    setHwVramMinMb(initialVramMin);
    setHwVramMaxMb(initialVramMax);
  };

  const handleApply = async () => {
    if (!vm?.id || !hwDirty) return;
    setSaving(true);
    try {
      const actionsApplied = [];

      if (cpuRamDirty || gpuDetachDirty) {
        const input = { id: vm.id };
        if (hwCpu !== initialCpu) input.cpuCores = Math.round(hwCpu);
        if (hwRam !== initialRam) input.ramGB = Math.round(hwRam);
        if (gpuDetachDirty) input.gpuPciAddress = null;
        await updateHardware({ variables: { input } });
        actionsApplied.push('CPU / RAM');
      }

      if (vramDirty) {
        const safeMin = Math.round(hwVramMinMb);
        const safeMax = Math.max(safeMin, Math.round(hwVramMaxMb));
        await updateGpuVram({
          variables: {
            machineId: vm.id,
            gpuVramMinMb: safeMin,
            gpuVramMaxMb: safeMax,
          },
        });
        actionsApplied.push(
          `Elastic VRAM (${formatGbFromMb(safeMin)}–${formatGbFromMb(safeMax)})`,
        );
      }

      if (diskDirty && actionsApplied.length === 0) {
        toast.info('Offline disk expansion not yet supported via API', {
          description: `Virtual disk stays at ${initialDisk} GB until offline storage expansion is enabled on the host.`,
        });
        setHwDisk(initialDisk);
        return;
      }

      if (actionsApplied.length > 0) {
        toast.success('Hardware configuration updated', {
          description: vramDirty && !cpuRamDirty
            ? `${actionsApplied.join(' & ')} applied live without restarting.`
            : `${actionsApplied.join(' & ')} saved.${isRunning && cpuRamDirty ? ' CPU/RAM updates apply cleanly on next reboot.' : ''}`,
        });
      }

      if (diskDirty) {
        setHwDisk(initialDisk);
      }

      await onHardwareSaved?.();
    } catch (err) {
      const msg = extractGqlError(err, 'Could not update desktop hardware.');
      if (msg) toast.error('Hardware update failed', { description: msg });
    } finally {
      setSaving(false);
    }
  };

  const safeMinSliderMax = Math.max(2048, Math.min(poolCeilingMb, 16384));

  return (
    <div className="studio-card p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-subtle">
        <div>
          <h2 className="text-base font-bold text-fg">Hardware &amp; Elastic GPU Studio</h2>
          <p className="text-xs text-fg-muted mt-0.5">
            Elastic GPU VRAM applies live without restarting. CPU and RAM updates apply cleanly on next reboot.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hwDirty && (
            <Button variant="ghost" size="sm" disabled={saving} onClick={handleReset}>
              Reset
            </Button>
          )}
          <Button
            variant="primary"
            size="sm"
            loading={saving}
            disabled={!hwDirty || !isAdmin}
            onClick={handleApply}
          >
            Apply Hardware Changes
          </Button>
        </div>
      </div>

      {/* vCPU + RAM Exact Numeric Inputs & Quick Presets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* vCPU */}
        <div className="rounded-xl border border-border-subtle bg-surface-1/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-fg inline-flex items-center gap-1.5">
              <Cpu size={14} className="text-accent" /> Processor (vCPU)
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={64}
                disabled={!isAdmin}
                value={hwCpu}
                onChange={(e) =>
                  setHwCpu(Math.max(1, Math.min(64, Number(e.target.value) || 1)))
                }
                aria-label="Exact vCPU cores"
                className="w-20 h-8 rounded-md border border-border-default bg-surface-raised px-2.5 text-right font-mono text-sm font-bold text-fg focus:outline-none focus:border-accent disabled:opacity-50"
              />
              <span className="text-xs font-mono text-fg-muted">cores</span>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[2, 4, 8, 12, 16].map((c) => (
              <button
                key={c}
                type="button"
                disabled={!isAdmin}
                onClick={() => setHwCpu(c)}
                className={`py-1.5 rounded-md border text-xs font-mono font-semibold transition-all disabled:opacity-50 ${
                  hwCpu === c
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-border-subtle bg-surface-2/60 text-fg-muted hover:text-fg'
                }`}
              >
                {c}c
              </button>
            ))}
          </div>
        </div>

        {/* RAM (GB only) */}
        <div className="rounded-xl border border-border-subtle bg-surface-1/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-fg inline-flex items-center gap-1.5">
              <MemoryStick size={14} className="text-accent" /> Memory (RAM)
            </span>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={2}
                max={256}
                disabled={!isAdmin}
                value={hwRam}
                onChange={(e) =>
                  setHwRam(Math.max(2, Math.min(256, Number(e.target.value) || 2)))
                }
                aria-label="Exact RAM in GB"
                className="w-20 h-8 rounded-md border border-border-default bg-surface-raised px-2.5 text-right font-mono text-sm font-bold text-fg focus:outline-none focus:border-accent disabled:opacity-50"
              />
              <span className="text-xs font-mono text-fg-muted">GB</span>
            </div>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {[4, 8, 16, 32, 64].map((gb) => (
              <button
                key={gb}
                type="button"
                disabled={!isAdmin}
                onClick={() => setHwRam(gb)}
                className={`py-1.5 rounded-md border text-xs font-mono font-semibold transition-all disabled:opacity-50 ${
                  hwRam === gb
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-border-subtle bg-surface-2/60 text-fg-muted hover:text-fg'
                }`}
              >
                {gb}G
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* InfiniGPU & Elastic VRAM Policy */}
      <div className="rounded-xl border border-border-default bg-surface-1/60 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Zap size={15} className="text-accent" />
            <h3 className="text-sm font-bold text-fg">InfiniGPU &amp; Elastic VRAM Policy</h3>
            {hwGpuMode === 'shared' && <Badge tone="success">Applies live without restart</Badge>}
          </div>
          <div className="inline-flex rounded-lg border border-border-subtle bg-surface-2 p-0.5 text-xs">
            {[
              { id: 'shared', label: 'InfiniGPU Shared', disabled: !isSharedGpuInitial },
              { id: 'vfio', label: 'Dedicated GPU', disabled: !vm?.gpuPciAddress },
              { id: 'none', label: 'No GPU', disabled: isSharedGpuInitial },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={!isAdmin || m.disabled}
                onClick={() => setHwGpuMode(m.id)}
                className={`px-3 py-1 rounded-md font-medium transition-colors disabled:opacity-45 ${
                  hwGpuMode === m.id
                    ? 'bg-accent text-[rgb(var(--harbor-brand-fg))]'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {hwGpuMode === 'shared' ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-mono text-fg-muted">
                <span>0 GB</span>
                <span>{poolLabel}</span>
                <span>{formatGbFromMb(poolTotalMb)}</span>
              </div>
              <div className="h-5 w-full rounded-lg bg-surface-3/80 overflow-hidden relative flex">
                <div
                  className="h-full bg-accent transition-all duration-150"
                  style={{ width: `${Math.min(100, (hwVramMinMb / poolTotalMb) * 100)}%` }}
                  title="Guaranteed VRAM floor"
                />
                <div
                  className="h-full bg-accent/35 border-r-2 border-accent transition-all duration-150"
                  style={{
                    width: `${Math.min(100, Math.max(0, (hwVramMaxMb - hwVramMinMb) / poolTotalMb) * 100)}%`,
                  }}
                  title="Elastic burst headroom"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-fg-muted">Guaranteed floor</span>
                  <span className="font-mono font-bold text-fg">
                    {formatGbFromMb(hwVramMinMb)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1024}
                  max={safeMinSliderMax}
                  step={512}
                  disabled={!isAdmin}
                  value={hwVramMinMb}
                  aria-label="Guaranteed VRAM floor"
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setHwVramMinMb(v);
                    if (hwVramMaxMb < v) setHwVramMaxMb(v);
                  }}
                  className="w-full studio-range"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-fg-muted">Elastic burst ceiling</span>
                  <span className="font-mono font-bold text-accent">
                    {formatGbFromMb(hwVramMaxMb)}
                  </span>
                </div>
                <input
                  type="range"
                  min={1024}
                  max={poolCeilingMb}
                  step={512}
                  disabled={!isAdmin}
                  value={hwVramMaxMb}
                  aria-label="Elastic VRAM burst ceiling"
                  onChange={(e) => setHwVramMaxMb(Math.max(hwVramMinMb, Number(e.target.value)))}
                  className="w-full studio-range"
                />
              </div>
            </div>
          </div>
        ) : hwGpuMode === 'vfio' ? (
          <p className="text-xs text-fg-muted m-0">
            Dedicated PCI passthrough GPU attached at{' '}
            <span className="font-mono text-fg">{vm?.gpuPciAddress}</span>.
          </p>
        ) : (
          <p className="text-xs text-fg-muted m-0">
            This desktop runs on virtual CPU graphics without GPU acceleration.
          </p>
        )}
      </div>

      {/* Virtual NVMe Disk (GB) — Disabled while Running (Hyperion virtio-blk has no online resize) */}
      <div className="rounded-xl border border-border-subtle bg-surface-1/60 p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold text-fg inline-flex items-center gap-1.5 flex-wrap">
            <HardDrive size={14} className="text-accent" /> Virtual NVMe Disk (GB)
            {isRunning && (
              <span className="rounded bg-surface-3 px-1.5 py-0.5 text-[10px] font-medium text-fg-muted">
                Requires desktop Off
              </span>
            )}
          </div>
          <p className="text-[11px] text-fg-muted mt-0.5 m-0">
            {isRunning
              ? `Stop ${vm?.name || 'this desktop'} first to safely expand its virtual disk (currently ${initialDisk} GB — Hyperion virtio-blk does not support online resize).`
              : diskUsedGB != null
                ? `Currently ${Number(diskUsedGB).toFixed(1)} GB used of ${initialDisk} GB. Minimum ${initialDisk} GB.`
                : `Provisioned at ${initialDisk} GB NVMe. Minimum ${initialDisk} GB.`}
          </p>
        </div>

        <div
          className={`flex flex-wrap items-center gap-2 ${
            isRunning || !isAdmin ? 'opacity-50 pointer-events-none' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 mr-1">
            <input
              type="number"
              disabled={isRunning || !isAdmin}
              min={initialDisk}
              max={4000}
              value={hwDisk}
              onChange={(e) =>
                setHwDisk(Math.max(initialDisk, Number(e.target.value) || initialDisk))
              }
              aria-label="Exact Disk size in GB"
              className="w-24 h-8 rounded-md border border-border-default bg-surface-raised px-2.5 text-right font-mono text-sm font-bold text-fg focus:outline-none focus:border-accent"
            />
            <span className="text-xs font-mono text-fg-muted">GB</span>
          </div>
          {diskPresets.map((size) => (
            <button
              key={size}
              type="button"
              disabled={isRunning || !isAdmin}
              onClick={() => setHwDisk(size)}
              className={`px-2.5 py-1.5 rounded-md border text-xs font-mono font-semibold transition-colors ${
                hwDisk === size
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border-subtle bg-surface-2 text-fg-muted hover:text-fg'
              }`}
            >
              {size} GB
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default DesktopHardwareSection;
