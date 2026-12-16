'use client';

import { useEffect, useMemo, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { Badge } from '@infinibay/harbor';

const MB_PER_GB = 1024;
const MIN_FLOOR_MB = 1024; // 1 GB minimum checkpoint
const STEP_NORMAL_MB = 1024; // 1 GB
const STEP_SHIFT_MB = 4096; // 4 GB

export function formatVramGb(mb) {
  if (!Number.isFinite(mb) || mb <= 0) return '0 GB';
  const gb = mb / MB_PER_GB;
  const rounded = Math.round(gb * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} GB`;
}

function clampVram(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

function snapToStep(valMb, stepMb, ceilingMb) {
  if (valMb >= ceilingMb - 128) return ceilingMb;
  const snapped = Math.round(valMb / stepMb) * stepMb;
  return clampVram(snapped, MIN_FLOOR_MB, ceilingMb);
}

/**
 * Reusable Elastic VRAM Policy control with 1 GB checkpoints and Shift = 4 GB jumps.
 * Renders a unified guaranteed/burst capacity bar plus dual interactive sliders,
 * clickable 1 GB / 4 GB checkpoint ticks, and +/- stepper buttons (Shift+click = ±4 GB).
 */
export default function ElasticVramPolicyControl({
  minMb,
  maxMb,
  ceilingMb = 22016,
  onChange,
  disabled = false,
}) {
  const [shiftHeld, setShiftHeld] = useState(false);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Shift') setShiftHeld(true);
    };
    const onKeyUp = (e) => {
      if (e.key === 'Shift') setShiftHeld(false);
    };
    const onBlur = () => setShiftHeld(false);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const safeCeilingMb = Math.max(MIN_FLOOR_MB, Math.round(ceilingMb || 8192));
  const safeMinMb = clampVram(Math.round(minMb || 2048), MIN_FLOOR_MB, safeCeilingMb);
  const safeMaxMb = clampVram(Math.round(maxMb || 8192), safeMinMb, safeCeilingMb);

  const stepMb = shiftHeld ? STEP_SHIFT_MB : STEP_NORMAL_MB;
  const totalGbFloor = Math.max(1, Math.floor(safeCeilingMb / MB_PER_GB));

  // Build 1 GB checkpoints up to floor(ceiling), plus exact ceiling if fractional
  const checkpoints = useMemo(() => {
    const pts = [];
    for (let gb = 1; gb <= totalGbFloor; gb += 1) {
      pts.push({ mb: gb * MB_PER_GB, label: `${gb}`, major: gb === 1 || gb % 4 === 0 });
    }
    if (safeCeilingMb - totalGbFloor * MB_PER_GB >= 256) {
      pts.push({ mb: safeCeilingMb, label: formatVramGb(safeCeilingMb).replace(' GB', ''), major: true });
    }
    return pts;
  }, [totalGbFloor, safeCeilingMb]);

  const emitChange = (nextMin, nextMax) => {
    const clampedMin = clampVram(Math.round(nextMin), MIN_FLOOR_MB, safeCeilingMb);
    const clampedMax = clampVram(Math.round(nextMax), clampedMin, safeCeilingMb);
    onChange?.(clampedMin, clampedMax);
  };

  const handleMinChange = (rawMb, useShift = shiftHeld) => {
    const snapped = snapToStep(rawMb, useShift ? STEP_SHIFT_MB : STEP_NORMAL_MB, safeCeilingMb);
    emitChange(snapped, Math.max(safeMaxMb, snapped));
  };

  const handleMaxChange = (rawMb, useShift = shiftHeld) => {
    const snapped = snapToStep(rawMb, useShift ? STEP_SHIFT_MB : STEP_NORMAL_MB, safeCeilingMb);
    emitChange(Math.min(safeMinMb, snapped), snapped);
  };

  const stepMin = (dir, e) => {
    const delta = (e?.shiftKey || shiftHeld ? STEP_SHIFT_MB : STEP_NORMAL_MB) * dir;
    const next = clampVram(safeMinMb + delta, MIN_FLOOR_MB, safeCeilingMb);
    emitChange(next, Math.max(safeMaxMb, next));
  };

  const stepMax = (dir, e) => {
    const delta = (e?.shiftKey || shiftHeld ? STEP_SHIFT_MB : STEP_NORMAL_MB) * dir;
    const next = clampVram(safeMaxMb + delta, MIN_FLOOR_MB, safeCeilingMb);
    emitChange(Math.min(safeMinMb, next), next);
  };

  const minPct = Math.min(100, (safeMinMb / safeCeilingMb) * 100);
  const maxPct = Math.min(100, (safeMaxMb / safeCeilingMb) * 100);
  const burstPct = Math.max(0, maxPct - minPct);

  return (
    <div className="space-y-4">
      {/* Unified elastic capacity bar */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3 text-fg-muted">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block h-2 w-2 rounded-full bg-sky-400" />
              Guaranteed: <strong className="text-fg tabular-nums">{formatVramGb(safeMinMb)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="inline-block h-2 w-2 rounded-full bg-purple-500" />
              Burst up to: <strong className="text-fg tabular-nums">{formatVramGb(safeMaxMb)}</strong>
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
              shiftHeld
                ? 'bg-purple-500/20 text-purple-300 border border-purple-400/40'
                : 'bg-white/5 text-fg-muted border border-white/10'
            }`}
          >
            {shiftHeld ? 'Shift active: ±4 GB step' : '1 GB step · Shift = ±4 GB'}
          </span>
        </div>

        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="absolute inset-y-0 left-0 bg-sky-400 transition-all duration-150"
            style={{ width: `${minPct}%` }}
          />
          <div
            className="absolute inset-y-0 bg-purple-500/80 transition-all duration-150"
            style={{ left: `${minPct}%`, width: `${burstPct}%` }}
          />
        </div>
      </div>

      {/* Dual sliders with 1 GB checkpoints */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Minimum VRAM */}
        <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-medium text-fg">Minimum VRAM</div>
              <div className="text-xs text-fg-muted">Guaranteed floor · never reclaimed</div>
            </div>
            <Badge tone="sky" className="whitespace-nowrap shrink-0 tabular-nums">
              {formatVramGb(safeMinMb)}
            </Badge>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={disabled || safeMinMb <= MIN_FLOOR_MB}
              onClick={(e) => {
                e.preventDefault();
                stepMin(-1, e);
              }}
              title="Decrease (-1 GB, Shift+click -4 GB)"
              aria-label="Decrease minimum VRAM"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/5 text-fg transition hover:bg-white/10 active:scale-95 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Minus size={13} />
            </button>

            <div className="relative flex-1">
              <input
                type="range"
                min={MIN_FLOOR_MB}
                max={safeCeilingMb}
                step={stepMb}
                value={safeMinMb}
                disabled={disabled}
                aria-label="Minimum VRAM"
                onChange={(e) => handleMinChange(Number(e.target.value), shiftHeld)}
                className="w-full cursor-pointer accent-sky-400"
              />
              <div className="mt-1 flex items-center justify-between px-0.5">
                {checkpoints.map((pt) => {
                  const active = Math.abs(safeMinMb - pt.mb) < 256;
                  return (
                    <button
                      key={`min-${pt.mb}`}
                      type="button"
                      disabled={disabled}
                      onClick={(e) => handleMinChange(pt.mb, e.shiftKey)}
                      title={`Set Min VRAM to ${formatVramGb(pt.mb)}`}
                      className="group flex flex-col items-center gap-0.5 focus:outline-none"
                    >
                      <span
                        className={`block rounded-full transition-all ${
                          active
                            ? 'h-2.5 w-1 bg-sky-400'
                            : pt.major
                              ? 'h-2 w-0.5 bg-white/35 group-hover:bg-sky-300'
                              : 'h-1.5 w-0.5 bg-white/15 group-hover:bg-sky-300/70'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[10px] text-fg-muted tabular-nums">
                <span>1 GB</span>
                <span>{formatVramGb(Math.round(safeCeilingMb / 2 / MB_PER_GB) * MB_PER_GB)}</span>
                <span>{formatVramGb(safeCeilingMb)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={disabled || safeMinMb >= safeCeilingMb}
              onClick={(e) => {
                e.preventDefault();
                stepMin(1, e);
              }}
              title="Increase (+1 GB, Shift+click +4 GB)"
              aria-label="Increase minimum VRAM"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/5 text-fg transition hover:bg-white/10 active:scale-95 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Plus size={13} />
            </button>
          </div>
        </div>

        {/* Maximum VRAM */}
        <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-medium text-fg">Maximum VRAM</div>
              <div className="text-xs text-fg-muted">Dynamic burst ceiling</div>
            </div>
            <Badge tone="purple" className="whitespace-nowrap shrink-0 tabular-nums">
              {formatVramGb(safeMaxMb)}
            </Badge>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={disabled || safeMaxMb <= safeMinMb}
              onClick={(e) => {
                e.preventDefault();
                stepMax(-1, e);
              }}
              title="Decrease (-1 GB, Shift+click -4 GB)"
              aria-label="Decrease maximum VRAM"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/5 text-fg transition hover:bg-white/10 active:scale-95 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Minus size={13} />
            </button>

            <div className="relative flex-1">
              <input
                type="range"
                min={MIN_FLOOR_MB}
                max={safeCeilingMb}
                step={stepMb}
                value={safeMaxMb}
                disabled={disabled}
                aria-label="Maximum VRAM"
                onChange={(e) => handleMaxChange(Number(e.target.value), shiftHeld)}
                className="w-full cursor-pointer accent-purple-500"
              />
              <div className="mt-1 flex items-center justify-between px-0.5">
                {checkpoints.map((pt) => {
                  const active = Math.abs(safeMaxMb - pt.mb) < 256;
                  const belowMin = pt.mb < safeMinMb;
                  return (
                    <button
                      key={`max-${pt.mb}`}
                      type="button"
                      disabled={disabled || belowMin}
                      onClick={(e) => handleMaxChange(pt.mb, e.shiftKey)}
                      title={`Set Max VRAM to ${formatVramGb(pt.mb)}`}
                      className="group flex flex-col items-center gap-0.5 focus:outline-none disabled:opacity-30"
                    >
                      <span
                        className={`block rounded-full transition-all ${
                          active
                            ? 'h-2.5 w-1 bg-purple-400'
                            : pt.major
                              ? 'h-2 w-0.5 bg-white/35 group-hover:bg-purple-300'
                              : 'h-1.5 w-0.5 bg-white/15 group-hover:bg-purple-300/70'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <div className="mt-0.5 flex items-center justify-between text-[10px] text-fg-muted tabular-nums">
                <span>1 GB</span>
                <span>{formatVramGb(Math.round(safeCeilingMb / 2 / MB_PER_GB) * MB_PER_GB)}</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => emitChange(safeMinMb, safeCeilingMb)}
                  className="hover:text-purple-300 underline-offset-2 hover:underline"
                >
                  Max ({formatVramGb(safeCeilingMb)})
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={disabled || safeMaxMb >= safeCeilingMb}
              onClick={(e) => {
                e.preventDefault();
                stepMax(1, e);
              }}
              title="Increase (+1 GB, Shift+click +4 GB)"
              aria-label="Increase maximum VRAM"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 bg-white/5 text-fg transition hover:bg-white/10 active:scale-95 disabled:opacity-35 disabled:pointer-events-none"
            >
              <Plus size={13} />
            </button>
          </div>
        </div>
      </div>

      <p className="text-xs text-fg-muted m-0 pt-2 border-t border-white/10">
        The host dynamically grants up to Max VRAM on demand and cooperatively reclaims excess memory above Min VRAM when other VMs need GPU memory.
      </p>
    </div>
  );
}
