import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

// ── Hoisted controllable mocks ──────────────────────────────────────────────
const {
  routerPushMock,
  routerReplaceMock,
  pathnameMock,
  searchParamsMock,
  toastMock,
  usePermissionsMock,
  apolloClientMock,
  getValidAccessTokenMock,
  getWsStatusMock,
  subscribeWsStatusMock,
  wsStatusListeners,
  useQueryMock,
  useSubscriptionMock,
  useMutationMock,
  apolloHookQueryMock,
  identityHooksMocks,
  departmentsQueryMock,
  packagesHooksMocks,
  scriptsHooksMocks,
  socketHandlers,
  authUtilMock,
  systemStatusMock,
  axiosPostMock,
  axiosIsCancelMock,
} = vi.hoisted(() => {
  const toastFn = Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    dismiss: vi.fn(),
  });

  const listeners = new Set();
  const handlers = new Map();

  return {
    routerPushMock: vi.fn(),
    routerReplaceMock: vi.fn(),
    pathnameMock: vi.fn(() => '/settings'),
    searchParamsMock: vi.fn(() => new URLSearchParams()),
    toastMock: toastFn,
    usePermissionsMock: vi.fn(),
    apolloClientMock: {
      query: vi.fn(),
      mutate: vi.fn(),
    },
    getValidAccessTokenMock: vi.fn(),
    getWsStatusMock: vi.fn(() => 'connected'),
    subscribeWsStatusMock: vi.fn((cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    }),
    wsStatusListeners: listeners,
    useQueryMock: vi.fn(),
    useSubscriptionMock: vi.fn(),
    useMutationMock: vi.fn(),
    apolloHookQueryMock: vi.fn(),
    identityHooksMocks: {
      useIdentityProvidersQuery: vi.fn(),
      useCreateIdentityProviderMutation: vi.fn(),
      useTestIdentityProviderConfigMutation: vi.fn(),
      useTestIdentityProviderMutation: vi.fn(),
      useSyncIdentityProviderMutation: vi.fn(),
      useDeleteIdentityProviderMutation: vi.fn(),
    },
    departmentsQueryMock: vi.fn(),
    packagesHooksMocks: {
      usePackagesQuery: vi.fn(),
      useEnablePackageMutation: vi.fn(),
      useDisablePackageMutation: vi.fn(),
      useUninstallPackageMutation: vi.fn(),
    },
    scriptsHooksMocks: {
      useScriptsQuery: vi.fn(),
      useDeleteScriptMutation: vi.fn(),
      useCreateScriptMutation: vi.fn(),
    },
    socketHandlers: handlers,
    authUtilMock: {
      fetchAppSettings: vi.fn(),
      updateAppSettings: vi.fn(),
      fetchFeatureFlags: vi.fn(),
      setFeatureFlag: vi.fn(),
    },
    systemStatusMock: vi.fn(),
    axiosPostMock: vi.fn(),
    axiosIsCancelMock: vi.fn(() => false),
  };
});

// ── Module mocks ────────────────────────────────────────────────────────────
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPushMock,
    replace: routerReplaceMock,
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => pathnameMock(),
  useSearchParams: () => searchParamsMock(),
}));

vi.mock('sonner', () => ({
  toast: toastMock,
}));

vi.mock('@/hooks/usePageHeader', () => ({
  usePageHeader: vi.fn(),
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => usePermissionsMock(),
}));

vi.mock('@/apollo-client', () => ({
  default: apolloClientMock,
  getValidAccessToken: (...args) => getValidAccessTokenMock(...args),
  getWsStatus: (...args) => getWsStatusMock(...args),
  subscribeWsStatus: (...args) => subscribeWsStatusMock(...args),
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (...args) => useQueryMock(...args),
  useSubscription: (...args) => useSubscriptionMock(...args),
  useMutation: (...args) => useMutationMock(...args),
  useApolloClient: () => ({ query: apolloHookQueryMock }),
}));

vi.mock('@/gql/hooks', () => ({
  UsersDocument: { kind: 'Document', definitions: [], loc: { source: { body: 'query Users' } } },
  CreateUserDocument: { kind: 'Document', definitions: [], loc: { source: { body: 'mutation CreateUser' } } },
  UpdateUserDocument: { kind: 'Document', definitions: [], loc: { source: { body: 'mutation UpdateUser' } } },
  useIdentityProvidersQuery: (...args) => identityHooksMocks.useIdentityProvidersQuery(...args),
  useCreateIdentityProviderMutation: (...args) => identityHooksMocks.useCreateIdentityProviderMutation(...args),
  useTestIdentityProviderConfigMutation: (...args) => identityHooksMocks.useTestIdentityProviderConfigMutation(...args),
  useTestIdentityProviderMutation: (...args) => identityHooksMocks.useTestIdentityProviderMutation(...args),
  useSyncIdentityProviderMutation: (...args) => identityHooksMocks.useSyncIdentityProviderMutation(...args),
  useDeleteIdentityProviderMutation: (...args) => identityHooksMocks.useDeleteIdentityProviderMutation(...args),
  useDepartmentsQuery: (...args) => departmentsQueryMock(...args),
  usePackagesQuery: (...args) => packagesHooksMocks.usePackagesQuery(...args),
  useEnablePackageMutation: (...args) => packagesHooksMocks.useEnablePackageMutation(...args),
  useDisablePackageMutation: (...args) => packagesHooksMocks.useDisablePackageMutation(...args),
  useUninstallPackageMutation: (...args) => packagesHooksMocks.useUninstallPackageMutation(...args),
  useScriptsQuery: (...args) => scriptsHooksMocks.useScriptsQuery(...args),
  useDeleteScriptMutation: (...args) => scriptsHooksMocks.useDeleteScriptMutation(...args),
  useCreateScriptMutation: (...args) => scriptsHooksMocks.useCreateScriptMutation(...args),
}));

vi.mock('@/services/socketService', () => ({
  getSocketService: () => ({
    subscribeToAllResourceEvents: (resource, cb) => {
      if (!socketHandlers.has(resource)) socketHandlers.set(resource, new Set());
      socketHandlers.get(resource).add(cb);
      return () => socketHandlers.get(resource)?.delete(cb);
    },
  }),
}));

vi.mock('@/utils/auth', () => ({
  default: authUtilMock,
}));

vi.mock('@/hooks/useSystemStatus', () => ({
  useSystemStatus: (...args) => systemStatusMock(...args),
  default: (...args) => systemStatusMock(...args),
}));

vi.mock('axios', () => ({
  default: {
    post: (...args) => axiosPostMock(...args),
    isCancel: (...args) => axiosIsCancelMock(...args),
  },
}));

// ── Real pages, reducers & providers under test ─────────────────────────────
import UsersPage from '@/app/users/page';
import IdentityListPage from '@/app/identity/page';
import EventsPage from '@/app/events/page';
import SettingsPage from '@/app/settings/page';
import {
  AUDIT_EVENTS_QUERY,
  AUDIT_ACTION_CATALOG_QUERY,
  VERIFY_AUDIT_CHAIN_QUERY,
} from '@/app/events/_components/audit-gql';
import {
  START_OS_ISO_DOWNLOAD,
  CANCEL_OS_ISO_DOWNLOAD,
} from '@/lib/setupOps';
import usersReducer from '@/state/slices/users';
import authReducer from '@/state/slices/auth';
import appSettingsReducer from '@/state/slices/appSettings';
import featureFlagsReducer from '@/state/slices/featureFlags';
import { ThemeProvider } from '@/contexts/ThemeProvider';

