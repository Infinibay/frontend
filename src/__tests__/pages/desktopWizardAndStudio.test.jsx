import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore, createAsyncThunk } from '@reduxjs/toolkit';

// ── Shared hoisted mock handles (safe across vi.mock hoisting) ───────────────
const mocks = vi.hoisted(() => {
  const socketSubscriptions = [];
  const socketService = {
    subscribeToAllResourceEvents: vi.fn((resource, handler, actions) => {
      const unsub = vi.fn();
      const entry = { resource, handler, actions, unsub, active: true };
      unsub.mockImplementation(() => {
        entry.active = false;
      });
      socketSubscriptions.push(entry);
      return unsub;
    }),
  };

  const toast = Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  });

  return {
    routerPush: vi.fn(),
    routerReplace: vi.fn(),
    currentSearchParams: new URLSearchParams(),
    toast,
    openConsole: vi.fn(),
    usePageHeader: vi.fn(),
    queryOverrides: {},
    mutationOverrides: {},
    apolloQuerySpy: vi.fn(),
    sysResourcesData: {
      getSystemResources: {
        cpu: { available: 32 },
        memory: { available: 128 },
        disk: { available: 2000 },
      },
    },
    firewallRulesData: null,
    deptScriptsData: { departmentScripts: [] },
    allScriptsData: { scripts: [] },
    identityProvidersData: { identityProviders: [] },
    nodeInventoryData: {
      nodes: [
        { id: 'node-1', name: 'hyperion-01', maintenanceMode: false },
        { id: 'node-2', name: 'hyperion-02', maintenanceMode: false },
      ],
      nodeInventorySummary: { totalNodes: 2 },
    },
    usersQueryData: { users: [] },
    backupsQueryData: { backups: { backups: [] } },
    refetchNodes: vi.fn().mockResolvedValue({}),
    updateMachineUser: vi.fn().mockResolvedValue({ data: { updateMachineUser: { id: 'vm-new' } } }),
    createBackupSchedule: vi.fn().mockResolvedValue({ data: { createBackupSchedule: { id: 'bs-1' } } }),
    createSnapshot: vi.fn().mockResolvedValue({ data: { createSnapshot: { success: true } } }),
    migrateMachineToNode: vi.fn().mockResolvedValue({ data: { migrateMachineToNode: { accepted: true } } }),
    updateMachineName: vi.fn().mockResolvedValue({ data: { updateMachineName: { id: 'vm-1', name: 'Renamed' } } }),
    restartMachine: vi.fn().mockResolvedValue({ data: { restartMachine: { success: true } } }),
    resetMachine: vi.fn().mockResolvedValue({ data: { resetMachine: { success: true } } }),
    forcePowerOff: vi.fn().mockResolvedValue({ data: { forcePowerOff: { success: true } } }),
    updateMachineHardware: vi.fn().mockResolvedValue({ data: { updateMachineHardware: { id: 'vm-1' } } }),
    ensureApplicationsData: [],
    ensureGraphicsData: [],
    availableOsSet: new Set(['WINDOWS11', 'UBUNTU']),
    osStatusLoading: false,
    createVmHandler: vi.fn(async (payload) => ({ id: 'vm-created-1', ...payload })),
    fetchVms: vi.fn(() => ({ type: 'vms/fetchVms' })),
    deleteVmHandler: vi.fn(async (payload) => payload),
    pauseVmHandler: vi.fn(async (payload) => payload),
    fetchDepartments: vi.fn(() => ({ type: 'departments/fetchDepartments' })),
    fetchTemplates: vi.fn(() => ({ type: 'templates/fetchTemplates' })),
    fetchUsers: vi.fn(() => ({ type: 'users/fetchUsers' })),
    fetchApplications: vi.fn(() => ({ type: 'applications/fetchApplications' })),
    fetchGraphics: vi.fn(() => ({ type: 'system/fetchGraphics' })),
    fetchVMHealthSnapshot: vi.fn((payload) => ({ type: 'health/fetchVMHealthSnapshot', payload })),
    socketSubscriptions,
    socketService,
  };
});

// ── Module mocks ─────────────────────────────────────────────────────────────
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mocks.routerPush,
    replace: mocks.routerReplace,
    back: vi.fn(),
  }),
  useSearchParams: () => mocks.currentSearchParams,
}));

vi.mock('next/dynamic', () => ({
  default: (loader) => {
    const LazyComponent = React.lazy(async () => {
      const mod = await loader();
      return { default: mod?.default || mod };
    });
    function DynamicStub(props) {
      return (
        <React.Suspense fallback={<div data-testid="dynamic-loading">Loading…</div>}>
          <LazyComponent {...props} />
        </React.Suspense>
      );
    }
    return DynamicStub;
  },
}));

vi.mock('sonner', () => ({
  toast: mocks.toast,
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (doc, options) => {
    const opName = doc?.definitions?.[0]?.name?.value || 'AnonymousQuery';
    mocks.apolloQuerySpy(opName, options);
    const entry = mocks.queryOverrides[opName];
    if (typeof entry === 'function') return entry(options);
    if (entry) return entry;
    return { data: undefined, loading: false, error: undefined, refetch: vi.fn().mockResolvedValue({}) };
  },
  useMutation: (doc) => {
    const opName = doc?.definitions?.[0]?.name?.value || 'AnonymousMutation';
    const entry = mocks.mutationOverrides[opName];
    if (entry) return [entry, { loading: false }];
    return [vi.fn().mockResolvedValue({ data: {} }), { loading: false }];
  },
}));

vi.mock('@/gql/hooks', () => ({
  useGetSystemResourcesQuery: () => ({ data: mocks.sysResourcesData, loading: false }),
  useGetDepartmentFirewallRulesQuery: () => ({ data: mocks.firewallRulesData, loading: false }),
  useDepartmentScriptsQuery: () => ({ data: mocks.deptScriptsData, loading: false }),
  useScriptsQuery: () => ({ data: mocks.allScriptsData, loading: false }),
  useIdentityProvidersQuery: () => ({ data: mocks.identityProvidersData, loading: false }),
  useUpdateMachineUserMutation: () => [mocks.updateMachineUser, { loading: false }],
  useCreateBackupScheduleMutation: () => [mocks.createBackupSchedule, { loading: false }],
  useBackupsQuery: () => ({ data: mocks.backupsQueryData, loading: false }),
  useCreateSnapshotMutation: () => [mocks.createSnapshot, { loading: false }],
  useGetNodeInventoryQuery: () => ({ data: mocks.nodeInventoryData, loading: false, refetch: mocks.refetchNodes }),
  useMigrateMachineToNodeMutation: () => [mocks.migrateMachineToNode, { loading: false }],
  useUpdateMachineNameMutation: () => [mocks.updateMachineName, { loading: false }],
  useUsersQuery: () => ({ data: mocks.usersQueryData, loading: false }),
  useRestartMachineMutation: () => [mocks.restartMachine, { loading: false }],
  useResetMachineMutation: () => [mocks.resetMachine, { loading: false }],
  useForcePowerOffMutation: () => [mocks.forcePowerOff, { loading: false }],
  useUpdateMachineHardwareMutation: () => [mocks.updateMachineHardware, { loading: false }],
  RuleAction: { Accept: 'ACCEPT', Drop: 'DROP' },
  RuleDirection: { Out: 'OUT', Inout: 'INOUT', In: 'IN' },
  BackupType: { Full: 'FULL' },
}));

vi.mock('@/hooks/useEnsureData', () => ({
  default: (sliceKey) => {
    if (sliceKey === 'applications') return { data: mocks.ensureApplicationsData, loading: false };
    if (sliceKey === 'system') return { data: mocks.ensureGraphicsData, loading: false };
    return { data: [], loading: false };
  },
  LOADING_STRATEGIES: { BACKGROUND: 'background' },
}));

