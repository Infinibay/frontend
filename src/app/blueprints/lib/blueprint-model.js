/**
 * Canonical client-side model, defaults, presets, and validation for
 * Blueprint Studio (/blueprints/new and /blueprints/[id]/edit).
 */

export const OS_CARDS = [
  {
    value: 'windows11',
    label: 'Windows 11',
    subtitle: 'Enterprise / Pro · TPM 2.0',
    family: 'windows',
  },
  {
    value: 'windows10',
    label: 'Windows 10',
    subtitle: 'LTSC / Pro · Legacy',
    family: 'windows',
  },
  {
    value: 'ubuntu',
    label: 'Ubuntu',
    subtitle: '24.04 LTS · Desktop',
    family: 'linux',
  },
  {
    value: 'fedora',
    label: 'Fedora',
    subtitle: 'Workstation · Wayland',
    family: 'linux',
  },
];

export const HARDWARE_PRESETS = [
  {
    id: 'office',
    label: 'Office',
    cores: 4,
    ram: 8,
    storage: 60,
    gpuEnabled: false,
    gpuMode: 'none',
    gpuVramMinMb: null,
    displayMaxRes: '1920x1080',
    displayFps: 60,
    displayMonitors: 1,
  },
  {
    id: 'developer',
    label: 'Developer',
    cores: 8,
    ram: 16,
    storage: 120,
    gpuEnabled: false,
    gpuMode: 'none',
    gpuVramMinMb: null,
    displayMaxRes: '2560x1440',
    displayFps: 60,
    displayMonitors: 2,
  },
  {
    id: 'gpu-3d',
    label: '3D / GPU',
    cores: 12,
    ram: 32,
    storage: 250,
    gpuEnabled: true,
    gpuMode: 'shared',
    gpuVramMinMb: 4096,
    gpuVramMaxMb: 8192,
    displayMaxRes: '3840x2160',
    displayFps: 60,
    displayMonitors: 3,
    displayCodec: 'h265',
  },
];

export const VRAM_PRESETS = [
  { label: '1–4 GB (Light)', minMb: 1024, maxMb: 4096 },
  { label: '2–8 GB (Standard)', minMb: 2048, maxMb: 8192 },
  { label: '4–12 GB (CAD / 3D)', minMb: 4096, maxMb: 12288 },
  { label: '8–16 GB (Heavy)', minMb: 8192, maxMb: 16384 },
];

export function formatVramGb(mb) {
  if (!mb || !Number.isFinite(Number(mb))) return '0 GB';
  const gb = Number(mb) / 1024;
  return Number.isInteger(gb) ? `${gb} GB` : `${gb.toFixed(1)} GB`;
}

export function formatVramRange(minMb, maxMb, mode) {
  if (mode === 'vfio') return 'VFIO';
  const lo = Number(minMb || 2048);
  const hi = Number(maxMb || lo);
  if (hi <= lo) return formatVramGb(lo);
  return `${formatVramGb(lo).replace(' GB', '')}–${formatVramGb(hi)}`;
}

export const GPU_VENDOR_OPTIONS = [
  { value: 'auto', label: 'Auto (NVIDIA / AMD / Intel)' },
  { value: 'nvidia', label: 'NVIDIA' },
  { value: 'amd', label: 'AMD' },
  { value: 'intel', label: 'Intel' },
];

export const GPU_ENCODER_OPTIONS = [
  { value: 'auto', label: 'Auto (NVENC / VA-API)' },
  { value: 'nvenc', label: 'NVENC (NVIDIA)' },
  { value: 'vaapi', label: 'VA-API (AMD / Intel)' },
  { value: 'software', label: 'Software (CPU fallback)' },
];

export const GPU_SCHEDULING_OPTIONS = [
  { value: 'time-sliced', label: 'Time-sliced (Shared)' },
  { value: 'exclusive', label: 'Exclusive (Dedicated)' },
];

export const DISPLAY_RES_OPTIONS = [
  { value: '1280x720', label: 'HD (1280×720)' },
  { value: '1920x1080', label: 'Full HD (1920×1080)' },
  { value: '2560x1440', label: 'QHD (2560×1440)' },
  { value: '3840x2160', label: '4K (3840×2160)' },
];

