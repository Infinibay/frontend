import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
  act,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

const {
  routerPushMock,
  routerReplaceMock,
  useQueryMock,
  useMutationMock,
  clientQueryMock,
  clientMutateMock,
  useGetNodeInventoryQueryMock,
  restartMachineMock,
  createSnapshotMock,
  openConsoleMock,
  useRealtimeRefetchMock,
  usePageHeaderMock,
  authValidateTokenMock,
  authFetchCurrentUserMock,
  toastSuccessMock,
  toastErrorMock,
  toastWarningMock,
  runSelfHealFixMock,
} = vi.hoisted(() => ({
  routerPushMock: vi.fn(),
  routerReplaceMock: vi.fn(),
  useQueryMock: vi.fn(),
  useMutationMock: vi.fn(),
  clientQueryMock: vi.fn(),
  clientMutateMock: vi.fn(),
  useGetNodeInventoryQueryMock: vi.fn(),
  restartMachineMock: vi.fn(),
  createSnapshotMock: vi.fn(),
  openConsoleMock: vi.fn(),
  useRealtimeRefetchMock: vi.fn(),
  usePageHeaderMock: vi.fn(),
  authValidateTokenMock: vi.fn(),
  authFetchCurrentUserMock: vi.fn(),
  toastSuccessMock: vi.fn(),
  toastErrorMock: vi.fn(),
  toastWarningMock: vi.fn(),
  runSelfHealFixMock: vi.fn(),
}));

const stableRouter = {
  push: routerPushMock,
  replace: routerReplaceMock,
};

vi.mock('next/navigation', () => ({
  useRouter: () => stableRouter,
  usePathname: () => '/',
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (...args) => useQueryMock(...args),
  useMutation: (...args) => useMutationMock(...args),
}));

vi.mock('@/apollo-client', () => ({
  default: {
    query: (...args) => clientQueryMock(...args),
    mutate: (...args) => clientMutateMock(...args),
  },
}));

vi.mock('@/gql/hooks', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useGetNodeInventoryQuery: (...args) => useGetNodeInventoryQueryMock(...args),
    useRestartMachineMutation: () => [restartMachineMock, { loading: false }],
    useCreateSnapshotMutation: () => [createSnapshotMock, { loading: false }],
  };
});

vi.mock('@/hooks/useOpenConsole', () => ({
  useOpenConsole: () => openConsoleMock,
}));

vi.mock('@/hooks/useRealtimeRefetch', () => {
  const useHook = (...args) => useRealtimeRefetchMock(...args);
  return {
    useRealtimeRefetch: useHook,
    default: useHook,
  };
});

vi.mock('@/hooks/usePageHeader', () => ({
  usePageHeader: (...args) => usePageHeaderMock(...args),
}));

vi.mock('@/utils/auth', () => ({
  default: {
    validateToken: (...args) => authValidateTokenMock(...args),
    fetchCurrentUser: (...args) => authFetchCurrentUserMock(...args),
  },
}));

vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), {
    success: (...args) => toastSuccessMock(...args),
    error: (...args) => toastErrorMock(...args),
    warning: (...args) => toastWarningMock(...args),
  }),
}));

vi.mock('@/components/CreateMachine/CreateDesktopModal', () => ({
  CreateDesktopModal: ({ open, onClose }) =>
    open ? (
      <div role="dialog" aria-label="Create New Desktop" data-testid="create-desktop-modal">
        <span>Create New Desktop Wizard</span>
        <button type="button" onClick={onClose}>
          Close Wizard
        </button>
      </div>
    ) : null,
}));

import vmsReducer, {
  realTimeVmCreated,
  realTimeVmUpdated,
  realTimeVmStatusChanged,
  realTimeVmDeleted,
} from '@/state/slices/vms';
import departmentsReducer from '@/state/slices/departments';
import authReducer from '@/state/slices/auth';
import appSettingsReducer from '@/state/slices/appSettings';
import healthReducer from '@/state/slices/health';

import OverviewPage from '@/app/overview/page.js';
import DesktopsPage from '@/app/desktops/page.js';
import HomePage from '@/app/page.js';

// ---------------------------------------------------------------------------
// Test Helpers & Fixtures
// ---------------------------------------------------------------------------

const DEPT_ENG = { id: 'dept-eng', name: 'Engineering', ipSubnet: '10.10.1.0/24' };
const DEPT_DESIGN = { id: 'dept-design', name: 'Design', ipSubnet: '10.10.2.0/24' };

function makeVm(overrides = {}) {
  const id = overrides.id || 'vm-1';
  return {
    id,
    name: overrides.name || 'Workstation-01',
    status: 'running',
    setupComplete: true,
    goldenImageBuildId: null,
    os: 'windows11',
    localIP: '10.10.1.42',
    cpuCores: 8,
    ramGB: 16,
    configuration: {
      os: overrides.os || 'windows11',
      cores: overrides.cpuCores ?? 8,
      ram: (overrides.ramGB ?? 16) * 1024,
      storage: 120,
      gpuMode: 'shared',
      gpuVramMinMb: 2048,
      gpuVramMaxMb: 8192,
      ...(overrides.configuration || {}),
    },
    user: {
      id: 'user-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@infinibay.local',
    },
    department: DEPT_ENG,
    ...overrides,
  };
}

function makeStore({
  vms = {},
  departments = {},
  auth = {},
  appSettings = {},
  health = {},
} = {}) {
  const now = Date.now();
  return configureStore({
    reducer: {
      vms: vmsReducer,
      departments: departmentsReducer,
      auth: authReducer,
      appSettings: appSettingsReducer,
      health: healthReducer,
    },
    preloadedState: {
      vms: {
        items: [],
        lastUpdated: now,
        selectedMachine: null,
        connectionStatus: {
          isConnected: true,
          lastError: null,
          lastSuccessfulFetch: now,
          retryCount: 0,
        },
        pendingActions: {},
        loading: {
          fetch: false,
          create: false,
          delete: false,
          play: false,
          pause: false,
          stop: false,
          move: false,
        },
        error: {
          fetch: null,
          create: null,
          delete: null,
          play: null,
          pause: null,
          stop: null,
          move: null,
        },
        ...vms,
      },
      departments: {
        items: [DEPT_ENG, DEPT_DESIGN],
        lastUpdated: now,
        loading: {
          fetch: false,
          fetchOne: false,
          fetchByName: false,
          create: false,
          delete: false,
          updateName: false,
          updateFirewallPolicy: false,
        },
        error: {
          fetch: null,
          fetchOne: null,
          fetchByName: null,
          create: null,
          delete: null,
          updateName: null,
          updateFirewallPolicy: null,
        },
        ...departments,
      },
      auth: {
        isLoggedIn: true,
        token: 'tok-123',
        refreshToken: null,
        expiresIn: null,
        socketNamespace: 'user_1',
        user: {
          id: 'u-admin',
          firstName: 'Andres',
          lastName: 'Ops',
          email: 'andres@infinibay.local',
          role: 'ADMIN',
          roleId: null,
          avatar: null,
        },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
        ...auth,
      },
      appSettings: {
        settings: {
          theme: 'dark',
          wallpaper: null,
          logoUrl: null,
          interfaceSize: 'md',
          themePreset: null,
          accentColor: null,
          accent2Color: null,
          accent3Color: null,
          brandName: null,
          desktopsView: 'table',
          departmentsView: 'grid',
          ...(appSettings.settings || {}),
        },
        loading: { fetch: false, update: false },
        error: { fetch: null, update: null },
        initialized: true,
        ...appSettings,
      },
      health: {
        vmHealthData: {},
        autoChecks: {},
        remediations: {},
        activeRemediations: {},
        healthTrends: {},
        firewallStatus: {},
        isLoading: false,
        error: null,
        loadingByVm: {},
        errorByVm: {},
        lastUpdated: {},
        ...health,
      },
    },
  });
}

