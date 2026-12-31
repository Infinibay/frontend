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

// ---------------------------------------------------------------------------
// Hoisted mock controls (shared across all 3 pages)
// ---------------------------------------------------------------------------

const {
  mockUsePageHeader,
  mockCan,
  mockUseToast,
  mockSonnerToast,
  mockRouterReplace,
  mockRouterPush,
  mockUseQuery,
  mockUseMutation,
  mockApolloClientQuery,
  mockDirectClientQuery,
  mockDirectClientMutate,
  mockAxiosPost,
  mockAxiosIsCancel,
  mockUseSystemStatus,
  mockUseEnsureData,
  mockGqlHooks,
  socketRegistry,
  resetSocketRegistry,
  emitAllResourceEvent,
  emitResourceEvent,
  stateBag,
} = vi.hoisted(() => {
  const registry = {
    allResourceHandlers: new Map(), // resource -> Set<{ handler, actions, unsub }>
    resourceHandlers: new Map(), // `${resource}:${action}` -> Set<{ handler, unsub }>
    subscribeToAllResourceEvents: vi.fn(),
    subscribeToResource: vi.fn(),
  };

  function resetReg() {
    registry.allResourceHandlers.clear();
    registry.resourceHandlers.clear();
    registry.subscribeToAllResourceEvents.mockReset();
    registry.subscribeToResource.mockReset();

    registry.subscribeToAllResourceEvents.mockImplementation((resource, handler, actions = null) => {
      const entry = { handler, actions, unsub: vi.fn() };
      if (!registry.allResourceHandlers.has(resource)) {
        registry.allResourceHandlers.set(resource, new Set());
      }
      registry.allResourceHandlers.get(resource).add(entry);
      entry.unsub.mockImplementation(() => {
        registry.allResourceHandlers.get(resource)?.delete(entry);
      });
      return entry.unsub;
    });

    registry.subscribeToResource.mockImplementation((resource, action, handler) => {
      const key = `${resource}:${action}`;
      const entry = { handler, unsub: vi.fn() };
      if (!registry.resourceHandlers.has(key)) {
        registry.resourceHandlers.set(key, new Set());
      }
      registry.resourceHandlers.get(key).add(entry);
      entry.unsub.mockImplementation(() => {
        registry.resourceHandlers.get(key)?.delete(entry);
      });
      return entry.unsub;
    });
  }

  resetReg();

  const emitAll = (resource, action = 'update', event = { status: 'ok', data: {} }) => {
    const entries = registry.allResourceHandlers.get(resource);
    if (!entries) return;
    for (const entry of Array.from(entries)) {
      entry.handler(action, event);
    }
  };

  const emitSpecific = (resource, action, event) => {
    const entries = registry.resourceHandlers.get(`${resource}:${action}`);
    if (!entries) return;
    for (const entry of Array.from(entries)) {
      entry.handler(event);
    }
  };

  const bag = {
    searchParams: new URLSearchParams(),
  };

  return {
    mockUsePageHeader: vi.fn(),
    mockCan: vi.fn(() => true),
    mockUseToast: vi.fn(),
    mockSonnerToast: {
      success: vi.fn(),
      error: vi.fn(),
      warning: vi.fn(),
      info: vi.fn(),
    },
    mockRouterReplace: vi.fn(),
    mockRouterPush: vi.fn(),
    mockUseQuery: vi.fn(),
    mockUseMutation: vi.fn(),
    mockApolloClientQuery: vi.fn(),
    mockDirectClientQuery: vi.fn(),
    mockDirectClientMutate: vi.fn(),
    mockAxiosPost: vi.fn(),
    mockAxiosIsCancel: vi.fn(() => false),
    mockUseSystemStatus: vi.fn(),
    mockUseEnsureData: vi.fn(),
    mockGqlHooks: {
      useGetSystemResourcesQuery: vi.fn(),
      useGetNodeInventoryQuery: vi.fn(),
      useSetNodeMaintenanceModeMutation: vi.fn(),
      useRejectNodeMutation: vi.fn(),
      useDeleteNodeMutation: vi.fn(),
      useGpuPoolTelemetryQuery: vi.fn(),
      usePendingNodesQuery: vi.fn(),
      useApproveNodeMutation: vi.fn(),
      useFleetRecommendationsSummaryQuery: vi.fn(),
      useGlobalPendingRecommendationsQuery: vi.fn(),
      useMachineTemplatesQuery: vi.fn(),
      usePerformDiskCleanupMutation: vi.fn(),
      useDismissRecommendationMutation: vi.fn(),
    },
    socketRegistry: registry,
    resetSocketRegistry: resetReg,
    emitAllResourceEvent: emitAll,
    emitResourceEvent: emitSpecific,
    stateBag: bag,
  };
});

// ---------------------------------------------------------------------------
// Module mocks
// ---------------------------------------------------------------------------

