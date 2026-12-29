import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  THEME_PRESETS,
  getPreset,
  deriveAccentTrio,
  isValidHex,
} from '@/lib/themePresets';
import {
  THEME_STUDIO_STORAGE_KEY,
  DEFAULT_DARK_THEME_ID,
  DEFAULT_LIGHT_THEME_ID,
  BUILTIN_THEMES,
  SHADOW_LEVELS,
  DENSITY_LEVELS,
  FONT_SIZE_OPTIONS,
  COLOR_FIELDS,
  hexToRgbTriplet,
  getDefaultThemeForMode,
  isValidCustomTheme,
  loadThemeStudioState,
  saveThemeStudioState,
  applyThemeTokensToDom,
} from '@/lib/themeSystem';

describe('lib/themePresets', () => {
  it('provides curated presets with valid hex accents and lookup by id', () => {
    expect(THEME_PRESETS.length).toBeGreaterThanOrEqual(8);
    for (const p of THEME_PRESETS) {
      expect(isValidHex(p.accent)).toBe(true);
      expect(isValidHex(p.accent2)).toBe(true);
      expect(isValidHex(p.accent3)).toBe(true);
      expect(getPreset(p.id)).toEqual(p);
    }
    expect(getPreset('nonexistent')).toBeNull();
  });

  it('validates 3-char and 6-char hex strings', () => {
    expect(isValidHex('#fff')).toBe(true);
    expect(isValidHex('#A855F7')).toBe(true);
    expect(isValidHex('#123456')).toBe(true);
    expect(isValidHex('A855F7')).toBe(false);
    expect(isValidHex('#12345')).toBe(false);
    expect(isValidHex('#GGGGGG')).toBe(false);
    expect(isValidHex(null)).toBe(false);
    expect(isValidHex(123)).toBe(false);
  });

  it('derives coherent accent trios from 6-char, 3-char, dark, and desaturated hex colors', () => {
    const trio = deriveAccentTrio('#A855F7');
    expect(trio.accent).toBe('#A855F7');
    expect(isValidHex(trio.accent2)).toBe(true);
    expect(isValidHex(trio.accent3)).toBe(true);
    expect(trio.accent2).not.toBe(trio.accent);
    expect(trio.accent3).not.toBe(trio.accent);

    // 3-char shorthand and dark/greyscale inputs (exercises lightness/saturation lift + achromatic path)
    const shortTrio = deriveAccentTrio('#0f0');
    expect(isValidHex(shortTrio.accent2)).toBe(true);

    const darkGrey = deriveAccentTrio('#111111');
    expect(isValidHex(darkGrey.accent2)).toBe(true);
    expect(darkGrey.accent2).not.toBe('#111111');

    // Exercises red/green/blue max channels in rgbToHsl
    expect(isValidHex(deriveAccentTrio('#ff2200').accent2)).toBe(true);
    expect(isValidHex(deriveAccentTrio('#00cc44').accent2)).toBe(true);
    expect(isValidHex(deriveAccentTrio('#1144ff').accent2)).toBe(true);
  });
});

