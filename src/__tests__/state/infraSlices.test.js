import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';

const { queryMock, mutateMock, clearISOCacheMock } = vi.hoisted(() => ({
  queryMock: vi.fn(),
  mutateMock: vi.fn(),
  clearISOCacheMock: vi.fn().mockResolvedValue(true),
}));

vi.mock('@/apollo-client', () => ({
  default: {
    query: (...args) => queryMock(...args),
    mutate: (...args) => mutateMock(...args),
  },
}));

vi.mock('@/utils/cache-manager', () => ({
  clearISOCache: (...args) => clearISOCacheMock(...args),
}));

import healthReducer, {
  fetchVMHealthSnapshot,
  setVMHealthData,
  setVMMetrics,
  updateHealthScore,
  updateAutoCheck,
  addHealthIssue,
  setRemediationStatus,
  setFirewallStatus,
  updateFirewallService,
  setHealthTrends,
  clearVMHealthData,
  setLoading,
  setError,
  clearError as clearHealthError,
  selectVMHealthData,
  selectVMAutoChecks,
  selectVMHealthLoading,
  selectVMHealthError,
} from '@/state/slices/health';
import isoReducer, {
  fetchAvailableISOs,
  checkISOStatus,
  checkSystemReadiness,
  checkMultipleOSAvailability,
  fetchSupportedOSTypes,
  setUploadProgress,
  clearUploadProgress,
  updateISOAvailability,
  clearErrors as clearIsoErrors,
  selectOSAvailability,
  selectSystemReadiness,
} from '@/state/slices/iso';
import systemReducer, {
  fetchGraphics,
  clearErrors as clearSystemErrors,
  selectGraphics,
  selectSystemError,
} from '@/state/slices/system';
import templatesReducer, {
  fetchTemplates,
  createTemplate,
  updateTemplate,
  destroyTemplate,
} from '@/state/slices/templates';
import templateCategoriesReducer, {
  fetchTemplateCategories,
  createTemplateCategory,
  updateTemplateCategory,
  destroyTemplateCategory,
} from '@/state/slices/templateCategories';
import vmPortsReducer, {
  fetchVmPorts,
  clearError as clearVmPortsError,
  selectVmPortsError,
} from '@/state/slices/vmPorts';

