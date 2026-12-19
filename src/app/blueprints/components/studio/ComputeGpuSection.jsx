'use client';

import {
  Cpu,
  MemoryStick,
  HardDrive,
  Sparkles,
} from 'lucide-react';
import {
  Card,
  SliderField,
  RangeSlider,
  Checkbox,
  Switch,
  Badge,
  FormField,
  ResponsiveStack,
  ToggleGroup,
} from '@infinibay/harbor';
import {
  HARDWARE_PRESETS,
  VRAM_PRESETS,
  detectHardwarePreset,
  formatVramGb,
} from '../../lib/blueprint-model';

/**
 * Unified Hardware & InfiniGPU card.
 * Keeps only real, actionable controls: vCPU, RAM, Disk, storage strategy,
 * and optional InfiniGPU (Shared with elastic min–max VRAM RangeSlider, or VFIO Passthrough).
 */
export function HardwareCard({ form, onChange, errors = {} }) {
  const activePreset = detectHardwarePreset(form);
  const isVfio = form.gpuMode === 'vfio';
  const vramMinMb = Math.max(512, Number(form.gpuVramMinMb || 2048));
  const vramMaxMb = Math.max(vramMinMb, Number(form.gpuVramMaxMb || 8192));
  const sliderCeilingMb = Math.max(24576, vramMaxMb);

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

  const handleAttachmentMode = (mode) => {
    if (typeof mode !== 'string') return;
    if (mode === 'vfio') {
      onChange({
        gpuEnabled: true,
        gpuMode: 'vfio',
      });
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
    <Card spotlight={false} className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-sm font-semibold text-fg m-0">
            Hardware &amp; GPU
          </h3>
          <p className="text-xs text-fg-muted mt-0.5 mb-0">
            Compute sizing, qcow2 storage options, and optional InfiniGPU acceleration.
          </p>
        </div>

        <div
          role="group"
          aria-label="Hardware presets"
          className="inline-flex items-center gap-1 p-0.5 rounded-[var(--harbor-radius-md)] bg-white/[0.03] border border-[color:var(--harbor-border-subtle)]"
        >
          {HARDWARE_PRESETS.map((preset) => {
            const isActive = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyHardwarePreset(preset)}
                className={[
                  'px-2.5 py-1 text-xs font-medium rounded-[var(--harbor-radius-sm)] transition-colors',
                  isActive
                    ? 'bg-[rgb(var(--harbor-accent))] text-white shadow-sm'
                    : 'text-fg-muted hover:text-fg hover:bg-white/[0.05]',
                ].join(' ')}
              >
                {preset.label}
              </button>
            );
          })}
          <span
            className={[
              'px-2.5 py-1 text-xs font-medium rounded-[var(--harbor-radius-sm)]',
              activePreset === 'custom'
                ? 'bg-white/[0.08] text-fg'
                : 'text-fg-muted/60',
            ].join(' ')}
          >
            Custom
          </span>
        </div>
      </div>

      <ResponsiveStack direction="col" gap={4}>
        <FormField label="vCPU" required error={errors.cores}>
          <SliderField
            value={Number(form.cores) || 1}
            min={1}
            max={64}
            step={1}
            unit="cores"
            tone="purple"
            icon={<Cpu size={14} />}
            onChange={(v) => onChange({ cores: v })}
          />
        </FormField>

        <FormField label="Memory (RAM)" required error={errors.ram}>
          <SliderField
            value={Number(form.ram) || 1}
            min={2}
            max={128}
            step={2}
            unit="GB"
            tone="purple"
            icon={<MemoryStick size={14} />}
            onChange={(v) => onChange({ ram: v })}
          />
        </FormField>

        <FormField label="System Disk" required error={errors.storage}>
          <SliderField
            value={Number(form.storage) || 20}
            min={20}
            max={1024}
            step={10}
            unit="GB"
            tone="purple"
            icon={<HardDrive size={14} />}
            onChange={(v) => onChange({ storage: v })}
          />
        </FormField>

        <div className="flex flex-wrap items-center gap-4 pt-2">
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

        {/* --------------- InfiniGPU Hardware Acceleration --------------- */}
        <div className="pt-4 border-t border-[color:var(--harbor-border-subtle)] flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-7 w-7 rounded-[var(--harbor-radius-sm)] bg-[rgb(var(--harbor-accent)/0.14)] text-[rgb(var(--harbor-accent))] flex items-center justify-center">
                <Sparkles size={14} />
              </div>
              <div>
                <div className="text-sm font-medium text-fg leading-tight">
                  Hardware GPU Acceleration (InfiniGPU)
                </div>
                <div className="text-xs text-fg-muted mt-0.5">
                  Auto-selects the best available host GPU and hardware encoder at launch.
                </div>
              </div>
            </div>

            <Switch
              aria-label="Enable InfiniGPU hardware acceleration"
              checked={!!form.gpuEnabled}
              onChange={(e) => {
                const enabled = !!e.target.checked;
                onChange({
                  gpuEnabled: enabled,
                  gpuMode: enabled
                    ? form.gpuMode && form.gpuMode !== 'none'
                      ? form.gpuMode
                      : 'shared'
                    : 'none',
                  gpuVramMinMb: enabled ? form.gpuVramMinMb || 2048 : form.gpuVramMinMb,
                  gpuVramMaxMb: enabled ? form.gpuVramMaxMb || 8192 : form.gpuVramMaxMb,
                });
              }}
            />
          </div>

          {form.gpuEnabled ? (
            <div className="flex flex-col gap-3 p-4 rounded-[var(--harbor-radius-md)] bg-white/[0.02] border border-[color:var(--harbor-border-subtle)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-fg">Mode</span>
                  {!isVfio ? (
                    <Badge tone="accent" size="sm">
                      {formatVramGb(vramMinMb)} min → {formatVramGb(vramMaxMb)} max
                    </Badge>
                  ) : (
                    <Badge tone="neutral" size="sm">
                      Dedicated GPU (VFIO)
                    </Badge>
                  )}
                </div>

                <ToggleGroup
                  size="sm"
                  value={isVfio ? 'vfio' : 'shared'}
                  onChange={handleAttachmentMode}
                  items={[
                    { value: 'shared', label: 'Shared (InfiniGPU)' },
                    { value: 'vfio', label: 'Passthrough (VFIO)' },
                  ]}
                />
              </div>

              {!isVfio ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs text-fg-muted">
                      Elastic VRAM bounds (guaranteed minimum to burst cap)
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {VRAM_PRESETS.map((preset) => {
                        const active =
                          vramMinMb === preset.minMb && vramMaxMb === preset.maxMb;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() =>
                              onChange({
                                gpuVramMinMb: preset.minMb,
                                gpuVramMaxMb: preset.maxMb,
                              })
                            }
                            className={[
                              'px-2 py-0.5 text-[11px] rounded-[var(--harbor-radius-sm)] border transition-colors',
                              active
                                ? 'bg-[rgb(var(--harbor-accent)/0.18)] border-[rgb(var(--harbor-accent))] text-fg font-medium'
                                : 'bg-white/[0.02] border-[color:var(--harbor-border-subtle)] text-fg-muted hover:text-fg hover:bg-white/[0.05]',
                            ].join(' ')}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <FormField error={errors.gpuVramMinMb}>
                    <RangeSlider
                      min={512}
                      max={sliderCeilingMb}
                      step={512}
                      value={[vramMinMb, vramMaxMb]}
                      showValue={false}
                      onChange={([nextMin, nextMax]) =>
                        onChange({
                          gpuVramMinMb: nextMin,
                          gpuVramMaxMb: nextMax,
                        })
                      }
                    />
                  </FormField>

                  <div className="flex items-center justify-between text-[11px] text-fg-muted tabular-nums">
                    <span>
                      Min guaranteed: <strong className="text-fg">{formatVramGb(vramMinMb)}</strong> ({vramMinMb} MB)
                    </span>
                    <span>
                      Max burst: <strong className="text-fg">{formatVramGb(vramMaxMb)}</strong> ({vramMaxMb} MB)
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-xs text-fg-muted m-0">
                  Dedicates an entire physical host GPU to the VM via VFIO passthrough (selected at VM creation time).
                </p>
              )}
            </div>
          ) : null}
        </div>
      </ResponsiveStack>
    </Card>
  );
}