function getQueryName(doc) {
  return doc?.definitions?.[0]?.name?.value || '';
}

function renderWithStore(ui, store) {
  return render(<Provider store={store}>{ui}</Provider>);
}

function setupDefaultMocks({
  nodeData = {
    nodes: [{ id: 'node-1', status: 'online' }, { id: 'node-2', status: 'online' }],
    nodeInventorySummary: { staleNodes: 0 },
  },
  sessionData = {
    socketConnectionStats: {
      totalConnections: 0,
      activeConnections: 0,
      connections: [],
    },
  },
  diagData = { systemDiagnostics: [] },
  snapshotByMachineId = {},
} = {}) {
  const refetchNodes = vi.fn().mockResolvedValue({ data: nodeData });
  const refetchSessions = vi.fn().mockResolvedValue({ data: sessionData });
  const refetchDiag = vi.fn().mockResolvedValue({ data: diagData });

  useGetNodeInventoryQueryMock.mockReturnValue({
    data: nodeData,
    loading: false,
    refetch: refetchNodes,
  });

  useQueryMock.mockImplementation((doc, options = {}) => {
    const name = getQueryName(doc);
    if (name === 'OverviewSocketConnectionStats') {
      return { data: sessionData, loading: false, refetch: refetchSessions };
    }
    if (name === 'OverviewSystemDiagnostics') {
      return { data: diagData, loading: false, refetch: refetchDiag };
    }
    if (name === 'DesktopsInspectorHealthSnapshot') {
      if (options?.skip) {
        return { data: undefined, loading: false, refetch: vi.fn() };
      }
      const machineId = options?.variables?.machineId;
      return {
        data: snapshotByMachineId[machineId] || { latestVMHealthSnapshot: null },
        loading: false,
        refetch: vi.fn(),
      };
    }
    return { data: undefined, loading: false, refetch: vi.fn() };
  });

  useMutationMock.mockReturnValue([runSelfHealFixMock, { loading: false }]);

  clientQueryMock.mockImplementation(({ query }) => {
    const name = getQueryName(query);
    if (name === 'Machines') {
      return Promise.resolve({ data: { machines: [] } });
    }
    if (name === 'Departments') {
      return Promise.resolve({ data: { departments: [DEPT_ENG, DEPT_DESIGN] } });
    }
    return Promise.resolve({ data: {} });
  });

  clientMutateMock.mockImplementation(({ mutation }) => {
    const name = getQueryName(mutation);
    if (name === 'PowerOn') return Promise.resolve({ data: { powerOn: { success: true, message: 'OK' } } });
    if (name === 'Suspend') return Promise.resolve({ data: { suspend: { success: true, message: 'OK' } } });
    if (name === 'PowerOff') return Promise.resolve({ data: { powerOff: { success: true, message: 'OK' } } });
    if (name === 'DestroyMachine') return Promise.resolve({ data: { destroyMachine: { success: true } } });
    return Promise.resolve({ data: {} });
  });

  restartMachineMock.mockResolvedValue({ data: { restartMachine: { success: true } } });
  createSnapshotMock.mockResolvedValue({ data: { createSnapshot: { success: true } } });
  runSelfHealFixMock.mockResolvedValue({
    data: { runSelfHealFix: { success: true, message: 'Fixed cleanly', fixedCount: 1 } },
  });

  return { refetchNodes, refetchSessions, refetchDiag };
}

