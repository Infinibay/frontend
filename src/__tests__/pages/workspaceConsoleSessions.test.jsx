import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client';

const {
  routerPushMock,
  toastMock,
  usePageHeaderMock,
  openConsoleMock,
  canMock,
  apolloClientQueryMock,
  apolloClientMutateMock,
  apolloUseQueryMock,
  apolloUseMutationMock,
  powerOnMachineMock,
  powerOffMachineMock,
  restartMachineMock,
  suspendMachineMock,
  createSnapshotMock,
  useGlobalPendingRecsQueryMock,
  useDismissRecMutationMock,
  useSnoozeRecMutationMock,
  subscribeToAllResourceEventsMock,
  fetchCurrentUserAuthMock,
} = vi.hoisted(() => ({
  routerPushMock: vi.fn(),
  toastMock: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  }),
  usePageHeaderMock: vi.fn(),
  openConsoleMock: vi.fn(),
  canMock: vi.fn(),
  apolloClientQueryMock: vi.fn(),
  apolloClientMutateMock: vi.fn(),
  apolloUseQueryMock: vi.fn(),
  apolloUseMutationMock: vi.fn(),
  powerOnMachineMock: vi.fn(),
  powerOffMachineMock: vi.fn(),
  restartMachineMock: vi.fn(),
  suspendMachineMock: vi.fn(),
  createSnapshotMock: vi.fn(),
  useGlobalPendingRecsQueryMock: vi.fn(),
  useDismissRecMutationMock: vi.fn(),
  useSnoozeRecMutationMock: vi.fn(),
  subscribeToAllResourceEventsMock: vi.fn(),
  fetchCurrentUserAuthMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: routerPushMock, replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/workspace',
}));

vi.mock('sonner', () => ({
  toast: toastMock,
}));

vi.mock('@/hooks/usePageHeader', () => ({
  usePageHeader: (...args) => usePageHeaderMock(...args),
}));

vi.mock('@/hooks/useOpenConsole', () => ({
  useOpenConsole: () => openConsoleMock,
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ can: canMock }),
}));

vi.mock('@/apollo-client', () => ({
  default: {
    query: (...args) => apolloClientQueryMock(...args),
    mutate: (...args) => apolloClientMutateMock(...args),
  },
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (...args) => apolloUseQueryMock(...args),
  useMutation: (...args) => apolloUseMutationMock(...args),
}));

vi.mock('@/gql/hooks', () => ({
  MachinesDocument: {
    kind: 'Document',
    definitions: [{ kind: 'OperationDefinition', name: { value: 'Machines' } }],
  },
  CreateMachineDocument: {
    kind: 'Document',
    definitions: [{ kind: 'OperationDefinition', name: { value: 'CreateMachine' } }],
  },
  PowerOnDocument: {
    kind: 'Document',
    definitions: [{ kind: 'OperationDefinition', name: { value: 'PowerOn' } }],
  },
  PowerOffDocument: {
    kind: 'Document',
    definitions: [{ kind: 'OperationDefinition', name: { value: 'PowerOff' } }],
  },
  SuspendDocument: {
    kind: 'Document',
    definitions: [{ kind: 'OperationDefinition', name: { value: 'Suspend' } }],
  },
  MoveMachineDocument: {
    kind: 'Document',
    definitions: [{ kind: 'OperationDefinition', name: { value: 'MoveMachine' } }],
  },
  DestroyMachineDocument: {
    kind: 'Document',
    definitions: [{ kind: 'OperationDefinition', name: { value: 'DestroyMachine' } }],
  },
  UpdateUserDocument: {
    kind: 'Document',
    definitions: [{ kind: 'OperationDefinition', name: { value: 'UpdateUser' } }],
  },
  usePowerOnMachineMutation: () => [powerOnMachineMock],
  usePowerOffMachineMutation: () => [powerOffMachineMock],
  useRestartMachineMutation: () => [restartMachineMock],
  useSuspendMutation: () => [suspendMachineMock],
  useCreateSnapshotMutation: () => [createSnapshotMock],
  useGlobalPendingRecommendationsQuery: (...args) => useGlobalPendingRecsQueryMock(...args),
  useDismissRecommendationMutation: (...args) => useDismissRecMutationMock(...args),
  useSnoozeRecommendationMutation: (...args) => useSnoozeRecMutationMock(...args),
}));

vi.mock('@/services/socketService', () => ({
  getSocketService: () => ({
    subscribeToAllResourceEvents: (...args) => subscribeToAllResourceEventsMock(...args),
  }),
}));

vi.mock('@/utils/auth', () => ({
  default: {
    fetchCurrentUser: (...args) => fetchCurrentUserAuthMock(...args),
    login: vi.fn(),
  },
}));

import authReducer from '@/state/slices/auth';
import vmsReducer, {
  realTimeVmCreated,
  realTimeVmDeleted,
  realTimeVmUpdated,
} from '@/state/slices/vms';
import WorkspacePage from '@/app/workspace/page';
import SessionsListPage from '@/app/sessions/page';
import ProfilePage from '@/app/profile/page';
import NotificationsPage from '@/app/notification/page';

function makeStore({
  user = {
    id: 'user-1',
    firstName: 'Ada',
    lastName: 'Lovelace',
    email: 'ada@infinibay.test',
    role: 'USER',
  },
  userLoading = false,
  userError = null,
  vms = [],
  vmsLoading = false,
  vmsError = null,
  vmsLastUpdated = new Date().toISOString(),
  departments = [],
} = {}) {
  return configureStore({
    reducer: {
      auth: authReducer,
      vms: vmsReducer,
      departments: (state = { items: departments }) => state,
    },
    preloadedState: {
      auth: {
        isLoggedIn: Boolean(user?.id),
        token: user?.id ? 'test-token' : null,
        refreshToken: null,
        expiresIn: null,
        socketNamespace: null,
        user: user || {
          id: null,
          firstName: null,
          lastName: null,
          email: null,
          role: null,
          roleId: null,
          avatar: null,
        },
        loading: { login: false, fetchUser: userLoading },
        error: { login: null, fetchUser: userError },
      },
      vms: {
        items: vms,
        loading: {
          fetch: vmsLoading,
          create: false,
          play: false,
          pause: false,
          stop: false,
          move: false,
          delete: false,
        },
        error: {
          fetch: vmsError,
          create: null,
          play: null,
          pause: null,
          stop: null,
          move: null,
          delete: null,
        },
        pendingActions: {},
        lastUpdated: vmsLastUpdated,
        connectionStatus: {
          isNetworkError: false,
          lastAttempt: null,
          retryCount: 0,
        },
      },
      departments: { items: departments },
    },
  });
}

function renderWithStore(ui, storeOptions) {
  const store = storeOptions instanceof Object && typeof storeOptions.dispatch === 'function'
    ? storeOptions
    : makeStore(storeOptions);
  const result = render(<Provider store={store}>{ui}</Provider>);
  return { ...result, store };
}

function makeDesktop(overrides = {}) {
  return {
    id: 'vm-1',
    name: 'Studio-Alpha',
    status: 'running',
    setupComplete: true,
    userId: 'user-1',
    os: 'windows_11',
    cpuCores: 8,
    ramGB: 32,
    localIP: '10.0.0.15',
    department: { id: 'dept-1', name: 'Engineering' },
    configuration: {
      graphic: 'infinibay://connect?host=10.0.0.1&port=7443&vm=vm-1&ticket=abc',
      gpuEnabled: true,
    },
    ...overrides,
  };
}

