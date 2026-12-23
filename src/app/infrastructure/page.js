'use client';

import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  Page,
  Alert,
  Badge,
  Button,
  DataTable,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogButtons,
  EmptyState,
  ResourceMeter,
  ResponsiveStack,
  Skeleton
} from '@infinibay/harbor';
import { StatusChip } from '@/components/common/StatusChip';
import {
  Ban,
  Cpu,
  Database,
  HardDrive,
  MemoryStick,
  Monitor,
  Plus,
  RefreshCw,
  Server,
  Shield,
  Tag,
  Trash2,
  Wrench,
  Zap
} from 'lucide-react';

import {
  useGetNodeInventoryQuery,
  useGetSystemResourcesQuery,
  useSetNodeMaintenanceModeMutation,
  useRejectNodeMutation,
  useDeleteNodeMutation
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
import { formatCount, formatMemoryPairGB, formatStoragePairGB, pluralize } from '@/utils/formatMetrics';

function pctUsed(total, available) {
  if (!total || total <= 0) return 0;
  return Math.round(((total - available) / total) * 100);
}

function pctDiskUsed(total, used) {
  if (!total || total <= 0) return 0;
  return Math.round((used / total) * 100);
}

function capacityTone(value) {
  if (value >= 90) return 'danger';
  if (value >= 70) return 'warning';
  return 'success';
}

function formatNumber(value, suffix = '') {
  return formatCount(value, suffix);
}

function formatRoleLabel(role) {
  const normalized = (role || '').toLowerCase();
  if (normalized === 'master' || normalized === 'control-plane' || normalized === 'control_plane') {
    return 'Control Plane';
  }
  if (normalized === 'witness') {
    return 'Witness';
  }
  return 'Compute';
}

function getFencingBadgeMeta(mode) {
  const normalized = (mode || 'manual').toLowerCase();
  if (normalized === 'ipmi') {
    return { label: 'IPMI', tone: 'success' };
  }
  if (normalized === 'watchdog') {
    return { label: 'Watchdog', tone: 'success' };
  }
  if (normalized === 'self_fence' || normalized === 'self-fence') {
    return { label: 'Self-Fence', tone: 'info' };
  }
  return { label: 'Manual', tone: 'warning' };
}

function getNodeStatusMeta(row) {
  if (row.maintenanceMode) {
    return { status: 'maintenance', label: 'Maintenance' };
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
    resources.cpu?.usagePercent != null && Number.isFinite(Number(resources.cpu.usagePercent))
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
      icon: <Cpu size={14} />
    },
    {
      label: 'Memory',
      value: memoryUsed,
      detail: formatMemoryPairGB(memUsedCount, memTotal),
      icon: <MemoryStick size={14} />
    },
    {
      label: 'Storage',
      value: diskUsed,
      detail: formatStoragePairGB(resources.disk?.used, resources.disk?.total),
      icon: <HardDrive size={14} />
    }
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
    refetch
  } = useGetSystemResourcesQuery({
    fetchPolicy: 'cache-and-network',
    notifyOnNetworkStatusChange: false
  });

  const {
    data: nodeData,
    loading: nodesLoading,
    error: nodesError,
    refetch: refetchNodes
  } = useGetNodeInventoryQuery({
    fetchPolicy: 'cache-and-network'
  });

  const {
    data: haData,
    error: haError,
    refetch: refetchHaStatus
  } = useQuery(GET_CLUSTER_HA_STATUS, {
    fetchPolicy: 'cache-and-network',
    skip: !canViewNodes
  });

  const refetchAllNodes = useCallback(() => {
    refetchNodes().catch(() => {});
    if (canViewNodes) {
      refetchHaStatus().catch(() => {});
    }
  }, [refetchNodes, refetchHaStatus, canViewNodes]);

  useRealtimeRefetch('nodes', refetchAllNodes, { minIntervalMs: 4000 });
  useRealtimeRefetch('vms', refetch, { minIntervalMs: 2000 });

  const [setNodeMaintenanceMode, { loading: maintenanceUpdating }] = useSetNodeMaintenanceModeMutation();
  const [rejectNode, { loading: rejecting }] = useRejectNodeMutation();
  const [deleteNode, { loading: deleting }] = useDeleteNodeMutation();

  const helpConfig = useMemo(
    () => ({
      title: 'Infrastructure',
      description: 'Monitor host capacity, HA cluster health, compute nodes, and shared GPUs.',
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
              fencing mark VMs as stranded on failure to prevent QCOW2 split-brain corruption.
            </p>
          )
        },
        {
          id: 'online-vs-stale',
          title: 'Node lifecycle & draining',
          icon: <Database size={16} />,
          content: (
            <p>
              Use <strong>Maintenance / Drain host</strong> to migrate desktops off a node before
              patching or removal. Removing a node from the cluster is enabled once all VMs have
              been drained.
            </p>
          )
        },
        {
          id: 'gpu-pool',
          title: 'InfiniGPU Pool',
          icon: <Zap size={16} />,
          content: (
            <p>
              Displays physical GPUs pooled across your host so multiple desktops can share GPU
              memory elastically with guaranteed minimums and burst limits.
            </p>
          )
        }
      ],
      quickTips: [
        'Drain a host before removing it from the cluster',
        'Configure Watchdog or IPMI/Redfish fencing for unattended VM failover',
        'Use Add node to generate an HA join command and approve it via SAS'
      ]
    }),
    []
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Infrastructure', isCurrent: true }
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Infrastructure help'
    },
    [helpConfig]
  );

  // Dialog targets
  const [addNodeOpen, setAddNodeOpen] = useState(false);
  const [drainTarget, setDrainTarget] = useState(null);
  const [vmsTarget, setVmsTarget] = useState(null);
  const [labelsTarget, setLabelsTarget] = useState(null);
  const [fencingTarget, setFencingTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const applyMaintenance = useCallback(async (node, enabled) => {
    try {
      await setNodeMaintenanceMode({ variables: { id: node.id, enabled } });
      await Promise.all([
        refetchNodes().catch(() => {}),
        canViewNodes ? refetchHaStatus().catch(() => {}) : Promise.resolve()
      ]);
      toast({
        variant: 'success',
        title: enabled ? 'Maintenance enabled' : 'Maintenance disabled',
        description: enabled
          ? `${node.name} entered maintenance mode.`
          : `${node.name} resumed from maintenance.`
      });
      return true;
    } catch (err) {
      const msg = extractHaGraphqlError(err, 'Failed to update maintenance mode.');
      if (msg) toast({ variant: 'error', title: 'Maintenance update failed', description: msg });
      return false;
    }
  }, [setNodeMaintenanceMode, refetchNodes, refetchHaStatus, canViewNodes, toast]);

  const confirmReject = useCallback(async () => {
    if (!rejectTarget) return;
    try {
      await rejectNode({ variables: { id: rejectTarget.id, stopRunningVms: true } });
      await Promise.all([
        refetchNodes().catch(() => {}),
        canViewNodes ? refetchHaStatus().catch(() => {}) : Promise.resolve()
      ]);
      toast({
        variant: 'success',
        title: 'Node decommissioned',
        description: `${rejectTarget.name} was drained and its cluster certificate was revoked.`
      });
      setRejectTarget(null);
    } catch (err) {
      const msg = extractHaGraphqlError(err, 'Failed to decommission node.');
      if (msg) toast({ variant: 'error', title: 'Decommission failed', description: msg });
    }
  }, [rejectTarget, rejectNode, refetchNodes, refetchHaStatus, canViewNodes, toast]);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteNode({ variables: { id: deleteTarget.id, stopRunningVms: false } });
      await Promise.all([
        refetchNodes().catch(() => {}),
        canViewNodes ? refetchHaStatus().catch(() => {}) : Promise.resolve()
      ]);
      toast({
        variant: 'success',
        title: 'Node removed',
        description: `${deleteTarget.name} was removed from the cluster.`
      });
      setDeleteTarget(null);
    } catch (err) {
      const msg = extractHaGraphqlError(err, 'Failed to remove node from cluster.');
      if (msg) toast({ variant: 'error', title: 'Removal failed', description: msg });
    }
  }, [deleteTarget, deleteNode, refetchNodes, refetchHaStatus, canViewNodes, toast]);

  const drainSummary = useCallback((t) => {
    const total = t?.machineCount ?? 0;
    if (total === 0) return null;
    const running = t?.runningMachineCount ?? 0;
    const vmWord = (n) => `${n} VM${n === 1 ? '' : 's'}`;
    return running > 0
      ? `${vmWord(running)} currently running will be POWERED OFF, and all ${vmWord(total)} will be migrated to another node before the node is decommissioned.`
      : `${vmWord(total)} (stopped) will be migrated to another node before the node is decommissioned.`;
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
        const degradedDisks = Math.max(0, node.diskCount - node.healthyDiskCount);
        const diskLabel = node.diskCount === 0
          ? 'No disks registered'
          : `${node.healthyDiskCount}/${node.diskCount} healthy${degradedDisks > 0 ? ` · ${degradedDisks} degraded` : ''}`;
        const totalRamGB = Math.round(node.ram / 1024);
        const cpuPressure = pctUsed(node.cores, node.availableCores);
        const memoryPressure = pctUsed(totalRamGB, node.availableRamGB);
        const pressure = node.health === 'online'
          ? Math.max(cpuPressure, memoryPressure)
          : 100;
        const normalizedRole = (haNode?.role || node.role || 'compute').toLowerCase();
        const isMaster = normalizedRole === 'master' || normalizedRole === 'control-plane';
        const lastReport = formatUpdatedAt(haNode?.lastHeartbeat || node.updatedAt);
        const isDrained = haNode?.drained ?? (node.machineCount === 0);
        const gpuCount = haNode?.gpuCount ?? 0;

        return {
          id: node.id,
          name: node.name,
          role: normalizedRole,
          roleLabel: formatRoleLabel(normalizedRole),
          isMaster,
          isLocal: false,
          subtitle: lastReport,
          status: node.health === 'online' ? 'online' : 'offline',
          isStale: node.health !== 'online',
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
          cpu: `${formatNumber(Math.max(0, node.cores - node.availableCores))}/${formatNumber(node.cores)}`,
          cpuTitle: `${formatNumber(Math.max(0, node.cores - node.availableCores))} used of ${formatNumber(node.cores)} cores (${formatNumber(node.availableCores)} free)`,
          memory: `${formatNumber(Math.max(0, totalRamGB - node.availableRamGB))}/${formatNumber(totalRamGB)} GB`,
          memoryTitle: `${formatNumber(Math.max(0, totalRamGB - node.availableRamGB), ' GB')} used of ${formatNumber(totalRamGB, ' GB')} (${formatNumber(node.availableRamGB, ' GB')} free)`,
          storage: node.diskCount === 0 ? '—' : `${node.healthyDiskCount}/${node.diskCount}`,
          storageTitle: diskLabel,
          workload: normalizedRole === 'witness'
            ? '—'
            : `${formatNumber(node.runningMachineCount)}/${formatNumber(node.machineCount)}`,
          workloadTitle: normalizedRole === 'witness'
            ? 'Witness node (quorum only)'
            : `${formatNumber(node.runningMachineCount)} running of ${formatNumber(node.machineCount)} total VMs`,
          usage: pressure
        };
      });
    }

    if (!resources) return [];

    const cpuUsed = pctUsed(resources.cpu?.total, resources.cpu?.available);
    const memoryUsed = pctUsed(resources.memory?.total, resources.memory?.available);
    const diskUsed = pctDiskUsed(resources.disk?.total, resources.disk?.used);
    const highestUse = Math.max(cpuUsed, memoryUsed, diskUsed);
    const inventoryFailed = !!nodesError;

    return [
      {
        id: 'local',
        name: 'Local node',
        role: 'control-plane',
        roleLabel: 'Control Plane',
        isMaster: true,
        isLocal: true,
        subtitle: inventoryFailed
          ? 'Inventory unavailable — showing local telemetry only'
          : (error ? 'Primary · stale local sample' : 'Primary · live local sample'),
        status: error ? 'degraded' : 'online',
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
        cpu: `${formatNumber(resources.cpu?.available)}/${formatNumber(resources.cpu?.total)}`,
        cpuTitle: `${formatNumber(resources.cpu?.available)} free of ${formatNumber(resources.cpu?.total)} vCPU`,
        memory: `${formatNumber(resources.memory?.available)}/${formatNumber(resources.memory?.total)} GB`,
        memoryTitle: `${formatNumber(resources.memory?.available, ' GB')} free of ${formatNumber(resources.memory?.total, ' GB')}`,
        storage: `${formatNumber(resources.disk?.available)}/${formatNumber(resources.disk?.total)} GB`,
        storageTitle: `${formatNumber(resources.disk?.available, ' GB')} free of ${formatNumber(resources.disk?.total, ' GB')}`,
        workload: '—',
        workloadTitle: 'Local telemetry only',
        usage: highestUse
      }
    ];
  }, [nodes, haNodeById, resources, error, nodesError]);

  const columns = useMemo(
    () => [
      {
        id: 'name',
        header: 'Node',
        minWidth: 260,
        cell: ({ row }) => {
          const statusMeta = getNodeStatusMeta(row);
          const fencingMeta = getFencingBadgeMeta(row.haFencingMode);
          const labelEntries = Object.entries(row.labels || {}).slice(0, 3);

          return (
            <ResponsiveStack direction="row" gap={2.5} align="center">
              <StatusChip status={statusMeta.status} label={statusMeta.label} />
              <ResponsiveStack direction="col" gap={1}>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-medium leading-tight">{row.name}</span>
                  <Badge tone={row.role === 'witness' ? 'neutral' : row.isMaster ? 'info' : 'neutral'}>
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
                    <Badge tone={fencingMeta.tone} title={`Fencing mode: ${row.haFencingMode}`}>
                      {fencingMeta.label}
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs text-fg-subtle leading-tight">{row.subtitle}</span>
                  {labelEntries.map(([k, v]) => (
                    <span
                      key={k}
                      className="rounded border border-border-subtle bg-surface-sunken px-1.5 py-0.5 font-mono text-[10px] text-fg-muted"
                    >
                      {k}={String(v)}
                    </span>
                  ))}
                </div>
              </ResponsiveStack>
            </ResponsiveStack>
          );
        }
      },
      {
        id: 'cpu',
        header: 'CPU',
        width: 92,
        cell: ({ row }) => (
          <span title={row.cpuTitle} className="font-mono text-xs text-fg-muted">{row.cpu}</span>
        )
      },
      {
        id: 'memory',
        header: 'Memory',
        width: 116,
        cell: ({ row }) => (
          <span title={row.memoryTitle} className="font-mono text-xs text-fg-muted">{row.memory}</span>
        )
      },
      {
        id: 'gpus',
        header: 'GPUs',
        width: 78,
        cell: ({ row }) => (
          row.gpuCount > 0 ? (
            <Badge tone="info" title={`${row.gpuCount} GPU(s) attached`}>
              <span className="inline-flex items-center gap-1 font-mono">
                <Zap size={11} />
                {row.gpuCount}
              </span>
            </Badge>
          ) : (
            <span className="font-mono text-xs text-fg-subtle">—</span>
          )
        )
      },
      {
        id: 'workload',
        header: 'VMs',
        width: 108,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <span title={row.workloadTitle} className="font-mono text-xs text-fg-muted">{row.workload}</span>
            {row.strandedMachineCount > 0 ? (
              <Badge tone="danger" title={`${row.strandedMachineCount} stranded VM(s)`}>
                {row.strandedMachineCount} stranded
              </Badge>
            ) : null}
          </div>
        )
      },
      {
        id: 'usage',
        header: 'Pressure',
        width: 108,
        align: 'end',
        cell: ({ row }) => (
          (row.lifecycle === 'rejected' || row.lifecycle === 'decommissioned')
            ? <Badge tone="danger">{row.lifecycle}</Badge>
            : row.maintenanceMode
              ? <Badge tone="warning">Maintenance</Badge>
              : <Badge tone={capacityTone(row.usage)}>{row.usage}%</Badge>
        )
      }
    ],
    []
  );

  const rowActions = useCallback((row) => {
    if (row.isLocal || !canEditNodes) return [];
    const items = [];
    const isWitness = row.role === 'witness';

    if (!isWitness) {
      if (row.maintenanceMode) {
        items.push({
          label: 'Resume from maintenance',
          icon: <Wrench size={14} />,
          disabled: maintenanceUpdating,
          onClick: () => applyMaintenance(row, false)
        });
      }

      items.push({
        label: row.maintenanceMode ? 'Drain host' : 'Maintenance / Drain host',
        icon: <Wrench size={14} />,
        disabled: maintenanceUpdating,
        onClick: () => setDrainTarget(row)
      });

      items.push({
        label: 'View VMs',
        icon: <Monitor size={14} />,
        onClick: () => setVmsTarget(row)
      });
    }

    items.push({
      label: 'Edit labels',
      icon: <Tag size={14} />,
      onClick: () => setLabelsTarget(row)
    });

    if (!isWitness) {
      items.push({
        label: 'Configure fencing',
        icon: <Shield size={14} />,
        onClick: () => setFencingTarget(row)
      });
    }

    if (!row.isMaster || row.isStale) {
      const alreadyDown = row.lifecycle === 'rejected' || row.lifecycle === 'decommissioned';
      if (!alreadyDown && !row.isMaster) {
        items.push({
          label: 'Decommission (revoke cert)',
          icon: <Ban size={14} />,
          danger: true,
          disabled: rejecting,
          onClick: () => setRejectTarget(row)
        });
      }

      const canRemove = Boolean(row.drained) && !deleting;
      items.push({
        label: row.drained
          ? 'Remove from cluster'
          : `Remove from cluster (drain ${row.machineCount} VM${row.machineCount === 1 ? '' : 's'} first)`,
        icon: <Trash2 size={14} />,
        danger: true,
        disabled: !canRemove,
        onClick: () => {
          if (row.drained) setDeleteTarget(row);
        }
      });
    }
    return items;
  }, [canEditNodes, maintenanceUpdating, rejecting, deleting, applyMaintenance]);

  const staleNonMasterNodes = useMemo(
    () => nodeRows.filter((row) => !row.isLocal && row.isStale && row.strandedMachineCount === 0),
    [nodeRows]
  );

  const haErrorMessage = useMemo(
    () => (haError ? extractHaGraphqlError(haError, 'Could not load HA cluster status.') : null),
    [haError]
  );

  return (
    <Page>
      <ResponsiveStack direction="col" gap={4}>
        <PageHeader
          title="Infrastructure"
          count={nodeSummary?.totalNodes > 0 ? pluralize(nodeSummary.totalNodes, 'node') : 'local node'}
          description="Host capacity, HA cluster health, and registered node inventory."
          primary={
            canEditNodes ? (
              <Button variant="primary" onClick={() => setAddNodeOpen(true)}>
                <Plus size={14} />
                Add node
              </Button>
            ) : undefined
          }
          secondary={
            <Button
              variant="secondary"
              onClick={() => {
                refetch().catch(() => {});
                refetchNodes().catch(() => {});
                if (canViewNodes) {
                  refetchHaStatus().catch(() => {});
                }
              }}
              disabled={(loading && !resources) || (nodesLoading && !nodeData?.nodes)}
            >
              <RefreshCw size={14} />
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
            title="Node inventory unavailable"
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
            The registered node inventory could not be loaded — showing local host
            telemetry only. Maintenance controls and per-node health are unavailable
            until this recovers.
          </Alert>
        ) : null}

        {error && !resources ? (
          <EmptyState
            icon={<Server size={22} />}
            title="Infrastructure data unavailable"
            description="The backend could not read host resources."
            actions={
              <Button variant="primary" onClick={() => refetch().catch(() => {})}>
                Retry
              </Button>
            }
          />
        ) : null}

        {loading && !resources ? (
          <ResponsiveStack direction="col" gap={3}>
            <Skeleton height={108} />
            <Skeleton height={180} />
          </ResponsiveStack>
        ) : null}

        {resources ? (
          <>
            <ResponsiveStack
              direction={{ base: 'col', lg: 'row' }}
              gap={4}
              align="stretch"
            >
              <div className="flex-1 min-w-0 rounded-md border border-border-subtle bg-surface-raised p-4">
                <ResponsiveStack direction="col" gap={3}>
                  <ResponsiveStack direction="row" gap={2} align="center" justify="between">
                    <ResponsiveStack direction="row" gap={2} align="center">
                      <Server size={16} className="text-fg-muted" />
                      <span className="text-sm font-medium">Local node capacity</span>
                    </ResponsiveStack>
                    <Badge tone={error ? 'warning' : 'success'}>
                      {error ? 'Stale' : 'Live'}
                    </Badge>
                  </ResponsiveStack>
                  <ResourceMeter resources={meters} />
                </ResponsiveStack>
              </div>

              <div className="w-full lg:w-72 rounded-md border border-border-subtle bg-surface-raised p-4">
                <ResponsiveStack direction="col" gap={3}>
                  <ResponsiveStack direction="row" gap={2} align="center">
                    <Database size={16} className="text-fg-muted" />
                    <span className="text-sm font-medium">Node inventory</span>
                  </ResponsiveStack>
                  <ResponsiveStack direction="col" gap={1}>
                    <span className="text-2xl font-semibold">
                      {formatNumber(nodeSummary?.totalNodes > 0 ? nodeSummary.onlineNodes : (nodesError ? 0 : 1))}
                    </span>
                    <span className="text-sm text-fg-muted">
                      {(nodeSummary?.totalNodes > 0 ? nodeSummary.onlineNodes : (nodesError ? 0 : 1)) === 1 ? 'online node' : 'online nodes'} · {formatNumber(nodeSummary?.totalCores ?? resources.cpu?.total)} total cores
                    </span>
                  </ResponsiveStack>
                </ResponsiveStack>
              </div>
            </ResponsiveStack>

            <GpuPoolCard />

            {staleNonMasterNodes.length > 0 ? (
              <Alert
                tone="warning"
                title={
                  staleNonMasterNodes.length === 1
                    ? '1 offline node detected'
                    : `${staleNonMasterNodes.length} offline nodes detected`
                }
              >
                {staleNonMasterNodes.length === 1
                  ? `“${staleNonMasterNodes[0].name}” has stopped sending heartbeats. If this host was retired or recreated, drain it and select Remove from cluster from its row menu (⋯).`
                  : 'These compute nodes have stopped sending heartbeats. If a host was retired or recreated, drain it and select Remove from cluster from its row menu (⋯).'}
              </Alert>
            ) : null}

            <div className="overflow-x-auto">
              <DataTable
                rows={nodeRows}
                columns={columns}
                rowId={(row) => row.id}
                rowActions={canEditNodes ? rowActions : undefined}
                defaultDensity="comfortable"
              />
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
            Decommission node
          </ResponsiveStack>
        </DialogTitle>
        <DialogDescription>
          {rejectTarget
            ? `Decommission “${rejectTarget.name}”?`
            : 'Decommission this node?'}
        </DialogDescription>
        <DialogBody>
          <p className="text-sm text-fg-muted">
            Its cluster certificate is revoked, so the node can no longer authenticate
            and stops participating. The entry stays in the list (marked rejected) and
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
            Remove node from cluster
          </ResponsiveStack>
        </DialogTitle>
        <DialogDescription>
          {deleteTarget
            ? `Permanently remove “${deleteTarget.name}” from the cluster?`
            : 'Permanently remove this node from the cluster?'}
        </DialogDescription>
        <DialogBody>
          <p className="text-sm text-fg-muted">
            The node record and its disk inventory will be removed. If the compute agent is still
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