beforeEach(() => {
  vi.clearAllMocks();
  Element.prototype.scrollIntoView = vi.fn();
  if (typeof globalThis.IntersectionObserver === 'undefined') {
    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  setupDefaultMocks();
});

afterEach(() => {
  vi.useRealTimers();
});

// ===========================================================================
// 1. OVERVIEW PAGE
// ===========================================================================

describe('OverviewPage (src/app/overview/page.js)', () => {
  it('renders initial loading skeleton when vms are loading and list is empty', () => {
    const store = makeStore({
      vms: {
        items: [],
        lastUpdated: null,
        loading: { fetch: true, create: false, delete: false, play: false, pause: false, stop: false, move: false },
      },
    });

    const { container } = renderWithStore(<OverviewPage />, store);

    expect(screen.getByText('Welcome back, Andres')).toBeInTheDocument();
    expect(screen.getByText(/System healthy · 2 hosts online/)).toBeInTheDocument();
    // Skeleton grid renders 3 cards and suppresses EmptyState & Running now section
    expect(container.querySelectorAll('.studio-card')).toHaveLength(3);
    expect(screen.queryByText('Your workspace is ready')).toBeNull();
    expect(screen.queryByText('Running now')).toBeNull();
  });

  it('renders error alert and retries failed slices on Retry click', async () => {
    const store = makeStore({
      vms: {
        items: [],
        lastUpdated: Date.now(),
        error: {
          fetch: 'Backend GraphQL unreachable',
          create: null,
          delete: null,
          play: null,
          pause: null,
          stop: null,
          move: null,
        },
      },
      departments: {
        items: [],
        lastUpdated: Date.now(),
        error: {
          fetch: 'Departments query failed',
          fetchOne: null,
          fetchByName: null,
          create: null,
          delete: null,
          updateName: null,
          updateFirewallPolicy: null,
        },
      },
    });

    renderWithStore(<OverviewPage />, store);

    expect(screen.getByText("Couldn't load workspace overview")).toBeInTheDocument();
    expect(screen.getByText('Backend GraphQL unreachable')).toBeInTheDocument();
    expect(screen.queryByText('Your workspace is ready')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));

    await waitFor(() => {
      const calledQueries = clientQueryMock.mock.calls.map(([arg]) =>
        String(getQueryName(arg.query) || '').toLowerCase(),
      );
      expect(calledQueries).toContain('machines');
      expect(calledQueries).toContain('departments');
    });
  });

  it('renders truly empty state and opens CreateDesktopModal on "New Desktop" click', () => {
    const store = makeStore({ vms: { items: [] } });
    renderWithStore(<OverviewPage />, store);

    expect(screen.getByText('Your workspace is ready')).toBeInTheDocument();
    expect(screen.queryByTestId('create-desktop-modal')).toBeNull();

    // EmptyState has its own "New Desktop" CTA button (in addition to header button)
    const newDesktopButtons = screen.getAllByRole('button', { name: /New Desktop/i });
    expect(newDesktopButtons.length).toBeGreaterThanOrEqual(2);

    fireEvent.click(newDesktopButtons[1]);
    expect(screen.getByTestId('create-desktop-modal')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close Wizard' }));
    expect(screen.queryByTestId('create-desktop-modal')).toBeNull();
  });

  it('renders full lifecycle state matrix cleanly across sections, isolates building/starting, and formats summary & RTT', () => {
    setupDefaultMocks({
      sessionData: {
        socketConnectionStats: {
          totalConnections: 1,
          activeConnections: 1,
          connections: [
            {
              vmId: 'vm-ready',
              isConnected: true,
              lastMessageTime: Date.now(),
              keepAlive: { averageRtt: 42 },
            },
          ],
        },
      },
    });

    const vms = [
      makeVm({ id: 'vm-building', name: 'Build-Box', status: 'building', setupComplete: false }),
      makeVm({ id: 'vm-starting', name: 'Start-Box', status: 'starting', setupComplete: true }),
      makeVm({ id: 'vm-installing', name: 'Install-Box', status: 'running', setupComplete: false }),
      makeVm({ id: 'vm-ready', name: 'Ready-Box', status: 'running', setupComplete: true }),
      makeVm({ id: 'vm-ready-idle', name: 'Idle-Ready-Box', status: 'running', setupComplete: true }),
      makeVm({ id: 'vm-paused', name: 'Paused-Box', status: 'paused', setupComplete: true }),
      makeVm({ id: 'vm-off', name: 'Off-Box', status: 'off', setupComplete: true }),
      makeVm({ id: 'vm-error', name: 'Error-Box', status: 'error', setupComplete: true }),
      makeVm({ id: 'vm-locked', name: 'Locked-Box', status: 'off', goldenImageBuildId: 'gib-1', setupComplete: true }),
      makeVm({ id: 'vm-locked-run', name: 'Locked-Run-Box', status: 'running', goldenImageBuildId: 'gib-2', setupComplete: true }),
    ];

    const store = makeStore({ vms: { items: vms } });
    renderWithStore(<OverviewPage />, store);

    // Top summary line: 4 running, 2 in progress (mixed building + starting), 4 off or paused, 1 active session
    const summaryContainer = screen.getByText(/off or paused/i).closest('div');
    expect(summaryContainer).toHaveTextContent('4 running');
    expect(summaryContainer).toHaveTextContent('2 in progress');
    expect(summaryContainer).toHaveTextContent('4 off or paused');
    expect(summaryContainer).toHaveTextContent('1 active session');

    // Locate sections by headings
    const runningSection = screen.getByRole('heading', { name: 'Running now' }).closest('section');
    const buildingSection = screen.getByRole('heading', { name: 'Building & Starting' }).closest('section');
    const standbySection = screen.getByRole('heading', { name: 'Paused & Off' }).closest('section');

    // Running now section assertions
    expect(within(runningSection).getByText('Install-Box')).toBeInTheDocument();
    expect(within(runningSection).getByText('Installing OS…')).toBeInTheDocument();
    const viewInstallBtns = within(runningSection).getAllByRole('button', { name: /View Install/i });
    expect(viewInstallBtns.length).toBeGreaterThanOrEqual(1);
    viewInstallBtns.forEach((btn) => expect(btn).toBeEnabled());

    expect(within(runningSection).getByText('Ready-Box')).toBeInTheDocument();
    expect(within(runningSection).getByText('Connected · 42ms')).toBeInTheDocument();
    const idleCard = within(runningSection).getByText('Idle-Ready-Box').closest('.studio-card');
    expect(within(idleCard).getByText('Ready for login')).toBeInTheDocument();

    // Locked running VM has disabled Connect button
    const lockedRunCard = within(runningSection).getByText('Locked-Run-Box').closest('.studio-card');
    expect(within(lockedRunCard).getByRole('button', { name: /^Connect$/i })).toBeDisabled();

    // Building & Starting section assertions: ONLY building & starting, NO Start button!
    expect(within(buildingSection).getByText('Build-Box')).toBeInTheDocument();
    expect(within(buildingSection).getByText('Provisioning disk & OS…')).toBeInTheDocument();
    expect(within(buildingSection).getByText('Start-Box')).toBeInTheDocument();
    expect(within(buildingSection).getByText('Starting desktop…')).toBeInTheDocument();
    expect(within(buildingSection).queryByRole('button', { name: /^Start$/i })).toBeNull();
    expect(within(buildingSection).queryByRole('button', { name: /^Resume$/i })).toBeNull();

    // Paused & Off section assertions: MUST NOT contain building/starting VMs
    expect(within(standbySection).queryByText('Build-Box')).toBeNull();
    expect(within(standbySection).queryByText('Start-Box')).toBeNull();

    const pausedCard = within(standbySection).getByText('Paused-Box').closest('.studio-card');
    expect(within(pausedCard).getByRole('button', { name: /^Resume$/i })).toBeEnabled();

    const offCard = within(standbySection).getByText('Off-Box').closest('.studio-card');
    expect(within(offCard).getByRole('button', { name: /^Start$/i })).toBeEnabled();

    const errorCard = within(standbySection).getByText('Error-Box').closest('.studio-card');
    expect(within(errorCard).getByText('Error')).toBeInTheDocument();
    expect(within(errorCard).getByRole('button', { name: /^Start$/i })).toBeEnabled();

    const lockedCard = within(standbySection).getByText('Locked-Box').closest('.studio-card');
    expect(within(lockedCard).getByText('Building image')).toBeInTheDocument();
    expect(within(lockedCard).getByRole('button', { name: /^Start$/i })).toBeDisabled();
  });

  it('uses "building" label in top summary when all in-progress VMs are building', () => {
    const store = makeStore({
      vms: {
        items: [makeVm({ id: 'vm-b1', name: 'Only-Building', status: 'building', setupComplete: false })],
      },
    });
    renderWithStore(<OverviewPage />, store);

    const summary = screen.getByText(/off or paused/i).closest('span');
    expect(summary).toHaveTextContent('0 running, 1 building, 0 off or paused');
    expect(screen.getByText('No desktops running right now')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Paused & Off' })).toBeNull();
  });

  it('handles Start, Resume, Connect, View Install, desktop name navigation, and All Desktops clicks', async () => {
    const vmReady = makeVm({ id: 'vm-ready', name: 'Ready-Box', status: 'running', setupComplete: true });
    const vmInstall = makeVm({ id: 'vm-install', name: 'Install-Box', status: 'running', setupComplete: false });
    const vmPaused = makeVm({ id: 'vm-paused', name: 'Paused-Box', status: 'paused', setupComplete: true });
    const vmOff = makeVm({ id: 'vm-off', name: 'Off-Box', status: 'off', setupComplete: true, department: null });
    const vmBuild = makeVm({ id: 'vm-build', name: 'Build-Box', status: 'building', setupComplete: false });

    const store = makeStore({
      vms: { items: [vmReady, vmInstall, vmPaused, vmOff, vmBuild] },
    });
    renderWithStore(<OverviewPage />, store);

    // "All Desktops" navigation
    fireEvent.click(screen.getByRole('button', { name: /All Desktops/i }));
    expect(routerPushMock).toHaveBeenCalledWith('/desktops');

    // Click Connect on Ready-Box
    const readyCard = screen.getByText('Ready-Box').closest('.studio-card');
    const connectButtons = within(readyCard).getAllByRole('button', { name: /Connect/i });
    fireEvent.click(connectButtons[connectButtons.length - 1]);
    expect(openConsoleMock).toHaveBeenCalledWith(expect.objectContaining({ id: 'vm-ready' }));

    // Click View Install on Install-Box
    const installCard = screen.getByText('Install-Box').closest('.studio-card');
    const viewInstallButtons = within(installCard).getAllByRole('button', { name: /View Install/i });
    fireEvent.click(viewInstallButtons[viewInstallButtons.length - 1]);
    expect(openConsoleMock).toHaveBeenCalledWith(expect.objectContaining({ id: 'vm-install' }));

    // Click desktop name navigation (with department and without department)
    fireEvent.click(screen.getByText('Ready-Box').closest('button'));
    expect(routerPushMock).toHaveBeenCalledWith('/departments/Engineering/desktops/vm-ready');

    fireEvent.click(screen.getByText('Build-Box').closest('button'));
    expect(routerPushMock).toHaveBeenCalledWith('/departments/Engineering/desktops/vm-build');

    fireEvent.click(screen.getByText('Off-Box').closest('button'));
    expect(routerPushMock).toHaveBeenCalledWith('/desktops/vm-off');

    // Click Resume on Paused-Box -> dispatches playVm -> PowerOn mutation -> toast
    const pausedCard = screen.getByText('Paused-Box').closest('.studio-card');
    fireEvent.click(within(pausedCard).getByRole('button', { name: /^Resume$/i }));
    await waitFor(() => {
      expect(clientMutateMock).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'vm-paused' } }),
      );
      expect(toastSuccessMock).toHaveBeenCalledWith('Resumed Paused-Box');
    });

    // Click Start on Off-Box -> dispatches playVm -> PowerOn mutation -> toast
    const offCard = screen.getByText('Off-Box').closest('.studio-card');
    fireEvent.click(within(offCard).getByRole('button', { name: /^Start$/i }));
    await waitFor(() => {
      expect(clientMutateMock).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'vm-off' } }),
      );
      expect(toastSuccessMock).toHaveBeenCalledWith('Started Off-Box');
    });
  });

  it('handles Self-Heal attention pill, single fix, batch fix, recheck, and manual review clicks', async () => {
    const diagnostics = [
      {
        id: 'diag-1',
        category: 'vm',
        severity: 'high',
        title: 'Desktop stuck in error state',
        description: 'Reset power state cleanly.',
        fixAction: 'RESET_ERROR_VM',
        fixLabel: 'Reset VM',
        targetId: 'vm-err-1',
        autoFixable: true,
        href: null,
      },
      {
        id: 'diag-2',
        category: 'storage',
        severity: 'medium',
        title: 'Shared folder not mounted',
        description: 'Mount shared storage across running desktops.',
        fixAction: 'MOUNT_SHARED_STORAGE',
        fixLabel: 'Mount storage',
        targetId: 'dept-eng',
        autoFixable: true,
        href: null,
      },
      {
        id: 'diag-3',
        category: 'recommendations',
        severity: 'low',
        title: 'Pending optimization recommendations',
        description: 'Review recommendations manually.',
        fixAction: 'OPEN_NOTIFICATIONS',
        fixLabel: 'Review',
        targetId: null,
        autoFixable: false,
        href: '/notification',
      },
    ];

    const { refetchNodes, refetchDiag } = setupDefaultMocks({
      nodeData: {
        nodes: [{ id: 'n1', status: 'online' }],
        nodeInventorySummary: { staleNodes: 1 },
      },
      diagData: { systemDiagnostics: diagnostics },
    });

    const store = makeStore({
      vms: { items: [makeVm({ id: 'vm-1', name: 'Alpha', status: 'running' })] },
    });
    renderWithStore(<OverviewPage />, store);

    // 3 diagnostics + 1 synthetic stale-nodes-inventory item = 4 items
    const attentionPill = screen.getByRole('button', {
      name: /4 items need attention · Show details/i,
    });
    fireEvent.click(attentionPill);

    // Expanded Self-Heal drawer should list all 4 findings
    expect(screen.getByText('Desktop stuck in error state')).toBeInTheDocument();
    expect(screen.getByText('Shared folder not mounted')).toBeInTheDocument();
    expect(screen.getByText('Pending optimization recommendations')).toBeInTheDocument();
    expect(
      screen.getByText('1 infrastructure node is offline or stale'),
    ).toBeInTheDocument();

    // 1. Click Re-check
    fireEvent.click(screen.getByRole('button', { name: /Re-check/i }));
    await waitFor(() => {
      expect(refetchDiag).toHaveBeenCalledTimes(1);
      expect(refetchNodes).toHaveBeenCalledTimes(1);
    });

    // 2. Click single Fix on first auto-fixable item
    const fixButtons = screen.getAllByRole('button', { name: /^Fix$/i });
    expect(fixButtons).toHaveLength(2);
    fireEvent.click(fixButtons[0]);

    await waitFor(() => {
      expect(runSelfHealFixMock).toHaveBeenCalledWith({
        variables: { fixAction: 'RESET_ERROR_VM', targetId: 'vm-err-1' },
      });
      expect(toastSuccessMock).toHaveBeenCalledWith('Fixed cleanly');
      expect(refetchDiag).toHaveBeenCalledTimes(2);
      expect(refetchNodes).toHaveBeenCalledTimes(2);
    });

    // 3. Click single Fix when backend returns success: false -> toast.error
    runSelfHealFixMock.mockResolvedValueOnce({
      data: { runSelfHealFix: { success: false, message: 'Agent offline', fixedCount: 0 } },
    });
    fireEvent.click(fixButtons[1]);
    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith('Agent offline');
    });

    // 4. Click batch "Apply Selected Fixes (2)"
    runSelfHealFixMock.mockClear();
    toastSuccessMock.mockClear();
    runSelfHealFixMock.mockResolvedValue({
      data: { runSelfHealFix: { success: true, message: 'OK', fixedCount: 1 } },
    });

    fireEvent.click(screen.getByRole('button', { name: /Apply Selected Fixes \(2\)/i }));
    await waitFor(() => {
      expect(runSelfHealFixMock).toHaveBeenCalledTimes(2);
      expect(runSelfHealFixMock).toHaveBeenCalledWith({
        variables: { fixAction: 'RESET_ERROR_VM', targetId: 'vm-err-1' },
      });
      expect(runSelfHealFixMock).toHaveBeenCalledWith({
        variables: { fixAction: 'MOUNT_SHARED_STORAGE', targetId: 'dept-eng' },
      });
      expect(toastSuccessMock).toHaveBeenCalledWith('Applied 2 fixes successfully.');
    });

    // 5. Click Review on manual-review stale node item -> navigates to /infrastructure
    const reviewButtons = screen.getAllByRole('button', { name: /^Review$/i });
    expect(reviewButtons).toHaveLength(2);
    fireEvent.click(reviewButtons[0]);
    expect(routerPushMock).toHaveBeenCalledWith('/infrastructure');
  });

  it('registers useRealtimeRefetch for vms, agent_connections, and nodes and moves cards live on Redux/WebSocket events without unmounting', async () => {
    const { refetchNodes, refetchSessions, refetchDiag } = setupDefaultMocks();
    const store = makeStore({ vms: { items: [] } });

    renderWithStore(<OverviewPage />, store);

    // Verify useRealtimeRefetch subscriptions
    const registeredResources = useRealtimeRefetchMock.mock.calls.map(([res]) => res);
    expect(registeredResources).toEqual(
      expect.arrayContaining(['vms', 'agent_connections', 'nodes']),
    );

    const vmsSub = useRealtimeRefetchMock.mock.calls.find(([res]) => res === 'vms');
    const agentSub = useRealtimeRefetchMock.mock.calls.find(([res]) => res === 'agent_connections');
    const nodesSub = useRealtimeRefetchMock.mock.calls.find(([res]) => res === 'nodes');

    expect(agentSub[2]).toMatchObject({ actions: ['update'] });
    expect(nodesSub[2]).toMatchObject({ actions: ['update', 'delete'] });

    // Invoke registered realtime callbacks and assert refetches trigger
    act(() => {
      vmsSub[1]();
      agentSub[1]();
      nodesSub[1]();
    });

    await waitFor(() => {
      expect(refetchSessions).toHaveBeenCalledTimes(2); // vms + agent_connections
      expect(refetchDiag).toHaveBeenCalledTimes(1);
      expect(refetchNodes).toHaveBeenCalledTimes(1);
      expect(clientQueryMock).toHaveBeenCalled();
    });

    // Live lifecycle transitions WITHOUT unmounting!
    // 1. Created as 'building' -> appears ONLY in "Building & Starting", NO Start button
    act(() => {
      store.dispatch(
        realTimeVmCreated(
          makeVm({ id: 'vm-live', name: 'Live-Win11', status: 'building', setupComplete: false }),
        ),
      );
    });

    let buildingSection = screen.getByRole('heading', { name: 'Building & Starting' }).closest('section');
    expect(within(buildingSection).getByText('Live-Win11')).toBeInTheDocument();
    expect(within(buildingSection).getByText('Provisioning disk & OS…')).toBeInTheDocument();
    expect(within(buildingSection).queryByRole('button', { name: /^Start$/i })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Paused & Off' })).toBeNull();
    expect(screen.getByText(/off or paused/i).closest('span')).toHaveTextContent('0 running, 1 building, 0 off or paused');

    // 2. Updated to 'starting' -> stays in "Building & Starting", summary says "in progress"
    act(() => {
      store.dispatch(realTimeVmUpdated({ id: 'vm-live', status: 'starting' }));
    });
    buildingSection = screen.getByRole('heading', { name: 'Building & Starting' }).closest('section');
    expect(within(buildingSection).getByText('Starting desktop…')).toBeInTheDocument();
    expect(screen.getByText(/off or paused/i).closest('span')).toHaveTextContent('0 running, 1 in progress, 0 off or paused');

    // 3. Updated to 'running' (setupComplete: false) -> moves to "Running now" with Installing OS… + View Install
    act(() => {
      store.dispatch(realTimeVmUpdated({ id: 'vm-live', status: 'running', setupComplete: false }));
    });
    expect(screen.queryByRole('heading', { name: 'Building & Starting' })).toBeNull();
    let runningSection = screen.getByRole('heading', { name: 'Running now' }).closest('section');
    expect(within(runningSection).getByText('Live-Win11')).toBeInTheDocument();
    expect(within(runningSection).getByText('Installing OS…')).toBeInTheDocument();
    expect(within(runningSection).getAllByRole('button', { name: /View Install/i })[0]).toBeEnabled();

    // 4. Updated to setupComplete: true -> stays in "Running now" with Ready for login + Connect
    act(() => {
      store.dispatch(realTimeVmUpdated({ id: 'vm-live', setupComplete: true }));
    });
    runningSection = screen.getByRole('heading', { name: 'Running now' }).closest('section');
    expect(within(runningSection).queryByText('Installing OS…')).toBeNull();
    expect(within(runningSection).getByText('Ready for login')).toBeInTheDocument();
    expect(within(runningSection).getAllByRole('button', { name: /^Connect$/i })[0]).toBeEnabled();

    // 5. Status changed: suspend -> moves to "Paused & Off" with Resume button
    act(() => {
      store.dispatch(realTimeVmStatusChanged({ id: 'vm-live', action: 'suspend', status: 'suspended' }));
    });
    expect(screen.getByText('No desktops running right now')).toBeInTheDocument();
    let standbySection = screen.getByRole('heading', { name: 'Paused & Off' }).closest('section');
    expect(within(standbySection).getByText('Live-Win11')).toBeInTheDocument();
    expect(within(standbySection).getByRole('button', { name: /^Resume$/i })).toBeEnabled();

    // 6. Status changed: power_off -> stays in "Paused & Off" with Start button
    act(() => {
      store.dispatch(realTimeVmStatusChanged({ id: 'vm-live', action: 'power_off', status: 'off' }));
    });
    standbySection = screen.getByRole('heading', { name: 'Paused & Off' }).closest('section');
    expect(within(standbySection).getByRole('button', { name: /^Start$/i })).toBeEnabled();

    // 7. Status changed: power_on -> moves back to "Running now" with Connect button
    act(() => {
      store.dispatch(realTimeVmStatusChanged({ id: 'vm-live', action: 'power_on', status: 'running' }));
    });
    expect(screen.queryByRole('heading', { name: 'Paused & Off' })).toBeNull();
    runningSection = screen.getByRole('heading', { name: 'Running now' }).closest('section');
    expect(within(runningSection).getByText('Live-Win11')).toBeInTheDocument();

    // 8. Deleted -> removed cleanly and empty state appears
    act(() => {
      store.dispatch(realTimeVmDeleted({ id: 'vm-live' }));
    });
    expect(screen.queryByText('Live-Win11')).toBeNull();
    expect(screen.getByText('Your workspace is ready')).toBeInTheDocument();
  });
});