describe('state/slices/health', () => {
  beforeEach(() => vi.clearAllMocks());

  it('fetches VM health snapshot, maps non-PASSED checks with stable references, and preserves metrics', async () => {
    const store = configureStore({ reducer: { health: healthReducer } });

    // Stable empty checks reference
    expect(selectVMAutoChecks(store.getState(), 'vm-1')).toBe(selectVMAutoChecks(store.getState(), 'vm-1'));

    store.dispatch(setVMMetrics({ vmId: 'vm-1', metrics: { cpu: { usage: 55 } } }));

    const snapshot = {
      timestamp: '2026-06-01T00:00:00Z',
      overallScore: 82,
      success: true,
      checks: [
        { checkName: 'disk_space', severity: 'WARNING', message: 'Low disk', timestamp: 't1' },
        { checkName: 'windows_defender', severity: 'FAILED', message: 'Disabled', timestamp: 't1' },
        { checkName: 'cpu_usage', severity: 'PASSED', message: 'OK', timestamp: 't1' },
        { checkName: 'custom_firewall_probe', severity: 'INFO', message: 'Note', timestamp: 't1' },
      ],
    };
    queryMock.mockResolvedValueOnce({ data: { getVMHealthStatus: snapshot } });
    await store.dispatch(fetchVMHealthSnapshot({ vmId: 'vm-1' }));

    const healthData = selectVMHealthData(store.getState(), 'vm-1');
    expect(healthData.overallScore).toBe(82);
    expect(healthData.metrics.cpu.usage).toBe(55); // preserved!
    expect(selectVMHealthLoading(store.getState(), 'vm-1')).toBe(false);

    const checks = selectVMAutoChecks(store.getState(), 'vm-1');
    expect(Object.keys(checks)).toEqual(['disk_space-0', 'windows_defender-1', 'custom_firewall_probe-3']);
    expect(checks['disk_space-0'].category).toBe('storage');
    expect(checks['windows_defender-1'].category).toBe('security');
    expect(checks['custom_firewall_probe-3'].category).toBe('firewall');

    // Identical refetch keeps exact object references (no flicker)
    queryMock.mockResolvedValueOnce({ data: { getVMHealthStatus: snapshot } });
    await store.dispatch(fetchVMHealthSnapshot({ vmId: 'vm-1' }));
    expect(selectVMHealthData(store.getState(), 'vm-1')).toBe(healthData);
    expect(selectVMAutoChecks(store.getState(), 'vm-1')).toBe(checks);

    // Per-VM error isolation on GraphQL error
    queryMock.mockResolvedValueOnce({ data: undefined, error: new Error('Agent unreachable') });
    await store.dispatch(fetchVMHealthSnapshot({ vmId: 'vm-2' }));
    expect(selectVMHealthError(store.getState(), 'vm-2')).toBe('Agent unreachable');
    expect(selectVMHealthError(store.getState(), 'vm-1')).toBeNull();

    // Sync reducers
    store.dispatch(setVMHealthData({ vmId: 'vm-3', data: { id: 'vm-3' } }));
    store.dispatch(updateHealthScore({ vmId: 'vm-3', score: 95 }));
    store.dispatch(updateAutoCheck({ vmId: 'vm-3', check: { id: 'c1', status: 'warning' } }));
    store.dispatch(addHealthIssue({ vmId: 'vm-3', issue: { id: 'i1', status: 'failed' } }));
    store.dispatch(setRemediationStatus({ remediationId: 'rem1', status: 'running' }));
    store.dispatch(setFirewallStatus({ vmId: 'vm-3', status: { services: [{ id: 'ssh', enabled: false }] } }));
    store.dispatch(updateFirewallService({ vmId: 'vm-3', serviceId: 'ssh', enabled: true }));
    expect(store.getState().health.firewallStatus['vm-3'].services[0].enabled).toBe(true);
    store.dispatch(setHealthTrends({ vmId: 'vm-3', trends: [80, 90] }));
    store.dispatch(clearVMHealthData({ vmId: 'vm-3' }));
    expect(selectVMHealthData(store.getState(), 'vm-3')).toBeUndefined();
    store.dispatch(setLoading(true));
    store.dispatch(setError('err'));
    store.dispatch(clearHealthError());
    expect(store.getState().health.error).toBeNull();
  });
});

