import { describe, it, expect } from 'vitest';
import { PermissionScope } from '@/gql/graphql';
import {
  formatWhen,
  roleLabel,
  humanizeVerb,
  grantedCount,
  resourceMatches,
  verbMatches,
  buildEffectiveGrants,
} from '@/app/policies/_components/policy-helpers';
import {
  isPersistentPool,
  typeLabel,
  healthLabel,
  healthDot,
  computePoolSlots,
} from '@/app/pools/_components/pool-helpers';
import {
  monacoLanguage,
  fileExtensionForShell,
  snapshotForm,
  parseScriptYaml,
  serializeScriptYaml,
  validateScriptForm,
  filterResolvedMetadataErrors,
} from '@/app/scripts/[id]/scriptEditorHelpers';

describe('app/policies/_components/policy-helpers', () => {
  const registry = {
    resources: [
      { key: 'vm', label: 'Desktops', verbs: ['read', 'start', 'delete'] },
      { key: 'firewall', label: 'Firewall', verbs: ['read', 'edit'] },
    ],
    groups: [
      { key: 'network_ops', members: ['firewall:manage'] },
    ],
  };

  it('expands direct, manage, group, and wildcard grants keeping strongest scope and direct source precedence', () => {
    expect(buildEffectiveGrants(null, registry).size).toBe(0);

    // Wildcard + direct override
    const adminGrants = buildEffectiveGrants(
      {
        permissions: [
          { permission: '*', scope: PermissionScope.Department },
          { permission: 'vm:read', scope: PermissionScope.Any },
        ],
      },
      registry,
    );
    expect(adminGrants.get('vm:read')).toEqual({ scope: PermissionScope.Any, source: 'direct' });
    expect(adminGrants.get('vm:delete')).toEqual({ scope: PermissionScope.Department, source: 'wildcard' });

    // Group + manage expansion
    const netGrants = buildEffectiveGrants(
      {
        permissions: [
          { permission: 'network_ops', scope: PermissionScope.Any },
          { permission: 'vm:manage', scope: PermissionScope.Own },
        ],
      },
      registry,
    );
    expect(netGrants.get('firewall:edit')).toEqual({ scope: PermissionScope.Any, source: 'group' });
    expect(netGrants.get('vm:start')).toEqual({ scope: PermissionScope.Own, source: 'manage' });
    expect(grantedCount(registry.resources[0], netGrants)).toEqual({ granted: 3, total: 3 });
  });

  it('formats roles, verbs, timestamps, and search matchers', () => {
    expect(formatWhen(null)).toBe('—');
    expect(formatWhen('2026-06-01T00:00:00Z')).not.toBe('—');
    expect(roleLabel('SUPER_ADMIN')).toBe('Super admin');
    expect(roleLabel('ADMIN')).toBe('Admin');
    expect(roleLabel('USER')).toBe('User');
    expect(humanizeVerb('manageExecutions')).toBe('Manage Executions');

    expect(resourceMatches(registry.resources[0], '')).toBe(true);
    expect(resourceMatches(registry.resources[0], 'desktop')).toBe(true);
    expect(resourceMatches(registry.resources[0], 'delete')).toBe(true);
    expect(resourceMatches(registry.resources[0], 'billing')).toBe(false);
    expect(verbMatches('joinDomain', 'join domain')).toBe(true);
    expect(verbMatches('joinDomain', 'delete')).toBe(false);
  });
});

