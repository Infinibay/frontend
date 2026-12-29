import { describe, it, expect } from 'vitest';
import {
  getActionInfo,
  getDirectionInfo,
  getProtocolInfo,
  getPortLabel,
  getCommonServiceName,
  getPriorityLabel,
  getPriorityFromLabel,
  formatIpRange,
  validateFirewallRule,
  detectRuleConflicts,
  groupRulesByOrigin,
  calculateSecurityScore,
  sortRulesByPriority,
  filterRulesBySearch,
} from '@/utils/firewallHelpers';

const baseRule = (overrides = {}) => ({
  id: 'r1',
  name: 'Allow HTTPS',
  action: 'ACCEPT',
  direction: 'IN',
  priority: 400,
  protocol: 'tcp',
  dstPortStart: 443,
  dstPortEnd: 443,
  ...overrides,
});

describe('utils/firewallHelpers', () => {
  it('formats actions, directions, protocols, ports, priorities, and IP ranges', () => {
    expect(getActionInfo('ACCEPT').label).toBe('Allow');
    expect(getActionInfo('DROP').label).toBe('Block (Silent)');
    expect(getActionInfo('REJECT').label).toBe('Block (Notify)');
    expect(getActionInfo('UNKNOWN' as any).label).toBe('Block (Silent)');

    expect(getDirectionInfo('IN').label).toBe('Incoming');
    expect(getDirectionInfo('OUT').label).toBe('Outgoing');
    expect(getDirectionInfo('INOUT').label).toBe('Both Directions');
    expect(getDirectionInfo('BAD' as any).label).toBe('Incoming');

    expect(getProtocolInfo('TCP').label).toBe('TCP');
    expect(getProtocolInfo('udp').label).toBe('UDP');
    expect(getProtocolInfo('icmp').label).toBe('ICMP');
    expect(getProtocolInfo('all').label).toBe('All Protocols');
    expect(getProtocolInfo('gre')).toEqual({ label: 'GRE', description: 'Protocol: gre' });

    expect(getPortLabel()).toBe('Any Port');
    expect(getPortLabel(443, 443)).toBe('HTTPS (443)');
    expect(getPortLabel(22)).toBe('SSH/SFTP (22)');
    expect(getPortLabel(9999, 9999)).toBe('Port 9999');
    expect(getPortLabel(8000, 8080)).toBe('Ports 8000-8080');
    expect(getCommonServiceName(5432)).toBe('PostgreSQL');
    expect(getCommonServiceName(12345)).toBeNull();

    expect(getPriorityLabel(100).label).toBe('HIGH');
    expect(getPriorityLabel(450).label).toBe('MEDIUM');
    expect(getPriorityLabel(800).label).toBe('LOW');
    expect(getPriorityFromLabel('HIGH')).toBe(200);
    expect(getPriorityFromLabel('MEDIUM')).toBe(500);
    expect(getPriorityFromLabel('LOW')).toBe(800);

    expect(formatIpRange()).toBe('Any IP');
    expect(formatIpRange('10.0.0.1')).toBe('10.0.0.1');
    expect(formatIpRange('10.0.0.1', '255.255.255.255')).toBe('10.0.0.1');
    expect(formatIpRange('10.0.0.0', '255.255.255.0')).toBe('10.0.0.0/255.255.255.0');
  });

  it('validates firewall rules for required fields, ranges, ports, and IPv4 addresses', () => {
    expect(validateFirewallRule(baseRule()).isValid).toBe(true);

    const empty = validateFirewallRule({});
    expect(empty.isValid).toBe(false);
    expect(empty.errors.map((e) => e.field)).toEqual(
      expect.arrayContaining(['name', 'action', 'direction', 'priority', 'protocol']),
    );

    const badRanges = validateFirewallRule(
      baseRule({
        priority: 1500,
        dstPortStart: 70000,
        dstPortEnd: 80,
        srcPortStart: -1,
        srcPortEnd: -5,
        srcIpAddr: '999.0.0.1',
        dstIpAddr: 'not-an-ip',
      }),
    );
    expect(badRanges.isValid).toBe(false);
    expect(badRanges.errors.map((e) => e.field)).toEqual(
      expect.arrayContaining(['priority', 'dstPortStart', 'dstPortEnd', 'srcPortStart', 'srcPortEnd', 'srcIpAddr', 'dstIpAddr']),
    );

    const validIps = validateFirewallRule(baseRule({ srcIpAddr: '192.168.1.10', dstIpAddr: '10.0.0.1' }));
    expect(validIps.isValid).toBe(true);
  });

  it('detects DUPLICATE, CONTRADICTORY, and PORT_OVERLAP conflicts', () => {
    const existing = [
      baseRule({ id: 'e1', name: 'Web Range', action: 'ACCEPT', dstPortStart: 8000, dstPortEnd: 8100 }),
    ];

    // Exact duplicate
    const dup = detectRuleConflicts(
      baseRule({ action: 'ACCEPT', dstPortStart: 8000, dstPortEnd: 8100 }),
      existing,
    );
    expect(dup.some((c) => c.type === 'DUPLICATE')).toBe(true);

    // Exact contradictory + overlap
    const contra = detectRuleConflicts(
      baseRule({ action: 'DROP', dstPortStart: 8000, dstPortEnd: 8100 }),
      existing,
    );
    expect(contra.some((c) => c.type === 'CONTRADICTORY')).toBe(true);
    expect(contra.some((c) => c.type === 'PORT_OVERLAP')).toBe(true);

    // Partial port range overlap only
    const overlap = detectRuleConflicts(
      baseRule({ action: 'REJECT', dstPortStart: 8050, dstPortEnd: 8200 }),
      existing,
    );
    expect(overlap.map((c) => c.type)).toEqual(['PORT_OVERLAP']);

    // Non-overlapping port -> no conflict
    const clean = detectRuleConflicts(
      baseRule({ action: 'DROP', dstPortStart: 9000, dstPortEnd: 9000 }),
      existing,
    );
    expect(clean).toEqual([]);
  });

  it('groups rules by origin, calculates security scores, sorts, and filters by search', () => {
    const deptRule = baseRule({ id: 'd1', name: 'Dept DNS' });
    const vmRule = baseRule({ id: 'v1', name: 'VM App' });
    const overrideRule = baseRule({ id: 'v2', name: 'VM Override', overridesDept: true });

    const grouped = groupRulesByOrigin([deptRule, vmRule, overrideRule], [vmRule, overrideRule], [deptRule]);
    expect(grouped.fromDepartment).toEqual([deptRule]);
    expect(grouped.fromVM).toEqual([vmRule]);
    expect(grouped.overrides).toEqual([overrideRule]);

    // Security score scenarios
    expect(calculateSecurityScore([])).toMatchObject({ score: 0, level: 'UNCONFIGURED' });

    const allowAllRisk = calculateSecurityScore([
      baseRule({ action: 'ACCEPT', protocol: 'all', direction: 'IN', dstPortStart: 3389 }),
    ]);
    expect(allowAllRisk.level).toBe('UNCONFIGURED'); // 50 - 40 - 10 = 0
    expect(allowAllRisk.issues).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Allow all'),
        expect.stringContaining('RDP'),
      ]),
    );

    const outboundOnly = calculateSecurityScore([
      baseRule({ direction: 'OUT', action: 'ACCEPT' }),
    ]);
    expect(outboundOnly.score).toBe(30);
    expect(outboundOnly.level).toBe('AT_RISK');

    const secureSet = [
      baseRule({ id: '1', action: 'DROP', direction: 'IN', dstPortStart: 23 }),
      baseRule({ id: '2', action: 'ACCEPT', direction: 'IN', dstPortStart: 443 }),
      baseRule({ id: '3', action: 'ACCEPT', direction: 'OUT', dstPortStart: 53 }),
      baseRule({ id: '4', action: 'REJECT', direction: 'IN', dstPortStart: 80 }),
      baseRule({ id: '5', action: 'ACCEPT', direction: 'IN', dstPortStart: 22 }),
    ];
    const secureScore = calculateSecurityScore(secureSet);
    expect(secureScore).toEqual({ score: 75, level: 'SECURE', issues: [] });

    // Sort & search
    const sorted = sortRulesByPriority([
      baseRule({ id: 'a', priority: 600 }),
      baseRule({ id: 'b', priority: 100 }),
      baseRule({ id: 'c', priority: 300 }),
    ]);
    expect(sorted.map((r) => r.id)).toEqual(['b', 'c', 'a']);

    const searchable = [
      baseRule({ id: '1', name: 'Allow SSH', protocol: 'tcp', dstPortStart: 22, description: 'Admin access' }),
      baseRule({ id: '2', name: 'Block ICMP', protocol: 'icmp', action: 'DROP', dstPortStart: undefined }),
    ];
    expect(filterRulesBySearch(searchable, '   ')).toHaveLength(2);
    expect(filterRulesBySearch(searchable, 'admin')).toHaveLength(1);
    expect(filterRulesBySearch(searchable, '22')).toHaveLength(1);
    expect(filterRulesBySearch(searchable, 'drop')).toHaveLength(1);
    expect(filterRulesBySearch(searchable, 'icmp')).toHaveLength(1);
  });
});
