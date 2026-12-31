'use client';

import { normalizeOsKey } from '@/components/common/OsIcon';

const OS_DISPLAY_LABELS = {
  windows11: 'Windows 11 Pro',
  windows10: 'Windows 10',
  ubuntu: 'Ubuntu Linux',
  fedora: 'Fedora Workstation',
};

/**
 * Normalize a raw GraphQL Machine object into consistent UI fields shared by
 * Overview, Desktops (Split Studio + Monitor Wall), and Inspector panels.
 */
export function normalizeMachine(vm) {
  if (!vm) return null;

  const rawStatus = String(vm.status || 'off').toLowerCase();
  const isLockedGolden = Boolean(vm.goldenImageBuildId);
  const isMoving = rawStatus === 'moving' || rawStatus === 'inmigrate' || rawStatus === 'postmigrate';
  const isRunningRaw = rawStatus === 'running' || rawStatus === 'active';
  const isInstalling = isRunningRaw && vm.setupComplete === false;
  const isPaused = rawStatus === 'paused' || rawStatus === 'suspended';
  const isBuilding = rawStatus === 'building' || rawStatus === 'creating' || rawStatus === 'rebuilding';
  const isStarting = rawStatus === 'starting' || rawStatus === 'provisioning' || rawStatus === 'prelaunch';
  const isStopping = rawStatus === 'stopping' || rawStatus === 'powering_off_update';
  const isTransitioning = isBuilding || isStarting || isStopping || isMoving;
  const isError = rawStatus === 'error';

  let statusGroup = 'off';
  if (isLockedGolden) statusGroup = 'locked';
  else if (isMoving) statusGroup = 'moving';
  else if (isRunningRaw) statusGroup = 'running';
  else if (isBuilding) statusGroup = 'building';
  else if (isPaused) statusGroup = 'paused';
  else if (isStarting) statusGroup = 'starting';
  else if (isStopping) statusGroup = 'stopping';
  else if (isError) statusGroup = 'error';

  // Canonical StatusChip key
  let chipStatus = 'offline';
  let chipLabel;
  if (isLockedGolden) {
    chipStatus = 'locked';
  } else if (isMoving) {
    chipStatus = 'moving';
  } else if (isInstalling) {
    chipStatus = 'provisioning';
    chipLabel = 'Installing…';
  } else if (isRunningRaw) {
    chipStatus = 'online';
  } else if (isBuilding) {
    chipStatus = rawStatus === 'rebuilding' ? 'rebuilding' : 'building';
  } else if (isPaused) {
    chipStatus = 'degraded';
  } else if (isStarting) {
    chipStatus = 'provisioning';
  } else if (isStopping) {
    chipStatus = 'maintenance';
  } else if (isError) {
    chipStatus = 'error';
  }

  const rawOs = vm.os || vm.configuration?.os || vm.template?.osType || '';
  const osKey = normalizeOsKey(rawOs);
  const osLabel = OS_DISPLAY_LABELS[osKey] || (rawOs ? String(rawOs) : 'Desktop OS');

  const cpuCores = Number(vm.cpuCores ?? vm.configuration?.cores ?? vm.template?.cores ?? 0) || 0;
  const rawRam = Number(vm.ramGB ?? vm.configuration?.ram ?? vm.template?.ram ?? 0) || 0;
  const ramGB = rawRam > 256 ? Math.round(rawRam / 1024) : rawRam;
  const diskGB = Number(vm.configuration?.storage ?? vm.template?.storage ?? 0) || 0;

  const cfg = vm.configuration || {};
  const graphicUrl = typeof cfg.graphic === 'string' ? cfg.graphic.toLowerCase() : '';
  const graphicProto = String(cfg.graphicProtocol || '').toLowerCase();
  const explicitGpuMode = String(cfg.gpuMode || vm.gpuMode || '').toLowerCase();
  const isSharedGpu =
    explicitGpuMode === 'shared' ||
    graphicProto === 'infinigpu' ||
    graphicUrl.startsWith('infinigpu://') ||
    graphicUrl.startsWith('infinibay://') ||
    Boolean(cfg.gpuEnabled || cfg.infinigpuEnabled || cfg.gpuRenderNode) ||
    (cfg.gpuVramMinMb != null && Number(cfg.gpuVramMinMb) > 0) ||
    (cfg.gpuVramMaxMb != null && Number(cfg.gpuVramMaxMb) > 0) ||
    vm.template?.gpuMode === 'shared' ||
    Boolean(vm.template?.gpuEnabled);
  const isVfioGpu =
    !isSharedGpu &&
    (explicitGpuMode === 'vfio' || Boolean(cfg.assignedGpuBus || cfg.pciBus));
  const gpuMode = isSharedGpu ? 'shared' : isVfioGpu ? 'vfio' : 'none';
  const gpuVramMinMb = Number(cfg.gpuVramMinMb ?? vm.gpuVramMinMb ?? vm.template?.gpuVramMinMb ?? 2048);
  const gpuVramMaxMb = Number(cfg.gpuVramMaxMb ?? vm.gpuVramMaxMb ?? vm.template?.gpuVramMaxMb ?? 8192);

  const previewDesktop = {
    ...vm,
    cpuCores,
    ramGB,
    gpuMode,
    gpuVramMinMb,
    gpuVramMaxMb,
  };

  const user = vm.user;
  const fullName = user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '';
  const ownerName = fullName || user?.email || 'Unassigned';

  const departmentId = vm.department?.id || vm.departmentId || '';
  const departmentName = vm.department?.name || 'Default';
  const localIp = vm.localIP || vm.publicIP || '—';

  return {
    id: vm.id,
    name: vm.name,
    rawStatus,
    statusGroup,
    chipStatus,
    chipLabel,
    isRunning: isRunningRaw,
    isReady: isRunningRaw && !isInstalling && !isLockedGolden && !isMoving,
    isBuilding,
    isStarting,
    isStopping,
    isTransitioning,
    isInstalling,
    isPaused,
    isLocked: isLockedGolden || isMoving,
    isLockedGolden,
    isMoving,
    os: rawOs,
    osKey,
    osLabel,
    cpuCores,
    ramGB,
    diskGB,
    gpuMode,
    gpuVramMinMb,
    gpuVramMaxMb,
    ownerName,
    ownerEmail: user?.email || '',
    ownerAvatar: user?.avatar || null,
    departmentId,
    departmentName,
    departmentSubnet: vm.department?.ipSubnet || '',
    templateName: vm.template?.name || null,
    localIp,
    nodeId: vm.nodeId || null,
    previewDesktop,
    _raw: vm,
  };
}

export function formatVramRangeGb(minMb, maxMb) {
  const fmt = (mb) => {
    const gb = Number(mb || 0) / 1024;
    return Number.isInteger(gb) ? String(gb) : gb.toFixed(1);
  };
  return `${fmt(minMb)}–${fmt(maxMb)}G`;
}

/**
 * Format an Apollo Client 4 / Redux thunk error cleanly for user-facing toasts.
 */
export function extractActionError(err, fallback = 'Operation failed. Please try again.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err || fallback;
  if (Array.isArray(err?.errors) && err.errors[0]?.message) {
    return err.errors[0].message;
  }
  if (err?.bodyText) {
    try {
      const parsed = JSON.parse(err.bodyText);
      if (parsed?.errors?.[0]?.message) return parsed.errors[0].message;
      if (parsed?.error || parsed?.message) return parsed.error || parsed.message;
    } catch {
      // Ignore non-JSON bodyText
    }
  }
  return err?.message || fallback;
}