vi.mock('@/hooks/useSystemStatus', () => ({
  useSystemStatus: () => ({
    isOSAvailable: (osId) => mocks.availableOsSet.has(String(osId).toUpperCase()),
    loading: mocks.osStatusLoading,
  }),
}));

vi.mock('@/hooks/useOpenConsole', () => ({
  useOpenConsole: () => mocks.openConsole,
}));

vi.mock('@/hooks/usePageHeader', () => ({
  usePageHeader: (...args) => mocks.usePageHeader(...args),
}));

vi.mock('@/services/socketService', () => ({
  getSocketService: () => mocks.socketService,
}));

// Redux thunks & selectors
const createVmThunk = createAsyncThunk('vms/createVm', async (payload, { rejectWithValue }) => {
  try {
    return await mocks.createVmHandler(payload);
  } catch (err) {
    return rejectWithValue(err?.message || String(err));
  }
});

const deleteVmThunk = createAsyncThunk('vms/deleteVm', async (payload, { rejectWithValue }) => {
  try {
    return await mocks.deleteVmHandler(payload);
  } catch (err) {
    return rejectWithValue(err?.message || String(err));
  }
});

const pauseVmThunk = createAsyncThunk('vms/pauseVm', async (payload, { rejectWithValue }) => {
  try {
    return await mocks.pauseVmHandler(payload);
  } catch (err) {
    return rejectWithValue(err?.message || String(err));
  }
});

vi.mock('@/state/slices/vms', () => ({
  createVm: (...args) => createVmThunk(...args),
  fetchVms: (...args) => mocks.fetchVms(...args),
  deleteVm: (...args) => deleteVmThunk(...args),
  pauseVm: (...args) => pauseVmThunk(...args),
}));

vi.mock('@/state/slices/departments', () => ({
  fetchDepartments: (...args) => mocks.fetchDepartments(...args),
  selectDepartments: (state) => state.departments.items,
  selectDepartmentsLoading: (state) => state.departments.loading,
  selectDepartmentError: (state) => state.departments.error,
}));

vi.mock('@/state/slices/templates', () => ({
  fetchTemplates: (...args) => mocks.fetchTemplates(...args),
  selectTemplatesState: (state) => state.templates,
}));

vi.mock('@/state/slices/users', () => ({
  fetchUsers: (...args) => mocks.fetchUsers(...args),
  selectUsers: (state) => state.users.items,
}));

vi.mock('@/state/slices/applications', () => ({
  fetchApplications: (...args) => mocks.fetchApplications(...args),
}));

vi.mock('@/state/slices/system', () => ({
  fetchGraphics: (...args) => mocks.fetchGraphics(...args),
}));

vi.mock('@/state/slices/health', () => ({
  fetchVMHealthSnapshot: (...args) => mocks.fetchVMHealthSnapshot(...args),
}));

// Stub heavy sibling tabs of DesktopDetailStudio (keep DesktopHardwareSection REAL!)
vi.mock('@/app/desktops/[id]/components/DesktopOverviewSection', () => ({
  DesktopOverviewSection: ({ vm }) => (
    <div data-testid="studio-tab-overview">Overview Section for {vm?.name}</div>
  ),
}));
vi.mock('@/app/desktops/[id]/components/RealTerminalConsole', () => ({
  RealTerminalConsole: ({ vm }) => (
    <div data-testid="studio-tab-console">Console Section for {vm?.name}</div>
  ),
}));
vi.mock('@/app/desktops/[id]/components/DesktopRecoverySection', () => ({
  DesktopRecoverySection: ({ vmName }) => (
    <div data-testid="studio-tab-recovery">Recovery Section for {vmName}</div>
  ),
}));
vi.mock('@/app/desktops/[id]/components/DesktopAppsTweaksSection', () => ({
  DesktopAppsTweaksSection: ({ vmName }) => (
    <div data-testid="studio-tab-tweaks">Apps & Tweaks Section for {vmName}</div>
  ),
}));
vi.mock('@/app/desktops/[id]/components/DesktopFirewallPanel', () => ({
  DesktopFirewallPanel: ({ vmName }) => (
    <div data-testid="studio-tab-firewall">Firewall Section for {vmName}</div>
  ),
}));
vi.mock('@/app/desktops/[id]/components/DesktopLogsDomainSection', () => ({
  DesktopLogsDomainSection: ({ vm }) => (
    <div data-testid="studio-tab-logs">Logs & Domain Section for {vm?.name}</div>
  ),
}));
vi.mock('@/app/desktops/[id]/components/DesktopDiagnosticsSection', () => ({
  DesktopDiagnosticsSection: ({ vm }) => (
    <div data-testid="studio-tab-diagnostics">Diagnostics Section for {vm?.name}</div>
  ),
}));
vi.mock('@/app/departments/[name]/desktops/[id]/components/NodePlacementDialog', () => ({
  default: () => null,
}));
vi.mock('@/components/common/DesktopMonitorPreview', () => ({
  DesktopMonitorPreview: ({ desktop, onClick }) => (
    <button type="button" data-testid="monitor-preview-stub" onClick={onClick}>
      Preview {desktop?.name}
    </button>
  ),
}));

// ── Imports under test ───────────────────────────────────────────────────────
import { CreateDesktopWizard } from '@/components/CreateMachine/CreateDesktopWizard';
import { CreateDesktopModal } from '@/components/CreateMachine/CreateDesktopModal';
import { DesktopDetailStudio } from '@/app/desktops/[id]/components/DesktopDetailStudio';
import { DesktopHardwareSection } from '@/app/desktops/[id]/components/DesktopHardwareSection';

// ── Test helpers ─────────────────────────────────────────────────────────────
const DEFAULT_DEPARTMENTS = [
  { id: 'dept-eng', name: 'Engineering', ipSubnet: '10.10.0.0/24' },
  { id: 'dept-design', name: 'Design', ipSubnet: '10.20.0.0/24' },
];

const DEFAULT_USERS = [
  { id: 'user-1', firstName: 'Sofia', lastName: 'Reyes', email: 'sofia@infinibay.io', role: 'USER' },
  { id: 'user-2', firstName: 'Alex', lastName: 'Chen', email: 'alex@infinibay.io', role: 'ADMIN' },
];

const DEFAULT_BLUEPRINTS = [
  {
    id: 'bp-win-dev',
    name: 'Win11 Dev Workstation',
    description: 'Pre-tuned Windows 11 with Helios GPU',
    osType: 'WINDOWS11',
    cores: 8,
    ram: 16,
    storage: 120,
    gpuMode: 'shared',
    gpuVramMinMb: 4096,
    gpuVramMaxMb: 12288,
    applications: [{ applicationId: 'app-vscode' }],
    scripts: [],
  },
];

const DEFAULT_GPUS = [
  {
    pciBus: '0000:01:00.0',
    model: 'NVIDIA RTX 4090',
    vendor: 'NVIDIA',
    renderNode: '/dev/dri/renderD128',
    sharedReady: true,
    passthroughReady: true,
    vramTotalMb: 24576,
    vramUsableMb: 24576,
    vramReservedMinMb: 2048,
  },
];

const DEFAULT_APPS = [
  { id: 'app-vscode', name: 'VS Code', category: 'Development', os: ['WINDOWS11', 'UBUNTU'] },
  { id: 'app-chrome', name: 'Google Chrome', category: 'Browsers', os: ['WINDOWS11', 'UBUNTU'] },
  { id: 'app-blender', name: 'Blender', category: 'Design & Media', os: ['WINDOWS11'] },
  { id: 'app-linux-only', name: 'Neovim', category: 'Development', os: ['UBUNTU'] },
];