export const DISPLAY_FPS_OPTIONS = [
  { value: '30', label: '30 FPS' },
  { value: '60', label: '60 FPS' },
  { value: '120', label: '120 FPS' },
];

export const DISPLAY_MONITOR_OPTIONS = [
  { value: '1', label: '1 display' },
  { value: '2', label: 'Up to 2 displays' },
  { value: '3', label: 'Up to 3 displays' },
  { value: '4', label: 'Up to 4 displays' },
];

export const DISPLAY_CODEC_OPTIONS = [
  { value: 'h264', label: 'H.264 (Max compat)' },
  { value: 'h265', label: 'H.265 / HEVC' },
  { value: 'av1', label: 'AV1 (Ultra-efficient)' },
];

export const POWER_PLAN_OPTIONS = [
  { value: '', label: '— OS default —' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'high-performance', label: 'High performance' },
  { value: 'power-saver', label: 'Power saver' },
];

export const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
  { value: 'archived', label: 'Archived' },
];

export const DEFAULT_BLUEPRINT_FORM = {
  name: '',
  description: '',
  cores: 4,
  ram: 8,
  storage: 60,
  categoryId: '',
  osType: '',
  goldenImageId: '',
  applicationIds: [],
  scriptIds: [],
  wallpaperUrl: '',
  powerPlan: '',
  encryptDisk: false,
  thinProvisioned: true,
  copyOnWrite: true,
  gpuEnabled: false,
  gpuMode: 'none',
  gpuVendor: 'auto',
  gpuVramMinMb: 2048,
  gpuVramMaxMb: 8192,
  gpuScheduling: 'time-sliced',
  gpuEncoder: 'auto',
  displayMaxRes: '1920x1080',
  displayFps: 60,
  displayMonitors: 1,
  displayCodec: 'h265',
  status: 'active',
  _activeTab: 'basics',
};

export function osFamily(osType) {
  if (!osType) return null;
  if (String(osType).toLowerCase().startsWith('windows')) return 'windows';
  return 'linux';
}

export function osLabel(osType) {
  return OS_CARDS.find((c) => c.value === osType)?.label ?? osType ?? 'Unselected OS';
}

export function detectHardwarePreset(form) {
  const cores = Number(form.cores);
  const ram = Number(form.ram);
  const storage = Number(form.storage);
  const gpuEnabled = Boolean(form.gpuEnabled);
  const vram = form.gpuVramMinMb ? Number(form.gpuVramMinMb) : null;

  for (const p of HARDWARE_PRESETS) {
    if (
      p.cores === cores &&
      p.ram === ram &&
      p.storage === storage &&
      p.gpuEnabled === gpuEnabled &&
      (!gpuEnabled || p.gpuVramMinMb === vram)
    ) {
      return p.id;
    }
  }
  return 'custom';
}

export function templateToForm(template) {
  if (!template) return { ...DEFAULT_BLUEPRINT_FORM };
  return {
    ...DEFAULT_BLUEPRINT_FORM,
    name: template.name || '',
    description: template.description || '',
    cores: Number(template.cores ?? 4),
    ram: Number(template.ram ?? 8),
    storage: Number(template.storage ?? 60),
    categoryId: template.categoryId || '',
    osType: template.osType || '',
    goldenImageId: template.goldenImageId || '',
    goldenImage: template.goldenImage ?? null,
    applicationIds: (template.applications ?? []).map((a) => a.applicationId),
    scriptIds: (template.scripts ?? []).map((s) => s.scriptId),
    wallpaperUrl: template.wallpaperUrl || '',
    powerPlan: template.powerPlan || '',
    encryptDisk: !!template.encryptDisk,
    thinProvisioned: template.thinProvisioned ?? true,
    copyOnWrite: template.copyOnWrite ?? true,
    gpuEnabled: !!template.gpuEnabled,
    gpuMode: template.gpuMode || (template.gpuEnabled ? 'shared' : 'none'),
    gpuVendor: template.gpuVendor || 'auto',
    gpuVramMinMb: template.gpuVramMinMb ?? 4096,
    gpuVramMaxMb: template.gpuVramMaxMb ?? template.gpuVramMinMb ?? 4096,
    gpuScheduling: template.gpuScheduling || 'time-sliced',
    gpuEncoder: template.gpuEncoder || 'auto',
    displayMaxRes: template.displayMaxRes || '1920x1080',
    displayFps: Number(template.displayFps ?? 60),
    displayMonitors: Number(template.displayMonitors ?? 1),
    displayCodec: template.displayCodec || 'h265',
    status: template.status || 'active',
    _activeTab: 'basics',
  };
}

