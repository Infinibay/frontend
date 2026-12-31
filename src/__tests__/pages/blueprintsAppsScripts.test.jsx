import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

// ── Shared mocks (hoisted by Vitest) ─────────────────────────────────────────
const {
  routerPushMock,
  routerReplaceMock,
  mockPathname,
  apolloQueryMock,
  apolloMutateMock,
  useScriptsQueryMock,
  useDeleteScriptMutationMock,
  useExecuteScriptMutationMock,
  useScheduleScriptMutationMock,
  sonnerToastMock,
} = vi.hoisted(() => {
  const toastFn = vi.fn(() => 'toast-id');
  toastFn.success = vi.fn(() => 'toast-id');
  toastFn.error = vi.fn(() => 'toast-id');
  toastFn.warning = vi.fn(() => 'toast-id');
  toastFn.info = vi.fn(() => 'toast-id');
  toastFn.dismiss = vi.fn();

  return {
    routerPushMock: vi.fn(),
    routerReplaceMock: vi.fn(),
    mockPathname: { current: '/blueprints' },
    apolloQueryMock: vi.fn(),
    apolloMutateMock: vi.fn(),
    useScriptsQueryMock: vi.fn(),
    useDeleteScriptMutationMock: vi.fn(),
    useExecuteScriptMutationMock: vi.fn(),
    useScheduleScriptMutationMock: vi.fn(),
    sonnerToastMock: toastFn,
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: routerPushMock,
    replace: routerReplaceMock,
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => mockPathname.current,
}));

vi.mock('sonner', () => ({
  toast: sonnerToastMock,
}));

vi.mock('@/apollo-client', () => ({
  default: {
    query: (...args) => apolloQueryMock(...args),
    mutate: (...args) => apolloMutateMock(...args),
  },
}));

vi.mock('@/gql/hooks', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useScriptsQuery: (...args) => useScriptsQueryMock(...args),
    useDeleteScriptMutation: (...args) => useDeleteScriptMutationMock(...args),
    useExecuteScriptMutation: (...args) => useExecuteScriptMutationMock(...args),
    useScheduleScriptMutation: (...args) => useScheduleScriptMutationMock(...args),
  };
});

