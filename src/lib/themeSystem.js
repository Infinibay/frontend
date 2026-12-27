/**
 * Deep IDE-style Theme System for Infinibay Studio UI.
 *
 * Provides 5 Dark + 4 Light read-only built-in presets, independent active
 * theme slots for Dark & Light modes, full 10-token color palette + geometry
 * (radius, shadow depth, base font size, density) customization for cloned
 * themes, and DOM CSS custom-property application on top of @infinibay/harbor.
 */

export const THEME_STUDIO_STORAGE_KEY = 'infinibay:theme-studio:v1';
export const DEFAULT_DARK_THEME_ID = 'dark-midnight-slate';
export const DEFAULT_LIGHT_THEME_ID = 'light-daylight-studio';

export const SHADOW_LEVELS = ['none', 'subtle', 'elevated', 'deep'];
export const DENSITY_LEVELS = ['compact', 'comfortable', 'spacious'];
export const FONT_SIZE_OPTIONS = [13, 14, 15];

export const COLOR_FIELDS = [
  { key: 'canvasBg', label: 'Canvas Background', hint: 'Main page backdrop' },
  { key: 'sidebarBg', label: 'Sidebar & Header', hint: 'Navigation rail & top bar' },
  { key: 'cardBg', label: 'Card Surface', hint: 'Elevated cards & modals' },
  { key: 'inputBg', label: 'Recessed / Inputs', hint: 'Fields, chips & inner wells' },
  { key: 'border', label: 'Border Color', hint: 'Dividers & card outlines' },
  { key: 'text', label: 'Primary Text', hint: 'Headings & key values' },
  { key: 'textMuted', label: 'Secondary Text', hint: 'Descriptions & labels' },
  { key: 'accent', label: 'Primary Accent', hint: 'Buttons, active states' },
  { key: 'accent2', label: 'Secondary Accent', hint: 'Info & highlights' },
  { key: 'accent3', label: 'Tertiary Accent', hint: 'Success & positive cues' },
];

