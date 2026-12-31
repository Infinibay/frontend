import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

// ── Browser API polyfills needed by Harbor components in jsdom ───────────────
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

// ── Hoisted shared mock state & spies ────────────────────────────────────────
const {
  routerPushMock,
  routerReplaceMock,
  routeParamsState,
  toastMock,
  apolloClientMock,
  useQueryMock,
  useMutationMock,
  permissionsState,
  socketHandlers,
  subscribeToAllResourceEventsMock,
  socketUnsubscribeMock,
  rbacHooksState,
} = vi.hoisted(() => ({
  routerPushMock: vi.fn(),
  routerReplaceMock: vi.fn(),
  routeParamsState: { id: 'pol-office' },
  toastMock: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
  apolloClientMock: {
    query: vi.fn(),
    mutate: vi.fn(),
  },
  useQueryMock: vi.fn(),
  useMutationMock: vi.fn(),
  permissionsState: {
    can: () => true,
    isLoading: false,
  },
  socketHandlers: new Map(),
  subscribeToAllResourceEventsMock: vi.fn(),
  socketUnsubscribeMock: vi.fn(),
  rbacHooksState: {
    registry: { data: null, loading: false, error: null },
    roles: { data: null, loading: false, error: null, refetch: vi.fn() },
    overrides: { data: null, loading: false, error: null, refetch: vi.fn() },
    setRolePermission: vi.fn(),
    removeRolePermission: vi.fn(),
    createRole: vi.fn(),
    updateRole: vi.fn(),
    deleteRole: vi.fn(),
    resetRoleToDefault: vi.fn(),
    assignUserRole: vi.fn(),
    setUserPermissionOverride: vi.fn(),
    clearUserPermissionOverride: vi.fn(),
  },
}));

// ── Module mocks ─────────────────────────────────────────────────────────────
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: routerPushMock, replace: routerReplaceMock }),
  useParams: () => routeParamsState,
  usePathname: () => '/',
}));

vi.mock('sonner', () => ({
  toast: toastMock,
}));

vi.mock('framer-motion', async (importOriginal) => {
  const actual = await importOriginal();
  const componentCache = new Map();
  const getMotionComponent = (tag) => {
    if (!componentCache.has(tag)) {
      const Comp = React.forwardRef(function MotionStub(props, ref) {
        const {
          initial: _i,
          animate: _a,
          exit: _e,
          transition: _t,
          variants: _v,
          layout: _l,
          layoutId: _lid,
          whileHover: _wh,
          whileTap: _wt,
          whileFocus: _wf,
          ...rest
        } = props;
        return React.createElement(tag, { ...rest, ref });
      });
      Comp.displayName = `MotionStub(${tag})`;
      componentCache.set(tag, Comp);
    }
    return componentCache.get(tag);
  };
  const motionProxy = new Proxy(
    {},
    {
      get(_target, prop) {
        return getMotionComponent(String(prop));
      },
    },
  );
  return {
    ...actual,
    AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children),
    motion: motionProxy,
    useReducedMotion: () => true,
  };
});

vi.mock('@/hooks/usePageHeader', () => ({
  usePageHeader: vi.fn(),
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({
    can: (perm) => permissionsState.can(perm),
    isLoading: permissionsState.isLoading,
    grants: [],
  }),
}));

vi.mock('@/apollo-client', () => ({
  default: apolloClientMock,
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (...args) => useQueryMock(...args),
  useMutation: (...args) => useMutationMock(...args),
}));

vi.mock('@/services/socketService', () => ({
  getSocketService: () => ({
    subscribeToAllResourceEvents: (...args) => {
      subscribeToAllResourceEventsMock(...args);
      const [resource, callback] = args;
      socketHandlers.set(resource, callback);
      return socketUnsubscribeMock;
    },
  }),
}));

vi.mock('@/gql/hooks', async () => {
  const actual = await vi.importActual('@/gql/hooks');
  return {
    ...actual,
    usePermissionRegistryQuery: () => rbacHooksState.registry,
    useRolesQuery: () => rbacHooksState.roles,
    useUserPermissionOverridesQuery: (opts) => {
      if (opts?.skip) {
        return { data: undefined, loading: false, error: null, refetch: rbacHooksState.overrides.refetch };
      }
      return rbacHooksState.overrides;
    },
    useSetRolePermissionMutation: () => [rbacHooksState.setRolePermission, { loading: false }],
    useRemoveRolePermissionMutation: () => [rbacHooksState.removeRolePermission, { loading: false }],
    useCreateRoleMutation: () => [rbacHooksState.createRole, { loading: false }],
    useUpdateRoleMutation: () => [rbacHooksState.updateRole, { loading: false }],
    useDeleteRoleMutation: () => [rbacHooksState.deleteRole, { loading: false }],
    useResetRoleToDefaultMutation: () => [rbacHooksState.resetRoleToDefault, { loading: false }],
    useAssignUserRoleMutation: () => [rbacHooksState.assignUserRole, { loading: false }],
    useSetUserPermissionOverrideMutation: () => [rbacHooksState.setUserPermissionOverride, { loading: false }],
    useClearUserPermissionOverrideMutation: () => [rbacHooksState.clearUserPermissionOverride, { loading: false }],
  };
});

// ── Real reducers, actions, and pages under test ─────────────────────────────
import departmentsReducer, {
  realTimeDepartmentCreated,
  realTimeDepartmentUpdated,
  realTimeDepartmentDeleted,
} from '@/state/slices/departments';
import vmsReducer, {
  realTimeVmCreated,
  realTimeVmUpdated,
} from '@/state/slices/vms';
import templatesReducer from '@/state/slices/templates';
import usersReducer from '@/state/slices/users';
import headerReducer from '@/state/slices/header';
import authReducer from '@/state/slices/auth';

import DepartmentsPage from '@/app/departments/page';
import PoolsListPage from '@/app/pools/page';
import PoliciesListPage from '@/app/policies/page';
import PolicyDetailPage from '@/app/policies/[id]/page';
import { PermissionScope, GrantEffect } from '@/gql/graphql';
import { DepartmentsDocument, UsersDocument, MachinesDocument } from '@/gql/hooks';

// ── Helpers ──────────────────────────────────────────────────────────────────
function getOpName(doc) {
  const def = doc?.definitions?.find((d) => d.kind === 'OperationDefinition');
  return def?.name?.value || '';
}

function createTestStore(overrides = {}) {
  const now = Date.now();
  const initDepts = departmentsReducer(undefined, { type: '@@INIT' });
  const initVms = vmsReducer(undefined, { type: '@@INIT' });
  const initTemplates = templatesReducer(undefined, { type: '@@INIT' });
  const initUsers = usersReducer(undefined, { type: '@@INIT' });
  return configureStore({
    reducer: {
      departments: departmentsReducer,
      vms: vmsReducer,
      templates: templatesReducer,
      users: usersReducer,
      header: headerReducer,
      auth: authReducer,
    },
    preloadedState: {
      departments: {
        ...initDepts,
        lastUpdated: now,
        ...(overrides.departments || {}),
        loading: { ...initDepts.loading, ...(overrides.departments?.loading || {}) },
        error: { ...initDepts.error, ...(overrides.departments?.error || {}) },
      },
      vms: {
        ...initVms,
        lastUpdated: now,
        ...(overrides.vms || {}),
        loading: { ...initVms.loading, ...(overrides.vms?.loading || {}) },
        error: { ...initVms.error, ...(overrides.vms?.error || {}) },
      },
      templates: {
        ...initTemplates,
        lastUpdated: now,
        ...(overrides.templates || {}),
        loading: { ...initTemplates.loading, ...(overrides.templates?.loading || {}) },
        error: { ...initTemplates.error, ...(overrides.templates?.error || {}) },
      },
      users: {
        ...initUsers,
        lastUpdated: now,
        ...(overrides.users || {}),
        loading: { ...initUsers.loading, ...(overrides.users?.loading || {}) },
        error: { ...initUsers.error, ...(overrides.users?.error || {}) },
      },
      ...(overrides.auth ? { auth: overrides.auth } : {}),
    },
  });
}