function getQueryOperationName(queryDoc) {
  return queryDoc?.definitions?.[0]?.name?.value || '';
}

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  window.scrollTo = vi.fn();
  canMock.mockReturnValue(true);
  openConsoleMock.mockResolvedValue(undefined);
  subscribeToAllResourceEventsMock.mockReturnValue(vi.fn());

  apolloClientQueryMock.mockImplementation(async ({ query }) => {
    const op = getQueryOperationName(query);
    if (op === 'WorkspacePools') {
      return { data: { pools: [] } };
    }
    if (op === 'Machines') {
      return { data: { machines: [] } };
    }
    return { data: {} };
  });

  apolloClientMutateMock.mockResolvedValue({ data: {} });
  powerOnMachineMock.mockResolvedValue({ data: { powerOn: { success: true, message: 'ok' } } });
  powerOffMachineMock.mockResolvedValue({ data: { powerOff: { success: true, message: 'ok' } } });
  restartMachineMock.mockResolvedValue({
    data: { restartMachine: { success: true, message: 'ok' } },
  });
  suspendMachineMock.mockResolvedValue({
    data: { suspend: { success: true, message: 'ok' } },
  });
  createSnapshotMock.mockResolvedValue({
    data: { createSnapshot: { success: true, message: 'ok' } },
  });
});

afterEach(() => {
  vi.useRealTimers();
});

