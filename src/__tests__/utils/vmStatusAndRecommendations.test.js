import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  DB_VM_STATUSES,
  STATUS_CATEGORY,
  VM_ACTIONS,
  getStatusCategory,
  getStatusColor,
  getStatusBadgeColors,
  getStatusLabel,
  getAvailableActions,
  isActionAvailable,
  isTransitioning,
  isRunning,
  isInstalling,
  isReadyToUse,
  getDisplayLabel,
  getDisplayCategory,
  canStart,
  canStop,
} from '@/utils/vmStatus';
import {
  PRIORITY_LEVELS,
  CATEGORIES,
  URGENCY_BADGES,
  getRecommendationSubType,
  getRecommendationInfo,
  getRecommendationPriority,
  getRecommendationCategory,
  getRecommendationIcon,
  getUserFriendlyExplanation,
  requiresImmediateAction,
  getPriorityColors,
  isFallbackType,
  getCategoryInfo,
  extractRecommendationMetadata,
  getRebootUrgencyText,
} from '@/utils/recommendationTypeMapper';

describe('utils/vmStatus', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('maps every DB status and transitional/unknown status to categories, colors, labels, and actions', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(DB_VM_STATUSES).toContain('running');
    expect(DB_VM_STATUSES).toContain('building');
    expect(getStatusCategory(null)).toBe(STATUS_CATEGORY.OFF);
    expect(getStatusCategory('RUNNING')).toBe(STATUS_CATEGORY.ACTIVE);
    expect(getStatusCategory('building')).toBe(STATUS_CATEGORY.TRANSITIONAL);
    expect(getStatusCategory('creating')).toBe(STATUS_CATEGORY.TRANSITIONAL);
    expect(getStatusLabel('building')).toBe('Building...');
    expect(getAvailableActions('building')).toEqual([]);
    expect(isTransitioning('building')).toBe(true);
    expect(canStart('building')).toBe(false);
    expect(getStatusCategory('shutdown')).toBe(STATUS_CATEGORY.OFF);
    expect(getStatusCategory('paused')).toBe(STATUS_CATEGORY.SUSPENDED);
    expect(getStatusCategory('error')).toBe(STATUS_CATEGORY.ERROR);
    expect(getStatusCategory('updating_hardware')).toBe(STATUS_CATEGORY.TRANSITIONAL);
    expect(getStatusCategory('weird_status')).toBe(STATUS_CATEGORY.OFF);

    expect(getStatusColor('running')).toBe('bg-success');
    expect(getStatusColor('off')).toBe('bg-fg-subtle');
    expect(getStatusColor('suspended')).toBe('bg-warning');
    expect(getStatusColor('starting')).toContain('animate-pulse');
    expect(getStatusColor('error')).toBe('bg-danger');

    expect(getStatusBadgeColors('running')).toContain('text-success');
    expect(getStatusBadgeColors('suspended')).toContain('text-warning');
    expect(getStatusBadgeColors('starting')).toContain('text-info');
    expect(getStatusBadgeColors('error')).toContain('text-danger');
    expect(getStatusBadgeColors('off')).toContain('text-fg-muted');

    expect(getStatusLabel(null)).toBe('Unknown');
    expect(getStatusLabel('running')).toBe('Running');
    expect(getStatusLabel('inmigrate')).toBe('Migrating...');
    expect(getStatusLabel('custom_raw')).toBe('custom_raw');

    expect(getAvailableActions('running')).toEqual([
      VM_ACTIONS.CONNECT,
      VM_ACTIONS.PAUSE,
      VM_ACTIONS.STOP,
      VM_ACTIONS.RESET,
    ]);
    expect(getAvailableActions('off')).toEqual([VM_ACTIONS.START, VM_ACTIONS.DELETE]);
    expect(getAvailableActions('suspended')).toEqual([VM_ACTIONS.RESUME, VM_ACTIONS.STOP]);
    expect(getAvailableActions('starting')).toEqual([]);
    expect(getAvailableActions('error')).toEqual([VM_ACTIONS.START, VM_ACTIONS.DELETE]);

    expect(isActionAvailable('running', VM_ACTIONS.CONNECT)).toBe(true);
    expect(isActionAvailable('off', VM_ACTIONS.CONNECT)).toBe(false);
    expect(isTransitioning('starting')).toBe(true);
    expect(isRunning('running')).toBe(true);
    expect(canStart('off')).toBe(true);
    expect(canStart('error')).toBe(true);
    expect(canStart('running')).toBe(false);
    expect(canStop('running')).toBe(true);
    expect(canStop('suspended')).toBe(true);
    expect(canStop('off')).toBe(false);
  });

  it('handles orthogonal setupComplete flag for installing vs ready-to-use desktops', () => {
    expect(isInstalling('running', false)).toBe(true);
    expect(isInstalling('running', true)).toBe(false);
    expect(isReadyToUse('running', true)).toBe(true);
    expect(isReadyToUse('running', false)).toBe(false);

    expect(getDisplayLabel('running', false)).toBe('Installing...');
    expect(getDisplayLabel('running', true)).toBe('Running');
    expect(getDisplayCategory('running', false)).toBe(STATUS_CATEGORY.TRANSITIONAL);
    expect(getDisplayCategory('running', true)).toBe(STATUS_CATEGORY.ACTIVE);
  });
});