function renderWithStore(ui, store) {
  return render(<Provider store={store}>{ui}</Provider>);
}

// ── Shared fixtures ──────────────────────────────────────────────────────────
const SAMPLE_DEPARTMENTS = [
  {
    id: 'dept-eng',
    name: 'Engineering',
    ipSubnet: '10.20.0.0/24',
    gatewayIP: '10.20.0.1',
    internetSpeed: 1000,
    firewallPolicy: 'BLOCK_ALL',
    firewallDefaultConfig: 'allow_internet',
    sharedStorageEnabled: true,
    sharedStorageQuotaGB: 250,
    privateDnsEnabled: true,
    privateDnsDomain: 'eng.internal',
    vmIsolationEnabled: true,
    airGappedEnabled: false,
    vpnEnabled: true,
  },
  {
    id: 'dept-design',
    name: 'Design Studio',
    ipSubnet: '10.30.0.0/24',
    gatewayIP: '10.30.0.1',
    internetSpeed: null,
    firewallPolicy: 'ALLOW_ALL',
    firewallDefaultConfig: 'none',
    sharedStorageEnabled: false,
    sharedStorageQuotaGB: 100,
    privateDnsEnabled: false,
    privateDnsDomain: null,
    vmIsolationEnabled: false,
    airGappedEnabled: true,
    vpnEnabled: false,
  },
];

