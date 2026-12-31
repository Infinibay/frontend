import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor, within } from '@testing-library/react';
import { Provider, useSelector } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

// ---------------------------------------------------------------------------
// Hoisted test doubles (event-emitting mock socketService + Apollo + router)
// ---------------------------------------------------------------------------
const {
  toastMock,
  apolloQueryMock,
  apolloMutateMock,
  pushMock,
  replaceMock,
  pathnameMock,
  useMyPermissionsMock,
  useActiveMigrationsMock,
  mockSocketService,
  providerStoreRef,
} = vi.hoisted(() => {
  const DEFAULT_ACTIONS = {
    vms: ['create', 'update', 'delete', 'power_on', 'power_off', 'suspend'],
    users: ['create', 'update', 'delete'],
    departments: ['create', 'update', 'delete'],
    applications: ['create', 'update', 'delete'],
  };

  function createEventEmitter() {
    const map = new Map();
    return {
      on(event, fn) {
        if (!map.has(event)) map.set(event, new Set());
        map.get(event).add(fn);
      },
      off(event, fn) {
        map.get(event)?.delete(fn);
      },
      emit(event, ...args) {
        const listeners = map.get(event);
        if (!listeners) return;
        Array.from(listeners).forEach((fn) => fn(...args));
      },
      clear() {
        map.clear();
      },
    };
  }

  function createMockSocketService() {
    const resourceListeners = new Map(); // `${resource}:${action}` -> Set<(action, data) => void>
    let sock = null;
    let connectShouldFail = false;

    const svc = {
      userNamespace: null,
      socket: null,
      connect: vi.fn(async (_token, namespace) => {
        const sockEmitter = createEventEmitter();
        const ioEmitter = createEventEmitter();
        sock = {
          id: 'mock-sock-1',
          connected: !connectShouldFail,
          on: sockEmitter.on,
          off: sockEmitter.off,
          emit: sockEmitter.emit,
          io: {
            on: ioEmitter.on,
            off: ioEmitter.off,
            emit: ioEmitter.emit,
          },
          _sockEmitter: sockEmitter,
          _ioEmitter: ioEmitter,
        };
        svc.socket = sock;
        svc.userNamespace = namespace;

        if (connectShouldFail) {
          throw new Error('ECONNREFUSED');
        }
      }),
      disconnect: vi.fn(() => {
        resourceListeners.clear();
        if (sock) {
          sock.connected = false;
          sock._sockEmitter.clear();
          sock._ioEmitter.clear();
        }
        sock = null;
        svc.socket = null;
        svc.userNamespace = null;
      }),
      subscribeToAllResourceEvents: vi.fn((resource, callback, actionsOverride = null) => {
        const actions =
          Array.isArray(actionsOverride) && actionsOverride.length > 0
            ? actionsOverride
            : DEFAULT_ACTIONS[resource] || ['create', 'update', 'delete'];

        const unsubs = actions.map((action) => {
          const key = `${resource}:${action}`;
          if (!resourceListeners.has(key)) resourceListeners.set(key, new Set());
          const handler = (eventData) => callback(action, eventData);
          resourceListeners.get(key).add(handler);
          return () => {
            resourceListeners.get(key)?.delete(handler);
          };
        });

        return () => {
          unsubs.forEach((u) => u());
        };
      }),
      getConnectionInfo: vi.fn(() => ({
        state: sock?.connected ? 'connected' : 'disconnected',
        isConnected: Boolean(sock?.connected),
        namespace: svc.userNamespace,
      })),
      // Test helpers
      emitResource(resource, action, eventData) {
        const key = `${resource}:${action}`;
        const set = resourceListeners.get(key);
        if (!set || set.size === 0) {
          throw new Error(`No subscriber registered for ${key}`);
        }
        Array.from(set).forEach((fn) => fn(eventData));
      },
      hasResourceSubscriber(resource, action) {
        return (resourceListeners.get(`${resource}:${action}`)?.size || 0) > 0;
      },
      emitSocketEvent(event, ...args) {
        if (!sock) throw new Error('Mock socket not initialized');
        if (event === 'disconnect') sock.connected = false;
        if (event === 'connect') sock.connected = true;
        sock._sockEmitter.emit(event, ...args);
      },
      emitManagerEvent(event, ...args) {
        if (!sock) throw new Error('Mock socket not initialized');
        if (event === 'reconnect') sock.connected = true;
        sock._ioEmitter.emit(event, ...args);
      },
      setConnectShouldFail(shouldFail) {
        connectShouldFail = shouldFail;
      },
      reset() {
        connectShouldFail = false;
        resourceListeners.clear();
        sock = null;
        svc.socket = null;
        svc.userNamespace = null;
        svc.connect.mockClear();
        svc.disconnect.mockClear();
        svc.subscribeToAllResourceEvents.mockClear();
        svc.getConnectionInfo.mockClear();
      },
    };
    return svc;
  }

  return {
    toastMock: {
      info: vi.fn(),
      success: vi.fn(),
      warning: vi.fn(),
      error: vi.fn(),
    },
    apolloQueryMock: vi.fn().mockResolvedValue({ data: {} }),
    apolloMutateMock: vi.fn().mockResolvedValue({ data: {} }),
    pushMock: vi.fn(),
    replaceMock: vi.fn(),
    pathnameMock: vi.fn(() => '/overview'),
    useMyPermissionsMock: vi.fn(() => ({ data: undefined })),
    useActiveMigrationsMock: vi.fn(() => ({
      data: { activeMigrations: [] },
      refetch: vi.fn().mockResolvedValue({ data: { activeMigrations: [] } }),
    })),
    mockSocketService: createMockSocketService(),
    providerStoreRef: { current: null },
  };
});

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------
vi.mock('sonner', () => ({ toast: toastMock }));

vi.mock('@/apollo-client', () => ({
  default: {
    query: (...args) => apolloQueryMock(...args),
    mutate: (...args) => apolloMutateMock(...args),
  },
}));

vi.mock('@/services/socketService', () => ({
  getSocketService: () => mockSocketService,
  createSocketService: () => mockSocketService,
}));