// ===========================================================================
// 2. DESKTOPS PAGE
// ===========================================================================

describe('DesktopsPage (src/app/desktops/page.js)', () => {
  it('renders loading skeleton, error alert with Retry, and empty state with New Desktop modal', async () => {
    // 1. Loading skeleton
    const loadingStore = makeStore({
      vms: {
        items: [],
        lastUpdated: null,
        loading: { fetch: true, create: false, delete: false, play: false, pause: false, stop: false, move: false },
      },
    });
    const { container, unmount } = renderWithStore(<DesktopsPage />, loadingStore);
    expect(container.querySelectorAll('.studio-card')).toHaveLength(2);
    expect(screen.queryByText('No desktops created yet')).toBeNull();
    unmount();

    // 2. Error alert + Retry click
    const errorStore = makeStore({
      vms: {
        items: [],
        lastUpdated: Date.now(),
        error: {
          fetch: 'VMs fetch timed out',
          create: null,
          delete: null,
          play: null,
          pause: null,
          stop: null,
          move: null,
        },
      },
    });
    const errRender = renderWithStore(<DesktopsPage />, errorStore);
    expect(screen.getByText("Couldn't load desktops")).toBeInTheDocument();
    expect(screen.getByText('VMs fetch timed out')).toBeInTheDocument();
    expect(screen.queryByText('No desktops created yet')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    await waitFor(() => {
      expect(clientQueryMock).toHaveBeenCalled();
    });
    errRender.unmount();

    // 3. Truly empty state + New Desktop modal
    const emptyStore = makeStore({ vms: { items: [] } });
    renderWithStore(<DesktopsPage />, emptyStore);
    expect(screen.getByText('No desktops created yet')).toBeInTheDocument();
    const newButtons = screen.getAllByRole('button', { name: /New Desktop/i });
    fireEvent.click(newButtons[newButtons.length - 1]);
    expect(screen.getByTestId('create-desktop-modal')).toBeInTheDocument();
  });

  it('toggles between Split Studio and Monitor Wall modes and invokes wall actions', () => {
    const vms = [
      makeVm({ id: 'vm-1', name: 'Studio-One', status: 'running', setupComplete: true }),
      makeVm({ id: 'vm-2', name: 'Studio-Two', status: 'off', setupComplete: true }),
    ];
    const store = makeStore({ vms: { items: vms } });
    renderWithStore(<DesktopsPage />, store);

    // Initially Split Studio
    expect(screen.getByText('Workstations (2)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Full Studio/i })).toBeInTheDocument();

    // Toggle to Monitor Wall
    fireEvent.click(screen.getByRole('button', { name: /Monitor Wall/i }));
    expect(store.getState().appSettings.settings.desktopsView).toBe('grid');
    expect(screen.queryByText('Workstations (2)')).toBeNull();
    expect(screen.queryByRole('button', { name: /Full Studio/i })).toBeNull();

    // Monitor Wall cards render Console button and desktop name link
    const consoleButtons = screen.getAllByRole('button', { name: /^Console$/i });
    expect(consoleButtons).toHaveLength(2);
    fireEvent.click(consoleButtons[0]);
    expect(routerPushMock).toHaveBeenCalledWith(
      '/departments/Engineering/desktops/vm-1?tab=console',
    );

    // Toggle back to Split Studio
    fireEvent.click(screen.getByRole('button', { name: /Split Studio/i }));
    expect(store.getState().appSettings.settings.desktopsView).toBe('table');
    expect(screen.getByText('Workstations (2)')).toBeInTheDocument();
  });

  it('filters by search query, status pills (building NOT under Off), department select, and Clear filters', () => {
    const vms = [
      makeVm({
        id: 'vm-run',
        name: 'Render-Node',
        status: 'running',
        setupComplete: true,
        localIP: '10.10.1.10',
        os: 'windows11',
        department: DEPT_ENG,
      }),
      makeVm({
        id: 'vm-pause',
        name: 'Figma-Desk',
        status: 'paused',
        setupComplete: true,
        localIP: '10.10.2.20',
        os: 'ubuntu',
        department: DEPT_DESIGN,
        user: { id: 'u-2', firstName: 'Grace', lastName: 'Hopper', email: 'grace@infinibay.local' },
      }),
      makeVm({
        id: 'vm-off',
        name: 'Cold-Box',
        status: 'off',
        setupComplete: true,
        localIP: '10.10.1.30',
        os: 'fedora',
        department: DEPT_ENG,
      }),
      makeVm({
        id: 'vm-build',
        name: 'New-Build-Box',
        status: 'building',
        setupComplete: false,
        localIP: '10.10.1.40',
        os: 'windows11',
        department: DEPT_ENG,
      }),
    ];

    const store = makeStore({ vms: { items: vms } });
    renderWithStore(<DesktopsPage />, store);

    expect(screen.getByText('Workstations (4)')).toBeInTheDocument();

    // Status pill: Running
    fireEvent.click(screen.getByRole('button', { name: /^running$/i }));
    expect(screen.getByText('Workstations (1)')).toBeInTheDocument();
    expect(screen.getAllByText('Render-Node').length).toBeGreaterThan(0);
    expect(screen.queryByText('New-Build-Box')).toBeNull();

    // Status pill: Paused
    fireEvent.click(screen.getByRole('button', { name: /^paused$/i }));
    expect(screen.getByText('Workstations (1)')).toBeInTheDocument();
    expect(screen.getAllByText('Figma-Desk').length).toBeGreaterThan(0);

    // Status pill: Off — CRITICAL: building VM MUST NOT appear under Off!
    fireEvent.click(screen.getByRole('button', { name: /^off$/i }));
    expect(screen.getByText('Workstations (1)')).toBeInTheDocument();
    expect(screen.getAllByText('Cold-Box').length).toBeGreaterThan(0);
    expect(screen.queryByText('New-Build-Box')).toBeNull();

    // Back to All
    fireEvent.click(screen.getByRole('button', { name: /^all$/i }));
    expect(screen.getByText('Workstations (4)')).toBeInTheDocument();

    // Department filter via StudioSelect
    fireEvent.click(screen.getByRole('button', { name: 'Filter by department' }));
    fireEvent.click(screen.getByRole('option', { name: /Design/i }));
    expect(screen.getByText('Workstations (1)')).toBeInTheDocument();
    expect(screen.getAllByText('Figma-Desk').length).toBeGreaterThan(0);

    // Search query matching nothing -> empty filter state + Clear filters button
    const searchInput = screen.getByPlaceholderText(/Search by name, owner, IP, or OS/i);
    fireEvent.change(searchInput, { target: { value: 'does-not-exist-xyz' } });
    expect(screen.getByText('No desktops match your filters')).toBeInTheDocument();

    // Click Clear filters
    const clearButtons = screen.getAllByRole('button', { name: /Clear filters/i });
    fireEvent.click(clearButtons[clearButtons.length - 1]);
    expect(screen.getByText('Workstations (4)')).toBeInTheDocument();
    expect(searchInput).toHaveValue('');

    // Search by owner name & IP
    fireEvent.change(searchInput, { target: { value: 'Grace' } });
    expect(screen.getByText('Workstations (1)')).toBeInTheDocument();
    expect(screen.getAllByText('Figma-Desk').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByText('Workstations (4)')).toBeInTheDocument();
  });

  it('supports keyboard navigation (ArrowDown, ArrowUp, Enter) and ignores keys inside inputs', () => {
    const vms = [
      makeVm({ id: 'vm-1', name: 'Alpha-Desk', status: 'running' }),
      makeVm({ id: 'vm-2', name: 'Beta-Desk', status: 'off' }),
      makeVm({ id: 'vm-3', name: 'Gamma-Desk', status: 'paused' }),
    ];
    const store = makeStore({ vms: { items: vms } });
    renderWithStore(<DesktopsPage />, store);

    const getInspectorHeading = () => screen.getByRole('heading', { level: 2 }).textContent;
    expect(getInspectorHeading()).toBe('Alpha-Desk');

    // ArrowDown -> Beta-Desk
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(getInspectorHeading()).toBe('Beta-Desk');

    // ArrowDown -> Gamma-Desk
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(getInspectorHeading()).toBe('Gamma-Desk');

    // ArrowDown wraps -> Alpha-Desk
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(getInspectorHeading()).toBe('Alpha-Desk');

    // ArrowUp wraps -> Gamma-Desk
    fireEvent.keyDown(window, { key: 'ArrowUp' });
    expect(getInspectorHeading()).toBe('Gamma-Desk');

    // Enter navigates to inspected VM Full Studio
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(routerPushMock).toHaveBeenCalledWith('/departments/Engineering/desktops/vm-3');

    // Focus inside search input -> ArrowDown should NOT change selection
    const searchInput = screen.getByPlaceholderText(/Search by name, owner, IP, or OS/i);
    searchInput.focus();
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(getInspectorHeading()).toBe('Gamma-Desk');
  });

  it('supports checkbox selection and batch Start / Pause / Stop / Cancel while skipping locked VMs', async () => {
    const vms = [
      makeVm({ id: 'vm-1', name: 'Desk-A', status: 'off' }),
      makeVm({ id: 'vm-2', name: 'Desk-B', status: 'running' }),
      makeVm({ id: 'vm-3', name: 'Desk-Locked', status: 'off', goldenImageBuildId: 'gib-9' }),
    ];
    const store = makeStore({ vms: { items: vms } });
    renderWithStore(<DesktopsPage />, store);

    // Select Desk-A and Desk-Locked -> batch Start should only fire for Desk-A
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Desk-A' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Desk-Locked' }));
    expect(screen.getByText('2 selected for batch power action')).toBeInTheDocument();

    const batchBar = screen.getByText('2 selected for batch power action').parentElement;
    fireEvent.click(within(batchBar).getByRole('button', { name: /^Start$/i }));

    await waitFor(() => {
      expect(clientMutateMock).toHaveBeenCalledTimes(1);
      expect(clientMutateMock).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'vm-1' } }),
      );
    });
    expect(screen.queryByText(/selected for batch power action/i)).toBeNull();

    // Select Desk-B -> batch Pause
    clientMutateMock.mockClear();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Desk-B' }));
    const pauseBar = screen.getByText('1 selected for batch power action').parentElement;
    fireEvent.click(within(pauseBar).getByRole('button', { name: /^Pause$/i }));
    await waitFor(() => {
      expect(clientMutateMock).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'vm-2' } }),
      );
    });

    // Select Desk-B -> batch Stop
    clientMutateMock.mockClear();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Desk-B' }));
    const stopBar = screen.getByText('1 selected for batch power action').parentElement;
    fireEvent.click(within(stopBar).getByRole('button', { name: /^Stop$/i }));
    await waitFor(() => {
      expect(clientMutateMock).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'vm-2' } }),
      );
    });

    // Select Desk-A -> Cancel clears selection without mutating
    clientMutateMock.mockClear();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Desk-A' }));
    const cancelBar = screen.getByText('1 selected for batch power action').parentElement;
    fireEvent.click(within(cancelBar).getByRole('button', { name: /^Cancel$/i }));
    expect(screen.queryByText(/selected for batch power action/i)).toBeNull();
    expect(clientMutateMock).not.toHaveBeenCalled();
  });

  it('enforces exact row & inspector button states across building, installing, running, paused, off, and locked', async () => {
    const vms = [
      makeVm({ id: 'vm-building', name: 'Row-Building', status: 'building', setupComplete: false }),
      makeVm({ id: 'vm-installing', name: 'Row-Installing', status: 'running', setupComplete: false }),
      makeVm({ id: 'vm-running', name: 'Row-Running', status: 'running', setupComplete: true }),
      makeVm({ id: 'vm-paused', name: 'Row-Paused', status: 'paused', setupComplete: true }),
      makeVm({ id: 'vm-off', name: 'Row-Off', status: 'off', setupComplete: true }),
      makeVm({ id: 'vm-locked', name: 'Row-Locked', status: 'off', goldenImageBuildId: 'gib-1' }),
    ];

    const store = makeStore({
      vms: { items: vms },
      health: {
        vmHealthData: {
          'vm-running': {
            metrics: { cpu: { usage: 37.4 }, memory: { usage: 50 } },
          },
        },
      },
    });
    renderWithStore(<DesktopsPage />, store);

    const getRow = (name) =>
      screen.getByRole('checkbox', { name: `Select ${name}` }).closest('div.cursor-pointer');
    const getInspector = () =>
      screen.getByRole('button', { name: /Full Studio/i }).closest('.studio-card');

    // --- 1. BUILDING (initially inspected) ---
    const buildRow = getRow('Row-Building');
    expect(within(buildRow).getByRole('button', { name: /Building…/i })).toBeDisabled();
    expect(within(buildRow).queryByRole('button', { name: /^Start$/i })).toBeNull();

    let inspector = getInspector();
    expect(within(inspector).getByRole('heading', { level: 2 })).toHaveTextContent('Row-Building');
    expect(within(inspector).getByRole('button', { name: /Building…/i })).toBeDisabled();
    // Inspector Start icon button MUST be disabled (no clickable Start!)
    expect(within(inspector).getByRole('button', { name: /^Start$/i })).toBeDisabled();
    expect(within(inspector).getByRole('button', { name: /^Reboot$/i })).toBeDisabled();
    expect(within(inspector).getByRole('button', { name: /^Stop$/i })).toBeDisabled();

    // --- 2. INSTALLING ---
    const installRow = getRow('Row-Installing');
    const rowViewInstall = within(installRow).getByRole('button', { name: /View Install/i });
    expect(rowViewInstall).toBeEnabled();
    expect(within(installRow).queryByRole('button', { name: /^Start$/i })).toBeNull();
    fireEvent.click(rowViewInstall);
    expect(openConsoleMock).toHaveBeenCalledWith(expect.objectContaining({ id: 'vm-installing' }));

    fireEvent.click(installRow);
    inspector = getInspector();
    expect(within(inspector).getByRole('heading', { level: 2 })).toHaveTextContent('Row-Installing');
    const inspViewInstallBtns = within(inspector).getAllByRole('button', { name: /View Install/i });
    expect(inspViewInstallBtns[inspViewInstallBtns.length - 1]).toBeEnabled();
    expect(within(inspector).queryByRole('button', { name: /^Start$/i })).toBeNull();
    expect(within(inspector).getByRole('button', { name: /^Pause$/i })).toBeEnabled();
    expect(within(inspector).getByRole('button', { name: /^Reboot$/i })).toBeEnabled();
    expect(within(inspector).getByRole('button', { name: /^Stop$/i })).toBeEnabled();

    // --- 3. RUNNING (READY) ---
    const runRow = getRow('Row-Running');
    expect(within(runRow).getByRole('button', { name: /^Connect$/i })).toBeEnabled();
    fireEvent.click(runRow);
    inspector = getInspector();
    expect(within(inspector).getByRole('heading', { level: 2 })).toHaveTextContent('Row-Running');
    expect(within(inspector).getByText('37% live')).toBeInTheDocument();
    expect(within(inspector).getByText('8.0G used')).toBeInTheDocument();

    const inspConnectBtns = within(inspector).getAllByRole('button', { name: /^Connect$/i });
    fireEvent.click(inspConnectBtns[inspConnectBtns.length - 1]);
    expect(openConsoleMock).toHaveBeenCalledWith(expect.objectContaining({ id: 'vm-running' }));

    // Reboot & Save Undo Point & Tune Hardware & Console clicks
    fireEvent.click(within(inspector).getByRole('button', { name: /^Reboot$/i }));
    await waitFor(() => {
      expect(restartMachineMock).toHaveBeenCalledWith({ variables: { id: 'vm-running' } });
    });

    fireEvent.click(within(inspector).getByRole('button', { name: /Save Undo Point/i }));
    await waitFor(() => {
      expect(createSnapshotMock).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: expect.objectContaining({
            input: expect.objectContaining({ machineId: 'vm-running' }),
          }),
        }),
      );
    });

    fireEvent.click(within(inspector).getByRole('button', { name: /Tune Hardware & VRAM/i }));
    expect(routerPushMock).toHaveBeenCalledWith(
      '/departments/Engineering/desktops/vm-running?tab=hardware',
    );

    fireEvent.click(within(inspector).getByRole('button', { name: /^Console$/i }));
    expect(routerPushMock).toHaveBeenCalledWith(
      '/departments/Engineering/desktops/vm-running?tab=console',
    );

    // --- 4. PAUSED ---
    const pausedRow = getRow('Row-Paused');
    expect(within(pausedRow).getByRole('button', { name: /^Resume$/i })).toBeEnabled();
    fireEvent.click(pausedRow);
    inspector = getInspector();
    expect(within(inspector).getByRole('heading', { level: 2 })).toHaveTextContent('Row-Paused');
    const resumeButtons = within(inspector).getAllByRole('button', { name: /^Resume$/i });
    expect(resumeButtons[resumeButtons.length - 1]).toBeEnabled();
    expect(within(inspector).getByRole('button', { name: /^Start$/i })).toBeEnabled();
    expect(within(inspector).getByRole('button', { name: /^Reboot$/i })).toBeDisabled();
    expect(within(inspector).getByRole('button', { name: /^Stop$/i })).toBeEnabled();

    // --- 5. OFF ---
    const offRow = getRow('Row-Off');
    expect(within(offRow).getByRole('button', { name: /^Start$/i })).toBeEnabled();
    fireEvent.click(offRow);
    inspector = getInspector();
    expect(within(inspector).getByRole('heading', { level: 2 })).toHaveTextContent('Row-Off');
    expect(within(inspector).getAllByRole('button', { name: /^Start$/i }).every((b) => !b.disabled)).toBe(true);
    expect(within(inspector).getByRole('button', { name: /^Reboot$/i })).toBeDisabled();
    expect(within(inspector).getByRole('button', { name: /^Stop$/i })).toBeDisabled();

    // --- 6. LOCKED ---
    const lockedRow = getRow('Row-Locked');
    expect(within(lockedRow).getByRole('button', { name: /^Start$/i })).toBeDisabled();
    fireEvent.click(lockedRow);
    inspector = getInspector();
    expect(within(inspector).getByRole('heading', { level: 2 })).toHaveTextContent('Row-Locked');
    within(inspector)
      .getAllByRole('button', { name: /^Start$/i })
      .forEach((btn) => expect(btn).toBeDisabled());
    expect(within(inspector).getByRole('button', { name: /^Reboot$/i })).toBeDisabled();
    expect(within(inspector).getByRole('button', { name: /^Stop$/i })).toBeDisabled();
    expect(within(inspector).getByRole('button', { name: /Save Undo Point/i })).toBeDisabled();
    expect(within(inspector).getByRole('button', { name: 'Delete Row-Locked' })).toBeDisabled();
  });

  it('handles Delete dialog open, cancel, and confirm clicks', async () => {
    const vms = [
      makeVm({ id: 'vm-del', name: 'Disposable-Box', status: 'off' }),
      makeVm({ id: 'vm-keep', name: 'Keeper-Box', status: 'running' }),
    ];
    const store = makeStore({ vms: { items: vms } });
    renderWithStore(<DesktopsPage />, store);

    // Open Delete dialog
    fireEvent.click(screen.getByRole('button', { name: 'Delete Disposable-Box' }));
    expect(screen.getByText('Delete "Disposable-Box"?')).toBeInTheDocument();
    expect(
      screen.getByText(/This permanently removes Disposable-Box and all its disk data./i),
    ).toBeInTheDocument();

    // Cancel closes without deleting
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    await waitFor(() => {
      expect(screen.queryByText('Delete "Disposable-Box"?')).toBeNull();
    });
    expect(clientMutateMock).not.toHaveBeenCalled();

    // Re-open and confirm delete
    fireEvent.click(screen.getByRole('button', { name: 'Delete Disposable-Box' }));
    expect(screen.getByText('Delete "Disposable-Box"?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Delete desktop$/i }));

    await waitFor(() => {
      expect(clientMutateMock).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'vm-del' } }),
      );
      expect(toastSuccessMock).toHaveBeenCalledWith('Deleted Disposable-Box');
      expect(screen.queryByText('Delete "Disposable-Box"?')).toBeNull();
    });

    // Deleted VM is gone and inspector falls back to Keeper-Box
    expect(screen.queryByRole('checkbox', { name: 'Select Disposable-Box' })).toBeNull();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Keeper-Box');
  });

  it('updates row and inspector live on Redux/WebSocket events without unmounting', () => {
    const vms = [
      makeVm({ id: 'vm-stream', name: 'Stream-Box', status: 'building', setupComplete: false }),
      makeVm({ id: 'vm-other', name: 'Backup-Box', status: 'off', setupComplete: true }),
    ];
    const store = makeStore({ vms: { items: vms } });
    renderWithStore(<DesktopsPage />, store);

    const getRow = (name) =>
      screen.getByRole('checkbox', { name: `Select ${name}` }).closest('div.cursor-pointer');
    const getInspector = () =>
      screen.getByRole('button', { name: /Full Studio/i }).closest('.studio-card');

    // Initially building in both row and inspector
    expect(within(getRow('Stream-Box')).getByRole('button', { name: /Building…/i })).toBeDisabled();
    expect(within(getInspector()).getByRole('button', { name: /Building…/i })).toBeDisabled();

    // Select checkbox on Stream-Box to also verify selection cleanup on delete later
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Stream-Box' }));
    expect(screen.getByText('1 selected for batch power action')).toBeInTheDocument();

    // 1. building -> running (installing)
    act(() => {
      store.dispatch(realTimeVmUpdated({ id: 'vm-stream', status: 'running', setupComplete: false }));
    });
    expect(within(getRow('Stream-Box')).getByRole('button', { name: /View Install/i })).toBeEnabled();
    expect(
      within(getInspector()).getAllByRole('button', { name: /View Install/i })[0],
    ).toBeEnabled();

    // 2. installing -> running (ready)
    act(() => {
      store.dispatch(realTimeVmUpdated({ id: 'vm-stream', setupComplete: true }));
    });
    expect(within(getRow('Stream-Box')).getByRole('button', { name: /^Connect$/i })).toBeEnabled();
    expect(within(getInspector()).getAllByRole('button', { name: /^Connect$/i })[0]).toBeEnabled();
    expect(within(getInspector()).getByRole('button', { name: /^Reboot$/i })).toBeEnabled();

    // 3. suspend -> paused
    act(() => {
      store.dispatch(
        realTimeVmStatusChanged({ id: 'vm-stream', action: 'suspend', status: 'suspended' }),
      );
    });
    expect(within(getRow('Stream-Box')).getByRole('button', { name: /^Resume$/i })).toBeEnabled();
    expect(within(getInspector()).getByRole('button', { name: /^Reboot$/i })).toBeDisabled();
    expect(within(getInspector()).getByRole('button', { name: /^Stop$/i })).toBeEnabled();

    // 4. power_off -> off
    act(() => {
      store.dispatch(
        realTimeVmStatusChanged({ id: 'vm-stream', action: 'power_off', status: 'off' }),
      );
    });
    expect(within(getRow('Stream-Box')).getByRole('button', { name: /^Start$/i })).toBeEnabled();
    expect(within(getInspector()).getByRole('button', { name: /^Stop$/i })).toBeDisabled();

    // 5. deleted -> row disappears, batch dock cleans up, inspector shifts to Backup-Box
    act(() => {
      store.dispatch(realTimeVmDeleted({ id: 'vm-stream' }));
    });
    expect(screen.queryByRole('checkbox', { name: 'Select Stream-Box' })).toBeNull();
    expect(screen.queryByText(/selected for batch power action/i)).toBeNull();
    expect(within(getInspector()).getByRole('heading', { level: 2 })).toHaveTextContent('Backup-Box');
  });
});