const SAMPLE_VMS = [
  {
    id: 'vm-run',
    name: 'eng-workstation-01',
    status: 'running',
    setupComplete: true,
    os: 'ubuntu',
    departmentId: 'dept-eng',
    department: { id: 'dept-eng', name: 'Engineering' },
    cpuCores: 8,
    ramGB: 32,
    localIP: '10.20.0.11',
    user: { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@acme.io' },
  },
  {
    id: 'vm-build',
    name: 'eng-win11-build',
    status: 'building',
    setupComplete: false,
    os: 'windows11',
    departmentId: 'dept-eng',
    department: { id: 'dept-eng', name: 'Engineering' },
    cpuCores: 4,
    ramGB: 16,
  },
  {
    id: 'vm-paused',
    name: 'eng-ml-paused',
    status: 'paused',
    setupComplete: true,
    os: 'ubuntu',
    departmentId: 'dept-eng',
    department: { id: 'dept-eng', name: 'Engineering' },
    cpuCores: 4,
    ramGB: 16,
  },
  {
    id: 'vm-off',
    name: 'eng-nightly-off',
    status: 'off',
    setupComplete: true,
    os: 'fedora',
    departmentId: 'dept-eng',
    department: { id: 'dept-eng', name: 'Engineering' },
    cpuCores: 2,
    ramGB: 8,
  },
  {
    id: 'vm-err',
    name: 'eng-broken-node',
    status: 'error',
    setupComplete: true,
    os: 'ubuntu',
    departmentId: 'dept-eng',
    department: { id: 'dept-eng', name: 'Engineering' },
    cpuCores: 4,
    ramGB: 8,
  },
  {
    id: 'vm-install',
    name: 'eng-installing-box',
    status: 'running',
    setupComplete: false,
    os: 'windows11',
    departmentId: 'dept-eng',
    department: { id: 'dept-eng', name: 'Engineering' },
    cpuCores: 4,
    ramGB: 16,
  },
];

const SAMPLE_TEMPLATES = [
  { id: 'tpl-ubuntu', name: 'Ubuntu Dev 24.04', os: 'ubuntu', cores: 4, ram: 16 },
  { id: 'tpl-win11', name: 'Windows 11 GPU', os: 'windows11', cores: 8, ram: 32 },
];

const SAMPLE_POOLS = [
  {
    id: 'pool-qa',
    name: 'QA Ephemeral Lab',
    templateId: 'tpl-ubuntu',
    goldenImageId: null,
    departmentId: 'dept-eng',
    type: 'NON_PERSISTENT',
    sizeMin: 2,
    sizeMax: 8,
    idleTimeoutMinutes: 45,
    resetOnLogoff: true,
    draining: false,
    currentSize: 3,
  },
  {
    id: 'pool-design',
    name: 'Design Dedicated',
    templateId: 'tpl-win11',
    goldenImageId: null,
    departmentId: 'dept-design',
    type: 'PERSISTENT',
    sizeMin: 2,
    sizeMax: 6,
    idleTimeoutMinutes: null,
    resetOnLogoff: false,
    draining: true,
    currentSize: 2,
  },
];

const SAMPLE_REGISTRY = {
  resources: [
    { key: 'vm', label: 'Desktops', group: 'Compute', scoped: true, verbs: ['view', 'create', 'delete'] },
    { key: 'audit', label: 'Audit Log', group: 'Governance', scoped: false, verbs: ['view'] },
  ],
  groups: [],
};

const SAMPLE_ROLES = [
  {
    id: 'role-super',
    key: 'SUPER_ADMIN',
    name: 'Super Admin',
    description: 'Full unrestricted control',
    isSystem: true,
    userCount: 1,
    permissions: [{ permission: '*', scope: PermissionScope.Any }],
  },
  {
    id: 'role-op',
    key: 'ADMIN',
    name: 'Operator',
    description: 'Day-to-day operations',
    isSystem: true,
    userCount: 3,
    permissions: [{ permission: 'vm:view', scope: PermissionScope.Department }],
  },
  {
    id: 'role-custom',
    key: 'CUSTOM_REVIEWER',
    name: 'Custom Reviewer',
    description: 'Read-only auditor',
    isSystem: false,
    userCount: 2,
    permissions: [{ permission: 'audit:view', scope: PermissionScope.Any }],
  },
];

const SAMPLE_USERS = [
  { id: 'u-1', firstName: 'Ada', lastName: 'Lovelace', email: 'ada@acme.io', role: 'SUPER_ADMIN', roleId: 'role-super' },
  { id: 'u-2', firstName: 'Grace', lastName: 'Hopper', email: 'grace@acme.io', role: 'ADMIN', roleId: 'role-op' },
  { id: 'u-3', firstName: 'Alan', lastName: 'Turing', email: 'alan@acme.io', role: 'USER', roleId: 'role-custom' },
];

beforeEach(() => {
  vi.clearAllMocks();
  socketHandlers.clear();
  routeParamsState.id = 'pol-office';
  permissionsState.can = () => true;
  permissionsState.isLoading = false;

  // Defaults for Apollo hooks used by DepartmentsPage
  useQueryMock.mockReturnValue({
    data: { departments: SAMPLE_DEPARTMENTS },
    loading: false,
    error: null,
    refetch: vi.fn().mockResolvedValue({ data: { departments: SAMPLE_DEPARTMENTS } }),
  });
  useMutationMock.mockReturnValue([vi.fn().mockResolvedValue({ data: {} }), { loading: false }]);

  // Defaults for RBAC hooks used by PoliciesPage
  rbacHooksState.registry = { data: { permissionRegistry: SAMPLE_REGISTRY }, loading: false, error: null };
  rbacHooksState.roles = {
    data: { roles: SAMPLE_ROLES },
    loading: false,
    error: null,
    refetch: vi.fn().mockResolvedValue({ data: { roles: SAMPLE_ROLES } }),
  };
  rbacHooksState.overrides = {
    data: { userPermissionOverrides: [] },
    loading: false,
    error: null,
    refetch: vi.fn().mockResolvedValue({ data: { userPermissionOverrides: [] } }),
  };
  rbacHooksState.setRolePermission = vi.fn().mockResolvedValue({ data: {} });
  rbacHooksState.removeRolePermission = vi.fn().mockResolvedValue({ data: {} });
  rbacHooksState.createRole = vi.fn().mockResolvedValue({ data: { createRole: { id: 'role-new', name: 'Security Auditor' } } });
  rbacHooksState.updateRole = vi.fn().mockResolvedValue({ data: {} });
  rbacHooksState.deleteRole = vi.fn().mockResolvedValue({ data: {} });
  rbacHooksState.resetRoleToDefault = vi.fn().mockResolvedValue({ data: {} });
  rbacHooksState.assignUserRole = vi.fn().mockResolvedValue({ data: {} });
  rbacHooksState.setUserPermissionOverride = vi.fn().mockResolvedValue({ data: {} });
  rbacHooksState.clearUserPermissionOverride = vi.fn().mockResolvedValue({ data: {} });

  // Default Apollo client.query/mutate handler
  apolloClientMock.query.mockResolvedValue({ data: {} });
  apolloClientMock.mutate.mockResolvedValue({ data: {} });
});

afterEach(() => {
  vi.useRealTimers();
});

// =============================================================================
// 1. DepartmentsPage
// =============================================================================
describe('DepartmentsPage (src/app/departments/page.js)', () => {
  it('renders department rows, metadata enrichment, multi-expand, and navigation actions', async () => {
    const updateSharedStorageMock = vi.fn().mockResolvedValue({ data: {} });
    const refetchMetaMock = vi.fn().mockResolvedValue({ data: { departments: SAMPLE_DEPARTMENTS } });
    useQueryMock.mockReturnValue({
      data: { departments: SAMPLE_DEPARTMENTS },
      loading: false,
      error: null,
      refetch: refetchMetaMock,
    });
    useMutationMock.mockReturnValue([updateSharedStorageMock, { loading: false }]);

    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      vms: { items: SAMPLE_VMS },
    });

    renderWithStore(<DepartmentsPage />, store);

    expect(screen.getByRole('heading', { name: 'Departments' })).toBeInTheDocument();
    expect(screen.getByText(/2 teams · 6 desktops · 2 running/)).toBeInTheDocument();
    expect(screen.getByText('Engineering')).toBeInTheDocument();
    expect(screen.getByText('Design Studio')).toBeInTheDocument();
    expect(screen.getByText('Drive mounted')).toBeInTheDocument();
    expect(screen.getByText('Drive offline')).toBeInTheDocument();
    expect(screen.getByText('Isolated')).toBeInTheDocument();
    expect(screen.getByText('Air-gapped')).toBeInTheDocument();
    expect(screen.getByText('2 / 6 live')).toBeInTheDocument();
    expect(screen.getByText('10.20.0.0/24')).toBeInTheDocument();

    // First department auto-expands on load
    await waitFor(() => {
      expect(screen.getByText('Desktops in Engineering (6)')).toBeInTheDocument();
    });
    expect(screen.getByText('250 GB quota · active')).toBeInTheDocument();

    // Toggle shared drive switch inside Engineering
    const driveSwitch = screen.getByRole('checkbox');
    expect(driveSwitch).toBeChecked();
    fireEvent.click(driveSwitch);
    await waitFor(() => {
      expect(updateSharedStorageMock).toHaveBeenCalledWith({
        variables: { departmentId: 'dept-eng', input: { enabled: false } },
      });
    });
    expect(toastMock.success).toHaveBeenCalledWith('Shared drive disabled for Engineering');
    expect(refetchMetaMock).toHaveBeenCalled();

    // Multi-expand: expand Design Studio without collapsing Engineering
    const designHeader = screen.getByRole('button', { name: 'Design Studio' }).closest('[aria-expanded]');
    expect(designHeader).not.toBeNull();
    fireEvent.click(designHeader);
    expect(screen.getByText('Desktops in Engineering (6)')).toBeInTheDocument();
    expect(screen.getByText('Desktops in Design Studio (0)')).toBeInTheDocument();

    // Navigate via Manage and department title
    const manageButtons = screen.getAllByRole('button', { name: 'Manage' });
    fireEvent.click(manageButtons[0]);
    expect(routerPushMock).toHaveBeenCalledWith('/departments/Engineering');

    fireEvent.click(screen.getByRole('button', { name: 'Design Studio' }));
    expect(routerPushMock).toHaveBeenCalledWith('/departments/Design%20Studio');
  });

  it('renders accurate VM status chips inside department expansion (building, running, installing, paused, off, error)', async () => {
    const store = createTestStore({
      departments: { items: [SAMPLE_DEPARTMENTS[0]] },
      vms: { items: SAMPLE_VMS },
    });

    renderWithStore(<DepartmentsPage />, store);

    await waitFor(() => {
      expect(screen.getByText('eng-workstation-01')).toBeInTheDocument();
    });

    const chipForVm = (vmName) => {
      const card = screen.getByText(vmName).closest('button');
      expect(card).not.toBeNull();
      return card;
    };

    expect(within(chipForVm('eng-workstation-01')).getByText('Running')).toBeInTheDocument();
    expect(within(chipForVm('eng-win11-build')).getByText('Building…')).toBeInTheDocument();
    expect(within(chipForVm('eng-ml-paused')).getByText('Paused')).toBeInTheDocument();
    expect(within(chipForVm('eng-nightly-off')).getByText('Stopped')).toBeInTheDocument();
    expect(within(chipForVm('eng-broken-node')).getByText('Error')).toBeInTheDocument();
    // running + setupComplete === false maps to 'provisioning' with explicit 'Installing…' label
    expect(within(chipForVm('eng-installing-box')).getByText('Installing…')).toBeInTheDocument();

    // Clicking a VM card navigates to its desktop detail page
    fireEvent.click(chipForVm('eng-win11-build'));
    expect(routerPushMock).toHaveBeenCalledWith('/departments/Engineering/desktops/vm-build');
  });

  it('filters departments by name, renders empty states, clears filter, and exposes subnet-search mismatch', () => {
    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      vms: { items: [] },
    });

    renderWithStore(<DepartmentsPage />, store);

    const searchInput = screen.getByPlaceholderText('Filter departments or subnets…');
    fireEvent.change(searchInput, { target: { value: 'Design' } });
    expect(screen.getByText('Design Studio')).toBeInTheDocument();
    expect(screen.queryByText('Engineering')).not.toBeInTheDocument();

    // Non-matching filter shows empty state + Clear filter restores all
    fireEvent.change(searchInput, { target: { value: 'NonexistentDept' } });
    expect(screen.getByText('No departments match your filter')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filter' }));
    expect(screen.getByText('Engineering')).toBeInTheDocument();
    expect(screen.getByText('Design Studio')).toBeInTheDocument();

    // Subnet filtering matches Engineering (10.20.0.0/24) after merging metaById
    fireEvent.change(searchInput, { target: { value: '10.20.0.0/24' } });
    expect(screen.getByText('Engineering')).toBeInTheDocument();
    expect(screen.queryByText('Design Studio')).not.toBeInTheDocument();
  });

  it('renders empty state when there are no departments and respects permission gating', () => {
    permissionsState.can = () => false;
    useQueryMock.mockReturnValue({
      data: { departments: [] },
      loading: false,
      error: null,
      refetch: vi.fn(),
    });
    const store = createTestStore({
      departments: { items: [] },
      vms: { items: [] },
    });

    renderWithStore(<DepartmentsPage />, store);

    expect(screen.getByText('No departments yet')).toBeInTheDocument();
    const createButtons = screen.getAllByRole('button', { name: /New Department/i });
    createButtons.forEach((btn) => expect(btn).toBeDisabled());
  });

  it('renders fatal error state with Retry and non-fatal VMs warning with Dismiss + Retry', async () => {
    apolloClientMock.query.mockImplementation(async ({ query }) => {
      if (query === DepartmentsDocument || getOpName(query) === 'Departments') {
        return { data: { departments: SAMPLE_DEPARTMENTS } };
      }
      if (query === MachinesDocument || getOpName(query) === 'Machines') {
        return { data: { machines: SAMPLE_VMS } };
      }
      return { data: { departments: SAMPLE_DEPARTMENTS, machines: SAMPLE_VMS } };
    });

    // Fatal departments error
    const fatalStore = createTestStore({
      departments: { items: [], error: { fetch: 'Network unreachable' } },
      vms: { items: [] },
    });
    const { unmount } = renderWithStore(<DepartmentsPage />, fatalStore);

    expect(screen.getByText("Couldn't load departments")).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(apolloClientMock.query).toHaveBeenCalled();
      expect(screen.getByText('Engineering')).toBeInTheDocument();
    });
    unmount();

    // Non-fatal VMs error keeps departments visible and offers Dismiss
    const vmsWarnStore = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      vms: { items: [], error: { fetch: 'VMs query timed out' } },
    });
    renderWithStore(<DepartmentsPage />, vmsWarnStore);

    expect(screen.getByText("Couldn't load desktops")).toBeInTheDocument();
    expect(screen.getByText('Engineering')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText("Couldn't load desktops")).not.toBeInTheDocument();
  });

  it('creates a department via modal with chosen firewall baseline and handles create errors', async () => {
    const refetchMetaMock = vi.fn().mockResolvedValue({ data: { departments: SAMPLE_DEPARTMENTS } });
    useQueryMock.mockReturnValue({
      data: { departments: SAMPLE_DEPARTMENTS },
      loading: false,
      error: null,
      refetch: refetchMetaMock,
    });
    apolloClientMock.query.mockResolvedValue({ data: { departments: SAMPLE_DEPARTMENTS } });
    apolloClientMock.mutate.mockResolvedValue({
      data: {
        createDepartment: {
          id: 'dept-sec',
          name: 'Security Ops',
          firewallPolicy: 'ALLOW_ALL',
        },
      },
    });

    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      vms: { items: [] },
    });

    renderWithStore(<DepartmentsPage />, store);

    fireEvent.click(screen.getByRole('button', { name: /New Department/i }));
    const dialog = screen.getByRole('dialog');
    const createBtn = within(dialog).getByRole('button', { name: 'Create Department' });
    expect(createBtn).toBeDisabled();

    // Fill name and switch Firewall Baseline to Open (Allow All)
    const nameInput = within(dialog).getByPlaceholderText('e.g. Engineering or Finance & Legal');
    fireEvent.change(nameInput, { target: { value: 'Security Ops' } });
    expect(createBtn).not.toBeDisabled();

    const policyBtn = within(dialog).getByRole('button', { name: 'Firewall Baseline' });
    fireEvent.click(policyBtn);
    fireEvent.click(within(dialog).getByRole('option', { name: /Open \(Allow All\)/i }));

    fireEvent.click(createBtn);

    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            name: 'Security Ops',
            firewallConfig: {
              firewallPolicy: 'ALLOW_ALL',
              firewallDefaultConfig: 'none',
            },
          },
        }),
      );
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(toastMock.success).toHaveBeenCalledWith('Department Created', expect.any(Object));
    expect(refetchMetaMock).toHaveBeenCalled();

    // Error path keeps modal open and surfaces inline error
    apolloClientMock.mutate.mockRejectedValueOnce(new Error('Department name already exists'));
    fireEvent.click(screen.getByRole('button', { name: /New Department/i }));
    const errDialog = screen.getByRole('dialog');
    fireEvent.change(within(errDialog).getByPlaceholderText('e.g. Engineering or Finance & Legal'), {
      target: { value: 'Engineering' },
    });
    // Pick Open (Allow All) before failing create
    fireEvent.click(within(errDialog).getByRole('button', { name: 'Firewall Baseline' }));
    fireEvent.click(within(errDialog).getByRole('option', { name: /Open \(Allow All\)/i }));
    fireEvent.click(within(errDialog).getByRole('button', { name: 'Create Department' }));

    await waitFor(() => {
      expect(within(errDialog).getByText('Department name already exists')).toBeInTheDocument();
    });
    // Bug check (departments/page.js:329): failed create unconditionally resets Firewall Baseline to Zero-Trust
    expect(within(errDialog).getByRole('button', { name: 'Firewall Baseline' })).toHaveTextContent(
      'Zero-Trust (Block All)',
    );
    // Cancel closes the modal cleanly
    fireEvent.click(within(errDialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('keeps Delete Department dialog open on failure and allows retry or cancel', async () => {
    apolloClientMock.mutate.mockRejectedValueOnce(new Error('Department still has active desktops'));
    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      vms: { items: [] },
    });

    renderWithStore(<DepartmentsPage />, store);

    fireEvent.click(screen.getByRole('button', { name: 'Delete Design Studio' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete Department' }));

    await waitFor(() => {
      // Preserves the backend error string returned via deleteDepartment rejectWithValue
      expect(toastMock.error).toHaveBeenCalledWith(
        'Error',
        expect.objectContaining({ description: 'Department still has active desktops' }),
      );
    });
    // Dialog remains open so operator can retry or cancel
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('deletes a department after confirmation dialog and supports Cancel', async () => {
    apolloClientMock.query.mockResolvedValue({ data: { departments: [SAMPLE_DEPARTMENTS[0]] } });
    apolloClientMock.mutate.mockResolvedValue({
      data: { destroyDepartment: { id: 'dept-design' } },
    });

    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      vms: { items: [] },
    });

    renderWithStore(<DepartmentsPage />, store);

    // Open delete confirmation & cancel first
    fireEvent.click(screen.getByRole('button', { name: 'Delete Design Studio' }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Delete "Design Studio"?')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(apolloClientMock.mutate).not.toHaveBeenCalled();

    // Confirm delete
    fireEvent.click(screen.getByRole('button', { name: 'Delete Design Studio' }));
    dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete Department' }));

    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { id: 'dept-design' },
        }),
      );
    });
    await waitFor(() => {
      expect(screen.queryByText('Design Studio')).not.toBeInTheDocument();
    });
    expect(toastMock.success).toHaveBeenCalledWith('Department Deleted', expect.any(Object));
  });

  it('reacts live to Redux/WebSocket department and VM events', async () => {
    const store = createTestStore({
      departments: { items: [SAMPLE_DEPARTMENTS[0]] },
      vms: { items: [] },
    });

    renderWithStore(<DepartmentsPage />, store);

    expect(screen.getByText('Engineering')).toBeInTheDocument();
    expect(screen.queryByText('QA Automation')).not.toBeInTheDocument();

    // 1. WebSocket department created
    act(() => {
      store.dispatch(
        realTimeDepartmentCreated({
          id: 'dept-qa',
          name: 'QA Automation',
          ipSubnet: '10.40.0.0/24',
        }),
      );
    });
    expect(screen.getByText('QA Automation')).toBeInTheDocument();

    // 2. WebSocket department updated
    act(() => {
      store.dispatch(
        realTimeDepartmentUpdated({
          id: 'dept-qa',
          name: 'Quality Engineering',
          ipSubnet: '10.40.0.0/24',
        }),
      );
    });
    expect(screen.getByText('Quality Engineering')).toBeInTheDocument();
    expect(screen.queryByText('QA Automation')).not.toBeInTheDocument();

    // 3. WebSocket VM created (building) then updated (running) inside Engineering
    act(() => {
      store.dispatch(
        realTimeVmCreated({
          id: 'vm-live-1',
          name: 'live-gpu-box',
          status: 'building',
          setupComplete: false,
          os: 'ubuntu',
          departmentId: 'dept-eng',
        }),
      );
    });
    await waitFor(() => {
      expect(screen.getByText('live-gpu-box')).toBeInTheDocument();
    });
    expect(within(screen.getByText('live-gpu-box').closest('button')).getByText('Building…')).toBeInTheDocument();

    act(() => {
      store.dispatch(
        realTimeVmUpdated({
          id: 'vm-live-1',
          status: 'running',
          setupComplete: true,
        }),
      );
    });
    expect(within(screen.getByText('live-gpu-box').closest('button')).getByText('Running')).toBeInTheDocument();

    // 4. WebSocket department deleted
    act(() => {
      store.dispatch(realTimeDepartmentDeleted({ id: 'dept-qa' }));
    });
    expect(screen.queryByText('Quality Engineering')).not.toBeInTheDocument();
  });
});