// ============================================================================
// 1. WorkspacePage
// ============================================================================
describe('WorkspacePage (src/app/workspace/page.js)', () => {
  it('renders loading skeletons while desktops and pools are loading and disables Refresh', () => {
    // Keep pools query pending so poolsLoading stays true
    apolloClientQueryMock.mockImplementation(() => new Promise(() => {}));

    const { container } = renderWithStore(<WorkspacePage />, {
      vms: [],
      vmsLoading: true,
    });

    expect(screen.getByRole('heading', { name: 'Workspace' })).toBeInTheDocument();
    expect(screen.getByText(/Welcome back, Ada/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Refresh/ })).toBeDisabled();
    // Skeleton placeholder renders instead of EmptyState
    expect(screen.queryByText('No desktops assigned to you yet')).not.toBeInTheDocument();
    expect(container.querySelector('.studio-card')).toBeTruthy();
  });

  it('renders empty state when user has no assigned desktops (filtering out other users VMs) and no pools', async () => {
    renderWithStore(<WorkspacePage />, {
      vms: [makeDesktop({ id: 'vm-other', name: 'Other-VM', userId: 'user-999' })],
    });

    await waitFor(() => {
      expect(screen.getByText('No desktops assigned to you yet')).toBeInTheDocument();
    });
    expect(screen.queryByText('Other-VM')).not.toBeInTheDocument();
  });

  it('renders desktops error alert and pools error alert with working Retry buttons', async () => {
    const poolsErr = new CombinedGraphQLErrors({
      errors: [{ message: 'Pools backend unreachable' }],
    });
    let poolAttempts = 0;
    let machinesFetchCalls = 0;

    apolloClientQueryMock.mockImplementation(async ({ query }) => {
      const op = getQueryOperationName(query);
      if (op === 'WorkspacePools') {
        poolAttempts += 1;
        if (poolAttempts === 1) throw poolsErr;
        return {
          data: {
            pools: [
              {
                id: 'pool-1',
                name: 'Design Pool',
                type: 'PERSISTENT',
                draining: false,
                currentSize: 2,
                sizeMax: 5,
                departmentId: 'dept-1',
              },
            ],
          },
        };
      }
      if (op === 'Machines') {
        machinesFetchCalls += 1;
        return { data: { machines: [makeDesktop({ id: 'vm-recovered', name: 'Recovered-WS' })] } };
      }
      return { data: {} };
    });

    renderWithStore(<WorkspacePage />, {
      vms: [],
      vmsError: 'GraphQL error: Failed to load machines',
    });

    await waitFor(() => {
      expect(screen.getByText("Couldn't load your desktops")).toBeInTheDocument();
      expect(screen.getByText("Couldn't load desktop pools")).toBeInTheDocument();
    });
    expect(screen.getByText('Pools backend unreachable')).toBeInTheDocument();

    const retryButtons = screen.getAllByRole('button', { name: /Retry/ });
    expect(retryButtons).toHaveLength(2);

    // Retry desktops
    fireEvent.click(retryButtons[0]);
    await waitFor(() => {
      expect(machinesFetchCalls).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Recovered-WS')).toBeInTheDocument();
    });

    // Retry pools
    fireEvent.click(retryButtons[1]);
    await waitFor(() => {
      expect(screen.getByText('Design Pool')).toBeInTheDocument();
      expect(screen.queryByText("Couldn't load desktop pools")).not.toBeInTheDocument();
    });
  });

  it('renders ServerError JSON message cleanly when pools query fails with HTTP ServerError', async () => {
    const serverErr = new ServerError('HTTP 503', {
      response: new Response(null, { status: 503 }),
      bodyText: JSON.stringify({ errors: [{ message: 'Pool scheduler restarting' }] }),
    });
    apolloClientQueryMock.mockRejectedValueOnce(serverErr);

    renderWithStore(<WorkspacePage />, { vms: [] });

    await waitFor(() => {
      expect(screen.getByText('Pool scheduler restarting')).toBeInTheDocument();
    });
  });

  it('shows disabled Building… with NO clickable Start Workstation / Start button when hero is building or starting', async () => {
    const buildingVm = makeDesktop({
      id: 'vm-build',
      name: 'Fresh-Win11',
      status: 'building',
      setupComplete: false,
    });

    const { store } = renderWithStore(<WorkspacePage />, { vms: [buildingVm] });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Fresh-Win11' })).toBeInTheDocument();
    });

    const buildingBtn = screen.getByRole('button', { name: /Building…/ });
    expect(buildingBtn).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Start Workstation/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Start$/ })).not.toBeInTheDocument();

    // Transition to starting via Redux
    act(() => {
      store.dispatch(realTimeVmUpdated({ id: 'vm-build', status: 'starting' }));
    });

    const startingBtn = screen.getByRole('button', { name: /Starting/ });
    expect(startingBtn).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Start Workstation/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Start$/ })).not.toBeInTheDocument();
  });

  it('renders hero and secondary workstation cards across running, building, starting, paused, off, and locked states', async () => {
    const desktops = [
      makeDesktop({
        id: 'vm-off',
        name: 'WS-Stopped',
        status: 'off',
        configuration: { graphic: 'spice://10.0.0.2:5900' },
      }),
      makeDesktop({
        id: 'vm-run',
        name: 'WS-Running-Hero',
        status: 'running',
        configuration: {
          graphic: 'infinibay://connect?host=10.0.0.1&port=7443&vm=vm-run&ticket=t1',
        },
      }),
      makeDesktop({
        id: 'vm-build',
        name: 'WS-Building',
        status: 'building',
        setupComplete: false,
      }),
      makeDesktop({
        id: 'vm-start',
        name: 'WS-Starting',
        status: 'starting',
      }),
      makeDesktop({
        id: 'vm-paused',
        name: 'WS-Paused',
        status: 'paused',
      }),
      makeDesktop({
        id: 'vm-locked',
        name: 'WS-Golden-Locked',
        status: 'off',
        goldenImageBuildId: 'gib-42',
      }),
    ];

    renderWithStore(<WorkspacePage />, { vms: desktops });

    await waitFor(() => {
      expect(screen.getByText('Primary Workstation')).toBeInTheDocument();
    });

    // Running VM is sorted first as Primary Workstation hero
    expect(screen.getByRole('heading', { name: 'WS-Running-Hero' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Connect with InfiniGPU/ })).toBeEnabled();

    // Secondary cards appear under "Other Assigned Desktops"
    expect(screen.getByRole('heading', { name: 'Other Assigned Desktops' })).toBeInTheDocument();

    const getCard = (name) => screen.getByText(name).closest('.studio-card');

    // Building secondary card: disabled "Building…" button, NO clickable "Start"
    const buildCard = getCard('WS-Building');
    expect(within(buildCard).getByRole('button', { name: /Building…/ })).toBeDisabled();
    expect(within(buildCard).queryByRole('button', { name: /^Start$/ })).not.toBeInTheDocument();

    // Starting secondary card: disabled "Starting" button, NO clickable "Start"
    const startCard = getCard('WS-Starting');
    expect(within(startCard).getByRole('button', { name: /^Starting$/ })).toBeDisabled();
    expect(within(startCard).queryByRole('button', { name: /^Start$/ })).not.toBeInTheDocument();

    // Paused secondary card: Paused chip + Start/Resume
    const pausedCard = getCard('WS-Paused');
    expect(within(pausedCard).getByText('Paused')).toBeInTheDocument();
    expect(within(pausedCard).getByRole('button', { name: /^Start$/ })).toBeEnabled();

    // Off secondary card: Stopped chip + enabled Start
    const offCard = getCard('WS-Stopped');
    expect(within(offCard).getByText('Stopped')).toBeInTheDocument();
    expect(within(offCard).getAllByRole('button', { name: /^Start$/ }).length).toBeGreaterThan(0);

    // Locked (golden image capture) secondary card: Building image chip + disabled Building image button (no Start)
    const lockedCard = getCard('WS-Golden-Locked');
    expect(within(lockedCard).getAllByText('Building image').length).toBeGreaterThan(0);
    expect(within(lockedCard).getByRole('button', { name: /^Building image$/ })).toBeDisabled();
    expect(within(lockedCard).queryByRole('button', { name: /^Start$/ })).not.toBeInTheDocument();
    expect(within(lockedCard).getByRole('button', { name: /Shut down WS-Golden-Locked/ })).toBeDisabled();
  });

  it('disables hero primary action & Save Undo Point when hero is locked for golden image capture', async () => {
    const lockedHero = makeDesktop({
      id: 'vm-locked-hero',
      name: 'Golden-Master',
      status: 'running',
      goldenImageBuildId: 'gib-99',
    });

    renderWithStore(<WorkspacePage />, { vms: [lockedHero] });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Golden-Master' })).toBeInTheDocument();
    });

    expect(screen.getAllByText('Building image').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /^Building image$/ })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Start Workstation/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Save Undo Point/ })).toBeDisabled();
  });

  it('handles Connect, Reboot, Pause, Stop (dialog cancel & confirm), Save Undo Point, and peripheral toggles on running hero', async () => {
    const heroVm = makeDesktop({
      id: 'vm-hero',
      name: 'Hero-GPU',
      status: 'running',
      configuration: {
        graphic: 'infinibay://connect?host=10.0.0.10&port=7443&vm=vm-hero&ticket=tok',
        gpuEnabled: true,
      },
    });
    const secondarySpice = makeDesktop({
      id: 'vm-spice',
      name: 'Secondary-SPICE',
      status: 'running',
      configuration: {
        graphic: 'spice://10.0.0.11:5901',
      },
    });

    apolloClientQueryMock.mockImplementation(async ({ query }) => {
      const op = getQueryOperationName(query);
      if (op === 'WorkspacePools') return { data: { pools: [] } };
      if (op === 'Machines') return { data: { machines: [heroVm, secondarySpice] } };
      return { data: {} };
    });

    renderWithStore(<WorkspacePage />, { vms: [heroVm, secondarySpice] });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Hero-GPU' })).toBeInTheDocument();
    });

    // 1. Connect hero (InfiniGPU)
    fireEvent.click(screen.getByRole('button', { name: /Connect with InfiniGPU/ }));
    await waitFor(() => {
      expect(openConsoleMock).toHaveBeenCalledWith(heroVm, heroVm.configuration.graphic);
    });

    // 2. Connect secondary (SPICE)
    const spiceCard = screen.getByText('Secondary-SPICE').closest('.studio-card');
    const spiceConnectBtns = within(spiceCard).getAllByRole('button', { name: /^Connect$/ });
    fireEvent.click(spiceConnectBtns[spiceConnectBtns.length - 1]);
    await waitFor(() => {
      expect(openConsoleMock).toHaveBeenCalledWith(
        secondarySpice,
        secondarySpice.configuration.graphic,
      );
    });

    // 3. Peripheral toggle pills update labels + localStorage + toast
    const usbBtn = screen.getByRole('button', { name: /USB Devices On/ });
    fireEvent.click(usbBtn);
    expect(screen.getByRole('button', { name: /USB Devices Off/ })).toBeInTheDocument();
    expect(toastMock.success).toHaveBeenCalledWith('USB Peripherals muted for your next connection');
    expect(JSON.parse(window.localStorage.getItem('infinibay.workspace.peripherals'))).toMatchObject({
      usb: false,
      mic: true,
      folder: true,
    });

    const micBtn = screen.getByRole('button', { name: /Microphone Live/ });
    fireEvent.click(micBtn);
    expect(screen.getByRole('button', { name: /Microphone Muted/ })).toBeInTheDocument();

    const shareBtn = screen.getByRole('button', { name: /Drag & Drop Share Ready/ });
    fireEvent.click(shareBtn);
    expect(screen.getByRole('button', { name: /Drag & Drop Share Off/ })).toBeInTheDocument();

    // 4. Save Undo Point
    fireEvent.click(screen.getByRole('button', { name: /Save Undo Point/ }));
    await waitFor(() => {
      expect(createSnapshotMock).toHaveBeenCalledWith({
        variables: {
          input: expect.objectContaining({
            machineId: 'vm-hero',
            description: 'Quick Undo Point saved from Workspace',
          }),
        },
      });
      expect(toastMock.success).toHaveBeenCalledWith('Saved Quick Undo Point for Hero-GPU');
    });

    // 5. Reboot via monitor preview quick button
    fireEvent.click(screen.getByRole('button', { name: 'Reboot' }));
    await waitFor(() => {
      expect(restartMachineMock).toHaveBeenCalledWith({ variables: { id: 'vm-hero' } });
      expect(toastMock.success).toHaveBeenCalledWith('Restarting Hero-GPU…');
    });

    // 6. Pause button on DesktopMonitorPreview invokes suspend mutation and shows toast
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    await waitFor(() => {
      expect(suspendMachineMock).toHaveBeenCalledWith({ variables: { id: 'vm-hero' } });
      expect(toastMock.success).toHaveBeenCalledWith('Pausing Hero-GPU…');
    });
    expect(powerOffMachineMock).not.toHaveBeenCalled();

    // 7. Stop -> opens Shut down confirmation dialog -> Cancel closes without mutating
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    await waitFor(() => {
      expect(screen.getByText('Shut down "Hero-GPU"?')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByText('Shut down "Hero-GPU"?')).not.toBeInTheDocument();
    });
    expect(powerOffMachineMock).not.toHaveBeenCalled();

    // 8. Stop -> Confirm calls powerOffMachine + toast (first failure keeps dialog open, then success closes it)
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    await waitFor(() => {
      expect(screen.getByText('Shut down "Hero-GPU"?')).toBeInTheDocument();
    });
    powerOffMachineMock.mockResolvedValueOnce({
      data: { powerOff: { success: false, message: 'VM busy with backup' } },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Shut down desktop' }));
    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith("Couldn't shut down Hero-GPU", {
        description: 'VM busy with backup',
      });
    });
    expect(screen.getByText('Shut down "Hero-GPU"?')).toBeInTheDocument();

    powerOffMachineMock.mockResolvedValueOnce({
      data: { powerOff: { success: true, message: 'ok' } },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Shut down desktop' }));
    await waitFor(() => {
      expect(powerOffMachineMock).toHaveBeenCalledWith({ variables: { id: 'vm-hero' } });
      expect(toastMock.success).toHaveBeenCalledWith('Shutting down Hero-GPU…');
    });
    await waitFor(() => {
      expect(screen.queryByText('Shut down "Hero-GPU"?')).not.toBeInTheDocument();
    });

    // 9. Save Undo Point error payload surfaces toast.error
    createSnapshotMock.mockResolvedValueOnce({
      data: { createSnapshot: { success: false, message: 'Snapshot quota reached' } },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Undo Point/ }));
    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith('Could not save Undo Point', {
        description: 'Snapshot quota reached',
      });
    });
  });

  it('starts a stopped hero workstation and surfaces power action payload errors (success: false)', async () => {
    const offHero = makeDesktop({
      id: 'vm-off-1',
      name: 'Cold-Box',
      status: 'off',
    });

    renderWithStore(<WorkspacePage />, { vms: [offHero] });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Start Workstation/ })).toBeEnabled();
    });

    // First attempt returns domain failure { success: false, message }
    powerOnMachineMock.mockResolvedValueOnce({
      data: { powerOn: { success: false, message: 'Host node out of RAM' } },
    });
    fireEvent.click(screen.getByRole('button', { name: /Start Workstation/ }));
    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith("Couldn't start Cold-Box", {
        description: 'Host node out of RAM',
      });
    });

    // Second attempt succeeds
    powerOnMachineMock.mockResolvedValueOnce({
      data: { powerOn: { success: true, message: 'Started' } },
    });
    fireEvent.click(screen.getByRole('button', { name: /Start Workstation/ }));
    await waitFor(() => {
      expect(powerOnMachineMock).toHaveBeenCalledWith({ variables: { id: 'vm-off-1' } });
      expect(toastMock.success).toHaveBeenCalledWith('Starting Cold-Box…');
    });
  });

  it('hides Save Undo Point when user lacks snapshot:create and vm:edit permissions', async () => {
    canMock.mockReturnValue(false);
    renderWithStore(<WorkspacePage />, { vms: [makeDesktop()] });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Studio-Alpha' })).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /Save Undo Point/ })).not.toBeInTheDocument();
  });

  it('opens and closes the 1-Click App / Connection help dialog and triggers SPICE .vv download', async () => {
    const gpuVm = makeDesktop({
      id: 'vm-gpu',
      name: 'GPU-Box',
      status: 'running',
      configuration: {
        graphic: 'infinibay://connect?host=10.0.0.1&port=7443&vm=vm-gpu&ticket=abc',
      },
    });
    const spiceVm = makeDesktop({
      id: 'vm-spice',
      name: 'SPICE-Box',
      status: 'running',
      configuration: {
        graphic: 'spice://10.0.0.2:5900',
      },
    });

    renderWithStore(<WorkspacePage />, { vms: [gpuVm, spiceVm] });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /1-Click App/ })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /1-Click App/ }));
    await waitFor(() => {
      expect(screen.getByText('How to connect to your desktop')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Download \.infinibay \(GPU-Box\)/ })).toBeInTheDocument();

    // Switch to SPICE tab and click Download .vv
    fireEvent.click(screen.getByRole('tab', { name: /SPICE \(virt-viewer\)/ }));
    const vvBtn = await screen.findByRole('button', { name: /Download \.vv \(SPICE-Box\)/ });
    fireEvent.click(vvBtn);
    expect(openConsoleMock).toHaveBeenCalledWith(spiceVm, 'spice://10.0.0.2:5900');

    // Close dialog via "Got it"
    fireEvent.click(screen.getByRole('button', { name: 'Got it' }));
    await waitFor(() => {
      expect(screen.queryByText('How to connect to your desktop')).not.toBeInTheDocument();
    });
  });

  it('checks out a desktop from an assigned pool, polls until graphic is ready, and opens console', async () => {
    const pools = [
      {
        id: 'pool-avail',
        name: 'Render Farm',
        type: 'NON_PERSISTENT',
        draining: false,
        currentSize: 1,
        sizeMax: 4,
        departmentId: 'dept-1',
      },
      {
        id: 'pool-drain',
        name: 'Legacy Pool',
        type: 'PERSISTENT',
        draining: true,
        currentSize: 2,
        sizeMax: 4,
        departmentId: 'dept-1',
      },
    ];

    const claimedMachine = {
      id: 'vm-pooled-1',
      name: 'Render-01',
      status: 'running',
      configuration: {
        graphic: 'infinibay://connect?host=10.0.0.50&port=7443&vm=vm-pooled-1&ticket=p1',
      },
    };

    apolloClientQueryMock.mockImplementation(async ({ query, variables }) => {
      const op = getQueryOperationName(query);
      if (op === 'WorkspacePools') return { data: { pools } };
      if (op === 'WorkspaceMachine' && variables?.id === 'vm-pooled-1') {
        return { data: { machine: claimedMachine } };
      }
      if (op === 'Machines') return { data: { machines: [] } };
      return { data: {} };
    });

    apolloClientMutateMock.mockResolvedValueOnce({
      data: { connectToPool: 'vm-pooled-1' },
    });

    renderWithStore(<WorkspacePage />, { vms: [] });

    await waitFor(() => {
      expect(screen.getByText('Available Desktop Pools')).toBeInTheDocument();
      expect(screen.getByText('Render Farm')).toBeInTheDocument();
      expect(screen.getByText('Legacy Pool')).toBeInTheDocument();
    });

    expect(screen.getByText('Non-persistent pool')).toBeInTheDocument();
    expect(screen.getByText('Persistent pool')).toBeInTheDocument();
    expect(screen.getByText('Available')).toBeInTheDocument();
    expect(screen.getByText('Draining')).toBeInTheDocument();

    const drainCard = screen.getByText('Legacy Pool').closest('.studio-card');
    expect(within(drainCard).getByRole('button', { name: 'Connect' })).toBeDisabled();

    const availCard = screen.getByText('Render Farm').closest('.studio-card');
    fireEvent.click(within(availCard).getByRole('button', { name: 'Connect' }));

    await waitFor(() => {
      expect(apolloClientMutateMock).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { poolId: 'pool-avail' } }),
      );
      expect(openConsoleMock).toHaveBeenCalledWith(
        claimedMachine,
        claimedMachine.configuration.graphic,
      );
    });
  });

  it('surfaces error toast when pool checkout mutation fails', async () => {
    apolloClientQueryMock.mockImplementation(async ({ query }) => {
      if (getQueryOperationName(query) === 'WorkspacePools') {
        return {
          data: {
            pools: [
              {
                id: 'pool-fail',
                name: 'Busy Pool',
                type: 'NON_PERSISTENT',
                draining: false,
                currentSize: 1,
                sizeMax: 2,
              },
            ],
          },
        };
      }
      return { data: { machines: [] } };
    });

    apolloClientMutateMock.mockRejectedValueOnce(new Error('No capacity left in pool'));

    renderWithStore(<WorkspacePage />, { vms: [] });

    await waitFor(() => {
      expect(screen.getByText('Busy Pool')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith('Could not connect', {
        description: 'No capacity left in pool',
      });
    });
  });

  it('reacts live to WebSocket/Redux realtime VM create, update, and delete events', async () => {
    const { store } = renderWithStore(<WorkspacePage />, { vms: [] });

    await waitFor(() => {
      expect(screen.getByText('No desktops assigned to you yet')).toBeInTheDocument();
    });

    // 1. VM created via WebSocket as 'building'
    act(() => {
      store.dispatch(
        realTimeVmCreated(
          makeDesktop({
            id: 'vm-rt-1',
            name: 'Realtime-Desk',
            status: 'building',
            setupComplete: false,
          }),
        ),
      );
    });

    expect(screen.getByRole('heading', { name: 'Realtime-Desk' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Building…/ })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /Start Workstation/ })).not.toBeInTheDocument();

    // 2. VM updated via WebSocket to 'running' -> switches to Connect CTA
    act(() => {
      store.dispatch(
        realTimeVmUpdated({
          id: 'vm-rt-1',
          status: 'running',
          setupComplete: true,
        }),
      );
    });

    expect(screen.getByRole('button', { name: /Connect with InfiniGPU/ })).toBeEnabled();

    // 3. VM updated via WebSocket to 'off' -> switches to Start Workstation CTA
    act(() => {
      store.dispatch(realTimeVmUpdated({ id: 'vm-rt-1', status: 'off' }));
    });
    expect(screen.getByRole('button', { name: /Start Workstation/ })).toBeEnabled();

    // 4. VM deleted via WebSocket -> returns to EmptyState
    act(() => {
      store.dispatch(realTimeVmDeleted({ id: 'vm-rt-1' }));
    });
    expect(screen.getByText('No desktops assigned to you yet')).toBeInTheDocument();
  });
});

