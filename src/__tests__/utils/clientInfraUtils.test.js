import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { playErrorTone, playSuccessTone, playWarningTone } from '@/utils/audioFeedback';
import {
  EXPERIMENTAL_FEATURES_STORAGE_KEY,
  getExperimentalFeaturesEnabled,
  setExperimentalFeaturesEnabled,
  subscribeExperimentalFeatures,
} from '@/utils/experimentalFeatures';
import {
  THEME_VALUES,
  THEME_COOKIE_NAME,
  isValidTheme,
  getSystemTheme,
  resolveTheme,
  applyTheme,
  createSystemThemeListener,
  getThemeFromCookie,
  setThemeCookie,
  getInitialTheme,
  generateColorScale,
  hexToHsl,
  createThemeScript,
} from '@/utils/theme';
import performanceMonitor, {
  startTimer,
  endTimer,
  measureAsync,
  trackDataLoading,
  trackRealTimeEvent,
  getMetrics,
  getPerformanceReport,
  resetMetrics,
  setThreshold,
} from '@/utils/performance';
import { createDebugger, toggleDebugPanel } from '@/utils/debug';
import { DebugPanel } from '@/utils/debugPanel';
import { getDebugPanelStatus, cleanupDebugPanels } from '@/utils/debugPanelStatus';

vi.mock('@/apollo-client', () => ({
  clearApolloCache: vi.fn().mockResolvedValue(undefined),
  resetApolloCache: vi.fn().mockResolvedValue(undefined),
}));

import { clearApolloCache, resetApolloCache } from '@/apollo-client';
import { clearAllCaches, resetAndRefetch, clearISOCache } from '@/utils/cache-manager';

describe('utils/audioFeedback', () => {
  afterEach(() => {
    delete window.AudioContext;
    vi.restoreAllMocks();
  });

  it('plays error, success, and warning tones using shared AudioContext and resumes when suspended', () => {
    const start = vi.fn();
    const stop = vi.fn();
    const setValueAtTime = vi.fn();
    const linearRampToValueAtTime = vi.fn();
    const resume = vi.fn().mockResolvedValue(undefined);

    const mockCtx = {
      state: 'suspended',
      currentTime: 1,
      destination: {},
      resume,
      createOscillator: vi.fn(() => ({
        connect: vi.fn(),
        frequency: { setValueAtTime },
        type: '',
        start,
        stop,
      })),
      createGain: vi.fn(() => ({
        connect: vi.fn(),
        gain: { setValueAtTime, linearRampToValueAtTime },
      })),
    };
    const AudioContextSpy = vi.fn(function () { return mockCtx; });
    window.AudioContext = AudioContextSpy;

    playErrorTone();
    playSuccessTone();
    playWarningTone();

    expect(AudioContextSpy).toHaveBeenCalledTimes(1);
    expect(resume).toHaveBeenCalled();
    expect(start).toHaveBeenCalledTimes(3);
    expect(stop).toHaveBeenCalledTimes(3);
  });

  it('silently ignores missing or throwing AudioContext', () => {
    delete window.AudioContext;
    expect(() => playErrorTone()).not.toThrow();
  });
});

describe('utils/experimentalFeatures', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('reads, persists, and notifies subscribers on same-tab and storage events', () => {
    expect(getExperimentalFeaturesEnabled()).toBe(false);

    const cb = vi.fn();
    const unsubscribe = subscribeExperimentalFeatures(cb);

    expect(setExperimentalFeaturesEnabled(true)).toBe(true);
    expect(getExperimentalFeaturesEnabled()).toBe(true);
    expect(cb).toHaveBeenCalledWith(true);

    // Cross-tab storage event
    window.dispatchEvent(
      new StorageEvent('storage', { key: EXPERIMENTAL_FEATURES_STORAGE_KEY, newValue: 'false' }),
    );
    expect(cb).toHaveBeenCalledWith(false);

    // Unrelated storage key is ignored
    cb.mockClear();
    window.dispatchEvent(new StorageEvent('storage', { key: 'other_key', newValue: 'true' }));
    expect(cb).not.toHaveBeenCalled();

    unsubscribe();
    setExperimentalFeaturesEnabled(false);
    expect(cb).not.toHaveBeenCalled();
  });
});