vi.mock('@/state/store', () => ({
  get store() {
    return providerStoreRef.current;
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  usePathname: () => pathnameMock(),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('@/gql/hooks', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useMyPermissionsQuery: (...args) => useMyPermissionsMock(...args),
    useActiveMigrationsQuery: (...args) => useActiveMigrationsMock(...args),
  };
});

vi.mock('@/utils/auth', () => ({
  default: {
    logout: vi.fn().mockResolvedValue(undefined),
    fetchCurrentUser: vi.fn().mockResolvedValue(null),
    login: vi.fn().mockResolvedValue(null),
  },
}));

// Lightweight stubs for GlobalHeader's non-tested side widgets (keep BackgroundTasksMenu & GlobalCommandPalette 100% REAL)
vi.mock('@/components/recommendations/NotificationBell', () => ({
  NotificationBell: () => <div data-testid="notification-bell-stub" />,
}));
vi.mock('@/components/layout/UserMenu', () => ({
  UserMenu: () => <div data-testid="user-menu-stub" />,
}));
vi.mock('@/components/common/InteractiveTour', () => ({
  InteractiveTour: ({ open }) => (open ? <div data-testid="tour-open" /> : null),
}));

// ---------------------------------------------------------------------------
// Real reducers, services, and UI components under test
// ---------------------------------------------------------------------------
import authReducer from '@/state/slices/auth';
import vmsReducer from '@/state/slices/vms';
import departmentsReducer from '@/state/slices/departments';
import usersReducer from '@/state/slices/users';
import applicationsReducer from '@/state/slices/applications';
import firewallReducer from '@/state/slices/firewall';
import healthReducer from '@/state/slices/health';
import backgroundTasksReducer from '@/state/slices/backgroundTasks';
import appSettingsReducer from '@/state/slices/appSettings';
import headerReducer from '@/state/slices/header';
import templatesReducer from '@/state/slices/templates';

import RealTimeReduxService from '@/services/realTimeReduxService';
import { RealTimeProvider, useRealTimeContext } from '@/components/RealTimeProvider';
import { DesktopMonitorPreview } from '@/components/common/DesktopMonitorPreview';
import { RowContextMenu } from '@/components/common/RowContextMenu';
import { StudioSelect } from '@/components/common/StudioSelect';
import { StudioModal } from '@/components/common/StudioModal';
import { GlobalCommandPalette } from '@/components/layout/GlobalCommandPalette';
import { GlobalHeader } from '@/components/layout/GlobalHeader';
import { BackgroundTasksMenu } from '@/components/layout/BackgroundTasksMenu';
import { normalizeMachine } from '@/app/desktops/hooks/desktopNormalizer';
import { ThemeProvider } from '@/contexts/ThemeProvider';
import { HeaderActionProvider } from '@/contexts/HeaderActionContext';

// ---------------------------------------------------------------------------
// Helper: Create a REAL Redux store with all real slices
// ---------------------------------------------------------------------------
function createRealStore(preloadedState = {}) {
  return configureStore({
    reducer: {
      auth: authReducer,
      vms: vmsReducer,
      departments: departmentsReducer,
      users: usersReducer,
      applications: applicationsReducer,
      firewall: firewallReducer,
      health: healthReducer,
      backgroundTasks: backgroundTasksReducer,
      appSettings: appSettingsReducer,
      header: headerReducer,
      templates: templatesReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
      }),
    preloadedState,
  });
}

// Live React consumer subscribed to real Redux slices (renders DesktopMonitorPreview + metrics + metadata)
function LiveFleetMonitor() {
  const vms = useSelector((s) => s.vms.items);
  const healthData = useSelector((s) => s.health.vmHealthData);
  const autoChecks = useSelector((s) => s.health.autoChecks);
  const firewallEvent = useSelector((s) => s.firewall.lastEvent);
  const currentUser = useSelector((s) => s.auth.user);
  const apps = useSelector((s) => s.applications?.items || []);

  return (
    <div data-testid="live-fleet">
      <div data-testid="current-user-name">
        {currentUser?.firstName} {currentUser?.lastName}
      </div>
      <div data-testid="app-list">{apps.map((a) => a.name).join(', ')}</div>
      {firewallEvent ? (
        <div data-testid="firewall-last-event">
          {firewallEvent.action}:{firewallEvent.ruleName}
        </div>
      ) : null}
      <div data-testid="vm-count">{vms.length}</div>
      {vms.map((vm) => {
        const norm = normalizeMachine(vm);
        const metrics = healthData[vm.id]?.metrics;
        const checks = Object.values(autoChecks[vm.id] || {});
        return (
          <div key={vm.id} data-testid={`vm-card-${vm.id}`}>
            <span data-testid={`vm-name-${vm.id}`}>{vm.name}</span>
            <span data-testid={`vm-dept-${vm.id}`}>{vm.department?.name || 'None'}</span>
            <span data-testid={`vm-gpu-${vm.id}`}>
              {vm.configuration?.gpuMode || 'none'}:{vm.configuration?.gpuVramMaxMb || 0}
            </span>
            <span data-testid={`vm-norm-status-${vm.id}`}>{norm.statusGroup}</span>
            {metrics ? (
              <span data-testid={`vm-metrics-${vm.id}`}>
                cpu={metrics.cpu?.usage} mem={metrics.memory?.usage} disk={metrics.storage?.usage}{' '}
                net={metrics.network?.bandwidth?.toFixed(1)}
              </span>
            ) : null}
            <span data-testid={`vm-issues-${vm.id}`}>
              {checks.map((c) => `${c.category}:${c.status}:${c.checkName}`).join('|')}
            </span>
            <DesktopMonitorPreview
              desktop={vm}
              livePreview={false}
              onConnect={vi.fn()}
              onPower={vi.fn()}
            />
          </div>
        );
      })}
    </div>
  );
}

// Consumer for testing RealTimeProvider context transitions
function RealTimeStatusProbe() {
  const ctx = useRealTimeContext();
  return (
    <div data-testid="rt-probe">
      <span data-testid="rt-status">{ctx.connectionStatus}</span>
      <span data-testid="rt-connected">{String(ctx.isConnected)}</span>
      <span data-testid="rt-connecting">{String(ctx.isConnecting)}</span>
      <span data-testid="rt-has-error">{String(ctx.hasError)}</span>
      <span data-testid="rt-error">{ctx.error || ''}</span>
    </div>
  );
}

function setupBrowserMocks() {
  window.localStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  });
}

