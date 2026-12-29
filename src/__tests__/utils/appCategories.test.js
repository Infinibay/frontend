import { describe, it, expect } from 'vitest';
import {
  APP_CATEGORY_VALUES,
  APP_CATEGORIES,
  APP_CATEGORY_OPTIONS,
  deriveAppCategory,
  groupAppsByCategory,
  filterAppsByCategory,
  getCategoryStats,
  getCategoryInfo,
  getAllCategories,
  getCategoryIcon,
  getCategoryLabel,
  getCategoryDescription,
  getCategoryColor,
} from '@/utils/app-categories';

describe('utils/app-categories', () => {
  it('derives categories using precedence: overrides -> keyword scan -> GENERAL', () => {
    expect(deriveAppCategory(null)).toBe('GENERAL');
    expect(deriveAppCategory({})).toBe('GENERAL');
    // Overrides (including accents & case normalization)
    expect(deriveAppCategory({ name: 'Slack' })).toBe('COMUNICACION');
    expect(deriveAppCategory({ name: '  Visual Studio Code  ' })).toBe('DESARROLLO');
    expect(deriveAppCategory({ name: 'Steam' })).toBe('JUEGOS');
    expect(deriveAppCategory({ name: 'Chrome' })).toBe('NAVEGADORES');
    expect(deriveAppCategory({ name: 'Blender' })).toBe('MULTIMEDIA');
    expect(deriveAppCategory({ name: 'Notion' })).toBe('PRODUCTIVIDAD');
    expect(deriveAppCategory({ name: '7-Zip' })).toBe('UTILIDADES');

    // Keyword scan on name + description with word-boundary matching
    expect(deriveAppCategory({ name: 'MyApp', description: 'A Python IDE for devs' })).toBe('DESARROLLO');
    expect(deriveAppCategory({ name: 'CustomApp', description: 'Fast web browser engine' })).toBe('NAVEGADORES');
    expect(deriveAppCategory({ name: 'SoundBox', description: 'Open source audio editor' })).toBe('MULTIMEDIA');
    expect(deriveAppCategory({ name: 'Comunicación Pro', description: 'Herramienta de mensajería' })).toBe('COMUNICACION');
    expect(deriveAppCategory({ name: 'SafeBox', description: 'Password manager tool' })).toBe('UTILIDADES');

    // Word boundary prevents false positives (e.g. 'rapid' should not match 'api' or 'ide')
    expect(deriveAppCategory({ name: 'RapidBox', description: 'Considerate widget' })).toBe('GENERAL');
  });

  it('groups, filters, and computes stats across apps', () => {
    const apps = [
      { name: 'Slack' },
      { name: 'Chrome' },
      { name: 'VSCode' },
      { name: 'UnknownWidget' },
    ];

    expect(groupAppsByCategory(null)).toEqual({});
    const grouped = groupAppsByCategory(apps);
    expect(grouped.COMUNICACION).toHaveLength(1);
    expect(grouped.NAVEGADORES).toHaveLength(1);
    expect(grouped.DESARROLLO).toHaveLength(1);
    expect(grouped.GENERAL).toHaveLength(1);

    expect(filterAppsByCategory(null, 'DESARROLLO')).toEqual([]);
    expect(filterAppsByCategory(apps, '')).toEqual(apps);
    expect(filterAppsByCategory(apps, 'desarrollo')).toEqual([{ name: 'VSCode' }]);
    expect(filterAppsByCategory(apps, 'unknown-cat')).toEqual([{ name: 'UnknownWidget' }]);

    expect(getCategoryStats(null)).toEqual({});
    const emptyStats = getCategoryStats([]);
    expect(emptyStats.GENERAL).toEqual({ count: 0, percentage: 0 });

    const stats = getCategoryStats(apps);
    expect(stats.DESARROLLO).toEqual({ count: 1, percentage: '25.0' });
    expect(stats.JUEGOS).toEqual({ count: 0, percentage: '0.0' });
  });

  it('exposes UI metadata helpers and falls back to GENERAL', () => {
    expect(APP_CATEGORY_OPTIONS).toHaveLength(APP_CATEGORY_VALUES.length);
    expect(getAllCategories()).toHaveLength(APP_CATEGORY_VALUES.length);
    expect(getCategoryInfo('desarrollo')).toBe(APP_CATEGORIES.DESARROLLO);
    expect(getCategoryInfo('nonexistent')).toBe(APP_CATEGORIES.GENERAL);
    expect(getCategoryInfo(null)).toBe(APP_CATEGORIES.GENERAL);

    expect(getCategoryLabel('NAVEGADORES')).toBe('Browsers');
    expect(getCategoryDescription('JUEGOS')).toContain('Games');
    expect(getCategoryColor('JUEGOS')).toBe('text-danger');
    expect(getCategoryIcon('DESARROLLO')).toBe(APP_CATEGORIES.DESARROLLO.icon);
  });
});
