'use client';

import { useCallback, useMemo, useState } from 'react';
import { gql, CombinedGraphQLErrors, ServerError } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Page,
  ResponsiveStack,
  Skeleton,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  HardDrive,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { StatusChip } from '@/components/common/StatusChip';
import {
  useDismissRecommendationMutation,
  useFleetRecommendationsSummaryQuery,
  useGetSystemResourcesQuery,
  useGlobalPendingRecommendationsQuery,
  useMachineTemplatesQuery,
  usePerformDiskCleanupMutation,
} from '@/gql/hooks';
import { GET_CLUSTER_HA_STATUS } from '@/gql/ha';
import { usePageHeader } from '@/hooks/usePageHeader';
import { usePermissions } from '@/hooks/usePermissions';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { fetchVms } from '@/state/slices/vms';
import { formatStorageGB } from '@/utils/formatMetrics';
import { SmartStorageReclaimModal } from './_components/SmartStorageReclaimModal';

const STORAGE_GOLDEN_IMAGES_QUERY = gql`
  query StorageGoldenImages {
    goldenImages {
      id
      name
      osType
      status
      sizeBytes
      createdAt
      deprecatedAt
      version
    }
  }
`;

const DELETE_GOLDEN_IMAGE_MUTATION = gql`
  mutation StorageDeleteGoldenImage($id: ID!) {
    deleteGoldenImage(id: $id)
  }
`;

function extractApolloErrorMessage(err, fallback = 'Operation failed') {
  if (!err) return fallback;
  if (CombinedGraphQLErrors.is(err) && err.errors?.length > 0) {
    return err.errors[0].message || fallback;
  }
  if (ServerError.is(err)) {
    try {
      const parsed = JSON.parse(err.bodyText);
      if (parsed?.errors?.[0]?.message) return parsed.errors[0].message;
    } catch {
      // ignore non-JSON
    }
    return err.message || fallback;
  }
  return err.message || fallback;
}

function bytesToGB(bytes) {
  const num = Number(bytes);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num / 1024 ** 3;
}

function pctUsed(total, used) {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((used / total) * 100)));
}

function usageBarTone(pct) {
  if (pct >= 90) return 'bg-danger';
  if (pct >= 75) return 'bg-warning';
  return 'bg-accent';
}

function formatDateShort(iso) {
  if (!iso) return 'Unknown date';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unknown date';
  return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
}