// ── Browser API polyfills for jsdom ─────────────────────────────────────────
if (typeof window !== 'undefined') {
  if (!window.matchMedia) {
    window.matchMedia = vi.fn().mockImplementation((query) => ({
      matches: query.includes('dark'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  }
  if (!globalThis.ResizeObserver) {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  window.scrollTo = vi.fn();
}

// ── Shared fixtures & store builder ─────────────────────────────────────────
const SAMPLE_USERS = [
  {
    id: 'u-1',
    firstName: 'Alice',
    lastName: 'Admin',
    email: 'alice@infinibay.test',
    role: 'SUPER_ADMIN',
    createdAt: '2025-01-15T10:00:00.000Z',
  },
  {
    id: 'u-2',
    firstName: 'Bob',
    lastName: 'Operator',
    email: 'bob@infinibay.test',
    role: 'ADMIN',
    createdAt: '2025-02-20T12:00:00.000Z',
  },
  {
    id: 'u-3',
    firstName: 'Carol',
    lastName: 'Viewer',
    email: 'carol@infinibay.test',
    role: 'USER',
    createdAt: '2025-03-05T09:30:00.000Z',
  },
];

const SAMPLE_PROVIDERS = [
  {
    id: 'idp-1',
    name: 'Corp AD',
    providerType: 'ACTIVE_DIRECTORY',
    domain: 'corp.example.com',
    host: 'dc01.corp.example.com',
    port: 636,
    status: 'CONNECTED',
    enabled: true,
    lastSyncAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
    lastError: null,
  },
  {
    id: 'idp-2',
    name: 'OpenLDAP Lab',
    providerType: 'LDAP',
    domain: null,
    host: 'ldap.lab.local',
    port: 389,
    status: 'ERROR',
    enabled: false,
    lastSyncAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    lastError: 'Bind credentials expired',
  },
];

const SAMPLE_EVENTS = [
  {
    id: 'ev-1',
    seq: 101,
    timestamp: '2026-04-10T14:20:00.000Z',
    actorType: 'USER',
    actorName: 'Alice Admin',
    actorEmail: 'alice@infinibay.test',
    actorRole: 'SUPER_ADMIN',
    action: 'desktop.power.start',
    category: 'desktop',
    summary: 'Started workstation ws-gpu-01',
    resourceType: 'DESKTOP',
    resourceId: 'vm-1',
    resourceName: 'ws-gpu-01',
    departmentId: 'dept-eng',
    departmentName: 'Engineering',
    status: 'SUCCESS',
    severity: 'INFO',
    ipAddress: '10.0.0.42',
    requestId: 'req-abc-1',
    eventHash: 'hash101',
    prevHash: 'hash100',
    changes: {
      before: { status: 'stopped' },
      after: { status: 'running' },
      changedFields: ['status'],
    },
    metadata: { host: 'node-01' },
  },
  {
    id: 'ev-2',
    seq: 102,
    timestamp: '2026-04-10T14:15:00.000Z',
    actorType: 'USER',
    actorName: 'Carol Viewer',
    actorEmail: 'carol@infinibay.test',
    actorRole: 'USER',
    action: 'auth.login.denied',
    category: 'auth',
    summary: 'Login denied due to invalid MFA code',
    resourceType: 'SESSION',
    resourceId: 'sess-2',
    resourceName: 'web-session',
    departmentId: null,
    departmentName: null,
    status: 'DENIED',
    severity: 'WARNING',
    errorMessage: 'Invalid MFA token',
  },
  {
    id: 'ev-3',
    seq: 103,
    timestamp: '2026-04-10T14:10:00.000Z',
    actorType: 'SYSTEM',
    actorName: 'Backup Scheduler',
    actorEmail: null,
    action: 'backup.snapshot.create',
    category: 'backup',
    summary: 'Snapshot failed: disk full',
    resourceType: 'BACKUP',
    resourceId: 'bk-9',
    resourceName: 'nightly-bk',
    departmentId: 'dept-ops',
    departmentName: 'Operations',
    status: 'FAILURE',
    severity: 'ERROR',
    errorMessage: 'No space left on device',
  },
];

function createTestStore(overrides = {}) {
  const preloadedState = {
    auth: {
      isLoggedIn: true,
      token: 'test-token',
      refreshToken: null,
      expiresIn: null,
      socketNamespace: 'user_u-1',
      user: {
        id: 'u-1',
        firstName: 'Alice',
        lastName: 'Admin',
        email: 'alice@infinibay.test',
        role: 'SUPER_ADMIN',
        roleId: 'role-sa',
        avatar: null,
      },
      loading: { login: false, fetchUser: false },
      error: { login: null, fetchUser: null },
      ...overrides.auth,
    },
    users: {
      items: SAMPLE_USERS,
      lastUpdated: Date.now(),
      loading: { fetch: false, create: false, update: false, delete: false },
      error: { fetch: null, create: null, update: null, delete: null },
      ...overrides.users,
    },
    appSettings: {
      settings: {
        theme: 'dark',
        wallpaper: null,
        logoUrl: '',
        interfaceSize: 'md',
        themePreset: 'dark-midnight-slate',
        accentColor: '#3b82f6',
        accent2Color: '#0ea5e9',
        accent3Color: '#10b981',
        brandName: 'Infinibay',
        desktopsView: 'table',
        departmentsView: 'grid',
      },
      loading: { fetch: false, update: false },
      error: { fetch: null, update: null },
      initialized: true,
      ...overrides.appSettings,
    },
    featureFlags: {
      flags: { gpuSharing: false, liveSnapshots: true },
      meta: [
        {
          key: 'gpuSharing',
          label: 'Helios GPU Sharing',
          description: 'Allow multiple VMs to share a single host GPU.',
          enabled: false,
        },
        {
          key: 'liveSnapshots',
          label: 'Live Snapshots',
          description: 'Capture running VM memory snapshots.',
          enabled: true,
        },
      ],
      loading: false,
      error: null,
      initialized: true,
      ...overrides.featureFlags,
    },
  };

  return configureStore({
    reducer: {
      auth: authReducer,
      users: usersReducer,
      appSettings: appSettingsReducer,
      featureFlags: featureFlagsReducer,
    },
    preloadedState,
  });
}

function renderWithProviders(ui, { store = createTestStore(), withTheme = false } = {}) {
  const wrapped = withTheme ? (
    <ThemeProvider defaultTheme="dark" enableSystem={false}>
      {ui}
    </ThemeProvider>
  ) : (
    ui
  );
  return {
    store,
    ...render(<Provider store={store}>{wrapped}</Provider>),
  };
}

/** Helper to open a StudioSelect by aria-label and pick an option by visible label. */
function selectStudioOption(ariaLabel, optionLabel) {
  const trigger = screen.getByRole('button', { name: ariaLabel });
  fireEvent.click(trigger);
  const listbox = screen.getByRole('listbox');
  const option = within(listbox).getByRole('option', { name: new RegExp(optionLabel, 'i') });
  fireEvent.click(option);
}

beforeEach(() => {
  vi.clearAllMocks();
  wsStatusListeners.clear();
  socketHandlers.clear();
  window.localStorage.clear();
  Object.defineProperty(window, 'scrollY', { value: 0, writable: true, configurable: true });

  pathnameMock.mockReturnValue('/settings');
  searchParamsMock.mockReturnValue(new URLSearchParams());

  usePermissionsMock.mockReturnValue({
    can: () => true,
    grants: [{ permission: '*', scope: 'ANY' }],
    isLoading: false,
    error: undefined,
    refetch: vi.fn(),
  });

  getWsStatusMock.mockReturnValue('connected');
  getValidAccessTokenMock.mockResolvedValue('Bearer test-jwt');

  apolloClientMock.query.mockResolvedValue({ data: { users: SAMPLE_USERS } });
  apolloClientMock.mutate.mockResolvedValue({ data: {} });

  identityHooksMocks.useIdentityProvidersQuery.mockReturnValue({
    data: { identityProviders: SAMPLE_PROVIDERS },
    loading: false,
    error: undefined,
    refetch: vi.fn().mockResolvedValue({}),
  });
  identityHooksMocks.useCreateIdentityProviderMutation.mockReturnValue([
    vi.fn().mockResolvedValue({ data: { createIdentityProvider: { id: 'idp-new' } } }),
    { loading: false },
  ]);
  identityHooksMocks.useTestIdentityProviderConfigMutation.mockReturnValue([
    vi.fn().mockResolvedValue({
      data: { testIdentityProviderConfig: { success: true, message: 'LDAP bind succeeded' } },
    }),
    { loading: false },
  ]);
  identityHooksMocks.useTestIdentityProviderMutation.mockReturnValue([
    vi.fn().mockResolvedValue({
      data: { testIdentityProvider: { success: true, message: 'Directory reachable' } },
    }),
    { loading: false },
  ]);
  identityHooksMocks.useSyncIdentityProviderMutation.mockReturnValue([
    vi.fn().mockResolvedValue({
      data: { syncIdentityProvider: { success: true, message: 'Synced 12 users and 3 groups' } },
    }),
    { loading: false },
  ]);
  identityHooksMocks.useDeleteIdentityProviderMutation.mockReturnValue([
    vi.fn().mockResolvedValue({ data: { deleteIdentityProvider: true } }),
    { loading: false },
  ]);

  departmentsQueryMock.mockReturnValue({
    data: {
      departments: [
        { id: 'dept-eng', name: 'Engineering' },
        { id: 'dept-ops', name: 'Operations' },
      ],
    },
    loading: false,
  });

  packagesHooksMocks.usePackagesQuery.mockReturnValue({
    data: {
      packages: [
        {
          id: 'pkg-1',
          name: 'core-health',
          displayName: 'Core Health',
          version: '1.2.0',
          isBuiltin: true,
          isEnabled: true,
          author: 'Infinibay',
          license: 'open-source',
          description: 'Built-in VM diagnostics',
          checkers: [],
        },
      ],
    },
    loading: false,
    error: undefined,
    refetch: vi.fn(),
  });
  packagesHooksMocks.useEnablePackageMutation.mockReturnValue([vi.fn(), { loading: false }]);
  packagesHooksMocks.useDisablePackageMutation.mockReturnValue([vi.fn(), { loading: false }]);
  packagesHooksMocks.useUninstallPackageMutation.mockReturnValue([vi.fn(), { loading: false }]);

  scriptsHooksMocks.useScriptsQuery.mockReturnValue({
    data: {
      scripts: [
        {
          id: 'scr-1',
          name: 'Install Docker',
          description: 'Configures Docker Engine on Linux desktops',
          os: ['linux'],
          category: 'Provisioning',
          createdBy: 'u-1',
          updatedAt: new Date().toISOString(),
        },
      ],
    },
    loading: false,
    error: undefined,
    refetch: vi.fn(),
  });
  scriptsHooksMocks.useDeleteScriptMutation.mockReturnValue([vi.fn(), { loading: false }]);
  scriptsHooksMocks.useCreateScriptMutation.mockReturnValue([vi.fn(), { loading: false }]);

  authUtilMock.fetchAppSettings.mockResolvedValue({
    theme: 'dark',
    brandName: 'Infinibay',
    logoUrl: '',
  });
  authUtilMock.updateAppSettings.mockImplementation(async (input) => input);
  authUtilMock.fetchFeatureFlags.mockResolvedValue([
    {
      key: 'gpuSharing',
      label: 'Helios GPU Sharing',
      description: 'Allow multiple VMs to share a single host GPU.',
      enabled: false,
    },
    {
      key: 'liveSnapshots',
      label: 'Live Snapshots',
      description: 'Capture running VM memory snapshots.',
      enabled: true,
    },
  ]);
  authUtilMock.setFeatureFlag.mockResolvedValue(true);

  systemStatusMock.mockReturnValue({
    isReady: true,
    availableOS: ['UBUNTU'],
    checkStatus: vi.fn().mockResolvedValue(undefined),
  });

  useQueryMock.mockReturnValue({
    data: undefined,
    loading: false,
    error: undefined,
    refetch: vi.fn().mockResolvedValue({}),
  });
  useSubscriptionMock.mockReturnValue({});
  useMutationMock.mockReturnValue([vi.fn().mockResolvedValue({ data: {} }), { loading: false }]);
  apolloHookQueryMock.mockResolvedValue({ data: {} });
  axiosPostMock.mockResolvedValue({ status: 200, data: 'ok' });
});

afterEach(() => {
  vi.useRealTimers();
});

// ============================================================================
// 1. UsersPage (src/app/users/page.js)
// ============================================================================
describe('UsersPage', () => {
  it('renders users table, role badges, current-user marker, search input, and role filter', () => {
    renderWithProviders(<UsersPage />);

    expect(screen.getByRole('heading', { name: 'Users' })).toBeInTheDocument();
    expect(screen.getByText(/3 members · 2 operators/)).toBeInTheDocument();

    expect(screen.getByText('Alice Admin')).toBeInTheDocument();
    expect(screen.getByText('(you)')).toBeInTheDocument();
    expect(screen.getByText('alice@infinibay.test')).toBeInTheDocument();
    expect(screen.getByText('Bob Operator')).toBeInTheDocument();
    expect(screen.getByText('Carol Viewer')).toBeInTheDocument();

    // Filter by search input (email & name)
    const searchInput = screen.getByLabelText('Search users');
    fireEvent.change(searchInput, { target: { value: 'carol' } });
    expect(screen.getByText('Carol Viewer')).toBeInTheDocument();
    expect(screen.queryByText('Alice Admin')).not.toBeInTheDocument();
    expect(screen.queryByText('Bob Operator')).not.toBeInTheDocument();

    // No-match filtered empty state + Clear filters button
    fireEvent.change(searchInput, { target: { value: 'nonexistent-person' } });
    expect(screen.getByText('No matching users')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText('Alice Admin')).toBeInTheDocument();
    expect(screen.getByText('Carol Viewer')).toBeInTheDocument();

    // Role filter: End User only
    selectStudioOption('Filter by role', 'End User');
    expect(screen.getByText('Carol Viewer')).toBeInTheDocument();
    expect(screen.queryByText('Alice Admin')).not.toBeInTheDocument();
    expect(screen.queryByText('Bob Operator')).not.toBeInTheDocument();

    // Role filter: Operators & Admins (matches both ADMIN and SUPER_ADMIN)
    selectStudioOption('Filter by role', 'Operators & Admins');
    expect(screen.getByText('Alice Admin')).toBeInTheDocument();
    expect(screen.getByText('Bob Operator')).toBeInTheDocument();
    expect(screen.queryByText('Carol Viewer')).not.toBeInTheDocument();
  });

  it('renders empty state when there are no users and error alert with retry on fetch failure', async () => {
    const emptyStore = createTestStore({
      users: {
        items: [],
        lastUpdated: Date.now(),
        loading: { fetch: false, create: false, update: false, delete: false },
        error: { fetch: null, create: null, update: null, delete: null },
      },
    });
    const { unmount } = renderWithProviders(<UsersPage />, { store: emptyStore });
    expect(screen.getByText('No users yet')).toBeInTheDocument();
    expect(screen.getByText('Create the first teammate to get started.')).toBeInTheDocument();
    unmount();

    const errorStore = createTestStore({
      users: {
        items: [],
        lastUpdated: Date.now(),
        loading: { fetch: false, create: false, update: false, delete: false },
        error: { fetch: 'GraphQL gateway unreachable', create: null, update: null, delete: null },
      },
    });
    apolloClientMock.query.mockResolvedValueOnce({ data: { users: SAMPLE_USERS } });

    renderWithProviders(<UsersPage />, { store: errorStore });
    expect(screen.getByText("Couldn't load users")).toBeInTheDocument();
    expect(screen.getByText('GraphQL gateway unreachable')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(apolloClientMock.query).toHaveBeenCalled();
    });
    expect(await screen.findByText('Alice Admin')).toBeInTheDocument();
  });

  it('opens New User drawer, validates form fields, and submits createUser mutation', async () => {
    const createdUser = {
      id: 'u-4',
      firstName: 'Dana',
      lastName: 'Ops',
      email: 'dana@infinibay.test',
      role: 'ADMIN',
      createdAt: '2026-04-01T00:00:00.000Z',
    };
    apolloClientMock.mutate.mockResolvedValueOnce({
      data: { createUser: createdUser },
    });

    renderWithProviders(<UsersPage />);

    // Open Create drawer
    fireEvent.click(screen.getByRole('button', { name: 'New User' }));
    const drawer = screen.getByRole('dialog');
    expect(within(drawer).getByText('New User')).toBeInTheDocument();

    // Submit empty -> validation errors shown, mutation not called
    fireEvent.click(within(drawer).getByRole('button', { name: 'Create user' }));
    expect(within(drawer).getByText('First name is required')).toBeInTheDocument();
    expect(within(drawer).getByText('Last name is required')).toBeInTheDocument();
    expect(within(drawer).getByText('Email is required')).toBeInTheDocument();
    expect(within(drawer).getByText('Password is required')).toBeInTheDocument();
    expect(within(drawer).getByText('Please confirm your password')).toBeInTheDocument();
    expect(apolloClientMock.mutate).not.toHaveBeenCalled();

    // Invalid email, short password, mismatched confirmation
    fireEvent.change(within(drawer).getByLabelText(/First name/i), { target: { value: 'Dana' } });
    fireEvent.change(within(drawer).getByLabelText(/Last name/i), { target: { value: 'Ops' } });
    fireEvent.change(within(drawer).getByLabelText(/Email/i), { target: { value: 'not-an-email' } });
    fireEvent.change(within(drawer).getByLabelText(/^Password/i), { target: { value: 'short' } });
    fireEvent.change(within(drawer).getByLabelText(/Confirm password/i), {
      target: { value: 'different' },
    });

    fireEvent.click(within(drawer).getByRole('button', { name: 'Create user' }));
    expect(within(drawer).getByText('Enter a valid email address')).toBeInTheDocument();
    expect(within(drawer).getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(within(drawer).getByText('Passwords do not match')).toBeInTheDocument();
    expect(apolloClientMock.mutate).not.toHaveBeenCalled();

    // Fix inputs & pick Operator role
    fireEvent.change(within(drawer).getByLabelText(/Email/i), {
      target: { value: 'dana@infinibay.test' },
    });
    fireEvent.change(within(drawer).getByLabelText(/^Password/i), {
      target: { value: 'Sup3rS3cret!' },
    });
    fireEvent.change(within(drawer).getByLabelText(/Confirm password/i), {
      target: { value: 'Sup3rS3cret!' },
    });
    expect(within(drawer).getByText('Passwords match')).toBeInTheDocument();

    const roleTrigger = within(drawer).getByRole('button', { name: 'Select user role' });
    fireEvent.click(roleTrigger);
    const roleList = within(drawer).getByRole('listbox');
    fireEvent.click(within(roleList).getByRole('option', { name: /Operator/i }));

    // Submit valid form
    fireEvent.click(within(drawer).getByRole('button', { name: 'Create user' }));

    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledTimes(1);
    });
    const mutateArg = apolloClientMock.mutate.mock.calls[0][0];
    expect(mutateArg.variables.input).toMatchObject({
      firstName: 'Dana',
      lastName: 'Ops',
      email: 'dana@infinibay.test',
      password: 'Sup3rS3cret!',
      passwordConfirmation: 'Sup3rS3cret!',
      role: 'ADMIN',
    });

    await waitFor(() => {
      expect(toastMock.success).toHaveBeenCalledWith('User created');
    });
    expect(await screen.findByText('Dana Ops')).toBeInTheDocument();
  });

  it('edits another user role and enforces self-edit & super-admin role safeguards', async () => {
    apolloClientMock.mutate.mockResolvedValueOnce({
      data: {
        updateUser: {
          ...SAMPLE_USERS[2],
          firstName: 'Caroline',
          role: 'ADMIN',
        },
      },
    });

    renderWithProviders(<UsersPage />);

    // Open Edit drawer for Carol (row 3)
    const editButtons = screen.getAllByRole('button', { name: 'Edit user' });
    fireEvent.click(editButtons[2]);

    const drawer = screen.getByRole('dialog');
    expect(within(drawer).getByText('Edit User')).toBeInTheDocument();
    expect(within(drawer).queryByLabelText(/Current password/i)).not.toBeInTheDocument();

    fireEvent.change(within(drawer).getByLabelText(/First name/i), {
      target: { value: 'Caroline' },
    });
    const roleTrigger = within(drawer).getByRole('button', { name: 'Select user role' });
    fireEvent.click(roleTrigger);
    fireEvent.click(
      within(within(drawer).getByRole('listbox')).getByRole('option', { name: /Operator/i }),
    );

    fireEvent.click(within(drawer).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            id: 'u-3',
            input: {
              firstName: 'Caroline',
              lastName: 'Viewer',
              role: 'ADMIN',
            },
          },
        }),
      );
    });
    expect(toastMock.success).toHaveBeenCalledWith('User updated');
    expect(await screen.findByText('Caroline Viewer')).toBeInTheDocument();

    // Wait for drawer to close, then open self-edit for Alice (SUPER_ADMIN)
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole('button', { name: 'Edit user' })[0]);
    const selfDrawer = screen.getByRole('dialog');
    expect(within(selfDrawer).getByLabelText(/Current password/i)).toBeInTheDocument();
    expect(within(selfDrawer).getByRole('button', { name: 'Select user role' })).toBeDisabled();
  });

  it('disables user deletion while USER_DELETE_ENABLED is false and respects RBAC permissions', () => {
    const { unmount } = renderWithProviders(<UsersPage />);

    const deleteButtons = screen.getAllByRole('button', { name: 'Delete user' });
    expect(deleteButtons).toHaveLength(3);
    deleteButtons.forEach((btn) => {
      expect(btn).toBeDisabled();
    });

    // Clicking disabled Delete button does not open the delete confirmation dialog
    fireEvent.click(deleteButtons[0]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    unmount();

    // Without user:create / user:edit permissions, controls are disabled
    usePermissionsMock.mockReturnValue({
      can: () => false,
      grants: [],
      isLoading: false,
    });
    renderWithProviders(<UsersPage />);
    expect(screen.getByRole('button', { name: 'New User' })).toBeDisabled();
    screen.getAllByRole('button', { name: 'Edit user' }).forEach((btn) => {
      expect(btn).toBeDisabled();
    });
  });

  it('updates live via Redux WebSocket actions (realTimeUserCreated, realTimeUserUpdated, realTimeUserDeleted)', () => {
    const { store } = renderWithProviders(<UsersPage />);
    expect(screen.queryByText('Eve Realtime')).not.toBeInTheDocument();

    // 1. Live user created
    act(() => {
      store.dispatch({
        type: 'users/realTimeUserCreated',
        payload: {
          id: 'u-live',
          firstName: 'Eve',
          lastName: 'Realtime',
          email: 'eve@infinibay.test',
          role: 'USER',
          createdAt: '2026-04-10T10:00:00.000Z',
        },
      });
    });
    expect(screen.getByText('Eve Realtime')).toBeInTheDocument();
    expect(screen.getByText('eve@infinibay.test')).toBeInTheDocument();
    expect(screen.getByText(/4 members · 2 operators/)).toBeInTheDocument();

    // 2. Live user updated (name + promoted to Operator)
    act(() => {
      store.dispatch({
        type: 'users/realTimeUserUpdated',
        payload: {
          id: 'u-live',
          firstName: 'Eve',
          lastName: 'Promoted',
          email: 'eve@infinibay.test',
          role: 'ADMIN',
          createdAt: '2026-04-10T10:00:00.000Z',
        },
      });
    });
    expect(screen.getByText('Eve Promoted')).toBeInTheDocument();
    expect(screen.getByText(/4 members · 3 operators/)).toBeInTheDocument();

    // 3. Live user deleted
    act(() => {
      store.dispatch({
        type: 'users/realTimeUserDeleted',
        payload: { id: 'u-live' },
      });
    });
    expect(screen.queryByText('Eve Promoted')).not.toBeInTheDocument();
    expect(screen.getByText(/3 members · 2 operators/)).toBeInTheDocument();
  });
});

