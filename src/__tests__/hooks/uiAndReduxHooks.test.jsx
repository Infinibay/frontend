import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

const { sonnerMock, queryMock } = vi.hoisted(() => ({
  sonnerMock: Object.assign(vi.fn(() => 'tid-default'), {
    error: vi.fn(() => 'tid-err'),
    success: vi.fn(() => 'tid-ok'),
    warning: vi.fn(() => 'tid-warn'),
    info: vi.fn(() => 'tid-info'),
    dismiss: vi.fn(),
  }),
  queryMock: vi.fn(),
}));

vi.mock('sonner', () => ({ toast: sonnerMock }));
vi.mock('next/navigation', () => ({ usePathname: () => '/scripts' }));
vi.mock('@/apollo-client', () => ({
  default: { query: (...args) => queryMock(...args) },
}));

import appSettingsReducer from '@/state/slices/appSettings';
import featureFlagsReducer from '@/state/slices/featureFlags';
import headerReducer from '@/state/slices/header';
import firewallReducer, { realTimeVMRuleChanged } from '@/state/slices/firewall';
import healthReducer from '@/state/slices/health';
import isoReducer from '@/state/slices/iso';
import { HeaderActionProvider } from '@/contexts/HeaderActionContext';
import { HelpProvider } from '@/contexts/HelpProvider';
import { useAccentTrio } from '@/hooks/useAccentTrio';
import useFeatureFlag from '@/hooks/useFeatureFlag';
import { useHelp } from '@/hooks/useHelp';
import { usePageHelp } from '@/hooks/usePageHelp';
import { usePageHeader } from '@/hooks/usePageHeader';
import { toast, useToast } from '@/hooks/use-toast';
import { useSystemStatus } from '@/hooks/useSystemStatus';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { useRefetchOnFirewallEvent } from '@/hooks/useRefetchOnFirewallEvent';
import useVMProblems from '@/hooks/useVMProblems';

function makeStore(preloadedState = {}) {
  return configureStore({
    reducer: {
      appSettings: appSettingsReducer,
      featureFlags: featureFlagsReducer,
      header: headerReducer,
      firewall: firewallReducer,
      health: healthReducer,
      iso: isoReducer,
    },
    preloadedState,
  });
}