export default function StorageListPage() {
  const { can } = usePermissions();
  const canViewNodes = can('node:view');

  const [inspectPoolId, setInspectPoolId] = useState(null);
  const [reclaiming, setReclaiming] = useState(false);

  const helpConfig = useMemo(
    () => ({
      title: 'Storage',
      description: 'Inspect local host pools, shared cluster storage, and selectively reclaim unused space.',
      icon: <HardDrive size={20} />,
      sections: [
        {
          id: 'pools',
          title: 'Storage pools',
          content: 'Displays real-time local host disk capacity and, in HA clusters, shared NFSv4.2 storage health and utilization.',
        },
        {
          id: 'reclaim',
          title: 'Smart Storage Reclaim',
          content: 'Click Inspect & Reclaim on any pool to review orphaned golden images, guest disk caches, and storage recommendations item-by-item before purging.',
        },
      ],
      quickTips: [
        'Unreferenced or deprecated golden images can be safely deleted directly from the reclaim modal',
        'Running desktops with disk cleanup recommendations can run automated guest temp cleanup',
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Storage', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Storage help',
    },
    [helpConfig],
  );

  const {
    data: resData,
    loading: resLoading,
    error: resError,
    refetch: refetchResources,
  } = useGetSystemResourcesQuery({
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: summaryData,
    refetch: refetchSummary,
  } = useFleetRecommendationsSummaryQuery({
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: recsData,
    refetch: refetchRecs,
  } = useGlobalPendingRecommendationsQuery({
    variables: { limit: 100 },
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: goldenData,
    refetch: refetchGolden,
  } = useQuery(STORAGE_GOLDEN_IMAGES_QUERY, {
    fetchPolicy: 'cache-and-network',
  });

  const { data: templatesData } = useMachineTemplatesQuery({
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: haData,
    refetch: refetchHa,
  } = useQuery(GET_CLUSTER_HA_STATUS, {
    fetchPolicy: 'cache-and-network',
    skip: !canViewNodes,
  });

  const { data: machines } = useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 60 * 1000,
    transform: (payload) => payload.items || payload || [],
  });

  const [deleteGoldenImage] = useMutation(DELETE_GOLDEN_IMAGE_MUTATION);
  const [performDiskCleanup] = usePerformDiskCleanupMutation();
  const [dismissRecommendation] = useDismissRecommendationMutation();

  const refreshAll = useCallback(async () => {
    await Promise.allSettled([
      refetchResources(),
      refetchSummary(),
      refetchRecs(),
      refetchGolden(),
      canViewNodes ? refetchHa() : Promise.resolve(),
    ]);
  }, [refetchResources, refetchSummary, refetchRecs, refetchGolden, refetchHa, canViewNodes]);

  useRealtimeRefetch('vms', refreshAll, { minIntervalMs: 3000 });

  const disk = resData?.getSystemResources?.disk;
  const sharedStorage = haData?.clusterHaStatus?.sharedStorage;
  const fleetSummary = summaryData?.fleetRecommendationsSummary;

  // Build real concrete reclaimable items for the local host pool
  const localReclaimableItems = useMemo(() => {
    const items = [];
    const templates = templatesData?.machineTemplates || [];
    const referencedImageIds = new Set(
      templates.map((t) => t.goldenImageId).filter(Boolean),
    );
    const goldenImages = goldenData?.goldenImages || [];
    const vmById = new Map((machines || []).map((vm) => [vm.id, vm]));

    // 1. Orphaned, deprecated, or failed Golden Images (real sizes & real deletion mutation)
    for (const img of goldenImages) {
      const status = String(img.status || '').toUpperCase();
      const isReferenced = referencedImageIds.has(img.id);
      const isDeprecatedOrFailed = status === 'DEPRECATED' || status === 'FAILED';
      if (!isReferenced || isDeprecatedOrFailed) {
        const sizeGB = Math.max(0.1, Number(bytesToGB(img.sizeBytes).toFixed(1)));
        const reason =
          status === 'FAILED'
            ? 'Failed build artifact'
            : status === 'DEPRECATED'
              ? 'Deprecated golden image'
              : 'Referenced by 0 Blueprints';
        items.push({
          id: `gi-${img.id}`,
          kind: 'golden_image',
          targetId: img.id,
          title: `Orphaned Golden Image: ${img.name} (v${img.version ?? 1})`,
          category: 'Golden Images',
          detail: `Captured ${formatDateShort(img.createdAt)} · ${reason}. Deleting frees base disk space immediately.`,
          sizeGB,
          safety: isDeprecatedOrFailed ? 'safe' : 'review',
          recommended: isDeprecatedOrFailed,
        });
      }
    }

    // 2. Real storage/disk-cleanup recommendations from backend
    const recs = recsData?.globalPendingRecommendations || [];
    const storageRecs = recs.filter((r) => {
      const t = String(r.type || '').toLowerCase();
      const txt = String(r.text || '').toLowerCase();
      return (
        t.includes('disk') ||
        t.includes('storage') ||
        t.includes('cleanup') ||
        t.includes('space') ||
        txt.includes('disk') ||
        txt.includes('storage') ||
        txt.includes('temp')
      );
    });

    const seenVmIds = new Set();
    for (const rec of storageRecs) {
      const vmId = rec.machineId;
      if (!vmId || seenVmIds.has(vmId)) continue;
      seenVmIds.add(vmId);
      const vm = vmById.get(vmId);
      const isRunning = String(vm?.status || '').toLowerCase() === 'running';
      const isWin = String(vm?.os || vm?.configuration?.os || '')
        .toLowerCase()
        .includes('win');
      const estGB = Number(
        rec.data?.reclaimableGB ??
          rec.data?.reclaimableDiskGB ??
          rec.data?.freeableGB ??
          0,
      );
      items.push({
        id: `rec-disk-${rec.id}`,
        kind: 'disk_cleanup',
        vmId,
        drive: isWin ? 'C:' : '/',
        recommendationId: rec.id,
        title: `Disk Cleanup: ${rec.machineName || vm?.name || vmId}`,
        category: 'Guest Disk Cleanup',
        detail: `${rec.text}${rec.actionText ? ` — ${rec.actionText}` : ''}`,
        sizeGB: Number.isFinite(estGB) && estGB > 0 ? Number(estGB.toFixed(1)) : 0,
        sizeLabel: estGB > 0 ? undefined : 'Temp & caches',
        safety: 'safe',
        recommended: isRunning,
        disabled: !isRunning,
        disabledReason: isRunning ? undefined : 'Start desktop to run guest cleanup',
      });
    }

    // 3. Running desktops eligible for safe temp/cache cleanup when fleet reports reclaimable disk
    const runningVms = (machines || []).filter(
      (vm) => String(vm.status || '').toLowerCase() === 'running' && !seenVmIds.has(vm.id),
    );
    const fleetReclaimGB = Number(fleetSummary?.reclaimableDiskGB || 0);
    if (runningVms.length > 0 && (fleetReclaimGB > 0 || items.length === 0)) {
      const perVmGB =
        fleetReclaimGB > 0
          ? Number((fleetReclaimGB / runningVms.length).toFixed(1))
          : 0;
      for (const vm of runningVms.slice(0, 5)) {
        const isWin = String(vm.os || vm.configuration?.os || '')
          .toLowerCase()
          .includes('win');
        items.push({
          id: `vm-cache-${vm.id}`,
          kind: 'disk_cleanup',
          vmId: vm.id,
          drive: isWin ? 'C:' : '/',
          title: `OS Temp & Package Cache: ${vm.name}`,
          category: 'Temp Cache',
          detail:
            'Clears temporary OS files, recycle bin, and package manager caches inside the guest without deleting user documents.',
          sizeGB: perVmGB,
          sizeLabel: perVmGB > 0 ? undefined : 'Safe guest cleanup',
          safety: 'safe',
          recommended: fleetReclaimGB > 0,
        });
      }
    }

    return items;
  }, [templatesData, goldenData, recsData, machines, fleetSummary]);

  const localRecoverableGB = useMemo(() => {
    const itemsTotal = localReclaimableItems.reduce(
      (sum, item) => sum + (Number(item.sizeGB) || 0),
      0,
    );
    const fleetDisk = Number(fleetSummary?.reclaimableDiskGB || 0);
    return Number(Math.max(itemsTotal, fleetDisk).toFixed(1));
  }, [localReclaimableItems, fleetSummary]);

  const storagePools = useMemo(() => {
    const list = [];
    if (disk) {
      list.push({
        id: 'local',
        name: 'Local Host Storage',
        type: 'NVMe / Local Host',
        hostName: 'Primary host',
        endpoint: 'INFINIBAY_BASE_DIR',
        status: resError ? 'degraded' : 'online',
        usedGB: Number(disk.used || 0),
        totalGB: Number(disk.total || 0),
        availableGB: Number(disk.available || 0),
        reclaimableGB: localRecoverableGB,
        reclaimableItems: localReclaimableItems,
      });
    }

    if (sharedStorage && Number(sharedStorage.totalBytes) > 0) {
      const totalGB = Math.round(bytesToGB(sharedStorage.totalBytes));
      const freeGB = Math.round(bytesToGB(sharedStorage.freeBytes));
      const usedGB = Math.max(0, totalGB - freeGB);
      list.push({
        id: 'shared-ha',
        name: 'HA Shared Storage',
        type: sharedStorage.nfsVersion
          ? `Shared NFSv${String(sharedStorage.nfsVersion).replace(/^v/i, '')}`
          : sharedStorage.provider || 'Shared NFS',
        hostName: 'Cluster-wide',
        endpoint: sharedStorage.mountPath || 'Shared mount',
        status: sharedStorage.connected ? 'online' : 'error',
        usedGB,
        totalGB,
        availableGB: freeGB,
        reclaimableGB: 0,
        reclaimableItems: [],
      });
    }
    return list;
  }, [disk, resError, localRecoverableGB, localReclaimableItems, sharedStorage]);

  const inspectPool = useMemo(
    () => storagePools.find((p) => p.id === inspectPoolId) || null,
    [storagePools, inspectPoolId],
  );

  const handleConfirmReclaim = useCallback(
    async (pool, selectedItems, selectedGB) => {
      if (!selectedItems.length) return;
      setReclaiming(true);
      let succeeded = 0;
      const errors = [];

      try {
        for (const item of selectedItems) {
          try {
            if (item.kind === 'golden_image') {
              const res = await deleteGoldenImage({ variables: { id: item.targetId } });
              if (res?.data?.deleteGoldenImage === false) {
                throw new Error(`Server refused to delete ${item.title}`);
              }
              succeeded += 1;
            } else if (item.kind === 'disk_cleanup') {
              const res = await performDiskCleanup({
                variables: {
                  vmId: item.vmId,
                  drive: item.drive || 'C:',
                  targets: ['temp', 'cache', 'recycle_bin'],
                },
              });
              const result = res?.data?.performDiskCleanup;
              if (result && result.success === false) {
                throw new Error(result.message || `Cleanup failed for ${item.title}`);
              }
              if (item.recommendationId) {
                await dismissRecommendation({
                  variables: { id: item.recommendationId },
                }).catch(() => {});
              }
              succeeded += 1;
            }
          } catch (err) {
            errors.push(`${item.title}: ${extractApolloErrorMessage(err)}`);
          }
        }

        await refreshAll();

        if (errors.length === 0) {
          toast.success(
            selectedGB > 0
              ? `Reclaimed ~${selectedGB.toFixed(1)} GB from ${pool.name}`
              : `Completed cleanup for ${succeeded} ${succeeded === 1 ? 'item' : 'items'}`,
            {
              description: selectedItems.map((i) => i.category).filter((v, idx, arr) => arr.indexOf(v) === idx).join(', '),
            },
          );
          setInspectPoolId(null);
        } else if (succeeded > 0) {
          toast.warning(`Cleaned ${succeeded} item(s), ${errors.length} failed`, {
            description: errors[0],
          });
        } else {
          toast.error('Storage reclaim failed', {
            description: errors[0],
          });
        }
      } finally {
        setReclaiming(false);
      }
    },
    [deleteGoldenImage, performDiskCleanup, dismissRecommendation, refreshAll],
  );

  const countText = disk
    ? `${storagePools.length} ${storagePools.length === 1 ? 'pool' : 'pools'} · ${formatStorageGB(disk.available)} free`
    : 'local capacity';

  return (
    <Page size="xl" gap="lg">
      <ResponsiveStack direction="col" gap={5}>
        <PageHeader
          title="Storage"
          count={countText}
          description="Host storage pools and transparent item-by-item cleanup with Smart Storage Reclaim."
          secondary={
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={() => refreshAll()}
              disabled={resLoading}
            >
              Refresh
            </Button>
          }
        />

        {resLoading && !disk ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="studio-card p-5"><Skeleton height={140} /></div>
            <div className="studio-card p-5"><Skeleton height={140} /></div>
          </div>
        ) : null}

        {!disk && resError ? (
          <Alert
            tone="danger"
            icon={<AlertTriangle size={14} />}
            title="Couldn't load storage"
            actions={
              <Button
                size="sm"
                variant="primary"
                icon={<RefreshCw size={14} />}
                onClick={() => refreshAll()}
              >
                Retry
              </Button>
            }
          >
            {extractApolloErrorMessage(
              resError,
              'The storage service is unreachable. Check the backend or retry.',
            )}
          </Alert>
        ) : null}

        {!resLoading && !resError && storagePools.length === 0 ? (
          <div className="studio-card p-10">
            <EmptyState
              icon={<HardDrive size={24} />}
              title="No storage pools detected"
              description="Local NVMe and shared storage pools will appear here automatically."
            />
          </div>
        ) : null}

        {storagePools.length > 0 ? (
          <>
            {/* Storage Pool Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {storagePools.map((p) => {
                const pct = pctUsed(p.totalGB, p.usedGB);
                const hasItems = p.reclaimableItems.length > 0;
                return (
                  <div
                    key={p.id}
                    className="studio-card studio-card-hover p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="text-sm font-bold text-fg m-0 truncate">{p.name}</h2>
                          <div className="text-xs text-fg-muted mt-0.5">
                            {p.type} · {p.hostName}
                          </div>
                        </div>
                        <StatusChip
                          status={p.status}
                          label={p.status === 'online' ? 'Online' : p.status === 'degraded' ? 'Stale' : 'Offline'}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs font-mono">
                          <span className="text-fg-muted">
                            {formatStorageGB(p.usedGB)} / {formatStorageGB(p.totalGB)}
                          </span>
                          <span className="font-semibold text-fg">{pct}%</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-surface-3 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${usageBarTone(pct)}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="text-[11px] font-mono text-fg-subtle">
                          {formatStorageGB(p.availableGB)} available
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-border-subtle text-xs">
                      <span className="text-fg-muted">
                        {p.reclaimableGB > 0 ? (
                          <span className="font-mono font-semibold text-fg">
                            {p.reclaimableGB.toFixed(1)} GB recoverable
                          </span>
                        ) : hasItems ? (
                          <span>{p.reclaimableItems.length} cleanup target{p.reclaimableItems.length === 1 ? '' : 's'}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-success font-medium">
                            <Sparkles size={12} /> Compacted &amp; clean
                          </span>
                        )}
                      </span>

                      <Button
                        variant="secondary"
                        size="sm"
                        icon={hasItems ? <Trash2 size={12} /> : <Search size={12} />}
                        onClick={() => setInspectPoolId(p.id)}
                      >
                        {hasItems ? 'Inspect & Reclaim…' : 'Inspect Pool…'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Clean Storage Inventory Table */}
            <div className="studio-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between">
                <h2 className="text-sm font-bold text-fg m-0">Storage Pool Details</h2>
                <span className="text-xs font-mono text-fg-muted">
                  {storagePools.length} {storagePools.length === 1 ? 'pool' : 'pools'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="clean-table">
                  <thead>
                    <tr>
                      <th>Pool</th>
                      <th>Type</th>
                      <th>Endpoint</th>
                      <th>Status</th>
                      <th>Usage</th>
                      <th className="text-right">Available</th>
                      <th className="text-right">Recoverable</th>
                    </tr>
                  </thead>
                  <tbody>
                    {storagePools.map((p) => {
                      const pct = pctUsed(p.totalGB, p.usedGB);
                      return (
                        <tr key={p.id}>
                          <td className="font-semibold text-fg">{p.name}</td>
                          <td>
                            <Badge tone="neutral">{p.type}</Badge>
                          </td>
                          <td className="font-mono text-xs text-fg-muted">{p.endpoint}</td>
                          <td>
                            <StatusChip
                              status={p.status}
                              label={p.status === 'online' ? 'Online' : p.status === 'degraded' ? 'Stale' : 'Offline'}
                            />
                          </td>
                          <td className="font-mono text-xs text-fg whitespace-nowrap">
                            {formatStorageGB(p.usedGB)} / {formatStorageGB(p.totalGB)} ({pct}%)
                          </td>
                          <td className="font-mono text-xs text-fg text-right whitespace-nowrap">
                            {formatStorageGB(p.availableGB)}
                          </td>
                          <td className="text-right whitespace-nowrap">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setInspectPoolId(p.id)}
                            >
                              {p.reclaimableGB > 0
                                ? `${p.reclaimableGB.toFixed(1)} GB · Inspect…`
                                : 'Inspect…'}
                            </Button>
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

      <SmartStorageReclaimModal
        pool={inspectPool}
        items={inspectPool?.reclaimableItems || []}
        reclaiming={reclaiming}
        onClose={() => setInspectPoolId(null)}
        onConfirm={handleConfirmReclaim}
      />
    </Page>
  );
}