// ============================================================================
// 2. SessionsListPage
// ============================================================================
describe('SessionsListPage (src/app/sessions/page.js)', () => {
  const sampleVms = [
    {
      id: 'vm-sess-1',
      name: 'Render-Node-01',
      status: 'running',
      department: { id: 'dept-eng', name: 'Engineering' },
      user: { firstName: 'Grace', lastName: 'Hopper', email: 'grace@infinibay.test' },
    },
    {
      id: 'vm-sess-2',
      name: 'QA-Sandbox',
      status: 'paused',
      department: null,
      user: { firstName: '', lastName: '', email: 'qa@infinibay.test' },
    },
    {
      id: 'vm-sess-3',
      name: 'Staging-Host',
      status: 'starting',
      department: { id: 'dept-ops', name: 'Ops & Infra' },
      user: null,
    },
  ];

  const sampleConnections = {
    socketConnectionStats: {
      totalConnections: 3,
      activeConnections: 2,
      connections: [
        {
          vmId: 'vm-sess-1',
          isConnected: true,
          reconnectAttempts: 0,
          lastMessageTime: new Date().toISOString(),
          keepAlive: { averageRtt: 18.4, successRate: 0.99, consecutiveFailures: 0 },
        },
        {
          vmId: 'vm-sess-2',
          isConnected: true,
          reconnectAttempts: 1,
          lastMessageTime: new Date(Date.now() - 5 * 60_000).toISOString(),
          keepAlive: { averageRtt: 84.7, successRate: 92, consecutiveFailures: 1 },
        },
        {
          vmId: 'vm-sess-3',
          isConnected: false,
          reconnectAttempts: 4,
          lastMessageTime: null,
          keepAlive: null,
        },
      ],
    },
  };

  it('renders loading skeletons when loading with no rows and disables Refresh', () => {
    apolloUseQueryMock.mockReturnValue({
      data: undefined,
      loading: true,
      error: undefined,
      refetch: vi.fn().mockResolvedValue({}),
    });

    renderWithStore(<SessionsListPage />, { vms: [] });

    expect(screen.getByText('Live Sessions')).toBeInTheDocument();
    expect(screen.getByText(/0 active connections/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Refresh/ })).toBeDisabled();
  });

  it('renders empty state and navigates to /desktops on Open Desktops click', () => {
    apolloUseQueryMock.mockReturnValue({
      data: { socketConnectionStats: { totalConnections: 0, activeConnections: 0, connections: [] } },
      loading: false,
      error: undefined,
      refetch: vi.fn().mockResolvedValue({}),
    });

    renderWithStore(<SessionsListPage />, { vms: [] });

    expect(screen.getByText('No active sessions right now')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Open Desktops' }));
    expect(routerPushMock).toHaveBeenCalledWith('/desktops');
  });

  it('renders full error state with Retry when query fails with no rows, and stale-data warning when rows exist', () => {
    const refetchMock = vi.fn().mockResolvedValue({});
    apolloUseQueryMock.mockReturnValue({
      data: undefined,
      loading: false,
      error: new Error('Socket watcher offline'),
      refetch: refetchMock,
    });

    const { unmount } = renderWithStore(<SessionsListPage />, { vms: [] });

    expect(screen.getByText('Connection stats unavailable')).toBeInTheDocument();
    expect(screen.getByText('Socket watcher offline')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/ }));
    expect(refetchMock).toHaveBeenCalledTimes(1);
    unmount();

    // Error WITH cached rows shows warning alert + keeps rows visible
    apolloUseQueryMock.mockReturnValue({
      data: sampleConnections,
      loading: false,
      error: new Error('Temporary timeout'),
      refetch: refetchMock,
    });

    renderWithStore(<SessionsListPage />, { vms: sampleVms });
    expect(screen.getByText('Live data may be stale')).toBeInTheDocument();
    expect(screen.getByText(/Temporary timeout/)).toBeInTheDocument();
    expect(screen.getByText('Render-Node-01')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/ }));
    expect(refetchMock).toHaveBeenCalledTimes(2);
  });

  it('renders Cards and Table views with VM status chips, RTT metrics, keep-alive stats, and row/button navigation', () => {
    const refetchMock = vi.fn().mockResolvedValue({});
    apolloUseQueryMock.mockReturnValue({
      data: sampleConnections,
      loading: false,
      error: undefined,
      refetch: refetchMock,
    });

    renderWithStore(<SessionsListPage />, { vms: sampleVms });

    // Header count + Cards view metrics
    expect(screen.getByText(/2 active connections/)).toBeInTheDocument();
    expect(screen.getByText('Render-Node-01')).toBeInTheDocument();
    expect(screen.getByText('18 ms RTT')).toBeInTheDocument();
    expect(screen.getByText('85 ms RTT')).toBeInTheDocument();
    expect(screen.getByText('Disconnected')).toBeInTheDocument();
    expect(screen.getByText('Running')).toBeInTheDocument();
    expect(screen.getByText('Paused')).toBeInTheDocument();
    expect(screen.getByText('Starting')).toBeInTheDocument();
    expect(screen.getByText(/99% keep-alive/)).toBeInTheDocument();
    expect(screen.getByText(/92% keep-alive/)).toBeInTheDocument();
    expect(screen.getByText('0 reconnects')).toBeInTheDocument();
    expect(screen.getByText('1 reconnect')).toBeInTheDocument();
    expect(screen.getByText('4 reconnects')).toBeInTheDocument();
    expect(screen.getByText(/Grace Hopper · Engineering/)).toBeInTheDocument();

    // Card actions: Open Desktop (with department) vs without department vs Details
    const openDesktopBtns = screen.getAllByRole('button', { name: /Open Desktop/ });
    fireEvent.click(openDesktopBtns[0]);
    expect(routerPushMock).toHaveBeenCalledWith('/departments/Engineering/desktops/vm-sess-1');

    fireEvent.click(openDesktopBtns[1]);
    expect(routerPushMock).toHaveBeenCalledWith('/desktops/vm-sess-2');

    const detailsBtns = screen.getAllByRole('button', { name: /Details/ });
    fireEvent.click(detailsBtns[0]);
    expect(routerPushMock).toHaveBeenCalledWith('/sessions/vm-sess-1');

    // Switch to Table view
    routerPushMock.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Table/ }));
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('18 ms')).toBeInTheDocument();
    const highRttCell = screen.getByText('85 ms');
    expect(highRttCell).toHaveClass('text-warning');

    // Clicking table row navigates to desktop
    const stagingRow = screen.getByText('Staging-Host').closest('tr');
    fireEvent.click(stagingRow);
    expect(routerPushMock).toHaveBeenCalledWith(
      '/departments/Ops%20%26%20Infra/desktops/vm-sess-3',
    );

    // Clicking Details in table row navigates to /sessions/:id without double-navigating via row onClick
    routerPushMock.mockClear();
    const rowDetailsBtn = within(stagingRow).getByRole('button', { name: 'Details' });
    fireEvent.click(rowDetailsBtn);
    expect(routerPushMock).toHaveBeenCalledTimes(1);
    expect(routerPushMock).toHaveBeenCalledWith('/sessions/vm-sess-3');

    // Refresh button triggers refetch
    fireEvent.click(screen.getByRole('button', { name: /Refresh/ }));
    expect(refetchMock).toHaveBeenCalledTimes(1);
  });

  it('subscribes to agent_connections realtime events with throttling and reflects Redux VM updates live', () => {
    vi.useFakeTimers();
    let capturedHandler;
    const unsubscribeMock = vi.fn();
    subscribeToAllResourceEventsMock.mockImplementation((_resource, cb) => {
      capturedHandler = cb;
      return unsubscribeMock;
    });

    const refetchMock = vi.fn().mockResolvedValue({});
    apolloUseQueryMock.mockReturnValue({
      data: sampleConnections,
      loading: false,
      error: undefined,
      refetch: refetchMock,
    });

    const { store, unmount } = renderWithStore(<SessionsListPage />, { vms: sampleVms });

    expect(subscribeToAllResourceEventsMock).toHaveBeenCalledWith(
      'agent_connections',
      expect.any(Function),
      ['update'],
    );

    // Error events are ignored
    act(() => {
      capturedHandler('update', { status: 'error' });
    });
    expect(refetchMock).not.toHaveBeenCalled();

    // Leading edge fires immediately
    act(() => {
      capturedHandler('update', { status: 'ok', data: { vmId: 'vm-sess-1' } });
    });
    expect(refetchMock).toHaveBeenCalledTimes(1);

    // Burst within 2000ms is coalesced to one trailing refetch
    act(() => {
      capturedHandler('update', { status: 'ok', data: { vmId: 'vm-sess-1' } });
      capturedHandler('update', { status: 'ok', data: { vmId: 'vm-sess-2' } });
    });
    expect(refetchMock).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(refetchMock).toHaveBeenCalledTimes(2);

    // Realtime Redux VM status change updates the rendered VM status chip immediately
    act(() => {
      store.dispatch(realTimeVmUpdated({ id: 'vm-sess-1', status: 'error' }));
    });
    expect(screen.getByText('Error')).toBeInTheDocument();

    unmount();
    expect(unsubscribeMock).toHaveBeenCalledTimes(1);
  });
});

