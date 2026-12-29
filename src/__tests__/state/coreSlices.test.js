import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { REHYDRATE } from 'redux-persist';

const { authMock } = vi.hoisted(() => ({
  authMock: {
    fetchCurrentUser: vi.fn(),
    login: vi.fn(),
    fetchAppSettings: vi.fn(),
    updateAppSettings: vi.fn(),
    fetchFeatureFlags: vi.fn(),
  },
}));

vi.mock('@/utils/auth', () => ({ default: authMock }));

import authReducer, {
  logout,
  setTokens,
  setSocketNamespace,
  restoreAuthFromStorage,
  realTimeCurrentUserUpdated,
  fetchCurrentUser,
  selectUser,
  selectIsLoggedIn,
} from '@/state/slices/auth';
import appSettingsReducer, {
  resetSettings,
  setThemePreference,
  setSizePreference,
  setAccentColor,
  setAccent2Color,
  setAccent3Color,
  setThemePreset,
  setBrandName,
  setLogoUrl,
  setDesktopsView,
  setDepartmentsView,
  clearErrors as clearAppSettingsErrors,
  fetchAppSettings,
  updateAppSettings,
  selectAppSettings,
  selectTheme,
  selectDesktopsView,
  selectDepartmentsView,
} from '@/state/slices/appSettings';
import backgroundTasksReducer, {
  taskUpserted,
  taskSeeded,
  taskFinished,
  taskDismissed,
  clearFinishedTasks,
  selectBackgroundTasks,
  selectRunningTaskCount,
} from '@/state/slices/backgroundTasks';
import featureFlagsReducer, {
  fetchFeatureFlags,
  selectFeatureFlags,
  selectFeatureFlagMeta,
  selectFeatureFlagsError,
} from '@/state/slices/featureFlags';
import firewallReducer, {
  realTimeDepartmentRuleChanged,
  realTimeVMRuleChanged,
} from '@/state/slices/firewall';
import headerReducer, {
  setHeader,
  updateHeaderActions,
  resetHeader,
  setHelpTooltip,
  selectHeaderTitle,
  selectHeaderActions,
  selectHeaderHelpTooltip,
  selectHeaderConfig,
} from '@/state/slices/header';

describe('state/slices/auth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('handles login validation, null user rejection, token rotation, realtime user update, restore, and logout', async () => {
    const store = configureStore({ reducer: { auth: authReducer } });

    // fetchCurrentUser with null payload must NOT flip isLoggedIn to true
    authMock.fetchCurrentUser.mockResolvedValueOnce(null);
    await store.dispatch(fetchCurrentUser());
    expect(selectIsLoggedIn(store.getState())).toBe(false);
    expect(store.getState().auth.error.fetchUser).toContain('no user returned');

    // Valid user flips isLoggedIn and generates fallback namespace
    authMock.fetchCurrentUser.mockResolvedValueOnce({ id: 'abc-123', email: 'a@b.com', firstName: 'Ada' });
    await store.dispatch(fetchCurrentUser());
    expect(selectIsLoggedIn(store.getState())).toBe(true);
    expect(selectUser(store.getState()).email).toBe('a@b.com');
    expect(store.getState().auth.socketNamespace).toBe('user_abc-123');

    // Realtime update only applies to matching current user
    store.dispatch(realTimeCurrentUserUpdated({ id: 'other', firstName: 'Nope' }));
    expect(selectUser(store.getState()).firstName).toBe('Ada');
    store.dispatch(realTimeCurrentUserUpdated({ id: 'abc-123', firstName: 'Grace' }));
    expect(selectUser(store.getState()).firstName).toBe('Grace');

    // Token rotation & socket namespace
    store.dispatch(setTokens({ token: 't2', refreshToken: 'r2', expiresIn: 9999 }));
    expect(store.getState().auth.token).toBe('t2');
    store.dispatch(setSocketNamespace('user_custom'));
    expect(window.localStorage.getItem('socketNamespace')).toBe('user_custom');

    // Logout clears state and localStorage
    store.dispatch(logout());
    expect(selectIsLoggedIn(store.getState())).toBe(false);
    expect(store.getState().auth.token).toBeNull();
    expect(window.localStorage.getItem('socketNamespace')).toBeNull();

    // restoreAuthFromStorage restores token without flipping isLoggedIn
    window.localStorage.setItem('token', 'restored-tok');
    window.localStorage.setItem('socketNamespace', 'user_restored');
    store.dispatch(restoreAuthFromStorage());
    expect(store.getState().auth.token).toBe('restored-tok');
    expect(store.getState().auth.socketNamespace).toBe('user_restored');
    expect(selectIsLoggedIn(store.getState())).toBe(false);
  });
});