vi.mock('next/navigation', () => ({
  useSearchParams: () => stateBag.searchParams,
  useRouter: () => ({
    replace: mockRouterReplace,
    push: mockRouterPush,
  }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock('sonner', () => ({
  toast: mockSonnerToast,
}));

vi.mock('axios', () => ({
  default: {
    post: (...args) => mockAxiosPost(...args),
    isCancel: (...args) => mockAxiosIsCancel(...args),
  },
}));

vi.mock('@/hooks/usePageHeader', () => ({
  usePageHeader: (...args) => mockUsePageHeader(...args),
}));

vi.mock('@/hooks/usePermissions', () => ({
  usePermissions: () => ({ can: mockCan }),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: mockUseToast }),
}));

vi.mock('@/hooks/useSystemStatus', () => ({
  useSystemStatus: (...args) => mockUseSystemStatus(...args),
}));

vi.mock('@/hooks/useEnsureData', () => ({
  default: (...args) => mockUseEnsureData(...args),
  LOADING_STRATEGIES: {
    BACKGROUND: 'background',
    BLOCKING: 'blocking',
  },
}));

vi.mock('@/services/socketService', () => ({
  getSocketService: () => ({
    subscribeToAllResourceEvents: socketRegistry.subscribeToAllResourceEvents,
    subscribeToResource: socketRegistry.subscribeToResource,
  }),
}));

vi.mock('@/apollo-client', () => ({
  default: {
    query: (...args) => mockDirectClientQuery(...args),
    mutate: (...args) => mockDirectClientMutate(...args),
  },
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (...args) => mockUseQuery(...args),
  useMutation: (...args) => mockUseMutation(...args),
  useApolloClient: () => ({
    query: (...args) => mockApolloClientQuery(...args),
  }),
}));

vi.mock('@/gql/hooks', () => ({
  useGetSystemResourcesQuery: (...args) => mockGqlHooks.useGetSystemResourcesQuery(...args),
  useGetNodeInventoryQuery: (...args) => mockGqlHooks.useGetNodeInventoryQuery(...args),
  useSetNodeMaintenanceModeMutation: (...args) =>
    mockGqlHooks.useSetNodeMaintenanceModeMutation(...args),
  useRejectNodeMutation: (...args) => mockGqlHooks.useRejectNodeMutation(...args),
  useDeleteNodeMutation: (...args) => mockGqlHooks.useDeleteNodeMutation(...args),
  useGpuPoolTelemetryQuery: (...args) => mockGqlHooks.useGpuPoolTelemetryQuery(...args),
  usePendingNodesQuery: (...args) => mockGqlHooks.usePendingNodesQuery(...args),
  useApproveNodeMutation: (...args) => mockGqlHooks.useApproveNodeMutation(...args),
  useFleetRecommendationsSummaryQuery: (...args) =>
    mockGqlHooks.useFleetRecommendationsSummaryQuery(...args),
  useGlobalPendingRecommendationsQuery: (...args) =>
    mockGqlHooks.useGlobalPendingRecommendationsQuery(...args),
  useMachineTemplatesQuery: (...args) => mockGqlHooks.useMachineTemplatesQuery(...args),
  usePerformDiskCleanupMutation: (...args) => mockGqlHooks.usePerformDiskCleanupMutation(...args),
  useDismissRecommendationMutation: (...args) =>
    mockGqlHooks.useDismissRecommendationMutation(...args),
}));

vi.mock('@/state/slices/vms', () => ({
  fetchVms: vi.fn(() => ({ type: 'vms/fetch' })),
}));

vi.mock('@/state/slices/templates', () => ({
  fetchTemplates: vi.fn(() => ({ type: 'templates/fetch' })),
}));

// Keep framer-motion synchronous in jsdom so Dialog / Menu exit transitions don't hang tests.
// IMPORTANT: Cache each motion.<tag> component by tag name so re-renders preserve React element identity!
vi.mock('framer-motion', async () => {
  const ReactMod = await import('react');
  const motionCache = new Map();
  const motionProxy = new Proxy(
    {},
    {
      get: (_target, prop) => {
        const key = String(prop);
        if (!motionCache.has(key)) {
          const Component = ReactMod.forwardRef(function MockMotion(
            {
              initial: _initial,
              animate: _animate,
              exit: _exit,
              transition: _transition,
              whileHover: _whileHover,
              whileTap: _whileTap,
              layout: _layout,
              layoutId: _layoutId,
              variants: _variants,
              children,
              ...rest
            },
            ref,
          ) {
            return ReactMod.createElement(key, { ref, ...rest }, children);
          });
          Component.displayName = `motion.${key}`;
          motionCache.set(key, Component);
        }
        return motionCache.get(key);
      },
    },
  );
  const noopVal = { get: () => 0, on: () => () => {}, set: () => {} };
  return {
    motion: motionProxy,
    AnimatePresence: ({ children }) => ReactMod.createElement(ReactMod.Fragment, null, children),
    MotionConfig: ({ children }) => ReactMod.createElement(ReactMod.Fragment, null, children),
    useMotionValue: () => noopVal,
    useTransform: () => noopVal,
    useSpring: () => noopVal,
    useMotionTemplate: () => '',
    useReducedMotion: () => true,
  };
});

// Import the 3 target pages directly (.js JSX transformed by vitest.config.ts)
import InfrastructurePage from '@/app/infrastructure/page.js';
import StoragePage from '@/app/storage/page.js';
import ImagesPage from '@/app/images/page.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getOperationName(doc) {
  return doc?.definitions?.[0]?.name?.value || '';
}

function createReduxStore({ vms = [], templates = [] } = {}) {
  return configureStore({
    reducer: {
      vms: (state = { items: vms, loading: { fetch: false } }) => state,
      templates: (state = { items: templates, loading: { fetch: false } }) => state,
    },
  });
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const GB = 1024 ** 3;

const SYSTEM_RESOURCES_FIXTURE = {
  getSystemResources: {
    cpu: { total: 32, available: 20, usagePercent: 37.5 },
    memory: { total: 128, available: 64 },
    disk: { total: 2000, used: 900, available: 1100 },
  },
};

const NODE_INVENTORY_FIXTURE = {
  nodes: [
    {
      id: 'node-master-001',
      name: 'hyperion-01',
      role: 'control-plane',
      status: 'active',
      health: 'online',
      maintenanceMode: false,
      cores: 32,
      availableCores: 20,
      ram: 128 * 1024,
      availableRamGB: 64,
      diskCount: 2,
      healthyDiskCount: 2,
      machineCount: 4,
      runningMachineCount: 2,
      updatedAt: '2026-12-30T10:00:00.000Z',
    },
    {
      id: 'node-maint-002',
      name: 'compute-maint',
      role: 'compute',
      status: 'active',
      health: 'online',
      maintenanceMode: true,
      cores: 16,
      availableCores: 16,
      ram: 64 * 1024,
      availableRamGB: 60,
      diskCount: 1,
      healthyDiskCount: 1,
      machineCount: 0,
      runningMachineCount: 0,
      updatedAt: '2026-12-30T10:01:00.000Z',
    },
    {
      id: 'node-offline-003',
      name: 'compute-stale',
      role: 'compute',
      status: 'active',
      health: 'offline',
      maintenanceMode: false,
      cores: 16,
      availableCores: 0,
      ram: 64 * 1024,
      availableRamGB: 0,
      diskCount: 2,
      healthyDiskCount: 1,
      machineCount: 2,
      runningMachineCount: 2,
      updatedAt: '2026-12-29T08:00:00.000Z',
    },
    {
      id: 'node-decomm-004',
      name: 'compute-retired',
      role: 'compute',
      status: 'decommissioned',
      health: 'offline',
      maintenanceMode: false,
      cores: 8,
      availableCores: 8,
      ram: 32 * 1024,
      availableRamGB: 32,
      diskCount: 0,
      healthyDiskCount: 0,
      machineCount: 0,
      runningMachineCount: 0,
      updatedAt: '2026-12-28T08:00:00.000Z',
    },
  ],
  nodeInventorySummary: {
    totalNodes: 4,
    onlineNodes: 2,
    totalCores: 72,
  },
};

const HA_STATUS_FIXTURE = {
  clusterHaStatus: {
    clusterMode: 'ha',
    isLeader: true,
    quorum: {
      healthy: true,
      status: 'healthy',
      activeMembers: 3,
      totalMembers: 3,
      message: 'etcd quorum nominal',
    },
    vip: {
      address: '10.0.10.50',
      ownerNode: 'hyperion-01',
      active: true,
    },
    database: {
      healthy: true,
      primaryNode: 'hyperion-01',
      replicas: [{ name: 'hyperion-02', state: 'streaming', lagMs: 12, lagBytes: 0 }],
    },
    sharedStorage: {
      enabled: true,
      provider: 'nfs',
      mountPath: '/mnt/infinibay-nfs',
      nfsVersion: '4.2',
      totalBytes: 4000 * GB,
      freeBytes: 2400 * GB,
      connected: true,
      warning: null,
    },
    nodes: [
      {
        id: 'node-master-001',
        name: 'hyperion-01',
        role: 'control-plane',
        status: 'active',
        health: 'online',
        maintenanceMode: false,
        haFencingMode: 'watchdog',
        lastHeartbeat: '2026-12-30T10:02:00.000Z',
        isGateway: true,
        gatewayDepartments: ['Engineering'],
        strandedMachineCount: 0,
        strandedMachines: [],
        hasBmcConfig: false,
        bmcUrl: '',
        bmcSystemId: '',
        bmcInsecureSkipVerify: false,
        gpuCount: 2,
        drained: false,
        labels: { gpu: true, tier: 'primary' },
      },
      {
        id: 'node-maint-002',
        name: 'compute-maint',
        role: 'compute',
        status: 'active',
        health: 'online',
        maintenanceMode: true,
        haFencingMode: 'ipmi',
        lastHeartbeat: '2026-12-30T10:02:00.000Z',
        isGateway: false,
        gatewayDepartments: [],
        strandedMachineCount: 0,
        strandedMachines: [],
        hasBmcConfig: true,
        bmcUrl: 'https://10.0.10.102',
        bmcSystemId: 'System.Embedded.1',
        bmcInsecureSkipVerify: true,
        gpuCount: 0,
        drained: true,
        labels: { zone: 'rack-b' },
      },
      {
        id: 'node-offline-003',
        name: 'compute-stale',
        role: 'compute',
        status: 'active',
        health: 'offline',
        maintenanceMode: false,
        haFencingMode: 'manual',
        lastHeartbeat: '2026-12-29T08:00:00.000Z',
        isGateway: false,
        gatewayDepartments: [],
        strandedMachineCount: 2,
        strandedMachines: [
          { id: 'vm-str-1', name: 'Design-Win11', nodeId: 'node-offline-003' },
          { id: 'vm-str-2', name: 'CAD-Ubuntu', nodeId: 'node-offline-003' },
        ],
        hasBmcConfig: false,
        bmcUrl: '',
        bmcSystemId: '',
        bmcInsecureSkipVerify: false,
        gpuCount: 1,
        drained: false,
        labels: {},
      },
      {
        id: 'node-decomm-004',
        name: 'compute-retired',
        role: 'compute',
        status: 'decommissioned',
        health: 'offline',
        maintenanceMode: false,
        haFencingMode: 'manual',
        lastHeartbeat: '2026-12-28T08:00:00.000Z',
        isGateway: false,
        gatewayDepartments: [],
        strandedMachineCount: 0,
        strandedMachines: [],
        hasBmcConfig: false,
        bmcUrl: '',
        bmcSystemId: '',
        bmcInsecureSkipVerify: false,
        gpuCount: 0,
        drained: true,
        labels: {},
      },
    ],
    totalStrandedMachines: 2,
  },
};

const GPU_POOL_FIXTURE = {
  gpuPoolTelemetry: {
    enabled: true,
    driDir: '/dev/dri',
    totalActiveVms: 3,
    gpus: [
      {
        model: 'RTX 4090',
        vendor: 'NVIDIA Corporation',
        renderNode: '/dev/dri/renderD128',
        pciBus: '0000:01:00.0',
        sharedReady: true,
        activeVmCount: 3,
        utilizationPercent: 48,
        vramTotalMb: 24576,
        vramUsableMb: 22528,
        vramUsedMb: 8192,
        vramAllocatedCurrentMb: 10240,
        vramReservedMinMb: 4096,
        vramBurstFreeMb: 12288,
      },
    ],
  },
};

const PENDING_NODES_FIXTURE = {
  pendingNodes: [
    {
      id: 'pending-01',
      name: 'compute-new-05',
      role: 'compute',
      address: '10.0.10.55',
      fingerprint: 'sha256:abcdef0123456789fedcba',
      pairingCode: '482913',
      createdAt: '2026-12-30T09:55:00.000Z',
    },
  ],
};

const NODE_MACHINES_FIXTURE = {
  machines: [
    {
      id: 'vm-101',
      name: 'Eng-Win11-01',
      status: 'running',
      nodeId: 'node-master-001',
      department: { id: 'dept-1', name: 'Engineering' },
    },
    {
      id: 'vm-102',
      name: 'Eng-Ubuntu-02',
      status: 'off',
      nodeId: 'node-master-001',
      department: { id: 'dept-1', name: 'Engineering' },
    },
    {
      id: 'vm-201',
      name: 'Other-Node-VM',
      status: 'running',
      nodeId: 'node-offline-003',
      department: { id: 'dept-2', name: 'Design' },
    },
  ],
};

const GOLDEN_IMAGES_FIXTURE = [
  {
    id: 'gi-win-v1',
    name: 'win11-studio',
    osType: 'WINDOWS_11',
    osVersion: '24H2',
    sizeBytes: 18 * GB,
    status: 'PUBLISHED',
    version: 1,
    parentImageId: null,
    notes: 'Base Office + VS Code',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'gi-win-v2',
    name: 'win11-studio',
    osType: 'WINDOWS_11',
    osVersion: '24H2',
    sizeBytes: 20 * GB,
    status: 'DRAFT',
    version: 2,
    parentImageId: 'gi-win-v1',
    notes: 'December security patches',
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-15T10:00:00.000Z',
  },
  {
    id: 'gi-ubuntu-build',
    name: 'ubuntu-dev',
    osType: 'UBUNTU',
    osVersion: '24.04',
    sizeBytes: 0,
    status: 'BUILDING',
    version: 1,
    parentImageId: null,
    notes: '',
    createdAt: '2026-12-30T09:00:00.000Z',
    updatedAt: '2026-12-30T09:00:00.000Z',
  },
  {
    id: 'gi-fedora-fail',
    name: 'fedora-workstation',
    osType: 'FEDORA',
    osVersion: '41',
    sizeBytes: 8 * GB,
    status: 'FAILED',
    version: 1,
    parentImageId: null,
    notes: 'Sysprep timeout',
    createdAt: '2026-12-20T09:00:00.000Z',
    updatedAt: '2026-12-20T09:00:00.000Z',
  },
  {
    id: 'gi-win10-dep',
    name: 'win10-legacy',
    osType: 'WINDOWS_10',
    osVersion: '22H2',
    sizeBytes: 15 * GB,
    status: 'DEPRECATED',
    version: 1,
    parentImageId: null,
    notes: 'Retired legacy image',
    createdAt: '2026-10-01T09:00:00.000Z',
    updatedAt: '2026-11-01T09:00:00.000Z',
    deprecatedAt: '2026-11-01T09:00:00.000Z',
  },
];

// ===========================================================================
// 1. InfrastructurePage
// ===========================================================================

describe('InfrastructurePage (src/app/infrastructure/page.js)', () => {
  let refetchResources;
  let refetchNodes;
  let refetchHa;
  let refetchGpuPool;
  let refetchPendingNodes;
  let refetchNodeMachines;

  let setMaintenanceMut;
  let rejectNodeMut;
  let deleteNodeMut;
  let approveNodeMut;
  let drainNodeMut;
  let confirmHostDownMut;
  let updateFencingMut;
  let generateJoinCmdMut;
  let updateLabelsMut;

  let queryOverrides;

  function setupInfraMocks(overrides = {}) {
    queryOverrides = {
      resources: { data: SYSTEM_RESOURCES_FIXTURE, loading: false, error: null },
      nodes: { data: NODE_INVENTORY_FIXTURE, loading: false, error: null },
      ha: { data: HA_STATUS_FIXTURE, loading: false, error: null },
      gpu: { data: GPU_POOL_FIXTURE, loading: false, error: null },
      pending: { data: PENDING_NODES_FIXTURE, loading: false, error: null },
      nodeMachines: { data: NODE_MACHINES_FIXTURE, loading: false, error: null },
      ...overrides,
    };

    refetchResources = vi.fn().mockResolvedValue({ data: queryOverrides.resources.data });
    refetchNodes = vi.fn().mockResolvedValue({ data: queryOverrides.nodes.data });
    refetchHa = vi.fn().mockResolvedValue({ data: queryOverrides.ha.data });
    refetchGpuPool = vi.fn().mockResolvedValue({ data: queryOverrides.gpu.data });
    refetchPendingNodes = vi.fn().mockResolvedValue({ data: queryOverrides.pending.data });
    refetchNodeMachines = vi.fn().mockResolvedValue({ data: queryOverrides.nodeMachines.data });

    setMaintenanceMut = vi.fn().mockResolvedValue({ data: { setNodeMaintenanceMode: true } });
    rejectNodeMut = vi.fn().mockResolvedValue({ data: { rejectNode: true } });
    deleteNodeMut = vi.fn().mockResolvedValue({ data: { deleteNode: true } });
    approveNodeMut = vi.fn();
    drainNodeMut = vi.fn().mockResolvedValue({
      data: {
        drainNode: {
          drained: true,
          needsConfirmation: false,
          runningCount: 0,
          total: 2,
          migrated: [
            { machineId: 'vm-101', name: 'Eng-Win11-01', targetNodeId: 'compute-maint' },
            { machineId: 'vm-102', name: 'Eng-Ubuntu-02', targetNodeId: 'compute-maint' },
          ],
          failed: [],
        },
      },
    });
    confirmHostDownMut = vi.fn().mockResolvedValue({
      data: {
        confirmHostDownAndRecoverVms: {
          success: true,
          nodeId: 'node-offline-003',
          recoveredCount: 2,
          failedCount: 0,
          recoveredMachineIds: ['vm-str-1', 'vm-str-2'],
          errors: [],
        },
      },
    });
    updateFencingMut = vi.fn().mockResolvedValue({
      data: { updateNodeFencing: { id: 'node-master-001', haFencingMode: 'ipmi' } },
    });
    generateJoinCmdMut = vi.fn().mockResolvedValue({
      data: {
        generateHaJoinCommand: {
          command: './infinibay-init.sh --ha --join 10.0.10.50 --role compute --token tok123',
          role: 'compute',
          vip: '10.0.10.50',
          token: 'tok123',
          expiresAt: '2026-12-31T23:59:59.000Z',
        },
      },
    });
    updateLabelsMut = vi.fn().mockResolvedValue({
      data: { updateNodeLabels: { id: 'node-master-001', labels: { gpu: true, zone: 'rack-a' } } },
    });

    mockGqlHooks.useGetSystemResourcesQuery.mockImplementation(() => ({
      ...queryOverrides.resources,
      refetch: refetchResources,
    }));
    mockGqlHooks.useGetNodeInventoryQuery.mockImplementation(() => ({
      ...queryOverrides.nodes,
      refetch: refetchNodes,
    }));
    mockGqlHooks.useGpuPoolTelemetryQuery.mockImplementation(() => ({
      ...queryOverrides.gpu,
      refetch: refetchGpuPool,
    }));
    mockGqlHooks.usePendingNodesQuery.mockImplementation((opts) => ({
      ...(opts?.skip ? { data: undefined, loading: false, error: null } : queryOverrides.pending),
      refetch: refetchPendingNodes,
    }));

    mockGqlHooks.useSetNodeMaintenanceModeMutation.mockImplementation(() => [
      setMaintenanceMut,
      { loading: false },
    ]);
    mockGqlHooks.useRejectNodeMutation.mockImplementation(() => [
      rejectNodeMut,
      { loading: false },
    ]);
    mockGqlHooks.useDeleteNodeMutation.mockImplementation(() => [
      deleteNodeMut,
      { loading: false },
    ]);
    mockGqlHooks.useApproveNodeMutation.mockImplementation(() => [
      approveNodeMut,
      { loading: false },
    ]);

    mockUseQuery.mockImplementation((doc, opts) => {
      const op = getOperationName(doc);
      if (op === 'GetClusterHaStatus') {
        if (opts?.skip) return { data: undefined, loading: false, error: null, refetch: refetchHa };
        return { ...queryOverrides.ha, refetch: refetchHa };
      }
      if (op === 'GetNodeMachinesForHa') {
        if (opts?.skip) {
          return { data: undefined, loading: false, error: null, refetch: refetchNodeMachines };
        }
        return { ...queryOverrides.nodeMachines, refetch: refetchNodeMachines };
      }
      return { data: undefined, loading: false, error: null, refetch: vi.fn() };
    });

    mockUseMutation.mockImplementation((doc) => {
      const op = getOperationName(doc);
      if (op === 'DrainNode') return [drainNodeMut, { loading: false }];
      if (op === 'ConfirmHostDownAndRecoverVms') return [confirmHostDownMut, { loading: false }];
      if (op === 'UpdateNodeFencing') return [updateFencingMut, { loading: false }];
      if (op === 'GenerateHaJoinCommand') return [generateJoinCmdMut, { loading: false }];
      if (op === 'UpdateNodeLabels') return [updateLabelsMut, { loading: false }];
      return [vi.fn(), { loading: false }];
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    resetSocketRegistry();
    mockCan.mockReturnValue(true);
    stateBag.searchParams = new URLSearchParams();
    setupInfraMocks();
  });

  it('renders cluster health bar, stranded VMs banner, pending nodes, GPU pool card, and host rows across all states', () => {
    render(<InfrastructurePage />);

    // Page header
    expect(screen.getByRole('heading', { name: 'Infrastructure' })).toBeInTheDocument();
    expect(screen.getByText(/4 hosts · 2 online · 2 offline/)).toBeInTheDocument();

    // ClusterHealthBar (HA mode)
    const healthBar = screen.getByTestId('cluster-health-bar');
    expect(within(healthBar).getByText('3/3 active nodes')).toBeInTheDocument();
    expect(within(healthBar).getByText('10.0.10.50')).toBeInTheDocument();
    expect(within(healthBar).getByText('Owner: hyperion-01')).toBeInTheDocument();
    expect(within(healthBar).getByText(/Primary: hyperion-01/)).toBeInTheDocument();
    expect(within(healthBar).getByText(/hyperion-02 \(lag 12 ms\)/)).toBeInTheDocument();
    expect(within(healthBar).getByText(/NFSv4\.2/)).toBeInTheDocument();
    expect(within(healthBar).getByText('Connected')).toBeInTheDocument();

    // StrandedVmsBanner
    expect(
      screen.getByText(/2 VMs stranded on unfenced offline nodes \(degraded mode\)/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Affected VMs: Design-Win11, CAD-Ubuntu/),
    ).toBeInTheDocument();

    // PendingNodesSection
    expect(screen.getByText('Nodes awaiting approval')).toBeInTheDocument();
    expect(screen.getByText('compute-new-05')).toBeInTheDocument();
    expect(screen.getByText('482 913')).toBeInTheDocument();

    // GpuPoolCard + toggle hardware details
    const gpuCard = screen.getByTestId('gpu-pool-card');
    expect(within(gpuCard).getByText(/GPU 0 · RTX 4090/)).toBeInTheDocument();
    expect(within(gpuCard).getByText('NVIDIA')).toBeInTheDocument();
    expect(within(gpuCard).getByText(/3 Active Desktops · Elastic VRAM/)).toBeInTheDocument();
    expect(within(gpuCard).queryByText(/\/dev\/dri\/renderD128/)).not.toBeInTheDocument();
    fireEvent.click(within(gpuCard).getByRole('button', { name: /Hardware details/i }));
    expect(within(gpuCard).getByText(/\/dev\/dri\/renderD128 · PCI 0000:01:00\.0/)).toBeInTheDocument();

    // Host Inventory table rows
    const table = screen.getByRole('table');
    const masterRow = within(table).getByText('hyperion-01').closest('tr');
    expect(within(masterRow).getByText('Control Plane')).toBeInTheDocument();
    expect(within(masterRow).getByText('Gateway')).toBeInTheDocument();
    expect(within(masterRow).getByText('Watchdog')).toBeInTheDocument();
    expect(within(masterRow).getByText('gpu=true')).toBeInTheDocument();
    expect(within(masterRow).getByText('Online')).toBeInTheDocument();
    expect(within(masterRow).getByText('Healthy')).toBeInTheDocument();

    const maintRow = within(table).getByText('compute-maint').closest('tr');
    expect(within(maintRow).getAllByText('Maintenance').length).toBeGreaterThanOrEqual(2);
    expect(within(maintRow).getByText('IPMI')).toBeInTheDocument();

    // Offline host must display clean '—' instead of misleading 100% pressure, plus Reconnect button
    const offlineRow = within(table).getByText('compute-stale').closest('tr');
    expect(within(offlineRow).getByText('Offline')).toBeInTheDocument();
    expect(within(offlineRow).getByText('2 stranded')).toBeInTheDocument();
    expect(within(offlineRow).getByRole('button', { name: /Reconnect/i })).toBeInTheDocument();
    expect(within(offlineRow).queryByText(/100%/)).not.toBeInTheDocument();

    // Decommissioned host
    const retiredRow = within(table).getByText('compute-retired').closest('tr');
    expect(within(retiredRow).getByText('Decommissioned')).toBeInTheDocument();
    // Stale non-master banner lists retired node (since it has 0 stranded VMs)
    expect(screen.getByText(/1 offline host \(compute-retired\)/)).toBeInTheDocument();
  });

  it('opens AddNodeDialog on Join Host click, generates command, switches to Witness role, and closes', async () => {
    render(<InfrastructurePage />);

    fireEvent.click(screen.getByRole('button', { name: /Join Host/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Add node to cluster')).toBeInTheDocument();

    await waitFor(() => {
      expect(generateJoinCmdMut).toHaveBeenCalledWith({
        variables: { role: 'compute', withGpu: false },
      });
    });

    expect(
      await within(dialog).findByText(/\.\/infinibay-init\.sh --ha --join 10\.0\.10\.50/),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('VIP: 10.0.10.50')).toBeInTheDocument();

    // Switch role to Witness via StudioSelect
    fireEvent.click(within(dialog).getByRole('button', { name: 'Host role' }));
    fireEvent.click(screen.getByRole('option', { name: /Witness/i }));

    await waitFor(() => {
      expect(generateJoinCmdMut).toHaveBeenCalledWith({
        variables: { role: 'witness', withGpu: false },
      });
    });
    // GPU switch hides for witness
    expect(within(dialog).queryByText(/Enable GPU support/)).not.toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('toggles maintenance mode off via row menu and on via DrainNodeDialog Maintenance only', async () => {
    render(<InfrastructurePage />);

    // 1. Resume compute-maint from maintenance
    fireEvent.click(screen.getByRole('button', { name: 'Actions for compute-maint' }));
    const resumeItem = await screen.findByRole('menuitem', { name: /Resume from maintenance/i });
    fireEvent.click(resumeItem);

    await waitFor(() => {
      expect(setMaintenanceMut).toHaveBeenCalledWith({
        variables: { id: 'node-maint-002', enabled: false },
      });
    });
    expect(refetchNodes).toHaveBeenCalled();
    expect(mockUseToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'success', title: 'Maintenance disabled' }),
    );

    // 2. Open DrainNodeDialog on hyperion-01 -> click Maintenance only
    fireEvent.click(screen.getByRole('button', { name: 'Actions for hyperion-01' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Maintenance \/ Drain host/i }));

    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Maintenance only' }));

    await waitFor(() => {
      expect(setMaintenanceMut).toHaveBeenCalledWith({
        variables: { id: 'node-master-001', enabled: true },
      });
    });
    expect(mockUseToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'success', title: 'Maintenance enabled' }),
    );
  });

  it('runs two-step DrainNodeDialog confirmation when running VMs exist and renders drain summary', async () => {
    drainNodeMut
      .mockResolvedValueOnce({
        data: {
          drainNode: {
            drained: false,
            needsConfirmation: true,
            runningCount: 2,
            total: 4,
            migrated: [],
            failed: [],
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          drainNode: {
            drained: true,
            needsConfirmation: false,
            runningCount: 0,
            total: 2,
            migrated: [
              { machineId: 'vm-101', name: 'Eng-Win11-01', targetNodeId: 'compute-maint' },
              { machineId: 'vm-102', name: 'Eng-Ubuntu-02', targetNodeId: 'compute-maint' },
            ],
            failed: [],
          },
        },
      });

    render(<InfrastructurePage />);

    fireEvent.click(screen.getByRole('button', { name: 'Actions for hyperion-01' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Maintenance \/ Drain host/i }));

    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /Drain host/i }));

    await waitFor(() => {
      expect(drainNodeMut).toHaveBeenCalledWith({
        variables: { id: 'node-master-001', stopRunningVms: false },
      });
    });

    // Confirmation warning appears
    expect(await within(dialog).findByText('Confirm powering off running VMs')).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: /Power off 2 VMs and drain host/i }));

    await waitFor(() => {
      expect(drainNodeMut).toHaveBeenCalledWith({
        variables: { id: 'node-master-001', stopRunningVms: true },
      });
    });

    expect(await within(dialog).findByText('Fully drained')).toBeInTheDocument();
    expect(within(dialog).getByText('Eng-Win11-01')).toBeInTheDocument();
    expect(within(dialog).getByText('Eng-Ubuntu-02')).toBeInTheDocument();
    expect(refetchNodes).toHaveBeenCalled();
    expect(refetchHa).toHaveBeenCalled();
  });

  it('opens ConfigureFencingDialog, validates IPMI fields, and saves Redfish config', async () => {
    render(<InfrastructurePage />);

    fireEvent.click(screen.getByRole('button', { name: 'Actions for hyperion-01' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Configure fencing/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Configure fencing')).toBeInTheDocument();

    // Switch mode to IPMI / Redfish
    fireEvent.click(within(dialog).getByRole('button', { name: 'Fencing mode' }));
    fireEvent.click(screen.getByRole('option', { name: /IPMI \/ Redfish/i }));

    // Save without URL -> shows validation error
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save fencing' }));
    expect(
      await within(dialog).findByText(/Enter a valid HTTPS Redfish endpoint URL/i),
    ).toBeInTheDocument();
    expect(updateFencingMut).not.toHaveBeenCalled();

    // Fill valid Redfish inputs
    fireEvent.change(within(dialog).getByLabelText(/Redfish \/ BMC URL/i), {
      target: { value: 'https://10.0.10.101' },
    });
    fireEvent.change(within(dialog).getByLabelText('BMC username'), {
      target: { value: 'admin' },
    });
    fireEvent.change(within(dialog).getByLabelText('BMC password'), {
      target: { value: 'secret123' },
    });

    fireEvent.click(within(dialog).getByRole('button', { name: 'Save fencing' }));

    await waitFor(() => {
      expect(updateFencingMut).toHaveBeenCalledWith({
        variables: {
          nodeId: 'node-master-001',
          mode: 'ipmi',
          bmcConfig: {
            url: 'https://10.0.10.101',
            username: 'admin',
            password: 'secret123',
            systemId: null,
            insecureSkipVerify: false,
          },
        },
      });
    });
    expect(mockUseToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'success', title: 'Fencing updated' }),
    );
  });

  it('opens EditNodeLabelsDialog, applies preset, and saves parsed labels', async () => {
    render(<InfrastructurePage />);

    fireEvent.click(screen.getByRole('button', { name: 'Actions for hyperion-01' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Edit labels/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Edit labels')).toBeInTheDocument();

    // Apply preset + zone=rack-a
    fireEvent.click(within(dialog).getByRole('button', { name: '+ zone=rack-a' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save labels' }));

    await waitFor(() => {
      expect(updateLabelsMut).toHaveBeenCalledWith({
        variables: {
          id: 'node-master-001',
          labels: { gpu: true, tier: 'primary', zone: 'rack-a' },
        },
      });
    });
    expect(mockUseToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'success', title: 'Labels updated' }),
    );
  });

  it('opens NodeVmsDialog showing only VMs assigned to that host', async () => {
    render(<InfrastructurePage />);

    fireEvent.click(screen.getByRole('button', { name: 'Actions for hyperion-01' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /View desktops/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('VMs on hyperion-01')).toBeInTheDocument();
    expect(within(dialog).getByText('Eng-Win11-01')).toBeInTheDocument();
    expect(within(dialog).getByText('Eng-Ubuntu-02')).toBeInTheDocument();
    expect(within(dialog).queryByText('Other-Node-VM')).not.toBeInTheDocument();

    fireEvent.click(within(dialog).getByText('Close').closest('button'));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('handles Decommission, Remove from cluster, Reconnect, Stranded VM recovery, and Refresh', async () => {
    render(<InfrastructurePage />);

    // 1. Decommission compute-offline (non-master, not yet decommissioned)
    fireEvent.click(screen.getByRole('button', { name: 'Actions for compute-stale' }));
    // Remove item must be disabled because node is NOT drained
    const disabledRemove = await screen.findByRole('menuitem', {
      name: /Remove \(drain 2 desktops first\)/i,
    });
    expect(disabledRemove).toBeDisabled();

    fireEvent.click(screen.getByRole('menuitem', { name: /Decommission \(revoke cert\)/i }));
    const decommDialog = await screen.findByRole('dialog');
    expect(within(decommDialog).getByText(/2 desktops currently running will be POWERED OFF/)).toBeInTheDocument();
    fireEvent.click(within(decommDialog).getByRole('button', { name: 'Decommission' }));

    await waitFor(() => {
      expect(rejectNodeMut).toHaveBeenCalledWith({
        variables: { id: 'node-offline-003', stopRunningVms: true },
      });
    });

    // 2. Remove drained compute-maint from cluster
    fireEvent.click(screen.getByRole('button', { name: 'Actions for compute-maint' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Remove from cluster/i }));
    const removeDialog = await screen.findByRole('dialog');
    fireEvent.click(within(removeDialog).getByRole('button', { name: 'Remove from cluster' }));

    await waitFor(() => {
      expect(deleteNodeMut).toHaveBeenCalledWith({
        variables: { id: 'node-maint-002', stopRunningVms: false },
      });
    });

    // 3. Reconnect offline active host -> refetches + shows info toast
    const table = screen.getByRole('table');
    const offlineRow = within(table).getByText('compute-stale').closest('tr');
    fireEvent.click(within(offlineRow).getByRole('button', { name: /Reconnect/i }));
    await waitFor(() => {
      expect(mockUseToast).toHaveBeenCalledWith(
        expect.objectContaining({ variant: 'info', title: 'Checked "compute-stale"' }),
      );
    });

    // 4. Reconnect decommissioned host -> opens AddNodeDialog with re-enrollment toast
    const retiredRow = within(table).getByText('compute-retired').closest('tr');
    fireEvent.click(within(retiredRow).getByRole('button', { name: /Reconnect/i }));
    expect(await screen.findByText('Add node to cluster')).toBeInTheDocument();
    expect(mockUseToast).toHaveBeenCalledWith(
      expect.objectContaining({ variant: 'info', title: 'Re-enrollment required' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // 5. StrandedVmsBanner confirmation flow
    fireEvent.click(
      screen.getByRole('button', {
        name: /Confirm host is powered off and start VMs on another node/i,
      }),
    );
    const recoverDialog = await screen.findByRole('dialog');
    const confirmRecoverBtn = within(recoverDialog).getByRole('button', {
      name: /Confirm host is powered off and start VMs on another node/i,
    });
    expect(confirmRecoverBtn).toBeDisabled();

    fireEvent.click(within(recoverDialog).getByRole('checkbox'));
    expect(confirmRecoverBtn).not.toBeDisabled();
    fireEvent.click(confirmRecoverBtn);

    await waitFor(() => {
      expect(confirmHostDownMut).toHaveBeenCalledWith({
        variables: { nodeId: 'node-offline-003' },
      });
    });

    // 6. Top-level Refresh button
    refetchResources.mockClear();
    refetchNodes.mockClear();
    refetchHa.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /^Refresh$/i }));
    expect(refetchResources).toHaveBeenCalledTimes(1);
    expect(refetchNodes).toHaveBeenCalledTimes(1);
    expect(refetchHa).toHaveBeenCalledTimes(1);
  });

  it('subscribes to realtime "nodes" and "vms" socket events via useRealtimeRefetch', () => {
    render(<InfrastructurePage />);

    const subscribedResources = socketRegistry.subscribeToAllResourceEvents.mock.calls.map(
      (call) => call[0],
    );
    expect(subscribedResources).toContain('nodes');
    expect(subscribedResources).toContain('vms');

    refetchNodes.mockClear();
    refetchHa.mockClear();
    refetchResources.mockClear();
    refetchGpuPool.mockClear();

    act(() => {
      emitAllResourceEvent('nodes', 'update', { status: 'ok', data: { id: 'node-master-001' } });
    });
    expect(refetchNodes).toHaveBeenCalledTimes(1);
    expect(refetchHa).toHaveBeenCalledTimes(1);

    act(() => {
      emitAllResourceEvent('vms', 'power_on', { status: 'ok', data: { id: 'vm-101' } });
    });
    expect(refetchResources).toHaveBeenCalledTimes(1);
    expect(refetchGpuPool).toHaveBeenCalledTimes(1);
  });

  it('renders loading, error, fallback local host, and read-only permission states', () => {
    // 1. Loading state
    setupInfraMocks({
      resources: { data: undefined, loading: true, error: null },
      nodes: { data: undefined, loading: true, error: null },
      ha: { data: undefined, loading: true, error: null },
      pending: { data: undefined, loading: false, error: null },
    });
    const { unmount } = render(<InfrastructurePage />);
    expect(screen.getByRole('button', { name: /^Refresh$/i })).toBeDisabled();
    unmount();

    // 2. Resource error state with Retry
    setupInfraMocks({
      resources: { data: undefined, loading: false, error: new Error('RPC timeout') },
      nodes: { data: undefined, loading: false, error: new Error('Nodes failed') },
      ha: { data: undefined, loading: false, error: new Error('HA unreachable') },
      pending: { data: { pendingNodes: [] }, loading: false, error: null },
    });
    const { unmount: unmountErr } = render(<InfrastructurePage />);
    expect(screen.getByText('Infrastructure data unavailable')).toBeInTheDocument();
    expect(screen.getByText('HA cluster status unavailable')).toBeInTheDocument();
    expect(screen.getByText('Host inventory unavailable')).toBeInTheDocument();

    const retryButtons = screen.getAllByRole('button', { name: 'Retry' });
    retryButtons.forEach((btn) => fireEvent.click(btn));
    expect(refetchResources).toHaveBeenCalled();
    expect(refetchNodes).toHaveBeenCalled();
    expect(refetchHa).toHaveBeenCalled();
    unmountErr();

    // 3. Empty nodes falls back to Local host row + read-only permission hides Join Host & menus
    mockCan.mockImplementation((perm) => perm === 'node:view');
    setupInfraMocks({
      nodes: { data: { nodes: [], nodeInventorySummary: null }, loading: false, error: null },
      ha: { data: { clusterHaStatus: null }, loading: false, error: null },
      pending: { data: { pendingNodes: [] }, loading: false, error: null },
    });
    render(<InfrastructurePage />);
    expect(screen.getByText('Local host')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Join Host/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Actions for/i })).not.toBeInTheDocument();
  });

  it('supports PendingNodesSection Reject confirmation dialog and degraded HA storage warning', async () => {
    rejectNodeMut.mockImplementation(({ onCompleted }) => {
      onCompleted?.();
      return Promise.resolve({ data: { rejectNode: true } });
    });

    setupInfraMocks({
      ha: {
        data: {
          clusterHaStatus: {
            ...HA_STATUS_FIXTURE.clusterHaStatus,
            quorum: {
              healthy: false,
              status: 'degraded',
              activeMembers: 2,
              totalMembers: 3,
              message: '1 quorum node offline',
            },
            sharedStorage: {
              ...HA_STATUS_FIXTURE.clusterHaStatus.sharedStorage,
              connected: false,
              warning: null,
            },
          },
        },
        loading: false,
        error: null,
      },
    });

    render(<InfrastructurePage />);

    expect(
      screen.getByText(/2\/3 — Degraded: no tolerance for another failure/),
    ).toBeInTheDocument();
    expect(screen.getByText('Shared storage disconnected')).toBeInTheDocument();

    // Click Reject on pending node -> confirm dialog -> calls rejectNode
    fireEvent.click(screen.getByRole('button', { name: /^Reject$/i }));
    const rejectDialog = await screen.findByRole('dialog');
    expect(within(rejectDialog).getByText('Reject "compute-new-05"?')).toBeInTheDocument();
    fireEvent.click(within(rejectDialog).getByRole('button', { name: 'Reject node' }));

    await waitFor(() => {
      expect(rejectNodeMut).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'pending-01' } }),
      );
    });
  });
});

// ===========================================================================
// 2. StoragePage
// ===========================================================================

describe('StoragePage (src/app/storage/page.js)', () => {
  let refetchResources;
  let refetchSummary;
  let refetchRecs;
  let refetchGolden;
  let refetchHa;

  let deleteGoldenImageMut;
  let performDiskCleanupMut;
  let dismissRecommendationMut;

  function setupStorageMocks(overrides = {}) {
    const cfg = {
      resources: { data: SYSTEM_RESOURCES_FIXTURE, loading: false, error: null },
      summary: {
        data: { fleetRecommendationsSummary: { reclaimableDiskGB: 14.5 } },
        loading: false,
        error: null,
      },
      recs: {
        data: {
          globalPendingRecommendations: [
            {
              id: 'rec-1',
              type: 'disk_cleanup',
              machineId: 'vm-run-1',
              machineName: 'Win11-Workstation',
              text: 'Temp folder is consuming 6.2 GB',
              actionText: 'Clear temp & caches',
              data: { reclaimableGB: 6.2 },
            },
            {
              id: 'rec-2',
              type: 'storage_cleanup',
              machineId: 'vm-off-2',
              machineName: 'Stopped-Desktop',
              text: 'Old cache files detected',
              data: { reclaimableGB: 4.0 },
            },
          ],
        },
        loading: false,
        error: null,
      },
      golden: {
        data: {
          goldenImages: [
            {
              id: 'gi-ref-1',
              name: 'active-referenced',
              osType: 'WINDOWS_11',
              status: 'PUBLISHED',
              sizeBytes: 20 * GB,
              createdAt: '2026-12-01T00:00:00.000Z',
              version: 1,
            },
            {
              id: 'gi-dep-2',
              name: 'old-win10',
              osType: 'WINDOWS_10',
              status: 'DEPRECATED',
              sizeBytes: 12 * GB,
              createdAt: '2026-10-15T00:00:00.000Z',
              deprecatedAt: '2026-11-01T00:00:00.000Z',
              version: 2,
            },
            {
              id: 'gi-orphan-3',
              name: 'unreferenced-ubuntu',
              osType: 'UBUNTU',
              status: 'PUBLISHED',
              sizeBytes: 8 * GB,
              createdAt: '2026-12-10T00:00:00.000Z',
              version: 1,
            },
          ],
        },
        loading: false,
        error: null,
      },
      templates: {
        data: { machineTemplates: [{ id: 'tpl-1', goldenImageId: 'gi-ref-1' }] },
        loading: false,
        error: null,
      },
      ha: { data: HA_STATUS_FIXTURE, loading: false, error: null },
      vms: [
        { id: 'vm-run-1', name: 'Win11-Workstation', status: 'running', os: 'windows11' },
        { id: 'vm-off-2', name: 'Stopped-Desktop', status: 'off', os: 'windows11' },
        { id: 'vm-run-3', name: 'Ubuntu-Dev', status: 'running', os: 'ubuntu' },
      ],
      ...overrides,
    };

    refetchResources = vi.fn().mockResolvedValue({ data: cfg.resources.data });
    refetchSummary = vi.fn().mockResolvedValue({ data: cfg.summary.data });
    refetchRecs = vi.fn().mockResolvedValue({ data: cfg.recs.data });
    refetchGolden = vi.fn().mockResolvedValue({ data: cfg.golden.data });
    refetchHa = vi.fn().mockResolvedValue({ data: cfg.ha.data });

    deleteGoldenImageMut = vi.fn().mockResolvedValue({ data: { deleteGoldenImage: true } });
    performDiskCleanupMut = vi.fn().mockResolvedValue({
      data: { performDiskCleanup: { success: true, message: 'Cleaned' } },
    });
    dismissRecommendationMut = vi.fn().mockResolvedValue({ data: { dismissRecommendation: true } });

    mockGqlHooks.useGetSystemResourcesQuery.mockImplementation(() => ({
      ...cfg.resources,
      refetch: refetchResources,
    }));
    mockGqlHooks.useFleetRecommendationsSummaryQuery.mockImplementation(() => ({
      ...cfg.summary,
      refetch: refetchSummary,
    }));
    mockGqlHooks.useGlobalPendingRecommendationsQuery.mockImplementation(() => ({
      ...cfg.recs,
      refetch: refetchRecs,
    }));
    mockGqlHooks.useMachineTemplatesQuery.mockImplementation(() => cfg.templates);
    mockGqlHooks.usePerformDiskCleanupMutation.mockImplementation(() => [
      performDiskCleanupMut,
      { loading: false },
    ]);
    mockGqlHooks.useDismissRecommendationMutation.mockImplementation(() => [
      dismissRecommendationMut,
      { loading: false },
    ]);

    mockUseEnsureData.mockImplementation(() => ({ data: cfg.vms }));

    mockUseQuery.mockImplementation((doc, opts) => {
      const op = getOperationName(doc);
      if (op === 'StorageGoldenImages') return { ...cfg.golden, refetch: refetchGolden };
      if (op === 'GetClusterHaStatus') {
        if (opts?.skip) return { data: undefined, loading: false, error: null, refetch: refetchHa };
        return { ...cfg.ha, refetch: refetchHa };
      }
      return { data: undefined, loading: false, error: null, refetch: vi.fn() };
    });

    mockUseMutation.mockImplementation((doc) => {
      const op = getOperationName(doc);
      if (op === 'StorageDeleteGoldenImage') return [deleteGoldenImageMut, { loading: false }];
      return [vi.fn(), { loading: false }];
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    resetSocketRegistry();
    mockCan.mockReturnValue(true);
    setupStorageMocks();
  });

  it('renders Local Host Storage and HA Shared Storage pool cards and inventory table', () => {
    render(<StoragePage />);

    expect(screen.getByRole('heading', { name: 'Storage' })).toBeInTheDocument();
    expect(screen.getByText(/2 pools ·/)).toBeInTheDocument();

    // Both pool cards + details table render
    expect(screen.getAllByText('Local Host Storage').length).toBe(2);
    expect(screen.getAllByText('HA Shared Storage').length).toBe(2);
    expect(screen.getByText('INFINIBAY_BASE_DIR')).toBeInTheDocument();
    expect(screen.getByText('/mnt/infinibay-nfs')).toBeInTheDocument();
    expect(screen.getByText(/Compacted & clean/i)).toBeInTheDocument();

    // Action buttons for local (has reclaimable items) and shared (clean)
    expect(screen.getByRole('button', { name: /Inspect & Reclaim/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Inspect Pool/i })).toBeInTheDocument();
  });

  it('opens SmartStorageReclaimModal, toggles selection, and executes golden image deletion + guest disk cleanup', async () => {
    render(<StoragePage />);

    fireEvent.click(screen.getByRole('button', { name: /Inspect & Reclaim/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Smart Storage Reclaim — Local Host Storage/)).toBeInTheDocument();

    // Referenced published golden image must NOT be listed
    expect(within(dialog).queryByText(/active-referenced/)).not.toBeInTheDocument();
    // Deprecated, unreferenced, disk rec (running & stopped), and running Linux VM temp cache ARE listed
    expect(within(dialog).getByText(/Orphaned Golden Image: old-win10 \(v2\)/)).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Orphaned Golden Image: unreferenced-ubuntu \(v1\)/),
    ).toBeInTheDocument();
    expect(within(dialog).getByText(/Disk Cleanup: Win11-Workstation/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Disk Cleanup: Stopped-Desktop/)).toBeInTheDocument();
    expect(within(dialog).getByText(/OS Temp & Package Cache: Ubuntu-Dev/)).toBeInTheDocument();

    // Stopped desktop item is disabled with reason
    const stoppedItemBtn = within(dialog)
      .getByText(/Disk Cleanup: Stopped-Desktop/)
      .closest('button');
    expect(stoppedItemBtn).toBeDisabled();
    expect(within(dialog).getByText(/Start desktop to run guest cleanup/)).toBeInTheDocument();

    // Select all -> Unselect all -> select 2 specific items (deprecated image + Win11 disk rec)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Select all' }));
    expect(within(dialog).getByRole('button', { name: 'Unselect all' })).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Unselect all' }));
    expect(within(dialog).getByRole('button', { name: /Clean 0 items/i })).toBeDisabled();

    fireEvent.click(
      within(dialog).getByText(/Orphaned Golden Image: old-win10 \(v2\)/).closest('button'),
    );
    fireEvent.click(within(dialog).getByText(/Disk Cleanup: Win11-Workstation/).closest('button'));

    const reclaimBtn = within(dialog).getByRole('button', { name: /Reclaim 18\.2 GB/i });
    expect(reclaimBtn).not.toBeDisabled();
    fireEvent.click(reclaimBtn);

    await waitFor(() => {
      expect(deleteGoldenImageMut).toHaveBeenCalledWith({ variables: { id: 'gi-dep-2' } });
      expect(performDiskCleanupMut).toHaveBeenCalledWith({
        variables: {
          vmId: 'vm-run-1',
          drive: 'C:',
          targets: ['temp', 'cache', 'recycle_bin'],
        },
      });
      expect(dismissRecommendationMut).toHaveBeenCalledWith({ variables: { id: 'rec-1' } });
    });

    expect(mockSonnerToast.success).toHaveBeenCalledWith(
      expect.stringContaining('Reclaimed ~18.2 GB from Local Host Storage'),
      expect.any(Object),
    );
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('surfaces partial reclaim failure as a warning toast and keeps modal open', async () => {
    deleteGoldenImageMut.mockResolvedValueOnce({ data: { deleteGoldenImage: false } });

    render(<StoragePage />);
    fireEvent.click(screen.getByRole('button', { name: /Inspect & Reclaim/i }));

    const dialog = await screen.findByRole('dialog');
    // Recommended items (old-win10, Win11-Workstation, Ubuntu-Dev) are pre-selected
    fireEvent.click(within(dialog).getByRole('button', { name: /Reclaim /i }));

    await waitFor(() => {
      expect(mockSonnerToast.warning).toHaveBeenCalledWith(
        expect.stringContaining('1 failed'),
        expect.objectContaining({
          description: expect.stringContaining('Server refused to delete'),
        }),
      );
    });
    // Modal stays open so user sees remaining items
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows compacted EmptyState when inspecting a clean pool', async () => {
    render(<StoragePage />);

    fireEvent.click(screen.getByRole('button', { name: /Inspect Pool/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Pool is compacted and clean')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Clean 0 items/i })).toBeDisabled();
  });

  it('refreshes all storage queries on Refresh click and realtime "vms" WebSocket events', () => {
    render(<StoragePage />);

    const subscribed = socketRegistry.subscribeToAllResourceEvents.mock.calls.map((c) => c[0]);
    expect(subscribed).toContain('vms');

    fireEvent.click(screen.getByRole('button', { name: /^Refresh$/i }));
    expect(refetchResources).toHaveBeenCalledTimes(1);
    expect(refetchSummary).toHaveBeenCalledTimes(1);
    expect(refetchRecs).toHaveBeenCalledTimes(1);
    expect(refetchGolden).toHaveBeenCalledTimes(1);
    expect(refetchHa).toHaveBeenCalledTimes(1);

    refetchResources.mockClear();
    refetchGolden.mockClear();

    act(() => {
      emitAllResourceEvent('vms', 'delete', { status: 'ok', data: { id: 'vm-run-1' } });
    });
    expect(refetchResources).toHaveBeenCalledTimes(1);
    expect(refetchGolden).toHaveBeenCalledTimes(1);
  });

  it('renders loading, error with Retry, and empty pool states', () => {
    // 1. Loading
    setupStorageMocks({
      resources: { data: undefined, loading: true, error: null },
      ha: { data: undefined, loading: false, error: null },
    });
    const { unmount } = render(<StoragePage />);
    expect(screen.getByRole('button', { name: /^Refresh$/i })).toBeDisabled();
    unmount();

    // 2. Error
    setupStorageMocks({
      resources: { data: undefined, loading: false, error: new Error('Disk telemetry offline') },
      ha: { data: undefined, loading: false, error: null },
    });
    const { unmount: unmountErr } = render(<StoragePage />);
    expect(screen.getByText("Couldn't load storage")).toBeInTheDocument();
    expect(screen.getByText('Disk telemetry offline')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    expect(refetchResources).toHaveBeenCalledTimes(1);
    unmountErr();

    // 3. Empty
    setupStorageMocks({
      resources: { data: { getSystemResources: { disk: null } }, loading: false, error: null },
      ha: { data: { clusterHaStatus: { sharedStorage: null } }, loading: false, error: null },
    });
    const { unmount: unmountEmpty } = render(<StoragePage />);
    expect(screen.getByText('No storage pools detected')).toBeInTheDocument();
    unmountEmpty();

    // 4. Stale local pool + Offline HA shared storage chips
    setupStorageMocks({
      resources: { data: SYSTEM_RESOURCES_FIXTURE, loading: false, error: new Error('Stale cache') },
      ha: {
        data: {
          clusterHaStatus: {
            ...HA_STATUS_FIXTURE.clusterHaStatus,
            sharedStorage: {
              ...HA_STATUS_FIXTURE.clusterHaStatus.sharedStorage,
              connected: false,
            },
          },
        },
        loading: false,
        error: null,
      },
    });
    render(<StoragePage />);
    expect(screen.getAllByText('Stale').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Offline').length).toBeGreaterThanOrEqual(2);
  });
});

// ===========================================================================
// 3. ImagesPage
// ===========================================================================

describe('ImagesPage (src/app/images/page.js)', () => {
  let checkStatusMock;
  let startIsoDownloadMut;
  let cancelIsoDownloadMut;

  function renderImagesPage({ vms = [], templates = [] } = {}) {
    const store = createReduxStore({ vms, templates });
    return render(
      <Provider store={store}>
        <ImagesPage />
      </Provider>,
    );
  }

  function setupImagesMocks({
    images = GOLDEN_IMAGES_FIXTURE,
    imagesError = null,
    isosReady = true,
    availableOS = ['WINDOWS11', 'UBUNTU'],
  } = {}) {
    checkStatusMock = vi.fn().mockResolvedValue(undefined);
    startIsoDownloadMut = vi.fn().mockResolvedValue({ data: { startOSIsoDownload: true } });
    cancelIsoDownloadMut = vi.fn().mockResolvedValue({ data: { cancelOSIsoDownload: true } });

    mockUseSystemStatus.mockReturnValue({
      isReady: isosReady,
      availableOS,
      checkStatus: checkStatusMock,
      loading: false,
      isError: false,
    });

    if (imagesError) {
      mockDirectClientQuery.mockRejectedValue(imagesError);
    } else {
      mockDirectClientQuery.mockResolvedValue({
        data: { goldenImages: images },
      });
    }

    mockDirectClientMutate.mockImplementation(async ({ mutation, variables }) => {
      const op = getOperationName(mutation);
      if (op === 'PublishGoldenImage') {
        return {
          data: { publishGoldenImage: { success: true, image: { id: variables.id, status: 'PUBLISHED' } } },
        };
      }
      if (op === 'DeprecateGoldenImage') {
        return {
          data: {
            deprecateGoldenImage: { success: true, image: { id: variables.id, status: 'DEPRECATED' } },
          },
        };
      }
      if (op === 'RetryBuildGoldenImage') {
        return {
          data: {
            retryBuildGoldenImage: { success: true, image: { id: variables.id, status: 'BUILDING' } },
          },
        };
      }
      if (op === 'DeleteGoldenImage') {
        return { data: { deleteGoldenImage: true } };
      }
      if (op === 'CaptureGoldenImageFromMachine') {
        return {
          data: { captureGoldenImageFromMachine: { success: true, image: { id: 'gi-new-1' } } },
        };
      }
      if (op === 'CreateGoldenImageFromTemplate') {
        return {
          data: { createGoldenImageFromTemplate: { success: true, image: { id: 'gi-new-2' } } },
        };
      }
      return { data: {} };
    });

    mockUseMutation.mockImplementation((doc) => {
      const op = getOperationName(doc);
      if (op === 'SetupStartOSIsoDownload') return [startIsoDownloadMut, { loading: false }];
      if (op === 'SetupCancelOSIsoDownload') return [cancelIsoDownloadMut, { loading: false }];
      return [vi.fn(), { loading: false }];
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    resetSocketRegistry();
    stateBag.searchParams = new URLSearchParams();
    setupImagesMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders Base OS ISOs tab, supports Auto-Download + Cancel, ISO upload validation, and tab switch', async () => {
    setupImagesMocks({ isosReady: false, availableOS: ['WINDOWS11'] });
    mockAxiosPost.mockResolvedValue({ status: 200, data: 'ok' });

    renderImagesPage();

    expect(screen.getByRole('heading', { name: 'Images & ISOs' })).toBeInTheDocument();
    expect(screen.getByText(/No base OS ISOs are available yet/)).toBeInTheDocument();
    expect(screen.getByText('Windows 11')).toBeInTheDocument();
    expect(screen.getByText('Ubuntu 24.04 LTS')).toBeInTheDocument();
    expect(screen.getByText('Fedora Workstation')).toBeInTheDocument();

    // Auto-Download Ubuntu -> shows Downloading state & Cancel Download button
    const autoDownloadBtns = screen.getAllByRole('button', { name: /Auto-Download/i });
    fireEvent.click(autoDownloadBtns[0]);

    await waitFor(() => {
      expect(startIsoDownloadMut).toHaveBeenCalledWith({ variables: { os: 'ubuntu' } });
    });
    expect(mockSonnerToast.info).toHaveBeenCalledWith('Started Ubuntu 24.04 LTS ISO auto-download');

    const cancelBtn = await screen.findByRole('button', { name: /Cancel Download/i });
    fireEvent.click(cancelBtn);
    await waitFor(() => {
      expect(cancelIsoDownloadMut).toHaveBeenCalledWith({ variables: { os: 'ubuntu' } });
    });

    // File validation rejects non-.iso, accepts .iso and uploads via axios
    const fileInput = document.querySelector('input[type="file"]');
    fireEvent.change(fileInput, {
      target: { files: [new File(['abc'], 'notes.txt', { type: 'text/plain' })] },
    });
    expect(mockSonnerToast.error).toHaveBeenCalledWith('Please select a valid .iso file');

    // Click top-right Upload ISO to set selectedOS='windows11', then pick a valid .iso
    fireEvent.click(screen.getAllByRole('button', { name: /Upload ISO/i })[0]);
    fireEvent.change(fileInput, {
      target: { files: [new File(['iso-bytes'], 'win11.iso', { type: 'application/octet-stream' })] },
    });
    expect(await screen.findByText(/win11\.iso/)).toBeInTheDocument();
    expect(screen.getByText('Will replace existing ISO')).toBeInTheDocument();

    // Click the card's Upload ISO confirm button
    const confirmUploadBtn = screen.getByText(/win11\.iso/).closest('.studio-card');
    fireEvent.click(within(confirmUploadBtn).getByRole('button', { name: /Upload ISO/i }));

    await waitFor(() => {
      expect(mockAxiosPost).toHaveBeenCalledWith(
        expect.stringMatching(/\/isoUpload$/),
        expect.any(FormData),
        expect.objectContaining({ withCredentials: true }),
      );
    });
    expect(mockSonnerToast.success).toHaveBeenCalledWith('ISO uploaded successfully');

    // Switch to Golden Images tab
    fireEvent.click(screen.getByRole('button', { name: /Golden Images/i }));
    expect(mockRouterReplace).toHaveBeenCalledWith('/images?tab=golden');
  });

  it('renders Golden Images across all 5 statuses and filters accurately by status', async () => {
    stateBag.searchParams = new URLSearchParams('tab=golden');
    renderImagesPage();

    expect(await screen.findByText('win11-studio')).toBeInTheDocument();
    expect(screen.getByText('ubuntu-dev')).toBeInTheDocument();
    expect(screen.getByText('fedora-workstation')).toBeInTheDocument();
    expect(screen.getByText('win10-legacy')).toBeInTheDocument();

    // Family grouping: win11-studio has 2 versions (v1 published Current + v2 draft)
    expect(screen.getByText(/Windows 11 24H2 · 2 versions/)).toBeInTheDocument();
    expect(screen.getByText('v1 published')).toBeInTheDocument();
    expect(screen.getByText('Current')).toBeInTheDocument();

    // Filter buttons show counts across all 5 statuses
    const failedFilter = screen.getByRole('button', { name: /^Failed 1$/i });
    fireEvent.click(failedFilter);
    expect(screen.getByText('fedora-workstation')).toBeInTheDocument();
    expect(screen.queryByText('win11-studio')).not.toBeInTheDocument();
    expect(screen.queryByText('ubuntu-dev')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Deprecated 1$/i }));
    expect(screen.getByText('win10-legacy')).toBeInTheDocument();
    expect(screen.queryByText('fedora-workstation')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Building 1$/i }));
    expect(screen.getByText('ubuntu-dev')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^All 5$/i }));
    expect(screen.getByText('win11-studio')).toBeInTheDocument();
    expect(screen.getByText('win10-legacy')).toBeInTheDocument();
  });

  it('executes Publish, Retry, Deprecate, and Delete confirmation actions on Golden Images', async () => {
    stateBag.searchParams = new URLSearchParams('tab=golden');
    renderImagesPage();

    await screen.findByText('win11-studio');

    // 1. Publish draft v2
    const draftRow = document.querySelector('[data-row-id="gi-win-v2"]');
    fireEvent.click(within(draftRow).getByRole('button', { name: /^Publish$/i }));
    await waitFor(() => {
      expect(mockDirectClientMutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'gi-win-v2' } }),
      );
    });
    expect(mockSonnerToast.success).toHaveBeenCalledWith('Published win11-studio v2');

    // 2. Retry failed build
    const failedRow = document.querySelector('[data-row-id="gi-fedora-fail"]');
    fireEvent.click(within(failedRow).getByRole('button', { name: /^Retry$/i }));
    await waitFor(() => {
      expect(mockDirectClientMutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'gi-fedora-fail' } }),
      );
    });
    expect(mockSonnerToast.success).toHaveBeenCalledWith(
      'Retrying build for fedora-workstation v1',
    );

    // 3. Deprecate published v1 via row action menu
    const publishedRow = document.querySelector('[data-row-id="gi-win-v1"]');
    fireEvent.click(within(publishedRow).getByRole('button', { name: 'Image actions' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Deprecate/i }));
    await waitFor(() => {
      expect(mockDirectClientMutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'gi-win-v1' } }),
      );
    });
    expect(mockSonnerToast.success).toHaveBeenCalledWith('Deprecated win11-studio v1');

    // 4. Delete confirmation dialog -> Cancel first, then Confirm
    const depRow = document.querySelector('[data-row-id="gi-win10-dep"]');
    fireEvent.click(within(depRow).getByRole('button', { name: 'Image actions' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /Delete/i }));

    const deleteDialog = await screen.findByRole('dialog');
    expect(within(deleteDialog).getByText('Delete "win10-legacy v1"?')).toBeInTheDocument();
    fireEvent.click(within(deleteDialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Open again via card footer Delete v1 button and confirm
    const depCard = screen.getByText('win10-legacy').closest('.studio-card');
    fireEvent.click(within(depCard).getByRole('button', { name: /Delete v1/i }));
    const confirmDialog = await screen.findByRole('dialog');
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Delete Golden Image' }));

    await waitFor(() => {
      expect(mockDirectClientMutate).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'gi-win10-dep' } }),
      );
    });
    expect(mockSonnerToast.success).toHaveBeenCalledWith('Deleted win10-legacy v1');
  });

  it('opens CaptureGoldenImageModal for both Desktop capture and Blueprint build modes', async () => {
    stateBag.searchParams = new URLSearchParams('tab=golden');
    renderImagesPage({
      vms: [
        {
          id: 'vm-ready-1',
          name: 'Studio Win11',
          status: 'running',
          setupComplete: true,
          configuration: { os: 'windows11', storage: 80 },
          department: { name: 'Design' },
        },
      ],
      templates: [
        {
          id: 'tpl-ubuntu-1',
          name: 'Ubuntu Engineering',
          osType: 'ubuntu',
          cores: 4,
          ram: 8,
          storage: 60,
        },
      ],
    });

    await screen.findByText('win11-studio');

    // Open modal
    fireEvent.click(screen.getByRole('button', { name: /Capture Golden Image/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Capture Golden Image')).toBeInTheDocument();

    // Auto-filled from eligible running Windows VM + running warning shown
    expect(within(dialog).getByText(/is currently running/)).toBeInTheDocument();
    expect(within(dialog).getByText('Run Windows Sysprep Generalize')).toBeInTheDocument();
    const nameInput = within(dialog).getByPlaceholderText('e.g. win11-studio-2026-12');
    expect(nameInput).toHaveValue('studio-win11-golden');

    fireEvent.click(within(dialog).getByRole('button', { name: /Start Capture/i }));

    await waitFor(() => {
      expect(mockDirectClientMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            input: expect.objectContaining({
              machineId: 'vm-ready-1',
              name: 'studio-win11-golden',
              sanitizeUserData: true,
              destroySource: false,
            }),
          },
        }),
      );
    });
    expect(mockSonnerToast.success).toHaveBeenCalledWith(
      expect.stringContaining('Capture started'),
    );

    // Reopen and switch to Blueprint mode
    fireEvent.click(screen.getByRole('button', { name: /Capture Golden Image/i }));
    const bpDialog = await screen.findByRole('dialog');
    fireEvent.click(within(bpDialog).getByRole('button', { name: 'From Blueprint' }));
    fireEvent.click(within(bpDialog).getByRole('button', { name: 'Source blueprint' }));
    fireEvent.click(screen.getByRole('option', { name: /Ubuntu Engineering/i }));

    fireEvent.click(within(bpDialog).getByRole('button', { name: /Start Build/i }));

    await waitFor(() => {
      expect(mockDirectClientMutate).toHaveBeenCalledWith(
        expect.objectContaining({
          variables: {
            input: expect.objectContaining({
              templateId: 'tpl-ubuntu-1',
              name: 'ubuntu-engineering-golden',
            }),
          },
        }),
      );
    });
    expect(mockSonnerToast.success).toHaveBeenCalledWith(
      expect.stringContaining('Golden image build started'),
    );
  });

  it('auto-opens CaptureGoldenImageModal when ?capture=<vmId> query parameter is present', async () => {
    stateBag.searchParams = new URLSearchParams('capture=vm-prefill-99');
    renderImagesPage({
      vms: [
        {
          id: 'vm-prefill-99',
          name: 'Fedora Builder',
          status: 'off',
          setupComplete: true,
          configuration: { os: 'fedora', storage: 64 },
        },
      ],
    });

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Capture Golden Image')).toBeInTheDocument();
    expect(within(dialog).getByPlaceholderText('e.g. win11-studio-2026-12')).toHaveValue(
      'fedora-builder-golden',
    );
    expect(mockRouterReplace).toHaveBeenCalledWith('/images?tab=golden');
  });

  it('applies live WebSocket golden_images progress and update events to the UI and unsubscribes on unmount', async () => {
    stateBag.searchParams = new URLSearchParams('tab=golden');
    const { unmount } = renderImagesPage();

    await screen.findByText('ubuntu-dev');

    // Verify both WebSocket handlers are registered
    expect(socketRegistry.subscribeToResource).toHaveBeenCalledWith(
      'golden_images',
      'progress',
      expect.any(Function),
    );
    expect(socketRegistry.subscribeToResource).toHaveBeenCalledWith(
      'golden_images',
      'update',
      expect.any(Function),
    );

    const buildingRow = document.querySelector('[data-row-id="gi-ubuntu-build"]');
    expect(within(buildingRow).getByText('Building…')).toBeInTheDocument();

    // 1. Emit live progress event
    act(() => {
      emitResourceEvent('golden_images', 'progress', {
        data: { id: 'gi-ubuntu-build', progressPercent: 65, step: 'sealing' },
      });
    });

    expect(within(buildingRow).getByText('Sealing image · 65%')).toBeInTheDocument();

    // 2. Emit live update event transitioning BUILDING -> DRAFT
    // Note: Because images/page.js:437-447 calls fetchImages() synchronously after setImages(),
    // resolve the refetch with the updated status so the UI reflects the settled state as well.
    mockDirectClientQuery.mockResolvedValueOnce({
      data: {
        goldenImages: GOLDEN_IMAGES_FIXTURE.map((img) =>
          img.id === 'gi-ubuntu-build'
            ? { ...img, status: 'DRAFT', sizeBytes: 12 * GB }
            : img,
        ),
      },
    });

    act(() => {
      emitResourceEvent('golden_images', 'update', {
        data: { id: 'gi-ubuntu-build', status: 'DRAFT', sizeBytes: 12 * GB },
      });
    });

    await waitFor(() => {
      const updatedRow = document.querySelector('[data-row-id="gi-ubuntu-build"]');
      expect(within(updatedRow).getByText('Draft')).toBeInTheDocument();
      expect(within(updatedRow).getByRole('button', { name: /^Publish$/i })).toBeInTheDocument();
      expect(within(updatedRow).queryByText(/Sealing image/)).not.toBeInTheDocument();
    });

    // 3. Emit update for an unknown image ID -> triggers queued refetch without redundant refetch on known images
    const queryCallsBefore = mockDirectClientQuery.mock.calls.length;
    act(() => {
      emitResourceEvent('golden_images', 'update', {
        data: { id: 'gi-brand-new', status: 'BUILDING' },
      });
    });
    await waitFor(() => {
      expect(mockDirectClientQuery.mock.calls.length).toBeGreaterThan(queryCallsBefore);
    });

    // 4. Unmount cleans up subscriptions
    const progressSub = socketRegistry.subscribeToResource.mock.results[0].value;
    const updateSub = socketRegistry.subscribeToResource.mock.results[1].value;
    unmount();
    expect(progressSub).toHaveBeenCalledTimes(1);
    expect(updateSub).toHaveBeenCalledTimes(1);
  });

  it('renders loading, error with Retry, and empty states on the Golden Images tab', async () => {
    stateBag.searchParams = new URLSearchParams('tab=golden');

    // 1. Loading state (unresolved promise)
    mockDirectClientQuery.mockImplementationOnce(() => new Promise(() => {}));
    const { unmount: unmountLoad } = renderImagesPage();
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeDisabled();
    unmountLoad();

    // 2. Error state + Retry
    setupImagesMocks({ imagesError: new Error('GraphQL gateway down') });
    const { unmount: unmountErr } = renderImagesPage();
    expect(await screen.findByText('Couldn’t load golden images')).toBeInTheDocument();
    expect(screen.getByText('GraphQL gateway down')).toBeInTheDocument();

    setupImagesMocks({ images: [] });
    fireEvent.click(screen.getByRole('button', { name: /Retry|Try again/i }));

    // 3. Empty state after retry resolves empty
    expect(await screen.findByText('No Golden Images captured yet')).toBeInTheDocument();
    unmountErr();
  });

  it('polls ISO download status until completion and refreshes ISO readiness', async () => {
    vi.useFakeTimers();
    setupImagesMocks({ isosReady: true, availableOS: ['WINDOWS11'] });

    mockApolloClientQuery
      .mockResolvedValueOnce({
        data: {
          isoDownloadStatus: {
            os: 'ubuntu',
            state: 'downloading',
            receivedBytes: 512 * 1024 * 1024,
            totalBytes: 1024 * 1024 * 1024,
            error: null,
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          isoDownloadStatus: {
            os: 'ubuntu',
            state: 'done',
            receivedBytes: 1024 * 1024 * 1024,
            totalBytes: 1024 * 1024 * 1024,
            error: null,
          },
        },
      });

    renderImagesPage();

    const autoDownloadBtns = screen.getAllByRole('button', { name: /Auto-Download/i });
    await act(async () => {
      fireEvent.click(autoDownloadBtns[0]);
      await Promise.resolve();
    });

    expect(startIsoDownloadMut).toHaveBeenCalledWith({ variables: { os: 'ubuntu' } });

    // First poll tick -> downloading 50%
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1550);
    });
    expect(screen.getByText(/512\.00 MB \/ 1\.00 GB/)).toBeInTheDocument();

    // Second poll tick -> done -> calls checkStatus + success toast
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1550);
    });
    expect(checkStatusMock).toHaveBeenCalled();
    expect(mockSonnerToast.success).toHaveBeenCalledWith('Ubuntu 24.04 LTS ISO downloaded and ready');
  });
});