describe('state/slices/iso, system, templates, templateCategories, vmPorts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('iso slice tracks ISOs, readiness, availability map, upload progress, and clears ISO cache on validation error', async () => {
    const store = configureStore({ reducer: { iso: isoReducer } });

    queryMock.mockResolvedValueOnce({
      data: { availableISOs: [{ id: 'i1', os: 'UBUNTU', isAvailable: true }] },
    });
    await store.dispatch(fetchAvailableISOs());
    expect(selectOSAvailability(store.getState(), 'UBUNTU')).toBe(true);

    queryMock.mockResolvedValueOnce({
      data: { checkSystemReadiness: { ready: true, availableOS: ['UBUNTU'], missingOS: ['WINDOWS11'] } },
    });
    await store.dispatch(checkSystemReadiness());
    expect(selectSystemReadiness(store.getState()).ready).toBe(true);
    expect(selectOSAvailability(store.getState(), 'WINDOWS11')).toBe(false);

    store.dispatch(updateISOAvailability({ os: 'WINDOWS11', available: true }));
    expect(selectOSAvailability(store.getState(), 'WINDOWS11')).toBe(true);
    expect(selectSystemReadiness(store.getState()).missingOS).toEqual([]);

    store.dispatch(updateISOAvailability({ os: 'UBUNTU', available: false }));
    expect(selectSystemReadiness(store.getState()).missingOS).toContain('UBUNTU');

    queryMock.mockResolvedValueOnce({ data: { checkISOStatus: { os: 'FEDORA', available: true } } });
    await store.dispatch(checkISOStatus('FEDORA'));
    expect(selectOSAvailability(store.getState(), 'FEDORA')).toBe(true);

    queryMock.mockResolvedValueOnce({ data: { checkMultipleOSAvailability: [{ os: 'WINDOWS10', available: false }] } });
    await store.dispatch(checkMultipleOSAvailability(['WINDOWS10']));

    queryMock.mockResolvedValueOnce({ data: { getSupportedOSTypes: ['UBUNTU', 'FEDORA'] } });
    await store.dispatch(fetchSupportedOSTypes());
    expect(store.getState().iso.supportedOSTypes).toEqual(['UBUNTU', 'FEDORA']);

    // Validation error triggers clearISOCache
    queryMock.mockResolvedValueOnce({ error: new Error('GRAPHQL_VALIDATION_FAILED: bad field') });
    await store.dispatch(fetchAvailableISOs());
    expect(clearISOCacheMock).toHaveBeenCalledTimes(1);

    store.dispatch(setUploadProgress({ percent: 50 }));
    expect(store.getState().iso.uploadProgress).toEqual({ percent: 50 });
    store.dispatch(clearUploadProgress());
    store.dispatch(clearIsoErrors());
    expect(store.getState().iso.error.fetch).toBeNull();
  });

  it('system slice fetches graphics and handles Apollo v4 singular error + null data (regression)', async () => {
    const store = configureStore({ reducer: { system: systemReducer } });

    queryMock.mockResolvedValueOnce({ data: { getGraphics: [{ id: 'g1', name: 'RTX 4090' }] } });
    await store.dispatch(fetchGraphics());
    expect(selectGraphics(store.getState())).toEqual([{ id: 'g1', name: 'RTX 4090' }]);

    // Apollo v4 singular error with undefined data must surface clean message instead of TypeError
    queryMock.mockResolvedValueOnce({ data: undefined, error: new Error('GPU probe unavailable') });
    await store.dispatch(fetchGraphics());
    expect(selectSystemError(store.getState())).toBe('GPU probe unavailable');

    store.dispatch(clearSystemErrors());
    expect(selectSystemError(store.getState())).toBeNull();
  });

  it('templates and templateCategories slices handle full CRUD lifecycles', async () => {
    const store = configureStore({
      reducer: { templates: templatesReducer, templateCategories: templateCategoriesReducer },
    });

    queryMock.mockResolvedValueOnce({ data: { machineTemplates: [{ id: 't1', name: 'Dev' }] } });
    await store.dispatch(fetchTemplates());
    mutateMock.mockResolvedValueOnce({ data: { createMachineTemplate: { id: 't2', name: 'GPU' } } });
    await store.dispatch(createTemplate({ name: 'GPU' }));
    mutateMock.mockResolvedValueOnce({ data: { updateMachineTemplate: { id: 't2', name: 'GPU v2' } } });
    await store.dispatch(updateTemplate({ id: 't2', input: { name: 'GPU v2' } }));
    mutateMock.mockResolvedValueOnce({ data: { destroyMachineTemplate: true } });
    await store.dispatch(destroyTemplate('t2'));
    expect(store.getState().templates.items).toEqual([{ id: 't1', name: 'Dev' }]);

    queryMock.mockResolvedValueOnce({ data: { machineTemplateCategories: [{ id: 'c1', name: 'Eng' }] } });
    await store.dispatch(fetchTemplateCategories());
    mutateMock.mockResolvedValueOnce({ data: { createMachineTemplateCategory: { id: 'c2', name: 'AI' } } });
    await store.dispatch(createTemplateCategory({ name: 'AI' }));
    mutateMock.mockResolvedValueOnce({ data: { updateMachineTemplateCategory: { id: 'c2', name: 'ML' } } });
    await store.dispatch(updateTemplateCategory({ id: 'c2', input: { name: 'ML' } }));
    mutateMock.mockResolvedValueOnce({ data: { destroyMachineTemplateCategory: true } });
    await store.dispatch(destroyTemplateCategory('c2'));
    expect(store.getState().templateCategories.items).toEqual([{ id: 'c1', name: 'Eng' }]);
  });

  it('vmPorts slice rejects explicitly with feature unavailable message and supports clearError', async () => {
    const store = configureStore({ reducer: { vmPorts: vmPortsReducer } });
    await store.dispatch(fetchVmPorts());
    expect(selectVmPortsError(store.getState())).toContain('not available');
    store.dispatch(clearVmPortsError());
    expect(selectVmPortsError(store.getState())).toBeNull();
  });
});
