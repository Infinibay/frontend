import { describe, it, expect } from 'vitest';
import {
  getDefaultConfigFor,
  normalizeDirection,
  isSystemRule,
  cleanRuleName,
  formatFriendlyPort,
  parseCidr,
  formatCidr,
  getPostureSummary,
  getLaneDefaults,
  shapeRules,
  findShadowingRule,
  computeSmartPriority,
} from '@/app/departments/[name]/components/security/firewallUiHelpers';
import {
  MANUAL_PRESETS,
  SCHEDULE_PRESETS,
  accentBg,
  accentBorder,
  accentText,
  formatBytes,
  formatDuration,
  formatDate,
  hasActiveBackup,
  matchPreset,
} from '@/app/departments/[name]/desktops/[id]/components/backups/helpers';
import {
  getSortedMachines,
  filterMachinesByDepartment,
} from '@/app/departments/[name]/utils/machine-utils';

describe('departments/security/firewallUiHelpers', () => {
  it('normalizes directions, rule names, friendly ports, and CIDRs', () => {
    expect(getDefaultConfigFor('BLOCK_ALL')).toBe('allow_outbound');
    expect(getDefaultConfigFor('ALLOW_ALL')).toBe('none');

    expect(normalizeDirection('ingress')).toBe('IN');
    expect(normalizeDirection('egress')).toBe('OUT');
    expect(normalizeDirection('both')).toBe('INOUT');

    expect(isSystemRule({ isSystemGenerated: true })).toBe(true);
    expect(isSystemRule({ name: 'Allow DNS (System)' })).toBe(true);
    expect(isSystemRule({ name: 'Custom SSH' })).toBe(false);
    expect(cleanRuleName('Allow DNS (System)')).toBe('Allow DNS');
    expect(cleanRuleName('')).toBe('—');

    expect(formatFriendlyPort('*')).toBe('All ports');
    expect(formatFriendlyPort('443')).toBe('443 (HTTPS)');
    expect(formatFriendlyPort('8443')).toBe('8443');

    expect(parseCidr('')).toEqual({ ip: null, mask: null, valid: true });
    expect(parseCidr('0.0.0.0/0')).toEqual({ ip: null, mask: null, valid: true });
    expect(parseCidr('10.0.0.5')).toEqual({ ip: '10.0.0.5', mask: '32', valid: true });
    expect(parseCidr('10.0.0.0/24')).toEqual({ ip: '10.0.0.0', mask: '24', valid: true });
    expect(parseCidr('2001:db8::1/64')).toEqual({ ip: '2001:db8::1', mask: '64', valid: true });
    expect(parseCidr('999.1.1.1/24').valid).toBe(false);
    expect(parseCidr('10.0.0.1/40').valid).toBe(false);
    expect(parseCidr('10.0.0.1/24/8').valid).toBe(false);

    expect(formatCidr('0.0.0.0', '0')).toBe('Anywhere');
    expect(formatCidr('10.0.0.0', '24')).toBe('10.0.0.0/24');
    expect(formatCidr('10.0.0.1', null)).toBe('10.0.0.1');
  });

  it('computes posture summaries, lane defaults, rule shaping, shadowing detection, and smart priority', () => {
    expect(getPostureSummary('ALLOW_ALL', 'none')).toMatchObject({ status: 'Open', isOpenRisky: true });
    expect(getPostureSummary('ALLOW_ALL', 'block_ssh')).toMatchObject({ status: 'Open', isOpenRisky: true });
    expect(getPostureSummary('BLOCK_ALL', 'block_all')).toMatchObject({ status: 'Locked Down', isOpenRisky: false });
    expect(getPostureSummary('BLOCK_ALL', 'allow_internet')).toMatchObject({ status: 'Protected', badgeTone: 'success' });
    expect(getPostureSummary('BLOCK_ALL', 'allow_outbound')).toMatchObject({ status: 'Protected' });

    expect(getLaneDefaults('ALLOW_ALL', 'none')).toMatchObject({ incomingAllowed: true, outgoingAllowed: true });
    expect(getLaneDefaults('BLOCK_ALL', 'allow_outbound')).toMatchObject({ incomingAllowed: false, outgoingAllowed: true });
    expect(getLaneDefaults('BLOCK_ALL', 'allow_internet')).toMatchObject({ outgoingLabel: 'Web & DNS only' });
    expect(getLaneDefaults('BLOCK_ALL', 'block_all')).toMatchObject({ incomingAllowed: false, outgoingAllowed: false });

    const existing = [
      { id: 'r-allow-out', name: 'Allow All Outbound (System)', isSystemGenerated: true, action: 'ACCEPT', direction: 'OUT', protocol: 'all', priority: 100 },
      { id: 'r-est', name: 'Allow Established (System)', isSystemGenerated: true, action: 'ACCEPT', direction: 'INOUT', protocol: 'all', priority: 10 },
      { id: 'r-drop-http', name: 'Block HTTP', action: 'DROP', direction: 'OUT', protocol: 'tcp', dstPortStart: 80, dstPortEnd: 80, priority: 300 },
    ];
    const shaped = shapeRules(existing);
    expect(shaped[2].port).toBe('80');

    // r-drop-http (#300) is shadowed by r-allow-out (#100); Established system rule (#10) is ignored
    const shadow = findShadowingRule(shaped[2], shaped.sort((a, b) => a.priority - b.priority));
    expect(shadow).not.toBeNull();
    expect(shadow.byRule.id).toBe('r-allow-out');
    expect(shadow.suggestedPriority).toBe(90);

    // computeSmartPriority puts a new DROP OUT rule at #90 above #100
    const smart = computeSmartPriority({ action: 'DROP', direction: 'OUT', existingRules: existing });
    expect(smart.priority).toBe(90);
    expect(smart.blocker.id).toBe('r-allow-out');

    // Unshadowed rule gets default #200
    const smartIn = computeSmartPriority({ action: 'ACCEPT', direction: 'IN', existingRules: existing });
    expect(smartIn.priority).toBe(200);
    expect(smartIn.blocker).toBeNull();
  });
});

