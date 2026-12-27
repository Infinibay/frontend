'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  Page,
  Alert,
  Badge,
  Button,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogButtons,
  EmptyState,
  Menu,
  MenuItem,
  MenuSeparator,
  ResourceMeter,
  ResponsiveStack,
  Skeleton,
} from '@infinibay/harbor';
import { StatusChip } from '@/components/common/StatusChip';
import {
  Ban,
  Cpu,
  Database,
  HardDrive,
  MemoryStick,
  Monitor,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Server,
  Shield,
  Tag,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';

import {
  useGetNodeInventoryQuery,
  useGetSystemResourcesQuery,
  useSetNodeMaintenanceModeMutation,
  useRejectNodeMutation,
  useDeleteNodeMutation,
} from '@/gql/hooks';
import { GET_CLUSTER_HA_STATUS, extractHaGraphqlError } from '@/gql/ha';
import { useToast } from '@/hooks/use-toast';
import { usePermissions } from '@/hooks/usePermissions';
import { usePageHeader } from '@/hooks/usePageHeader';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import { PageHeader } from '@/components/common/PageHeader';
import { PendingNodesSection } from '@/components/infrastructure/PendingNodesSection';
import { GpuPoolCard } from '@/components/infrastructure/GpuPoolCard';
import { ClusterHealthBar } from '@/components/infrastructure/ClusterHealthBar';
import { StrandedVmsBanner } from '@/components/infrastructure/StrandedVmsBanner';
import { AddNodeDialog } from '@/components/infrastructure/AddNodeDialog';
import { ConfigureFencingDialog } from '@/components/infrastructure/ConfigureFencingDialog';
import { EditNodeLabelsDialog } from '@/components/infrastructure/EditNodeLabelsDialog';
import { DrainNodeDialog } from '@/components/infrastructure/DrainNodeDialog';
import { NodeVmsDialog } from '@/components/infrastructure/NodeVmsDialog';
import {
  formatCount,
  formatMemoryPairGB,
  formatStoragePairGB,
} from '@/utils/formatMetrics';

function pctUsed(total, available) {
  if (!total || total <= 0) return 0;
  return Math.round(((total - available) / total) * 100);
}

function pctDiskUsed(total, used) {
  if (!total || total <= 0) return 0;
  return Math.round((used / total) * 100);
}

function formatNumber(value, suffix = '') {
  return formatCount(value, suffix);
}

function formatRoleLabel(role) {
  const normalized = (role || '').toLowerCase();
  if (
    normalized === 'master' ||
    normalized === 'control-plane' ||
    normalized === 'control_plane'
  ) {
    return 'Control Plane';
  }
  if (normalized === 'witness') {
    return 'Witness';
  }
  return 'Compute';
}

function getFencingBadgeMeta(mode) {
  const normalized = (mode || 'manual').toLowerCase();
  if (normalized === 'ipmi') return { label: 'IPMI', tone: 'success' };
  if (normalized === 'watchdog') return { label: 'Watchdog', tone: 'success' };
  if (normalized === 'self_fence' || normalized === 'self-fence') {
    return { label: 'Self-Fence', tone: 'info' };
  }
  return { label: 'Manual', tone: 'warning' };
}

function getNodeStatusMeta(row) {
  if (row.maintenanceMode) {
    return { status: 'maintenance', label: 'Maintenance' };
  }
  if (row.lifecycle === 'rejected' || row.lifecycle === 'decommissioned') {
    return { status: 'offline', label: 'Decommissioned' };
  }
  const s = (row.status || '').toLowerCase();
  if (s === 'online') {
    return { status: 'online', label: 'Online' };
  }
  if (s === 'offline' || row.isStale) {
    return { status: 'offline', label: 'Offline' };
  }
  if (s === 'error') {
    return { status: 'error', label: 'Error' };
  }
  return { status: 'degraded', label: 'Degraded' };
}

function buildResources(resources) {
  if (!resources) return [];

  const cpuTotal = resources.cpu?.total ?? 0;
  const cpuUsed =
    resources.cpu?.usagePercent != null &&
    Number.isFinite(Number(resources.cpu.usagePercent))
      ? Math.min(100, Math.max(0, Math.round(Number(resources.cpu.usagePercent) * 10) / 10))
      : 0;

  const memTotal = resources.memory?.total ?? 0;
  const memUsedCount = Math.max(0, memTotal - (resources.memory?.available ?? 0));
  const memoryUsed = pctUsed(memTotal, resources.memory?.available);

  const diskUsed = pctDiskUsed(resources.disk?.total, resources.disk?.used);

  return [
    {
      label: 'CPU',
      value: cpuUsed,
      detail: `${formatNumber(cpuTotal)} cores`,
      icon: <Cpu size={14} />,
    },
    {
      label: 'Memory',
      value: memoryUsed,
      detail: formatMemoryPairGB(memUsedCount, memTotal),
      icon: <MemoryStick size={14} />,
    },
    {
      label: 'Storage',
      value: diskUsed,
      detail: formatStoragePairGB(resources.disk?.used, resources.disk?.total),
      icon: <HardDrive size={14} />,
    },
  ];
}

function formatUpdatedAt(value) {
  if (!value) return 'Never reported';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleString();
}

export default function InfrastructurePage() {
  const { toast } = useToast();
  const { can } = usePermissions();
  const canViewNodes = can('node:view');
  const canEditNodes = can('node:edit');

  const {
    data,
    loading,
    error,
    refetch,
  } = useGetSystemResourcesQuery({
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: false,
  });

  const {
    data: nodeData,
    loading: nodesLoading,
    error: nodesError,
    refetch: refetchNodes,
  } = useGetNodeInventoryQuery({
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: haData,
    error: haError,
    refetch: refetchHaStatus,
  } = useQuery(GET_CLUSTER_HA_STATUS, {
    fetchPolicy: 'cache-and-network',
    skip: !canViewNodes,
  });

  const refetchAllNodes = useCallback(async () => {
    await Promise.allSettled([
      refetchNodes(),
      canViewNodes ? refetchHaStatus() : Promise.resolve(),
    ]);
  }, [refetchNodes, refetchHaStatus, canViewNodes]);

  useRealtimeRefetch('nodes', refetchAllNodes, { minIntervalMs: 4000 });
  useRealtimeRefetch('vms', refetch, { minIntervalMs: 2000 });

  const [setNodeMaintenanceMode, { loading: maintenanceUpdating }] =
    useSetNodeMaintenanceModeMutation();
  const [rejectNode, { loading: rejecting }] = useRejectNodeMutation();
  const [deleteNode, { loading: deleting }] = useDeleteNodeMutation();

  const helpConfig = useMemo(
    () => ({
      title: 'Infrastructure',
      description: 'Monitor physical host capacity, HA cluster health, compute nodes, and shared GPUs.',
      icon: <Server size={20} />,
      sections: [
        {
          id: 'ha-cluster-health',
          title: 'HA cluster & fencing',
          icon: <Shield size={16} />,
          content: (
            <p>
              In HA mode, the top health bar tracks etcd quorum, floating VIP ownership, Patroni
              database replication, and NFSv4.2 shared storage. Nodes with <strong>Manual</strong>{' '}
              fencing mark VMs as stranded on failure to prevent disk split-brain corruption.
            </p>
          ),
        },
        {
          id: 'online-vs-stale',
          title: 'Host lifecycle & draining',
          icon: <Database size={16} />,
          content: (
            <p>
              Use <strong>Maintenance / Drain host</strong> to migrate desktops off a host before
              patching or removal. Offline hosts can be re-checked with <strong>Reconnect</strong>{' '}
              or removed once drained.
            </p>
          ),
        },
        {
          id: 'gpu-pool',
          title: 'InfiniGPU Shared Pool',
          icon: <Zap size={16} />,
          content: (
            <p>
              Displays physical NVIDIA, AMD, and Intel GPUs pooled across your host so multiple
              desktops can share GPU memory elastically with guaranteed minimums and burst limits.
            </p>
          ),
        },
      ],
      quickTips: [
        'Drain a host before removing it from the cluster',
        'Configure Watchdog or IPMI/Redfish fencing for unattended desktop failover',
        'Use Join Host to generate an HA join command and approve it via SAS',
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Infrastructure', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Infrastructure help',
    },
    [helpConfig],
  );

  // Dialog & action targets
  const [addNodeOpen, setAddNodeOpen] = useState(false);
  const [drainTarget, setDrainTarget] = useState(null);
  const [vmsTarget, setVmsTarget] = useState(null);
  const [labelsTarget, setLabelsTarget] = useState(null);
  const [fencingTarget, setFencingTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [reconnectingId, setReconnectingId] = useState(null);

  const handleReconnectHost = useCallback(
    async (row) => {
      if (row.lifecycle === 'rejected' || row.lifecycle === 'decommissioned') {
        setAddNodeOpen(true);
        toast({
          variant: 'info',
          title: 'Re-enrollment required',
          description: `"${row.name}" was previously decommissioned. Run a fresh join command on the host to reconnect it.`,
        });
        return;
      }

      setReconnectingId(row.id);
      try {
        await refetchAllNodes();
        toast({
          variant: 'info',
          title: `Checked "${row.name}"`,
          description:
            'Requested fresh heartbeat telemetry from the cluster. If the host remains offline, verify its agent service or use Join Host to re-enroll.',
        });
      } finally {
        setReconnectingId(null);
      }
    },
    [refetchAllNodes, toast],
  );

  const applyMaintenance = useCallback(
    async (node, enabled) => {
      try {
        await setNodeMaintenanceMode({ variables: { id: node.id, enabled } });
        await refetchAllNodes();
        toast({
          variant: 'success',
          title: enabled ? 'Maintenance enabled' : 'Maintenance disabled',
          description: enabled
            ? `${node.name} entered maintenance mode.`
            : `${node.name} resumed from maintenance.`,
        });
        return true;
      } catch (err) {
        const msg = extractHaGraphqlError(err, 'Failed to update maintenance mode.');
        if (msg) toast({ variant: 'error', title: 'Maintenance update failed', description: msg });
        return false;
      }
    },
    [setNodeMaintenanceMode, refetchAllNodes, toast],
  );

  const confirmReject = useCallback(async () => {
    if (!rejectTarget) return;
    try {
      await rejectNode({ variables: { id: rejectTarget.id, stopRunningVms: true } });
      await refetchAllNodes();
      toast({
        variant: 'success',
        title: 'Host decommissioned',
        description: `${rejectTarget.name} was drained and its cluster certificate was revoked.`,
      });
      setRejectTarget(null);
    } catch (err) {
      const msg = extractHaGraphqlError(err, 'Failed to decommission host.');
      if (msg) toast({ variant: 'error', title: 'Decommission failed', description: msg });
    }
  }, [rejectTarget, rejectNode, refetchAllNodes, toast]);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteNode({ variables: { id: deleteTarget.id, stopRunningVms: false } });
      await refetchAllNodes();
      toast({
        variant: 'success',
        title: 'Host removed',
        description: `${deleteTarget.name} was removed from the cluster.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      const msg = extractHaGraphqlError(err, 'Failed to remove host from cluster.');
      if (msg) toast({ variant: 'error', title: 'Removal failed', description: msg });
    }
  }, [deleteTarget, deleteNode, refetchAllNodes, toast]);

  const drainSummary = useCallback((t) => {
    const total = t?.machineCount ?? 0;
    if (total === 0) return null;
    const running = t?.runningMachineCount ?? 0;
    const vmWord = (n) => `${n} desktop${n === 1 ? '' : 's'}`;
    return running > 0
      ? `${vmWord(running)} currently running will be POWERED OFF, and all ${vmWord(total)} will be migrated to another host before the host is decommissioned.`
      : `${vmWord(total)} (stopped) will be migrated to another host before the host is decommissioned.`;
  }, []);

  const resources = data?.getSystemResources;
  const nodes = useMemo(() => nodeData?.nodes || [], [nodeData?.nodes]);
  const nodeSummary = nodeData?.nodeInventorySummary;
  const clusterStatus = haData?.clusterHaStatus || null;
  const haNodes = useMemo(() => clusterStatus?.nodes || [], [clusterStatus?.nodes]);
  const haNodeById = useMemo(() => {
    const map = new Map();
    for (const haNode of haNodes) {
      map.set(haNode.id, haNode);
    }
    return map;
  }, [haNodes]);

  const meters = useMemo(() => buildResources(resources), [resources]);

  const nodeRows = useMemo(() => {
    if (nodes.length > 0) {
      return nodes.map((node) => {
        const haNode = haNodeById.get(node.id);
        const isOnline = node.health === 'online';
        const degradedDisks = Math.max(0, node.diskCount - node.healthyDiskCount);
        const diskLabel =
          node.diskCount === 0
            ? 'No disks registered'
            : `${node.healthyDiskCount}/${node.diskCount} healthy${degradedDisks > 0 ? ` · ${degradedDisks} degraded` : ''}`;
        const totalRamGB = Math.round(node.ram / 1024);
        const usedRamGB = Math.max(0, totalRamGB - node.availableRamGB);
        const usedCores = Math.max(0, node.cores - node.availableCores);
        const cpuPressure = pctUsed(node.cores, node.availableCores);
        const memoryPressure = pctUsed(totalRamGB, node.availableRamGB);
        const normalizedRole = (haNode?.role || node.role || 'compute').toLowerCase();
        const isMaster = normalizedRole === 'master' || normalizedRole === 'control-plane';
        const lastReport = formatUpdatedAt(haNode?.lastHeartbeat || node.updatedAt);
        const isDrained = haNode?.drained ?? node.machineCount === 0;
        const gpuCount = haNode?.gpuCount ?? 0;

        return {
          id: node.id,
          name: node.name,
          role: normalizedRole,
          roleLabel: formatRoleLabel(normalizedRole),
          isMaster,
          isLocal: false,
          subtitle: lastReport,
          status: isOnline ? 'online' : 'offline',
          isOnline,
          isStale: !isOnline,
          lifecycle: node.status,
          machineCount: node.machineCount,
          runningMachineCount: node.runningMachineCount,
          maintenanceMode: haNode?.maintenanceMode ?? node.maintenanceMode,
          drained: isDrained,
          gpuCount,
          isGateway: Boolean(haNode?.isGateway),
          gatewayDepartments: haNode?.gatewayDepartments || [],
          haFencingMode: haNode?.haFencingMode || 'manual',
          hasBmcConfig: Boolean(haNode?.hasBmcConfig),
          bmcUrl: haNode?.bmcUrl || '',
          bmcSystemId: haNode?.bmcSystemId || '',
          bmcInsecureSkipVerify: Boolean(haNode?.bmcInsecureSkipVerify),
          strandedMachineCount: haNode?.strandedMachineCount ?? 0,
          labels: haNode?.labels || {},
          // Offline hosts show clean "—" instead of misleading 100% pressure or stale counts
          cpu: isOnline ? `${cpuPressure}% (${formatNumber(node.cores)}c)` : '—',
          cpuTitle: isOnline
            ? `${formatNumber(usedCores)} used of ${formatNumber(node.cores)} cores (${formatNumber(node.availableCores)} free)`
            : 'Host is offline',
          memory: isOnline ? `${formatNumber(usedRamGB)} / ${formatNumber(totalRamGB)} GB` : '—',
          memoryTitle: isOnline
            ? `${formatNumber(usedRamGB, ' GB')} used of ${formatNumber(totalRamGB, ' GB')} (${formatNumber(node.availableRamGB, ' GB')} free)`
            : 'Host is offline',
          storage: !isOnline
            ? '—'
            : node.diskCount === 0
              ? '—'
              : `${node.healthyDiskCount}/${node.diskCount} disks`,
          storageTitle: isOnline ? diskLabel : 'Host is offline',
          workload:
            normalizedRole === 'witness'
              ? '—'
              : `${formatNumber(node.runningMachineCount)} / ${formatNumber(node.machineCount)}`,
          workloadTitle:
            normalizedRole === 'witness'
              ? 'Witness node (quorum only)'
              : `${formatNumber(node.runningMachineCount)} running of ${formatNumber(node.machineCount)} total desktops`,
          pressure: isOnline ? Math.max(cpuPressure, memoryPressure) : null,
        };
      });
    }

    if (!resources) return [];

    const cpuUsedPct =
      resources.cpu?.usagePercent != null && Number.isFinite(Number(resources.cpu.usagePercent))
        ? Math.round(Number(resources.cpu.usagePercent))
        : pctUsed(resources.cpu?.total, resources.cpu?.available);
    const memTotal = resources.memory?.total ?? 0;
    const memUsed = Math.max(0, memTotal - (resources.memory?.available ?? 0));
    const memoryUsedPct = pctUsed(memTotal, resources.memory?.available);
    const diskUsedPct = pctDiskUsed(resources.disk?.total, resources.disk?.used);
    const highestUse = Math.max(cpuUsedPct, memoryUsedPct, diskUsedPct);
    const inventoryFailed = !!nodesError;

    return [
      {
        id: 'local',
        name: 'Local host',
        role: 'control-plane',
        roleLabel: 'Control Plane',
        isMaster: true,
        isLocal: true,
        subtitle: inventoryFailed
          ? 'Inventory unavailable — showing local telemetry only'
          : error
            ? 'Primary · stale local sample'
            : 'Primary · live local sample',
        status: error ? 'degraded' : 'online',
        isOnline: !error,
        isStale: Boolean(error),
        lifecycle: 'local',
        machineCount: 0,
        runningMachineCount: 0,
        maintenanceMode: false,
        drained: true,
        gpuCount: 0,
        isGateway: false,
        gatewayDepartments: [],
        haFencingMode: 'manual',
        hasBmcConfig: false,
        bmcUrl: '',
        bmcSystemId: '',
        bmcInsecureSkipVerify: false,
        strandedMachineCount: 0,
        labels: {},
        cpu: `${cpuUsedPct}% (${formatNumber(resources.cpu?.total)}c)`,
        cpuTitle: `${formatNumber(resources.cpu?.available)} free of ${formatNumber(resources.cpu?.total)} vCPU`,
        memory: `${formatNumber(memUsed)} / ${formatNumber(memTotal)} GB`,
        memoryTitle: `${formatNumber(resources.memory?.available, ' GB')} free of ${formatNumber(memTotal, ' GB')}`,
        storage: `${formatNumber(resources.disk?.used)} / ${formatNumber(resources.disk?.total)} GB`,
        storageTitle: `${formatNumber(resources.disk?.available, ' GB')} free of ${formatNumber(resources.disk?.total, ' GB')}`,
        workload: '—',
        workloadTitle: 'Local telemetry only',
        pressure: highestUse,
      },
    ];
  }, [nodes, haNodeById, resources, error, nodesError]);

  const onlineCount = nodeRows.filter((h) => h.isOnline).length;
  const offlineCount = Math.max(0, nodeRows.length - onlineCount);
  const hostCountText =
    nodeRows.length > 0
      ? `${nodeRows.length} ${nodeRows.length === 1 ? 'host' : 'hosts'} · ${onlineCount} online${offlineCount > 0 ? ` · ${offlineCount} offline` : ''}`
      : 'local host';

  const staleNonMasterNodes = useMemo(
    () =>
      nodeRows.filter(
        (row) => !row.isLocal && row.isStale && row.strandedMachineCount === 0,
      ),
    [nodeRows],
  );

  const haErrorMessage = useMemo(
    () => (haError ? extractHaGraphqlError(haError, 'Could not load HA cluster status.') : null),
    [haError],
  );

  const renderRowMenu = (row) => {
    if (row.isLocal || !canEditNodes) return null;
    const isWitness = row.role === 'witness';
    const alreadyDown = row.lifecycle === 'rejected' || row.lifecycle === 'decommissioned';
    const canRemove = Boolean(row.drained) && !deleting;

    return (
      <Menu
        align="end"
        trigger={
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Actions for ${row.name}`}
            icon={<MoreHorizontal size={14} />}
          />
        }
      >
        {!isWitness && row.maintenanceMode ? (
          <MenuItem
            disabled={maintenanceUpdating}
            onClick={() => applyMaintenance(row, false)}
          >
            <span className="inline-flex items-center gap-2">
              <Wrench size={13} /> Resume from maintenance
            </span>
          </MenuItem>
        ) : null}
        {!isWitness ? (
          <>
            <MenuItem
              disabled={maintenanceUpdating}
              onClick={() => setDrainTarget(row)}
            >
              <span className="inline-flex items-center gap-2">
                <Wrench size={13} /> {row.maintenanceMode ? 'Drain host' : 'Maintenance / Drain host'}
              </span>
            </MenuItem>
            <MenuItem onClick={() => setVmsTarget(row)}>
              <span className="inline-flex items-center gap-2">
                <Monitor size={13} /> View desktops
              </span>
            </MenuItem>
          </>
        ) : null}
        <MenuItem onClick={() => setLabelsTarget(row)}>
          <span className="inline-flex items-center gap-2">
            <Tag size={13} /> Edit labels
          </span>
        </MenuItem>
        {!isWitness ? (
          <MenuItem onClick={() => setFencingTarget(row)}>
            <span className="inline-flex items-center gap-2">
              <Shield size={13} /> Configure fencing
            </span>
          </MenuItem>
        ) : null}
        {!row.isMaster || row.isStale ? (
          <>
            <MenuSeparator />
            {!alreadyDown && !row.isMaster ? (
              <MenuItem
                danger
                disabled={rejecting}
                onClick={() => setRejectTarget(row)}
              >
                <span className="inline-flex items-center gap-2">
                  <Ban size={13} /> Decommission (revoke cert)
                </span>
              </MenuItem>
            ) : null}
            <MenuItem
              danger
              disabled={!canRemove}
              onClick={() => {
                if (row.drained) setDeleteTarget(row);
              }}
            >
              <span className="inline-flex items-center gap-2">
                <Trash2 size={13} />
                {row.drained
                  ? 'Remove from cluster'
                  : `Remove (drain ${row.machineCount} desktop${row.machineCount === 1 ? '' : 's'} first)`}
              </span>
            </MenuItem>
          </>
        ) : null}
      </Menu>
    );
  };

  return (
    <Page size="xl" gap="lg">
      <ResponsiveStack direction="col" gap={5}>
        <PageHeader
          title="Infrastructure"
          count={hostCountText}
          description="Physical cluster hosts, HA cluster health, and shared InfiniGPU capacity."
          primary={
            canEditNodes ? (
              <Button
                variant="primary"
                size="sm"
                icon={<Plus size={14} />}
                onClick={() => setAddNodeOpen(true)}
              >
                Join Host
              </Button>
            ) : undefined
          }
          secondary={
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={() => {
                refetch().catch(() => {});
                refetchAllNodes();
              }}
              disabled={(loading && !resources) || (nodesLoading && !nodeData?.nodes)}
            >
              Refresh
            </Button>
          }
        />

        {haErrorMessage && !clusterStatus ? (
          <Alert
            tone="warning"
            title="HA cluster status unavailable"
            actions={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => refetchHaStatus().catch(() => {})}
              >
                Retry
              </Button>
            }
          >
            {haErrorMessage}
          </Alert>
        ) : null}

        <ClusterHealthBar clusterStatus={clusterStatus} />

        <StrandedVmsBanner
          nodes={haNodes}
          totalStranded={clusterStatus?.totalStrandedMachines ?? 0}
          canEdit={canEditNodes}
          onRecovered={refetchAllNodes}
        />

        <PendingNodesSection />

        {nodesError ? (
          <Alert
            tone="warning"
            title="Host inventory unavailable"
            actions={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => refetchNodes().catch(() => {})}
              >
                Retry
              </Button>
            }
          >
            The registered host inventory could not be loaded — showing local host
            telemetry only. Maintenance controls and per-host health are unavailable
            until this recovers.
          </Alert>
        ) : null}

        {error && !resources ? (
          <div className="studio-card p-10">
            <EmptyState
              icon={<Server size={24} />}
              title="Infrastructure data unavailable"
              description="The backend could not read host resources."
              actions={
                <Button variant="primary" size="sm" onClick={() => refetch().catch(() => {})}>
                  Retry
                </Button>
              }
            />
          </div>
        ) : null}

        {loading && !resources ? (
          <div className="space-y-4">
            <div className="studio-card p-5"><Skeleton height={108} /></div>
            <div className="studio-card p-5"><Skeleton height={180} /></div>
          </div>
        ) : null}

        {resources ? (
          <>
            <ResponsiveStack
              direction={{ base: 'col', lg: 'row' }}
              gap={4}
              align="stretch"
            >
              <div className="flex-1 min-w-0 studio-card p-5">
                <ResponsiveStack direction="col" gap={3}>
                  <ResponsiveStack direction="row" gap={2} align="center" justify="between">
                    <ResponsiveStack direction="row" gap={2} align="center">
                      <Server size={16} className="text-accent" />
                      <span className="text-sm font-bold text-fg">Local Host Capacity</span>
                    </ResponsiveStack>
                    <Badge tone={error ? 'warning' : 'success'}>
                      {error ? 'Stale' : 'Live'}
                    </Badge>
                  </ResponsiveStack>
                  <ResourceMeter resources={meters} />
                </ResponsiveStack>
              </div>

              <div className="w-full lg:w-72 studio-card p-5 flex flex-col justify-between gap-3">
                <ResponsiveStack direction="row" gap={2} align="center">
                  <Database size={16} className="text-accent" />
                  <span className="text-sm font-bold text-fg">Cluster Summary</span>
                </ResponsiveStack>
                <div className="space-y-1">
                  <div className="text-3xl font-extrabold font-mono text-fg">
                    {formatNumber(
                      nodeSummary?.totalNodes > 0
                        ? nodeSummary.onlineNodes
                        : nodesError
                          ? 0
                          : 1,
                    )}
                    <span className="text-sm font-normal text-fg-muted ml-1.5">
                      / {formatNumber(nodeSummary?.totalNodes > 0 ? nodeSummary.totalNodes : 1)} online
                    </span>
                  </div>
                  <div className="text-xs text-fg-muted font-mono">
                    {formatNumber(nodeSummary?.totalCores ?? resources.cpu?.total)} total cores
                  </div>
                </div>
              </div>
            </ResponsiveStack>

            <GpuPoolCard />

            {staleNonMasterNodes.length > 0 ? (
              <Alert
                tone="info"
                title={
                  staleNonMasterNodes.length === 1
                    ? `1 offline host (${staleNonMasterNodes[0].name})`
                    : `${staleNonMasterNodes.length} offline hosts`
                }
              >
                Offline hosts are shown below without active telemetry. Use{' '}
                <strong>Reconnect</strong> to re-check heartbeats, or drain and remove retired hosts
                from the row menu.
              </Alert>
            ) : null}

            {/* Host Inventory — Offline hosts display clean "Offline" + "Reconnect", NEVER red "100% PRESSURE" */}
            <div className="studio-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-fg m-0">Host Inventory</h2>
                <span className="text-xs text-fg-muted font-mono">
                  {nodeRows.length} {nodeRows.length === 1 ? 'host' : 'hosts'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="clean-table">
                  <thead>
                    <tr>
                      <th>Host</th>
                      <th>Status</th>
                      <th>CPU</th>
                      <th>Memory</th>
                      <th>Disk</th>
                      <th>GPUs</th>
                      <th>Desktops</th>
                      <th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {nodeRows.map((row) => {
                      const statusMeta = getNodeStatusMeta(row);
                      const fencingMeta = getFencingBadgeMeta(row.haFencingMode);
                      const labelEntries = Object.entries(row.labels || {}).slice(0, 3);
                      const isOnline = row.isOnline;

                      return (
                        <tr key={row.id}>
                          <td>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-fg">{row.name}</span>
                              <Badge
                                tone={
                                  row.role === 'witness'
                                    ? 'neutral'
                                    : row.isMaster
                                      ? 'info'
                                      : 'neutral'
                                }
                              >
                                {row.roleLabel}
                              </Badge>
                              {row.isGateway ? (
                                <Badge
                                  tone="info"
                                  title={
                                    row.gatewayDepartments.length > 0
                                      ? `Department gateway: ${row.gatewayDepartments.join(', ')}`
                                      : 'Department gateway'
                                  }
                                >
                                  Gateway
                                </Badge>
                              ) : null}
                              {!row.isLocal && row.role !== 'witness' ? (
                                <Badge
                                  tone={fencingMeta.tone}
                                  title={`Fencing mode: ${row.haFencingMode}`}
                                >
                                  {fencingMeta.label}
                                </Badge>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                              <span className="text-[11px] font-mono text-fg-subtle">
                                {!row.isLocal ? `ID: ${row.id.slice(0, 8)} · ` : ''}
                                {row.subtitle}
                              </span>
                              {labelEntries.map(([k, v]) => (
                                <span
                                  key={k}
                                  className="rounded border border-border-subtle bg-surface-sunken px-1.5 py-0.5 font-mono text-[10px] text-fg-muted"
                                >
                                  {k}={String(v)}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td>
                            <StatusChip status={statusMeta.status} label={statusMeta.label} />
                          </td>
                          <td className="font-mono text-xs text-fg whitespace-nowrap" title={row.cpuTitle}>
                            {row.cpu}
                          </td>
                          <td className="font-mono text-xs text-fg whitespace-nowrap" title={row.memoryTitle}>
                            {row.memory}
                          </td>
                          <td className="font-mono text-xs text-fg whitespace-nowrap" title={row.storageTitle}>
                            {row.storage}
                          </td>
                          <td>
                            {isOnline && row.gpuCount > 0 ? (
                              <Badge tone="info" title={`${row.gpuCount} GPU(s) attached`}>
                                <span className="inline-flex items-center gap-1 font-mono">
                                  <Zap size={11} />
                                  {row.gpuCount}
                                </span>
                              </Badge>
                            ) : (
                              <span className="font-mono text-xs text-fg-subtle">—</span>
                            )}
                          </td>
                          <td>
                            <div className="flex items-center gap-1.5">
                              <span
                                title={row.workloadTitle}
                                className="font-mono text-xs text-fg"
                              >
                                {row.workload}
                              </span>
                              {row.strandedMachineCount > 0 ? (
                                <Badge
                                  tone="danger"
                                  title={`${row.strandedMachineCount} stranded desktop(s)`}
                                >
                                  {row.strandedMachineCount} stranded
                                </Badge>
                              ) : null}
                            </div>
                          </td>
                          <td className="text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {isOnline ? (
                                row.maintenanceMode ? (
                                  <Badge tone="warning">Maintenance</Badge>
                                ) : (
                                  <span className="text-xs font-semibold text-success">
                                    Healthy
                                  </span>
                                )
                              ) : (
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  icon={<RefreshCw size={12} />}
                                  loading={reconnectingId === row.id}
                                  onClick={() => handleReconnectHost(row)}
                                >
                                  Reconnect
                                </Button>
                              )}
                              {renderRowMenu(row)}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
      </ResponsiveStack>

      <AddNodeDialog
        open={addNodeOpen}
        onClose={() => setAddNodeOpen(false)}
      />

      <DrainNodeDialog
        node={drainTarget}
        onClose={() => setDrainTarget(null)}
        onMaintenanceOnly={(node) => applyMaintenance(node, true)}
        maintenanceLoading={maintenanceUpdating}
        onDrained={refetchAllNodes}
      />

      <NodeVmsDialog
        node={vmsTarget}
        onClose={() => setVmsTarget(null)}
      />

      <EditNodeLabelsDialog
        node={labelsTarget}
        onClose={() => setLabelsTarget(null)}
        onSaved={refetchAllNodes}
      />

      <ConfigureFencingDialog
        node={fencingTarget}
        onClose={() => setFencingTarget(null)}
        onSaved={refetchAllNodes}
      />

      <Dialog
        open={!!rejectTarget}
        onClose={rejecting ? () => {} : () => setRejectTarget(null)}
        size="sm"
      >
        <DialogTitle>
          <ResponsiveStack direction="row" gap={2} align="center">
            <Ban size={16} />
            Decommission host
          </ResponsiveStack>
        </DialogTitle>
        <DialogDescription>
          {rejectTarget
            ? `Decommission “${rejectTarget.name}”?`
            : 'Decommission this host?'}
        </DialogDescription>
        <DialogBody>
          <p className="text-sm text-fg-muted">
            Its cluster certificate is revoked, so the host can no longer authenticate
            and stops participating. The entry stays in the list (marked decommissioned) and
            the host must re-join to come back.
          </p>
          {drainSummary(rejectTarget) && (
            <p className="mt-2 text-sm font-medium text-warning">
              {drainSummary(rejectTarget)}
            </p>
          )}
        </DialogBody>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            onClick={() => setRejectTarget(null)}
            disabled={rejecting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={rejecting}
            onClick={confirmReject}
          >
            Decommission
          </Button>
        </DialogButtons>
      </Dialog>

      <Dialog
        open={!!deleteTarget}
        onClose={deleting ? () => {} : () => setDeleteTarget(null)}
        size="sm"
      >
        <DialogTitle>
          <ResponsiveStack direction="row" gap={2} align="center">
            <Trash2 size={16} />
            Remove host from cluster
          </ResponsiveStack>
        </DialogTitle>
        <DialogDescription>
          {deleteTarget
            ? `Permanently remove “${deleteTarget.name}” from the cluster?`
            : 'Permanently remove this host from the cluster?'}
        </DialogDescription>
        <DialogBody>
          <p className="text-sm text-fg-muted">
            The host record and its disk inventory will be removed. If the compute agent is still
            running on the physical host, stop the agent or revoke its certificate first so it does
            not re-register on the next heartbeat.
          </p>
        </DialogBody>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            onClick={() => setDeleteTarget(null)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={deleting}
            onClick={confirmDelete}
          >
            Remove from cluster
          </Button>
        </DialogButtons>
      </Dialog>
    </Page>
  );
}
