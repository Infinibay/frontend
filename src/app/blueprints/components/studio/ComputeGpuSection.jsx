'use client';

import { Cpu, MemoryStick, HardDrive, Sparkles } from 'lucide-react';
import { Checkbox, Badge } from '@infinibay/harbor';
import { StudioSelect } from '@/components/common/StudioSelect';
import {
  HARDWARE_PRESETS,
  VRAM_PRESETS,
  detectHardwarePreset,
  formatVramGb,
} from '../../lib/blueprint-model';

/**
 * Unified Hardware & InfiniGPU panel using `.studio-card` and exact numeric
 * inputs for vCPU cores, RAM (GB), Disk (GB), and Elastic VRAM (GB).
 */
export function HardwareCard({ form, onChange, errors = {} }) {
  const activePreset = detectHardwarePreset(form);
  const gpuModeValue = form.gpuEnabled ? form.gpuMode || 'shared' : 'none';
  const vramMinMb = Math.max(1024, Number(form.gpuVramMinMb || 2048));
  const vramMaxMb = Math.max(vramMinMb, Number(form.gpuVramMaxMb || 8192));
  const vramMinGB = Math.max(1, Math.round(vramMinMb / 1024));
  const vramMaxGB = Math.max(vramMinGB, Math.round(vramMaxMb / 1024));

  const applyHardwarePreset = (preset) => {
    onChange({
      cores: preset.cores,
      ram: preset.ram,
      storage: preset.storage,
      gpuEnabled: preset.gpuEnabled,
      gpuMode: preset.gpuMode,
      gpuVramMinMb: preset.gpuVramMinMb ?? form.gpuVramMinMb ?? 2048,
      gpuVramMaxMb: preset.gpuVramMaxMb ?? form.gpuVramMaxMb ?? 8192,
    });
  };

  const handleGpuMode = (mode) => {
    if (mode === 'none') {
      onChange({ gpuEnabled: false, gpuMode: 'none' });
    } else if (mode === 'vfio') {
      onChange({ gpuEnabled: true, gpuMode: 'vfio' });
    } else {
      onChange({
        gpuEnabled: true,
        gpuMode: 'shared',
        gpuVramMinMb: vramMinMb,
        gpuVramMaxMb: vramMaxMb,
      });
    }
  };

  return (
    <div className="studio-card p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-fg m-0">Hardware &amp; GPU</h3>
          <p className="text-xs text-fg-muted mt-0.5 mb-0">
            Exact compute sizing, qcow2 storage options, and optional InfiniGPU acceleration.
          </p>
        </div>

        <div
          role="group"
          aria-label="Hardware presets"
          className="inline-flex items-center gap-1 p-0.5 rounded-md bg-surface-1 border border-border-subtle"
        >
          {HARDWARE_PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyHardwarePreset(preset)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                  isActive
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-fg-muted hover:text-fg hover:bg-surface-2'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          <span
            className={`px-2.5 py-1 text-xs font-medium rounded ${
              activePreset === 'custom' ? 'bg-surface-2 text-fg' : 'text-fg-subtle'
            }`}
          >
            Custom
          </span>
        </div>
      </div>

      {/* Exact Numeric Compute & Storage Inputs */}
      <div className="rounded-lg border border-border-subtle bg-surface-1/50 p-4 space-y-4">
        <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
          Compute &amp; Storage
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-fg-subtle mb-1">
              <Cpu size={12} /> CPU Cores
            </label>
            <input
              type="number"
              min={1}
              max={64}
              value={Number(form.cores) || 1}
              onChange={(e) =>
                onChange({ cores: Math.min(64, Math.max(1, Number(e.target.value) || 1)) })
              }
              className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
            />
            {errors.cores ? (
              <span className="text-[11px] text-danger mt-0.5 block">{errors.cores}</span>
            ) : null}
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-fg-subtle mb-1">
              <MemoryStick size={12} /> RAM (GB)
            </label>
            <input
              type="number"
              min={1}
              max={512}
              value={Number(form.ram) || 1}
              onChange={(e) =>
                onChange({ ram: Math.min(512, Math.max(1, Number(e.target.value) || 1)) })
              }
              className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
            />
            {errors.ram ? (
              <span className="text-[11px] text-danger mt-0.5 block">{errors.ram}</span>
            ) : null}
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-fg-subtle mb-1">
              <HardDrive size={12} /> Disk (GB)
            </label>
            <input
              type="number"
              min={20}
              max={1024}
              step={10}
              value={Number(form.storage) || 20}
              onChange={(e) =>
                onChange({ storage: Math.min(1024, Math.max(1, Number(e.target.value) || 20)) })
              }
              className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
            />
            {errors.storage ? (
              <span className="text-[11px] text-danger mt-0.5 block">{errors.storage}</span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-fg">
            <Checkbox
              checked={form.thinProvisioned ?? true}
              onChange={(e) => onChange({ thinProvisioned: !!e.target.checked })}
            />
            <span>NVMe Thin-provisioned</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-fg">
            <Checkbox
              checked={form.copyOnWrite ?? true}
              onChange={(e) => onChange({ copyOnWrite: !!e.target.checked })}
            />
            <span>Copy-on-Write Clone (qcow2 backing)</span>
          </label>
        </div>
      </div>

      {/* Graphics & Elastic VRAM */}
      <div className="rounded-lg border border-border-subtle bg-surface-1/50 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
              Graphics &amp; Elastic VRAM
            </span>
            {gpuModeValue === 'shared' && (
              <Badge tone="accent" size="sm">
                {formatVramGb(vramMinMb)} min → {formatVramGb(vramMaxMb)} max
              </Badge>
            )}
            {gpuModeValue === 'vfio' && (
              <Badge tone="neutral" size="sm">
                Dedicated GPU (VFIO)
              </Badge>
            )}
          </div>

          {gpuModeValue === 'shared' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {VRAM_PRESETS.map((preset) => {
                const active = vramMinMb === preset.minMb && vramMaxMb === preset.maxMb;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      onChange({ gpuVramMinMb: preset.minMb, gpuVramMaxMb: preset.maxMb })
                    }
                    className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                      active
                        ? 'bg-accent/15 border-accent text-fg font-medium'
                        : 'bg-surface-raised border-border-subtle text-fg-muted hover:text-fg'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-fg-subtle mb-1">
              <Sparkles size={12} /> GPU Mode
            </label>
            <StudioSelect
              size="sm"
              value={gpuModeValue}
              onChange={handleGpuMode}
              ariaLabel="GPU Mode"
              options={[
                { value: 'shared', label: 'Shared InfiniGPU' },
                { value: 'vfio', label: 'Dedicated Passthrough' },
                { value: 'none', label: 'CPU Only (No GPU)' },
              ]}
            />
          </div>

          {gpuModeValue === 'shared' && (
            <>
              <div>
                <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                  Guaranteed VRAM (GB)
                </label>
                <input
                  type="number"
                  min={1}
                  max={64}
                  value={vramMinGB}
                  onChange={(e) => {
                    const minGb = Math.min(64, Math.max(1, Number(e.target.value) || 1));
                    const nextMinMb = minGb * 1024;
                    onChange({
                      gpuVramMinMb: nextMinMb,
                      gpuVramMaxMb: Math.max(nextMinMb, vramMaxMb),
                    });
                  }}
                  className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                  Burst VRAM Cap (GB)
                </label>
                <input
                  type="number"
                  min={vramMinGB}
                  max={64}
                  value={vramMaxGB}
                  onChange={(e) => {
                    const maxGb = Math.min(
                      64,
                      Math.max(vramMinGB, Number(e.target.value) || vramMinGB)
                    );
                    onChange({ gpuVramMaxMb: maxGb * 1024 });
                  }}
                  className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
                />
              </div>
            </>
          )}
        </div>

        {errors.gpuVramMinMb ? (
          <span className="text-[11px] text-danger block">{errors.gpuVramMinMb}</span>
        ) : null}

        {gpuModeValue === 'vfio' && (
          <p className="text-xs text-fg-muted m-0">
            Dedicates an entire physical host GPU to the VM via VFIO passthrough (selected at VM
            creation time).
          </p>
        )}
      </div>
    </div>
  );
}