function createTestStore({
  departments = DEFAULT_DEPARTMENTS,
  departmentsLoading = false,
  departmentsError = null,
  templates = [],
  templatesLoading = { fetch: false },
  users = DEFAULT_USERS,
  authUser = { id: 'admin-1', role: 'ADMIN', email: 'admin@infinibay.io' },
  vmsItems = [],
} = {}) {
  return configureStore({
    reducer: {
      departments: () => ({
        items: departments,
        loading: departmentsLoading,
        error: departmentsError,
      }),
      templates: () => ({
        items: templates,
        loading: templatesLoading,
      }),
      users: () => ({
        items: users,
      }),
      auth: () => ({
        user: authUser,
      }),
      vms: () => ({
        items: vmsItems,
        selectedMachine: null,
      }),
    },
  });
}

function renderWithStore(ui, storeOptions) {
  const store = createTestStore(storeOptions);
  return {
    store,
    ...render(<Provider store={store}>{ui}</Provider>),
  };
}

function makeVm(overrides = {}) {
  const { configuration: cfgOverrides, ...rest } = overrides;
  return {
    id: 'vm-studio-1',
    name: 'Studio-Alpha',
    status: 'running',
    setupComplete: true,
    nodeId: 'node-1',
    os: 'WINDOWS11',
    cpuCores: 8,
    ramGB: 16,
    diskSizeGB: 120,
    gpuPciAddress: null,
    localIP: '10.10.0.42',
    department: { id: 'dept-eng', name: 'Engineering' },
    user: { id: 'user-1', firstName: 'Sofia', lastName: 'Reyes', email: 'sofia@infinibay.io', role: 'USER' },
    configuration: {
      os: 'WINDOWS11',
      gpuMode: 'shared',
      graphicProtocol: 'infinigpu',
      graphic: 'infinigpu://10.0.0.5:5900',
      gpuVramMinMb: 2048,
      gpuVramMaxMb: 8192,
      storage: 120,
      ...(cfgOverrides || {}),
    },
    ...rest,
  };
}

function resetAllMocks() {
  vi.clearAllMocks();
  mocks.socketSubscriptions.length = 0;
  mocks.currentSearchParams = new URLSearchParams();
  mocks.queryOverrides = {};
  mocks.mutationOverrides = {};
  mocks.ensureApplicationsData = [...DEFAULT_APPS];
  mocks.ensureGraphicsData = [...DEFAULT_GPUS];
  mocks.availableOsSet = new Set(['WINDOWS11', 'UBUNTU']);
  mocks.osStatusLoading = false;
  mocks.firewallRulesData = null;
  mocks.deptScriptsData = { departmentScripts: [] };
  mocks.allScriptsData = { scripts: [] };
  mocks.identityProvidersData = { identityProviders: [] };
  mocks.createVmHandler = vi.fn(async (payload) => ({ id: 'vm-created-1', ...payload }));
  mocks.deleteVmHandler.mockImplementation(async (payload) => payload);
  mocks.pauseVmHandler.mockImplementation(async (payload) => payload);
  mocks.updateMachineUser.mockResolvedValue({ data: { updateMachineUser: { id: 'vm-created-1' } } });
  mocks.createBackupSchedule.mockResolvedValue({ data: { createBackupSchedule: { id: 'bs-1' } } });
  mocks.updateMachineName.mockResolvedValue({ data: { updateMachineName: { id: 'vm-studio-1', name: 'Renamed' } } });
  mocks.updateMachineHardware.mockResolvedValue({ data: { updateMachineHardware: { id: 'vm-studio-1' } } });
}