// =============================================================================
// 2. PoolsPage
// =============================================================================
describe('PoolsListPage (src/app/pools/page.js)', () => {
  const poolVms = [
    { id: 'pvm-1', poolId: 'pool-qa', status: 'running', userId: 'u-1' },
    { id: 'pvm-2', poolId: 'pool-qa', status: 'running', userId: null },
    { id: 'pvm-3', poolId: 'pool-design', status: 'running', userId: 'u-2' },
    { id: 'pvm-4', poolId: 'pool-design', status: 'running', userId: 'u-3' },
  ];

  function setupPoolsQuery(pools = SAMPLE_POOLS, goldenImages = [], vmsList = poolVms) {
    apolloClientMock.query.mockImplementation(async ({ query }) => {
      const op = getOpName(query);
      if (op === 'Pools') return { data: { pools } };
      if (op === 'GoldenImagesForPools') return { data: { goldenImages } };
      if (query === MachinesDocument || op === 'Machines') return { data: { machines: vmsList } };
      return { data: {} };
    });
  }

  it('renders pools list with capacity/utilization, filters by department & type, and navigates on inspect', async () => {
    setupPoolsQuery(SAMPLE_POOLS);
    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      templates: { items: SAMPLE_TEMPLATES },
      vms: { items: poolVms },
    });

    renderWithStore(<PoolsListPage />, store);

    await waitFor(() => {
      expect(screen.getByText('QA Ephemeral Lab')).toBeInTheDocument();
    });

    expect(screen.getByText('Design Dedicated')).toBeInTheDocument();
    // Header count: 2 pools · 5 desktops (3 + 2) · 2 ready (2 in qa + 0 in design)
    expect(screen.getByText(/2 pools · 5 desktops · 2 ready/)).toBeInTheDocument();
    expect(screen.getByText('3/8')).toBeInTheDocument();
    expect(screen.getByText('2/6')).toBeInTheDocument();
    expect(screen.getByText('Healthy')).toBeInTheDocument();
    expect(screen.getByText('Paused')).toBeInTheDocument();
    expect(screen.getByText('Sleeps after 45m idle')).toBeInTheDocument();
    expect(screen.getByText('No idle sleep')).toBeInTheDocument();

    // Filter by pool type: Persistent
    fireEvent.click(screen.getByRole('button', { name: 'Filter by pool type' }));
    fireEvent.click(screen.getByRole('option', { name: 'Persistent' }));
    expect(screen.getByText('Design Dedicated')).toBeInTheDocument();
    expect(screen.queryByText('QA Ephemeral Lab')).not.toBeInTheDocument();

    // Combine with Engineering department -> 0 matches -> Clear filters restores both
    fireEvent.click(screen.getByRole('button', { name: 'Filter by department' }));
    fireEvent.click(screen.getByRole('option', { name: 'Engineering' }));
    expect(screen.getByText('No pools match the filters')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText('QA Ephemeral Lab')).toBeInTheDocument();
    expect(screen.getByText('Design Dedicated')).toBeInTheDocument();

    // Inspect button navigates to pool detail route
    fireEvent.click(screen.getByRole('button', { name: 'Inspect QA Ephemeral Lab' }));
    expect(routerPushMock).toHaveBeenCalledWith('/pools/pool-qa');
  });

  it('renders empty states (with and without blueprints) and error state with Retry', async () => {
    // 1. Error state + Retry recovery
    let failOnce = true;
    apolloClientMock.query.mockImplementation(async ({ query }) => {
      const op = getOpName(query);
      if (op === 'Pools') {
        if (failOnce) {
          failOnce = false;
          throw new Error('Pools backend unavailable');
        }
        return { data: { pools: [] } };
      }
      return { data: {} };
    });

    const storeWithBlueprints = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      templates: { items: SAMPLE_TEMPLATES },
      vms: { items: [] },
    });

    const { unmount } = renderWithStore(<PoolsListPage />, storeWithBlueprints);

    await waitFor(() => {
      expect(screen.getByText("Couldn't load pools")).toBeInTheDocument();
    });
    expect(screen.getByText('Pools backend unavailable')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByText('No desktop pools yet')).toBeInTheDocument();
    });
    unmount();

    // 2. Empty state when no blueprints exist guides user to /blueprints
    setupPoolsQuery([]);
    const storeNoBlueprints = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      templates: { items: [] },
      vms: { items: [] },
    });
    renderWithStore(<PoolsListPage />, storeNoBlueprints);

    await waitFor(() => {
      expect(screen.getByText('Create a Blueprint first')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create your first Blueprint' }));
    expect(routerPushMock).toHaveBeenCalledWith('/blueprints');
  });

  it('opens Create Pool modal, validates inputs, and submits CREATE_POOL mutation', async () => {
    setupPoolsQuery([], [
      { id: 'gi-1', name: 'Ubuntu Gold', osType: 'ubuntu', status: 'PUBLISHED', version: 2 },
      { id: 'gi-draft', name: 'Draft Image', osType: 'ubuntu', status: 'DRAFT', version: 1 },
    ]);
    apolloClientMock.mutate.mockResolvedValue({
      data: { createPool: { success: true, pool: { id: 'pool-new', name: 'Design Burst' } } },
    });

    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      templates: { items: SAMPLE_TEMPLATES },
      vms: { items: [] },
    });

    renderWithStore(<PoolsListPage />, store);

    await waitFor(() => {
      expect(screen.getByText('No desktop pools yet')).toBeInTheDocument();
    });

    fireEvent.click(screen.getAllByRole('button', { name: /New Pool/i })[0]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('New Desktop Pool')).toBeInTheDocument();
    await waitFor(() => {
      expect(within(dialog).getByText('Use Blueprint default image')).toBeInTheDocument();
    });

    // Validation: empty name
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create Pool' }));
    expect(within(dialog).getByText('Pool name is required')).toBeInTheDocument();
    expect(apolloClientMock.mutate).not.toHaveBeenCalled();

    // Validation: min > max
    const nameInput = within(dialog).getByPlaceholderText('e.g. QA Ephemeral Lab');
    fireEvent.change(nameInput, { target: { value: 'Design Burst' } });
    const numberInputs = within(dialog).getAllByRole('spinbutton');
    fireEvent.change(numberInputs[0], { target: { value: '10' } }); // sizeMin
    fireEvent.change(numberInputs[1], { target: { value: '4' } }); // sizeMax
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create Pool' }));
    expect(within(dialog).getByText('Max capacity cannot be lower than Min ready')).toBeInTheDocument();

    // Fix bounds and switch persistence to PERSISTENT (hides reset-on-logoff toggle)
    fireEvent.change(numberInputs[0], { target: { value: '2' } });
    fireEvent.change(numberInputs[1], { target: { value: '6' } });
    expect(within(dialog).getByText('Reset desktop on sign-out')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /Personal \(Dedicated\)/i }));
    expect(within(dialog).queryByText('Reset desktop on sign-out')).not.toBeInTheDocument();

    // Submit valid pool
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create Pool' }));

    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            input: expect.objectContaining({
              name: 'Design Burst',
              departmentId: 'dept-eng',
              templateId: 'tpl-ubuntu',
              type: 'PERSISTENT',
              sizeMin: 2,
              sizeMax: 6,
              idleTimeoutMinutes: 45,
              resetOnLogoff: false,
            }),
          },
        }),
      );
    });
    expect(toastMock.success).toHaveBeenCalledWith('Pool "Design Burst" created');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('supports quick-scale (+1/-1), edit validation & update, and delete confirmation', async () => {
    setupPoolsQuery(SAMPLE_POOLS);
    apolloClientMock.mutate.mockImplementation(async ({ mutation, variables }) => {
      const op = getOpName(mutation);
      if (op === 'ScalePool') return { data: { scalePool: { success: true, pool: { ...SAMPLE_POOLS[0], currentSize: variables.targetSize } } } };
      if (op === 'UpdatePool') return { data: { updatePool: { success: true, pool: { ...SAMPLE_POOLS[0], ...variables.input } } } };
      if (op === 'DeletePool') return { data: { deletePool: true } };
      return { data: {} };
    });

    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      templates: { items: SAMPLE_TEMPLATES },
      vms: { items: poolVms },
    });

    renderWithStore(<PoolsListPage />, store);

    await waitFor(() => {
      expect(screen.getByText('QA Ephemeral Lab')).toBeInTheDocument();
    });

    // Quick scale +1 on QA Ephemeral Lab (currentSize 3 -> 4)
    const plusButtons = screen.getAllByRole('button', { name: '+1' });
    const minusButtons = screen.getAllByRole('button', { name: '−1' });
    // Design Dedicated is draining & has 0 unused ready -> both +1 and -1 disabled
    expect(plusButtons[1]).toBeDisabled();
    expect(minusButtons[1]).toBeDisabled();

    fireEvent.click(plusButtons[0]);
    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { id: 'pool-qa', targetSize: 4 },
        }),
      );
    });
    expect(toastMock.success).toHaveBeenCalledWith('Adding 1 ready desktop to "QA Ephemeral Lab" (4/8)');

    // Quick scale -1 on QA Ephemeral Lab (currentSize 3 -> 2)
    fireEvent.click(minusButtons[0]);
    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { id: 'pool-qa', targetSize: 2 },
        }),
      );
    });

    // Open Edit modal on Design Dedicated (assignedCount === 2)
    const configureBtns = screen.getAllByRole('button', { name: 'Configure' });
    fireEvent.click(configureBtns[1]);
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Configure Pool — Design Dedicated')).toBeInTheDocument();

    // Validate maxCapacity < assignedCount (2)
    const numInputs = within(dialog).getAllByRole('spinbutton');
    fireEvent.change(numInputs[0], { target: { value: '1' } }); // sizeMin = 1
    fireEvent.change(numInputs[1], { target: { value: '1' } }); // sizeMax = 1 < assigned(2)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Changes' }));
    expect(within(dialog).getByText('Cannot set below 2 active assigned sessions')).toBeInTheDocument();

    // Fix sizeMax and save update
    fireEvent.change(numInputs[1], { target: { value: '5' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            id: 'pool-design',
            input: expect.objectContaining({
              name: 'Design Dedicated',
              sizeMin: 1,
              sizeMax: 5,
              draining: true,
            }),
          },
        }),
      );
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Delete flow: open Configure -> click Delete Pool -> opens DeletePoolDialog -> Cancel -> Re-open -> Confirm
    fireEvent.click(screen.getAllByRole('button', { name: 'Configure' })[0]);
    dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete Pool' }));

    let deleteDialog = screen.getByRole('dialog');
    expect(within(deleteDialog).getByText('Delete "QA Ephemeral Lab"?')).toBeInTheDocument();
    fireEvent.click(within(deleteDialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Confirm delete
    fireEvent.click(screen.getAllByRole('button', { name: 'Configure' })[0]);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete Pool' }));
    deleteDialog = screen.getByRole('dialog');
    fireEvent.click(within(deleteDialog).getByRole('button', { name: 'Delete Pool' }));

    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { id: 'pool-qa' },
        }),
      );
    });
    expect(toastMock.success).toHaveBeenCalledWith('Pool "QA Ephemeral Lab" deleted');
  });

  it('reacts live to window "infinibay:pools:changed" CustomEvent and refetches pools silently', async () => {
    let callCount = 0;
    apolloClientMock.query.mockImplementation(async ({ query }) => {
      const op = getOpName(query);
      if (op === 'Pools') {
        callCount += 1;
        if (callCount === 1) {
          return { data: { pools: [SAMPLE_POOLS[0]] } };
        }
        return {
          data: {
            pools: [{ ...SAMPLE_POOLS[0], currentSize: 5 }],
          },
        };
      }
      return { data: {} };
    });

    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      templates: { items: SAMPLE_TEMPLATES },
      vms: { items: poolVms },
    });

    renderWithStore(<PoolsListPage />, store);

    await waitFor(() => {
      expect(screen.getByText('3/8')).toBeInTheDocument();
    });
    expect(callCount).toBe(1);

    // Fire the WebSocket-bridged pool change CustomEvent
    act(() => {
      window.dispatchEvent(new CustomEvent('infinibay:pools:changed', { detail: { action: 'scale' } }));
    });

    await waitFor(() => {
      expect(callCount).toBe(2);
      expect(screen.getByText('5/8')).toBeInTheDocument();
    });
  });

  it('surfaces Apollo Client 4 errorPolicy:all resolved-error as error state on non-silent fetch', async () => {
    apolloClientMock.query.mockImplementation(async ({ query }) => {
      const op = getOpName(query);
      if (op === 'Pools') return { data: undefined, error: new Error('Forbidden: pool:view required') };
      if (query === MachinesDocument || op === 'Machines') return { data: { machines: [] } };
      return { data: {} };
    });

    const store = createTestStore({
      departments: { items: SAMPLE_DEPARTMENTS },
      templates: { items: SAMPLE_TEMPLATES },
      vms: { items: [] },
    });

    renderWithStore(<PoolsListPage />, store);

    await waitFor(() => {
      expect(screen.getByText("Couldn't load pools")).toBeInTheDocument();
    });
    expect(screen.queryByText('No desktop pools yet')).not.toBeInTheDocument();
  });
});