// ============================================================================
// 3. ProfilePage
// ============================================================================
describe('ProfilePage (src/app/profile/page.jsx)', () => {
  let mutateFnMock;
  let capturedMutationOpts;

  beforeEach(() => {
    capturedMutationOpts = null;
    mutateFnMock = vi.fn().mockImplementation(async ({ variables }) => {
      const updated = {
        id: variables.id,
        firstName: variables.input.firstName ?? 'Ada',
        lastName: variables.input.lastName ?? 'Lovelace',
        email: 'ada@infinibay.test',
        role: 'ADMIN',
      };
      const payload = { data: { updateUser: updated } };
      capturedMutationOpts?.onCompleted?.(payload.data);
      return payload;
    });

    apolloUseMutationMock.mockImplementation((_doc, opts) => {
      capturedMutationOpts = opts;
      return [mutateFnMock, { loading: false }];
    });
  });

  it('renders loading spinner when user is absent, and error alert + Retry button when fetchUser failed', async () => {
    const { unmount } = renderWithStore(<ProfilePage />, {
      user: { id: null },
      userLoading: true,
    });
    expect(screen.getByText('Loading profile…')).toBeInTheDocument();
    unmount();

    fetchCurrentUserAuthMock.mockResolvedValueOnce({
      id: 'user-1',
      firstName: 'Ada',
      lastName: 'Lovelace',
      email: 'ada@infinibay.test',
      role: 'ADMIN',
    });

    renderWithStore(<ProfilePage />, {
      user: { id: null },
      userLoading: false,
      userError: 'Session expired',
    });

    expect(screen.getByText("Couldn't load your profile")).toBeInTheDocument();
    expect(screen.getByText('Session expired')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(fetchCurrentUserAuthMock).toHaveBeenCalledTimes(1);
    });
  });

  it('renders current user details, role badge, disabled email, download links, and Gravatar action', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    renderWithStore(<ProfilePage />, {
      user: {
        id: 'user-42',
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@infinibay.test',
        role: 'SUPER_ADMIN',
      },
    });

    expect(screen.getByText('Profile & Client Access')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.getByText('Super Admin')).toBeInTheDocument();
    expect(screen.getByText('Super Admin · Operator Console')).toBeInTheDocument();

    const emailInput = screen.getByLabelText('Email address');
    expect(emailInput).toBeDisabled();
    expect(emailInput).toHaveValue('ada@infinibay.test');

    expect(screen.getByText('Windows (.exe)')).toBeInTheDocument();
    expect(screen.getByText('macOS (.dmg)')).toBeInTheDocument();
    expect(screen.getByText('Linux (.deb)')).toBeInTheDocument();
    expect(screen.getByText('Ctrl + K')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Manage on Gravatar/ }));
    expect(openSpy).toHaveBeenCalledWith('https://gravatar.com', '_blank', 'noopener,noreferrer');
    openSpy.mockRestore();
  });

  it('handles unchanged form info toast, required field validation, and profile name update mutation', async () => {
    const { store } = renderWithStore(<ProfilePage />, {
      user: {
        id: 'user-1',
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@infinibay.test',
        role: 'ADMIN',
      },
    });

    // Submitting without edits -> info toast, no mutation
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => {
      expect(toastMock.info).toHaveBeenCalledWith('No changes to save');
    });
    expect(mutateFnMock).not.toHaveBeenCalled();

    // Clearing first name triggers validation error
    const firstNameInput = screen.getByLabelText('First name');
    fireEvent.change(firstNameInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => {
      expect(screen.getByText('First name is required')).toBeInTheDocument();
    });
    expect(mutateFnMock).not.toHaveBeenCalled();

    // Updating first & last name submits trimmed payload, updates Redux user, and toasts success
    const lastNameInput = screen.getByLabelText('Last name');
    fireEvent.change(firstNameInput, { target: { value: '  Augusta  ' } });
    fireEvent.change(lastNameInput, { target: { value: '  King  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(mutateFnMock).toHaveBeenCalledWith({
        variables: {
          id: 'user-1',
          input: { firstName: 'Augusta', lastName: 'King' },
        },
      });
      expect(toastMock.success).toHaveBeenCalledWith('Profile updated successfully');
      expect(store.getState().auth.user.firstName).toBe('Augusta');
      expect(store.getState().auth.user.lastName).toBe('King');
    });
  });

  it('validates change password rules (required current, short password, mismatch), toggles visibility, cancels, and submits successfully', async () => {
    renderWithStore(<ProfilePage />, {
      user: {
        id: 'user-1',
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@infinibay.test',
        role: 'USER',
      },
    });

    const currentInput = screen.getByLabelText('Current password');
    const newInput = screen.getByLabelText('New password');
    const confirmInput = screen.getByLabelText('Confirm new password');

    // Toggle password visibility
    expect(currentInput).toHaveAttribute('type', 'password');
    const showBtns = screen.getAllByRole('button', { name: 'Show password' });
    fireEvent.click(showBtns[0]);
    expect(currentInput).toHaveAttribute('type', 'text');

    // 1. Short password + missing current password + mismatch
    fireEvent.change(newInput, { target: { value: 'short' } });
    fireEvent.change(confirmInput, { target: { value: 'different' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(screen.getByText('Current password is required')).toBeInTheDocument();
      expect(screen.getByText('At least 8 characters')).toBeInTheDocument();
      expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    });
    expect(mutateFnMock).not.toHaveBeenCalled();

    // 2. Cancel password change clears all password fields
    fireEvent.click(screen.getByRole('button', { name: 'Cancel password change' }));
    expect(currentInput).toHaveValue('');
    expect(newInput).toHaveValue('');
    expect(confirmInput).toHaveValue('');

    // 3. Valid password submission
    fireEvent.change(currentInput, { target: { value: 'OldPass123!' } });
    fireEvent.change(newInput, { target: { value: 'NewStrongPass99!' } });
    fireEvent.change(confirmInput, { target: { value: 'NewStrongPass99!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(mutateFnMock).toHaveBeenCalledWith({
        variables: {
          id: 'user-1',
          input: {
            currentPassword: 'OldPass123!',
            password: 'NewStrongPass99!',
          },
        },
      });
      expect(toastMock.success).toHaveBeenCalledWith('Profile updated successfully');
    });

    // Password fields cleared after onCompleted
    expect(currentInput).toHaveValue('');
    expect(newInput).toHaveValue('');
    expect(confirmInput).toHaveValue('');
  });

  it('shows error toast when updateUser mutation fails', async () => {
    mutateFnMock.mockImplementationOnce(async () => {
      const err = new Error('Current password is incorrect');
      capturedMutationOpts?.onError?.(err);
      throw err;
    });

    renderWithStore(<ProfilePage />, {
      user: {
        id: 'user-1',
        firstName: 'Ada',
        lastName: 'Lovelace',
        email: 'ada@infinibay.test',
        role: 'USER',
      },
    });

    fireEvent.change(screen.getByLabelText('Current password'), { target: { value: 'wrong' } });
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'ValidPass123!' } });
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'ValidPass123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith('Current password is incorrect');
    });
  });
});