// ===========================================================================
// 3. ROOT HOME PAGE
// ===========================================================================

describe('HomePage (src/app/page.js)', () => {
  it('redirects operators (ADMIN and SUPER_ADMIN) to /overview', async () => {
    authValidateTokenMock.mockResolvedValue(true);

    const adminStore = makeStore({
      auth: { user: { id: 'u1', role: 'ADMIN', firstName: 'Ops' } },
    });
    const first = renderWithStore(<HomePage />, adminStore);
    expect(screen.getByText('Signing you in…')).toBeInTheDocument();

    await waitFor(() => {
      expect(routerReplaceMock).toHaveBeenCalledWith('/overview');
    });
    expect(authFetchCurrentUserMock).not.toHaveBeenCalled();
    first.unmount();

    routerReplaceMock.mockClear();
    const superAdminStore = makeStore({
      auth: { user: { id: 'u2', role: 'SUPER_ADMIN', firstName: 'Root' } },
    });
    renderWithStore(<HomePage />, superAdminStore);

    await waitFor(() => {
      expect(routerReplaceMock).toHaveBeenCalledWith('/overview');
    });
  });

  it('redirects end users (USER) to /workspace', async () => {
    authValidateTokenMock.mockResolvedValue(true);

    const userStore = makeStore({
      auth: { user: { id: 'u3', role: 'USER', firstName: 'EndUser' } },
    });
    renderWithStore(<HomePage />, userStore);

    await waitFor(() => {
      expect(routerReplaceMock).toHaveBeenCalledWith('/workspace');
    });
    expect(authFetchCurrentUserMock).not.toHaveBeenCalled();
  });

  it('fetches current user when token is valid but Redux user role is not hydrated yet', async () => {
    authValidateTokenMock.mockResolvedValue(true);
    authFetchCurrentUserMock.mockResolvedValueOnce({
      id: 'u-hydrated',
      role: 'USER',
      firstName: 'Hydrated',
    });

    const unhydratedStore = makeStore({
      auth: { user: { id: null, role: null, firstName: null } },
    });
    renderWithStore(<HomePage />, unhydratedStore);

    await waitFor(() => {
      expect(authFetchCurrentUserMock).toHaveBeenCalledTimes(1);
      expect(routerReplaceMock).toHaveBeenCalledWith('/workspace');
    });
  });

  it('redirects to /auth/sign-in when token is invalid or hydrated user fetch fails', async () => {
    authValidateTokenMock.mockResolvedValueOnce(false);
    const invalidStore = makeStore({
      auth: { user: { id: 'u1', role: 'ADMIN' } },
    });
    const first = renderWithStore(<HomePage />, invalidStore);

    await waitFor(() => {
      expect(routerReplaceMock).toHaveBeenCalledWith('/auth/sign-in');
    });
    first.unmount();

    routerReplaceMock.mockClear();
    authValidateTokenMock.mockResolvedValueOnce(true);
    authFetchCurrentUserMock.mockRejectedValueOnce(new Error('Unauthorized'));
    const failedFetchStore = makeStore({
      auth: { user: { id: null, role: null } },
    });
    renderWithStore(<HomePage />, failedFetchStore);

    await waitFor(() => {
      expect(routerReplaceMock).toHaveBeenCalledWith('/auth/sign-in');
    });
  });
});