export const BUILTIN_THEMES = [
  // DARK THEMES — Multiple depth levels like an IDE
  {
    id: 'dark-midnight-slate',
    name: 'Midnight Slate',
    description: 'Balanced studio dark with lifted slate cards and crisp Royal Cobalt accents.',
    mode: 'dark',
    builtIn: true,
    colors: {
      canvasBg: '#111622',
      sidebarBg: '#151b29',
      cardBg: '#1b2234',
      inputBg: '#141a28',
      border: '#323f59',
      text: '#f4f7fc',
      textMuted: '#a2b2ca',
      accent: '#3b82f6',
      accent2: '#0ea5e9',
      accent3: '#10b981',
    },
    style: { radiusPx: 9, shadow: 'elevated', fontSizePx: 14, density: 'comfortable' },
  },
  {
    id: 'dark-nordic-dusk',
    name: 'Nordic Dusk',
    description: 'Soft arctic blue-grey canvas for long low-fatigue operator sessions.',
    mode: 'dark',
    builtIn: true,
    colors: {
      canvasBg: '#1d2330',
      sidebarBg: '#222938',
      cardBg: '#283042',
      inputBg: '#202736',
      border: '#3b4760',
      text: '#eceff4',
      textMuted: '#a5b1c5',
      accent: '#5e9cff',
      accent2: '#88c0d0',
      accent3: '#a3be8c',
    },
    style: { radiusPx: 9, shadow: 'elevated', fontSizePx: 14, density: 'comfortable' },
  },
  {
    id: 'dark-obsidian-deep',
    name: 'Obsidian Deep',
    description: 'High-contrast OLED-friendly deep dark with razor-sharp card edges.',
    mode: 'dark',
    builtIn: true,
    colors: {
      canvasBg: '#090c13',
      sidebarBg: '#0e131e',
      cardBg: '#141b2a',
      inputBg: '#0d111b',
      border: '#273248',
      text: '#f8fafc',
      textMuted: '#94a3b8',
      accent: '#38bdf8',
      accent2: '#3b82f6',
      accent3: '#10b981',
    },
    style: { radiusPx: 8, shadow: 'deep', fontSizePx: 14, density: 'comfortable' },
  },
  {
    id: 'dark-graphite-forest',
    name: 'Graphite Forest',
    description: 'Neutral matte graphite paired with calm emerald highlights.',
    mode: 'dark',
    builtIn: true,
    colors: {
      canvasBg: '#14181a',
      sidebarBg: '#181e21',
      cardBg: '#1f262a',
      inputBg: '#171c1f',
      border: '#323e44',
      text: '#f1f5f4',
      textMuted: '#9aaea9',
      accent: '#10b981',
      accent2: '#14b8a6',
      accent3: '#3b82f6',
    },
    style: { radiusPx: 8, shadow: 'elevated', fontSizePx: 14, density: 'comfortable' },
  },
  {
    id: 'dark-warm-charcoal',
    name: 'Warm Charcoal',
    description: 'Subtle warm tungsten-gray dark theme with amber accents.',
    mode: 'dark',
    builtIn: true,
    colors: {
      canvasBg: '#181615',
      sidebarBg: '#1e1b19',
      cardBg: '#25211e',
      inputBg: '#1c1917',
      border: '#3d3631',
      text: '#faf6f2',
      textMuted: '#b5a89d',
      accent: '#f59e0b',
      accent2: '#ea580c',
      accent3: '#10b981',
    },
    style: { radiusPx: 9, shadow: 'elevated', fontSizePx: 14, density: 'comfortable' },
  },

  // LIGHT THEMES — Multiple brightness & warmth levels
  {
    id: 'light-daylight-studio',
    name: 'Daylight Studio',
    description: 'Cool architectural stone backdrop so crisp white cards physically pop.',
    mode: 'light',
    builtIn: true,
    colors: {
      canvasBg: '#e7ecf3',
      sidebarBg: '#f8fafc',
      cardBg: '#ffffff',
      inputBg: '#f3f6fa',
      border: '#cbd5e1',
      text: '#0f172a',
      textMuted: '#475569',
      accent: '#2563eb',
      accent2: '#0284c7',
      accent3: '#059669',
    },
    style: { radiusPx: 9, shadow: 'elevated', fontSizePx: 14, density: 'comfortable' },
  },
  {
    id: 'light-crisp-paper',
    name: 'Crisp Paper',
    description: 'Airy bright white workspace with ultra-clean hairline contrast.',
    mode: 'light',
    builtIn: true,
    colors: {
      canvasBg: '#f4f6f9',
      sidebarBg: '#ffffff',
      cardBg: '#ffffff',
      inputBg: '#f8fafc',
      border: '#dbe2ec',
      text: '#0f172a',
      textMuted: '#526075',
      accent: '#0284c7',
      accent2: '#2563eb',
      accent3: '#10b981',
    },
    style: { radiusPx: 8, shadow: 'subtle', fontSizePx: 14, density: 'comfortable' },
  },
  {
    id: 'light-warm-ivory',
    name: 'Warm Ivory',
    description: 'Eye-friendly warm paper tone with rich terracotta accents.',
    mode: 'light',
    builtIn: true,
    colors: {
      canvasBg: '#efeae2',
      sidebarBg: '#f9f6f0',
      cardBg: '#fffdfa',
      inputBg: '#f5f1ea',
      border: '#d6cdc0',
      text: '#1c1917',
      textMuted: '#57534e',
      accent: '#d97706',
      accent2: '#ea580c',
      accent3: '#059669',
    },
    style: { radiusPx: 10, shadow: 'elevated', fontSizePx: 14, density: 'comfortable' },
  },
  {
    id: 'light-slate-mist',
    name: 'Slate Mist',
    description: 'Medium-cool silver backdrop that eliminates screen glare in bright rooms.',
    mode: 'light',
    builtIn: true,
    colors: {
      canvasBg: '#dce3ed',
      sidebarBg: '#edf1f7',
      cardBg: '#f8fafc',
      inputBg: '#eef2f7',
      border: '#b8c4d6',
      text: '#0f172a',
      textMuted: '#3f4e63',
      accent: '#059669',
      accent2: '#0d9488',
      accent3: '#2563eb',
    },
    style: { radiusPx: 8, shadow: 'elevated', fontSizePx: 14, density: 'comfortable' },
  },
];

