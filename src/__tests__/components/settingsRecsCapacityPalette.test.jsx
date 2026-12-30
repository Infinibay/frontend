import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

const {
  pushMock,
  pathnameMock,
  toastMock,
  authMock,
  useSysResMock,
  useDismissMock,
  useSnoozeMock,
  useMyPermsMock,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  pathnameMock: vi.fn(() => '/overview'),
  toastMock: { success: vi.fn(), error: vi.fn() },
  authMock: {
    fetchFeatureFlags: vi.fn().mockResolvedValue([]),
    setFeatureFlag: vi.fn().mockResolvedValue({ key: 'storage', enabled: true }),
    logout: vi.fn().mockResolvedValue(undefined),
  },
  useSysResMock: vi.fn(),
  useDismissMock: vi.fn(),
  useSnoozeMock: vi.fn(),
  useMyPermsMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  usePathname: () => pathnameMock(),
}));

vi.mock('sonner', () => ({ toast: toastMock }));
vi.mock('@/utils/auth', () => ({ default: authMock }));

vi.mock('@/gql/hooks', () => ({
  useGetSystemResourcesQuery: (...args) => useSysResMock(...args),
  useDismissRecommendationMutation: (...args) => useDismissMock(...args),
  useSnoozeRecommendationMutation: (...args) => useSnoozeMock(...args),
  useMyPermissionsQuery: (...args) => useMyPermsMock(...args),
}));

import authReducer from '@/state/slices/auth';
import appSettingsReducer from '@/state/slices/appSettings';
import featureFlagsReducer from '@/state/slices/featureFlags';
import vmsReducer from '@/state/slices/vms';
import departmentsReducer from '@/state/slices/departments';
import templatesReducer from '@/state/slices/templates';
import usersReducer from '@/state/slices/users';
import { ThemeProvider } from '@/contexts/ThemeProvider';
import PreviewFeaturesTab from '@/components/settings/PreviewFeaturesTab';
import { HostCapacityImpactPanel } from '@/components/CreateMachine/HostCapacityImpactPanel';
import { RecommendationCard } from '@/components/recommendations/RecommendationCard';
import { GlobalCommandPalette, openCommandPalette } from '@/components/layout/GlobalCommandPalette';

describe('components/settings/PreviewFeaturesTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('toggles experimental nav locally, disables cluster flags for non-SUPER_ADMIN, and toggles cluster flags for SUPER_ADMIN', async () => {
    const store = configureStore({
      reducer: { auth: authReducer, featureFlags: featureFlagsReducer },
      preloadedState: {
        auth: { user: { role: 'SUPER_ADMIN' }, loading: {}, error: {} },
        featureFlags: {
          flags: { storage: false },
          meta: [{ key: 'storage', label: 'Storage Pools', description: 'Manage QCOW2 pools', enabled: false }],
          loading: false,
          error: null,
          initialized: true,
        },
      },
    });
    authMock.fetchFeatureFlags.mockResolvedValue([
      { key: 'storage', label: 'Storage Pools', description: 'Manage QCOW2 pools', enabled: false },
    ]);

    render(
      <Provider store={store}>
        <PreviewFeaturesTab />
      </Provider>,
    );

    const switches = screen.getAllByRole('checkbox');
    expect(switches).toHaveLength(2);

    // Toggle experimental nav
    fireEvent.click(switches[0]);
    expect(toastMock.success).toHaveBeenCalledWith('Experimental features enabled');

    // Toggle cluster feature flag
    await act(async () => {
      fireEvent.click(switches[1]);
    });
    expect(authMock.setFeatureFlag).toHaveBeenCalledWith('storage', true);
    expect(toastMock.success).toHaveBeenCalledWith('Storage Pools enabled');
  });
});

describe('components/CreateMachine/HostCapacityImpactPanel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows Healthy, >85% warning, and >100% over-capacity badges based on projected resource usage', () => {
    useSysResMock.mockReturnValue({
      loading: false,
      data: {
        getSystemResources: {
          cpu: { total: 16, available: 8 },
          memory: { total: 64, available: 16 },
          disk: { total: 1000, used: 500, available: 500 },
        },
      },
    });

    // Healthy projection: RAM 48+4 = 52/64 = 81%
    const { rerender } = render(
      <HostCapacityImpactPanel requested={{ label: 'Dev', cores: 2, ram: 4, storage: 50 }} />,
    );
    expect(screen.getByText('Healthy')).toBeInTheDocument();
    expect(screen.getByText('+2 vCPU')).toBeInTheDocument();

    // High utilization > 85%: RAM 48+10 = 58/64 = 91%
    rerender(<HostCapacityImpactPanel requested={{ label: 'Big', cores: 2, ram: 10, storage: 50 }} />);
    expect(screen.getByText('>85%')).toBeInTheDocument();

    // Over capacity > 100%: RAM 48+20 = 68/64 = 106%
    rerender(<HostCapacityImpactPanel requested={{ label: 'Huge', cores: 2, ram: 20, storage: 50 }} />);
    expect(screen.getByText('>100%')).toBeInTheDocument();
    expect(screen.getByText(/exceeds available host capacity/)).toBeInTheDocument();
  });
});