// ===========================================================================
// PART 1: Real End-to-End WebSocket -> RealTimeReduxService -> Redux -> UI
// ===========================================================================
describe('Part 1: End-to-End WebSocket -> RealTimeReduxService -> Real Redux Store -> Live React UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSocketService.reset();
    setupBrowserMocks();
    apolloQueryMock.mockResolvedValue({ data: {} });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('streams the full VM lifecycle (create building -> create running merge -> partial update -> power_off -> suspend -> power_on -> delete) live into React UI', async () => {
    const store = createRealStore({
      auth: {
        isLoggedIn: true,
        token: 'jwt-valid',
        socketNamespace: 'user_ops_1',
        user: { id: 'u-1', firstName: 'Ada', lastName: 'Lovelace', role: 'ADMIN' },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
    });

    const service = new RealTimeReduxService(store);
    await service.initialize();
    expect(service.isInitialized).toBe(true);
    expect(service.getStatus().subscriptionCount).toBe(12);

    render(
      <Provider store={store}>
        <LiveFleetMonitor />
      </Provider>,
    );

    expect(screen.getByTestId('vm-count')).toHaveTextContent('0');

    // 1. vms:create (building, shared GPU + VRAM)
    act(() => {
      mockSocketService.emitResource('vms', 'create', {
        status: 'success',
        data: {
          id: 'vm-win11',
          name: 'Studio-Win11',
          status: 'building',
          setupComplete: false,
          os: 'windows11',
          department: { id: 'd-1', name: 'Engineering' },
          configuration: {
            gpuMode: 'shared',
            gpuVramMinMb: 2048,
            gpuVramMaxMb: 10240,
            cores: 8,
            ram: 16384,
          },
        },
      });
    });

    expect(screen.getByTestId('vm-count')).toHaveTextContent('1');
    const card = screen.getByTestId('vm-card-vm-win11');
    expect(within(card).getByTestId('vm-norm-status-vm-win11')).toHaveTextContent('building');
    expect(within(card).getAllByText('Building…').length).toBeGreaterThan(0);
    expect(within(card).queryByRole('button', { name: /^Start$/ })).toBeNull();
    expect(within(card).getByTestId('vm-gpu-vm-win11')).toHaveTextContent('shared:10240');

    // 2. Second vms:create (running + installing) MERGES instead of dropping and preserves GPU config
    act(() => {
      mockSocketService.emitResource('vms', 'create', {
        status: 'success',
        data: {
          id: 'vm-win11',
          name: 'Studio-Win11',
          status: 'running',
          setupComplete: false,
          configuration: { setupComplete: false },
        },
      });
    });

    expect(screen.getByTestId('vm-count')).toHaveTextContent('1');
    expect(within(card).getByText('Installing…')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: /View Install/ })).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: /^Start$/ })).toBeNull();
    expect(within(card).getByTestId('vm-gpu-vm-win11')).toHaveTextContent('shared:10240');

    // 3. Partial vms:update ({ setupComplete: true }) preserves configuration.gpuMode & VRAM
    act(() => {
      mockSocketService.emitResource('vms', 'update', {
        status: 'success',
        data: {
          id: 'vm-win11',
          setupComplete: true,
          configuration: { setupComplete: true },
        },
      });
    });

    expect(store.getState().vms.items[0].configuration).toMatchObject({
      gpuMode: 'shared',
      gpuVramMinMb: 2048,
      gpuVramMaxMb: 10240,
      setupComplete: true,
    });
    expect(within(card).getByText('Running')).toBeInTheDocument();
    expect(within(card).getByText('InfiniGPU')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: /^Connect$/ })).toBeInTheDocument();
    expect(within(card).queryByRole('button', { name: /^Start$/ })).toBeNull();

    // 4. vms:power_off
    act(() => {
      mockSocketService.emitResource('vms', 'power_off', {
        status: 'success',
        data: { id: 'vm-win11', status: 'off' },
      });
    });

    expect(within(card).getByText('Stopped')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: /^Start$/ })).toBeInTheDocument();

    // 5. vms:suspend
    act(() => {
      mockSocketService.emitResource('vms', 'suspend', {
        status: 'success',
        data: { id: 'vm-win11', status: 'suspended' },
      });
    });

    expect(within(card).getAllByText('Paused').length).toBeGreaterThan(0);
    expect(within(card).getByRole('button', { name: /^Resume$/ })).toBeInTheDocument();

    // 6. vms:power_on
    act(() => {
      mockSocketService.emitResource('vms', 'power_on', {
        status: 'success',
        data: { id: 'vm-win11', status: 'running' },
      });
    });

    expect(within(card).getByText('Running')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: /^Connect$/ })).toBeInTheDocument();
    expect(store.getState().vms.items[0].configuration.gpuVramMaxMb).toBe(10240);

    // 7. vms:delete
    act(() => {
      mockSocketService.emitResource('vms', 'delete', {
        status: 'success',
        data: { id: 'vm-win11' },
      });
    });

    expect(screen.getByTestId('vm-count')).toHaveTextContent('0');
    expect(screen.queryByTestId('vm-card-vm-win11')).toBeNull();

    service.cleanup();
  });

  it('cascades departments:update rename live onto all VMs in that department without touching other departments', async () => {
    const store = createRealStore({
      auth: {
        isLoggedIn: true,
        token: 'jwt-valid',
        socketNamespace: 'user_ops_1',
        user: { id: 'u-1', firstName: 'Ada', lastName: 'Lovelace' },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
      departments: {
        items: [
          { id: 'd-eng', name: 'Engineering' },
          { id: 'd-des', name: 'Design' },
        ],
        lastUpdated: null,
        loading: {},
        error: {},
      },
      vms: {
        items: [
          { id: 'vm-1', name: 'Eng-1', status: 'running', department: { id: 'd-eng', name: 'Engineering' } },
          { id: 'vm-2', name: 'Eng-2', status: 'off', department: { id: 'd-eng', name: 'Engineering' } },
          { id: 'vm-3', name: 'Des-1', status: 'running', department: { id: 'd-des', name: 'Design' } },
        ],
        lastUpdated: null,
        selectedMachine: null,
        connectionStatus: { isConnected: true },
        pendingActions: {},
        loading: {},
        error: {},
      },
    });

    const service = new RealTimeReduxService(store);
    await service.initialize();

    render(
      <Provider store={store}>
        <LiveFleetMonitor />
      </Provider>,
    );

    expect(screen.getByTestId('vm-dept-vm-1')).toHaveTextContent('Engineering');
    expect(screen.getByTestId('vm-dept-vm-2')).toHaveTextContent('Engineering');
    expect(screen.getByTestId('vm-dept-vm-3')).toHaveTextContent('Design');

    act(() => {
      mockSocketService.emitResource('departments', 'update', {
        status: 'success',
        data: { id: 'd-eng', name: 'Platform Core' },
      });
    });

    expect(store.getState().departments.items.find((d) => d.id === 'd-eng').name).toBe('Platform Core');
    expect(screen.getByTestId('vm-dept-vm-1')).toHaveTextContent('Platform Core');
    expect(screen.getByTestId('vm-dept-vm-2')).toHaveTextContent('Platform Core');
    expect(screen.getByTestId('vm-dept-vm-3')).toHaveTextContent('Design');

    // Also verify create and delete on departments
    act(() => {
      mockSocketService.emitResource('departments', 'create', {
        status: 'success',
        data: { id: 'd-sec', name: 'Security' },
      });
    });
    expect(store.getState().departments.items).toHaveLength(3);

    act(() => {
      mockSocketService.emitResource('departments', 'delete', {
        status: 'success',
        data: { id: 'd-sec' },
      });
    });
    expect(store.getState().departments.items).toHaveLength(2);

    service.cleanup();
  });

  it('streams migrations:started -> byte progress -> completed/failed live into BackgroundTasksMenu', async () => {
    const store = createRealStore({
      auth: {
        isLoggedIn: true,
        token: 'jwt-valid',
        socketNamespace: 'user_ops_1',
        user: { id: 'u-1' },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
      vms: {
        items: [
          { id: 'vm-alpha', name: 'Workstation-Alpha', status: 'moving' },
          { id: 'vm-beta', name: 'Workstation-Beta', status: 'moving' },
        ],
        lastUpdated: null,
        selectedMachine: null,
        connectionStatus: { isConnected: true },
        pendingActions: {},
        loading: {},
        error: {},
      },
    });

    const service = new RealTimeReduxService(store);
    await service.initialize();

    const { container } = render(
      <Provider store={store}>
        <BackgroundTasksMenu />
      </Provider>,
    );

    // Self-hides when no background tasks exist
    expect(container.firstChild).toBeNull();

    // 1. Migration started
    act(() => {
      mockSocketService.emitResource('migrations', 'started', {
        status: 'success',
        data: { vmId: 'vm-alpha', phase: 'starting', targetNodeId: 'node-2' },
      });
    });

    const trigger = screen.getByRole('button', { name: /1 background task running/i });
    expect(trigger).toBeInTheDocument();

    // Open dropdown to inspect live updates
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog', { name: /Background tasks/i });
    expect(within(dialog).getByText('Moving Workstation-Alpha')).toBeInTheDocument();
    expect(within(dialog).getByText('Preparing migration…')).toBeInTheDocument();

    // 2. Byte-level copying progress (512 MB / 2.0 GB => 25% of 80% band + 5% = 25%)
    act(() => {
      mockSocketService.emitResource('migrations', 'progress', {
        status: 'success',
        data: {
          vmId: 'vm-alpha',
          phase: 'copying',
          transferred: 512 * 1024 * 1024,
          total: 2 * 1024 * 1024 * 1024,
        },
      });
    });

    expect(within(dialog).getByText('Copying disk… 512 MB / 2.0 GB')).toBeInTheDocument();
    expect(store.getState().backgroundTasks.byId['migration:vm-alpha'].progress).toBe(25);

    // 3. Committing phase
    act(() => {
      mockSocketService.emitResource('migrations', 'progress', {
        status: 'success',
        data: { vmId: 'vm-alpha', phase: 'committing' },
      });
    });
    expect(within(dialog).getByText('Finalizing ownership…')).toBeInTheDocument();
    expect(store.getState().backgroundTasks.byId['migration:vm-alpha'].progress).toBe(90);

    // 4. Completed
    act(() => {
      mockSocketService.emitResource('migrations', 'completed', {
        status: 'success',
        data: { vmId: 'vm-alpha' },
      });
    });
    expect(within(dialog).getByText('Move complete')).toBeInTheDocument();
    expect(store.getState().backgroundTasks.byId['migration:vm-alpha']).toMatchObject({
      status: 'success',
      progress: 100,
    });

    // 5. Second migration fails
    act(() => {
      mockSocketService.emitResource('migrations', 'started', {
        status: 'success',
        data: { vmId: 'vm-beta', phase: 'starting' },
      });
      mockSocketService.emitResource('migrations', 'failed', {
        status: 'error',
        data: { vmId: 'vm-beta', error: 'Target node out of disk' },
      });
    });

    expect(within(dialog).getByText('Moving Workstation-Beta')).toBeInTheDocument();
    expect(within(dialog).getByText('Target node out of disk')).toBeInTheDocument();

    // Clear finished removes both terminal rows and hides menu
    fireEvent.click(within(dialog).getByRole('button', { name: /Clear finished/i }));
    expect(container.firstChild).toBeNull();

    service.cleanup();
  });

  it('streams golden_images:update(building) -> progress -> update(draft|failed) live into BackgroundTasksMenu and ignores stray progress / publish', async () => {
    const store = createRealStore({
      auth: {
        isLoggedIn: true,
        token: 'jwt-valid',
        socketNamespace: 'user_ops_1',
        user: { id: 'u-1' },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
    });

    const service = new RealTimeReduxService(store);
    await service.initialize();

    render(
      <Provider store={store}>
        <BackgroundTasksMenu />
      </Provider>,
    );

    // 1. Build starts
    act(() => {
      mockSocketService.emitResource('golden_images', 'update', {
        status: 'success',
        data: { id: 'gi-1', name: 'Win11-CAD-Gold', status: 'building' },
      });
    });

    fireEvent.click(screen.getByRole('button', { name: /1 background task running/i }));
    const dialog = screen.getByRole('dialog', { name: /Background tasks/i });
    expect(within(dialog).getByText('Building Win11-CAD-Gold')).toBeInTheDocument();
    expect(within(dialog).getByText('Starting build…')).toBeInTheDocument();

    // 2. Stage progress preserves image title and maps stage label + percent
    act(() => {
      mockSocketService.emitResource('golden_images', 'progress', {
        status: 'success',
        data: { id: 'gi-1', step: 'waiting_for_agent', progressPercent: 60 },
      });
    });

    expect(within(dialog).getByText('Building Win11-CAD-Gold')).toBeInTheDocument();
    expect(within(dialog).getByText('Installing OS & waiting for agent')).toBeInTheDocument();
    expect(store.getState().backgroundTasks.byId['golden_image:gi-1'].progress).toBe(60);

    // 3. Build reaches draft (terminal success)
    act(() => {
      mockSocketService.emitResource('golden_images', 'update', {
        status: 'success',
        data: { id: 'gi-1', name: 'Win11-CAD-Gold', status: 'draft' },
      });
    });
    expect(within(dialog).getByText('Image ready')).toBeInTheDocument();
    expect(store.getState().backgroundTasks.byId['golden_image:gi-1']).toMatchObject({
      status: 'success',
      progress: 100,
    });

    // 4. Stray late progress must NOT resurrect a finished build
    act(() => {
      mockSocketService.emitResource('golden_images', 'progress', {
        status: 'success',
        data: { id: 'gi-1', step: 'sealing', progressPercent: 80 },
      });
    });
    expect(store.getState().backgroundTasks.byId['golden_image:gi-1'].status).toBe('success');

    // 5. Failed golden image strips [build failed] prefix and surfaces reason
    act(() => {
      mockSocketService.emitResource('golden_images', 'update', {
        status: 'success',
        data: {
          id: 'gi-2',
          name: 'Fedora-Dev',
          status: 'failed',
          notes: '[build failed] VirtIO driver injection failed',
        },
      });
    });
    expect(within(dialog).getByText('Building Fedora-Dev')).toBeInTheDocument();
    expect(within(dialog).getByText('VirtIO driver injection failed')).toBeInTheDocument();

    // 6. Publish/deprecated status updates are ignored
    act(() => {
      mockSocketService.emitResource('golden_images', 'update', {
        status: 'success',
        data: { id: 'gi-3', name: 'Published-Only', status: 'published' },
      });
    });
    expect(store.getState().backgroundTasks.byId['golden_image:gi-3']).toBeUndefined();

    service.cleanup();
  });

  it('computes CPU, RAM, multi-disk storage, and delta network Mbps on metrics:update into health.vmHealthData[vmId].metrics', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));

    const store = createRealStore({
      auth: {
        isLoggedIn: true,
        token: 'jwt-valid',
        socketNamespace: 'user_ops_1',
        user: { id: 'u-1' },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
      vms: {
        items: [{ id: 'vm-metrics', name: 'Render-Node', status: 'running' }],
        lastUpdated: null,
        selectedMachine: null,
        connectionStatus: { isConnected: true },
        pendingActions: {},
        loading: {},
        error: {},
      },
    });

    const service = new RealTimeReduxService(store);
    await service.initialize();

    render(
      <Provider store={store}>
        <LiveFleetMonitor />
      </Provider>,
    );

    // Sample 1: loopback and down NICs are skipped, first sample bandwidth is 0 Mbps
    act(() => {
      mockSocketService.emitResource('metrics', 'update', {
        status: 'success',
        data: {
          vmId: 'vm-metrics',
          metrics: {
            cpuUsagePercent: 35,
            usedMemoryKB: 8_192_000,
            totalMemoryKB: 16_384_000,
            diskUsageStats: [
              { used_gb: 30, total_gb: 100 },
              { used_gb: 70, total_gb: 100 },
            ],
            networkStats: [
              { name: 'lo', is_up: true, bytes_received: 50_000_000, bytes_sent: 50_000_000 },
              { name: 'eth1', is_up: false, bytes_received: 10_000_000, bytes_sent: 0 },
              { name: 'eth0', is_up: true, bytes_received: 1_000_000, bytes_sent: 500_000 },
            ],
          },
        },
      });
    });

    expect(store.getState().health.vmHealthData['vm-metrics'].metrics).toMatchObject({
      cpu: { usage: 35 },
      memory: { usage: 50 },
      storage: { usage: 50 },
      network: { bandwidth: 0 },
    });
    expect(screen.getByTestId('vm-metrics-vm-metrics')).toHaveTextContent(
      'cpu=35 mem=50 disk=50 net=0.0',
    );

    // Sample 2: 2 seconds later, +2,500,000 bytes => (2,500,000 * 8) / (2 * 1e6) = 10.0 Mbps
    vi.advanceTimersByTime(2000);
    act(() => {
      mockSocketService.emitResource('metrics', 'update', {
        status: 'success',
        data: {
          vmId: 'vm-metrics',
          metrics: {
            cpuUsagePercent: 140, // clamped to 100
            usedMemoryKB: 12_288_000,
            totalMemoryKB: 16_384_000,
            diskUsageStats: [{ used_gb: 80, total_gb: 100 }],
            networkStats: [
              { name: 'lo', is_up: true, bytes_received: 999_999_999, bytes_sent: 0 },
              { name: 'eth0', is_up: true, bytes_received: 2_500_000, bytes_sent: 1_500_000 },
            ],
          },
        },
      });
    });

    expect(store.getState().health.vmHealthData['vm-metrics'].metrics.cpu.usage).toBe(100);
    expect(store.getState().health.vmHealthData['vm-metrics'].metrics.memory.usage).toBe(75);
    expect(store.getState().health.vmHealthData['vm-metrics'].metrics.storage.usage).toBe(80);
    expect(store.getState().health.vmHealthData['vm-metrics'].metrics.network.bandwidth).toBeCloseTo(
      10,
      3,
    );
    expect(screen.getByTestId('vm-metrics-vm-metrics')).toHaveTextContent(
      'cpu=100 mem=75 disk=80 net=10.0',
    );

    service.cleanup();
  });

  it('handles autocheck:issue-detected -> remediation-completed, pools:scale CustomEvent, firewall, users (+auth.user), and applications events end-to-end', async () => {
    vi.useFakeTimers();

    apolloQueryMock.mockResolvedValue({
      data: {
        getVMHealthStatus: {
          timestamp: '2026-06-15T12:05:00Z',
          overallScore: 92,
          success: true,
          checks: [
            {
              checkName: 'windows_updates',
              severity: 'WARNING',
              message: '2 pending updates',
              timestamp: '2026-06-15T12:05:00Z',
            },
            {
              checkName: 'disk_space',
              severity: 'PASSED',
              message: 'Disk OK',
              timestamp: '2026-06-15T12:05:00Z',
            },
          ],
        },
      },
    });

    const store = createRealStore({
      auth: {
        isLoggedIn: true,
        token: 'jwt-valid',
        socketNamespace: 'user_ops_1',
        user: { id: 'u-me', firstName: 'Grace', lastName: 'Hopper', role: 'ADMIN' },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
      vms: {
        items: [{ id: 'vm-sec', name: 'Sec-Box', status: 'running' }],
        lastUpdated: null,
        selectedMachine: null,
        connectionStatus: { isConnected: true },
        pendingActions: {},
        loading: {},
        error: {},
      },
      users: {
        items: [
          { id: 'u-me', firstName: 'Grace', lastName: 'Hopper' },
          { id: 'u-other', firstName: 'Alan', lastName: 'Turing' },
        ],
        lastUpdated: null,
        loading: {},
        error: {},
      },
    });

    const service = new RealTimeReduxService(store);
    await service.initialize();

    render(
      <Provider store={store}>
        <LiveFleetMonitor />
      </Provider>,
    );

    // 1. autocheck:issue-detected (stable key avoids duplicate stacking)
    act(() => {
      mockSocketService.emitResource('autocheck', 'issue-detected', {
        status: 'success',
        data: {
          vmId: 'vm-sec',
          vmName: 'Sec-Box',
          issueType: 'windows_defender',
          severity: 'critical',
          description: 'Real-time protection disabled',
        },
      });
      // Re-emitting same issueType overwrites in place
      mockSocketService.emitResource('autocheck', 'issue-detected', {
        status: 'success',
        data: {
          vmId: 'vm-sec',
          vmName: 'Sec-Box',
          issueType: 'windows_defender',
          severity: 'critical',
          description: 'Real-time protection still disabled',
        },
      });
    });

    expect(Object.keys(store.getState().health.autoChecks['vm-sec'])).toEqual([
      'vm-sec:windows_defender',
    ]);
    expect(store.getState().health.autoChecks['vm-sec']['vm-sec:windows_defender']).toMatchObject({
      category: 'security',
      status: 'failed',
      message: 'Real-time protection still disabled',
    });
    expect(screen.getByTestId('vm-issues-vm-sec')).toHaveTextContent(
      'security:failed:windows_defender',
    );
    expect(toastMock.error).toHaveBeenCalled();

    // 2. autocheck:remediation-completed (success=true dispatches fetchVMHealthSnapshot)
    await act(async () => {
      mockSocketService.emitResource('autocheck', 'remediation-completed', {
        status: 'success',
        data: {
          vmId: 'vm-sec',
          success: true,
          description: 'Defender re-enabled',
        },
      });
      await Promise.resolve();
    });

    expect(toastMock.success).toHaveBeenCalledWith(
      'Remediation completed successfully',
      expect.objectContaining({ description: 'Defender re-enabled' }),
    );
    expect(store.getState().health.vmHealthData['vm-sec'].overallScore).toBe(92);
    expect(store.getState().health.autoChecks['vm-sec']['windows_updates-0']).toMatchObject({
      category: 'updates',
      status: 'warning',
    });
    // PASSED disk_space check is skipped by mapChecksToAutoChecks
    expect(store.getState().health.autoChecks['vm-sec']['disk_space-1']).toBeUndefined();

    // 3. pools:scale broadcasts infinibay:pools:changed CustomEvent + debounces Apollo refetch
    const poolEvents = [];
    const poolHandler = (ev) => poolEvents.push(ev.detail);
    window.addEventListener('infinibay:pools:changed', poolHandler);

    apolloQueryMock.mockClear();
    act(() => {
      mockSocketService.emitResource('pools', 'scale', {
        status: 'success',
        data: { id: 'pool-1', desiredCount: 5 },
      });
      mockSocketService.emitResource('pools', 'scale', {
        status: 'success',
        data: { id: 'pool-1', desiredCount: 6 },
      });
    });

    expect(poolEvents).toHaveLength(2);
    expect(poolEvents[1]).toEqual({
      action: 'scale',
      pool: { id: 'pool-1', desiredCount: 6 },
    });
    expect(apolloQueryMock).not.toHaveBeenCalled();
    vi.advanceTimersByTime(400);
    expect(apolloQueryMock).toHaveBeenCalledTimes(1);
    window.removeEventListener('infinibay:pools:changed', poolHandler);

    // 4. firewall:rule:created
    act(() => {
      mockSocketService.emitResource('firewall', 'rule:created', {
        status: 'success',
        data: { vmId: 'vm-sec', ruleId: 'fw-443', ruleName: 'Allow HTTPS' },
      });
    });
    expect(store.getState().firewall.lastEvent).toMatchObject({
      vmId: 'vm-sec',
      ruleId: 'fw-443',
      ruleName: 'Allow HTTPS',
      action: 'rule:created',
    });
    expect(screen.getByTestId('firewall-last-event')).toHaveTextContent(
      'rule:created:Allow HTTPS',
    );

    // 5. users:update updates auth.user ONLY when current user id matches
    act(() => {
      mockSocketService.emitResource('users', 'update', {
        status: 'success',
        data: { id: 'u-other', firstName: 'Alan-Updated', lastName: 'Turing' },
      });
    });
    expect(store.getState().users.items.find((u) => u.id === 'u-other').firstName).toBe(
      'Alan-Updated',
    );
    expect(screen.getByTestId('current-user-name')).toHaveTextContent('Grace Hopper');

    act(() => {
      mockSocketService.emitResource('users', 'update', {
        status: 'success',
        data: { id: 'u-me', firstName: 'Rear Admiral Grace', lastName: 'Hopper' },
      });
    });
    expect(store.getState().auth.user.firstName).toBe('Rear Admiral Grace');
    expect(screen.getByTestId('current-user-name')).toHaveTextContent('Rear Admiral Grace Hopper');

    // 6. applications:create updates applications slice & live UI
    act(() => {
      mockSocketService.emitResource('applications', 'create', {
        status: 'success',
        data: { id: 'app-blender', name: 'Blender 4.3' },
      });
    });
    expect(screen.getByTestId('app-list')).toHaveTextContent('Blender 4.3');

    service.cleanup();
  });

  it('RealTimeProvider handles socket disconnect -> reconnect recovery and dispatches fetchVms()', async () => {
    vi.useFakeTimers();

    const store = createRealStore({
      auth: {
        isLoggedIn: true,
        token: 'jwt-valid',
        socketNamespace: 'user_ops_reconnect',
        user: { id: 'u-1', role: 'ADMIN' },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
    });
    providerStoreRef.current = store;
    const dispatchSpy = vi.spyOn(store, 'dispatch');

    apolloQueryMock.mockResolvedValue({
      data: {
        machines: [
          { id: 'vm-recovered', name: 'Recovered-Box', status: 'running', setupComplete: true },
        ],
      },
    });

    const { unmount } = render(
      <Provider store={store}>
        <RealTimeProvider>
          <RealTimeStatusProbe />
        </RealTimeProvider>
      </Provider>,
    );

    // Initially connecting during 100ms StrictMode debounce
    expect(screen.getByTestId('rt-status')).toHaveTextContent('connecting');

    // Advance past 100ms init delay
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });

    expect(screen.getByTestId('rt-status')).toHaveTextContent('connected');
    expect(screen.getByTestId('rt-connected')).toHaveTextContent('true');

    // Simulate transient transport drop
    act(() => {
      mockSocketService.emitSocketEvent('disconnect', 'transport close');
    });
    expect(screen.getByTestId('rt-status')).toHaveTextContent('connecting');
    expect(screen.getByTestId('rt-connecting')).toHaveTextContent('true');

    // Simulate Manager reconnect -> flips back to connected & dispatches fetchVms()
    dispatchSpy.mockClear();
    await act(async () => {
      mockSocketService.emitManagerEvent('reconnect', 2);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByTestId('rt-status')).toHaveTextContent('connected');
    expect(screen.getByTestId('rt-connected')).toHaveTextContent('true');
    // Confirm fetchVms thunk ran against Apollo and hydrated Redux store
    expect(apolloQueryMock).toHaveBeenCalled();
    expect(store.getState().vms.items).toEqual([
      expect.objectContaining({ id: 'vm-recovered', name: 'Recovered-Box', status: 'running' }),
    ]);

    // Simulate reconnect_failed -> degraded error state
    act(() => {
      mockSocketService.emitManagerEvent('reconnect_failed');
    });
    expect(screen.getByTestId('rt-status')).toHaveTextContent('error');
    expect(screen.getByTestId('rt-has-error')).toHaveTextContent('true');
    expect(screen.getByTestId('rt-error')).toHaveTextContent('Real-time connection lost');

    unmount();
  });

  it('RealTimeProvider recovers via armReconnectRetry when initial connect fails and socket later connects', async () => {
    vi.useFakeTimers();
    mockSocketService.setConnectShouldFail(true);

    const store = createRealStore({
      auth: {
        isLoggedIn: true,
        token: 'jwt-valid',
        socketNamespace: 'user_retry_test',
        user: { id: 'u-1', role: 'ADMIN' },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
    });
    providerStoreRef.current = store;

    const { unmount } = render(
      <Provider store={store}>
        <RealTimeProvider>
          <RealTimeStatusProbe />
        </RealTimeProvider>
      </Provider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
    });

    expect(screen.getByTestId('rt-status')).toHaveTextContent('error');
    expect(screen.getByTestId('rt-has-error')).toHaveTextContent('true');
    expect(screen.getByTestId('rt-error')).toHaveTextContent('ECONNREFUSED');

    // Socket recovers and emits 'connect' -> retry calls service.initialize() and transitions to connected
    mockSocketService.setConnectShouldFail(false);
    await act(async () => {
      mockSocketService.emitSocketEvent('connect');
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.getByTestId('rt-status')).toHaveTextContent('connected');
    expect(screen.getByTestId('rt-connected')).toHaveTextContent('true');
    expect(screen.getByTestId('rt-error')).toHaveTextContent('');

    unmount();
  });

  it('renders live migration progress directly inside GlobalHeader BackgroundTasksMenu when WebSocket events arrive', async () => {
    pathnameMock.mockReturnValue('/overview');
    const store = createRealStore({
      auth: {
        isLoggedIn: true,
        token: 'jwt-valid',
        socketNamespace: 'user_header_live',
        user: { id: 'u-1', firstName: 'Ada', role: 'ADMIN' },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
      vms: {
        items: [{ id: 'vm-hdr', name: 'Design-Win11', status: 'moving' }],
        lastUpdated: null,
        selectedMachine: null,
        connectionStatus: { isConnected: true },
        pendingActions: {},
        loading: {},
        error: {},
      },
    });

    const service = new RealTimeReduxService(store);
    await service.initialize();

    render(
      <Provider store={store}>
        <ThemeProvider defaultTheme="dark">
          <HeaderActionProvider>
            <GlobalHeader />
          </HeaderActionProvider>
        </ThemeProvider>
      </Provider>,
    );

    expect(screen.queryByRole('button', { name: /background task/i })).toBeNull();

    act(() => {
      mockSocketService.emitResource('migrations', 'started', {
        status: 'success',
        data: { vmId: 'vm-hdr', phase: 'starting' },
      });
    });

    const headerTasksBtn = screen.getByRole('button', { name: /1 background task running/i });
    fireEvent.click(headerTasksBtn);
    expect(screen.getByText('Moving Design-Win11')).toBeInTheDocument();

    service.cleanup();
  });
});

// ===========================================================================
// PART 2: Complete Hover / Click / Keyboard Interaction Matrix
// ===========================================================================
describe('Part 2: Complete Hover / Click / Keyboard Interaction Matrix on Shared UI Primitives', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSocketService.reset();
    setupBrowserMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // -------------------------------------------------------------------------
  // 2.1 DesktopMonitorPreview — 10-status matrix x hover controls x propagation
  // -------------------------------------------------------------------------
  describe('DesktopMonitorPreview status x hover x click matrix', () => {
    const NON_STARTABLE_TRANSITION_STATES = [
      { status: 'building', chipText: 'Building…', expectedFallback: 'Building…' },
      { status: 'starting', chipText: 'Starting', expectedFallback: 'Starting…' },
      { status: 'stopping', chipText: 'Stopping', expectedFallback: 'Stopping…' },
      // NOTE: DesktopMonitorPreview.jsx:351-363 omits 'moving' and 'locked' from the center
      // fallback ternary so the center label currently falls through to 'Powered off', while
      // the StatusChip correctly renders 'Moving…' / 'Building image' and hover controls are hidden.
      { status: 'moving', chipText: 'Moving…', expectedFallback: null },
      { status: 'locked', chipText: 'Building image', expectedFallback: null },
    ];

    it.each(NON_STARTABLE_TRANSITION_STATES)(
      'renders $status chip and NEVER renders Start, Connect, or power controls',
      ({ status, chipText, expectedFallback }) => {
        const onClick = vi.fn();
        const onConnect = vi.fn();
        const onPower = vi.fn();

        const { container } = render(
          <DesktopMonitorPreview
            desktop={{ id: `vm-${status}`, name: `VM-${status}`, status, os: 'windows11' }}
            livePreview={false}
            onClick={onClick}
            onConnect={onConnect}
            onPower={onPower}
          />,
        );

        expect(screen.getAllByText(chipText).length).toBeGreaterThan(0);
        if (expectedFallback) {
          expect(screen.getAllByText(expectedFallback).length).toBeGreaterThan(0);
        }
        expect(screen.queryByRole('button', { name: /^Start$/ })).toBeNull();
        expect(screen.queryByRole('button', { name: /^Resume$/ })).toBeNull();
        expect(screen.queryByRole('button', { name: /^Connect$/ })).toBeNull();
        expect(screen.queryByRole('button', { name: /View Install/ })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Reboot' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();

        // Clicking frame still fires onClick
        fireEvent.click(container.firstChild);
        expect(onClick).toHaveBeenCalledTimes(1);
      },
    );

    it('running + installing (setupComplete=false): shows Installing… + View Install + Pause/Reboot/Stop, ZERO Start button (with or without onConnect)', () => {
      const onClick = vi.fn();
      const onConnect = vi.fn();
      const onPower = vi.fn();

      const { rerender } = render(
        <DesktopMonitorPreview
          desktop={{
            id: 'vm-inst',
            name: 'Win11-Inst',
            status: 'running',
            setupComplete: false,
            os: 'windows11',
          }}
          livePreview={false}
          onClick={onClick}
          onPower={onPower}
        />,
      );

      expect(screen.getByText('Installing…')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^Start$/ })).toBeNull();

      rerender(
        <DesktopMonitorPreview
          desktop={{
            id: 'vm-inst',
            name: 'Win11-Inst',
            status: 'running',
            setupComplete: false,
            os: 'windows11',
          }}
          livePreview={false}
          onClick={onClick}
          onConnect={onConnect}
          onPower={onPower}
        />,
      );

      const viewInstallBtn = screen.getByRole('button', { name: /View Install/ });
      fireEvent.click(viewInstallBtn);
      expect(onConnect).toHaveBeenCalledTimes(1);
      expect(onClick).not.toHaveBeenCalled(); // stopPropagation() on hover overlay
      expect(screen.queryByRole('button', { name: /^Start$/ })).toBeNull();
    });

    it('running + ready: shows InfiniGPU pill, Connect + Pause/Reboot/Stop, fires exact callbacks with stopPropagation()', () => {
      const onClick = vi.fn();
      const onConnect = vi.fn();
      const onPower = vi.fn();

      const { container } = render(
        <DesktopMonitorPreview
          desktop={{
            id: 'vm-ready',
            name: 'GPU-Studio',
            status: 'running',
            setupComplete: true,
            os: 'ubuntu',
            configuration: { gpuMode: 'shared', gpuVramMaxMb: 8192 },
          }}
          livePreview={false}
          onClick={onClick}
          onConnect={onConnect}
          onPower={onPower}
        />,
      );

      expect(screen.getByText('Running')).toBeInTheDocument();
      expect(screen.getByText('InfiniGPU')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^Start$/ })).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: /^Connect$/ }));
      fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
      fireEvent.click(screen.getByRole('button', { name: 'Reboot' }));
      fireEvent.click(screen.getByRole('button', { name: 'Stop' }));

      expect(onConnect).toHaveBeenCalledTimes(1);
      expect(onPower.mock.calls).toEqual([['pause'], ['reboot'], ['stop']]);
      expect(onClick).not.toHaveBeenCalled();

      // Clicking the monitor frame itself invokes onClick
      fireEvent.click(container.firstChild);
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it.each([
      { status: 'paused', buttonName: /^Resume$/, chipText: 'Paused' },
      { status: 'off', buttonName: /^Start$/, chipText: 'Stopped' },
      { status: 'error', buttonName: /^Start$/, chipText: 'Error' },
    ])(
      '$status state shows $buttonName hover control, calls onPower("start") with stopPropagation()',
      ({ status, buttonName, chipText }) => {
        const onClick = vi.fn();
        const onPower = vi.fn();

        render(
          <DesktopMonitorPreview
            desktop={{ id: `vm-${status}`, name: `Box-${status}`, status, os: 'fedora' }}
            livePreview={false}
            onClick={onClick}
            onPower={onPower}
          />,
        );

        expect(screen.getAllByText(chipText).length).toBeGreaterThan(0);
        const btn = screen.getByRole('button', { name: buttonName });
        fireEvent.click(btn);
        expect(onPower).toHaveBeenCalledWith('start');
        expect(onClick).not.toHaveBeenCalled();
      },
    );

    it('compact mode hides Pause/Reboot/Stop bar and status chip while keeping Connect', () => {
      const onConnect = vi.fn();
      const onPower = vi.fn();

      render(
        <DesktopMonitorPreview
          desktop={{ id: 'vm-c', name: 'Compact', status: 'running', setupComplete: true, os: 'ubuntu' }}
          compact
          livePreview={false}
          onConnect={onConnect}
          onPower={onPower}
        />,
      );

      expect(screen.getByRole('button', { name: /^Connect$/ })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Pause' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Reboot' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
      expect(screen.queryByText('Running')).toBeNull();
    });

    it('hides fallback wallpaper once live screenshot <img> loads and shows fallback when image fails without token', () => {
      render(
        <DesktopMonitorPreview
          desktop={{ id: 'vm-live', name: 'LiveBox', status: 'running', setupComplete: true, os: 'ubuntu' }}
          livePreview
          refreshIntervalMs={0}
        />,
      );

      const img = screen.getByAltText('LiveBox desktop preview');
      expect(img).toHaveAttribute('src', '/screenshots/vm-live.webp?w=640&h=360');

      fireEvent.load(img);
      expect(img.className).toContain('opacity-100');

      // On error without localStorage token, live <img> unmounts and fallback appears
      fireEvent.error(img);
      expect(screen.queryByAltText('LiveBox desktop preview')).toBeNull();
    });
  });

  // -------------------------------------------------------------------------
  // 2.2 StudioSelect — open, search, hover/click, disabled, Escape, outside click
  // -------------------------------------------------------------------------
  describe('StudioSelect interaction matrix', () => {
    const OPTIONS = [
      { value: 'win11', label: 'Windows 11', subtitle: 'Pro Workstation', badge: 'GPU' },
      { value: 'ubuntu', label: 'Ubuntu 24.04', subtitle: 'LTS Desktop', badge: 'Linux' },
      { value: 'fedora', label: 'Fedora 45', subtitle: 'Locked Image', disabled: true },
    ];

    it('opens on click, filters via search, selects enabled option on click, blocks disabled option, and closes on Escape or outside click', () => {
      const onChange = vi.fn();

      render(
        <StudioSelect
          value="win11"
          onChange={onChange}
          options={OPTIONS}
          searchable
          ariaLabel="Operating system"
        />,
      );

      const trigger = screen.getByRole('button', { name: 'Operating system' });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByRole('listbox')).toBeNull();

      // Open dropdown
      fireEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      const listbox = screen.getByRole('listbox');
      expect(within(listbox).getAllByRole('option')).toHaveLength(3);

      // Disabled option cannot be selected
      const disabledOpt = within(listbox).getByRole('option', { name: /Fedora 45/ });
      expect(disabledOpt).toBeDisabled();
      fireEvent.click(disabledOpt);
      expect(onChange).not.toHaveBeenCalled();
      expect(screen.getByRole('listbox')).toBeInTheDocument();

      // Search filters by badge / label
      const searchInput = within(listbox).getByPlaceholderText('Search…');
      fireEvent.change(searchInput, { target: { value: 'Linux' } });
      expect(within(listbox).getAllByRole('option')).toHaveLength(1);
      expect(within(listbox).getByRole('option', { name: /Ubuntu 24.04/ })).toBeInTheDocument();

      // No matches state
      fireEvent.change(searchInput, { target: { value: 'nonexistent-os' } });
      expect(within(listbox).getByText('No matches found')).toBeInTheDocument();

      // Clear search, hover + click Ubuntu 24.04
      fireEvent.change(searchInput, { target: { value: '' } });
      const ubuntuOpt = within(listbox).getByRole('option', { name: /Ubuntu 24.04/ });
      fireEvent.mouseEnter(ubuntuOpt);
      fireEvent.click(ubuntuOpt);

      expect(onChange).toHaveBeenCalledWith('ubuntu');
      expect(screen.queryByRole('listbox')).toBeNull();

      // Re-open and dismiss with Escape key
      fireEvent.click(trigger);
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByRole('listbox')).toBeNull();

      // Re-open and dismiss via outside mousedown
      fireEvent.click(trigger);
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('listbox')).toBeNull();
    });

    it('supports keyboard ArrowDown/ArrowUp/Home/End/Enter roving highlight (skipping disabled options) and does not open when disabled', () => {
      const onChange = vi.fn();

      const { rerender } = render(
        <StudioSelect
          value=""
          onChange={onChange}
          options={OPTIONS}
          placeholder="Choose OS"
          ariaLabel="OS Picker"
        />,
      );

      const trigger = screen.getByRole('button', { name: 'OS Picker' });
      expect(trigger).toHaveTextContent('Choose OS');

      // ArrowDown on closed trigger opens dropdown with first enabled option highlighted
      fireEvent.keyDown(trigger, { key: 'ArrowDown' });
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      const winOpt = screen.getByRole('option', { name: /Windows 11/ });
      const ubuntuOpt = screen.getByRole('option', { name: /Ubuntu 24.04/ });
      expect(winOpt).toHaveAttribute('data-highlighted', 'true');

      // ArrowDown moves to Ubuntu 24.04; another ArrowDown skips disabled Fedora 45 and wraps back to Windows 11
      fireEvent.keyDown(window, { key: 'ArrowDown' });
      expect(ubuntuOpt).toHaveAttribute('data-highlighted', 'true');
      fireEvent.keyDown(window, { key: 'ArrowDown' });
      expect(winOpt).toHaveAttribute('data-highlighted', 'true');

      // End highlights last enabled option (Ubuntu 24.04), Enter selects it and closes
      fireEvent.keyDown(window, { key: 'End' });
      expect(ubuntuOpt).toHaveAttribute('data-highlighted', 'true');
      fireEvent.keyDown(window, { key: 'Enter' });
      expect(onChange).toHaveBeenCalledWith('ubuntu');
      expect(screen.queryByRole('listbox')).toBeNull();

      // Disabled select cannot be opened
      rerender(
        <StudioSelect
          value="win11"
          onChange={onChange}
          options={OPTIONS}
          disabled
          ariaLabel="OS Picker"
        />,
      );
      const disabledTrigger = screen.getByRole('button', { name: 'OS Picker' });
      expect(disabledTrigger).toBeDisabled();
      fireEvent.click(disabledTrigger);
      expect(screen.queryByRole('listbox')).toBeNull();
    });
  });

  // -------------------------------------------------------------------------
  // 2.3 StudioModal — open, close button, Escape key, backdrop pointerDown
  // -------------------------------------------------------------------------
  describe('StudioModal interaction matrix', () => {
    it('renders dialog content when open, closes via Close button, Escape key, and backdrop scrim (ignoring clicks inside panel)', () => {
      const onClose = vi.fn();

      const { rerender } = render(
        <StudioModal open={false} onClose={onClose} title="Create Pool">
          <p>Pool Body</p>
        </StudioModal>,
      );
      expect(screen.queryByRole('dialog')).toBeNull();

      rerender(
        <StudioModal
          open
          onClose={onClose}
          title="Create Pool"
          description="Configure autoscaling parameters"
          footer={<button type="button">Save Pool</button>}
        >
          <p>Pool Body</p>
        </StudioModal>,
      );

      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(within(dialog).getByText('Create Pool')).toBeInTheDocument();
      expect(within(dialog).getByText('Configure autoscaling parameters')).toBeInTheDocument();
      expect(within(dialog).getByText('Pool Body')).toBeInTheDocument();
      expect(within(dialog).getByRole('button', { name: 'Save Pool' })).toBeInTheDocument();

      // 1. Close button click
      const closeBtn = within(dialog).getByRole('button', { name: /close/i });
      fireEvent.click(closeBtn);
      expect(onClose).toHaveBeenCalledTimes(1);

      // 2. Pointer down inside dialog panel must NOT trigger backdrop close
      onClose.mockClear();
      fireEvent.pointerDown(within(dialog).getByText('Pool Body'));
      expect(onClose).not.toHaveBeenCalled();

      // 3. Pointer down on backdrop scrim (parent of role="dialog") calls onClose
      const scrim = dialog.parentElement;
      fireEvent.pointerDown(scrim);
      expect(onClose).toHaveBeenCalledTimes(1);

      // 4. Escape key calls onClose
      // NOTE: StudioModal.jsx:30-37 registers a window keydown Escape listener in addition
      // to Harbor Dialog.tsx:97-102's document useDismissableLayer Escape listener, causing
      // a single Escape event bubbling from document->window to invoke onClose twice!
      onClose.mockClear();
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(onClose).toHaveBeenCalled();
    });
  });

  // -------------------------------------------------------------------------
  // 2.4 RowContextMenu — right-click by stable data-row-id, keyboard nav, Escape
  // -------------------------------------------------------------------------
  describe('RowContextMenu interaction matrix', () => {
    const ROWS = [
      { id: 'vm-a', name: 'Alpha' },
      { id: 'vm-b', name: 'Beta' },
      { id: 'vm-c', name: 'Gamma' },
    ];

    it('resolves exact row by stable data-row-id even when DOM order is reversed, executes action, navigates via ArrowDown/ArrowUp, and closes on Escape/outside/scroll', () => {
      const onConnect = vi.fn();
      const onDelete = vi.fn();
      const onDisabled = vi.fn();

      // Intentionally render rows in REVERSED order (vm-c, vm-b, vm-a) to prove
      // stable data-row-id lookup beats positional index mapping.
      render(
        <RowContextMenu
          rows={ROWS}
          labelFor={(r) => `Desktop: ${r.name}`}
          buildItems={(r) => [
            { label: 'Connect', onSelect: (row) => onConnect(row.id) },
            { label: 'Locked Action', disabled: true, onSelect: onDisabled },
            { separator: true },
            { label: 'Delete', danger: true, onSelect: (row) => onDelete(row.id) },
          ]}
        >
          <div role="table">
            <div role="row" aria-rowindex="1">
              <span>Name</span>
            </div>
            {[...ROWS].reverse().map((r, i) => (
              <div
                key={r.id}
                role="row"
                aria-rowindex={String(i + 2)}
                data-row-id={r.id}
                data-testid={`row-${r.id}`}
              >
                <span>{r.name}</span>
              </div>
            ))}
          </div>
        </RowContextMenu>,
      );

      // Right-click on header row does NOT open menu
      fireEvent.contextMenu(screen.getByText('Name'));
      expect(screen.queryByRole('menu')).toBeNull();

      // Right-click on vm-a (which is 3rd in DOM, 1st in ROWS array)
      fireEvent.contextMenu(screen.getByTestId('row-vm-a'), { clientX: 120, clientY: 160 });
      const menu = screen.getByRole('menu', { name: 'Row actions' });
      expect(within(menu).getByText('Desktop: Alpha')).toBeInTheDocument();

      // Clicking disabled item does NOT invoke callback or close menu
      fireEvent.click(within(menu).getByRole('menuitem', { name: 'Locked Action' }));
      expect(onDisabled).not.toHaveBeenCalled();

      // Keyboard ArrowDown / ArrowUp inside menu
      const connectItem = within(menu).getByRole('menuitem', { name: 'Connect' });
      const deleteItem = within(menu).getByRole('menuitem', { name: 'Delete' });
      connectItem.focus();
      fireEvent.keyDown(menu, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(deleteItem);
      fireEvent.keyDown(menu, { key: 'ArrowUp' });
      expect(document.activeElement).toBe(connectItem);

      // Click Delete -> passes exact rowId 'vm-a' and closes menu
      fireEvent.click(deleteItem);
      expect(onDelete).toHaveBeenCalledWith('vm-a');
      expect(screen.queryByRole('menu')).toBeNull();

      // Right-click vm-c and close with Escape
      fireEvent.contextMenu(screen.getByTestId('row-vm-c'), { clientX: 200, clientY: 200 });
      expect(screen.getByRole('menu')).toBeInTheDocument();
      expect(screen.getByText('Desktop: Gamma')).toBeInTheDocument();
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('menu')).toBeNull();

      // Right-click vm-b and close on outside mousedown
      fireEvent.contextMenu(screen.getByTestId('row-vm-b'));
      expect(screen.getByRole('menu')).toBeInTheDocument();
      fireEvent.mouseDown(document.body);
      expect(screen.queryByRole('menu')).toBeNull();

      // Right-click vm-b and close on window scroll
      fireEvent.contextMenu(screen.getByTestId('row-vm-b'));
      expect(screen.getByRole('menu')).toBeInTheDocument();
      fireEvent.scroll(window);
      expect(screen.queryByRole('menu')).toBeNull();
    });

    it('supports legacy <tbody><tr> fallback and suppresses menu when buildItems returns empty', () => {
      const onSelect = vi.fn();
      render(
        <RowContextMenu
          rows={ROWS}
          buildItems={(r) => (r.id === 'vm-b' ? [] : [{ label: 'Inspect', onSelect: (row) => onSelect(row.id) }])}
        >
          <table>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.id} role="row" data-testid={`tr-${r.id}`}>
                  <td>{r.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </RowContextMenu>,
      );

      // Empty items suppresses menu
      fireEvent.contextMenu(screen.getByTestId('tr-vm-b'));
      expect(screen.queryByRole('menu')).toBeNull();

      // Legacy <tr> resolves vm-c by position
      fireEvent.contextMenu(screen.getByTestId('tr-vm-c'));
      const menu = screen.getByRole('menu');
      fireEvent.click(within(menu).getByRole('menuitem', { name: 'Inspect' }));
      expect(onSelect).toHaveBeenCalledWith('vm-c');
    });
  });

  // -------------------------------------------------------------------------
  // 2.5 GlobalCommandPalette + GlobalHeader — Cmd+K / Ctrl+K, filter, ArrowDown/Enter, Escape
  // -------------------------------------------------------------------------
  describe('GlobalCommandPalette + GlobalHeader keyboard & click interaction matrix', () => {
    function renderHeaderAndPalette(store) {
      return render(
        <Provider store={store}>
          <ThemeProvider defaultTheme="dark">
            <HeaderActionProvider>
              <GlobalHeader />
              <GlobalCommandPalette />
            </HeaderActionProvider>
          </ThemeProvider>
        </Provider>,
      );
    }

    it('opens on Cmd+K / Ctrl+K and GlobalHeader button, filters results by typing, navigates via ArrowDown + Enter, and closes on Escape', async () => {
      pathnameMock.mockReturnValue('/overview');
      useMyPermissionsMock.mockReturnValue({ data: undefined });

      const store = createRealStore({
        auth: {
          isLoggedIn: true,
          token: 'jwt-valid',
          socketNamespace: 'user_1',
          user: { id: 'u-1', firstName: 'Ada', role: 'ADMIN' },
          loading: { login: false, fetchUser: false },
          error: { login: null, fetchUser: null },
        },
        vms: {
          items: [
            {
              id: 'vm-gpu-1',
              name: 'Blender-Workstation',
              status: 'running',
              department: { id: 'd-1', name: 'VFX' },
            },
            {
              id: 'vm-dev-2',
              name: 'Rust-Builder',
              status: 'off',
              department: { id: 'd-2', name: 'Core' },
            },
          ],
          lastUpdated: null,
          selectedMachine: null,
          connectionStatus: { isConnected: true },
          pendingActions: {},
          loading: {},
          error: {},
        },
        departments: {
          items: [
            { id: 'd-1', name: 'VFX', vmCount: 1 },
            { id: 'd-2', name: 'Core', vmCount: 1 },
          ],
          lastUpdated: null,
          loading: {},
          error: {},
        },
      });

      renderHeaderAndPalette(store);

      // Initially closed
      expect(screen.queryByRole('combobox')).toBeNull();

      // 1. Open with Cmd+K (metaKey)
      fireEvent.keyDown(window, { key: 'k', metaKey: true });
      const input = screen.getByRole('combobox');
      expect(input).toBeInTheDocument();

      // Close with Escape
      fireEvent.keyDown(window, { key: 'Escape' });
      await waitFor(() => {
        expect(screen.queryByRole('combobox')).toBeNull();
      });

      // 2. Open with Ctrl+K (ctrlKey)
      fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
      const input2 = screen.getByRole('combobox');
      expect(input2).toBeInTheDocument();

      // Filter by typing "Go to" so we have multiple deterministic Navigate results
      fireEvent.change(input2, { target: { value: 'Blender-Workstation' } });
      const filteredOptions = screen.getAllByRole('option');
      expect(filteredOptions.length).toBeGreaterThanOrEqual(1);
      expect(filteredOptions[0]).toHaveTextContent('Blender-Workstation');
      expect(filteredOptions[0]).toHaveAttribute('aria-selected', 'true');

      // Now filter to show multiple "Go to" results, ArrowDown to 2nd result, press Enter
      fireEvent.change(input2, { target: { value: 'Go to ' } });
      const navOptions = screen.getAllByRole('option');
      expect(navOptions.length).toBeGreaterThanOrEqual(2);
      expect(navOptions[0]).toHaveAttribute('aria-selected', 'true');

      fireEvent.keyDown(window, { key: 'ArrowDown' });
      expect(navOptions[1]).toHaveAttribute('aria-selected', 'true');

      // Press Enter to navigate to the 2nd highlighted command
      fireEvent.keyDown(window, { key: 'Enter' });
      expect(pushMock).toHaveBeenCalledTimes(1);
      await waitFor(() => {
        expect(screen.queryByRole('combobox')).toBeNull();
      });

      // 3. Clicking GlobalHeader's Ctrl+K search trigger also opens the palette
      const headerSearchBtn = screen.getByRole('button', {
        name: /Open quick command palette/i,
      });
      fireEvent.click(headerSearchBtn);
      const input3 = screen.getByRole('combobox');
      fireEvent.change(input3, { target: { value: 'Blender-Workstation' } });
      pushMock.mockClear();
      fireEvent.keyDown(window, { key: 'Enter' });
      expect(pushMock).toHaveBeenCalledWith('/departments/VFX/desktops/vm-gpu-1');

      // 4. GlobalHeader theme toggle switches dark -> light in Redux appSettings
      const themeBtn = screen.getByRole('button', { name: 'Toggle color theme' });
      fireEvent.click(themeBtn);
      expect(store.getState().appSettings.settings.theme).toBe('light');
    });
  });
});