export function hexToRgbTriplet(hex) {
  if (!hex || typeof hex !== 'string') return '17 22 34';
  const clean = hex.replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '17 22 34';
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r} ${g} ${b}`;
}

export function getDefaultThemeForMode(mode) {
  const id = mode === 'light' ? DEFAULT_LIGHT_THEME_ID : DEFAULT_DARK_THEME_ID;
  return BUILTIN_THEMES.find((t) => t.id === id) || BUILTIN_THEMES[0];
}

export function isValidCustomTheme(item) {
  if (!item || typeof item !== 'object') return false;
  if (typeof item.id !== 'string' || !item.id) return false;
  if (item.mode !== 'dark' && item.mode !== 'light') return false;
  if (!item.colors || typeof item.colors !== 'object') return false;
  if (!item.style || typeof item.style !== 'object') return false;
  return true;
}

export function loadThemeStudioState() {
  const fallback = {
    customThemes: [],
    darkThemeId: DEFAULT_DARK_THEME_ID,
    lightThemeId: DEFAULT_LIGHT_THEME_ID,
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(THEME_STUDIO_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const customThemes = Array.isArray(parsed?.customThemes)
      ? parsed.customThemes.filter(isValidCustomTheme).map((t) => ({ ...t, builtIn: false }))
      : [];
    const allIds = new Set([...BUILTIN_THEMES, ...customThemes].map((t) => t.id));
    return {
      customThemes,
      darkThemeId:
        typeof parsed?.darkThemeId === 'string' && allIds.has(parsed.darkThemeId)
          ? parsed.darkThemeId
          : DEFAULT_DARK_THEME_ID,
      lightThemeId:
        typeof parsed?.lightThemeId === 'string' && allIds.has(parsed.lightThemeId)
          ? parsed.lightThemeId
          : DEFAULT_LIGHT_THEME_ID,
    };
  } catch {
    return fallback;
  }
}

export function saveThemeStudioState(state) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      THEME_STUDIO_STORAGE_KEY,
      JSON.stringify({
        customThemes: state.customThemes || [],
        darkThemeId: state.darkThemeId || DEFAULT_DARK_THEME_ID,
        lightThemeId: state.lightThemeId || DEFAULT_LIGHT_THEME_ID,
      }),
    );
  } catch {
    // Ignore storage quota or private-browsing write errors.
  }
}

export function applyThemeTokensToDom(theme) {
  if (typeof document === 'undefined' || !theme) return;
  const root = document.documentElement;
  const isDark = theme.mode === 'dark';

  const bgRgb = hexToRgbTriplet(theme.colors.canvasBg);
  const cardRgb = hexToRgbTriplet(theme.colors.cardBg);
  const inputRgb = hexToRgbTriplet(theme.colors.inputBg);
  const borderRgb = hexToRgbTriplet(theme.colors.border);
  const textRgb = hexToRgbTriplet(theme.colors.text);
  const mutedRgb = hexToRgbTriplet(theme.colors.textMuted);
  const accentRgb = hexToRgbTriplet(theme.colors.accent);
  const accent2Rgb = hexToRgbTriplet(theme.colors.accent2);
  const accent3Rgb = hexToRgbTriplet(theme.colors.accent3);

  root.style.setProperty('--harbor-accent', accentRgb);
  root.style.setProperty('--harbor-accent-2', accent2Rgb);
  root.style.setProperty('--harbor-accent-3', accent3Rgb);
  root.style.setProperty('--harbor-brand', accentRgb);
  root.style.setProperty('--harbor-brand-fg', '255 255 255');

  root.style.setProperty('--harbor-bg', bgRgb);
  root.style.setProperty('--harbor-bg-elev-1', inputRgb);
  root.style.setProperty('--harbor-bg-elev-2', cardRgb);
  root.style.setProperty('--harbor-bg-elev-3', borderRgb);
  root.style.setProperty('--harbor-surface-sunken', theme.colors.canvasBg);
  root.style.setProperty('--harbor-surface-panel', theme.colors.sidebarBg);
  root.style.setProperty('--harbor-surface-panel-muted', theme.colors.inputBg);
  root.style.setProperty('--harbor-surface-raised', theme.colors.cardBg);
  root.style.setProperty(
    '--harbor-surface-toolbar',
    `rgb(${hexToRgbTriplet(theme.colors.sidebarBg)} / 0.94)`,
  );
  root.style.setProperty('--harbor-overlay-surface', theme.colors.cardBg);

  root.style.setProperty('--harbor-border', borderRgb);
  root.style.setProperty('--harbor-border-subtle', `rgb(${borderRgb} / ${isDark ? 0.42 : 0.55})`);
  root.style.setProperty('--harbor-border-default', `rgb(${borderRgb} / ${isDark ? 0.65 : 0.85})`);
  root.style.setProperty('--harbor-border-strong', `rgb(${borderRgb} / 1)`);

  const mixRgbTriplet = (a, b, ratio) => {
    const pa = a.split(/\s+/).map(Number);
    const pb = b.split(/\s+/).map(Number);
    if (pa.length !== 3 || pb.length !== 3) return a;
    return pa
      .map((v, i) => Math.round(v * (1 - ratio) + pb[i] * ratio))
      .join(' ');
  };
  const subtleRgb = mixRgbTriplet(mutedRgb, inputRgb, 0.35);

  root.style.setProperty('--harbor-text', textRgb);
  root.style.setProperty('--harbor-text-muted', mutedRgb);
  root.style.setProperty('--harbor-text-subtle', subtleRgb);
  root.style.setProperty('--harbor-field-placeholder', `rgb(${subtleRgb} / 0.8)`);

  // Radius tokens
  const r = Number.isFinite(theme.style?.radiusPx) ? theme.style.radiusPx : 9;
  root.style.setProperty('--harbor-radius-sm', `${Math.max(2, r - 4)}px`);
  root.style.setProperty('--harbor-radius-md', `${Math.max(3, r - 2)}px`);
  root.style.setProperty('--harbor-radius-lg', `${r}px`);
  root.style.setProperty('--harbor-radius-xl', `${r + 2}px`);
  root.style.setProperty('--harbor-radius-2xl', `${r + 4}px`);

  // Shadow depth
  const shadowMap = {
    none: {
      base: 'none',
      hover: `0 0 0 1px rgb(${accentRgb} / 0.35)`,
    },
    subtle: {
      base: isDark
        ? '0 1px 3px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.05)'
        : '0 1px 3px rgba(15,23,42,0.08)',
      hover: isDark
        ? '0 4px 12px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08)'
        : '0 4px 14px rgba(15,23,42,0.12)',
    },
    elevated: {
      base: isDark
        ? '0 2px 6px rgba(0,0,0,0.45), 0 12px 28px -12px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.08)'
        : '0 1px 2px rgba(15,23,42,0.07), 0 8px 24px -8px rgba(15,23,42,0.13), 0 2px 6px -2px rgba(15,23,42,0.05)',
      hover: isDark
        ? `0 6px 16px rgba(0,0,0,0.55), 0 20px 40px -14px rgba(0,0,0,0.75), inset 0 1px 0 rgb(${accentRgb} / 0.35)`
        : `0 4px 10px rgba(15,23,42,0.09), 0 18px 34px -10px rgba(15,23,42,0.18), 0 0 0 1px rgb(${accentRgb} / 0.2)`,
    },
    deep: {
      base: isDark
        ? '0 4px 12px rgba(0,0,0,0.65), 0 20px 44px -12px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.1)'
        : '0 4px 12px rgba(15,23,42,0.1), 0 18px 38px -10px rgba(15,23,42,0.2)',
      hover: isDark
        ? `0 8px 22px rgba(0,0,0,0.75), 0 28px 54px -14px rgba(0,0,0,0.9), inset 0 1px 0 rgb(${accentRgb} / 0.45)`
        : `0 8px 20px rgba(15,23,42,0.13), 0 24px 46px -12px rgba(15,23,42,0.24), 0 0 0 1px rgb(${accentRgb} / 0.28)`,
    },
  };

  const shadowKey = shadowMap[theme.style?.shadow] ? theme.style.shadow : 'elevated';
  root.style.setProperty('--card-shadow', shadowMap[shadowKey].base);
  root.style.setProperty('--card-shadow-hover', shadowMap[shadowKey].hover);

  // Font scale & density
  const fontSizePx = Number.isFinite(theme.style?.fontSizePx) ? theme.style.fontSizePx : 14;
  root.style.fontSize = `${fontSizePx}px`;
  root.dataset.density = theme.style?.density || 'comfortable';
}