describe('utils/recommendationTypeMapper', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves static, dynamic, alias, subType, and fallback recommendation info', () => {
    expect(URGENCY_BADGES.IMMEDIATE.tone).toBe('danger');
    expect(getRecommendationPriority('DEFENDER_DISABLED')).toBe(PRIORITY_LEVELS.CRITICAL);
    expect(requiresImmediateAction('DEFENDER_DISABLED')).toBe(true);
    expect(requiresImmediateAction('OTHER')).toBe(false);
    expect(getRecommendationCategory('DISK_SPACE_LOW')).toBe(CATEGORIES.STORAGE);
    expect(getRecommendationIcon('HIGH_CPU_APP')).toBeDefined();
    expect(typeof getUserFriendlyExplanation('OS_UPDATE_AVAILABLE')).toBe('string');
    expect(isFallbackType('DEFENDER_DISABLED')).toBe(false);
    expect(isFallbackType('TOTALLY_UNKNOWN')).toBe(true);

    // Fallback type still resolves safely
    const fb = getRecommendationInfo('CUSTOM_NEW_TYPE');
    expect(fb.label).toBe('CUSTOM_NEW_TYPE');
    expect(fb.priority).toBe(PRIORITY_LEVELS.LOW);

    // Priority & Category colors
    expect(getPriorityColors('critical').text).toBe('text-danger');
    expect(getPriorityColors('unknown').text).toBe('text-info');
    expect(getCategoryInfo('security').label).toBe('Security');
    expect(getCategoryInfo('missing').label).toBe('General');
  });

  it('extracts metadata, urgency badges, savings summaries, data previews, and affected counts for all types', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(extractRecommendationMetadata(null)).toBeNull();
    expect(extractRecommendationMetadata({ type: 'OTHER', data: '{invalid-json' })).toBeNull();
    expect(getRecommendationSubType({ data: '{invalid' })).toBeNull();

    // OS_UPDATE_AVAILABLE with >= 7 reboot days -> CRITICAL & IMMEDIATE
    const osRec = {
      type: 'SYSTEM_UPDATE_AVAILABLE',
      data: JSON.stringify({ rebootPendingDays: 9, totalUpdates: 5, criticalCount: 2 }),
    };
    const osInfo = getRecommendationInfo('SYSTEM_UPDATE_AVAILABLE', osRec);
    expect(osInfo.priority).toBe(PRIORITY_LEVELS.CRITICAL);
    expect(osInfo.urgencyBadge).toBe('IMMEDIATE');
    expect(osInfo.dataPreview).toBe('Reboot pending 9 days');
    expect(osInfo.affectedCount).toBe(5);
    expect(osInfo.userFriendlyExplanation).toContain('URGENT');

    // OS_UPDATE_AVAILABLE with 4 reboot days -> HIGH & URGENT
    const osRec4 = { type: 'OS_UPDATE_AVAILABLE', data: { rebootPendingDays: 4 } };
    expect(getRecommendationInfo('OS_UPDATE_AVAILABLE', osRec4).urgencyBadge).toBe('URGENT');

    // APP_UPDATE_AVAILABLE with security updates
    const appRec = { type: 'APP_UPDATE_AVAILABLE', data: { security_updates: 3, total_updates: 7 } };
    const appInfo = getRecommendationInfo('APP_UPDATE_AVAILABLE', appRec);
    expect(appInfo.priority).toBe(PRIORITY_LEVELS.HIGH);
    expect(appInfo.urgencyBadge).toBe('URGENT');
    expect(appInfo.affectedCount).toBe(7);

    // DEFENDER_THREAT
    const defRec = { type: 'DEFENDER_THREAT', data: { active_threats: 2, quarantined_threats: 1 } };
    const defInfo = getRecommendationInfo('DEFENDER_THREAT', defRec);
    expect(defInfo.urgencyBadge).toBe('IMMEDIATE');
    expect(defInfo.affectedCount).toBe(3);
    expect(defInfo.userFriendlyExplanation).toContain('3 threat(s)');

    // PORT_BLOCKED (array and legacy single port)
    const portRec = { type: 'PORT_BLOCKED', data: { ports: [{ port: 8080, protocol: 'tcp', processName: 'node' }] } };
    const portInfo = getRecommendationInfo('PORT_BLOCKED', portRec);
    expect(portInfo.urgencyBadge).toBe('SOON');
    expect(portInfo.dataPreview).toBe('Port 8080 blocked');
    expect(portInfo.userFriendlyExplanation).toContain('node');

    const legacyPortMeta = extractRecommendationMetadata({
      type: 'PORT_BLOCKED',
      data: { port: 3306, protocol: 'tcp' },
    });
    expect(legacyPortMeta.blockedPorts).toHaveLength(1);

    // OVER_PROVISIONED & UNDER_PROVISIONED
    const overInfo = getRecommendationInfo('OVER_PROVISIONED', {
      type: 'OVER_PROVISIONED',
      data: { allocatedGB: 16, recommendedGB: 8, allocatedCores: 8, recommendedCores: 4 },
    });
    expect(overInfo.savingsSummary).toBe('Reclaim 8 GB RAM · 4 vCPU');
    expect(overInfo.userFriendlyExplanation).toContain('16 GB to 8 GB');

    const underInfo = getRecommendationInfo('UNDER_PROVISIONED', {
      type: 'UNDER_PROVISIONED',
      data: { allocatedGB: 4, recommendedGB: 16, allocatedCores: 2, recommendedCores: 4 },
    });
    expect(underInfo.savingsSummary).toBe('Scale RAM 4 GB → 16 GB');

    // SubTypes: UNUSED_APPLICATION, IDLE_VM, GPU_VRAM_OPTIMIZATION
    const unusedInfo = getRecommendationInfo('OTHER', {
      type: 'OTHER',
      data: { subType: 'UNUSED_APPLICATION', unusedApps: ['a', 'b'], totalSizeMB: 2048 },
    });
    expect(unusedInfo.effectiveType).toBe('UNUSED_APPLICATION');
    expect(unusedInfo.savingsSummary).toBe('2 unused apps · 2 GB');
    expect(unusedInfo.affectedCount).toBe(2);

    const idleInfo = getRecommendationInfo('OTHER', {
      type: 'OTHER',
      data: { subType: 'IDLE_VM', idleMinutes: 180, allocatedGB: 12 },
    });
    expect(idleInfo.savingsSummary).toBe('Idle 3h · Suspend to save 12 GB RAM');

    const vramInfo = getRecommendationInfo('OTHER', {
      type: 'OTHER',
      data: { subType: 'GPU_VRAM_OPTIMIZATION', currentVramMB: 8192, recommendedVramMB: 4096 },
    });
    expect(vramInfo.savingsSummary).toBe('Reclaim 4 GB VRAM');

    // DISK_SPACE_LOW & HIGH_CPU_APP
    const diskInfo = getRecommendationInfo('DISK_SPACE_LOW', {
      type: 'DISK_SPACE_LOW',
      data: { freeSpaceGB: 4, reclaimableDiskGB: 15 },
    });
    expect(diskInfo.savingsSummary).toBe('Clean up ~15 GB');

    const cpuMeta = extractRecommendationMetadata({
      type: 'HIGH_CPU_APP',
      data: { topProcesses: [{ pid: 99, processName: 'blender', cpu: 98 }] },
    });
    expect(cpuMeta.topProcess.name).toBe('blender');

    // Reboot urgency helper
    expect(getRebootUrgencyText(10)).toBe('urgent - pending 10 days');
    expect(getRebootUrgencyText(4)).toBe('attention required - pending 4 days');
    expect(getRebootUrgencyText(1)).toBe('pending 1 day(s)');
    expect(getRebootUrgencyText(0)).toBe('');
  });
});
