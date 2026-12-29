import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import backgroundTasksReducer from '@/state/slices/backgroundTasks';
import healthReducer from '@/state/slices/health';
import firewallReducer from '@/state/slices/firewall';
import vmsReducer from '@/state/slices/vms';
import departmentsReducer from '@/state/slices/departments';
import usersReducer from '@/state/slices/users';
import authReducer from '@/state/slices/auth';

const { toastMock, queryMock, fakeSocketService } = vi.hoisted(() => ({
  toastMock: {
    info: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
  },
  queryMock: vi.fn().mockResolvedValue({ data: {} }),
  fakeSocketService: {
    userNamespace: 'user_1',
    connect: vi.fn().mockResolvedValue(undefined),
    disconnect: vi.fn(),
    subscribeToAllResourceEvents: vi.fn(() => vi.fn()),
    getConnectionInfo: vi.fn(() => ({ state: 'connected', isConnected: true })),
  },
}));

vi.mock('sonner', () => ({ toast: toastMock }));
vi.mock('@/apollo-client', () => ({
  default: { query: (...args) => queryMock(...args) },
}));
vi.mock('@/services/socketService', () => ({
  getSocketService: () => fakeSocketService,
}));

import RealTimeReduxService from '@/services/realTimeReduxService';

function createTestStore(preloadedState = {}) {
  return configureStore({
    reducer: {
      backgroundTasks: backgroundTasksReducer,
      health: healthReducer,
      firewall: firewallReducer,
      vms: vmsReducer,
      departments: departmentsReducer,
      users: usersReducer,
      auth: authReducer,
    },
    preloadedState,
  });
}