describe('hooks/useAccentTrio & useFeatureFlag & use-toast', () => {
  beforeEach(() => vi.clearAllMocks());

  it('useAccentTrio resolves preset, custom accent derivation, and default Harbor trio', () => {
    const storeDefault = makeStore();
    const r1 = renderHook(() => useAccentTrio(), {
      wrapper: ({ children }) => <Provider store={storeDefault}>{children}</Provider>,
    });
    expect(r1.result.current.accent).toBe('#A855F7');

    const storePreset = makeStore({
      appSettings: { settings: { themePreset: 'emerald' }, loading: {}, error: {}, initialized: true },
    });
    const r2 = renderHook(() => useAccentTrio(), {
      wrapper: ({ children }) => <Provider store={storePreset}>{children}</Provider>,
    });
    expect(r2.result.current.accent).toBe('#10B981');

    const storeCustom = makeStore({
      appSettings: { settings: { accentColor: '#2563EB', accent2Color: '#111111' }, loading: {}, error: {}, initialized: true },
    });
    const r3 = renderHook(() => useAccentTrio(), {
      wrapper: ({ children }) => <Provider store={storeCustom}>{children}</Provider>,
    });
    expect(r3.result.current.accent).toBe('#2563EB');
    expect(r3.result.current.accent2).toBe('#111111');
    expect(r3.result.current.accent3).toMatch(/^#/);
  });

  it('useFeatureFlag reads backend flag, falls back to defaults, then false', () => {
    const store = makeStore({
      featureFlags: { flags: { storage: true }, meta: [], loading: false, error: null, initialized: true },
    });
    const wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;
    expect(renderHook(() => useFeatureFlag('storage'), { wrapper }).result.current).toBe(true);
    expect(renderHook(() => useFeatureFlag('unknown_flag'), { wrapper }).result.current).toBe(false);
  });

  it('toast & useToast map variants to sonner methods and support dismiss/update', () => {
    const tErr = toast({ title: 'Boom', description: 'Details', variant: 'destructive' });
    expect(sonnerMock.error).toHaveBeenCalledWith('Boom', { description: 'Details', duration: undefined });
    tErr.dismiss();
    expect(sonnerMock.dismiss).toHaveBeenCalledWith('tid-err');
    tErr.update({ duration: 1000 });
    expect(sonnerMock.error).toHaveBeenCalledWith('Boom', { description: 'Details', duration: 1000, id: 'tid-err' });

    toast({ title: 'OK', variant: 'success' });
    toast({ title: 'Warn', variant: 'warning' });
    toast({ title: 'Info', variant: 'info' });
    toast({ description: 'Plain' });
    expect(sonnerMock.success).toHaveBeenCalled();
    expect(sonnerMock.warning).toHaveBeenCalled();
    expect(sonnerMock.info).toHaveBeenCalled();
    expect(sonnerMock).toHaveBeenCalledWith('Plain', { duration: undefined });

    const { result } = renderHook(() => useToast());
    expect(result.current.toast).toBe(toast);
    expect(result.current.toasts).toEqual([]);
  });
});

describe('hooks/usePageHelp & usePageHeader', () => {
  it('registers header title/actions/helpConfig in Redux and contexts and cleans up on unmount', () => {
    const store = makeStore();
    const wrapper = ({ children }) => (
      <Provider store={store}>
        <HelpProvider>
          <HeaderActionProvider>{children}</HeaderActionProvider>
        </HelpProvider>
      </Provider>
    );

    const onNew = vi.fn();
    const { result, unmount } = renderHook(
      () => {
        const header = usePageHeader(
          {
            title: 'Scripts Library',
            breadcrumbs: [{ label: 'Scripts', isCurrent: true }],
            actions: [{ id: 'new', label: 'New', onClick: onNew }],
            helpConfig: { title: 'Scripts Help', sections: [{ id: 's1', title: 'Intro' }] },
          },
          [],
        );
        const help = useHelp();
        return { header, help };
      },
      { wrapper },
    );

    expect(store.getState().header.title).toBe('Scripts Library');
    expect(store.getState().header.helpTooltip).toBe('Scripts Help');
    expect(result.current.help.helpConfig.title).toBe('Scripts Help');

    act(() => {
      result.current.header.triggerAction('new');
      result.current.header.updateActions([{ id: 'new', disabled: true }]);
    });
    expect(onNew).toHaveBeenCalledTimes(1);
    expect(store.getState().header.actions[0].disabled).toBe(true);

    unmount();
    // Standalone usePageHelp coverage
    const rHelp = renderHook(
      () => {
        usePageHelp({ title: 'Only Help', sections: [] });
        return useHelp();
      },
      { wrapper },
    );
    expect(rHelp.result.current.helpConfig.title).toBe('Only Help');
  });
});

describe('hooks/useSystemStatus, useEnsureData, useRefetchOnFirewallEvent, useVMProblems', () => {
  beforeEach(() => vi.clearAllMocks());

  it('useSystemStatus computes readiness, OS availability list, and user-friendly status messages', () => {
    const store = makeStore({
      iso: {
        availableISOs: [],
        systemReadiness: { ready: true, availableOS: ['UBUNTU'], missingOS: ['WINDOWS11'] },
        osAvailabilityMap: { UBUNTU: true, WINDOWS11: false },
        supportedOSTypes: ['UBUNTU', 'WINDOWS11'],
        loading: { fetch: false, checkStatus: false, checkReadiness: false, checkMultiple: false, fetchSupported: false },
        error: { fetch: null, checkStatus: null, checkReadiness: null, checkMultiple: null, fetchSupported: null },
      },
    });
    const wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;
    const { result } = renderHook(() => useSystemStatus({ checkOnMount: false }), { wrapper });

    expect(result.current.status).toBe('ready');
    expect(result.current.isOSAvailable('ubuntu')).toBe(true);
    expect(result.current.isOSAvailable('windows11')).toBe(false);
    expect(result.current.getOSAvailabilityList(['ubuntu', 'windows11'])).toEqual([
      { os: 'UBUNTU', available: true },
      { os: 'WINDOWS11', available: false },
    ]);
    expect(result.current.getStatusMessage()).toBe('1 ISO(s) available, 1 missing.');
    expect(result.current.getAvailableISOs()).toEqual(['UBUNTU']);
    expect(result.current.getMissingISOs()).toEqual(['WINDOWS11']);
  });

  it('useEnsureData returns transformed fresh data without refetching and triggers loadNow in LAZY mode', async () => {
    const now = Date.now();
    const store = makeStore({
      iso: {
        availableISOs: [],
        systemReadiness: { ready: true, availableOS: ['UBUNTU'], missingOS: [] },
        osAvailabilityMap: {},
        supportedOSTypes: [],
        lastUpdated: now,
        loading: { fetch: false },
        error: { fetch: null },
      },
    });
    const fetchAction = vi.fn(() => () => Object.assign(Promise.resolve(['ok']), { unwrap: () => Promise.resolve(['ok']) }));
    const wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;

    const { result } = renderHook(
      () =>
        useEnsureData('iso', fetchAction, {
          strategy: LOADING_STRATEGIES.LAZY,
          transform: (s) => s.systemReadiness.availableOS,
        }),
      { wrapper },
    );

    expect(result.current.data).toEqual(['UBUNTU']);
    expect(result.current.isStale).toBe(false);
    expect(fetchAction).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.refresh();
    });
    expect(fetchAction).toHaveBeenCalledTimes(1);
  });

  it('useRefetchOnFirewallEvent ignores stale pre-mount events and refetches on matching newer events', () => {
    const store = makeStore({
      firewall: { lastEvent: { vmId: 'vm-1', timestamp: Date.now() - 5000 } },
    });
    const refetch = vi.fn().mockResolvedValue(undefined);
    const wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;

    renderHook(() => useRefetchOnFirewallEvent(refetch, { vmId: 'vm-1' }), { wrapper });
    expect(refetch).not.toHaveBeenCalled();

    // Non-matching VM ignored
    act(() => {
      store.dispatch(realTimeVMRuleChanged({ vmId: 'vm-other', action: 'rule:created' }));
    });
    expect(refetch).not.toHaveBeenCalled();

    // Matching VM after mount triggers refetch
    const realNow = Date.now;
    vi.spyOn(Date, 'now').mockReturnValue(realNow() + 100);
    act(() => {
      store.dispatch(realTimeVMRuleChanged({ vmId: 'vm-1', action: 'rule:created' }));
    });
    expect(refetch).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
  });

  it('useVMProblems transforms and prioritizes health autoChecks for a VM', () => {
    const store = makeStore({
      health: {
        vmHealthData: { 'vm-1': { id: 'vm-1', lastUpdated: '2026-06-01T00:00:00Z' } },
        autoChecks: {
          'vm-1': {
            c1: { id: 'c1', checkName: 'weak_passwords', category: 'security', status: 'failed', message: 'Weak pw' },
            c2: { id: 'c2', checkName: 'outdated_packages', category: 'updates', status: 'warning', message: 'Updates' },
          },
        },
        remediations: {},
        activeRemediations: {},
        healthTrends: {},
        firewallStatus: {},
        isLoading: false,
        error: null,
        loadingByVm: { 'vm-1': false },
        errorByVm: {},
        lastUpdated: {},
      },
    });
    const wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;
    const { result } = renderHook(() => useVMProblems('vm-1', 'Workstation'), { wrapper });

    expect(result.current.problems).toHaveLength(2);
    expect(result.current.criticalProblems).toHaveLength(1);
    expect(result.current.importantProblems).toHaveLength(1);
    expect(result.current.requiresImmediateAction).toBe(true);
    expect(result.current.nextRecommendedProblem.id).toContain('security');
    expect(result.current.lastCheckTime).toBeInstanceOf(Date);
    expect(result.current.filterByPriority(['CRITICAL'])).toHaveLength(1);
  });
});