export function formToMutationInput(form) {
  const gpuEnabled = Boolean(form.gpuEnabled);
  const gpuMode = gpuEnabled ? (form.gpuMode === 'vfio' ? 'vfio' : 'shared') : 'none';
  const vramMin = gpuEnabled && gpuMode === 'shared' ? Number(form.gpuVramMinMb || 4096) : null;
  const vramMax = gpuEnabled && gpuMode === 'shared' ? Number(form.gpuVramMaxMb || vramMin || 4096) : null;

  return {
    name: (form.name ?? '').trim(),
    description: (form.description ?? '').trim(),
    cores: parseInt(form.cores, 10),
    ram: parseInt(form.ram, 10),
    storage: parseInt(form.storage, 10),
    categoryId: form.categoryId || null,
    osType: form.osType || null,
    goldenImageId: form.goldenImageId || null,
    wallpaperUrl: form.wallpaperUrl?.trim() || null,
    powerPlan: form.powerPlan || null,
    encryptDisk: !!form.encryptDisk,
    thinProvisioned: form.thinProvisioned ?? true,
    copyOnWrite: form.copyOnWrite ?? true,
    gpuEnabled,
    gpuMode,
    gpuVendor: form.gpuVendor || 'auto',
    gpuVramMinMb: vramMin,
    gpuVramMaxMb: vramMax,
    gpuScheduling: form.gpuScheduling || 'time-sliced',
    gpuEncoder: form.gpuEncoder || 'auto',
    displayMaxRes: form.displayMaxRes || '1920x1080',
    displayFps: parseInt(form.displayFps ?? 60, 10),
    displayMonitors: parseInt(form.displayMonitors ?? 1, 10),
    displayCodec: form.displayCodec || 'h265',
    status: form.status || 'active',
    applications: (form.applicationIds ?? []).map((id) => ({ applicationId: id })),
    scripts: (form.scriptIds ?? []).map((id, i) => ({ scriptId: id, order: i })),
  };
}

export function validateBlueprint(form) {
  const errors = {};
  if (!form.name?.trim()) errors.name = 'Name is required';
  if (!form.osType) errors.osType = 'Operating system is required';
  if (!form.categoryId) errors.categoryId = 'Category is required';

  const cores = Number(form.cores);
  const ram = Number(form.ram);
  const storage = Number(form.storage);

  if (!Number.isFinite(cores) || cores < 1 || cores > 64) {
    errors.cores = 'CPU cores must be 1–64';
  }
  if (!Number.isFinite(ram) || ram < 1 || ram > 512) {
    errors.ram = 'RAM must be 1–512 GB';
  }
  if (!Number.isFinite(storage) || storage < 1 || storage > 1024) {
    errors.storage = 'Disk must be 1–1024 GB';
  }

  if (form.gpuEnabled && form.gpuMode === 'shared') {
    const minMb = Number(form.gpuVramMinMb);
    const maxMb = Number(form.gpuVramMaxMb ?? minMb);
    if (!Number.isFinite(minMb) || minMb < 512 || minMb > 65536) {
      errors.gpuVramMinMb = 'Min VRAM must be 512–65536 MB';
    } else if (!Number.isFinite(maxMb) || maxMb < minMb || maxMb > 65536) {
      errors.gpuVramMinMb = 'Max VRAM must be >= Min VRAM (up to 65536 MB)';
    }
  }

  return errors;
}