describe('services/RealTimeReduxService (all event domains)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('initializes only when token and socketNamespace exist, subscribes to 12 event groups, and cleans up', async () => {
    const emptyStore = createTestStore();
    const svcEmpty = new RealTimeReduxService(emptyStore);
    await svcEmpty.initialize();
    expect(svcEmpty.isInitialized).toBe(false);

    const authedStore = createTestStore({
      auth: { token: 'tok', socketNamespace: 'user_1', user: { id: 'u1' }, loading: {}, error: {} },
    });
    const svc = new RealTimeReduxService(authedStore);
    await svc.initialize();
    expect(svc.isInitialized).toBe(true);
    expect(svc.getStatus().subscriptionCount).toBe(12);
    expect(fakeSocketService.connect).toHaveBeenCalledWith('tok', 'user_1');

    svc.cleanup();
    expect(svc.isInitialized).toBe(false);
    expect(fakeSocketService.disconnect).toHaveBeenCalled();
  });

  it('maps migration lifecycle events (started, byte progress, completed, failed) into backgroundTasks', () => {
    const store = createTestStore({
      vms: { items: [{ id: 'vm-1', name: 'GPU-Box' }], pendingActions: {}, loading: {}, error: {}, connectionStatus: {} },
    });
    const svc = new RealTimeReduxService(store);

    expect(RealTimeReduxService.formatBytes(-1)).toBe('0 B');
    expect(RealTimeReduxService.formatBytes(512)).toBe('512 B');
    expect(RealTimeReduxService.formatBytes(5 * 1024 * 1024)).toBe('5.0 MB');
    expect(RealTimeReduxService.formatBytes(20 * 1024 * 1024 * 1024)).toBe('20 GB');

    svc.handleMigrationEvent('started', { data: { vmId: 'vm-1', phase: 'starting' } });
    expect(store.getState().backgroundTasks.byId['migration:vm-1']).toMatchObject({
      title: 'Moving GPU-Box',
      status: 'running',
      progress: 4,
    });

    svc.handleMigrationEvent('progress', {
      data: { vmId: 'vm-1', phase: 'copying', transferred: 512 * 1024 * 1024, total: 1024 * 1024 * 1024 },
    });
    expect(store.getState().backgroundTasks.byId['migration:vm-1']).toMatchObject({
      progress: 45,
      detail: 'Copying disk… 512 MB / 1.0 GB',
    });

    svc.handleMigrationEvent('completed', { data: { vmId: 'vm-1' } });
    expect(store.getState().backgroundTasks.byId['migration:vm-1']).toMatchObject({
      status: 'success',
      progress: 100,
    });

    svc.handleMigrationEvent('failed', { data: { vmId: 'vm-2', error: 'Disk full' } });
    expect(store.getState().backgroundTasks.byId['migration:vm-2']).toMatchObject({
      title: 'Moving Desktop',
      status: 'error',
      error: 'Disk full',
    });
  });

  it('maps live guest metrics into health slice and computes network Mbps across samples', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T00:00:00Z'));

    const store = createTestStore();
    const svc = new RealTimeReduxService(store);

    svc.handleMetricsEvent('update', {
      data: {
        vmId: 'vm-9',
        metrics: {
          cpuUsagePercent: 42.5,
          usedMemoryKB: 4096,
          totalMemoryKB: 8192,
          diskUsageStats: [{ used_gb: 25, total_gb: 100 }],
          networkStats: [
            { name: 'lo', is_up: true, bytes_received: 999999, bytes_sent: 0 },
            { name: 'eth0', is_up: true, bytes_received: 1_000_000, bytes_sent: 0 },
          ],
        },
      },
    });
    expect(store.getState().health.vmHealthData['vm-9'].metrics).toMatchObject({
      cpu: { usage: 42.5 },
      memory: { usage: 50 },
      storage: { usage: 25 },
      network: { bandwidth: 0 },
    });

    // 1 second later: +1,000,000 bytes = 8 Mbps
    vi.advanceTimersByTime(1000);
    svc.handleMetricsEvent('update', {
      data: {
        vmId: 'vm-9',
        metrics: {
          cpuUsagePercent: 120, // clamped to 100
          usedMemoryKB: 4096,
          totalMemoryKB: 8192,
          diskUsageStats: [],
          networkStats: [{ name: 'eth0', is_up: true, bytes_received: 2_000_000, bytes_sent: 0 }],
        },
      },
    });
    expect(store.getState().health.vmHealthData['vm-9'].metrics.cpu.usage).toBe(100);
    expect(store.getState().health.vmHealthData['vm-9'].metrics.network.bandwidth).toBeCloseTo(8, 3);
  });

  it('dispatches VM, user (including current user), department (including rename cascade), firewall, pool, autocheck, health_status, and remediation events', () => {
    vi.useFakeTimers();
    const store = createTestStore({
      auth: { user: { id: 'u1', firstName: 'Old' }, loading: {}, error: {} },
      departments: { items: [{ id: 'd1', name: 'Eng' }], loading: {}, error: {} },
      vms: { items: [{ id: 'vm-1', name: 'Box1', department: { id: 'd1', name: 'Eng' } }], pendingActions: {}, loading: {}, error: {}, connectionStatus: {} },
      users: { items: [{ id: 'u1', firstName: 'Old' }], loading: {}, error: {} },
    });
    const svc = new RealTimeReduxService(store);

    // VM create/update/power/delete
    svc.handleVmEvent('create', { data: { id: 'vm-2', name: 'Box2', status: 'off' } });
    expect(store.getState().vms.items).toHaveLength(2);
    svc.handleVmEvent('power_on', { data: { id: 'vm-2', status: 'running' } });
    expect(store.getState().vms.items.find((v) => v.id === 'vm-2').status).toBe('running');
    svc.handleVmEvent('delete', { data: { id: 'vm-2' } });
    expect(store.getState().vms.items).toHaveLength(1);

    // User update cascades into auth.user when id matches
    svc.handleUserEvent('update', { data: { id: 'u1', firstName: 'Updated' } });
    expect(store.getState().users.items[0].firstName).toBe('Updated');
    expect(store.getState().auth.user.firstName).toBe('Updated');

    // Department rename cascades into VMs
    svc.handleDepartmentEvent('update', { data: { id: 'd1', name: 'Platform' } });
    expect(store.getState().departments.items[0].name).toBe('Platform');
    expect(store.getState().vms.items[0].department.name).toBe('Platform');

    // Firewall events
    svc.handleFirewallEvent('rule:created', { data: { vmId: 'vm-1', ruleId: 'r1', ruleName: 'SSH' } });
    expect(store.getState().firewall.lastEvent).toMatchObject({ vmId: 'vm-1', ruleId: 'r1' });
    svc.handleFirewallEvent('rule:deleted:department', { data: { departmentId: 'd1', ruleId: 'r2', ruleName: 'HTTP' } });
    expect(store.getState().firewall.lastEvent).toMatchObject({ departmentId: 'd1', ruleId: 'r2' });

    // Pool event broadcasts CustomEvent and debounces POOLS_QUERY
    const poolListener = vi.fn();
    window.addEventListener('infinibay:pools:changed', poolListener);
    svc.handlePoolEvent('scale', { data: { id: 'p1' } });
    expect(poolListener).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(400);
    expect(queryMock).toHaveBeenCalledTimes(1);
    window.removeEventListener('infinibay:pools:changed', poolListener);

    // AutoCheck issue-detected seeds vmHealthData + stable issue id + toast
    svc.handleAutoCheckEvent('issue-detected', {
      data: { vmId: 'vm-1', vmName: 'Box1', issueType: 'disk_space', severity: 'critical', description: 'Low disk' },
    });
    expect(store.getState().health.autoChecks['vm-1']['vm-1:disk_space']).toMatchObject({
      category: 'storage',
      status: 'failed',
    });
    expect(toastMock.error).toHaveBeenCalled();

    svc.handleAutoCheckEvent('remediation-available', { data: { description: 'Clean temp' } });
    expect(toastMock.info).toHaveBeenCalled();

    svc.handleHealthStatusEvent('change', { data: { vmId: 'vm-1', healthStatus: 'healthy' } });
    expect(toastMock.success).toHaveBeenCalled();

    // Remediation events
    svc.handleRemediationEvent('started', { data: { result: { description: 'Patch' } } });
    svc.handleRemediationEvent('requires-reboot', { data: { result: { description: 'Patch' } } });
    svc.handleRemediationEvent('failed', { data: { result: { description: 'Patch', reason: 'Locked' } } });
    svc.handleRemediationEvent('cancelled', { data: { result: { description: 'Patch' } } });
    expect(toastMock.warning).toHaveBeenCalled();
  });
});
