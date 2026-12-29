import { describe, it, expect } from 'vitest';
import { FEATURE_FLAG_DEFAULTS } from '@/config/featureFlags';
import { ENTITY_TYPES, getEntityConfig } from '@/config/firewallEntityConfig';
import {
  SERVICE_PRESETS,
  getServicePreset,
  getServicePresetsByCategory,
  getServiceCategories,
} from '@/config/servicePresets';
import {
  FIREWALL_TEMPLATES,
  getFirewallTemplate,
  getFirewallTemplatesByCategory,
  getTemplateCategories,
  expandTemplateToRules,
  getTemplateSummary,
} from '@/config/firewallTemplates';

describe('config/featureFlags', () => {
  it('defaults storage flag to false (fail-safe)', () => {
    expect(FEATURE_FLAG_DEFAULTS).toEqual({ storage: false });
  });
});

describe('config/firewallEntityConfig', () => {
  it('returns distinct configurations for department and vm entities and falls back to department', () => {
    const dept = getEntityConfig(ENTITY_TYPES.DEPARTMENT);
    expect(dept.queryName).toBe('getDepartmentFirewallRules');
    expect(dept.idField).toBe('departmentId');
    expect(dept.showInheritedRules).toBe(false);
    expect(dept.infoBannerTitle).toBeTruthy();

    const vm = getEntityConfig(ENTITY_TYPES.VM);
    expect(vm.queryName).toBe('getVMFirewallRules');
    expect(vm.effectiveRulesQueryName).toBe('getEffectiveFirewallRules');
    expect(vm.idField).toBe('vmId');
    expect(vm.showInheritedRules).toBe(true);
    expect(vm.showEffectiveRules).toBe(true);
    expect(vm.infoBannerTitle).toBeNull();

    expect(getEntityConfig('unknown')).toEqual(dept);
  });
});

describe('config/servicePresets', () => {
  it('provides unique service presets and supports lookup by id and category', () => {
    const ids = SERVICE_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);

    expect(getServicePreset('https')?.rules[0].port).toBe(443);
    expect(getServicePreset('dns')?.rules).toHaveLength(2);
    expect(getServicePreset('ftp')?.rules[1].portRange).toEqual({ start: 20, end: 20 });
    expect(getServicePreset('missing')).toBeUndefined();

    const dbPresets = getServicePresetsByCategory('database');
    expect(dbPresets.map((p) => p.id)).toEqual(expect.arrayContaining(['mysql', 'postgresql', 'mongodb', 'redis']));

    const cats = getServiceCategories();
    const totalCount = cats.reduce((acc, c) => acc + c.count, 0);
    expect(totalCount).toBe(SERVICE_PRESETS.length);
    expect(cats.find((c) => c.id === 'web')?.label).toBe('Web');
  });
});

describe('config/firewallTemplates', () => {
  it('provides valid templates referencing existing service presets', () => {
    expect(FIREWALL_TEMPLATES.length).toBeGreaterThanOrEqual(6);
    for (const tpl of FIREWALL_TEMPLATES) {
      expect(getFirewallTemplate(tpl.id)).toEqual(tpl);
      for (const presetId of tpl.servicePresets) {
        expect(getServicePreset(presetId)).toBeDefined();
      }
    }
    expect(getFirewallTemplate('nonexistent')).toBeUndefined();
    expect(getFirewallTemplatesByCategory('server')).toHaveLength(2);

    const cats = getTemplateCategories();
    expect(cats.reduce((sum, c) => sum + c.count, 0)).toBe(FIREWALL_TEMPLATES.length);
  });

  it('expands templates into individual ACCEPT preset rules + custom rules and summarizes them', () => {
    const webSecure = getFirewallTemplate('web-server-secure');
    expect(webSecure).toBeDefined();
    const rules = expandTemplateToRules(webSecure);
    // https (1) + dns (2) + ssh (1) + 1 custom DROP port 80 = 5
    expect(rules).toHaveLength(5);
    expect(rules.filter((r) => r.action === 'ACCEPT')).toHaveLength(4);
    expect(rules.find((r) => r.action === 'DROP')?.dstPortStart).toBe(80);

    const summary = getTemplateSummary(webSecure);
    expect(summary.allowedServices).toEqual(['HTTPS (Secure Web)', 'DNS', 'SSH']);
    expect(summary.blockedPorts).toEqual([80]);
    expect(summary.totalRules).toBe(5);
  });

  it('handles unknown preset IDs and portRange rules in custom template expansion', () => {
    const custom = {
      id: 'custom-ftp',
      name: 'FTP',
      displayName: 'FTP',
      description: 'test',
      icon: '📁',
      category: 'server',
      servicePresets: ['ftp', 'does-not-exist'],
      priority: 250,
    };
    const rules = expandTemplateToRules(custom);
    expect(rules).toHaveLength(2);
    expect(rules[0]).toMatchObject({ dstPortStart: 21, dstPortEnd: 21, priority: 250 });
    expect(rules[1]).toMatchObject({ dstPortStart: 20, dstPortEnd: 20, priority: 250 });

    const summary = getTemplateSummary(custom);
    expect(summary.allowedServices).toEqual(['FTP']);
    expect(summary.blockedPorts).toEqual([]);
    expect(summary.totalRules).toBe(2);
  });
});