vi.mock('@monaco-editor/react', () => ({
  default: ({ value, onChange }) => (
    <textarea
      data-testid="monaco-yaml-editor"
      aria-label="Blueprint YAML editor"
      value={value || ''}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
  loader: {
    config: vi.fn(),
  },
}));

import { HeaderActionProvider } from '@/contexts/HeaderActionContext';
import { HelpProvider } from '@/contexts/HelpProvider';
import headerReducer from '@/state/slices/header';
import templatesReducer from '@/state/slices/templates';
import templateCategoriesReducer from '@/state/slices/templateCategories';
import applicationsReducer from '@/state/slices/applications';
import vmsReducer from '@/state/slices/vms';

import BlueprintsPage from '@/app/blueprints/page';
import ApplicationsPage from '@/app/applications/page';
import ScriptsPage from '@/app/scripts/page';

// ── jsdom polyfills for Harbor overlays / Framer Motion ──────────────────────
if (typeof window !== 'undefined') {
  if (!window.matchMedia) {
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
  if (!window.ResizeObserver) {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
}

// ── Store & render helpers ───────────────────────────────────────────────────
function makeSliceState(items = [], overrides = {}) {
  return {
    items,
    lastUpdated: Date.now(),
    loading: { fetch: false, create: false, update: false, destroy: false, delete: false, fetchOne: false },
    error: { fetch: null, create: null, update: null, destroy: null, delete: null, fetchOne: null },
    ...overrides,
  };
}

function createTestStore(preloaded = {}) {
  return configureStore({
    reducer: {
      header: headerReducer,
      templates: templatesReducer,
      templateCategories: templateCategoriesReducer,
      applications: applicationsReducer,
      vms: vmsReducer,
    },
    preloadedState: {
      templates: makeSliceState([], preloaded.templates),
      templateCategories: makeSliceState([], preloaded.templateCategories),
      applications: {
        ...makeSliceState([], preloaded.applications),
        selectedApplication: null,
      },
      vms: {
        items: [],
        lastUpdated: Date.now(),
        loading: { fetch: false },
        error: { fetch: null },
        ...(preloaded.vms || {}),
      },
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ serializableCheck: false, immutableCheck: false }),
  });
}

function renderWithProviders(ui, { store = createTestStore() } = {}) {
  const result = render(
    <Provider store={store}>
      <HeaderActionProvider>
        <HelpProvider>{ui}</HelpProvider>
      </HeaderActionProvider>
    </Provider>,
  );
  return { ...result, store };
}

// ── Fixtures ─────────────────────────────────────────────────────────────────
const SAMPLE_CATEGORIES = [
  {
    id: 'cat-eng',
    name: 'Engineering',
    description: 'High-compute machine templates for developers',
  },
  {
    id: 'cat-empty',
    name: 'QA Sandbox',
    description: 'Temporary testing recipes',
  },
];

const SAMPLE_APPS = [
  {
    id: 'app-vscode',
    name: 'Visual Studio Code',
    description: 'Lightweight code editor with extensions',
    os: ['windows', 'ubuntu', 'fedora'],
    installCommand: JSON.stringify({
      windows: 'winget install Microsoft.VisualStudioCode -e --silent',
      ubuntu: 'sudo apt-get install -y code',
      fedora: 'sudo dnf install -y code',
    }),
    parameters: { EXTENSIONS: 'ms-python.python', TELEMETRY: 'off' },
  },
  {
    id: 'app-chrome',
    name: 'Google Chrome',
    description: 'Fast enterprise web browser',
    os: ['windows11', 'ubuntu'],
    installCommand: JSON.stringify({
      windows: 'winget install Google.Chrome -e --silent',
      ubuntu: 'sudo apt-get install -y google-chrome-stable',
    }),
    parameters: {},
  },
  {
    id: 'app-blender',
    name: 'Blender Studio',
    description: '',
    os: ['fedora'],
    installCommand: JSON.stringify({
      fedora: 'sudo dnf install -y blender',
    }),
    parameters: {},
  },
];

const SAMPLE_BLUEPRINTS = [
  {
    id: 'bp-cad',
    name: '3D CAD Workstation',
    description: 'GPU-accelerated Windows 11 desktop for Blender & CAD',
    categoryId: 'cat-eng',
    osType: 'windows11',
    cores: 12,
    ram: 32,
    storage: 250,
    gpuEnabled: true,
    gpuMode: 'shared',
    gpuVramMinMb: 4096,
    gpuVramMaxMb: 12288,
    status: 'active',
    totalMachines: 3,
    estimatedBootSec: 11,
    goldenImage: { id: 'gi-1', status: 'published' },
    applications: [
      { applicationId: 'app-vscode' },
      { applicationId: 'app-chrome' },
      { applicationId: 'app-blender', name: 'Blender 4.2' },
      { applicationId: 'app-extra', name: 'Git LFS' },
      { applicationId: 'app-extra2', name: 'Docker Desktop' },
    ],
    scripts: [{ scriptId: 'sc-win-tweak' }],
  },
  {
    id: 'bp-ubuntu-dev',
    name: 'Ubuntu Dev Box',
    description: 'Clean Linux desktop for backend services',
    categoryId: 'cat-eng',
    osType: 'ubuntu',
    cores: 8,
    ram: 16,
    storage: 120,
    gpuEnabled: false,
    gpuMode: 'none',
    status: 'draft',
    totalMachines: 0,
    applications: [],
    scripts: [],
  },
  {
    id: 'bp-orphan',
    name: 'VFIO Render Node',
    description: 'Dedicated GPU passthrough node',
    categoryId: 'cat-missing',
    osType: 'fedora',
    cores: 16,
    ram: 64,
    storage: 500,
    gpuEnabled: true,
    gpuMode: 'vfio',
    status: 'active',
    totalMachines: 0,
    applications: [{ applicationId: 'app-blender' }],
    scripts: [],
  },
];

const SAMPLE_SCRIPTS = [
  {
    id: 'sc-win-tweak',
    name: 'Disable Windows Telemetry',
    fileName: 'golden-image/windows-disable-telemetry.ps1',
    description: 'Turns off diagnostic telemetry on Windows desktops',
    category: 'privacy',
    os: ['windows'],
    tags: ['tweak', 'privacy'],
    isSystem: true,
  },
  {
    id: 'sc-ubuntu-snap',
    name: 'Remove Ubuntu Snap Bloat',
    fileName: 'golden-image/ubuntu-remove-snap-bloat.sh',
    description: '',
    category: 'performance',
    os: ['linux'],
    tags: ['tweak', 'ubuntu', 'snap'],
    isSystem: true,
  },
  {
    id: 'sc-fedora-tracker',
    name: 'Disable Fedora Tracker',
    fileName: 'golden-image/fedora-remove-tracker.sh',
    description: 'Stops tracker3 indexing',
    category: 'performance',
    os: ['linux'],
    tags: ['tweak', 'fedora'],
    isSystem: true,
  },
  {
    id: 'sc-custom-maint',
    name: 'Nightly Disk Cleanup',
    fileName: 'custom/disk-cleanup.sh',
    description: 'Prunes temporary caches across Windows and Linux',
    category: 'maintenance',
    os: ['windows', 'linux'],
    tags: ['cleanup', 'disk'],
    isSystem: false,
  },
  {
    id: 'sc-custom-sec',
    name: 'Audit SSH Keys',
    fileName: 'custom/audit-ssh.sh',
    description: 'Checks authorized_keys on Linux desktops',
    category: 'security',
    os: ['linux'],
    tags: ['ssh', 'audit'],
    isSystem: false,
  },
  {
    id: 'sc-placeholder',
    name: 'Linux Disk Encryption Notice',
    fileName: 'golden-image/linux-disk-encryption-notice.sh',
    description: 'Coming soon placeholder',
    category: 'security',
    os: ['linux'],
    tags: ['placeholder'],
    isSystem: true,
  },
];

const SAMPLE_VMS = [
  {
    id: 'vm-win-ready',
    name: 'Win11-Artist-01',
    status: 'running',
    configuration: { os: 'WINDOWS11', setupComplete: true },
  },
  {
    id: 'vm-win-stopped',
    name: 'Win11-Artist-02',
    status: 'off',
    configuration: { os: 'WINDOWS11', setupComplete: true },
  },
  {
    id: 'vm-ubuntu-ready',
    name: 'Ubuntu-Dev-01',
    status: 'running',
    configuration: { os: 'UBUNTU', setupComplete: true },
  },
  {
    id: 'vm-fedora-installing',
    name: 'Fedora-Lab-01',
    status: 'running',
    configuration: { os: 'FEDORA', setupComplete: false },
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  apolloQueryMock.mockReset();
  apolloMutateMock.mockReset();
  useScriptsQueryMock.mockReset();
  useDeleteScriptMutationMock.mockReset();
  useExecuteScriptMutationMock.mockReset();
  useScheduleScriptMutationMock.mockReset();
  window.localStorage.clear();
  mockPathname.current = '/blueprints';

  apolloQueryMock.mockResolvedValue({
    data: {
      machineTemplates: SAMPLE_BLUEPRINTS,
      machineTemplateCategories: SAMPLE_CATEGORIES,
      applications: SAMPLE_APPS,
      machines: SAMPLE_VMS,
    },
  });
  apolloMutateMock.mockResolvedValue({ data: {} });

  useScriptsQueryMock.mockReturnValue({
    data: { scripts: SAMPLE_SCRIPTS },
    loading: false,
    error: null,
    refetch: vi.fn().mockResolvedValue({ data: { scripts: SAMPLE_SCRIPTS } }),
  });
  useDeleteScriptMutationMock.mockReturnValue([
    vi.fn().mockResolvedValue({ data: { deleteScript: { success: true } } }),
    { loading: false },
  ]);
  useExecuteScriptMutationMock.mockReturnValue([
    vi.fn().mockResolvedValue({ data: { executeScript: { success: true } } }),
    { loading: false },
  ]);
  useScheduleScriptMutationMock.mockReturnValue([
    vi.fn().mockResolvedValue({ data: { scheduleScript: { success: true } } }),
    { loading: false },
  ]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

// =============================================================================
// 1. BLUEPRINTS PAGE
// =============================================================================
describe('BlueprintsPage (src/app/blueprints/page.jsx)', () => {
  it('renders category sections, uncategorized blueprints, OS labels, compute/GPU specs, app chips, and header count', () => {
    const store = createTestStore({
      templates: { items: SAMPLE_BLUEPRINTS },
      templateCategories: { items: SAMPLE_CATEGORIES },
      applications: { items: SAMPLE_APPS },
    });

    renderWithProviders(<BlueprintsPage />, { store });

    // Page header & summary count
    expect(screen.getByRole('heading', { name: 'Blueprints' })).toBeInTheDocument();
    expect(screen.getByText(/3 blueprints · 2 categories · 1 in use/)).toBeInTheDocument();

    // Category sections (including "machine templates" -> "blueprints" normalization)
    expect(screen.getByRole('heading', { name: 'Engineering' })).toBeInTheDocument();
    expect(screen.getByText(/High-compute blueprints for developers/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'QA Sandbox' })).toBeInTheDocument();
    expect(screen.getByText('No blueprints in this category yet.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Uncategorized' })).toBeInTheDocument();

    // Blueprint 1: CAD Workstation (Windows 11, Baked, GPU shared, 3 in use, 5 apps -> 3 chips + "+2 more")
    expect(screen.getByText('3D CAD Workstation')).toBeInTheDocument();
    expect(screen.getByText('Windows 11 · Baked (~11s)')).toBeInTheDocument();
    expect(screen.getByText('3 in use')).toBeInTheDocument();
    expect(screen.getByText('12 vCPU')).toBeInTheDocument();
    expect(screen.getByText('32 GB RAM')).toBeInTheDocument();
    expect(screen.getByText('250 GB Disk')).toBeInTheDocument();
    expect(screen.getByText('InfiniGPU 4–12 GB')).toBeInTheDocument();
    expect(screen.getByText('Visual Studio Code')).toBeInTheDocument();
    expect(screen.getByText('Google Chrome')).toBeInTheDocument();
    expect(screen.getByText('Blender 4.2')).toBeInTheDocument();
    expect(screen.getByText('+2 more')).toBeInTheDocument();

    // Blueprint 2: Ubuntu Dev Box (Draft badge, Base OS only, 0 in use)
    expect(screen.getByText('Ubuntu Dev Box')).toBeInTheDocument();
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getByText('Ubuntu')).toBeInTheDocument();
    expect(screen.getByText('8 vCPU')).toBeInTheDocument();
    expect(screen.getByText('16 GB RAM')).toBeInTheDocument();
    expect(screen.getByText('120 GB Disk')).toBeInTheDocument();
    expect(screen.getByText('Base OS only')).toBeInTheDocument();

    // Blueprint 3: Orphan VFIO node
    expect(screen.getByText('VFIO Render Node')).toBeInTheDocument();
    expect(screen.getByText('InfiniGPU VFIO')).toBeInTheDocument();

    // Global header breadcrumbs registered in Redux
    expect(store.getState().header.breadcrumbs).toEqual([
      { label: 'Home', href: '/overview' },
      { label: 'Blueprints', isCurrent: true },
    ]);
  });

  it('renders loading spinner, empty state, and error alert with retry', async () => {
    // Loading state (0 items + loading.fetch=true)
    const loadingStore = createTestStore({
      templates: { items: [], loading: { fetch: true }, lastUpdated: Date.now() },
      templateCategories: { items: [], loading: { fetch: true }, lastUpdated: Date.now() },
      applications: { items: [], lastUpdated: Date.now() },
    });
    const { unmount } = renderWithProviders(<BlueprintsPage />, { store: loadingStore });
    expect(screen.getByText('Loading blueprints…')).toBeInTheDocument();
    unmount();

    // Empty state
    const emptyStore = createTestStore({
      templates: { items: [] },
      templateCategories: { items: [] },
      applications: { items: [] },
    });
    const { unmount: unmountEmpty } = renderWithProviders(<BlueprintsPage />, { store: emptyStore });
    expect(screen.getByText('No blueprints yet')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /New Category/i }).length).toBeGreaterThanOrEqual(2);
    unmountEmpty();

    // Error state + Retry button
    const errStore = createTestStore({
      templates: { items: [], error: { fetch: 'GraphQL timeout' } },
      templateCategories: { items: SAMPLE_CATEGORIES },
      applications: { items: [] },
    });
    renderWithProviders(<BlueprintsPage />, { store: errStore });
    expect(screen.getByText("Couldn't load blueprints")).toBeInTheDocument();
    expect(screen.getByText('GraphQL timeout')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    await waitFor(() => {
      expect(apolloQueryMock).toHaveBeenCalled();
    });
  });

  it('navigates to /desktops/new?blueprint=<id> on Deploy Desktop without opening the editor modal', () => {
    const store = createTestStore({
      templates: { items: SAMPLE_BLUEPRINTS },
      templateCategories: { items: SAMPLE_CATEGORIES },
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<BlueprintsPage />, { store });

    const deployButtons = screen.getAllByRole('button', { name: /^Deploy Desktop$/i });
    fireEvent.click(deployButtons[0]);

    expect(routerPushMock).toHaveBeenCalledTimes(1);
    expect(routerPushMock).toHaveBeenCalledWith('/desktops/new?blueprint=bp-cad');
    // Modal must NOT open due to stopPropagation on footer
    expect(screen.queryByText(/Blueprint — 3D CAD Workstation/)).not.toBeInTheDocument();
  });

  it('opens BlueprintEditorModal on New Blueprint, validates, filters apps/scripts, switches to YAML, and creates blueprint', async () => {
    const createdBlueprint = {
      id: 'bp-new-1',
      name: 'Design Studio Win11',
      description: 'Creative desktop',
      categoryId: 'cat-eng',
      osType: 'windows11',
      cores: 12,
      ram: 32,
      storage: 250,
      gpuEnabled: true,
      gpuMode: 'shared',
      gpuVramMinMb: 4096,
      gpuVramMaxMb: 8192,
      status: 'active',
      totalMachines: 0,
      applications: [{ applicationId: 'app-vscode' }],
      scripts: [],
    };
    apolloMutateMock.mockResolvedValueOnce({
      data: { createMachineTemplate: createdBlueprint },
    });
    apolloQueryMock.mockResolvedValue({
      data: {
        machineTemplates: [...SAMPLE_BLUEPRINTS, createdBlueprint],
        machineTemplateCategories: SAMPLE_CATEGORIES,
        applications: SAMPLE_APPS,
      },
    });

    const store = createTestStore({
      templates: { items: SAMPLE_BLUEPRINTS },
      templateCategories: { items: SAMPLE_CATEGORIES },
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<BlueprintsPage />, { store });

    // Click top-right "New Blueprint"
    const newButtons = screen.getAllByRole('button', { name: /^New Blueprint$/i });
    fireEvent.click(newButtons[0]);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'New Blueprint' })).toBeInTheDocument();

    // Validation failure when name is empty
    fireEvent.click(within(dialog).getByRole('button', { name: /Create Blueprint/i }));
    expect(within(dialog).getByText('Name is required')).toBeInTheDocument();
    expect(sonnerToastMock.error).toHaveBeenCalledWith('Name is required');

    // Fill name & description
    fireEvent.change(within(dialog).getByPlaceholderText(/3D CAD & Blender Workstation/i), {
      target: { value: 'Design Studio Win11' },
    });
    fireEvent.change(within(dialog).getByPlaceholderText(/Describe what kind of user/i), {
      target: { value: 'Creative desktop' },
    });

    // Switch to Hardware & GPU tab and pick "3D / GPU" preset
    fireEvent.click(within(dialog).getByRole('button', { name: /Hardware & GPU/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: '3D / GPU' }));
    expect(within(dialog).getByText(/12c · 32 GB RAM · 250 GB Disk/)).toBeInTheDocument();

    // Switch to Apps & Scripts tab, search & toggle an app, and toggle Selected only
    fireEvent.click(within(dialog).getByRole('button', { name: /Apps & Scripts/i }));
    const appSearch = within(dialog).getByPlaceholderText(/Search applications by name or category/i);
    fireEvent.change(appSearch, { target: { value: 'Visual Studio' } });

    const modalAppButton = within(dialog).getByRole('button', { name: /Visual Studio Code/i });
    fireEvent.click(modalAppButton);

    // Toggle "Selected only" and verify selected chip appears
    fireEvent.click(within(dialog).getByRole('button', { name: 'Selected only' }));
    expect(within(dialog).getByRole('button', { name: 'Remove Visual Studio Code' })).toBeInTheDocument();

    // Switch to YAML tab and verify Monaco mock renders synced YAML
    fireEvent.click(within(dialog).getByRole('button', { name: 'YAML' }));
    const yamlEditor = within(dialog).getByTestId('monaco-yaml-editor');
    expect(yamlEditor.value).toContain('Design Studio Win11');

    // Submit Create Blueprint
    fireEvent.click(within(dialog).getByRole('button', { name: /Create Blueprint/i }));

    await waitFor(() => {
      expect(sonnerToastMock.success).toHaveBeenCalledWith('Blueprint "Design Studio Win11" created');
    });
    expect(apolloMutateMock).toHaveBeenCalledTimes(1);
    expect(apolloMutateMock.mock.calls[0][0].variables.input).toMatchObject({
      name: 'Design Studio Win11',
      description: 'Creative desktop',
      cores: 12,
      ram: 32,
      storage: 250,
      gpuEnabled: true,
      gpuMode: 'shared',
      categoryId: 'cat-eng',
      applications: [{ applicationId: 'app-vscode' }],
    });
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'New Blueprint' })).not.toBeInTheDocument();
    });
  });

  it('edits an existing blueprint and enforces Delete Blueprint guard for in-use vs unused blueprints', async () => {
    const updatedBp = { ...SAMPLE_BLUEPRINTS[1], name: 'Ubuntu Dev Box v2' };
    apolloMutateMock.mockResolvedValueOnce({
      data: { updateMachineTemplate: updatedBp },
    });
    apolloMutateMock.mockResolvedValueOnce({
      data: { destroyMachineTemplate: true },
    });

    const store = createTestStore({
      templates: { items: SAMPLE_BLUEPRINTS },
      templateCategories: { items: SAMPLE_CATEGORIES },
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<BlueprintsPage />, { store });

    // 1. Open in-use blueprint ("3D CAD Workstation" has totalMachines = 3) -> Delete button disabled
    const editButtons = screen.getAllByRole('button', { name: /^View & Edit$/i });
    fireEvent.click(editButtons[0]);
    expect(screen.getByRole('heading', { name: 'Blueprint — 3D CAD Workstation' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Delete Blueprint/i })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    // 2. Open unused blueprint via card keyboard Enter ("Ubuntu Dev Box" has totalMachines = 0)
    const ubuntuHeading = screen.getByText('Ubuntu Dev Box');
    const ubuntuCard = ubuntuHeading.closest('[role="button"]');
    fireEvent.keyDown(ubuntuCard, { key: 'Enter' });
    expect(screen.getByRole('heading', { name: 'Blueprint — Ubuntu Dev Box' })).toBeInTheDocument();

    apolloQueryMock.mockResolvedValueOnce({
      data: { machineTemplates: [SAMPLE_BLUEPRINTS[0], updatedBp, SAMPLE_BLUEPRINTS[2]] },
    });
    const nameInput = screen.getByPlaceholderText(/3D CAD & Blender Workstation/i);
    fireEvent.change(nameInput, { target: { value: 'Ubuntu Dev Box v2' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Blueprint/i }));

    await waitFor(() => {
      expect(sonnerToastMock.success).toHaveBeenCalledWith('Blueprint "Ubuntu Dev Box v2" updated');
    });
    expect(apolloMutateMock).toHaveBeenCalledTimes(1);
    expect(apolloMutateMock.mock.calls[0][0].variables).toMatchObject({
      id: 'bp-ubuntu-dev',
      input: expect.objectContaining({ name: 'Ubuntu Dev Box v2' }),
    });

    // 3. Re-open unused blueprint -> click Delete Blueprint -> opens confirmation dialog -> confirm delete
    await waitFor(() => {
      expect(screen.getByText('Ubuntu Dev Box v2')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByText('Ubuntu Dev Box v2').closest('[role="button"]'));
    const deleteTrigger = screen.getByRole('button', { name: /Delete Blueprint/i });
    expect(deleteTrigger).not.toBeDisabled();
    fireEvent.click(deleteTrigger);

    // Confirmation modal is open
    const confirmHeading = screen.getByRole('heading', { name: 'Delete "Ubuntu Dev Box v2"?' });
    expect(confirmHeading).toBeInTheDocument();
    const confirmDialog = confirmHeading.closest('[role="dialog"]');

    // Confirm deletion
    apolloQueryMock.mockResolvedValueOnce({
      data: { machineTemplates: [SAMPLE_BLUEPRINTS[0], SAMPLE_BLUEPRINTS[2]] },
    });
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Delete Blueprint' }));

    await waitFor(() => {
      expect(sonnerToastMock.success).toHaveBeenCalledWith('Blueprint "Ubuntu Dev Box v2" deleted');
    });
    expect(apolloMutateMock).toHaveBeenCalledTimes(2);
    expect(apolloMutateMock.mock.calls[1][0].variables).toEqual({ id: 'bp-ubuntu-dev' });
    await waitFor(() => {
      expect(screen.queryByText('Ubuntu Dev Box v2')).not.toBeInTheDocument();
    });
  });

  it('refreshes templates and categories on Refresh click and opens category-scoped New Blueprint modal', async () => {
    const store = createTestStore({
      templates: { items: SAMPLE_BLUEPRINTS },
      templateCategories: { items: SAMPLE_CATEGORIES },
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<BlueprintsPage />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    await waitFor(() => {
      expect(apolloQueryMock).toHaveBeenCalledTimes(2);
    });

    // Click category-scoped "New Blueprint" inside empty QA Sandbox section -> pre-selects QA Sandbox
    const newButtons = screen.getAllByRole('button', { name: /^New Blueprint$/i });
    fireEvent.click(newButtons[newButtons.length - 1]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('button', { name: 'Category' })).toHaveTextContent('QA Sandbox');
  });

  it('creates, edits, and deletes an empty category (and disables delete on non-empty categories)', async () => {
    apolloMutateMock
      .mockResolvedValueOnce({
        data: {
          createMachineTemplateCategory: {
            id: 'cat-design',
            name: 'Design',
            description: 'Creative workflows',
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          updateMachineTemplateCategory: {
            id: 'cat-empty',
            name: 'QA Lab',
            description: 'Updated QA',
          },
        },
      })
      .mockResolvedValueOnce({
        data: { destroyMachineTemplateCategory: true },
      });

    const store = createTestStore({
      templates: { items: SAMPLE_BLUEPRINTS },
      templateCategories: { items: SAMPLE_CATEGORIES },
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<BlueprintsPage />, { store });

    // Non-empty category ("Engineering") has disabled delete button; empty ("QA Sandbox") has enabled delete button
    const deleteCategoryButtons = screen.getAllByRole('button', { name: 'Delete category' });
    expect(deleteCategoryButtons[0]).toBeDisabled();
    expect(deleteCategoryButtons[1]).not.toBeDisabled();

    // 1. Create Category
    fireEvent.click(screen.getByRole('button', { name: /New Category/i }));
    expect(screen.getByText("Group related templates so they're easier to find.")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/Production, Development, Testing/i), {
      target: { value: 'Design' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Design' })).toBeInTheDocument();
    });
    expect(sonnerToastMock.success).toHaveBeenCalledWith('Category "Design" created');

    // 2. Edit Category ("QA Sandbox" -> "QA Lab")
    const editCatButtons = screen.getAllByRole('button', { name: 'Edit category' });
    fireEvent.click(editCatButtons[1]);
    expect(screen.getByText('Edit category')).toBeInTheDocument();
    const editNameField = screen.getByDisplayValue('QA Sandbox');
    fireEvent.change(editNameField, { target: { value: 'QA Lab' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'QA Lab' })).toBeInTheDocument();
    });
    expect(sonnerToastMock.success).toHaveBeenCalledWith('Category updated');

    // 3. Delete empty category ("QA Lab")
    apolloQueryMock.mockResolvedValueOnce({
      data: {
        machineTemplateCategories: [
          SAMPLE_CATEGORIES[0],
          { id: 'cat-design', name: 'Design', description: 'Creative workflows' },
        ],
      },
    });
    const updatedDeleteCatButtons = screen.getAllByRole('button', { name: 'Delete category' });
    fireEvent.click(updatedDeleteCatButtons[1]);
    expect(screen.getByRole('heading', { name: 'Delete category "QA Lab"?' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete Category' }));

    await waitFor(() => {
      expect(sonnerToastMock.success).toHaveBeenCalledWith('Category "QA Lab" deleted');
    });
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'QA Lab' })).not.toBeInTheDocument();
    });
  });
});

// =============================================================================
// 2. APPLICATIONS PAGE
// =============================================================================
describe('ApplicationsPage (src/app/applications/page.js)', () => {
  beforeEach(() => {
    mockPathname.current = '/applications';
  });

  it('renders application cards, inferred categories, OS script counts, parameter badges, and header count', () => {
    const store = createTestStore({
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<ApplicationsPage />, { store });

    expect(screen.getByRole('heading', { name: 'Applications' })).toBeInTheDocument();
    expect(screen.getByText(/3 packages · 2 cross-OS/)).toBeInTheDocument();

    // Cards
    expect(screen.getByText('Visual Studio Code')).toBeInTheDocument();
    expect(screen.getByText('3 OS scripts')).toBeInTheDocument();
    expect(screen.getByText('2 params')).toBeInTheDocument();

    expect(screen.getByText('Google Chrome')).toBeInTheDocument();
    expect(screen.getByText('2 OS scripts')).toBeInTheDocument();

    expect(screen.getByText('Blender Studio')).toBeInTheDocument();
    expect(screen.getByText('1 OS script')).toBeInTheDocument();
    // Description fallback when description is empty
    expect(
      screen.getByText('Silent deployment package managed by Infinibay Agent.'),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Zero-input install')).toHaveLength(2);
  });

  it('filters by search query (name & inferred category) and OS pills, with filtered-empty Clear filters button', () => {
    const store = createTestStore({
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<ApplicationsPage />, { store });

    const searchInput = screen.getByPlaceholderText('Search apps by name or category…');

    // Search by inferred category "Browser" -> only Google Chrome
    fireEvent.change(searchInput, { target: { value: 'Browser' } });
    expect(screen.getByText('Google Chrome')).toBeInTheDocument();
    expect(screen.queryByText('Visual Studio Code')).not.toBeInTheDocument();
    expect(screen.queryByText('Blender Studio')).not.toBeInTheDocument();

    // Combine with OS filter "Fedora" -> 0 matches -> filtered-empty state
    fireEvent.click(screen.getByRole('button', { name: 'Fedora' }));
    expect(screen.getByText('No applications match your filters')).toBeInTheDocument();

    // Clear filters restores all 3 apps
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText('Visual Studio Code')).toBeInTheDocument();
    expect(screen.getByText('Google Chrome')).toBeInTheDocument();
    expect(screen.getByText('Blender Studio')).toBeInTheDocument();

    // OS filter "Windows" shows VS Code + Chrome (verifies windows11 -> windows normalization)
    fireEvent.click(screen.getByRole('button', { name: 'Windows' }));
    expect(screen.getByText('Visual Studio Code')).toBeInTheDocument();
    expect(screen.getByText('Google Chrome')).toBeInTheDocument();
    expect(screen.queryByText('Blender Studio')).not.toBeInTheDocument();
  });

  it('renders loading, empty catalog, and error states with retry', async () => {
    // Loading state
    const loadingStore = createTestStore({
      applications: { items: [], loading: { fetch: true }, lastUpdated: Date.now() },
    });
    const { unmount } = renderWithProviders(<ApplicationsPage />, { store: loadingStore });
    expect(screen.getByText('Loading applications…')).toBeInTheDocument();
    unmount();

    // Empty catalog state
    const emptyStore = createTestStore({
      applications: { items: [] },
    });
    const { unmount: unmountEmpty } = renderWithProviders(<ApplicationsPage />, {
      store: emptyStore,
    });
    expect(screen.getByText('No applications in catalog')).toBeInTheDocument();
    unmountEmpty();

    // Error state with Retry
    const errStore = createTestStore({
      applications: { items: SAMPLE_APPS, error: { fetch: 'Catalog service unavailable' } },
    });
    renderWithProviders(<ApplicationsPage />, { store: errStore });
    expect(screen.getByText("Couldn't load applications")).toBeInTheDocument();
    expect(screen.getByText('Catalog service unavailable')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    await waitFor(() => {
      expect(apolloQueryMock).toHaveBeenCalled();
    });
  });

  it('creates a new application via ApplicationEditorModal with per-OS scripts and template parameters', async () => {
    const createdApp = {
      id: 'app-cursor',
      name: 'Cursor IDE',
      description: 'AI code editor',
      os: ['windows', 'ubuntu', 'fedora'],
      installCommand: {
        windows: 'winget install Cursor.Cursor -e --silent',
        ubuntu: '#!/usr/bin/env bash\nset -euo pipefail\nsudo apt-get update && sudo apt-get install -y your-package\n',
        fedora: '#!/usr/bin/env bash\nset -euo pipefail\nsudo dnf install -y your-package\n',
      },
      parameters: { CHANNEL: 'stable' },
    };
    apolloMutateMock.mockResolvedValueOnce({
      data: { createApplication: createdApp },
    });
    apolloQueryMock.mockResolvedValueOnce({
      data: { applications: [...SAMPLE_APPS, createdApp] },
    });

    const store = createTestStore({
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<ApplicationsPage />, { store });

    fireEvent.click(screen.getByRole('button', { name: /New Application/i }));
    expect(screen.getByRole('heading', { name: 'New Application Package' })).toBeInTheDocument();

    // Empty name validation
    fireEvent.click(screen.getByRole('button', { name: /Create Application/i }));
    expect(sonnerToastMock.error).toHaveBeenCalledWith('Application name is required');

    // Fill name & description
    fireEvent.change(screen.getByPlaceholderText(/JetBrains Rider, Visual Studio Code/i), {
      target: { value: 'Cursor IDE' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Short summary shown in the App Catalog/i), {
      target: { value: 'AI code editor' },
    });

    // Enable Fedora OS target as well
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /Fedora.*Bash/i }));

    // Edit Windows script tab
    fireEvent.click(within(dialog).getByRole('button', { name: /Windows$/i }));
    fireEvent.change(within(dialog).getByLabelText('Windows install script'), {
      target: { value: 'winget install Cursor.Cursor -e --silent' },
    });

    // Add parameter
    fireEvent.click(within(dialog).getByRole('button', { name: /Add Parameter/i }));
    fireEvent.change(within(dialog).getByPlaceholderText('param_key'), {
      target: { value: 'CHANNEL' },
    });
    fireEvent.change(within(dialog).getByPlaceholderText('Default value'), {
      target: { value: 'stable' },
    });

    // Submit
    fireEvent.click(within(dialog).getByRole('button', { name: /Create Application/i }));

    await waitFor(() => {
      expect(sonnerToastMock.success).toHaveBeenCalledWith('Application "Cursor IDE" created');
    });
    expect(apolloMutateMock).toHaveBeenCalledTimes(1);
    expect(apolloMutateMock.mock.calls[0][0].variables.input).toMatchObject({
      name: 'Cursor IDE',
      description: 'AI code editor',
      os: ['windows', 'ubuntu', 'fedora'],
      parameters: { CHANNEL: 'stable' },
    });
  });

  it('opens edit modal on card/Edit click, updates app, and deletes via confirmation dialog', async () => {
    const updatedApp = {
      ...SAMPLE_APPS[0],
      description: 'Updated VS Code description',
    };
    apolloMutateMock
      .mockResolvedValueOnce({ data: { updateApplication: updatedApp } })
      .mockResolvedValueOnce({ data: { deleteApplication: true } });
    apolloQueryMock.mockResolvedValueOnce({
      data: { applications: [updatedApp, SAMPLE_APPS[1], SAMPLE_APPS[2]] },
    });

    const store = createTestStore({
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<ApplicationsPage />, { store });

    // Open Edit modal via Edit button
    const editButtons = screen.getAllByRole('button', { name: /^Edit$/i });
    fireEvent.click(editButtons[0]);
    expect(
      screen.getByRole('heading', { name: 'Edit Application — Visual Studio Code' }),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByDisplayValue('Lightweight code editor with extensions'), {
      target: { value: 'Updated VS Code description' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(sonnerToastMock.success).toHaveBeenCalledWith('Application "Visual Studio Code" updated');
    });
    expect(apolloMutateMock).toHaveBeenCalledTimes(1);
    expect(apolloMutateMock.mock.calls[0][0].variables).toMatchObject({
      id: 'app-vscode',
      input: expect.objectContaining({ description: 'Updated VS Code description' }),
    });
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: /Edit Application/ })).not.toBeInTheDocument();
    });

    // Click trash button on Blender Studio card -> opens delete confirmation modal without opening editor
    fireEvent.click(screen.getByRole('button', { name: 'Delete Blender Studio' }));
    expect(screen.getByRole('heading', { name: 'Delete "Blender Studio"?' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Edit Application/ })).not.toBeInTheDocument();

    // Cancel closes dialog cleanly
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Delete "Blender Studio"?' })).not.toBeInTheDocument();
    });

    // Re-open delete dialog and confirm
    fireEvent.click(screen.getByRole('button', { name: 'Delete Blender Studio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Application' }));

    await waitFor(() => {
      expect(sonnerToastMock.success).toHaveBeenCalledWith(
        'Application deleted',
        expect.objectContaining({
          description: '"Blender Studio" was removed from the catalog.',
        }),
      );
    });
    expect(apolloMutateMock).toHaveBeenCalledTimes(2);
    expect(apolloMutateMock.mock.calls[1][0].variables).toEqual({ id: 'app-blender' });
    await waitFor(() => {
      expect(screen.queryByText('Blender Studio')).not.toBeInTheDocument();
    });
  });

  it('shows error toast when deleteApplication returns false from backend', async () => {
    apolloMutateMock.mockResolvedValueOnce({ data: { deleteApplication: false } });

    const store = createTestStore({
      applications: { items: SAMPLE_APPS },
    });
    renderWithProviders(<ApplicationsPage />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Blender Studio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Application' }));

    await waitFor(() => {
      expect(sonnerToastMock.error).toHaveBeenCalledWith(
        'Could not delete application',
        expect.objectContaining({ description: 'Failed to delete application' }),
      );
    });
    // App stays in catalog
    expect(screen.getByText('Blender Studio')).toBeInTheDocument();
  });

  it('reacts live to WebSocket/Redux realTimeApplicationCreated, realTimeApplicationUpdated, and realTimeApplicationDeleted events', () => {
    const store = createTestStore({
      applications: { items: [SAMPLE_APPS[0]] },
    });
    renderWithProviders(<ApplicationsPage />, { store });

    expect(screen.getByText(/1 package · 1 cross-OS/)).toBeInTheDocument();
    expect(screen.queryByText('Slack Desktop')).not.toBeInTheDocument();

    // 1. realTimeApplicationCreated adds card live (and deduplicates repeat delivery)
    const slackApp = {
      id: 'app-slack',
      name: 'Slack Desktop',
      description: 'Team messaging and collaboration',
      os: ['windows', 'ubuntu'],
      installCommand: JSON.stringify({
        windows: 'winget install SlackTechnologies.Slack -e --silent',
        ubuntu: 'sudo snap install slack',
      }),
      parameters: {},
    };
    act(() => {
      store.dispatch({
        type: 'applications/realTimeApplicationCreated',
        payload: slackApp,
      });
      // Duplicate socket frame with same id must be ignored
      store.dispatch({
        type: 'applications/realTimeApplicationCreated',
        payload: slackApp,
      });
    });

    expect(screen.getByText('Slack Desktop')).toBeInTheDocument();
    expect(screen.getByText(/2 packages · 2 cross-OS/)).toBeInTheDocument();
    expect(screen.getAllByText('Slack Desktop')).toHaveLength(1);

    // 2. realTimeApplicationUpdated updates card metadata & param count in place
    act(() => {
      store.dispatch({
        type: 'applications/realTimeApplicationUpdated',
        payload: {
          ...slackApp,
          name: 'Slack Enterprise',
          description: 'Updated enterprise workspace messaging',
          os: ['windows', 'ubuntu', 'fedora'],
          parameters: { WORKSPACE_URL: 'https://acme.slack.com' },
        },
      });
    });

    expect(screen.queryByText('Slack Desktop')).not.toBeInTheDocument();
    expect(screen.getByText('Slack Enterprise')).toBeInTheDocument();
    expect(screen.getByText('Updated enterprise workspace messaging')).toBeInTheDocument();
    expect(screen.getByText('1 param')).toBeInTheDocument();

    // 3. realTimeApplicationDeleted (object payload { id }) removes card immediately
    act(() => {
      store.dispatch({
        type: 'applications/realTimeApplicationDeleted',
        payload: { id: 'app-slack' },
      });
    });

    expect(screen.queryByText('Slack Enterprise')).not.toBeInTheDocument();
    expect(screen.getByText(/1 package · 1 cross-OS/)).toBeInTheDocument();

    // 4. realTimeApplicationDeleted (scalar id) removes last app -> empty catalog state
    act(() => {
      store.dispatch({
        type: 'applications/realTimeApplicationDeleted',
        payload: 'app-vscode',
      });
    });

    expect(screen.queryByText('Visual Studio Code')).not.toBeInTheDocument();
    expect(screen.getByText('No applications in catalog')).toBeInTheDocument();
  });

  it('keeps active OS/search filters in sync with live WebSocket application events and supports delete from editor modal', async () => {
    apolloMutateMock.mockResolvedValueOnce({ data: { deleteApplication: true } });

    const store = createTestStore({
      applications: { items: [SAMPLE_APPS[1]] }, // Google Chrome (windows + ubuntu only)
    });
    renderWithProviders(<ApplicationsPage />, { store });

    // Filter to Fedora -> 0 matches -> filtered empty state
    fireEvent.click(screen.getByRole('button', { name: 'Fedora' }));
    expect(screen.getByText('No applications match your filters')).toBeInTheDocument();

    // Live create of a Fedora app immediately exits filtered-empty state and renders card
    act(() => {
      store.dispatch({
        type: 'applications/realTimeApplicationCreated',
        payload: SAMPLE_APPS[2], // Blender Studio (fedora)
      });
    });
    expect(screen.getByText('Blender Studio')).toBeInTheDocument();
    expect(screen.queryByText('No applications match your filters')).not.toBeInTheDocument();

    // Open editor via keyboard Enter on card -> click Delete Application inside editor -> opens confirmation dialog
    const blenderCard = screen.getByText('Blender Studio').closest('[role="button"]');
    fireEvent.keyDown(blenderCard, { key: 'Enter' });
    const editorHeading = screen.getByRole('heading', { name: 'Edit Application — Blender Studio' });
    const editorDialog = editorHeading.closest('[role="dialog"]');
    fireEvent.click(within(editorDialog).getByRole('button', { name: 'Delete Application' }));

    const confirmHeading = screen.getByRole('heading', { name: 'Delete "Blender Studio"?' });
    const confirmDialog = confirmHeading.closest('[role="dialog"]');
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Delete Application' }));

    await waitFor(() => {
      expect(screen.getByText('No applications match your filters')).toBeInTheDocument();
    });
  });
});

