import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const {
  useQueryMock,
  useMutationMock,
  apolloClientMock,
  subscribeToAllResourceEventsMock,
  toastMock,
} = vi.hoisted(() => ({
  useQueryMock: vi.fn(),
  useMutationMock: vi.fn(),
  apolloClientMock: {
    query: vi.fn().mockResolvedValue({ data: {} }),
    cache: {
      identify: vi.fn(() => 'VMRecommendationType:rec-1'),
      evict: vi.fn(),
      gc: vi.fn(),
    },
  },
  subscribeToAllResourceEventsMock: vi.fn(() => vi.fn()),
  toastMock: vi.fn(),
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (...args) => useQueryMock(...args),
  useMutation: (...args) => useMutationMock(...args),
  useApolloClient: () => apolloClientMock,
}));

vi.mock('@/services/socketService', () => ({
  getSocketService: () => ({
    subscribeToAllResourceEvents: subscribeToAllResourceEventsMock,
  }),
}));

vi.mock('@/hooks/use-toast', () => ({
  toast: (...args) => toastMock(...args),
}));

import useVMRecommendations, { calculateUrgency } from '@/hooks/useVMRecommendations';
import useResolveRecommendation, { isTerminalStatus } from '@/hooks/useResolveRecommendation';

describe('hooks/useVMRecommendations', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calculateUrgency maps reboot days, active threats, security updates, blocked ports, and priority levels', () => {
    expect(calculateUrgency({ type: 'OS_UPDATE_AVAILABLE', data: { rebootPendingDays: 8 } })).toBe('immediate');
    expect(calculateUrgency({ type: 'DEFENDER_THREAT', data: { active_threats: 1 } })).toBe('immediate');
    expect(calculateUrgency({ type: 'APP_UPDATE_AVAILABLE', data: { security_updates: 2 } })).toBe('urgent');
    expect(calculateUrgency({ type: 'OS_UPDATE_AVAILABLE', data: { rebootPendingDays: 3 } })).toBe('urgent');
    expect(calculateUrgency({ type: 'PORT_BLOCKED', data: {} })).toBe('soon');
    expect(calculateUrgency({ type: 'DEFENDER_DISABLED', data: {} })).toBe('urgent');
    expect(calculateUrgency({ type: 'OTHER', data: {} })).toBe('normal');
  });

  it('deduplicates, categorizes, sorts by urgency/priority/date, computes summary, and refreshes cleanly', async () => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    let socketCb;
    subscribeToAllResourceEventsMock.mockImplementation((_res, cb) => {
      socketCb = cb;
      return vi.fn();
    });

    const recs = [
      { id: 'r1', type: 'OTHER', createdAt: '2026-06-01T10:00:00Z', data: {} },
      { id: 'r2', type: 'DEFENDER_THREAT', createdAt: '2026-06-01T09:00:00Z', data: { active_threats: 2 } },
      { id: 'r2', type: 'DEFENDER_THREAT', createdAt: '2026-06-01T09:00:00Z', data: { active_threats: 2 } }, // dup
      { id: 'r3', type: 'PORT_BLOCKED', createdAt: '2026-06-01T11:00:00Z', data: { ports: [{ port: 443, protocol: 'tcp' }] } },
    ];

    useQueryMock.mockReturnValue({
      data: { getVMRecommendations: recs },
      loading: false,
      error: null,
      refetch,
      networkStatus: 7,
    });

    const { result } = renderHook(() => useVMRecommendations('vm-1'));
    expect(result.current.rawRecommendations).toHaveLength(3);
    expect(result.current.recommendations[0].id).toBe('r2'); // immediate threat sorted first
    expect(result.current.summary).toMatchObject({
      total: 3,
      urgent: 1,
      activeThreats: 1,
      blockedPorts: 1,
    });
    expect(result.current.requiresImmediateAttention).toBe(true);
    expect(result.current.filterByTypes(['PORT_BLOCKED'])).toHaveLength(1);
    expect(result.current.filterByUrgency('immediate')).toHaveLength(1);
    expect(result.current.getRecommendationsByCategory('security')).toHaveLength(2);

    // Socket 'completed' for matching machineId triggers refetch
    socketCb('completed', { data: { machineId: 'vm-1' } });
    expect(refetch).toHaveBeenCalledTimes(1);

    // Force refresh uses one-off client.query + refetch
    await act(async () => {
      await result.current.refreshRecommendations();
    });
    expect(apolloClientMock.query).toHaveBeenCalledWith(
      expect.objectContaining({ variables: expect.objectContaining({ vmId: 'vm-1', refresh: true }) }),
    );
  });
});

describe('hooks/useResolveRecommendation', () => {
  beforeEach(() => vi.clearAllMocks());

  it('tracks resolve, cancel, reset, terminal SUCCEEDED cache eviction, and fires terminal toast only once', async () => {
    expect(isTerminalStatus('SUCCEEDED')).toBe(true);
    expect(isTerminalStatus('RUNNING')).toBe(false);

    const resolveMut = vi.fn().mockResolvedValue({ data: { resolveRecommendation: { id: 'res-1', status: 'RUNNING' } } });
    const cancelMut = vi.fn().mockResolvedValue({ data: { cancelResolution: { id: 'res-1', status: 'CANCELLED' } } });
    let mutCall = 0;
    useMutationMock.mockImplementation(() => {
      const idx = mutCall++ % 2;
      return [idx === 0 ? resolveMut : cancelMut, { loading: false }];
    });

    const stopPolling = vi.fn();
    let currentResolution = null;
    useQueryMock.mockImplementation(() => ({
      data: currentResolution ? { recommendationResolution: currentResolution } : undefined,
      refetch: vi.fn(),
      stopPolling,
    }));

    const { result, rerender } = renderHook(() => useResolveRecommendation('rec-1'));

    await act(async () => {
      await result.current.resolve('enable_defender');
    });
    expect(resolveMut).toHaveBeenCalledWith({
      variables: { id: 'rec-1', actionKey: 'enable_defender', params: null },
    });
    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Action started' }));

    // Transition to SUCCEEDED -> toast once + evict recommendation from Apollo cache
    currentResolution = { id: 'res-1', status: 'SUCCEEDED', progress: 100, progressMessage: 'Enabled' };
    rerender();
    rerender(); // Re-render must NOT duplicate toast
    expect(stopPolling).toHaveBeenCalled();
    expect(apolloClientMock.cache.evict).toHaveBeenCalledWith({ id: 'VMRecommendationType:rec-1' });
    expect(toastMock.mock.calls.filter(([arg]) => arg.title === 'Action completed')).toHaveLength(1);

    // Cancel & reset
    await act(async () => {
      await result.current.cancel('res-2');
    });
    expect(cancelMut).toHaveBeenCalledWith({ variables: { id: 'res-2' } });

    act(() => {
      result.current.reset();
    });
  });
});