describe('utils/theme', () => {
  beforeEach(() => {
    document.documentElement.className = '';
    document.documentElement.removeAttribute('data-theme');
    document.cookie = `${THEME_COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  it('validates, resolves, applies themes to DOM, and manages theme cookies', () => {
    expect(THEME_VALUES).toEqual(['light', 'dark', 'system']);
    expect(isValidTheme('dark')).toBe(true);
    expect(isValidTheme('neon')).toBe(false);

    expect(getSystemTheme()).toBe('dark');
    expect(resolveTheme('system')).toBe('dark');
    expect(resolveTheme('light')).toBe('light');

    applyTheme('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();

    applyTheme('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    expect(getThemeFromCookie('foo=bar; infinibay-theme=dark')).toBe('dark');
    expect(getThemeFromCookie('infinibay-theme=invalid')).toBeNull();
    expect(getInitialTheme('')).toBe('system');
    expect(getInitialTheme('infinibay-theme=light')).toBe('light');

    setThemeCookie('dark');
    expect(getThemeFromCookie()).toBe('dark');

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    setThemeCookie('bad');
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });

  it('subscribes to system theme changes, computes HSL color scale, and builds init script', () => {
    let listener;
    const removeEventListener = vi.fn();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn((_, fn) => { listener = fn; }),
      removeEventListener,
    });
    const cb = vi.fn();
    const cleanup = createSystemThemeListener(cb);
    listener({ matches: true });
    expect(cb).toHaveBeenCalledWith('dark');
    cleanup();
    expect(removeEventListener).toHaveBeenCalled();

    expect(hexToHsl('#ffffff')).toEqual({ h: 0, s: 0, l: 100 });
    expect(hexToHsl('#ff0000')).toEqual({ h: 0, s: 100, l: 50 });
    expect(hexToHsl('#00ff00')).toEqual({ h: 120, s: 100, l: 50 });
    expect(hexToHsl('#0000ff')).toEqual({ h: 240, s: 100, l: 50 });

    const scale = generateColorScale('#3b82f6');
    expect(Object.keys(scale)).toHaveLength(10);
    expect(scale[500]).toMatch(/^hsl\(/);

    expect(createThemeScript()).toContain(THEME_COOKIE_NAME);
  });
});

describe('utils/performance', () => {
  beforeEach(() => {
    resetMetrics();
  });

  it('tracks timers, async measurements, data loading, realtime events, thresholds, and reports', async () => {
    expect(endTimer('missing')).toBeNull();
    startTimer('op1');
    const dur = endTimer('op1');
    expect(typeof dur).toBe('number');
    expect(getMetrics('op1').count).toBe(1);

    const res = await measureAsync('asyncOk', async () => 42);
    expect(res).toBe(42);
    expect(getMetrics('asyncOk').count).toBe(1);

    await expect(measureAsync('asyncFail', async () => { throw new Error('boom'); })).rejects.toThrow('boom');
    expect(getMetrics('asyncFail').count).toBe(1);

    setThreshold('dataLoad:vms', 50);
    trackDataLoading('vms', 100, 200, false);
    expect(getMetrics('dataLoad:vms').average).toBe(100);
    expect(getMetrics('dataLoad:vms:errors').count).toBe(1);

    trackRealTimeEvent('vm:update', 15);
    expect(getMetrics('realTime:vm:update').average).toBe(15);

    // Keeps at most 100 values
    for (let i = 0; i < 105; i++) {
      performanceMonitor.recordMetric('burst', i);
    }
    expect(getMetrics('burst').values).toHaveLength(100);
    expect(getMetrics('burst').count).toBe(105);

    const report = getPerformanceReport();
    expect(report.summary.totalMetrics).toBeGreaterThan(0);
    expect(report.details['dataLoad:total']).toBeDefined();
  });
});

describe('utils/cache-manager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('clears Apollo cache and matching localStorage keys without touching auth keys', async () => {
    window.localStorage.setItem('apollo-cache-persist', '1');
    window.localStorage.setItem('graphql_meta', '2');
    window.localStorage.setItem('token', 'keep-me');

    expect(await clearAllCaches()).toBe(true);
    expect(clearApolloCache).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem('apollo-cache-persist')).toBeNull();
    expect(window.localStorage.getItem('graphql_meta')).toBeNull();
    expect(window.localStorage.getItem('token')).toBe('keep-me');

    clearApolloCache.mockRejectedValueOnce(new Error('fail'));
    expect(await clearAllCaches()).toBe(false);
  });

  it('resets and refetches Apollo cache and evicts ISO cache fields', async () => {
    expect(await resetAndRefetch()).toBe(true);
    expect(resetApolloCache).toHaveBeenCalledTimes(1);

    resetApolloCache.mockRejectedValueOnce(new Error('fail'));
    expect(await resetAndRefetch()).toBe(false);

    const fakeClient = { cache: { evict: vi.fn(), gc: vi.fn() } };
    expect(await clearISOCache(fakeClient)).toBe(true);
    expect(fakeClient.cache.evict).toHaveBeenCalledTimes(5);
    expect(fakeClient.cache.gc).toHaveBeenCalledTimes(1);
    expect(await clearISOCache(null)).toBe(false);
  });
});

describe('utils/debug, debugPanel, and debugPanelStatus', () => {
  beforeEach(() => {
    window.localStorage.clear();
    cleanupDebugPanels();
  });

  afterEach(() => {
    cleanupDebugPanels();
    vi.restoreAllMocks();
  });

  it('matches exact, wildcard, and catch-all DEBUG namespaces and emits console logs', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const dbg = createDebugger('frontend:realtime:redux');
    expect(dbg.isEnabled()).toBe(false);
    dbg.log('sub', 'ignored');
    expect(logSpy).not.toHaveBeenCalled();

    window.localStorage.setItem('DEBUG', 'frontend:realtime:*');
    expect(dbg.isEnabled()).toBe(true);
    dbg.info('sub', 'hello');
    dbg.warn('sub', 'warn');
    dbg.error('sub', 'err');
    dbg.success('sub', 'ok');
    expect(logSpy).toHaveBeenCalledTimes(4);

    window.localStorage.setItem('DEBUG', '*');
    expect(dbg.isEnabled()).toBe(true);
  });

  it('renders DebugPanel, filters logs by search/namespace/level, toggles controls, and cleans up', () => {
    const panel = new DebugPanel();
    expect(document.querySelectorAll('#infinibay-debug-panel')).toHaveLength(1);
    // Singleton guard
    expect(new DebugPanel()).toBe(panel);

    panel.addLog({ timestamp: '00:00:01', namespace: 'frontend:vm:state', level: 'info', args: ['VM started', { id: 1 }], color: '#4ECDC4' });
    panel.addLog({ timestamp: '00:00:02', namespace: 'frontend:auth:login', level: 'error', args: ['Bad creds'], color: '#FF6B6B' });

    expect(panel.getFilteredLogs()).toHaveLength(2);
    expect(panel.escapeHtml('<script>x</script>')).toBe('&lt;script&gt;x&lt;/script&gt;');

    // Filter by namespace
    panel.toggleNamespaceSelection('frontend:vm');
    expect(panel.getFilteredLogs()).toHaveLength(1);
    panel.collapseAllNamespaces();
    expect(panel.getFilteredLogs()).toHaveLength(2);
    panel.expandAllNamespaces();
    expect(panel.selectedNamespaces.has('frontend')).toBe(true);

    // Search filter
    panel.searchInput.value = 'creds';
    panel.filterLogs();
    expect(panel.getFilteredLogs()).toHaveLength(1);
    panel.searchInput.value = '';
    panel.filterLogs();

    // UI toggles
    panel.toggleSidebar();
    expect(panel.sidebar.classList.contains('hidden')).toBe(true);
    panel.toggleMinimize();
    expect(panel.container.classList.contains('debug-panel-minimized')).toBe(true);
    panel.hide();
    expect(panel.isVisible).toBe(false);
    panel.show();
    expect(panel.isVisible).toBe(true);

    // Clear logs
    panel.clearLogs();
    expect(panel.logs).toHaveLength(0);

    // Status & cleanup
    const statusBefore = getDebugPanelStatus();
    expect(statusBefore.panelsInDOM).toBe(1);
    expect(statusBefore.instance).toBe(true);

    const statusAfter = cleanupDebugPanels();
    expect(statusAfter.panelsInDOM).toBe(0);
    expect(statusAfter.instance).toBe(false);

    // toggleDebugPanel flips DEBUG=ui
    toggleDebugPanel();
    expect(window.localStorage.getItem('DEBUG')).toContain('ui');
    toggleDebugPanel();
    expect(window.localStorage.getItem('DEBUG')).not.toContain('ui');
  });
});
