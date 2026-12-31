'use client';

/**
 * Inline status chip — the operator-console equivalent of a Badge for
 * run-state. Meant for dense tables, monitor overlays, and detail headers.
 *
 * Usage:
 *   <StatusChip status="online" />                  // Running
 *   <StatusChip status="running" size="xs" overlay /> // High-contrast pill over media/wallpapers
 *   <StatusChip status="offline" label="Stopped" /> // override label
 *
 * Tone is deliberately low-saturation (~10% alpha backgrounds) on cards/tables
 * so chips don't compete with the data row. When `overlay` is true (e.g. over
 * live VM screenshots/wallpapers), renders a dark frosted pill with bright
 * WCAG AA+ text/dots immune to both bright wallpapers and Light Mode tokens.
 */

const STATUS_THEME = {
  online:       { label: 'Running',        bg: 'bg-success/10',  fg: 'text-success',  dot: 'bg-success',  overlayFg: 'text-[#6ee7b7]', overlayDot: 'bg-[#34d399]' },
  running:      { label: 'Running',        bg: 'bg-success/10',  fg: 'text-success',  dot: 'bg-success',  overlayFg: 'text-[#6ee7b7]', overlayDot: 'bg-[#34d399]' },
  degraded:     { label: 'Paused',         bg: 'bg-warning/10',  fg: 'text-warning',  dot: 'bg-warning',  overlayFg: 'text-[#fde68a]', overlayDot: 'bg-[#fbbf24]' },
  paused:       { label: 'Paused',         bg: 'bg-warning/10',  fg: 'text-warning',  dot: 'bg-warning',  overlayFg: 'text-[#fde68a]', overlayDot: 'bg-[#fbbf24]' },
  suspended:    { label: 'Paused',         bg: 'bg-warning/10',  fg: 'text-warning',  dot: 'bg-warning',  overlayFg: 'text-[#fde68a]', overlayDot: 'bg-[#fbbf24]' },
  building:     { label: 'Building…',      bg: 'bg-info/10',     fg: 'text-info',     dot: 'bg-info',     overlayFg: 'text-[#bae6fd]', overlayDot: 'bg-[#38bdf8]' },
  creating:     { label: 'Building…',      bg: 'bg-info/10',     fg: 'text-info',     dot: 'bg-info',     overlayFg: 'text-[#bae6fd]', overlayDot: 'bg-[#38bdf8]' },
  rebuilding:   { label: 'Rebuilding…',    bg: 'bg-info/10',     fg: 'text-info',     dot: 'bg-info',     overlayFg: 'text-[#bae6fd]', overlayDot: 'bg-[#38bdf8]' },
  provisioning: { label: 'Starting',       bg: 'bg-info/10',     fg: 'text-info',     dot: 'bg-info',     overlayFg: 'text-[#bae6fd]', overlayDot: 'bg-[#38bdf8]' },
  starting:     { label: 'Starting',       bg: 'bg-info/10',     fg: 'text-info',     dot: 'bg-info',     overlayFg: 'text-[#bae6fd]', overlayDot: 'bg-[#38bdf8]' },
  maintenance:  { label: 'Stopping',       bg: 'bg-info/10',     fg: 'text-info',     dot: 'bg-info',     overlayFg: 'text-[#bae6fd]', overlayDot: 'bg-[#38bdf8]' },
  stopping:     { label: 'Stopping',       bg: 'bg-info/10',     fg: 'text-info',     dot: 'bg-info',     overlayFg: 'text-[#bae6fd]', overlayDot: 'bg-[#38bdf8]' },
  offline:      { label: 'Stopped',        bg: 'bg-fg-muted/10', fg: 'text-fg-muted', dot: 'bg-fg-muted', overlayFg: 'text-[#e2e8f0]', overlayDot: 'bg-[#94a3b8]' },
  stopped:      { label: 'Stopped',        bg: 'bg-fg-muted/10', fg: 'text-fg-muted', dot: 'bg-fg-muted', overlayFg: 'text-[#e2e8f0]', overlayDot: 'bg-[#94a3b8]' },
  off:          { label: 'Stopped',        bg: 'bg-fg-muted/10', fg: 'text-fg-muted', dot: 'bg-fg-muted', overlayFg: 'text-[#e2e8f0]', overlayDot: 'bg-[#94a3b8]' },
  error:        { label: 'Error',          bg: 'bg-danger/10',   fg: 'text-danger',   dot: 'bg-danger',   overlayFg: 'text-[#fecdd3]', overlayDot: 'bg-[#fb7185]' },
  unknown:      { label: 'Unknown',        bg: 'bg-fg-muted/10', fg: 'text-fg-muted', dot: 'bg-fg-muted', overlayFg: 'text-[#e2e8f0]', overlayDot: 'bg-[#94a3b8]' },
  moving:       { label: 'Moving…',        bg: 'bg-info/10',     fg: 'text-info',     dot: 'bg-info',     overlayFg: 'text-[#bae6fd]', overlayDot: 'bg-[#38bdf8]' },
  locked:       { label: 'Building image', bg: 'bg-warning/10',  fg: 'text-warning',  dot: 'bg-warning',  overlayFg: 'text-[#fde68a]', overlayDot: 'bg-[#fbbf24]' },
};

const PULSE_SET = new Set(['online', 'running', 'building', 'creating', 'rebuilding', 'provisioning', 'starting', 'locked', 'moving']);

export function StatusChip({ status, label, pulse, size = 'sm', overlay = false, className = '' }) {
  const key = typeof status === 'string' ? status.toLowerCase() : 'unknown';
  const s = STATUS_THEME[key] || STATUS_THEME.unknown;
  const shouldPulse = pulse ?? PULSE_SET.has(key);
  const sizeClass =
    size === 'xs'
      ? 'px-2 py-0.5 text-[10px] gap-1.5'
      : 'px-2 py-0.5 text-xs gap-1.5';

  const surfaceClass = overlay
    ? `bg-[#0a0f1a]/85 border border-white/15 backdrop-blur-md shadow-sm ${s.overlayFg}`
    : `${s.bg} ${s.fg}`;

  const dotClass = overlay ? s.overlayDot : s.dot;

  return (
    <span
      className={[
        'inline-flex items-center rounded-full font-medium whitespace-nowrap',
        sizeClass,
        surfaceClass,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span
        className={[
          'inline-block h-1.5 w-1.5 rounded-full shrink-0',
          dotClass,
          shouldPulse ? 'animate-pulse' : '',
        ].join(' ')}
      />
      {label || s.label}
    </span>
  );
}