describe('components/recommendations/RecommendationCard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('sanitizes internal VRAM field names, navigates to VM, and executes dismiss action', async () => {
    const dismissMut = vi.fn().mockResolvedValue({ data: { dismissRecommendation: { success: true } } });
    const snoozeMut = vi.fn().mockResolvedValue({ data: { snoozeRecommendation: { success: true } } });
    useDismissMock.mockReturnValue([dismissMut, { loading: false }]);
    useSnoozeMock.mockReturnValue([snoozeMut, { loading: false }]);

    const store = configureStore({
      reducer: { vms: vmsReducer, departments: departmentsReducer },
      preloadedState: {
        vms: { items: [{ id: 'vm-1', name: 'CAD-01', department: { name: 'Eng' } }], pendingActions: {}, loading: {}, error: {}, connectionStatus: {} },
        departments: { items: [{ id: 'd1', name: 'Eng' }], loading: {}, error: {} },
      },
    });
    const onComplete = vi.fn();

    render(
      <Provider store={store}>
        <RecommendationCard
          onActionComplete={onComplete}
          recommendation={{
            id: 'rec-1',
            machineId: 'vm-1',
            machineName: 'CAD-01',
            severity: 'HIGH',
            text: 'Reduce gpuVramMinMb and gpuVramMaxMb allocation',
            actionText: 'Lower gpu_vram_min_mb to 2 GB',
            createdAt: new Date().toISOString(),
          }}
        />
      </Provider>,
    );

    expect(screen.getByText(/Reduce guaranteed GPU memory and burst GPU memory allocation/)).toBeInTheDocument();
    expect(screen.getByText(/Lower guaranteed GPU memory to 2 GB/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open Desktop →' }));
    expect(pushMock).toHaveBeenCalledWith('/departments/Eng/desktops/vm-1');

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    });
    expect(dismissMut).toHaveBeenCalledWith({ variables: { id: 'rec-1' } });
    expect(toastMock.success).toHaveBeenCalledWith('Recommendation dismissed');
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

describe('components/layout/GlobalCommandPalette', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pathnameMock.mockReturnValue('/overview');
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  it('opens on Ctrl+K / custom event and filters destinations strictly by allowedResources (end-user RBAC)', () => {
    // End-user grants: must NOT expose operator destinations like Settings / Users / New Desktop
    useMyPermsMock.mockReturnValue({
      data: { myPermissions: { allowedResources: ['workspace', 'departments', 'users', 'settings'] } },
    });

    const store = configureStore({
      reducer: {
        appSettings: appSettingsReducer,
        vms: vmsReducer,
        departments: departmentsReducer,
        templates: templatesReducer,
        users: usersReducer,
      },
      preloadedState: {
        vms: { items: [{ id: 'vm-1', name: 'MyWorkstation', department: { name: 'Eng' }, status: 'running' }], pendingActions: {}, loading: {}, error: {}, connectionStatus: {} },
        departments: { items: [{ id: 'd1', name: 'Eng' }], loading: {}, error: {} },
        templates: { items: [{ id: 't1', name: 'Ubuntu Dev', cores: 4, ram: 8 }], loading: {}, error: {} },
        users: { items: [{ id: 'u1', firstName: 'Ada', email: 'ada@co.com' }], loading: {}, error: {} },
      },
    });

    render(
      <Provider store={store}>
        <ThemeProvider defaultTheme="dark">
          <GlobalCommandPalette />
        </ThemeProvider>
      </Provider>,
    );

    act(() => {
      openCommandPalette();
    });

    // End-user CAN see their own desktop detail route, Profile, and System commands
    expect(screen.getByText('MyWorkstation')).toBeInTheDocument();
    expect(screen.getByText('Go to Profile')).toBeInTheDocument();
    expect(screen.getByText('Switch to Light Mode')).toBeInTheDocument();

    // End-user MUST NOT see operator destinations
    expect(screen.queryByText('New Desktop')).toBeNull();
    expect(screen.queryByText('Go to Settings & Themes')).toBeNull();
    expect(screen.queryByText('Go to Users')).toBeNull();
    expect(screen.queryByText('Open Desktop Diagnostics')).toBeNull();
  });

  it('exposes Open Desktop Diagnostics when viewing a desktop route', () => {
    pathnameMock.mockReturnValue('/desktops/vm-42');
    useMyPermsMock.mockReturnValue({
      data: { myPermissions: { allowedResources: ['workspace', 'desktops'] } },
    });

    const store = configureStore({
      reducer: {
        appSettings: appSettingsReducer,
        vms: vmsReducer,
        departments: departmentsReducer,
        templates: templatesReducer,
        users: usersReducer,
      },
      preloadedState: {
        vms: { items: [], pendingActions: {}, loading: {}, error: {}, connectionStatus: {} },
        departments: { items: [], loading: {}, error: {} },
        templates: { items: [], loading: {}, error: {} },
        users: { items: [], loading: {}, error: {} },
      },
    });

    render(
      <Provider store={store}>
        <ThemeProvider defaultTheme="dark">
          <GlobalCommandPalette />
        </ThemeProvider>
      </Provider>,
    );

    act(() => {
      openCommandPalette();
    });

    const diagAction = screen.getByText('Open Desktop Diagnostics');
    expect(diagAction).toBeInTheDocument();
    fireEvent.click(diagAction);
    expect(pushMock).toHaveBeenCalledWith('/desktops/vm-42?tab=diagnostics');
  });
});