// =============================================================================
// 3. PoliciesPage (Roles & Permissions) & PolicyDetailPage
// =============================================================================
describe('PoliciesListPage (src/app/policies/page.js)', () => {
  function setupPolicyClientQueries({
    departments = SAMPLE_DEPARTMENTS.map((d) => ({ id: d.id, name: d.name })),
    members = [
      {
        id: 'mem-1',
        departmentId: 'dept-eng',
        userId: 'u-2',
        role: 'MANAGER',
        userEmail: 'grace@acme.io',
        userName: 'Grace Hopper',
        userGlobalRole: 'ADMIN',
      },
    ],
    auditItems = [
      {
        id: 'aud-1',
        timestamp: '2026-12-31T10:00:00Z',
        actorName: 'Ada Lovelace',
        actorEmail: 'ada@acme.io',
        action: 'role.updated',
        resourceType: 'role',
        resourceId: 'role-custom',
        summary: 'Granted audit:view to Custom Reviewer',
        metadata: null,
      },
    ],
    auditHasMore = false,
    auditError = null,
  } = {}) {
    apolloClientMock.query.mockImplementation(async ({ query }) => {
      const op = getOpName(query);
      if (op === 'PolicyDepartments') return { data: { departments } };
      if (op === 'DepartmentMembers') return { data: { departmentMembers: members } };
      if (op === 'PolicyAuditEvents') {
        if (auditError) throw new Error(auditError);
        return { data: { auditEvents: { items: auditItems, hasMore: auditHasMore } } };
      }
      if (query === UsersDocument || op === 'Users') return { data: { users: SAMPLE_USERS } };
      return { data: {} };
    });
  }

  it('renders roles, enforces SUPER_ADMIN read-only, filters permissions, and mutates grants', async () => {
    setupPolicyClientQueries();
    const store = createTestStore({ users: { items: SAMPLE_USERS } });

    renderWithStore(<PoliciesListPage />, store);

    expect(screen.getByRole('heading', { name: 'Roles & Permissions' })).toBeInTheDocument();
    expect(screen.getByText('Super Admin')).toBeInTheDocument();
    expect(screen.getByText('Operator')).toBeInTheDocument();
    expect(screen.getByText('Custom Reviewer')).toBeInTheDocument();

    // First role (SUPER_ADMIN) auto-selected and locked read-only
    await waitFor(() => {
      expect(screen.getByText('Permissions · Super Admin')).toBeInTheDocument();
    });
    expect(screen.getByText('read-only')).toBeInTheDocument();
    const superViewGroup = screen.getByRole('group', { name: 'Scope for View — Desktops' });
    within(superViewGroup).getAllByRole('button').forEach((btn) => expect(btn).toBeDisabled());

    // Select Custom Reviewer -> editable
    fireEvent.click(screen.getByRole('button', { name: /^Custom Reviewer/i }));
    await waitFor(() => {
      expect(screen.getByText('Permissions · Custom Reviewer')).toBeInTheDocument();
    });
    expect(screen.queryByText('read-only')).not.toBeInTheDocument();

    // Grant vm:view at Dept scope -> setRolePermission
    const viewGroup = screen.getByRole('group', { name: 'Scope for View — Desktops' });
    fireEvent.click(within(viewGroup).getByRole('button', { name: 'Dept' }));
    await waitFor(() => {
      expect(rbacHooksState.setRolePermission).toHaveBeenCalledWith({
        variables: {
          input: { roleId: 'role-custom', permission: 'vm:view', scope: PermissionScope.Department },
        },
      });
    });

    // Switch to Audit Log resource and revoke audit:view -> removeRolePermission
    fireEvent.click(screen.getByRole('button', { name: /Audit Log/i }));
    const auditViewGroup = screen.getByRole('group', { name: 'Scope for View — Audit Log' });
    fireEvent.click(within(auditViewGroup).getByRole('button', { name: 'Off' }));
    await waitFor(() => {
      expect(rbacHooksState.removeRolePermission).toHaveBeenCalledWith({
        variables: {
          input: { roleId: 'role-custom', permission: 'audit:view' },
        },
      });
    });

    // Search permissions and filter Granted
    const searchBox = screen.getByLabelText('Search permissions');
    fireEvent.change(searchBox, { target: { value: 'nonexistent-perm' } });
    expect(screen.getByText('Nothing to show')).toBeInTheDocument();
    fireEvent.change(searchBox, { target: { value: '' } });

    const viewFilterGroup = screen.getByRole('group', { name: 'Filter permissions view' });
    fireEvent.click(within(viewFilterGroup).getByRole('button', { name: 'Granted' }));
    // Custom Reviewer only has audit:view granted, so Desktops is hidden
    expect(screen.queryByRole('button', { name: /Desktops/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Audit Log/i })).toBeInTheDocument();
  });

  it('supports creating, editing, deleting custom roles and resetting system roles with confirm dialogs', async () => {
    setupPolicyClientQueries();
    const store = createTestStore({ users: { items: SAMPLE_USERS } });

    renderWithStore(<PoliciesListPage />, store);

    // 1. Create role drawer
    fireEvent.click(screen.getByRole('button', { name: 'New' }));
    const createBtn = screen.getByRole('button', { name: 'Create role' });
    expect(createBtn).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Role name'), { target: { value: 'Security Auditor' } });
    fireEvent.change(screen.getByLabelText('Description (optional)'), { target: { value: 'Compliance reviews' } });
    expect(createBtn).not.toBeDisabled();

    fireEvent.click(createBtn);
    await waitFor(() => {
      expect(rbacHooksState.createRole).toHaveBeenCalledWith({
        variables: {
          input: { name: 'Security Auditor', description: 'Compliance reviews', permissions: [] },
        },
      });
    });
    expect(toastMock.success).toHaveBeenCalledWith('Role created');
    expect(rbacHooksState.roles.refetch).toHaveBeenCalled();

    // 2. Edit role drawer
    fireEvent.click(screen.getByRole('button', { name: 'Edit role Custom Reviewer' }));
    const saveBtn = screen.getByRole('button', { name: 'Save changes' });
    expect(saveBtn).toBeDisabled(); // unchanged initially
    fireEvent.change(screen.getByLabelText('Description (optional)'), { target: { value: 'Updated auditor desc' } });
    expect(saveBtn).not.toBeDisabled();
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(rbacHooksState.updateRole).toHaveBeenCalledWith({
        variables: {
          input: { id: 'role-custom', name: 'Custom Reviewer', description: 'Updated auditor desc' },
        },
      });
    });
    expect(toastMock.success).toHaveBeenCalledWith('Role updated');

    // 3. Delete role confirmation dialog (cancel then confirm)
    fireEvent.click(screen.getByRole('button', { name: 'Delete role Custom Reviewer' }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Delete role "Custom Reviewer"?')).toBeInTheDocument();
    expect(within(dialog).getByText(/2 users currently have this role/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(rbacHooksState.deleteRole).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Delete role Custom Reviewer' }));
    dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete role' }));
    await waitFor(() => {
      expect(rbacHooksState.deleteRole).toHaveBeenCalledWith({ variables: { id: 'role-custom' } });
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(toastMock.success).toHaveBeenCalledWith('Role deleted');

    // 4. Reset system role (Operator) to default
    fireEvent.click(screen.getByRole('button', { name: /^Operator/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Reset to default' }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Reset "Operator" to defaults?')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Reset to default' }));
    await waitFor(() => {
      expect(rbacHooksState.resetRoleToDefault).toHaveBeenCalledWith({ variables: { roleId: 'role-op' } });
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(toastMock.success).toHaveBeenCalledWith('"Operator" reset to defaults');
  });

  it('handles User access, Departments, Audit log tabs, RBAC error banner, and WebSocket policy sync', async () => {
    setupPolicyClientQueries({ auditHasMore: true });
    rbacHooksState.roles.error = new Error('RBAC degraded');
    apolloClientMock.mutate.mockResolvedValue({ data: { setDepartmentMember: { id: 'mem-1' }, removeDepartmentMember: true } });

    const store = createTestStore({ users: { items: SAMPLE_USERS } });
    renderWithStore(<PoliciesListPage />, store);

    // RBAC backend warning alert
    expect(screen.getByText('Permission backend unavailable')).toBeInTheDocument();

    // Verify WebSocket policy channel subscription
    expect(subscribeToAllResourceEventsMock).toHaveBeenCalledWith(
      'policy',
      expect.any(Function),
      ['create', 'update', 'delete'],
    );

    // Switch to User access tab -> search & change user role
    fireEvent.click(screen.getByRole('tab', { name: /User access/i }));
    const userSearch = screen.getByLabelText('Search users by name or email');
    fireEvent.change(userSearch, { target: { value: 'grace@acme.io' } });
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
    expect(screen.queryByText('Alan Turing')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Role for Grace Hopper' }));
    fireEvent.click(screen.getByRole('option', { name: 'Custom Reviewer' }));
    await waitFor(() => {
      expect(rbacHooksState.assignUserRole).toHaveBeenCalledWith({
        variables: { input: { userId: 'u-2', roleId: 'role-custom' } },
      });
    });

    // Switch to Departments tab -> view member, change role, remove member with confirmation
    fireEvent.click(screen.getByRole('tab', { name: /Departments/i }));
    await waitFor(() => {
      expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Department role for Grace Hopper' }));
    fireEvent.click(screen.getByRole('option', { name: 'Member' }));
    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { input: { departmentId: 'dept-eng', userId: 'u-2', role: 'MEMBER' } },
        }),
      );
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove Grace Hopper' }));
    const removeDialog = screen.getByRole('dialog');
    expect(within(removeDialog).getByText('Remove department member?')).toBeInTheDocument();
    fireEvent.click(within(removeDialog).getByRole('button', { name: 'Remove member' }));
    await waitFor(() => {
      expect(apolloClientMock.mutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: { departmentId: 'dept-eng', userId: 'u-2' },
        }),
      );
    });

    // Switch to Audit log tab -> displays entries & hasMore info banner
    fireEvent.click(screen.getByRole('tab', { name: /Audit log/i }));
    await waitFor(() => {
      expect(screen.getByText('Granted audit:view to Custom Reviewer')).toBeInTheDocument();
    });
    expect(screen.getByText(/Showing the most recent 100 changes/i)).toBeInTheDocument();

    // Trigger live WebSocket 'policy' events and verify targeted refetches fire
    const policyHandler = socketHandlers.get('policy');
    expect(policyHandler).toBeTypeOf('function');
    rbacHooksState.roles.refetch.mockClear();
    apolloClientMock.query.mockClear();

    act(() => {
      policyHandler('update', { data: { kind: 'role' } });
    });
    expect(rbacHooksState.roles.refetch).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(apolloClientMock.query).toHaveBeenCalledWith(
        expect.objectContaining({ fetchPolicy: 'network-only' }),
      );
    });

    // Member event for currently selected department triggers member reload
    apolloClientMock.query.mockClear();
    act(() => {
      policyHandler('update', { data: { kind: 'member', departmentId: 'dept-eng' } });
    });
    await waitFor(() => {
      const ops = apolloClientMock.query.mock.calls.map(([arg]) => getOpName(arg.query));
      expect(ops).toContain('DepartmentMembers');
      expect(ops).toContain('PolicyAuditEvents');
    });
  });

  it('shows Audit log error alert and recovers on Retry', async () => {
    setupPolicyClientQueries({ auditError: 'Audit store offline' });
    const store = createTestStore({ users: { items: SAMPLE_USERS } });

    renderWithStore(<PoliciesListPage />, store);

    fireEvent.click(screen.getByRole('tab', { name: /Audit log/i }));
    await waitFor(() => {
      expect(screen.getByText("Couldn't load the audit log")).toBeInTheDocument();
    });

    // Recover on Retry
    setupPolicyClientQueries({ auditError: null });
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => {
      expect(screen.getByText('Granted audit:view to Custom Reviewer')).toBeInTheDocument();
    });
  });

  it('handles per-user permission overrides (select user, add, and clear)', async () => {
    setupPolicyClientQueries();
    rbacHooksState.overrides = {
      data: {
        userPermissionOverrides: [
          {
            id: 'ovr-1',
            userId: 'u-2',
            permission: 'vm:delete',
            scope: PermissionScope.Department,
            effect: GrantEffect.Deny,
          },
        ],
      },
      loading: false,
      error: null,
      refetch: vi.fn().mockResolvedValue({ data: { userPermissionOverrides: [] } }),
    };

    const store = createTestStore({ users: { items: SAMPLE_USERS } });
    renderWithStore(<PoliciesListPage />, store);

    fireEvent.click(screen.getByRole('tab', { name: /User access/i }));
    expect(screen.getByText('Pick a user')).toBeInTheDocument();

    // Pick Grace Hopper in the overrides Combobox (button triggers portal menu)
    fireEvent.click(screen.getByRole('button', { name: /Search for a user/i }));
    const option = await screen.findByText(/Grace Hopper · grace@acme\.io/i);
    fireEvent.click(option);

    await waitFor(() => {
      expect(screen.getByText('vm:delete')).toBeInTheDocument();
    });
    expect(screen.getByText('Deny')).toBeInTheDocument();

    // Add a new override: Resource=Desktops, Action=View
    fireEvent.click(screen.getByRole('button', { name: 'Resource' }));
    fireEvent.click(screen.getByRole('option', { name: 'Desktops' }));
    fireEvent.click(screen.getByRole('button', { name: 'Action' }));
    fireEvent.click(screen.getByRole('option', { name: 'View' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(rbacHooksState.setUserPermissionOverride).toHaveBeenCalledWith({
        variables: {
          input: {
            userId: 'u-2',
            permission: 'vm:view',
            scope: PermissionScope.Any,
            effect: GrantEffect.Allow,
          },
        },
      });
    });

    // Clear existing override
    fireEvent.click(screen.getByRole('button', { name: 'Clear override vm:delete' }));
    await waitFor(() => {
      expect(rbacHooksState.clearUserPermissionOverride).toHaveBeenCalledWith({
        variables: { userId: 'u-2', permission: 'vm:delete' },
      });
    });
  });

  it('enforces read-only governance UI when user lacks RBAC write capabilities', async () => {
    permissionsState.can = () => false;
    setupPolicyClientQueries();
    const store = createTestStore({ users: { items: SAMPLE_USERS } });

    renderWithStore(<PoliciesListPage />, store);

    // No "New" button, no edit/delete icons on custom roles
    expect(screen.queryByRole('button', { name: 'New' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit role Custom Reviewer' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Delete role Custom Reviewer' })).not.toBeInTheDocument();

    // Even selecting Custom Reviewer keeps the permission workspace locked read-only
    fireEvent.click(screen.getByRole('button', { name: /^Custom Reviewer/i }));
    await waitFor(() => {
      expect(screen.getByText('Permissions · Custom Reviewer')).toBeInTheDocument();
    });
    expect(screen.getByText('read-only')).toBeInTheDocument();
    const viewGroup = screen.getByRole('group', { name: 'Scope for View — Desktops' });
    within(viewGroup).getAllByRole('button').forEach((btn) => expect(btn).toBeDisabled());
  });
});

// =============================================================================
// 4. PolicyDetailPage (src/app/policies/[id]/page.js)
// =============================================================================
describe('PolicyDetailPage (src/app/policies/[id]/page.js)', () => {
  it('renders a known web filter policy draft and navigates back to /policies', () => {
    routeParamsState.id = 'pol-office';
    render(<PolicyDetailPage />);

    expect(screen.getByRole('heading', { name: 'Office baseline' })).toBeInTheDocument();
    expect(screen.getByText(/Web filter draft/)).toBeInTheDocument();
    expect(screen.getByText('Policy backend required')).toBeInTheDocument();
    expect(screen.getByText('Backend policy schema and CRUD mutations')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(routerPushMock).toHaveBeenCalledWith('/policies');
  });

  it('renders a known network policy draft (pol-dev)', () => {
    routeParamsState.id = 'pol-dev';
    render(<PolicyDetailPage />);

    expect(screen.getByRole('heading', { name: 'Developer access' })).toBeInTheDocument();
    expect(screen.getByText(/Network policy draft/)).toBeInTheDocument();
  });

  it('renders Policy not found empty state for unknown policy IDs and navigates back', () => {
    routeParamsState.id = 'pol-does-not-exist';
    render(<PolicyDetailPage />);

    expect(screen.getByText('Policy not found')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Back to policies' }));
    expect(routerPushMock).toHaveBeenCalledWith('/policies');
  });
});