describe('state/slices/appSettings', () => {
  it('handles optimistic preferences, backend sync, invalid interfaceSize sanitization, REHYDRATE, and preserves settings on fetch error', async () => {
    const store = configureStore({ reducer: { appSettings: appSettingsReducer } });

    store.dispatch(setThemePreference('dark'));
    store.dispatch(setSizePreference('lg'));
    store.dispatch(setAccentColor('#ff0000'));
    store.dispatch(setAccent2Color('#00ff00'));
    store.dispatch(setAccent3Color('#0000ff'));
    store.dispatch(setThemePreset('sky'));
    store.dispatch(setBrandName('Acme VDI'));
    store.dispatch(setLogoUrl('https://acme.test/logo.png'));
    store.dispatch(setDesktopsView('grid'));
    store.dispatch(setDepartmentsView('table'));

    expect(selectTheme(store.getState())).toBe('dark');
    expect(selectDesktopsView(store.getState())).toBe('grid');
    expect(selectDepartmentsView(store.getState())).toBe('table');

    // Failed fetch preserves existing settings instead of wiping to defaults
    authMock.fetchAppSettings.mockRejectedValueOnce(new Error('offline'));
    await store.dispatch(fetchAppSettings());
    expect(selectTheme(store.getState())).toBe('dark');
    expect(store.getState().appSettings.error.fetch).toBe('offline');
    store.dispatch(clearAppSettingsErrors());
    expect(store.getState().appSettings.error.fetch).toBeNull();

    // Fulfilled fetch sanitizes invalid interfaceSize to 'md'
    authMock.fetchAppSettings.mockResolvedValueOnce({ theme: 'light', interfaceSize: 'giant' });
    await store.dispatch(fetchAppSettings());
    expect(selectAppSettings(store.getState()).interfaceSize).toBe('md');

    // Update thunk merges payload
    authMock.updateAppSettings.mockResolvedValueOnce({ brandName: 'NewCo' });
    await store.dispatch(updateAppSettings({ brandName: 'NewCo' }));
    expect(selectAppSettings(store.getState()).brandName).toBe('NewCo');

    // REHYDRATE marks initialized
    store.dispatch(resetSettings());
    expect(store.getState().appSettings.initialized).toBe(false);
    store.dispatch({ type: REHYDRATE, payload: { appSettings: { settings: { theme: 'dark' } } } });
    expect(store.getState().appSettings.initialized).toBe(true);
  });
});

describe('state/slices/backgroundTasks', () => {
  it('upserts, seeds without clobbering, finishes, orders running first, evicts > 12 finished, dismisses, and clears', () => {
    const store = configureStore({ reducer: { backgroundTasks: backgroundTasksReducer } });

    store.dispatch(taskUpserted({ id: 't1', status: 'running', progress: 40, updatedAt: 100 }));
    // Seed must NOT clobber existing running entry
    store.dispatch(taskSeeded({ id: 't1', status: 'running', progress: 0, updatedAt: 50 }));
    expect(store.getState().backgroundTasks.byId.t1.progress).toBe(40);

    // Seed creates when absent
    store.dispatch(taskSeeded({ id: 't2', status: 'running', progress: 10, updatedAt: 200 }));
    expect(selectRunningTaskCount(store.getState())).toBe(2);

    // Finish t1 and add 13 more finished tasks -> caps finished at 12 while keeping running t2
    store.dispatch(taskFinished({ id: 't1', status: 'success', progress: 100, updatedAt: 300 }));
    for (let i = 0; i < 13; i++) {
      store.dispatch(taskFinished({ id: `done-${i}`, status: 'success', updatedAt: 400 + i }));
    }
    const ordered = selectBackgroundTasks(store.getState());
    expect(ordered[0].id).toBe('t2'); // running task always first
    expect(ordered.filter((t) => t.status !== 'running')).toHaveLength(12);

    store.dispatch(clearFinishedTasks());
    expect(selectBackgroundTasks(store.getState()).map((t) => t.id)).toEqual(['t2']);

    store.dispatch(taskDismissed('t2'));
    expect(selectRunningTaskCount(store.getState())).toBe(0);
  });
});

describe('state/slices/featureFlags, firewall, and header', () => {
  it('featureFlags merges defaults with backend flags and preserves existing flags on error', async () => {
    const store = configureStore({ reducer: { featureFlags: featureFlagsReducer } });
    expect(selectFeatureFlags(store.getState())).toEqual({ storage: false });

    authMock.fetchFeatureFlags.mockResolvedValueOnce([
      { key: 'storage', label: 'Storage', enabled: true },
    ]);
    await store.dispatch(fetchFeatureFlags());
    expect(selectFeatureFlags(store.getState())).toEqual({ storage: true });
    expect(selectFeatureFlagMeta(store.getState())).toHaveLength(1);

    authMock.fetchFeatureFlags.mockRejectedValueOnce(new Error('timeout'));
    await store.dispatch(fetchFeatureFlags());
    expect(selectFeatureFlags(store.getState())).toEqual({ storage: true });
    expect(selectFeatureFlagsError(store.getState())).toBe('timeout');
  });

  it('firewall slice stamps lastEvent on VM and department rule changes', () => {
    const store = configureStore({ reducer: { firewall: firewallReducer } });
    store.dispatch(realTimeDepartmentRuleChanged({ departmentId: 'd1', action: 'rule:created:department' }));
    expect(store.getState().firewall.lastEvent).toMatchObject({ departmentId: 'd1', timestamp: expect.any(Number) });

    store.dispatch(realTimeVMRuleChanged({ vmId: 'v1', action: 'rule:deleted' }));
    expect(store.getState().firewall.lastEvent).toMatchObject({ vmId: 'v1', timestamp: expect.any(Number) });
  });

  it('header slice sets, updates actions, sets tooltip, and resets', () => {
    const store = configureStore({ reducer: { header: headerReducer } });
    store.dispatch(setHeader({ title: 'Desktops', breadcrumbs: [{ label: 'Home' }], actions: [{ id: 'new' }] }));
    expect(selectHeaderTitle(store.getState())).toBe('Desktops');
    expect(selectHeaderActions(store.getState())).toEqual([{ id: 'new' }]);

    store.dispatch(updateHeaderActions({ actions: [{ id: 'refresh' }] }));
    expect(selectHeaderActions(store.getState())).toEqual([{ id: 'refresh' }]);

    store.dispatch(setHelpTooltip({ tooltip: 'Help text' }));
    expect(selectHeaderHelpTooltip(store.getState())).toBe('Help text');

    store.dispatch(resetHeader());
    expect(selectHeaderConfig(store.getState()).title).toBe('');
    expect(selectHeaderActions(store.getState())).toEqual([]);
  });
});