describe('app/pools/_components/pool-helpers', () => {
  it('identifies pool types, health labels/dots, and computes assigned/ready/running slots excluding archived VMs', () => {
    expect(isPersistentPool('persistent')).toBe(true);
    expect(isPersistentPool('NON_PERSISTENT')).toBe(false);
    expect(typeLabel('PERSISTENT')).toBe('Persistent');
    expect(typeLabel('NON_PERSISTENT')).toBe('Non-persistent');

    expect(healthLabel({ draining: true, currentSize: 2, sizeMin: 2 })).toContain('Paused');
    expect(healthDot({ draining: true })).toBe('warning');
    expect(healthLabel({ draining: false, currentSize: 1, sizeMin: 3 })).toContain('Scaling up (1/3');
    expect(healthDot({ draining: false, currentSize: 1, sizeMin: 3 })).toBe('degraded');
    expect(healthLabel({ draining: false, currentSize: 3, sizeMin: 3 })).toContain('Healthy');
    expect(healthDot({ draining: false, currentSize: 3, sizeMin: 3 })).toBe('online');

    const slots = computePoolSlots(
      { id: 'p1', currentSize: 4 },
      [
        { id: 'v1', poolId: 'p1', status: 'running', userId: 'u1' },
        { id: 'v2', poolId: 'p1', status: 'running', user: { email: 'a@b.com' } },
        { id: 'v3', poolId: 'p1', status: 'off' },
        { id: 'v4', poolId: 'p1', status: 'archived', userId: 'u9' }, // ignored
        { id: 'v5', poolId: 'other', status: 'running', userId: 'u2' }, // ignored
      ],
    );
    expect(slots).toMatchObject({ assigned: 2, ready: 2, totalActive: 4, running: 2 });
    expect(slots.poolVms).toHaveLength(3);
  });
});

describe('app/scripts/[id]/scriptEditorHelpers', () => {
  it('maps monaco languages, extensions, parses/serializes multi-OS YAML, validates, and filters resolved errors', () => {
    expect(monacoLanguage('powershell')).toBe('powershell');
    expect(monacoLanguage('bash')).toBe('shell');
    expect(monacoLanguage('cmd')).toBe('bat');
    expect(monacoLanguage('unknown')).toBe('powershell');

    expect(fileExtensionForShell('powershell')).toBe('ps1');
    expect(fileExtensionForShell('cmd')).toBe('bat');
    expect(fileExtensionForShell('bash')).toBe('sh');

    const parsed = parseScriptYaml(
      'name: Cleanup\ndescription: Cleans tmp\nos:\n  - linux\ninputs:\n  - name: force\n    label: Force\n    type: checkbox\nscript: rm -rf /tmp/foo\n',
      { isDuplicate: true, fileName: 'ubuntu-clean.sh', tags: ['tweak'] },
    );
    expect(parsed.scriptName).toBe('Cleanup (Copy)');
    expect(parsed.compatibleOses).toEqual(['ubuntu']);
    expect(parsed.scriptInputs[0].type).toBe('boolean');
    expect(parsed.kind).toBe('tweak');
    expect(parsed.scriptsByOs.ubuntu).toBe('rm -rf /tmp/foo');

    const yamlOut = serializeScriptYaml({
      originalYamlData: { customKey: 'keep' },
      scriptName: 'Multi OS',
      scriptDescription: 'Desc',
      category: 'Security',
      kind: 'maintenance',
      safeRisk: false,
      scriptInputs: [{ name: 'target', label: 'Target', type: 'text' }],
      compatibleOses: ['windows11', 'ubuntu'],
      scriptsByOs: { windows11: 'Write-Host hi', ubuntu: 'echo hi' },
      activeOsTab: 'ubuntu',
    });
    expect(yamlOut).toContain('customKey: keep');
    expect(yamlOut).toContain('shell: bash');
    expect(yamlOut).toContain('risk: moderate');

    expect(snapshotForm({ scriptName: 'a' })).toContain('"scriptName":"a"');

    const errs = validateScriptForm({
      scriptName: '   ',
      compatibleOses: ['ubuntu'],
      scriptsByOs: { ubuntu: '' },
      scriptInputs: [
        { name: '', label: '' },
        { name: 'dup', label: 'A' },
        { name: 'dup', label: 'B' },
      ],
    });
    expect(errs.map((e) => e.message)).toEqual(
      expect.arrayContaining([
        'Script name is required',
        'Script content cannot be empty',
        'Input #1: name is required',
        'Input #1: label is required',
        'Duplicate input name: "dup"',
      ]),
    );

    const remaining = filterResolvedMetadataErrors(errs, {
      scriptName: 'Fixed',
      compatibleOses: ['ubuntu'],
      scriptsByOs: { ubuntu: 'echo ok' },
    });
    expect(remaining.some((e) => e.message === 'Script name is required')).toBe(false);
    expect(remaining.some((e) => e.message === 'Script content cannot be empty')).toBe(false);
  });
});