// ============================================================================
// 4. NotificationsPage
// ============================================================================
describe('NotificationsPage (src/app/notification/page.jsx)', () => {
  let dismissMutateMock;
  let snoozeMutateMock;

  const sampleRecs = [
    {
      id: 'rec-1',
      severity: 'CRITICAL',
      text: 'Increase gpuVramMinMb to avoid frame drops',
      actionText: 'Raise gpuVramMaxMb to 8192 MB on workstation settings.',
      machineId: 'vm-alpha',
      machineName: 'Design-01',
      createdAt: new Date(Date.now() - 10 * 60_000).toISOString(),
    },
    {
      id: 'rec-2',
      severity: 'HIGH',
      text: 'Disk usage above 90%',
      actionText: 'Clean temporary files',
      machineId: 'vm-beta',
      machineName: 'Build-02',
      departmentName: 'QA',
      createdAt: new Date(Date.now() - 60 * 60_000).toISOString(),
    },
    {
      id: 'rec-3',
      severity: 'MEDIUM',
      text: 'Guest agent update available',
      actionText: null,
      machineId: 'vm-gamma',
      machineName: 'Linux-03',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'rec-4',
      severity: 'LOW',
      text: 'Idle desktop can be powered down overnight',
      actionText: null,
      machineId: null,
      machineName: null,
      createdAt: 'not-a-valid-date',
    },
  ];

  beforeEach(() => {
    dismissMutateMock = vi.fn().mockResolvedValue({
      data: { dismissRecommendation: { success: true } },
    });
    snoozeMutateMock = vi.fn().mockResolvedValue({
      data: { snoozeRecommendation: { success: true } },
    });
    useDismissRecMutationMock.mockReturnValue([dismissMutateMock, { loading: false }]);
    useSnoozeRecMutationMock.mockReturnValue([snoozeMutateMock, { loading: false }]);
  });

  it('renders loading state, error state with Retry, and empty All clear state', () => {
    const refetchMock = vi.fn().mockResolvedValue({});

    // Loading
    useGlobalPendingRecsQueryMock.mockReturnValue({
      data: undefined,
      loading: true,
      error: undefined,
      refetch: refetchMock,
    });
    const { unmount: u1 } = renderWithStore(<NotificationsPage />);
    expect(screen.getByText('Loading notifications…')).toBeInTheDocument();
    expect(screen.getByText(/loading…/)).toBeInTheDocument();
    u1();

    // Error + Retry
    useGlobalPendingRecsQueryMock.mockReturnValue({
      data: undefined,
      loading: false,
      error: new Error('Recommendations query failed'),
      refetch: refetchMock,
    });
    const { unmount: u2 } = renderWithStore(<NotificationsPage />);
    expect(screen.getByText("Couldn't load notifications")).toBeInTheDocument();
    expect(screen.getByText('Recommendations query failed')).toBeInTheDocument();
    expect(screen.getByText(/unavailable/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/ }));
    expect(refetchMock).toHaveBeenCalledTimes(1);
    u2();

    // Empty state
    useGlobalPendingRecsQueryMock.mockReturnValue({
      data: { globalPendingRecommendations: [] },
      loading: false,
      error: undefined,
      refetch: refetchMock,
    });
    renderWithStore(<NotificationsPage />);
    expect(screen.getByText('All clear')).toBeInTheDocument();
    expect(screen.getByText(/all clear/)).toBeInTheDocument();
  });

  it('renders severity KPI strip, sanitized recommendation copy, Open Desktop links, and Refresh', () => {
    const refetchMock = vi.fn().mockResolvedValue({});
    useGlobalPendingRecsQueryMock.mockReturnValue({
      data: { globalPendingRecommendations: sampleRecs },
      loading: false,
      error: undefined,
      refetch: refetchMock,
    });

    renderWithStore(<NotificationsPage />, {
      vms: [
        { id: 'vm-alpha', name: 'Design-01', departmentId: 'dept-creative' },
        { id: 'vm-gamma', name: 'Linux-03', departmentId: null },
      ],
      departments: [{ id: 'dept-creative', name: 'Creative Studio' }],
    });

    expect(screen.getByText(/4 pending/)).toBeInTheDocument();
    expect(screen.getByText('4 items')).toBeInTheDocument();
    expect(screen.getByText('Active Recommendations')).toBeInTheDocument();
    // Verify KPI strip labels & counts (1 each for Critical, Warnings, Info, Low / Advisory)
    ['Critical', 'Warnings', 'Info', 'Low / Advisory'].forEach((label) => {
      const kpiCard = screen.getByText(label).closest('.studio-card');
      expect(within(kpiCard).getByText('1')).toBeInTheDocument();
    });

    // Sanitized GPU VRAM identifiers
    expect(
      screen.getByText('Increase guaranteed GPU memory to avoid frame drops'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Raise burst GPU memory to 8192 MB on workstation settings.'),
    ).toBeInTheDocument();

    // Severity dots exist
    expect(screen.getByRole('img', { name: 'Severity: CRITICAL' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Severity: HIGH' })).toBeInTheDocument();

    // Open Desktop navigation: resolved via Redux department, explicit departmentName, and fallback /desktops/:id
    const openBtns = screen.getAllByRole('button', { name: 'Open Desktop →' });
    expect(openBtns).toHaveLength(3); // rec-4 has no machineId

    fireEvent.click(openBtns[0]);
    expect(routerPushMock).toHaveBeenCalledWith(
      '/departments/Creative%20Studio/desktops/vm-alpha',
    );

    fireEvent.click(openBtns[1]);
    expect(routerPushMock).toHaveBeenCalledWith('/departments/QA/desktops/vm-beta');

    fireEvent.click(openBtns[2]);
    expect(routerPushMock).toHaveBeenCalledWith('/desktops/vm-gamma');

    // Refresh button
    fireEvent.click(screen.getByRole('button', { name: /Refresh/ }));
    expect(refetchMock).toHaveBeenCalledTimes(1);
  });

  it('handles Dismiss and Snooze actions (success, payload failure, and thrown error)', async () => {
    const refetchMock = vi.fn().mockResolvedValue({});
    useGlobalPendingRecsQueryMock.mockReturnValue({
      data: { globalPendingRecommendations: [sampleRecs[0], sampleRecs[1]] },
      loading: false,
      error: undefined,
      refetch: refetchMock,
    });

    renderWithStore(<NotificationsPage />);

    // 1. Successful Dismiss
    const dismissBtns = screen.getAllByRole('button', { name: 'Dismiss' });
    fireEvent.click(dismissBtns[0]);
    await waitFor(() => {
      expect(dismissMutateMock).toHaveBeenCalledWith({ variables: { id: 'rec-1' } });
      expect(toastMock.success).toHaveBeenCalledWith('Recommendation dismissed');
      expect(refetchMock).toHaveBeenCalledTimes(1);
    });

    // 2. Failed Dismiss (success: false)
    dismissMutateMock.mockResolvedValueOnce({
      data: { dismissRecommendation: { success: false, error: 'Already dismissed' } },
    });
    fireEvent.click(dismissBtns[1]);
    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith('Already dismissed');
    });
    expect(refetchMock).toHaveBeenCalledTimes(1);

    // 3. Successful Snooze (4 hours -> PT4H)
    const snoozeBtns = screen.getAllByRole('button', { name: /Snooze/ });
    fireEvent.click(snoozeBtns[0]);
    const fourHoursOption = await screen.findByText('4 hours');
    fireEvent.click(fourHoursOption);

    await waitFor(() => {
      expect(snoozeMutateMock).toHaveBeenCalledWith({
        variables: { id: 'rec-1', duration: 'PT4H' },
      });
      expect(toastMock.success).toHaveBeenCalledWith('Recommendation snoozed');
      expect(refetchMock).toHaveBeenCalledTimes(2);
    });

    // 4. Snooze throws network error
    snoozeMutateMock.mockRejectedValueOnce(new Error('Network offline'));
    fireEvent.click(snoozeBtns[1]);
    const oneHourOption = await screen.findByText('1 hour');
    fireEvent.click(oneHourOption);
    await waitFor(() => {
      expect(toastMock.error).toHaveBeenCalledWith('Network offline');
    });
  });

  it('subscribes to recommendations:completed realtime events via useRealtimeRefetch', () => {
    let handler;
    const unsubMock = vi.fn();
    subscribeToAllResourceEventsMock.mockImplementation((_resource, cb) => {
      handler = cb;
      return unsubMock;
    });

    const refetchMock = vi.fn().mockResolvedValue({});
    useGlobalPendingRecsQueryMock.mockReturnValue({
      data: { globalPendingRecommendations: [] },
      loading: false,
      error: undefined,
      refetch: refetchMock,
    });

    const { unmount } = renderWithStore(<NotificationsPage />);

    expect(subscribeToAllResourceEventsMock).toHaveBeenCalledWith(
      'recommendations',
      expect.any(Function),
      ['completed'],
    );

    act(() => {
      handler('completed', { status: 'error' });
    });
    expect(refetchMock).not.toHaveBeenCalled();

    act(() => {
      handler('completed', { status: 'ok', data: { count: 2 } });
    });
    expect(refetchMock).toHaveBeenCalledTimes(1);

    unmount();
    expect(unsubMock).toHaveBeenCalledTimes(1);
  });
});