describe('desktops/backups/helpers & machine-utils', () => {
  it('formats backup bytes, durations, dates, accents, active status, and matches presets', () => {
    expect(accentBg('sky')).toContain('--harbor-info');
    expect(accentBorder('unknown')).toContain('--harbor-text');
    expect(accentText('purple')).toContain('--harbor-accent');

    expect(formatBytes(0)).toBe('—');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(formatBytes(20 * 1024 * 1024 * 1024)).toBe('20 GB');

    expect(formatDuration(0)).toBe('—');
    expect(formatDuration(45000)).toBe('45s');
    expect(formatDuration(120000)).toBe('2m');
    expect(formatDuration(125000)).toBe('2m 5s');

    expect(formatDate(null)).toBe('—');
    expect(formatDate('2026-06-01T12:00:00Z')).not.toBe('—');

    expect(hasActiveBackup([{ status: 'COMPLETED' }])).toBe(false);
    expect(hasActiveBackup([{ status: 'IN_PROGRESS' }])).toBe(true);
    expect(hasActiveBackup([{ status: 'PENDING' }])).toBe(true);

    expect(matchPreset(MANUAL_PRESETS, 'FULL', 'GZIP')).toBe('archive');
    expect(matchPreset(MANUAL_PRESETS, 'FULL', 'ZSTD')).toBe('full');
    // Skips disabled INCREMENTAL schedule preset and falls back to recommended nightly
    expect(matchPreset(SCHEDULE_PRESETS, 'INCREMENTAL', 'QCOW2')).toBe('nightly');
  });

  it('sorts machines by name/username and filters by department case-insensitively', () => {
    const machines = [
      { id: '1', name: 'Zulu', user: { firstName: 'Bob', lastName: 'A' }, department: { name: 'Engineering' } },
      { id: '2', name: 'Alpha', user: { email: 'alice@co.com' }, department: { name: 'Design' } },
      { id: '3', name: 'Mike', user: null, department: { name: 'engineering' } },
    ];

    expect(getSortedMachines([], 'name', 'asc')).toEqual([]);
    expect(getSortedMachines(machines, 'name', 'asc').map((m) => m.name)).toEqual(['Alpha', 'Mike', 'Zulu']);
    expect(getSortedMachines(machines, 'name', 'desc').map((m) => m.name)).toEqual(['Zulu', 'Mike', 'Alpha']);
    expect(getSortedMachines(machines, 'username', 'asc').map((m) => m.id)).toEqual(['3', '2', '1']);

    expect(filterMachinesByDepartment(machines, 'ENGINEERING')).toHaveLength(2);
    expect(filterMachinesByDepartment(null, 'eng')).toEqual([]);
  });
});
