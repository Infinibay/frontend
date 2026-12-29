import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client';

const {
  useMyPermissionsQueryMock,
  useActiveResolutionsMock,
  useGetDeptFwMock,
  useGetVmFwMock,
  useGetEffFwMock,
  useCreateDeptFwMock,
  useCreateVmFwMock,
  useDeleteFwMock,
  useGraphicConnLazyMock,
  useQueryMock,
  subscribeToAllResourceEventsMock,
  openDisplayClientMock,
  toastMock,
  openConnectDialogMock,
} = vi.hoisted(() => ({
  useMyPermissionsQueryMock: vi.fn(),
  useActiveResolutionsMock: vi.fn(),
  useGetDeptFwMock: vi.fn(),
  useGetVmFwMock: vi.fn(),
  useGetEffFwMock: vi.fn(),
  useCreateDeptFwMock: vi.fn(),
  useCreateVmFwMock: vi.fn(),
  useDeleteFwMock: vi.fn(),
  useGraphicConnLazyMock: vi.fn(),
  useQueryMock: vi.fn(),
  subscribeToAllResourceEventsMock: vi.fn(),
  openDisplayClientMock: vi.fn(),
  toastMock: Object.assign(vi.fn(), { error: vi.fn() }),
  openConnectDialogMock: vi.fn(),
}));

vi.mock('@/gql/hooks', () => ({
  useMyPermissionsQuery: (...args) => useMyPermissionsQueryMock(...args),
  useActiveResolutionsForMachineQuery: (...args) => useActiveResolutionsMock(...args),
  useGetDepartmentFirewallRulesQuery: (...args) => useGetDeptFwMock(...args),
  useGetVmFirewallRulesQuery: (...args) => useGetVmFwMock(...args),
  useGetEffectiveFirewallRulesQuery: (...args) => useGetEffFwMock(...args),
  useCreateDepartmentFirewallRuleMutation: (...args) => useCreateDeptFwMock(...args),
  useCreateVmFirewallRuleMutation: (...args) => useCreateVmFwMock(...args),
  useDeleteFirewallRuleMutation: (...args) => useDeleteFwMock(...args),
  useGraphicConnectionLazyQuery: (...args) => useGraphicConnLazyMock(...args),
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (...args) => useQueryMock(...args),
}));

vi.mock('@/services/socketService', () => ({
  getSocketService: () => ({
    subscribeToAllResourceEvents: subscribeToAllResourceEventsMock,
  }),
}));

vi.mock('@/utils/displayProtocol', async () => {
  const actual = await vi.importActual('@/utils/displayProtocol');
  return {
    ...actual,
    openDisplayClient: (...args) => openDisplayClientMock(...args),
  };
});

vi.mock('sonner', () => ({ toast: toastMock }));
vi.mock('@/contexts/InfiniGpuConnectProvider', () => ({
  useInfiniGpuConnectDialog: () => ({ openConnectDialog: openConnectDialogMock }),
}));

import authReducer from '@/state/slices/auth';
import firewallReducer from '@/state/slices/firewall';
import { usePermissions } from '@/hooks/usePermissions';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import useRemediationEvents from '@/hooks/useRemediationEvents';
import { useVmAgentConnection } from '@/hooks/useVmAgentConnection';
import useActiveResolutions from '@/hooks/useActiveResolutions';
import { useFirewallData } from '@/hooks/useFirewallData';
import { useOpenConsole, extractConsoleErrorMessage } from '@/hooks/useOpenConsole';
import { ENTITY_TYPES } from '@/config/firewallEntityConfig';

describe('hooks/usePermissions', () => {
  beforeEach(() => vi.clearAllMocks());

  it('answers optimistically while loading, evaluates exact & wildcard grants, and denies empty permission', () => {
    const store = configureStore({
      reducer: { auth: authReducer },
      preloadedState: { auth: { isLoggedIn: true, user: { id: 'u1' }, loading: {}, error: {} } },
    });
    const wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;

    // Loading state -> optimistic true
    useMyPermissionsQueryMock.mockReturnValueOnce({ data: undefined, loading: true, error: undefined, refetch: vi.fn() });
    const loadingRes = renderHook(() => usePermissions(), { wrapper });
    expect(loadingRes.result.current.can('vm:delete')).toBe(true);
    expect(loadingRes.result.current.can('')).toBe(false);

    // Leaf grants
    useMyPermissionsQueryMock.mockReturnValueOnce({
      data: { myPermissions: { grants: [{ permission: 'vm:start', scope: 'OWN' }] } },
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    });
    const leafRes = renderHook(() => usePermissions(), { wrapper });
    expect(leafRes.result.current.can('vm:start')).toBe(true);
    expect(leafRes.result.current.can('vm:delete')).toBe(false);

    // Wildcard SUPER_ADMIN grant
    useMyPermissionsQueryMock.mockReturnValueOnce({
      data: { myPermissions: { grants: [{ permission: '*', scope: 'ALL' }] } },
      loading: false,
      error: undefined,
      refetch: vi.fn(),
    });
    const superRes = renderHook(() => usePermissions(), { wrapper });
    expect(superRes.result.current.can('anything:write')).toBe(true);
  });
});

