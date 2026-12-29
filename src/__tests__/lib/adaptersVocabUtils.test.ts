import { describe, it, expect } from 'vitest';
import {
  machineToDesktop,
  templateToBlueprint,
  machinesToDesktops,
  templatesToBlueprints,
} from '@/lib/adapters';
import { TERMS } from '@/lib/vocab';
import { cn } from '@/lib/utils';

describe('lib/adapters', () => {
  it('machineToDesktop attaches displayName while preserving all fields and returning null for nullish input', () => {
    expect(machineToDesktop(null)).toBeNull();
    expect(machineToDesktop(undefined)).toBeNull();

    const raw = { id: 'm1', name: 'Workstation-01', status: 'RUNNING', cores: 8 };
    const desktop = machineToDesktop(raw);
    expect(desktop).toEqual({ ...raw, displayName: 'Workstation-01' });
    expect(desktop).not.toBe(raw);
    // Idempotent
    expect(machineToDesktop(desktop)).toEqual(desktop);
  });

  it('templateToBlueprint attaches displayName while preserving all fields and returning null for nullish input', () => {
    expect(templateToBlueprint(null)).toBeNull();
    expect(templateToBlueprint(undefined)).toBeNull();

    const tpl = { id: 't1', name: 'Ubuntu Dev', cores: 4, ram: 8192, storage: 64 };
    const bp = templateToBlueprint(tpl);
    expect(bp).toEqual({ ...tpl, displayName: 'Ubuntu Dev' });
    expect(bp).not.toBe(tpl);
  });

  it('machinesToDesktops and templatesToBlueprints map arrays and default nullish inputs to empty arrays', () => {
    expect(machinesToDesktops(null)).toEqual([]);
    expect(machinesToDesktops(undefined)).toEqual([]);
    expect(machinesToDesktops([{ id: '1', name: 'A' }, { id: '2', name: 'B' }])).toEqual([
      { id: '1', name: 'A', displayName: 'A' },
      { id: '2', name: 'B', displayName: 'B' },
    ]);

    expect(templatesToBlueprints(null)).toEqual([]);
    expect(templatesToBlueprints(undefined)).toEqual([]);
    expect(templatesToBlueprints([{ id: 't1', name: 'BP1' }])).toEqual([
      { id: 't1', name: 'BP1', displayName: 'BP1' },
    ]);
  });
});

describe('lib/vocab', () => {
  it('exposes official VDI vocabulary with singular, plural, and article forms', () => {
    expect(TERMS.desktop).toEqual({ singular: 'Desktop', plural: 'Desktops', article: 'a' });
    expect(TERMS.blueprint).toEqual({ singular: 'Blueprint', plural: 'Blueprints', article: 'a' });
    expect(TERMS.operator.article).toBe('an');
    expect(TERMS.event.article).toBe('an');
    expect(TERMS.application.article).toBe('an');
    expect(Object.keys(TERMS)).toEqual([
      'department',
      'desktop',
      'blueprint',
      'host',
      'user',
      'operator',
      'event',
      'application',
      'script',
    ]);
  });
});

describe('lib/utils', () => {
  it('merges conditional and conflicting Tailwind classes via clsx + tailwind-merge', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
    expect(cn('text-sm', false && 'hidden', ['font-medium', null, undefined])).toBe('text-sm font-medium');
    expect(cn({ 'bg-red-500': true, 'bg-blue-500': false })).toBe('bg-red-500');
  });
});