// ============================================================================
// 1. CreateDesktopWizard & CreateDesktopModal
// ============================================================================
describe('CreateDesktopWizard & CreateDesktopModal', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    resetAllMocks();
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ enabled: true }),
    });
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('Step 1: renders inside CreateDesktopModal, places Clean OS Install (ISO) BEFORE From Blueprint (Fastest) in DOM order, and defaults to iso when no blueprints exist', () => {
    const onClose = vi.fn();
    renderWithStore(<CreateDesktopModal open={true} onClose={onClose} />, {
      templates: [],
    });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Create New Desktop')).toBeInTheDocument();

    const isoBtn = screen.getByRole('button', { name: 'Clean OS Install (ISO)' });
    const bpBtn = screen.getByRole('button', { name: 'From Blueprint (Fastest)' });

    // Strict DOM order check: Clean OS Install (ISO) appears BEFORE (to the left of) From Blueprint (Fastest)
    expect(isoBtn.compareDocumentPosition(bpBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Default mode is ISO when no blueprints exist: OS cards are rendered and ISO tab is active
    expect(isoBtn.className).toContain('bg-accent');
    expect(bpBtn.className).not.toContain('bg-accent');
    expect(screen.getByText('Windows 11 Pro')).toBeInTheDocument();
    expect(screen.getByText('Ubuntu 24.04 LTS')).toBeInTheDocument();

    // Cancel closes the modal
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Step 1: toggles to From Blueprint (empty state + selecting a blueprint) and back to Clean OS Install (ISO)', () => {
    // Empty blueprints state first
    const { unmount } = renderWithStore(<CreateDesktopWizard />, { templates: [] });

    fireEvent.click(screen.getByRole('button', { name: 'From Blueprint (Fastest)' }));
    expect(screen.getByText('No blueprints available yet')).toBeInTheDocument();

    // Quick switch button inside empty state returns to ISO mode
    fireEvent.click(screen.getByRole('button', { name: 'Use Clean OS Install' }));
    expect(screen.getByText('Windows 11 Pro')).toBeInTheDocument();
    unmount();

    // With blueprints available: defaults to ISO on left, switches to Blueprint on click, and back to ISO
    renderWithStore(<CreateDesktopWizard />, { templates: DEFAULT_BLUEPRINTS });

    const isoBtn = screen.getByRole('button', { name: 'Clean OS Install (ISO)' });
    const bpBtn = screen.getByRole('button', { name: 'From Blueprint (Fastest)' });
    expect(isoBtn.compareDocumentPosition(bpBtn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(isoBtn.className).toContain('bg-accent');

    // Switch to Blueprint tab and select a blueprint card
    fireEvent.click(bpBtn);
    const bpCard = screen.getByRole('button', { name: /Win11 Dev Workstation/i });
    fireEvent.click(bpCard);
    expect(bpCard.className).toContain('border-accent');
    expect(screen.getByText(/8 vCPU · 16 GB RAM · 120 GB Disk/)).toBeInTheDocument();

    // Toggle back to Clean OS Install (ISO)
    fireEvent.click(isoBtn);
    expect(isoBtn.className).toContain('bg-accent');
    expect(screen.getByText('Windows 11 Pro')).toBeInTheDocument();
  });

  it('Step 1: handles available vs missing OS ISOs, name validation, department selection, and Continue', () => {
    const onClose = vi.fn();
    renderWithStore(<CreateDesktopWizard onClose={onClose} />, { templates: [] });

    // Available OS buttons enabled; missing ISOs render aria-disabled cards with clickable "Upload ISO" button
    const win11Btn = screen.getByRole('button', { name: /Windows 11 Pro/i });
    const ubuntuBtn = screen.getByRole('button', { name: /Ubuntu 24\.04 LTS/i });
    const fedoraCard = screen.getByText('Fedora Workstation').closest('[aria-disabled="true"]');
    const win10Card = screen.getByText('Windows 10').closest('[aria-disabled="true"]');

    expect(win11Btn).toBeEnabled();
    expect(ubuntuBtn).toBeEnabled();
    expect(fedoraCard).not.toBeNull();
    expect(win10Card).not.toBeNull();
    expect(within(fedoraCard).getByText('ISO required')).toBeInTheDocument();
    const uploadIsoBtn = within(fedoraCard).getByRole('button', { name: /Upload ISO/i });
    expect(uploadIsoBtn).toBeEnabled();

    // Blank name keeps Continue disabled
    const continueBtn = screen.getByRole('button', { name: 'Continue' });
    expect(continueBtn).toBeDisabled();

    // Too-short name (< 3 chars) shows validation error and keeps Continue disabled
    const nameInput = screen.getByLabelText(/Desktop Name/i);
    fireEvent.change(nameInput, { target: { value: 'ab' } });
    expect(screen.getByText('Name must be at least 3 characters.')).toBeInTheDocument();
    expect(continueBtn).toBeDisabled();

    // Valid name clears error
    fireEvent.change(nameInput, { target: { value: 'Studio-Workstation-02' } });
    expect(screen.queryByText('Name must be at least 3 characters.')).toBeNull();

    // Switch OS to Ubuntu
    fireEvent.click(ubuntuBtn);
    expect(ubuntuBtn.className).toContain('border-accent');

    // Change department via StudioSelect
    const deptTrigger = screen.getByRole('button', { name: 'Select department' });
    fireEvent.click(deptTrigger);
    fireEvent.click(screen.getByRole('option', { name: /Design/i }));
    expect(deptTrigger).toHaveTextContent('Design');

    // Continue is enabled and moves to Step 2
    expect(continueBtn).toBeEnabled();
    fireEvent.click(continueBtn);
    expect(screen.getByText('Step 2 / 5')).toBeInTheDocument();
  });

  it('Step 2: validates reserved usernames (Administrator / root), password match, visibility toggle, license modes, and AD toggle', () => {
    mocks.identityProvidersData = {
      identityProviders: [{ id: 'ad-1', domain: 'corp.infinibay.local', enabled: true }],
    };

    renderWithStore(<CreateDesktopWizard />, { templates: [] });

    // Complete Step 1 on Windows 11
    fireEvent.change(screen.getByLabelText(/Desktop Name/i), {
      target: { value: 'Win-Studio-01' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Step 2 / 5')).toBeInTheDocument();

    const userInput = screen.getByLabelText(/OS Login Username/i);
    const continueBtn = screen.getByRole('button', { name: 'Continue' });

    // Empty credentials keep Continue disabled
    expect(continueBtn).toBeDisabled();

    // Reserved Windows username "Administrator" is rejected
    fireEvent.change(userInput, { target: { value: 'Administrator' } });
    expect(userInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(/reserved by Windows/i);

    // Go back to Step 1, switch OS to Ubuntu, verify "root" is rejected on Linux
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: /Ubuntu 24\.04 LTS/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    const linuxUserInput = screen.getByLabelText(/OS Login Username/i);
    fireEvent.change(linuxUserInput, { target: { value: 'root' } });
    expect(linuxUserInput).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent(/reserved by Ubuntu/i);

    // Switch back to Windows 11 to also verify Windows License options
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    fireEvent.click(screen.getByRole('button', { name: /Windows 11 Pro/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    const winPassInput = screen.getByLabelText(/^Password$/i);
    const winConfirmInput = screen.getByLabelText(/Confirm Password/i);
    const winContinueBtn = screen.getByRole('button', { name: 'Continue' });

    // Enter valid username
    fireEvent.change(screen.getByLabelText(/OS Login Username/i), {
      target: { value: 'sofia' },
    });
    expect(screen.queryByRole('alert')).toBeNull();

    // Password mismatch shows alert
    fireEvent.change(winPassInput, { target: { value: 'Secret-123!' } });
    fireEvent.change(winConfirmInput, { target: { value: 'Mismatch-999!' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/Passwords do not match/i);
    expect(winContinueBtn).toBeDisabled();

    // Password visibility toggle switches type password <-> text
    expect(winPassInput).toHaveAttribute('type', 'password');
    expect(winConfirmInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: /^Show$/i }));
    expect(winPassInput).toHaveAttribute('type', 'text');
    expect(winConfirmInput).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: /^Hide$/i }));
    expect(winPassInput).toHaveAttribute('type', 'password');

    // Fix confirm password -> match indicator + Continue enabled
    fireEvent.change(winConfirmInput, { target: { value: 'Secret-123!' } });
    expect(screen.getByText('Passwords match.')).toBeInTheDocument();
    expect(winContinueBtn).toBeEnabled();

    // Windows license mode: Product Key reveals uppercased key input
    fireEvent.click(screen.getByRole('button', { name: 'Product Key' }));
    const keyInput = screen.getByLabelText('Windows product key');
    fireEvent.change(keyInput, { target: { value: 'abcde-12345' } });
    expect(keyInput).toHaveValue('ABCDE-12345');

    // Active Directory join toggle is enabled when AD provider is present
    const adSwitch = screen.getByRole('checkbox');
    expect(adSwitch).toBeEnabled();
    expect(adSwitch).not.toBeChecked();
    fireEvent.click(adSwitch);
    expect(adSwitch).toBeChecked();
  });

  it('Step 3: Hardware inputs, GPU mode switching, and CRITICAL VRAM slider fixed min="1" + floor clamping', () => {
    const { container } = renderWithStore(<CreateDesktopWizard />, { templates: [] });

    // Advance Step 1 -> Step 2 -> Step 3
    fireEvent.change(screen.getByLabelText(/Desktop Name/i), { target: { value: 'GPU-Rig-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.change(screen.getByLabelText(/OS Login Username/i), { target: { value: 'sofia' } });
    fireEvent.click(screen.getByRole('button', { name: /Generate strong password/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Step 3 / 5')).toBeInTheDocument();

    // CPU, RAM, Disk exact inputs & presets
    const cpuInput = screen.getByLabelText('Exact vCPU cores');
    const ramInput = screen.getByLabelText('Exact RAM in GB');
    const diskInput = screen.getByLabelText('Exact Disk size in GB');

    fireEvent.change(cpuInput, { target: { value: '12' } });
    expect(cpuInput).toHaveValue(12);
    fireEvent.click(screen.getByRole('button', { name: '16G' }));
    expect(ramInput).toHaveValue(16);
    fireEvent.click(screen.getByRole('button', { name: '250G' }));
    expect(diskInput).toHaveValue(250);

    // GPU Acceleration mode buttons: None, Dedicated GPU, InfiniGPU Shared
    const sharedBtn = screen.getByRole('button', { name: 'InfiniGPU Shared' });
    const vfioBtn = screen.getByRole('button', { name: 'Dedicated GPU' });
    const noneBtn = screen.getByRole('button', { name: 'None' });

    expect(vfioBtn).toBeEnabled();
    fireEvent.click(noneBtn);
    expect(screen.getByText(/CPU-rendered display without hardware GPU acceleration/i)).toBeInTheDocument();

    fireEvent.click(vfioBtn);
    expect(screen.getByRole('button', { name: 'Select dedicated VFIO GPU' })).toBeInTheDocument();

    fireEvent.click(sharedBtn);

    // CRITICAL VRAM SLIDER CHECK
    const rangeInputs = container.querySelectorAll('input[type="range"]');
    expect(rangeInputs).toHaveLength(2);
    const [floorSlider, ceilingSlider] = rangeInputs;

    // Initial state: floor=2, ceiling=8, ceiling min="1"
    expect(floorSlider).toHaveAttribute('min', '1');
    expect(ceilingSlider).toHaveAttribute('min', '1');
    expect(floorSlider).toHaveValue('2');
    expect(ceilingSlider).toHaveValue('8');

    // Increase Guaranteed VRAM floor from 2 to 9:
    // - floor becomes 9
    // - ceiling bumps up to 9 (never < floor)
    // - ceiling slider STILL keeps fixed min="1" (never mutates min to 9!)
    fireEvent.change(floorSlider, { target: { value: '9' } });
    expect(floorSlider).toHaveValue('9');
    expect(ceilingSlider).toHaveValue('9');
    expect(ceilingSlider).toHaveAttribute('min', '1');

    // Drag Elastic burst ceiling below floor (to 4): must clamp to vramMinGb (9)
    fireEvent.change(ceilingSlider, { target: { value: '4' } });
    expect(ceilingSlider).toHaveValue('9');
    expect(ceilingSlider).toHaveAttribute('min', '1');

    // Drag ceiling above floor (to 16): updates cleanly
    fireEvent.change(ceilingSlider, { target: { value: '16' } });
    expect(ceilingSlider).toHaveValue('16');
    expect(ceilingSlider).toHaveAttribute('min', '1');

    // Dragging ceiling below floor again (to 2) still clamps to 9
    fireEvent.change(ceilingSlider, { target: { value: '2' } });
    expect(ceilingSlider).toHaveValue('9');
  });

  it('Step 4 & Step 5: selects apps, toggles Autopilot Backup & first-boot Diagnostic Mode, reviews summary, and dispatches createVm (success + error)', async () => {
    const onCreated = vi.fn();
    const { container } = renderWithStore(<CreateDesktopWizard onCreated={onCreated} />, {
      templates: [],
    });

    // Step 1
    fireEvent.change(screen.getByLabelText(/Desktop Name/i), { target: { value: 'Prod-Studio-99' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    // Step 2
    fireEvent.change(screen.getByLabelText(/OS Login Username/i), { target: { value: 'sofia' } });
    fireEvent.change(screen.getByLabelText(/^Password$/i), { target: { value: 'Pass1234!' } });
    fireEvent.change(screen.getByLabelText(/Confirm Password/i), { target: { value: 'Pass1234!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    // Step 3: set 8 cores, 16 GB RAM, 120 GB Disk, Shared GPU 4-12 GB
    fireEvent.click(screen.getByRole('button', { name: '8' }));
    fireEvent.click(screen.getByRole('button', { name: '16G' }));
    fireEvent.click(screen.getByRole('button', { name: '120G' }));
    fireEvent.click(screen.getByRole('button', { name: 'InfiniGPU Shared' }));
    const [floorSlider, ceilingSlider] = container.querySelectorAll('input[type="range"]');
    fireEvent.change(floorSlider, { target: { value: '4' } });
    fireEvent.change(ceilingSlider, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    // Step 4: Apps & Setup
    expect(screen.getByText('Step 4 / 5')).toBeInTheDocument();
    expect(screen.getByText('VS Code')).toBeInTheDocument();
    expect(screen.getByText('Google Chrome')).toBeInTheDocument();
    expect(screen.queryByText('Neovim')).toBeNull(); // Linux-only app filtered out on Windows

    // Toggle VS Code on
    fireEvent.click(screen.getByRole('button', { name: /VS Code/i }));
    expect(screen.getByText(/Pre-install Applications \(1 selected\)/)).toBeInTheDocument();

    // Autopilot Daily Backups switch is ON by default -> toggle OFF then back ON
    const backupSwitch = screen.getByRole('checkbox');
    expect(backupSwitch).toBeChecked();
    fireEvent.click(backupSwitch);
    expect(backupSwitch).not.toBeChecked();
    fireEvent.click(backupSwitch);
    expect(backupSwitch).toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    // Step 5: Review & Create
    expect(screen.getByText('Step 5 / 5')).toBeInTheDocument();
    expect(screen.getByText('Prod-Studio-99')).toBeInTheDocument();
    expect(screen.getByText(/Windows 11 Pro · Engineering/)).toBeInTheDocument();
    expect(screen.getByText(/8 vCPU · 16 GB RAM · 120 GB Disk · 4–12 GB VRAM/)).toBeInTheDocument();
    expect(screen.getByText(/Autopilot Backup On/)).toBeInTheDocument();

    // Toggle first-boot Diagnostic Mode switch ON
    const diagSwitch = screen.getByRole('checkbox', {
      name: /Enable Diagnostic Mode on first boot/i,
    });
    expect(diagSwitch).not.toBeChecked();
    fireEvent.click(diagSwitch);
    expect(diagSwitch).toBeChecked();

    // Click Create Desktop -> dispatches createVm with expected payload
    fireEvent.click(screen.getByRole('button', { name: 'Create Desktop' }));

    await waitFor(() => {
      expect(mocks.createVmHandler).toHaveBeenCalledTimes(1);
    });

    expect(mocks.createVmHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Prod-Studio-99',
        username: 'sofia',
        password: 'Pass1234!',
        os: 'WINDOWS11',
        gpuMode: 'shared',
        gpuVramMinMb: 4096,
        gpuVramMaxMb: 12288,
        departmentId: 'dept-eng',
        customCores: 8,
        customRam: 16,
        customStorage: 120,
        templateId: null,
        applications: [{ applicationId: 'app-vscode', parameters: {} }],
      }),
    );

    await waitFor(() => {
      expect(mocks.createBackupSchedule).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            input: expect.objectContaining({
              vmId: 'vm-created-1',
              label: 'Autopilot Daily Backup',
              enabled: true,
            }),
          },
        }),
      );
      expect(global.fetch).toHaveBeenCalledWith(
        '/api/diagnostics/vms/vm-created-1/debug-mode',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ enabled: true, ttlMinutes: 30 }),
        }),
      );
      expect(mocks.toast.success).toHaveBeenCalledWith(
        'Desktop "Prod-Studio-99" created',
        expect.any(Object),
      );
      expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ id: 'vm-created-1' }));
    });
  });

  it('Step 5: surfaces error toast cleanly when createVm rejects', async () => {
    mocks.createVmHandler = vi.fn().mockRejectedValue(new Error('Insufficient host VRAM available'));
    const onCreated = vi.fn();

    renderWithStore(<CreateDesktopWizard onCreated={onCreated} />, { templates: [] });

    fireEvent.change(screen.getByLabelText(/Desktop Name/i), { target: { value: 'Fail-Desk-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.change(screen.getByLabelText(/OS Login Username/i), { target: { value: 'sofia' } });
    fireEvent.click(screen.getByRole('button', { name: /Generate strong password/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    fireEvent.click(screen.getByRole('button', { name: 'Create Desktop' }));

    await waitFor(() => {
      expect(mocks.toast.error).toHaveBeenCalledWith(
        "Couldn't create desktop",
        expect.objectContaining({
          description: expect.stringMatching(/Insufficient host VRAM available/i),
        }),
      );
    });
    expect(onCreated).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Create Desktop' })).toBeEnabled();
  });

  it('Step 4: shows outbound firewall warning when ports 80/443 are blocked and toggles optional startup scripts', () => {
    mocks.firewallRulesData = {
      getDepartmentFirewallRules: {
        rules: [
          { direction: 'OUT', action: 'DROP', protocol: 'tcp', dstPortStart: 443, dstPortEnd: 443 },
        ],
      },
    };
    mocks.allScriptsData = {
      scripts: [
        {
          id: 'script-1',
          name: 'Enable Dark Mode',
          isSystem: true,
          os: ['WINDOWS11'],
          hasInputs: false,
        },
      ],
    };

    renderWithStore(<CreateDesktopWizard />, { templates: [] });

    fireEvent.change(screen.getByLabelText(/Desktop Name/i), { target: { value: 'Scripted-Desk' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.change(screen.getByLabelText(/OS Login Username/i), { target: { value: 'sofia' } });
    fireEvent.click(screen.getByRole('button', { name: /Generate strong password/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    expect(screen.getByText('Outbound HTTP/HTTPS blocked')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Optional startup automation/i }));
    fireEvent.click(screen.getByRole('button', { name: /Enable Dark Mode/i }));
    expect(screen.getByText('1 active')).toBeInTheDocument();
  });
});

// ============================================================================
// 2. DesktopDetailStudio
// ============================================================================
describe('DesktopDetailStudio', () => {
  beforeEach(() => {
    resetAllMocks();
  });

  function setupVmQuery(vm, refetchFn = vi.fn().mockResolvedValue({ data: { machine: vm } })) {
    mocks.queryOverrides.vmDetailedInfo = {
      data: { machine: vm },
      loading: false,
      error: undefined,
      refetch: refetchFn,
    };
    mocks.queryOverrides.DesktopSnapshotCount = {
      data: { machineSnapshots: { success: true, snapshots: [{ id: 'snap-1' }] } },
      loading: false,
      refetch: vi.fn().mockResolvedValue({}),
    };
    mocks.queryOverrides.DesktopHardwareGpuPool = {
      data: {
        gpuPoolTelemetry: {
          enabled: true,
          totalVramMb: 24576,
          totalUsableVramMb: 22528,
          gpus: [{ model: 'RTX 4090', vramTotalMb: 24576 }],
        },
      },
      loading: false,
    };
    return refetchFn;
  }

  it('renders Building… state: disabled Building… button, NO Start button, Pause/Reboot/Stop disabled', () => {
    const vm = makeVm({ status: 'building', setupComplete: false });
    setupVmQuery(vm);

    renderWithStore(<DesktopDetailStudio vmId={vm.id} />);

    expect(screen.getByRole('heading', { name: 'Studio-Alpha' })).toBeInTheDocument();
    // StatusChip + disabled Building… power button both show Building…
    expect(screen.getAllByText('Building…').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('button', { name: 'Building…' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /^Start$/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reboot' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeDisabled();
  });

  it('renders Installing… state (running + setupComplete:false): Installing… chip and enabled View Install button', () => {
    const vm = makeVm({ status: 'running', setupComplete: false });
    setupVmQuery(vm);

    renderWithStore(<DesktopDetailStudio vmId={vm.id} />);

    expect(screen.getByText('Installing…')).toBeInTheDocument();
    const viewInstallBtn = screen.getByRole('button', { name: 'View Install' });
    expect(viewInstallBtn).toBeEnabled();
    expect(screen.queryByRole('button', { name: /^Start$/ })).toBeNull();

    fireEvent.click(viewInstallBtn);
    expect(mocks.openConsole).toHaveBeenCalledWith(vm, 'infinigpu://10.0.0.5:5900');

    expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reboot' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeDisabled();
  });

  it('renders Running state (running + setupComplete:true): Running chip, Connect (InfiniGPU), and active Pause/Reboot/Stop controls', async () => {
    const vm = makeVm({ status: 'running', setupComplete: true });
    const powerOffMock = vi.fn().mockResolvedValue({ data: { powerOff: { success: true } } });
    mocks.mutationOverrides.powerOff = powerOffMock;
    setupVmQuery(vm);

    renderWithStore(<DesktopDetailStudio vmId={vm.id} />);

    expect(screen.getByText('Running')).toBeInTheDocument();
    const connectBtn = screen.getByRole('button', { name: 'Connect (InfiniGPU)' });
    expect(connectBtn).toBeEnabled();
    fireEvent.click(connectBtn);
    expect(mocks.openConsole).toHaveBeenCalledWith(vm, 'infinigpu://10.0.0.5:5900');

    const pauseBtn = screen.getByRole('button', { name: 'Pause' });
    const rebootBtn = screen.getByRole('button', { name: 'Reboot' });
    const stopBtn = screen.getByRole('button', { name: 'Stop' });
    expect(pauseBtn).toBeEnabled();
    expect(rebootBtn).toBeEnabled();
    expect(stopBtn).toBeEnabled();

    fireEvent.click(pauseBtn);
    await waitFor(() => {
      expect(mocks.pauseVmHandler).toHaveBeenCalledWith({ id: vm.id });
    });

    fireEvent.click(rebootBtn);
    await waitFor(() => {
      expect(mocks.restartMachine).toHaveBeenCalledWith({ variables: { id: vm.id } });
    });

    fireEvent.click(stopBtn);
    await waitFor(() => {
      expect(powerOffMock).toHaveBeenCalledWith({ variables: { id: vm.id } });
    });
  });

  it('renders Paused state with Resume button and Off state with Start button', async () => {
    const powerOnMock = vi.fn().mockResolvedValue({ data: { powerOn: { success: true } } });
    mocks.mutationOverrides.powerOn = powerOnMock;

    const pausedVm = makeVm({ status: 'paused', setupComplete: true });
    setupVmQuery(pausedVm);

    const { unmount } = renderWithStore(<DesktopDetailStudio vmId={pausedVm.id} />);
    expect(screen.getByText('Paused')).toBeInTheDocument();
    const resumeBtn = screen.getByRole('button', { name: 'Resume' });
    expect(resumeBtn).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeEnabled();

    fireEvent.click(resumeBtn);
    await waitFor(() => {
      expect(powerOnMock).toHaveBeenCalledWith({ variables: { id: pausedVm.id } });
    });
    unmount();

    // Off state
    powerOnMock.mockClear();
    const offVm = makeVm({ status: 'off', setupComplete: true });
    setupVmQuery(offVm);

    renderWithStore(<DesktopDetailStudio vmId={offVm.id} />);
    expect(screen.getByText('Off')).toBeInTheDocument();
    const startBtn = screen.getByRole('button', { name: /^Start$/ });
    expect(startBtn).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Pause' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Reboot' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Stop' })).toBeDisabled();

    fireEvent.click(startBtn);
    await waitFor(() => {
      expect(powerOnMock).toHaveBeenCalledWith({ variables: { id: offVm.id } });
    });
  });

  it('renders Error state with lastError failure banner', () => {
    const errVm = makeVm({
      status: 'error',
      setupComplete: false,
      configuration: {
        lastError: 'Hyperion failed to allocate 16 GB guest memory',
      },
    });
    setupVmQuery(errVm);

    renderWithStore(<DesktopDetailStudio vmId={errVm.id} />);

    expect(screen.getByText('Error')).toBeInTheDocument();
    expect(screen.getByText('Installation failed')).toBeInTheDocument();
    expect(screen.getByText('Hyperion failed to allocate 16 GB guest memory')).toBeInTheDocument();
  });

  it('supports inline desktop rename: edit, cancel, and save mutation', async () => {
    const vm = makeVm({ status: 'running', setupComplete: true });
    const refetchVm = setupVmQuery(vm);

    renderWithStore(<DesktopDetailStudio vmId={vm.id} />);

    // Open inline rename input and cancel via Cancel button
    fireEvent.click(screen.getByRole('button', { name: 'Rename desktop' }));
    const renameInput = screen.getByRole('textbox', { name: 'Desktop name' });
    expect(renameInput).toHaveValue('Studio-Alpha');

    fireEvent.change(renameInput, { target: { value: 'Aborted-Name' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel rename' }));
    expect(screen.queryByRole('textbox', { name: 'Desktop name' })).toBeNull();
    expect(mocks.updateMachineName).not.toHaveBeenCalled();

    // Open again, edit, and submit Save
    fireEvent.click(screen.getByRole('button', { name: 'Rename desktop' }));
    const input2 = screen.getByRole('textbox', { name: 'Desktop name' });
    fireEvent.change(input2, { target: { value: 'Studio-Beta' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(mocks.updateMachineName).toHaveBeenCalledWith({
        variables: { input: { id: vm.id, name: 'Studio-Beta' } },
      });
    });
    expect(mocks.toast.success).toHaveBeenCalledWith('Renamed desktop to "Studio-Beta"');
    expect(refetchVm).toHaveBeenCalled();
  });

  it('hides inline rename button for non-admin users', () => {
    const vm = makeVm({ status: 'running', setupComplete: true });
    setupVmQuery(vm);

    renderWithStore(<DesktopDetailStudio vmId={vm.id} />, {
      authUser: { id: 'user-1', role: 'USER', email: 'sofia@infinibay.io' },
    });

    expect(screen.queryByRole('button', { name: 'Rename desktop' })).toBeNull();
  });

  it('navigates across all studio tabs (Overview, Hardware & GPU, Console, Recovery, Apps & Tweaks, Firewall, Logs & Domain, Diagnostics)', async () => {
    const vm = makeVm({ status: 'running', setupComplete: true });
    setupVmQuery(vm);

    renderWithStore(<DesktopDetailStudio vmId={vm.id} />);

    // Default tab: Overview
    expect(screen.getByTestId('studio-tab-overview')).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Workstation studio navigation' });

    // Hardware & GPU (renders real DesktopHardwareSection)
    fireEvent.click(within(nav).getByRole('button', { name: /Hardware & GPU/i }));
    expect(await screen.findByText('Hardware & Elastic GPU Studio')).toBeInTheDocument();

    // Console
    fireEvent.click(within(nav).getByRole('button', { name: /^Console$/i }));
    expect(await screen.findByTestId('studio-tab-console')).toBeInTheDocument();

    // Recovery (Undo & Backups)
    fireEvent.click(within(nav).getByRole('button', { name: /Undo & Backups/i }));
    expect(await screen.findByTestId('studio-tab-recovery')).toBeInTheDocument();

    // Apps & Tweaks
    fireEvent.click(within(nav).getByRole('button', { name: /Apps & Tweaks/i }));
    expect(await screen.findByTestId('studio-tab-tweaks')).toBeInTheDocument();

    // Firewall
    fireEvent.click(within(nav).getByRole('button', { name: /^Firewall$/i }));
    expect(await screen.findByTestId('studio-tab-firewall')).toBeInTheDocument();

    // Logs & Domain
    fireEvent.click(within(nav).getByRole('button', { name: /Logs & Domain/i }));
    expect(await screen.findByTestId('studio-tab-logs')).toBeInTheDocument();

    // Diagnostics
    fireEvent.click(within(nav).getByRole('button', { name: /^Diagnostics$/i }));
    expect(await screen.findByTestId('studio-tab-diagnostics')).toBeInTheDocument();

    // Return to Overview
    fireEvent.click(within(nav).getByRole('button', { name: /^Overview$/i }));
    expect(screen.getByTestId('studio-tab-overview')).toBeInTheDocument();
  });

  it('subscribes to WebSocket resource events for vms, nodes (useRealtimeRefetch), and migrations, and unsubscribes on unmount', async () => {
    vi.useFakeTimers();
    try {
      const vm = makeVm({ status: 'running', setupComplete: true });
      const refetchVm = setupVmQuery(vm);

      const { unmount } = renderWithStore(<DesktopDetailStudio vmId={vm.id} />);

      const vmsSub = mocks.socketSubscriptions.find((s) => s.resource === 'vms');
      const nodesSub = mocks.socketSubscriptions.find((s) => s.resource === 'nodes');
      const migrationsSub = mocks.socketSubscriptions.find((s) => s.resource === 'migrations');

      expect(vmsSub).toBeDefined();
      expect(vmsSub.actions).toEqual(
        expect.arrayContaining(['create', 'update', 'delete', 'power_on', 'power_off', 'suspend', 'status_changed']),
      );
      expect(nodesSub).toBeDefined();
      expect(nodesSub.actions).toEqual(['update', 'delete']);
      expect(migrationsSub).toBeDefined();
      expect(migrationsSub.actions).toEqual(['completed', 'failed']);

      // Unrelated VM event must be ignored
      act(() => {
        vmsSub.handler('update', { data: { id: 'other-vm-999' } });
        vi.advanceTimersByTime(500);
      });
      expect(refetchVm).not.toHaveBeenCalled();

      // Matching VM event triggers debounced refetch after 400ms
      act(() => {
        vmsSub.handler('status_changed', { data: { id: vm.id } });
        vi.advanceTimersByTime(450);
      });
      expect(refetchVm).toHaveBeenCalledTimes(1);

      // Node update event triggers useRealtimeRefetch('nodes', refetchNodes)
      act(() => {
        nodesSub.handler('update', { data: { id: 'node-1' } });
      });
      expect(mocks.refetchNodes).toHaveBeenCalledTimes(1);

      // Migration completed for this VM reloads VM and nodes
      act(() => {
        migrationsSub.handler('completed', { data: { vmId: vm.id } });
      });
      expect(refetchVm).toHaveBeenCalledTimes(2);
      expect(mocks.refetchNodes).toHaveBeenCalledTimes(2);

      // Cleanup on unmount invokes all unsubscribe callbacks
      unmount();
      expect(vmsSub.unsub).toHaveBeenCalled();
      expect(nodesSub.unsub).toHaveBeenCalled();
      expect(migrationsSub.unsub).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });
});

// ============================================================================
// 3. DesktopHardwareSection
// ============================================================================
describe('DesktopHardwareSection', () => {
  beforeEach(() => {
    resetAllMocks();
    mocks.queryOverrides.DesktopHardwareGpuPool = {
      data: {
        gpuPoolTelemetry: {
          enabled: true,
          totalVramMb: 24576,
          totalUsableVramMb: 22528,
          gpus: [{ model: 'RTX 4090', vramTotalMb: 24576 }],
        },
      },
      loading: false,
    };
  });

  it('CRITICAL VRAM SLIDER CHECK: Elastic VRAM burst ceiling keeps fixed min="1024" when floor changes and always clamps >= hwVramMinMb', () => {
    const vm = makeVm({
      cpuCores: 4,
      ramGB: 8,
      configuration: {
        gpuMode: 'shared',
        graphicProtocol: 'infinigpu',
        gpuVramMinMb: 2048,
        gpuVramMaxMb: 8192,
      },
    });
    const onDirtyChange = vi.fn();

    render(
      <DesktopHardwareSection
        vm={vm}
        isRunning={true}
        isAdmin={true}
        diskGB={120}
        onDirtyChange={onDirtyChange}
      />,
    );

    const floorSlider = screen.getByLabelText('Guaranteed VRAM floor');
    const ceilingSlider = screen.getByLabelText('Elastic VRAM burst ceiling');

    // Initial state: floor=2048 (2 GB), ceiling=8192 (8 GB), fixed min="1024"
    expect(floorSlider).toHaveAttribute('min', '1024');
    expect(ceilingSlider).toHaveAttribute('min', '1024');
    expect(floorSlider).toHaveValue('2048');
    expect(ceilingSlider).toHaveValue('8192');

    // Raise Guaranteed VRAM floor from 2048 MB (2 GB) to 10240 MB (10 GB):
    // - floor becomes 10240
    // - ceiling auto-bumps to 10240 (never < floor)
    // - ceiling slider STILL has fixed min="1024"
    fireEvent.change(floorSlider, { target: { value: '10240' } });
    expect(floorSlider).toHaveValue('10240');
    expect(ceilingSlider).toHaveValue('10240');
    expect(ceilingSlider).toHaveAttribute('min', '1024');
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);

    // Drag Elastic VRAM burst ceiling below floor (to 4096): clamps to hwVramMinMb (10240)
    fireEvent.change(ceilingSlider, { target: { value: '4096' } });
    expect(ceilingSlider).toHaveValue('10240');
    expect(ceilingSlider).toHaveAttribute('min', '1024');

    // Raise ceiling to 16384 (16 GB), then try dragging to 2048 -> clamps back to 10240
    fireEvent.change(ceilingSlider, { target: { value: '16384' } });
    expect(ceilingSlider).toHaveValue('16384');
    fireEvent.change(ceilingSlider, { target: { value: '2048' } });
    expect(ceilingSlider).toHaveValue('10240');
    expect(ceilingSlider).toHaveAttribute('min', '1024');
  });

  it('saves CPU/RAM + Elastic VRAM changes via mutations, supports Reset, and detaches VFIO GPU mode cleanly', async () => {
    const updateGpuVramMock = vi.fn().mockResolvedValue({ data: { updateMachineGpuVram: { id: 'vm-studio-1' } } });
    mocks.mutationOverrides.UpdateMachineGpuVramStudio = updateGpuVramMock;

    const onHardwareSaved = vi.fn().mockResolvedValue(undefined);
    const vm = makeVm({
      cpuCores: 4,
      ramGB: 8,
      configuration: {
        gpuMode: 'shared',
        graphicProtocol: 'infinigpu',
        gpuVramMinMb: 2048,
        gpuVramMaxMb: 8192,
      },
    });

    const { unmount } = render(
      <DesktopHardwareSection
        vm={vm}
        isRunning={true}
        isAdmin={true}
        diskGB={120}
        onHardwareSaved={onHardwareSaved}
      />,
    );

    const applyBtn = screen.getByRole('button', { name: 'Apply Hardware Changes' });
    expect(applyBtn).toBeDisabled();

    // Update CPU, RAM, and VRAM ceiling
    fireEvent.click(screen.getByRole('button', { name: '8c' }));
    fireEvent.click(screen.getByRole('button', { name: '16G' }));
    fireEvent.change(screen.getByLabelText('Elastic VRAM burst ceiling'), {
      target: { value: '12288' },
    });

    expect(applyBtn).toBeEnabled();

    // Verify Reset reverts state cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(screen.getByLabelText('Exact vCPU cores')).toHaveValue(4);
    expect(screen.getByLabelText('Exact RAM in GB')).toHaveValue(8);
    expect(screen.getByLabelText('Elastic VRAM burst ceiling')).toHaveValue('8192');
    expect(applyBtn).toBeDisabled();

    // Re-apply changes and click Apply Hardware Changes
    fireEvent.click(screen.getByRole('button', { name: '12c' }));
    fireEvent.click(screen.getByRole('button', { name: '32G' }));
    fireEvent.change(screen.getByLabelText('Guaranteed VRAM floor'), {
      target: { value: '4096' },
    });
    fireEvent.change(screen.getByLabelText('Elastic VRAM burst ceiling'), {
      target: { value: '14336' },
    });

    fireEvent.click(applyBtn);

    await waitFor(() => {
      expect(mocks.updateMachineHardware).toHaveBeenCalledWith({
        variables: {
          input: { id: 'vm-studio-1', cpuCores: 12, ramGB: 32 },
        },
      });
      expect(updateGpuVramMock).toHaveBeenCalledWith({
        variables: {
          machineId: 'vm-studio-1',
          gpuVramMinMb: 4096,
          gpuVramMaxMb: 14336,
        },
      });
      expect(mocks.toast.success).toHaveBeenCalledWith(
        'Hardware configuration updated',
        expect.any(Object),
      );
      expect(onHardwareSaved).toHaveBeenCalledTimes(1);
    });
    unmount();

    // Dedicated VFIO GPU -> toggle to No GPU detaches PCI GPU
    mocks.updateMachineHardware.mockClear();
    const vfioVm = makeVm({
      id: 'vm-vfio-1',
      cpuCores: 8,
      ramGB: 16,
      gpuPciAddress: '0000:01:00.0',
      configuration: {
        gpuMode: 'vfio',
        graphicProtocol: 'spice',
        graphic: 'spice://10.0.0.5:5901',
      },
    });

    render(
      <DesktopHardwareSection
        vm={vfioVm}
        isRunning={false}
        isAdmin={true}
        diskGB={120}
        onHardwareSaved={onHardwareSaved}
      />,
    );

    expect(screen.getByText(/Dedicated PCI passthrough GPU attached at/i)).toBeInTheDocument();
    const noGpuBtn = screen.getByRole('button', { name: 'No GPU' });
    expect(noGpuBtn).toBeEnabled();
    fireEvent.click(noGpuBtn);
    expect(screen.getByText(/virtual CPU graphics without GPU acceleration/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Apply Hardware Changes' }));
    await waitFor(() => {
      expect(mocks.updateMachineHardware).toHaveBeenCalledWith({
        variables: {
          input: { id: 'vm-vfio-1', gpuPciAddress: null },
        },
      });
    });
  });

  it('applies VRAM-only changes live without calling updateHardware, and surfaces error toast on failure', async () => {
    const updateGpuVramMock = vi
      .fn()
      .mockResolvedValueOnce({ data: { updateMachineGpuVram: { id: 'vm-studio-1' } } })
      .mockRejectedValueOnce(new Error('GPU pool overcommitted'));
    mocks.mutationOverrides.UpdateMachineGpuVramStudio = updateGpuVramMock;

    const vm = makeVm({
      cpuCores: 4,
      ramGB: 8,
      configuration: {
        gpuMode: 'shared',
        graphicProtocol: 'infinigpu',
        gpuVramMinMb: 2048,
        gpuVramMaxMb: 8192,
      },
    });

    render(
      <DesktopHardwareSection
        vm={vm}
        isRunning={true}
        isAdmin={true}
        diskGB={120}
      />,
    );

    // Running VM disables disk resize input
    expect(screen.getByLabelText('Exact Disk size in GB')).toBeDisabled();
    expect(screen.getByText('Requires desktop Off')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Elastic VRAM burst ceiling'), {
      target: { value: '10240' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply Hardware Changes' }));

    await waitFor(() => {
      expect(updateGpuVramMock).toHaveBeenCalledTimes(1);
      expect(mocks.updateMachineHardware).not.toHaveBeenCalled();
      expect(mocks.toast.success).toHaveBeenCalledWith(
        'Hardware configuration updated',
        expect.objectContaining({
          description: expect.stringMatching(/applied live without restarting/i),
        }),
      );
    });

    // Second save rejects -> toast.error
    fireEvent.change(screen.getByLabelText('Elastic VRAM burst ceiling'), {
      target: { value: '12288' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply Hardware Changes' }));

    await waitFor(() => {
      expect(mocks.toast.error).toHaveBeenCalledWith(
        'Hardware update failed',
        expect.objectContaining({
          description: 'GPU pool overcommitted',
        }),
      );
    });
  });

  it('disables all hardware inputs, sliders, GPU mode buttons, and Save button for non-admin users', () => {
    const vm = makeVm({
      cpuCores: 4,
      ramGB: 8,
      configuration: {
        gpuMode: 'shared',
        graphicProtocol: 'infinigpu',
        gpuVramMinMb: 2048,
        gpuVramMaxMb: 8192,
      },
    });

    render(
      <DesktopHardwareSection
        vm={vm}
        isRunning={false}
        isAdmin={false}
        diskGB={120}
      />,
    );

    expect(screen.getByLabelText('Exact vCPU cores')).toBeDisabled();
    expect(screen.getByLabelText('Exact RAM in GB')).toBeDisabled();
    expect(screen.getByLabelText('Exact Disk size in GB')).toBeDisabled();
    expect(screen.getByLabelText('Guaranteed VRAM floor')).toBeDisabled();
    expect(screen.getByLabelText('Elastic VRAM burst ceiling')).toBeDisabled();
    expect(screen.getByRole('button', { name: '8c' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '16G' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'InfiniGPU Shared' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Dedicated GPU' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'No GPU' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Apply Hardware Changes' })).toBeDisabled();
  });
});
