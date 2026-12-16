import { Archive, HardDrive, Layers, Moon, Repeat, Zap } from 'lucide-react';

// User-facing presets that bundle backup type + compression into a single
// intent-based choice. Power-users can still pick raw values via a future
// "advanced" toggle if needed.
export const MANUAL_PRESETS = [
  {
    id: 'snapshot',
    icon: Zap,
    accent: 'sky',
    title: 'Quick snapshot',
    subtitle: 'Instant checkpoint, takes seconds',
    type: 'SNAPSHOT',
    compression: 'NONE',
    pros: ['Ready in seconds', 'Barely uses space'],
    cons: [
      'Lives on the same disk — useless if the disk dies',
      'Best for short-term rollback only'
    ]
  },
  {
    id: 'full',
    icon: HardDrive,
    accent: 'purple',
    title: 'Full backup',
    subtitle: 'Complete independent copy',
    recommended: true,
    type: 'FULL',
    compression: 'QCOW2',
    pros: ['Standalone — restore anywhere', 'Balanced size and speed'],
    cons: ['Takes a few minutes per disk']
  },
  {
    id: 'archive',
    icon: Archive,
    accent: 'neutral',
    title: 'Archive',
    subtitle: 'Smallest file, for long-term storage',
    type: 'FULL',
    compression: 'GZIP',
    pros: ['Smallest file on disk', 'Good for cold storage'],
    cons: ['Slowest to create and restore']
  }
];

export const SCHEDULE_PRESETS = [
  {
    id: 'snapshots',
    icon: Repeat,
    accent: 'sky',
    title: 'Frequent snapshots',
    subtitle: 'Many small checkpoints per day',
    type: 'SNAPSHOT',
    compression: 'NONE',
    pros: ['Almost zero storage cost', 'Great for "oops" recovery'],
    cons: [
      'Tied to the original disk',
      'Not a real disaster-recovery backup'
    ]
  },
  {
    id: 'nightly',
    icon: Moon,
    accent: 'purple',
    title: 'Full nightly',
    subtitle: 'One complete backup per run',
    recommended: true,
    type: 'FULL',
    compression: 'QCOW2',
    pros: [
      'Independent copy each time',
      'Simple — every backup stands alone'
    ],
    cons: ['Uses the most space', 'Each run takes minutes']
  },
  {
    id: 'chain',
    icon: Layers,
    accent: 'amber',
    title: 'Smart chain',
    subtitle: 'Incremental — only stores what changed',
    type: 'INCREMENTAL',
    compression: 'QCOW2',
    disabled: true,
    disabledBadge: 'v1.1',
    disabledReason:
      'Full backups only in v1.0 — incremental dirty-bitmap support coming in v1.1',
    pros: ['Tiny per-run footprint', 'Fast to create'],
    cons: [
      'Restore depends on the chain — if one piece is lost, the rest are useless',
      'Needs an existing FULL backup as the base'
    ]
  }
];

// Map each decorative accent to a Harbor semantic color CHANNEL var so the
// preset picker themes correctly in both light and dark mode (no hardcoded
// white overlays or fixed pastels).
export const ACCENT_CHANNEL = {
  sky: '--harbor-info',
  purple: '--harbor-accent',
  amber: '--harbor-warning',
  neutral: '--harbor-text'
};

export const accentBg = (a) =>
  `rgb(var(${ACCENT_CHANNEL[a] || ACCENT_CHANNEL.neutral}) / 0.12)`;

export const accentBorder = (a) =>
  `rgb(var(${ACCENT_CHANNEL[a] || ACCENT_CHANNEL.neutral}) / 0.40)`;

export const accentText = (a) =>
  `rgb(var(${ACCENT_CHANNEL[a] || ACCENT_CHANNEL.neutral}))`;

export const STATUS_TONE = {
  PENDING: 'neutral',
  IN_PROGRESS: 'info',
  COMPLETED: 'success',
  FAILED: 'danger',
  CANCELLED: 'neutral'
};

export const formatBytes = (bytes) => {
  const n = Number(bytes ?? 0);
  if (!n) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${units[i]}`;
};

export const formatDuration = (ms) => {
  if (!ms) return '—';
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rs = s % 60;
  return rs ? `${m}m ${rs}s` : `${m}m`;
};

export const formatDate = (d) => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleString();
  } catch {
    return '—';
  }
};

export const hasActiveBackup = (backups) =>
  backups.some((b) => b.status === 'IN_PROGRESS' || b.status === 'PENDING');

export const emptyCreateForm = {
  presetId: 'full',
  description: ''
};

export const emptyScheduleForm = {
  id: null,
  presetId: 'nightly',
  cronExpression: '0 2 * * *',
  retentionCount: 7,
  label: '',
  enabled: true
};

// Map an existing schedule's raw type+compression back to its closest enabled preset.
export const matchPreset = (presets, type, compression) => {
  const enabledPresets = presets.filter((p) => !p.disabled);
  const pool = enabledPresets.length ? enabledPresets : presets;
  const exact = pool.find(
    (p) => p.type === type && p.compression === compression
  );
  if (exact) return exact.id;
  const byType = pool.find((p) => p.type === type);
  return byType?.id ?? pool.find((p) => p.recommended)?.id ?? pool[0].id;
};