// ============================================================================
// 2. IdentityPage (src/app/identity/page.js)
// ============================================================================
describe('IdentityListPage', () => {
  it('renders Local Directory, Active Directory & LDAP providers, errors, role coverage, and navigation', () => {
    renderWithProviders(<IdentityListPage />);

    expect(screen.getByRole('heading', { name: 'Identity & Directories' })).toBeInTheDocument();
    expect(screen.getByText('2 configured')).toBeInTheDocument();
    expect(screen.getByText('Local Infinibay Directory')).toBeInTheDocument();
    expect(screen.getByText('Corp AD')).toBeInTheDocument();
    expect(screen.getByText('OpenLDAP Lab')).toBeInTheDocument();
    expect(screen.getByText('Bind credentials expired')).toBeInTheDocument();
    expect(screen.getByText(/Active Directory · corp\.example\.com/)).toBeInTheDocument();
    expect(screen.getByText(/LDAP · ldap\.lab\.local:389/)).toBeInTheDocument();
    expect(screen.getByText('Role Coverage')).toBeInTheDocument();

    // Clicking Manage Users navigates to /users
    fireEvent.click(screen.getAllByRole('button', { name: 'Manage Users' })[0]);
    expect(routerPushMock).toHaveBeenCalledWith('/users');

    // Clicking an external connector card navigates to its detail page
    fireEvent.click(screen.getByText('Corp AD'));
    expect(routerPushMock).toHaveBeenCalledWith('/identity/idp-1');
  });

  it('opens Add Directory Connector modal, validates fields, toggles TLS, tests config, and creates connector', async () => {
    const createFn = vi.fn().mockResolvedValue({ data: { createIdentityProvider: { id: 'idp-3' } } });
    const testConfigFn = vi.fn().mockResolvedValue({
      data: { testIdentityProviderConfig: { success: true, message: 'Bind OK (15ms)' } },
    });
    const refetchProviders = vi.fn().mockResolvedValue({});

    identityHooksMocks.useIdentityProvidersQuery.mockReturnValue({
      data: { identityProviders: SAMPLE_PROVIDERS },
      loading: false,
      error: undefined,
      refetch: refetchProviders,
    });
    identityHooksMocks.useCreateIdentityProviderMutation.mockReturnValue([
      createFn,
      { loading: false },
    ]);
    identityHooksMocks.useTestIdentityProviderConfigMutation.mockReturnValue([
      testConfigFn,
      { loading: false },
    ]);

    renderWithProviders(<IdentityListPage />);

    fireEvent.click(screen.getByRole('button', { name: 'Add Connector' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Add Directory Connector')).toBeInTheDocument();

    // Invalid port + missing Host & Base DN
    fireEvent.change(within(dialog).getByLabelText(/Port/i), { target: { value: '99999' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create Connector' }));
    expect(within(dialog).getByText('Host is required')).toBeInTheDocument();
    expect(within(dialog).getByText('Base DN is required')).toBeInTheDocument();
    expect(
      within(dialog).getByText('Port must be an integer between 1 and 65535'),
    ).toBeInTheDocument();
    expect(createFn).not.toHaveBeenCalled();

    // Switch type to LDAP -> auto-updates untouched name to "LDAP Directory"
    const typeTrigger = within(dialog).getByRole('button', { name: 'Directory type' });
    fireEvent.click(typeTrigger);
    fireEvent.click(
      within(within(dialog).getByRole('listbox')).getByRole('option', { name: /^LDAP$/i }),
    );
    expect(within(dialog).getByLabelText(/^Name/i)).toHaveValue('LDAP Directory');

    // Toggle Use TLS -> auto-updates untouched port? (port was touched above, check CA textarea appears)
    fireEvent.click(within(dialog).getByLabelText('Use TLS'));
    expect(within(dialog).getByPlaceholderText('-----BEGIN CERTIFICATE-----')).toBeInTheDocument();
    expect(
      within(dialog).getByLabelText(/Skip TLS certificate validation/i),
    ).toBeInTheDocument();

    // Fill valid fields
    fireEvent.change(within(dialog).getByLabelText(/Host/i), {
      target: { value: 'ldap.company.com' },
    });
    fireEvent.change(within(dialog).getByLabelText(/Port/i), { target: { value: '636' } });
    fireEvent.change(within(dialog).getByLabelText(/Base DN/i), {
      target: { value: 'dc=company,dc=com' },
    });

    // Test Connection
    fireEvent.click(within(dialog).getByRole('button', { name: 'Test Connection' }));
    await waitFor(() => {
      expect(testConfigFn).toHaveBeenCalledWith({
        variables: {
          input: expect.objectContaining({
            providerType: 'LDAP',
            name: 'LDAP Directory',
            host: 'ldap.company.com',
            port: 636,
            useTls: true,
            baseDn: 'dc=company,dc=com',
          }),
        },
      });
    });
    expect(toastMock.success).toHaveBeenCalledWith('Bind OK (15ms)');

    // Create Connector
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create Connector' }));
    await waitFor(() => {
      expect(createFn).toHaveBeenCalledTimes(1);
    });
    expect(toastMock.success).toHaveBeenCalledWith('Identity connector created');
    expect(refetchProviders).toHaveBeenCalled();
  });

  it('triggers Test, Sync, and Delete confirmation on an external provider card', async () => {
    const testFn = vi.fn().mockResolvedValue({
      data: { testIdentityProvider: { success: true, message: 'Connected to Corp AD' } },
    });
    const syncFn = vi.fn().mockResolvedValue({
      data: { syncIdentityProvider: { success: true, message: 'Synced 42 accounts' } },
    });
    const deleteFn = vi.fn().mockResolvedValue({ data: { deleteIdentityProvider: true } });
    const refetchProviders = vi.fn().mockResolvedValue({});

    identityHooksMocks.useIdentityProvidersQuery.mockReturnValue({
      data: { identityProviders: SAMPLE_PROVIDERS },
      loading: false,
      error: undefined,
      refetch: refetchProviders,
    });
    identityHooksMocks.useTestIdentityProviderMutation.mockReturnValue([
      testFn,
      { loading: false },
    ]);
    identityHooksMocks.useSyncIdentityProviderMutation.mockReturnValue([
      syncFn,
      { loading: false },
    ]);
    identityHooksMocks.useDeleteIdentityProviderMutation.mockReturnValue([
      deleteFn,
      { loading: false },
    ]);

    renderWithProviders(<IdentityListPage />);

    // Click Test on first external provider (Corp AD)
    const testButtons = screen.getAllByRole('button', { name: 'Test' });
    fireEvent.click(testButtons[0]);
    await waitFor(() => {
      expect(testFn).toHaveBeenCalledWith({ variables: { id: 'idp-1' } });
    });
    expect(toastMock.success).toHaveBeenCalledWith('Connected to Corp AD');
    expect(refetchProviders).toHaveBeenCalledTimes(1);

    // Click Sync on first external provider (Corp AD)
    const syncButtons = screen.getAllByRole('button', { name: 'Sync' });
    fireEvent.click(syncButtons[0]);
    await waitFor(() => {
      expect(syncFn).toHaveBeenCalledWith({ variables: { id: 'idp-1' } });
    });
    expect(toastMock.success).toHaveBeenCalledWith('Synced 42 accounts');
    expect(refetchProviders).toHaveBeenCalledTimes(2);

    // Click icon-only Delete button on first external provider (next sibling of Sync)
    const actionGroup = syncButtons[0].parentElement;
    const buttonsInGroup = within(actionGroup).getAllByRole('button');
    const deleteBtn = buttonsInGroup[buttonsInGroup.length - 1];
    fireEvent.click(deleteBtn);

    const confirmDialog = screen.getByRole('dialog');
    expect(within(confirmDialog).getByText('Delete this directory?')).toBeInTheDocument();
    expect(within(confirmDialog).getByText('Corp AD')).toBeInTheDocument();

    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Delete directory' }));
    await waitFor(() => {
      expect(deleteFn).toHaveBeenCalledWith({ variables: { id: 'idp-1' } });
    });
    expect(toastMock.success).toHaveBeenCalledWith('Directory provider deleted');
    expect(refetchProviders).toHaveBeenCalledTimes(3);
  });

  it('handles empty external providers, partial providers error, fatal users error, and realtime refetch', async () => {
    const refetchProviders = vi.fn().mockResolvedValue({});

    // 1. Empty external providers + realtime Socket.IO refetch
    identityHooksMocks.useIdentityProvidersQuery.mockReturnValue({
      data: { identityProviders: [] },
      loading: false,
      error: undefined,
      refetch: refetchProviders,
    });
    const { unmount: unmountEmpty } = renderWithProviders(<IdentityListPage />);
    expect(screen.getByText('0 configured')).toBeInTheDocument();
    expect(screen.getByText('Local Infinibay Directory')).toBeInTheDocument();
    expect(screen.queryByText('Corp AD')).not.toBeInTheDocument();

    // Emit live identity socket event -> triggers refetchProviders via useRealtimeRefetch
    const identityListeners = socketHandlers.get('identity');
    expect(identityListeners?.size).toBeGreaterThan(0);
    act(() => {
      identityListeners.forEach((cb) => cb('completed', { status: 'ok', id: 'idp-1' }));
    });
    expect(refetchProviders).toHaveBeenCalledTimes(1);
    unmountEmpty();

    // 2. Partial error: external providers query fails while local users exist
    const retryProviders = vi.fn().mockResolvedValue({});
    identityHooksMocks.useIdentityProvidersQuery.mockReturnValue({
      data: undefined,
      loading: false,
      error: new Error('LDAP service offline'),
      refetch: retryProviders,
    });
    const { unmount: unmountPartial } = renderWithProviders(<IdentityListPage />);
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
    expect(screen.getByText('Could not load external directories')).toBeInTheDocument();
    expect(screen.getByText('LDAP service offline')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retryProviders).toHaveBeenCalledTimes(1);
    unmountPartial();

    // 3. Users slice fetch error with empty items array (real initialState shape)
    const usersErrorStore = createTestStore({
      users: {
        items: [],
        lastUpdated: Date.now(),
        loading: { fetch: false, create: false, update: false, delete: false },
        error: { fetch: 'Users backend down', create: null, update: null, delete: null },
      },
    });
    identityHooksMocks.useIdentityProvidersQuery.mockReturnValue({
      data: { identityProviders: [] },
      loading: false,
      error: undefined,
      refetch: vi.fn().mockResolvedValue({}),
    });
    renderWithProviders(<IdentityListPage />, { store: usersErrorStore });
    expect(screen.getByText('Local Infinibay Directory')).toBeInTheDocument();
    expect(screen.getByText('Error')).toBeInTheDocument();
  });
});

// ============================================================================
// 3. EventsPage (src/app/events/page.js)
// ============================================================================
describe('EventsPage', () => {
  function setupEventsMocks({
    items = SAMPLE_EVENTS,
    totalCount = SAMPLE_EVENTS.length,
    loading = false,
    error = undefined,
    hasMore = false,
    nextCursor = null,
    refetch = vi.fn().mockResolvedValue({}),
  } = {}) {
    const queryCalls = [];
    let subHandlers = {};

    useQueryMock.mockImplementation((doc, options) => {
      if (doc === AUDIT_EVENTS_QUERY) {
        queryCalls.push(options);
        return {
          data: error
            ? undefined
            : {
                auditEvents: {
                  items,
                  totalCount,
                  hasMore,
                  nextCursor,
                },
              },
          loading,
          error,
          refetch,
        };
      }
      if (doc === AUDIT_ACTION_CATALOG_QUERY) {
        return {
          data: {
            auditActionCatalog: ['auth.login.denied', 'desktop.power.start', 'backup.snapshot.create'],
          },
          loading: false,
          error: undefined,
        };
      }
      return { data: undefined, loading: false, error: undefined, refetch: vi.fn() };
    });

    useSubscriptionMock.mockImplementation((_doc, options) => {
      subHandlers = options || {};
      return {};
    });

    return {
      queryCalls,
      refetch,
      getSubHandlers: () => subHandlers,
    };
  }

  it('renders audit events table, toggles Table/Timeline views, and opens AuditDetailDrawer on row click', () => {
    setupEventsMocks();
    renderWithProviders(<EventsPage />);

    expect(screen.getByRole('heading', { name: 'Events & Audit Log' })).toBeInTheDocument();
    expect(screen.getByText('desktop.power.start')).toBeInTheDocument();
    expect(screen.getByText('auth.login.denied')).toBeInTheDocument();
    expect(screen.getByText('backup.snapshot.create')).toBeInTheDocument();
    expect(screen.getByText('ws-gpu-01')).toBeInTheDocument();
    expect(screen.getByText('Engineering')).toBeInTheDocument();

    // Switch to Timeline view and back to Table
    fireEvent.click(screen.getByRole('button', { name: /Timeline/i }));
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText('Started workstation ws-gpu-01')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Table/i }));
    expect(screen.getByRole('table')).toBeInTheDocument();

    // Click row to open AuditDetailDrawer
    fireEvent.click(screen.getByText('desktop.power.start'));
    const drawer = screen.getByRole('dialog');
    expect(within(drawer).getByText('10.0.0.42')).toBeInTheDocument();
    expect(within(drawer).getByText('hash101')).toBeInTheDocument();
    expect(within(drawer).getByText('Changes')).toBeInTheDocument();
  });

  it('applies date range presets (24h, 7d, 30d, All, Custom), category, status, department, and debounced search filters', async () => {
    const { queryCalls } = setupEventsMocks();
    renderWithProviders(<EventsPage />);

    // Default range is 7d -> includes filter.from
    expect(queryCalls.at(-1).variables.filter.from).toBeTruthy();

    // Switch date range presets: 24h -> 30d -> All time
    selectStudioOption('Date range', 'Last 24h');
    expect(queryCalls.at(-1).variables.filter.from).toBeTruthy();

    selectStudioOption('Date range', 'Last 30d');
    expect(queryCalls.at(-1).variables.filter.from).toBeTruthy();

    selectStudioOption('Date range', 'All time');
    expect(queryCalls.at(-1).variables.filter).toBeUndefined();

    // Category filter
    selectStudioOption('Category', 'Authentication');
    expect(queryCalls.at(-1).variables.filter).toMatchObject({ category: 'auth' });

    // Department filter
    selectStudioOption('Department', 'Engineering');
    expect(queryCalls.at(-1).variables.filter).toMatchObject({
      category: 'auth',
      departmentId: 'dept-eng',
    });

    // Status filter
    selectStudioOption('Status', 'Denied');
    expect(queryCalls.at(-1).variables.filter).toMatchObject({
      category: 'auth',
      departmentId: 'dept-eng',
      status: 'DENIED',
    });

    // Debounced search input (300ms)
    const searchInput = screen.getByLabelText('Search audit events');
    fireEvent.change(searchInput, { target: { value: 'MFA' } });
    await waitFor(
      () => {
        expect(queryCalls.at(-1).variables.filter).toMatchObject({ search: 'MFA' });
      },
      { timeout: 1000 },
    );

    // Custom date range validation (from > to)
    selectStudioOption('Date range', 'Custom');
    fireEvent.change(screen.getByLabelText('From date and time'), {
      target: { value: '2026-04-12T10:00' },
    });
    fireEvent.change(screen.getByLabelText('To date and time'), {
      target: { value: '2026-04-10T10:00' },
    });
    expect(screen.getByText('Invalid date range')).toBeInTheDocument();
    expect(
      screen.getByText('Start date must be on or before the end date.'),
    ).toBeInTheDocument();

    // Clear filters resets everything
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.queryByText('Invalid date range')).not.toBeInTheDocument();
    expect(searchInput).toHaveValue('');
  });

  it('opens ExportMenu to download NDJSON export and runs Verify Chain check', async () => {
    setupEventsMocks();

    const originalFetch = globalThis.fetch;
    const originalCreateObjectURL = window.URL.createObjectURL;
    const originalRevokeObjectURL = window.URL.revokeObjectURL;

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: {
        get: (k) =>
          k === 'Content-Disposition' ? 'attachment; filename="audit-2026.ndjson"' : null,
      },
      blob: () => Promise.resolve(new Blob(['{"id":"ev-1"}\n'], { type: 'application/x-ndjson' })),
    });
    globalThis.fetch = fetchMock;
    window.URL.createObjectURL = vi.fn(() => 'blob:mock-export');
    window.URL.revokeObjectURL = vi.fn();

    apolloClientMock.query.mockImplementation(async ({ query }) => {
      if (query === VERIFY_AUDIT_CHAIN_QUERY) {
        return {
          data: {
            verifyAuditChain: {
              ok: true,
              checkedRows: 3,
              firstSeq: 101,
              lastSeq: 103,
            },
          },
        };
      }
      return { data: {} };
    });

    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      renderWithProviders(<EventsPage />);

      // Open ExportMenu popover
      fireEvent.click(screen.getByRole('button', { name: /Export/i }));
      expect(screen.getByText('NDJSON')).toBeInTheDocument();
      fireEvent.click(screen.getByText('NDJSON'));

      // Click the submit "Export" button inside the popover
      const exportButtons = screen.getAllByRole('button', { name: /Export/i });
      fireEvent.click(exportButtons[exportButtons.length - 1]);

      await waitFor(() => {
        expect(fetchMock).toHaveBeenCalledTimes(1);
      });
      const [exportUrl, exportOpts] = fetchMock.mock.calls[0];
      expect(exportUrl).toContain('/api/audit/export?');
      expect(exportUrl).toContain('format=ndjson');
      expect(exportOpts.headers).toEqual({ Authorization: 'Bearer test-jwt' });
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);
      expect(toastMock.success).toHaveBeenCalledWith(
        'Export downloaded',
        expect.objectContaining({ description: 'Saved audit-2026.ndjson.' }),
      );

      // Click Verify Chain
      fireEvent.click(screen.getByRole('button', { name: /Verify Chain/i }));
      await waitFor(() => {
        expect(toastMock).toHaveBeenCalledWith(
          'Audit chain verified',
          expect.objectContaining({
            description: expect.stringContaining('SHA-256 chain intact across 3 events'),
          }),
        );
      });
    } finally {
      anchorClickSpy.mockRestore();
      globalThis.fetch = originalFetch;
      window.URL.createObjectURL = originalCreateObjectURL;
      window.URL.revokeObjectURL = originalRevokeObjectURL;
    }
  });

  it('tracks live WebSocket connection status indicator and streams or buffers live subscription events', () => {
    const { getSubHandlers } = setupEventsMocks();
    renderWithProviders(<EventsPage />);

    // Connected -> Live
    expect(screen.getByText('Live')).toBeInTheDocument();

    // Transition WS statuses via subscribeWsStatus listeners
    act(() => {
      wsStatusListeners.forEach((cb) => cb('connecting'));
    });
    expect(screen.getByText('Connecting…')).toBeInTheDocument();

    act(() => {
      wsStatusListeners.forEach((cb) => cb('disconnected'));
    });
    expect(screen.getByText('Offline')).toBeInTheDocument();

    act(() => {
      wsStatusListeners.forEach((cb) => cb('connected'));
    });
    expect(screen.getByText('Live')).toBeInTheDocument();

    // Live subscription event at top of feed -> immediately prepended
    act(() => {
      getSubHandlers().onData({
        data: {
          data: {
            auditEventCreated: {
              id: 'ev-live-1',
              timestamp: '2026-04-10T14:25:00.000Z',
              actorType: 'USER',
              actorEmail: 'bob@infinibay.test',
              action: 'desktop.snapshot.restore',
              summary: 'Restored live snapshot',
              status: 'SUCCESS',
              severity: 'INFO',
            },
          },
        },
      });
    });
    expect(screen.getByText('desktop.snapshot.restore')).toBeInTheDocument();

    // When scrolled down (scrollY >= 120), live events buffer into a pill button
    Object.defineProperty(window, 'scrollY', { value: 250, writable: true, configurable: true });
    act(() => {
      getSubHandlers().onData({
        data: {
          data: {
            auditEventCreated: {
              id: 'ev-live-2',
              timestamp: '2026-04-10T14:26:00.000Z',
              actorType: 'USER',
              actorEmail: 'alice@infinibay.test',
              action: 'policy.role.updated',
              summary: 'Updated RBAC policy',
              status: 'SUCCESS',
              severity: 'INFO',
            },
          },
        },
      });
    });
    expect(screen.queryByText('policy.role.updated')).not.toBeInTheDocument();
    const revealBtn = screen.getByRole('button', { name: /1 new event/i });
    fireEvent.click(revealBtn);
    expect(screen.getByText('policy.role.updated')).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });

    // Subscription error degrades indicator
    act(() => {
      getSubHandlers().onError(new Error('WS dropped'));
    });
    expect(screen.getByText('Degraded')).toBeInTheDocument();

    // Selecting Custom range with an end timestamp pauses live streaming
    selectStudioOption('Date range', 'Custom');
    fireEvent.change(screen.getByLabelText('To date and time'), {
      target: { value: '2026-04-10T18:00' },
    });
    expect(screen.getByText('Paused (range)')).toBeInTheDocument();
  });

  it('paginates older audit events via Load more button', async () => {
    setupEventsMocks({
      items: [SAMPLE_EVENTS[0]],
      totalCount: 2,
      hasMore: true,
      nextCursor: { timestamp: SAMPLE_EVENTS[0].timestamp, id: SAMPLE_EVENTS[0].id },
    });

    apolloClientMock.query.mockResolvedValueOnce({
      data: {
        auditEvents: {
          items: [SAMPLE_EVENTS[1]],
          totalCount: 2,
          hasMore: false,
          nextCursor: null,
        },
      },
    });

    renderWithProviders(<EventsPage />);
    expect(screen.getByText('desktop.power.start')).toBeInTheDocument();
    expect(screen.queryByText('auth.login.denied')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
    expect(await screen.findByText('auth.login.denied')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
  });

  it('renders unfiltered empty, filtered empty, query error, and access-restricted states', () => {
    // 1. Unfiltered empty state
    setupEventsMocks({ items: [], totalCount: 0 });
    const { unmount: unmountUnfiltered } = renderWithProviders(<EventsPage />);
    expect(screen.getByText('No audit events recorded yet')).toBeInTheDocument();

    // Filtered empty state when status filter is active
    selectStudioOption('Status', 'Failure');
    expect(screen.getByText('No events match your filters')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Clear filters' }).length).toBeGreaterThan(0);
    unmountUnfiltered();

    // 2. Query error state with Retry button
    const refetch = vi.fn().mockResolvedValue({});
    setupEventsMocks({ items: [], totalCount: 0, error: new Error('Audit DB timeout'), refetch });
    const { unmount: unmountError } = renderWithProviders(<EventsPage />);
    expect(screen.getByText('Could not load audit events')).toBeInTheDocument();
    expect(screen.getByText('Audit DB timeout')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    unmountError();

    // 3. Forbidden / missing audit:view permission
    usePermissionsMock.mockReturnValue({
      can: () => false,
      grants: [],
      isLoading: false,
    });
    setupEventsMocks({ items: [], totalCount: 0 });
    renderWithProviders(<EventsPage />);
    expect(screen.getByText('Access restricted')).toBeInTheDocument();
    expect(
      screen.getByText(/You do not have permission to view these audit events/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Export/i })).not.toBeInTheDocument();
  });
});

// ============================================================================
// 4. SettingsPage (src/app/settings/page.jsx)
// ============================================================================
describe('SettingsPage', () => {
  it('renders all five Settings tabs and switches between them on click', () => {
    renderWithProviders(<SettingsPage />, { withTheme: true });

    const tablist = screen.getByRole('tablist', { name: 'Settings sections' });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual([
      'Appearance & Themes',
      'Preview Features',
      'Packages',
      'ISOs',
      'Scripts',
    ]);

    // Default tab is Appearance & Themes
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Active Mode & Independent Theme Slot')).toBeInTheDocument();

    // Switch to Preview Features
    fireEvent.click(tabs[1]);
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(routerReplaceMock).toHaveBeenCalledWith('/settings?tab=preview', { scroll: false });
    expect(screen.getByText('Experimental navigation surfaces')).toBeInTheDocument();

    // Switch to Packages
    fireEvent.click(tabs[2]);
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');
    expect(routerReplaceMock).toHaveBeenCalledWith('/settings?tab=packages', { scroll: false });
    expect(screen.getByText('Core Health')).toBeInTheDocument();

    // Switch to ISOs
    fireEvent.click(tabs[3]);
    expect(tabs[3]).toHaveAttribute('aria-selected', 'true');
    expect(routerReplaceMock).toHaveBeenCalledWith('/settings?tab=isos', { scroll: false });
    expect(screen.getByText('ISO library')).toBeInTheDocument();

    // Switch to Scripts
    fireEvent.click(tabs[4]);
    expect(tabs[4]).toHaveAttribute('aria-selected', 'true');
    expect(routerReplaceMock).toHaveBeenCalledWith('/settings?tab=scripts', { scroll: false });
    expect(screen.getByText('Install Docker')).toBeInTheDocument();
  });

  it('Appearance tab selects theme presets, clones to edit accent color, and saves workspace branding', async () => {
    renderWithProviders(<SettingsPage />, { withTheme: true });

    // Select another built-in Dark theme preset ("Nordic Dusk")
    fireEvent.click(screen.getByText('Nordic Dusk'));
    await waitFor(() => {
      expect(authUtilMock.updateAppSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          themePreset: 'dark-nordic-dusk',
          accentColor: '#5e9cff',
        }),
      );
    });

    // Switch to Light Themes & Auto mode
    fireEvent.click(screen.getByRole('button', { name: /Light Themes/i }));
    await waitFor(() => {
      expect(authUtilMock.updateAppSettings).toHaveBeenCalledWith({ theme: 'light' });
    });

    fireEvent.click(screen.getByRole('button', { name: /Auto/i }));
    expect(toastMock.success).toHaveBeenCalledWith('Color mode set to follow system preference');

    // Clone active theme to unlock accent color editing
    fireEvent.click(screen.getByRole('button', { name: /Clone & Customize/i }));
    const accentInput = screen.getByLabelText('Primary Accent');
    expect(accentInput).not.toBeDisabled();

    fireEvent.change(accentInput, { target: { value: '#ff5500' } });
    await waitFor(() => {
      expect(authUtilMock.updateAppSettings).toHaveBeenCalledWith(
        expect.objectContaining({ accentColor: '#ff5500' }),
      );
    });

    // Workspace Branding edit & save
    const saveBrandingBtn = screen.getByRole('button', { name: 'Save branding' });
    expect(saveBrandingBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText('Infinibay'), {
      target: { value: 'Acme VDI' },
    });
    expect(saveBrandingBtn).not.toBeDisabled();

    fireEvent.click(saveBrandingBtn);
    await waitFor(() => {
      expect(authUtilMock.updateAppSettings).toHaveBeenCalledWith({
        logoUrl: null,
        brandName: 'Acme VDI',
      });
    });
    expect(toastMock.success).toHaveBeenCalledWith('Branding saved');
  });

  it('Preview Features tab toggles experimental navigation and cluster feature flags with SUPER_ADMIN gating', async () => {
    searchParamsMock.mockReturnValue(new URLSearchParams('tab=preview'));
    const { unmount } = renderWithProviders(<SettingsPage />, { withTheme: true });

    // 1. Experimental navigation switch (user-local)
    const experimentalSwitch = screen.getByLabelText(/Experimental navigation surfaces/i);
    expect(experimentalSwitch).not.toBeChecked();
    fireEvent.click(experimentalSwitch);
    expect(experimentalSwitch).toBeChecked();
    expect(toastMock.success).toHaveBeenCalledWith('Experimental features enabled');

    // 2. Cluster feature flag toggle as SUPER_ADMIN
    const gpuSwitch = screen.getByLabelText(/Helios GPU Sharing/i);
    expect(gpuSwitch).not.toBeDisabled();
    expect(gpuSwitch).not.toBeChecked();
    fireEvent.click(gpuSwitch);

    await waitFor(() => {
      expect(authUtilMock.setFeatureFlag).toHaveBeenCalledWith('gpuSharing', true);
    });
    expect(toastMock.success).toHaveBeenCalledWith('Helios GPU Sharing enabled');
    unmount();

    // 3. Non-SUPER_ADMIN sees notice and cluster flag switches are disabled
    const adminStore = createTestStore({
      auth: {
        isLoggedIn: true,
        token: 'test-token',
        refreshToken: null,
        expiresIn: null,
        socketNamespace: 'user_u-2',
        user: {
          id: 'u-2',
          firstName: 'Bob',
          lastName: 'Operator',
          email: 'bob@infinibay.test',
          role: 'ADMIN',
          roleId: 'role-admin',
          avatar: null,
        },
        loading: { login: false, fetchUser: false },
        error: { login: null, fetchUser: null },
      },
    });
    renderWithProviders(<SettingsPage />, { store: adminStore, withTheme: true });
    await waitFor(() => {
      expect(authUtilMock.fetchFeatureFlags).toHaveBeenCalledTimes(3);
    });
    expect(
      screen.getByText('Only a super admin can change cluster-wide feature flags.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Helios GPU Sharing/i)).toBeDisabled();
    expect(screen.getByLabelText(/Live Snapshots/i)).toBeDisabled();
  });

  it('ISOs tab renders Ready vs Missing OS cards, triggers Auto-download & cancel, uploads ISO, and shows empty alert', async () => {
    const startDownloadFn = vi.fn().mockResolvedValue({ data: { startOSIsoDownload: true } });
    const cancelDownloadFn = vi.fn().mockResolvedValue({ data: { cancelOSIsoDownload: true } });
    const checkStatusMock = vi.fn().mockResolvedValue(undefined);

    systemStatusMock.mockReturnValue({
      isReady: true,
      availableOS: ['UBUNTU'],
      checkStatus: checkStatusMock,
    });
    useMutationMock.mockImplementation((doc) => {
      if (doc === START_OS_ISO_DOWNLOAD) return [startDownloadFn, { loading: false }];
      if (doc === CANCEL_OS_ISO_DOWNLOAD) return [cancelDownloadFn, { loading: false }];
      return [vi.fn(), { loading: false }];
    });

    searchParamsMock.mockReturnValue(new URLSearchParams('tab=isos'));
    const { container, unmount } = renderWithProviders(<SettingsPage />, { withTheme: true });

    // 4 OS cards: Ubuntu is Ready (Replace ISO), others are Missing (Upload ISO)
    expect(screen.getByText('Windows 10')).toBeInTheDocument();
    expect(screen.getByText('Windows 11')).toBeInTheDocument();
    expect(screen.getByText('Ubuntu')).toBeInTheDocument();
    expect(screen.getByText('Fedora')).toBeInTheDocument();

    expect(screen.getAllByText('Ready')).toHaveLength(1);
    expect(screen.getAllByText('Missing')).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: 'Replace ISO' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Upload ISO' })).toHaveLength(3);

    // Auto-download Fedora (2nd Auto-download button: 0=Ubuntu, 1=Fedora)
    const autoDownloadButtons = screen.getAllByRole('button', { name: 'Auto-download' });
    expect(autoDownloadButtons).toHaveLength(2);
    fireEvent.click(autoDownloadButtons[1]);

    await waitFor(() => {
      expect(startDownloadFn).toHaveBeenCalledWith({ variables: { os: 'fedora' } });
    });
    expect(toastMock.info).toHaveBeenCalledWith('Started Fedora ISO auto-download');
    expect(screen.getByText('Downloading…')).toBeInTheDocument();

    // Cancel Auto-download
    fireEvent.click(screen.getByRole('button', { name: 'Cancel download' }));
    await waitFor(() => {
      expect(cancelDownloadFn).toHaveBeenCalledWith({ variables: { os: 'fedora' } });
    });

    // Click Upload ISO on Windows 11 (2nd Upload ISO button: 0=Win10, 1=Win11) and select files
    const uploadButtons = screen.getAllByRole('button', { name: 'Upload ISO' });
    fireEvent.click(uploadButtons[1]);
    const fileInput = container.querySelector('input[type="file"]');

    // Reject non-ISO file
    const badFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(toastMock.error).toHaveBeenCalledWith('Please select a valid ISO file');

    // Accept valid .iso file and submit upload
    const isoFile = new File(['iso-binary-data'], 'Win11_24H2.iso', {
      type: 'application/octet-stream',
    });
    fireEvent.change(fileInput, { target: { files: [isoFile] } });

    expect(screen.getByText('Selection')).toBeInTheDocument();
    expect(screen.getByText('Win11_24H2.iso')).toBeInTheDocument();

    // Submit the Selection card's Upload ISO button (last button with name "Upload ISO")
    const allUploadBtns = screen.getAllByRole('button', { name: 'Upload ISO' });
    fireEvent.click(allUploadBtns[allUploadBtns.length - 1]);

    await waitFor(() => {
      expect(axiosPostMock).toHaveBeenCalledTimes(1);
    });
    expect(axiosPostMock.mock.calls[0][0]).toContain('/isoUpload');
    expect(checkStatusMock).toHaveBeenCalled();
    expect(toastMock.success).toHaveBeenCalledWith('ISO uploaded successfully');
    unmount();

    // When isReady === false, warning alert is displayed
    systemStatusMock.mockReturnValue({
      isReady: false,
      availableOS: [],
      checkStatus: vi.fn(),
    });
    renderWithProviders(<SettingsPage />, { withTheme: true });
    expect(
      screen.getByText('No ISOs are available yet. Upload at least one before creating VMs.'),
    ).toBeInTheDocument();
  });
});