// =============================================================================
// 3. SCRIPTS PAGE
// =============================================================================
describe('ScriptsPage (src/app/scripts/page.jsx)', () => {
  beforeEach(() => {
    mockPathname.current = '/scripts';
  });

  it('renders scripts library, hides placeholder scripts, and displays built-in vs custom row actions', () => {
    const store = createTestStore({
      vms: { items: SAMPLE_VMS },
    });
    renderWithProviders(<ScriptsPage />, { store });

    expect(screen.getByRole('heading', { name: 'Scripts & Tweaks' })).toBeInTheDocument();

    // Visible scripts rendered
    expect(screen.getByText('Disable Windows Telemetry')).toBeInTheDocument();
    expect(screen.getByText('Remove Ubuntu Snap Bloat')).toBeInTheDocument();
    expect(screen.getByText('Disable Fedora Tracker')).toBeInTheDocument();
    expect(screen.getByText('Nightly Disk Cleanup')).toBeInTheDocument();
    expect(screen.getByText('Audit SSH Keys')).toBeInTheDocument();

    // Placeholder script is hidden from visible rows and excluded from header count (5 non-placeholder scripts)
    expect(screen.queryByText('Linux Disk Encryption Notice')).not.toBeInTheDocument();
    expect(screen.getByText(/5 scripts/)).toBeInTheDocument();
    expect(screen.queryByText(/6 scripts/)).not.toBeInTheDocument();

    // Curated summary fallback for script with empty description
    expect(
      screen.getByText(/Cleans heavy Snap packages to speed up boot times/i),
    ).toBeInTheDocument();

    // Built-in badges (3 built-in visible) & Duplicate buttons vs custom Delete buttons
    expect(screen.getAllByText('Built-in')).toHaveLength(3);
    expect(screen.getAllByRole('button', { name: 'Duplicate script' })).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Delete Nightly Disk Cleanup' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Audit SSH Keys' })).toBeInTheDocument();
  });

  it('filters scripts by search, type (Quick Tweaks / Maintenance), category dropdown, and OS, with Clear filters reset', () => {
    const store = createTestStore({ vms: { items: SAMPLE_VMS } });
    renderWithProviders(<ScriptsPage />, { store });

    // Type filter: Quick Tweaks
    fireEvent.click(screen.getByRole('button', { name: 'Quick Tweaks' }));
    expect(screen.getByText('Disable Windows Telemetry')).toBeInTheDocument();
    expect(screen.getByText('Remove Ubuntu Snap Bloat')).toBeInTheDocument();
    expect(screen.queryByText('Nightly Disk Cleanup')).not.toBeInTheDocument();

    // Type filter: Maintenance
    fireEvent.click(screen.getByRole('button', { name: 'Maintenance' }));
    expect(screen.getByText('Nightly Disk Cleanup')).toBeInTheDocument();
    expect(screen.getByText('Audit SSH Keys')).toBeInTheDocument();
    expect(screen.queryByText('Disable Windows Telemetry')).not.toBeInTheDocument();

    // Category filter via StudioSelect -> Security
    fireEvent.click(screen.getByRole('button', { name: 'Filter scripts by category' }));
    fireEvent.click(screen.getByRole('option', { name: 'Security' }));
    expect(screen.getByText('Audit SSH Keys')).toBeInTheDocument();
    expect(screen.queryByText('Nightly Disk Cleanup')).not.toBeInTheDocument();

    // OS filter -> Windows (Audit SSH Keys is Linux-only -> 0 matches)
    fireEvent.click(screen.getByRole('button', { name: 'Windows' }));
    expect(screen.getByText('No scripts match your filters')).toBeInTheDocument();

    // Clear filters resets all 4 filters
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByText('Disable Windows Telemetry')).toBeInTheDocument();
    expect(screen.getByText('Nightly Disk Cleanup')).toBeInTheDocument();
    expect(screen.getByText('Audit SSH Keys')).toBeInTheDocument();

    // OS filter Ubuntu vs Fedora distinction
    fireEvent.click(screen.getByRole('button', { name: 'Ubuntu' }));
    expect(screen.getByText('Remove Ubuntu Snap Bloat')).toBeInTheDocument();
    expect(screen.queryByText('Disable Fedora Tracker')).not.toBeInTheDocument();

    // Search by tag ("ssh")
    fireEvent.click(screen.getByRole('button', { name: 'All OS' }));
    fireEvent.change(screen.getByPlaceholderText('Search scripts and tweaks…'), {
      target: { value: 'ssh' },
    });
    expect(screen.getByText('Audit SSH Keys')).toBeInTheDocument();
    expect(screen.queryByText('Nightly Disk Cleanup')).not.toBeInTheDocument();
  });

  it('renders loading, empty, and error states with retry and New Script navigation', () => {
    const refetchMock = vi.fn();

    // Loading state
    useScriptsQueryMock.mockReturnValue({
      data: undefined,
      loading: true,
      error: null,
      refetch: refetchMock,
    });
    const { unmount } = renderWithProviders(<ScriptsPage />);
    expect(screen.getByText('Loading scripts…')).toBeInTheDocument();
    unmount();

    // Empty state
    useScriptsQueryMock.mockReturnValue({
      data: { scripts: [] },
      loading: false,
      error: null,
      refetch: refetchMock,
    });
    const { unmount: unmountEmpty } = renderWithProviders(<ScriptsPage />);
    expect(screen.getByText('No scripts created yet')).toBeInTheDocument();
    const emptyNewBtns = screen.getAllByRole('button', { name: /New Script/i });
    fireEvent.click(emptyNewBtns[emptyNewBtns.length - 1]);
    expect(routerPushMock).toHaveBeenCalledWith('/scripts/new');
    unmountEmpty();

    // Error state with Retry
    useScriptsQueryMock.mockReturnValue({
      data: undefined,
      loading: false,
      error: new Error('Failed to fetch scripts'),
      refetch: refetchMock,
    });
    renderWithProviders(<ScriptsPage />);
    expect(screen.getByText('Could not load scripts')).toBeInTheDocument();
    expect(screen.getByText('Failed to fetch scripts')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetchMock).toHaveBeenCalledTimes(1);
  });

  it('navigates on New Script, row click / View & Edit, and Duplicate script', () => {
    const refetchMock = vi.fn();
    useScriptsQueryMock.mockReturnValue({
      data: { scripts: SAMPLE_SCRIPTS },
      loading: false,
      error: null,
      refetch: refetchMock,
    });

    const store = createTestStore({ vms: { items: SAMPLE_VMS } });
    renderWithProviders(<ScriptsPage />, { store });

    // New Script
    fireEvent.click(screen.getByRole('button', { name: /New Script/i }));
    expect(routerPushMock).toHaveBeenCalledWith('/scripts/new');

    // Refresh
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(refetchMock).toHaveBeenCalledTimes(1);

    // Row click -> /scripts/<id>
    const maintRow = screen.getByText('Nightly Disk Cleanup').closest('[role="button"]');
    fireEvent.click(maintRow);
    expect(routerPushMock).toHaveBeenCalledWith('/scripts/sc-custom-maint');

    // Keyboard Enter on row -> /scripts/<id>
    const secRow = screen.getByText('Audit SSH Keys').closest('[role="button"]');
    fireEvent.keyDown(secRow, { key: 'Enter' });
    expect(routerPushMock).toHaveBeenCalledWith('/scripts/sc-custom-sec');

    // Built-in "View" and custom "View & Edit" buttons
    fireEvent.click(screen.getAllByRole('button', { name: /^View$/i })[0]);
    expect(routerPushMock).toHaveBeenCalledWith('/scripts/sc-win-tweak');
    fireEvent.click(screen.getAllByRole('button', { name: /^View & Edit$/i })[0]);
    expect(routerPushMock).toHaveBeenCalledWith('/scripts/sc-custom-maint');

    // Duplicate built-in script -> /scripts/new?from=<id>
    const dupButtons = screen.getAllByRole('button', { name: 'Duplicate script' });
    fireEvent.click(dupButtons[0]);
    expect(routerPushMock).toHaveBeenCalledWith('/scripts/new?from=sc-win-tweak');
  });

  it('runs a script immediately (live execute for ready VM + queue for stopped VM) and handles partial failures', async () => {
    const executeMock = vi.fn().mockResolvedValue({
      data: { executeScript: { success: true } },
    });
    const scheduleMock = vi.fn().mockResolvedValue({
      data: { scheduleScript: { success: false, error: 'Agent queue full' } },
    });
    useExecuteScriptMutationMock.mockReturnValue([executeMock, { loading: false }]);
    useScheduleScriptMutationMock.mockReturnValue([scheduleMock, { loading: false }]);

    const store = createTestStore({ vms: { items: SAMPLE_VMS } });
    renderWithProviders(<ScriptsPage />, { store });

    // Click Run on "Disable Windows Telemetry" (Windows-only script -> only the 2 Windows VMs shown)
    const runButtons = screen.getAllByRole('button', { name: /^Run$/i });
    fireEvent.click(runButtons[0]);

    // Did not navigate to script detail
    expect(routerPushMock).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Run "Disable Windows Telemetry"' }),
    ).toBeInTheDocument();

    // Only Windows VMs are compatible (and checkboxes are inside <label>, never nested inside <button>)
    expect(within(dialog).getByText('Win11-Artist-01')).toBeInTheDocument();
    expect(within(dialog).getByText('Win11-Artist-02')).toBeInTheDocument();
    expect(within(dialog).queryByText('Ubuntu-Dev-01')).not.toBeInTheDocument();
    expect(within(dialog).getByText('Win11-Artist-01').closest('label')).toBeTruthy();
    expect(within(dialog).getByText('Win11-Artist-01').closest('button')).toBeNull();

    // Submit disabled until a desktop is selected
    expect(within(dialog).getByRole('button', { name: /Run on 0 desktops/i })).toBeDisabled();

    // Select all compatible desktops (Win11-Artist-01 running+ready, Win11-Artist-02 off)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Select all compatible' }));
    const runNowBtn = within(dialog).getByRole('button', { name: /Run on 2 desktops/i });
    expect(runNowBtn).not.toBeDisabled();

    fireEvent.click(runNowBtn);

    await waitFor(() => {
      expect(executeMock).toHaveBeenCalledWith({
        variables: {
          input: {
            scriptId: 'sc-win-tweak',
            machineId: 'vm-win-ready',
            inputValues: {},
          },
        },
      });
      expect(scheduleMock).toHaveBeenCalledWith({
        variables: {
          input: {
            scriptId: 'sc-win-tweak',
            machineIds: ['vm-win-stopped'],
            inputValues: {},
            scheduleType: 'IMMEDIATE',
          },
        },
      });
    });

    // Execution summary shows mixed results + warning toast + Done button
    expect(within(dialog).getByText('Execution summary')).toBeInTheDocument();
    expect(within(dialog).getByText('Executed live via Infinibay Agent')).toBeInTheDocument();
    expect(within(dialog).getByText('Agent queue full')).toBeInTheDocument();
    expect(sonnerToastMock.warning).toHaveBeenCalledWith('1 succeeded, 1 failed');
    expect(within(dialog).getByRole('button', { name: 'Done' })).toBeInTheDocument();
  });

  it('auto-selects single compatible VM and schedules periodic Daily maintenance via ApplyScriptModal', async () => {
    const scheduleMock = vi.fn().mockResolvedValue({
      data: { scheduleScript: { success: true } },
    });
    useScheduleScriptMutationMock.mockReturnValue([scheduleMock, { loading: false }]);

    const store = createTestStore({ vms: { items: SAMPLE_VMS } });
    renderWithProviders(<ScriptsPage />, { store });

    // Row 2 is "Remove Ubuntu Snap Bloat" -> only 1 compatible VM ("Ubuntu-Dev-01") -> auto-selected!
    const runButtons = screen.getAllByRole('button', { name: /^Run$/i });
    fireEvent.click(runButtons[1]);

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Run "Remove Ubuntu Snap Bloat"' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Run on 1 desktop$/i })).not.toBeDisabled();

    // Pick "Daily maintenance" schedule
    fireEvent.click(within(dialog).getByRole('button', { name: /Daily maintenance/i }));
    fireEvent.click(within(dialog).getByRole('button', { name: /Run on 1 desktop$/i }));

    await waitFor(() => {
      expect(scheduleMock).toHaveBeenCalledWith({
        variables: {
          input: {
            scriptId: 'sc-ubuntu-snap',
            machineIds: ['vm-ubuntu-ready'],
            inputValues: {},
            scheduleType: 'PERIODIC',
            repeatIntervalMinutes: 1440,
          },
        },
      });
    });

    expect(within(dialog).getByText('Scheduled (Daily maintenance)')).toBeInTheDocument();
    expect(sonnerToastMock.success).toHaveBeenCalledWith(
      'Executed "Remove Ubuntu Snap Bloat" on 1 target',
    );
  });

  it('shows warning alert in ApplyScriptModal when no compatible desktops exist', () => {
    const store = createTestStore({
      vms: { items: [SAMPLE_VMS[2]] }, // Only Ubuntu VM
    });
    renderWithProviders(<ScriptsPage />, { store });

    // Click Run on Windows-only script
    const runButtons = screen.getAllByRole('button', { name: /^Run$/i });
    fireEvent.click(runButtons[0]);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('No compatible desktops found')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Run on 0 desktops/i })).toBeDisabled();
  });

  it('labels installing VMs as queued until ready in ApplyScriptModal and normalizes windows11 OS in ApplicationEditorModal', () => {
    const installingVm = {
      id: 'vm-win-installing',
      name: 'Win11-Installing-01',
      status: 'running',
      os: 'windows11',
      configuration: { os: 'windows11', setupComplete: false },
    };
    const store = createTestStore({
      vms: { items: [installingVm] },
      applications: { items: SAMPLE_APPS },
    });
    const { unmount } = renderWithProviders(<ScriptsPage />, { store });

    fireEvent.click(screen.getAllByRole('button', { name: /^Run$/i })[0]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Win11-Installing-01')).toBeInTheDocument();
    expect(within(dialog).getByText('Installing… · queues until ready')).toBeInTheDocument();
    expect(within(dialog).queryByText('Running · immediate')).not.toBeInTheDocument();
    unmount();

    // Verify editing an app with os: ['windows11'] + installCommand.windows11 normalizes to 'windows' and preserves its script
    const win11OnlyApp = {
      id: 'app-win11-tool',
      name: 'Acme Win11 Tool',
      description: 'Windows 11 specific package',
      os: ['windows11'],
      installCommand: JSON.stringify({ windows11: 'winget install Acme.Win11Tool -e --silent' }),
      parameters: {},
    };
    const appStore = createTestStore({
      applications: { items: [win11OnlyApp] },
    });
    renderWithProviders(<ApplicationsPage />, { store: appStore });
    fireEvent.click(screen.getByText('Acme Win11 Tool'));
    const appDialog = screen.getByRole('dialog');
    expect(
      within(appDialog).getByRole('heading', { name: 'Edit Application — Acme Win11 Tool' }),
    ).toBeInTheDocument();
    expect(
      within(appDialog).getByDisplayValue('winget install Acme.Win11Tool -e --silent'),
    ).toBeInTheDocument();
  });

  it('handles standard delete and two-step force delete when script has active schedules', async () => {
    const refetchMock = vi.fn();
    useScriptsQueryMock.mockReturnValue({
      data: { scripts: SAMPLE_SCRIPTS },
      loading: false,
      error: null,
      refetch: refetchMock,
    });

    const deleteMock = vi
      .fn()
      // 1st attempt: rejected because of active schedules -> triggers needsForce
      .mockResolvedValueOnce({
        data: {
          deleteScript: {
            success: false,
            error: 'Script has active schedules that must be cancelled first',
          },
        },
      })
      // 2nd attempt (force: true): succeeds
      .mockResolvedValueOnce({
        data: { deleteScript: { success: true } },
      });
    useDeleteScriptMutationMock.mockReturnValue([deleteMock, { loading: false }]);

    const store = createTestStore({ vms: { items: SAMPLE_VMS } });
    renderWithProviders(<ScriptsPage />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Nightly Disk Cleanup' }));
    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Delete "Nightly Disk Cleanup"?' }),
    ).toBeInTheDocument();

    // First click -> force: false
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete Script' }));

    await waitFor(() => {
      expect(deleteMock).toHaveBeenCalledWith({
        variables: { id: 'sc-custom-maint', force: false },
      });
    });

    // Modal stays open and switches into force-delete confirmation
    expect(
      within(dialog).getByText(/has active schedules\. Deleting it will also cancel those schedules\./i),
    ).toBeInTheDocument();
    const forceBtn = within(dialog).getByRole('button', { name: 'Cancel schedules & Delete' });
    fireEvent.click(forceBtn);

    await waitFor(() => {
      expect(deleteMock).toHaveBeenCalledWith({
        variables: { id: 'sc-custom-maint', force: true },
      });
    });
    expect(sonnerToastMock.success).toHaveBeenCalledWith('Deleted "Nightly Disk Cleanup"');
    expect(refetchMock).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('cancels script deletion cleanly and surfaces non-schedule delete errors via toast', async () => {
    const deleteMock = vi.fn().mockResolvedValueOnce({
      data: {
        deleteScript: {
          success: false,
          error: 'Permission denied by policy',
        },
      },
    });
    useDeleteScriptMutationMock.mockReturnValue([deleteMock, { loading: false }]);

    const store = createTestStore({ vms: { items: SAMPLE_VMS } });
    renderWithProviders(<ScriptsPage />, { store });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Audit SSH Keys' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(deleteMock).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Delete Audit SSH Keys' }));
    const dialog2 = screen.getByRole('dialog');
    fireEvent.click(within(dialog2).getByRole('button', { name: 'Delete Script' }));

    await waitFor(() => {
      expect(sonnerToastMock.error).toHaveBeenCalledWith('Permission denied by policy');
    });
    // Does not escalate to force-delete UI for non-schedule error
    expect(within(dialog2).queryByRole('button', { name: 'Cancel schedules & Delete' })).not.toBeInTheDocument();
  });
});