describe('hooks/useRealtimeRefetch, useRemediationEvents, useVmAgentConnection, useActiveResolutions', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => vi.useRealTimers());

  it('useRealtimeRefetch filters errors/predicate and throttles bursts on leading + trailing edge', () => {
    vi.useFakeTimers();
    let handler;
    const unsub = vi.fn();
    subscribeToAllResourceEventsMock.mockImplementation((_res, cb) => {
      handler = cb;
      return unsub;
    });

    const refetch = vi.fn().mockResolvedValue(undefined);
    const { unmount } = renderHook(() =>
      useRealtimeRefetch('nodes', refetch, {
        actions: ['update'],
        minIntervalMs: 1000,
        predicate: (_a, ev) => ev?.data?.ok === true,
      }),
    );

    // Ignored error status and false predicate
    handler('update', { status: 'error', data: { ok: true } });
    handler('update', { status: 'ok', data: { ok: false } });
    expect(refetch).not.toHaveBeenCalled();

    // First valid event fires immediately; burst within 1s coalesces to trailing edge
    handler('update', { status: 'ok', data: { ok: true } });
    handler('update', { status: 'ok', data: { ok: true } });
    handler('update', { status: 'ok', data: { ok: true } });
    expect(refetch).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1000);
    expect(refetch).toHaveBeenCalledTimes(2);

    unmount();
    expect(unsub).toHaveBeenCalledTimes(1);
  });

  it('useRemediationEvents filters by vmId and delivers matching events', () => {
    let handler;
    subscribeToAllResourceEventsMock.mockImplementation((_res, cb) => {
      handler = cb;
      return vi.fn();
    });
    const onEvent = vi.fn();
    renderHook(() => useRemediationEvents('vm-1', onEvent));

    handler('started', { data: { vmId: 'vm-2' } });
    expect(onEvent).not.toHaveBeenCalled();
    handler('succeeded', { data: { vmId: 'vm-1' } });
    expect(onEvent).toHaveBeenCalledWith('succeeded', { data: { vmId: 'vm-1' } });
  });

  it('useVmAgentConnection resolves connection status for target VM', () => {
    subscribeToAllResourceEventsMock.mockReturnValue(vi.fn());
    useQueryMock.mockReturnValue({
      data: {
        socketConnectionStats: {
          connections: [{ vmId: 'vm-1', isConnected: true, lastMessageTime: '2026-06-01T00:00:00Z' }],
        },
      },
      loading: false,
      error: null,
      refetch: vi.fn(),
    });

    const { result } = renderHook(() => useVmAgentConnection('vm-1'));
    expect(result.current).toEqual({
      isConnected: true,
      isLoading: false,
      lastMessageTime: '2026-06-01T00:00:00Z',
      error: null,
    });
  });

  it('useActiveResolutions indexes resolutions by recommendationId and refetches on remediation event', () => {
    let handler;
    subscribeToAllResourceEventsMock.mockImplementation((_res, cb) => {
      handler = cb;
      return vi.fn();
    });
    const refetch = vi.fn();
    useActiveResolutionsMock.mockReturnValue({
      data: { activeResolutionsForMachine: [{ id: 'res-1', recommendationId: 'rec-9', status: 'RUNNING' }] },
      refetch,
    });

    const { result } = renderHook(() => useActiveResolutions('vm-1'));
    expect(result.current.byRecommendationId.get('rec-9').id).toBe('res-1');

    handler('succeeded', { data: { vmId: 'vm-1' } });
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});