describe('lib/themeSystem', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('style');
    delete document.documentElement.dataset.density;
  });

  it('exposes builtin dark and light themes and metadata', () => {
    expect(BUILTIN_THEMES.filter((t) => t.mode === 'dark').length).toBe(5);
    expect(BUILTIN_THEMES.filter((t) => t.mode === 'light').length).toBe(4);
    expect(SHADOW_LEVELS).toEqual(['none', 'subtle', 'elevated', 'deep']);
    expect(DENSITY_LEVELS).toEqual(['compact', 'comfortable', 'spacious']);
    expect(FONT_SIZE_OPTIONS).toEqual([13, 14, 15]);
    expect(COLOR_FIELDS).toHaveLength(10);

    expect(getDefaultThemeForMode('dark').id).toBe(DEFAULT_DARK_THEME_ID);
    expect(getDefaultThemeForMode('light').id).toBe(DEFAULT_LIGHT_THEME_ID);
  });

  it('converts hex colors (3-char, 6-char, whitespace, invalid) to RGB triplets', () => {
    expect(hexToRgbTriplet('#ffffff')).toBe('255 255 255');
    expect(hexToRgbTriplet('#000')).toBe('0 0 0');
    expect(hexToRgbTriplet(' #3b82f6 ')).toBe('59 130 246');
    expect(hexToRgbTriplet('#f0a')).toBe('255 0 170');
    expect(hexToRgbTriplet(null)).toBe('17 22 34');
    expect(hexToRgbTriplet('')).toBe('17 22 34');
    expect(hexToRgbTriplet('#zzzzzz')).toBe('17 22 34');
  });

  it('validates custom theme objects strictly', () => {
    expect(isValidCustomTheme(null)).toBe(false);
    expect(isValidCustomTheme({})).toBe(false);
    expect(isValidCustomTheme({ id: '', mode: 'dark', colors: {}, style: {} })).toBe(false);
    expect(isValidCustomTheme({ id: 'x', mode: 'sepia', colors: {}, style: {} })).toBe(false);
    expect(isValidCustomTheme({ id: 'x', mode: 'dark', colors: null, style: {} })).toBe(false);
    expect(isValidCustomTheme({ id: 'x', mode: 'dark', colors: {}, style: null })).toBe(false);
    expect(isValidCustomTheme({ id: 'x', mode: 'light', colors: {}, style: {} })).toBe(true);
  });

  it('loads defaults, persists valid custom themes, sanitizes corrupted entries, and handles storage errors', () => {
    expect(loadThemeStudioState()).toEqual({
      customThemes: [],
      darkThemeId: DEFAULT_DARK_THEME_ID,
      lightThemeId: DEFAULT_LIGHT_THEME_ID,
    });

    const custom = {
      id: 'custom-neon',
      name: 'Neon',
      mode: 'dark',
      builtIn: true, // loadThemeStudioState must coerce builtIn -> false
      colors: BUILTIN_THEMES[0].colors,
      style: BUILTIN_THEMES[0].style,
    };

    saveThemeStudioState({
      customThemes: [custom],
      darkThemeId: 'custom-neon',
      lightThemeId: 'light-warm-ivory',
    });

    const loaded = loadThemeStudioState();
    expect(loaded.darkThemeId).toBe('custom-neon');
    expect(loaded.lightThemeId).toBe('light-warm-ivory');
    expect(loaded.customThemes).toHaveLength(1);
    expect(loaded.customThemes[0].builtIn).toBe(false);

    // Unknown IDs fall back to defaults, invalid themes are dropped
    window.localStorage.setItem(
      THEME_STUDIO_STORAGE_KEY,
      JSON.stringify({
        customThemes: [{ bad: true }],
        darkThemeId: 'does-not-exist',
        lightThemeId: 'also-missing',
      }),
    );
    expect(loadThemeStudioState()).toEqual({
      customThemes: [],
      darkThemeId: DEFAULT_DARK_THEME_ID,
      lightThemeId: DEFAULT_LIGHT_THEME_ID,
    });

    // Invalid JSON falls back safely
    window.localStorage.setItem(THEME_STUDIO_STORAGE_KEY, '{not-json');
    expect(loadThemeStudioState().darkThemeId).toBe(DEFAULT_DARK_THEME_ID);

    // Storage write failure is swallowed safely
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    expect(() => saveThemeStudioState({ customThemes: [] })).not.toThrow();
    setItemSpy.mockRestore();
  });

  it('applies CSS custom properties, radius, shadow levels, font size, and density to documentElement', () => {
    expect(() => applyThemeTokensToDom(null)).not.toThrow();

    const darkTheme = BUILTIN_THEMES[0];
    applyThemeTokensToDom(darkTheme);
    const style = document.documentElement.style;
    expect(style.getPropertyValue('--harbor-accent')).toBe('59 130 246');
    expect(style.getPropertyValue('--harbor-bg')).toBe('17 22 34');
    expect(style.getPropertyValue('--harbor-radius-lg')).toBe('9px');
    expect(style.getPropertyValue('--harbor-radius-sm')).toBe('5px');
    expect(style.fontSize).toBe('14px');
    expect(document.documentElement.dataset.density).toBe('comfortable');

    // Light theme + all shadow levels + fallback shadow + small radius clamping
    const lightTheme = BUILTIN_THEMES.find((t) => t.mode === 'light');
    for (const shadow of ['none', 'subtle', 'elevated', 'deep', 'unknown']) {
      applyThemeTokensToDom({
        ...lightTheme,
        style: { radiusPx: 2, shadow, fontSizePx: 15, density: 'compact' },
      });
      expect(style.getPropertyValue('--harbor-radius-sm')).toBe('2px');
      expect(style.getPropertyValue('--harbor-radius-md')).toBe('3px');
      expect(style.fontSize).toBe('15px');
      expect(document.documentElement.dataset.density).toBe('compact');
      expect(style.getPropertyValue('--card-shadow')).toBeTruthy();
    }
  });
});