describe('hooks/useFirewallData', () => {
  beforeEach(() => vi.clearAllMocks());

  it('selects department vs VM queries/mutations and computes initialLoading/hasLoaded accurately', async () => {
    const store = configureStore({ reducer: { firewall: firewallReducer } });
    const wrapper = ({ children }) => <Provider store={store}>{children}</Provider>;

    const refetchVm = vi.fn().mockResolvedValue(undefined);
    const refetchEff = vi.fn().mockResolvedValue(undefined);
    const createDept = vi.fn();
    const createVm = vi.fn();
    const delRule = vi.fn();

    useGetDeptFwMock.mockReturnValue({ data: undefined, loading: false, refetch: vi.fn() });
    useGetVmFwMock.mockReturnValue({ data: { getVMFirewallRules: { rules: [{ id: 'r1' }] } }, loading: false, refetch: refetchVm });
    useGetEffFwMock.mockReturnValue({
      data: { getEffectiveFirewallRules: { effectiveRules: [{ id: 'r1' }], departmentRules: [{ id: 'd1' }], conflicts: [] } },
      loading: false,
      refetch: refetchEff,
    });
    useCreateDeptFwMock.mockReturnValue([createDept]);
    useCreateVmFwMock.mockReturnValue([createVm]);
    useDeleteFwMock.mockReturnValue([delRule]);

    const { result } = renderHook(
      () => useFirewallData({ entityType: ENTITY_TYPES.VM, entityId: 'vm-1' }),
      { wrapper },
    );

    expect(result.current.rules).toEqual([{ id: 'r1' }]);
    expect(result.current.departmentRules).toEqual([{ id: 'd1' }]);
    expect(result.current.createRule).toBe(createVm);
    expect(result.current.initialLoading).toBe(false);
    expect(result.current.hasLoaded).toBe(true);

    await result.current.refetch();
    expect(refetchVm).toHaveBeenCalledTimes(1);
    expect(refetchEff).toHaveBeenCalledTimes(1);
  });
});

describe('hooks/useOpenConsole & extractConsoleErrorMessage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('extractConsoleErrorMessage handles FORBIDDEN, CombinedGraphQLErrors, ServerError, and generic errors', () => {
    expect(extractConsoleErrorMessage(null)).toBe('Invalid connection information.');
    expect(
      extractConsoleErrorMessage(new CombinedGraphQLErrors({ errors: [{ message: 'Denied', extensions: { code: 'FORBIDDEN' } }] })),
    ).toContain('vm:console');
    expect(
      extractConsoleErrorMessage(
        new ServerError('fail', {
          response: new Response(null, { status: 502 }),
          bodyText: JSON.stringify({ error: 'Relay offline' }),
        }),
      ),
    ).toBe('Relay offline');
    expect(
      extractConsoleErrorMessage(
        new ServerError('fail', { response: new Response(null, { status: 503 }), bodyText: 'bad-json' }),
      ),
    ).toContain('HTTP 503');
  });

  it('opens InfiniGPU client with install dialog fallback and opens SPICE client with toast', async () => {
    const fetchConn = vi.fn().mockResolvedValueOnce({
      data: { graphicConnection: { link: 'infinigpu://10.0.0.5:7000', protocol: 'infinigpu' } },
    });
    useGraphicConnLazyMock.mockReturnValue([fetchConn]);

    openDisplayClientMock.mockImplementationOnce(({ onNotInstalled }) => {
      onNotInstalled();
      return { cancel: vi.fn() };
    });

    const { result } = renderHook(() => useOpenConsole());
    await act(async () => {
      await result.current({ id: 'vm-1', name: 'GPU-1' });
    });
    expect(openConnectDialogMock).toHaveBeenCalledWith(
      expect.objectContaining({ machineId: 'vm-1', machineName: 'GPU-1', endpoint: '10.0.0.5:7000' }),
    );

    // SPICE path
    fetchConn.mockResolvedValueOnce({
      data: { graphicConnection: { link: 'spice://10.0.0.5:5900', protocol: 'spice' } },
    });
    openDisplayClientMock.mockReturnValueOnce({ title: 'Downloading SPICE', description: 'Opened .vv' });
    await act(async () => {
      await result.current({ id: 'vm-2', name: 'Linux-1' });
    });
    expect(toastMock).toHaveBeenCalledWith('Downloading SPICE', { description: 'Opened .vv' });

    // Missing connection error -> error toast
    fetchConn.mockResolvedValueOnce({ data: { graphicConnection: null } });
    await act(async () => {
      await result.current({ id: 'vm-3', name: 'Broken' });
    });
    expect(toastMock.error).toHaveBeenCalled();
  });
});
