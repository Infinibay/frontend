'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button, Tooltip } from '@infinibay/harbor';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Copy,
  HeartPulse,
  RefreshCw,
  Sliders,
  Sparkles,
  Terminal,
  UserCog,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  fetchVMHealthSnapshot,
  selectVMHealthError,
  selectVMHealthLoading,
} from '@/state/slices/health';
import useVMProblems from '@/hooks/useVMProblems';
import useVMRecommendations from '@/hooks/useVMRecommendations';
import { useBackupSchedulesQuery, useBackupsQuery } from '@/gql/hooks';
import { useFirewallData } from '@/hooks/useFirewallData';
import { ENTITY_TYPES } from '@/config/firewallEntityConfig';
import { StatusChip } from '@/components/common/StatusChip';
import { buildVmDnsHostname, resolveDepartmentDnsDomain } from '@/utils/privateDns';
import { getRecommendationInfo } from '@/utils/recommendationTypeMapper';
import VMRecommendationsTab from '@/app/departments/[name]/desktops/[id]/components/VMRecommendationsTab';
import { extractGqlError } from '../utils/gqlErrors';

const RESOLVE_REC_INLINE = gql`
  mutation ResolveRecommendationOverview(
    $id: ID!
    $actionKey: String!
    $params: ResolveRecommendationParamsInput
  ) {
    resolveRecommendation(id: $id, actionKey: $actionKey, params: $params) {
      id
      status
    }
  }
`;

const LATEST_VM_HEALTH_SNAPSHOT_QUERY = gql`
  query OverviewLatestVmHealthSnapshot($machineId: ID!) {
    latestVMHealthSnapshot(machineId: $machineId) {
      id
      snapshotDate
      overallStatus
      diskSpaceInfo
      resourceOptInfo
    }
  }
`;

const OVERVIEW_GPU_POOL_QUERY = gql`
  query OverviewGpuPoolTelemetry {
    gpuPoolTelemetry {
      enabled
      totalActiveVms
      totalVramMb
      totalUsableVramMb
      usedVramMb
      gpus {
        model
        sharedReady
        activeVmCount
        vramTotalMb
        vramUsedMb
        vramAllocatedCurrentMb
      }
    }
  }
`;

function formatGb(mb) {
  const safe = Number(mb || 0);
  if (!safe) return '0 GB';
  const gb = safe / 1024;
  return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
}

function parseSnapshotDiskInfo(raw) {
  if (!raw) return null;
  let data = raw;
  if (typeof raw === 'string') {
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!data || typeof data !== 'object') return null;

  // Format 1: AutoCheckEngine CheckResult { check_name: "disk_space", details: { free_gb, total_gb, usage_percent } }
  if (data.details && typeof data.details === 'object') {
    const d = data.details;
    const totalGb = Number(d.total_gb ?? d.totalGB);
    const freeGb = Number(d.free_gb ?? d.freeGB);
    const usedGb = Number.isFinite(Number(d.used_gb ?? d.usedGB))
      ? Number(d.used_gb ?? d.usedGB)
      : Number.isFinite(totalGb) && Number.isFinite(freeGb)
        ? Math.max(0, totalGb - freeGb)
        : NaN;
    if (Number.isFinite(totalGb) && totalGb > 0 && Number.isFinite(usedGb)) {
      const pct = Number.isFinite(Number(d.usage_percent))
        ? Math.round(Number(d.usage_percent))
        : Math.round((usedGb / totalGb) * 100);
      return { usedGb, totalGb, pct: Math.max(0, Math.min(100, pct)) };
    }
  }

  // Format 2 & 3: { disks: [...] } or { drives: [...] } or direct array
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data.disks)
      ? data.disks
      : Array.isArray(data.drives)
        ? data.drives
        : [];
  let totalGb = 0;
  let usedGb = 0;
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const t = Number(item.total_gb ?? item.totalGB ?? item.totalGb);
    const u = Number(
      item.used_gb ??
        item.usedGB ??
        item.usedGb ??
        (Number.isFinite(t) && item.free_gb != null ? t - Number(item.free_gb) : NaN),
    );
    if (Number.isFinite(t) && t > 0 && Number.isFinite(u) && u >= 0) {
      totalGb += t;
      usedGb += u;
    }
  }
  if (totalGb > 0) {
    return {
      usedGb,
      totalGb,
      pct: Math.max(0, Math.min(100, Math.round((usedGb / totalGb) * 100))),
    };
  }
  return null;
}

function UnifiedTelemetryBar({ label, right, pct }) {
  const hasLivePct = typeof pct === 'number' && Number.isFinite(pct);
  const clamped = hasLivePct ? Math.max(0, Math.min(100, pct)) : null;
  const barTone =
    clamped != null && clamped >= 90
      ? 'bg-danger'
      : clamped != null && clamped >= 75
        ? 'bg-warning'
        : 'bg-accent';

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between gap-2 text-xs">
        <span className="text-fg-muted font-medium">{label}</span>
        <span className="font-mono text-fg truncate">{right}</span>
      </div>
      {clamped != null ? (
        <div className="h-2 w-full rounded-full bg-surface-3/80 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barTone}`}
            style={{ width: `${clamped}%` }}
          />
        </div>
      ) : (
        <div className="h-1 w-full rounded-full bg-border-subtle/60" aria-hidden="true" />
      )}
    </div>
  );
}

function PropRow({ label, value }) {
  return (
    <div className="py-2 grid grid-cols-[125px_minmax(0,1fr)] gap-3 items-center border-b border-border-subtle last:border-b-0">
      <span className="text-fg-muted">{label}</span>
      <span className="text-fg min-w-0 truncate">{value}</span>
    </div>
  );
}

function CopyVal({ v, onCopy }) {
  if (!v || v === '—') return <span className="font-mono text-fg-subtle">—</span>;
  return (
    <span className="flex items-center justify-between gap-2 min-w-0">
      <span className="font-mono truncate">{v}</span>
      <Tooltip content="Copy">
        <button
          type="button"
          onClick={onCopy}
          className="p-1 rounded text-fg-subtle hover:text-fg hover:bg-surface-2 shrink-0"
          aria-label={`Copy ${v}`}
        >
          <Copy size={12} />
        </button>
      </Tooltip>
    </span>
  );
}

export function DesktopOverviewSection({
  vm,
  vmId,
  isRunning,
  isPaused,
  setupComplete,
  isAdmin,
  hostNodeName,
  diskGB,
  onNavigateSection,
  onOpenChangeOwner,
  onRecommendationsCountChange,
}) {
  const dispatch = useDispatch();
  const [recsExpanded, setRecsExpanded] = useState(false);
  const [applyingRec, setApplyingRec] = useState(false);

  const healthCheckReady = isRunning && setupComplete;

  const isSharedGpu =
    vm?.configuration?.gpuMode === 'shared' ||
    vm?.configuration?.graphicProtocol === 'infinigpu' ||
    (typeof vm?.configuration?.graphic === 'string' &&
      vm.configuration.graphic.startsWith('infinigpu://'));

  const healthMachine = useSelector(
    (state) => state.health?.vmHealthData?.[vmId] || null,
  );
  const healthLoading = useSelector((state) => selectVMHealthLoading(state, vmId));
  const healthError = useSelector((state) => selectVMHealthError(state, vmId));

  // Real latest persisted health snapshot (diskSpaceInfo, resourceOptInfo) — valid GraphQL query in backend schema
  const { data: snapshotData } = useQuery(LATEST_VM_HEALTH_SNAPSHOT_QUERY, {
    variables: { machineId: vmId || '' },
    skip: !vmId || !isRunning,
    fetchPolicy: 'cache-and-network',
    pollInterval: isRunning ? 30000 : 0,
    errorPolicy: 'ignore',
  });

  // Real shared GPU pool telemetry for Elastic VRAM usage
  const { data: gpuPoolData } = useQuery(OVERVIEW_GPU_POOL_QUERY, {
    skip: !isSharedGpu || !isRunning,
    fetchPolicy: 'cache-and-network',
    pollInterval: isSharedGpu && isRunning ? 15000 : 0,
    errorPolicy: 'ignore',
  });

  useEffect(() => {
    if (vmId && healthCheckReady) {
      dispatch(fetchVMHealthSnapshot({ vmId }));
    }
  }, [vmId, healthCheckReady, dispatch]);

  const {
    criticalProblems = [],
    importantProblems = [],
    informationalProblems = [],
    requiresImmediateAction,
    lastCheckTime,
  } = useVMProblems(vmId, vm?.name) || {};

  const {
    recommendations = [],
    refreshRecommendations,
  } = useVMRecommendations(vmId) || {};

  useEffect(() => {
    onRecommendationsCountChange?.(recommendations.length);
  }, [recommendations.length, onRecommendationsCountChange]);

  const { data: schedulesData } = useBackupSchedulesQuery({
    variables: { vmId },
    skip: !vmId,
  });
  const { data: backupsData } = useBackupsQuery({
    variables: { vmId },
    skip: !vmId,
  });
  const { effectiveRules = [] } = useFirewallData({
    entityType: ENTITY_TYPES.VM,
    entityId: vmId,
    departmentId: vm?.department?.id,
  });

  const [resolveRec] = useMutation(RESOLVE_REC_INLINE);

  const enabledSchedule = (schedulesData?.backupSchedules?.schedules || []).find(
    (s) => s.enabled,
  );
  const latestBackup = (backupsData?.backups?.backups || []).find(
    (b) => b.status === 'COMPLETED',
  );

  const gpuVramMinMb = Number(vm?.configuration?.gpuVramMinMb ?? 2048);
  const gpuVramMaxMb = Number(vm?.configuration?.gpuVramMaxMb ?? 8192);

  const socketMetrics = healthMachine?.metrics || null;
  const healthSnapshot = snapshotData?.latestVMHealthSnapshot || null;

  const cpuCores = Number(vm?.cpuCores || vm?.template?.cores || 0);
  const ramGB = Number(vm?.ramGB || vm?.template?.ram || 0);
  const totalDiskGB = Number(
    diskGB || vm?.diskSizeGB || vm?.template?.storage || vm?.configuration?.storage || 60,
  );

  const telemetry = useMemo(() => {
    if (!isRunning) {
      return {
        hasAnyLiveMetric: false,
        cpuPct: null,
        ramPct: null,
        ramUsedGB: null,
        ramTotalGB: ramGB,
        diskPct: null,
        diskUsedGB: null,
        diskTotalGB: totalDiskGB,
        vramPct: null,
        vramUsedMb: null,
        vramLabelSuffix: null,
      };
    }

    // CPU from real-time Socket.IO metrics:update
    const cpuPct =
      socketMetrics?.cpu?.usage != null && Number.isFinite(Number(socketMetrics.cpu.usage))
        ? Math.max(0, Math.min(100, Math.round(Number(socketMetrics.cpu.usage))))
        : null;

    // Memory (RAM) from real-time Socket.IO metrics:update
    const ramPct =
      socketMetrics?.memory?.usage != null && Number.isFinite(Number(socketMetrics.memory.usage))
        ? Math.max(0, Math.min(100, Math.round(Number(socketMetrics.memory.usage))))
        : null;
    const ramUsedGB = ramPct != null && ramGB > 0 ? (ramGB * ramPct) / 100 : null;

    // Disk: merge Socket.IO metrics:update + persisted VMHealthSnapshot.diskSpaceInfo
    const snapDisk = parseSnapshotDiskInfo(healthSnapshot?.diskSpaceInfo);
    const sockDiskPct =
      socketMetrics?.storage?.usage != null && Number.isFinite(Number(socketMetrics.storage.usage))
        ? Math.max(0, Math.min(100, Math.round(Number(socketMetrics.storage.usage))))
        : null;

    const diskPct = sockDiskPct ?? snapDisk?.pct ?? null;
    const diskTotalGB = snapDisk?.totalGb ? Math.round(snapDisk.totalGb) : totalDiskGB;
    const diskUsedGB =
      snapDisk?.usedGb != null && sockDiskPct == null
        ? snapDisk.usedGb
        : diskPct != null && diskTotalGB > 0
          ? (diskTotalGB * diskPct) / 100
          : null;

    // Elastic GPU VRAM
    let vramUsedMb = null;
    let vramPct = null;
    let vramLabelSuffix = null;

    const directVmVram = Number(
      socketMetrics?.gpu?.vramUsedMb ?? vm?.configuration?.gpuVramUsedMb,
    );
    if (Number.isFinite(directVmVram) && directVmVram > 0) {
      vramUsedMb = directVmVram;
      vramPct = Math.max(0, Math.min(100, Math.round((vramUsedMb / Math.max(1, gpuVramMaxMb)) * 100)));
    } else if (isSharedGpu && gpuPoolData?.gpuPoolTelemetry) {
      const pool = gpuPoolData.gpuPoolTelemetry;
      const sharedGpus = (pool.gpus || []).filter((g) => g.sharedReady);
      const primaryGpu = sharedGpus[0] || pool.gpus?.[0];
      const activeCount = Number(primaryGpu?.activeVmCount ?? pool.totalActiveVms ?? 0);
      const poolUsed = Number(primaryGpu?.vramUsedMb ?? pool.usedVramMb ?? 0);
      const poolAlloc = Number(primaryGpu?.vramAllocatedCurrentMb ?? 0);
      const measuredMb = Math.max(poolUsed, poolAlloc);

      if (activeCount === 1 && measuredMb > 0) {
        vramUsedMb = Math.min(measuredMb, gpuVramMaxMb);
        vramPct = Math.max(0, Math.min(100, Math.round((vramUsedMb / Math.max(1, gpuVramMaxMb)) * 100)));
      } else if (activeCount > 1 && pool.totalUsableVramMb > 0 && pool.usedVramMb > 0) {
        vramLabelSuffix = `Host pool ${formatGb(pool.usedVramMb)} / ${formatGb(pool.totalUsableVramMb)}`;
      }
    }

    const hasAnyLiveMetric =
      cpuPct != null || ramPct != null || diskPct != null || vramPct != null;

    return {
      hasAnyLiveMetric,
      cpuPct,
      ramPct,
      ramUsedGB,
      ramTotalGB: ramGB,
      diskPct,
      diskUsedGB,
      diskTotalGB,
      vramPct,
      vramUsedMb,
      vramLabelSuffix,
    };
  }, [
    isRunning,
    socketMetrics,
    healthSnapshot,
    ramGB,
    totalDiskGB,
    isSharedGpu,
    gpuVramMaxMb,
    gpuPoolData,
    vm?.configuration?.gpuVramUsedMb,
  ]);

  const totalProblems =
    criticalProblems.length + importantProblems.length + informationalProblems.length;
  const healthStatusKey =
    !isRunning || !setupComplete
      ? 'offline'
      : requiresImmediateAction || criticalProblems.length > 0
        ? 'error'
        : importantProblems.length > 0
          ? 'degraded'
          : 'online';
  const healthStatusLabel =
    !isRunning
      ? isPaused
        ? 'Paused'
        : 'Off'
      : !setupComplete
        ? 'Installing'
        : healthStatusKey === 'error'
          ? 'Critical'
          : healthStatusKey === 'degraded'
            ? 'Attention'
            : 'Healthy';

  const healthNote = !isRunning
    ? isPaused
      ? 'Desktop is paused in memory. Resume it to check live guest health.'
      : 'Desktop is powered off. Start it to stream live telemetry and health checks.'
    : !setupComplete
      ? 'Operating system setup is still in progress. Telemetry starts once Infinibay Agent handshakes.'
      : healthError && !healthMachine
        ? 'Could not reach Infinibay Agent on the last check. Click Check to retry.'
        : totalProblems > 0
          ? `${totalProblems} active health finding${totalProblems === 1 ? '' : 's'} detected (${criticalProblems.length} critical, ${importantProblems.length} important).`
          : 'Infinibay Agent connected. No health anomalies detected.';

  const ownerName = vm?.user
    ? `${vm.user.firstName || ''} ${vm.user.lastName || ''}`.trim() || vm.user.email
    : 'Unassigned';

  const privateDns = (() => {
    if (!vm?.localIP || vm?.department?.privateDnsEnabled === false) return null;
    const domain = resolveDepartmentDnsDomain(vm?.department);
    return buildVmDnsHostname(vm?.name, domain, { dnsHostname: vm?.dnsHostname || null });
  })();

  const copyText = (val, label) => {
    if (!val) return;
    navigator.clipboard?.writeText(String(val)).catch(() => {});
    toast.success(`${label} copied`);
  };

  const handleRunHealthCheck = () => {
    if (!healthCheckReady) {
      toast.warning(
        isPaused
          ? 'Resume this desktop first to run a live health check.'
          : 'Start this desktop first to run a live health check.',
      );
      return;
    }
    dispatch(fetchVMHealthSnapshot({ vmId }));
    refreshRecommendations?.();
    toast.info(`Running health check on ${vm?.name || 'desktop'}…`);
  };

  const topRec = recommendations[0] || null;
  const topRecInfo = topRec ? getRecommendationInfo(topRec.type, topRec) : null;

  const handleQuickApplyTopRec = async () => {
    if (!topRec) return;
    if (topRec.type === 'GPU_VRAM_OPTIMIZATION') {
      setApplyingRec(true);
      try {
        await resolveRec({
          variables: {
            id: topRec.id,
            actionKey: 'adjust_gpu_vram',
            params: { confirmed: true },
          },
        });
        toast.success('Optimization started');
        refreshRecommendations?.();
      } catch (err) {
        const msg = extractGqlError(err, 'Could not apply recommendation.');
        if (msg) toast.error('Action failed', { description: msg });
      } finally {
        setApplyingRec(false);
      }
      return;
    }
    setRecsExpanded(true);
  };

  const telemetryStatusText = !isRunning
    ? isPaused
      ? 'Paused'
      : 'Offline'
    : !setupComplete
      ? 'Installing OS…'
      : telemetry.hasAnyLiveMetric
        ? 'Streaming live'
        : 'Telemetry pending';

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Unified Live Resource Telemetry Bento */}
        <div className="md:col-span-7 studio-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-fg">Live Resource Telemetry</h2>
            <span className="font-mono text-[11px] text-fg-subtle inline-flex items-center gap-1.5">
              {telemetry.hasAnyLiveMetric && (
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
              )}
              {telemetryStatusText}
            </span>
          </div>

          <div className="space-y-3.5">
            <UnifiedTelemetryBar
              label="CPU"
              right={
                telemetry.cpuPct != null
                  ? `${telemetry.cpuPct}% · ${cpuCores || '?'} vCPU`
                  : `${cpuCores || '?'} vCPU allocated`
              }
              pct={telemetry.cpuPct}
            />
            <UnifiedTelemetryBar
              label="Memory (RAM)"
              right={
                telemetry.ramPct != null && telemetry.ramUsedGB != null
                  ? `${telemetry.ramUsedGB.toFixed(1)} / ${telemetry.ramTotalGB} GB (${telemetry.ramPct}%)`
                  : `${ramGB || '?'} GB allocated`
              }
              pct={telemetry.ramPct}
            />
            <UnifiedTelemetryBar
              label="NVMe Disk"
              right={
                telemetry.diskPct != null && telemetry.diskUsedGB != null
                  ? `${telemetry.diskUsedGB.toFixed(1)} / ${telemetry.diskTotalGB} GB (${telemetry.diskPct}%)`
                  : `${totalDiskGB} GB provisioned`
              }
              pct={telemetry.diskPct}
            />
            {isSharedGpu && (
              <UnifiedTelemetryBar
                label="Elastic GPU VRAM"
                right={
                  telemetry.vramPct != null && telemetry.vramUsedMb != null
                    ? `${formatGb(telemetry.vramUsedMb)} / ${formatGb(gpuVramMaxMb)} (${telemetry.vramPct}%) · floor ${formatGb(gpuVramMinMb)}`
                    : telemetry.vramLabelSuffix
                      ? `${formatGb(gpuVramMinMb)}–${formatGb(gpuVramMaxMb)} · ${telemetry.vramLabelSuffix}`
                      : `${formatGb(gpuVramMinMb)} floor · ${formatGb(gpuVramMaxMb)} burst`
                }
                pct={telemetry.vramPct}
              />
            )}
          </div>

          <div className="pt-2 border-t border-border-subtle flex items-center justify-between text-xs">
            <span className="text-fg-muted">Need more power or VRAM?</span>
            <button
              type="button"
              onClick={() => onNavigateSection?.('hardware')}
              className="text-accent font-semibold hover:underline inline-flex items-center gap-1"
            >
              <Sliders size={12} /> Open Hardware &amp; GPU Studio →
            </button>
          </div>
        </div>

        {/* Health & Safety Card */}
        <div className="md:col-span-5 studio-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-fg inline-flex items-center gap-2">
                <HeartPulse size={15} className="text-accent" /> Health &amp; Safety
              </h2>
              <StatusChip status={healthStatusKey} label={healthStatusLabel} size="xs" />
            </div>

            <p className="text-xs text-fg-muted leading-relaxed m-0">{healthNote}</p>

            {criticalProblems.length > 0 && (
              <div className="rounded-lg border border-danger/30 bg-danger/10 p-2.5 text-xs text-fg space-y-1">
                <div className="font-bold text-danger inline-flex items-center gap-1.5">
                  <AlertTriangle size={13} /> {criticalProblems.length} critical issue
                  {criticalProblems.length === 1 ? '' : 's'}
                </div>
                {criticalProblems.slice(0, 2).map((p) => (
                  <div key={p.id} className="truncate text-fg-muted">
                    • {p.description || p.title || p.type}
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => onNavigateSection?.('recovery')}
                className="text-left rounded-lg border border-border-subtle bg-surface-1/70 hover:border-border-strong p-2.5 transition-colors"
              >
                <div className="text-[10px] uppercase text-fg-subtle">Backup</div>
                <div className="font-semibold text-fg mt-0.5 truncate">
                  {enabledSchedule
                    ? 'Autopilot On'
                    : latestBackup
                      ? 'Manual backup'
                      : 'Manual only'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection?.('firewall')}
                className="text-left rounded-lg border border-border-subtle bg-surface-1/70 hover:border-border-strong p-2.5 transition-colors"
              >
                <div className="text-[10px] uppercase text-fg-subtle">Firewall</div>
                <div className="font-semibold text-fg mt-0.5 truncate">
                  {effectiveRules.length > 0
                    ? `${effectiveRules.length} active rule${effectiveRules.length === 1 ? '' : 's'}`
                    : 'Not configured'}
                </div>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border-subtle gap-2">
            <span className="text-[11px] text-fg-subtle truncate">
              {lastCheckTime
                ? `Checked ${new Date(lastCheckTime).toLocaleTimeString()}`
                : 'Not checked yet'}
            </span>
            <div className="flex gap-1.5 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                icon={<Terminal size={13} />}
                onClick={() => onNavigateSection?.('console')}
              >
                Console
              </Button>
              <Button
                variant="secondary"
                size="sm"
                loading={healthLoading}
                icon={<RefreshCw size={13} />}
                onClick={handleRunHealthCheck}
              >
                Check
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Smart Recommendations Inline Callout (with expandable full panel) */}
      {topRec && (
        <div className="space-y-3">
          <div className="studio-card p-4 border-accent/30 bg-accent/10 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 max-w-2xl min-w-0">
              <div className="text-xs font-bold text-fg flex items-center gap-1.5 flex-wrap">
                <Zap size={13} className="text-accent shrink-0" />
                <span>{topRecInfo?.label || topRec.type}</span>
                {topRecInfo?.savingsSummary && (
                  <Badge tone="success">{topRecInfo.savingsSummary}</Badge>
                )}
                {recommendations.length > 1 && (
                  <Badge tone="neutral">+{recommendations.length - 1} more</Badge>
                )}
              </div>
              <p className="text-xs text-fg-muted m-0">
                {topRec.text || topRecInfo?.description}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="ghost"
                size="sm"
                icon={recsExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                onClick={() => setRecsExpanded((v) => !v)}
              >
                {recsExpanded ? 'Hide all' : `Review (${recommendations.length})`}
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={applyingRec}
                icon={<Sparkles size={13} />}
                onClick={handleQuickApplyTopRec}
              >
                {topRec.type === 'GPU_VRAM_OPTIMIZATION' ? 'Apply Fix' : 'Inspect'}
              </Button>
            </div>
          </div>

          {recsExpanded && (
            <div className="studio-card p-5">
              <VMRecommendationsTab
                vmId={vmId}
                vm={vm}
                vmStatus={vm?.status}
                vmSetupComplete={setupComplete}
              />
            </div>
          )}
        </div>
      )}

      {/* Network & Identity Properties */}
      <div className="studio-card p-5 grid grid-cols-1 md:grid-cols-2 gap-6 md:divide-x md:divide-border-subtle text-xs">
        <div className="space-y-1">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle mb-2">
            Network
          </h3>
          <PropRow
            label="Local IP"
            value={<CopyVal v={vm?.localIP} onCopy={() => copyText(vm?.localIP, 'Local IP')} />}
          />
          <PropRow
            label="Private DNS"
            value={
              <CopyVal
                v={privateDns}
                onCopy={() => copyText(privateDns, 'Private DNS')}
              />
            }
          />
          <PropRow
            label="Host Node"
            value={<span className="font-mono">{hostNodeName || 'Local host'}</span>}
          />
        </div>

        <div className="space-y-1 md:pl-6">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle mb-2">
            Identity &amp; Ownership
          </h3>
          <PropRow label="Department" value={vm?.department?.name || '—'} />
          <PropRow
            label="Assigned Owner"
            value={
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-fg truncate">{ownerName}</span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenChangeOwner}
                    className="text-accent hover:underline font-semibold inline-flex items-center gap-1 shrink-0"
                  >
                    <UserCog size={12} /> Change
                  </button>
                )}
              </div>
            }
          />
          <PropRow label="Blueprint" value={vm?.template?.name || 'Custom'} />
          <PropRow
            label="Desktop ID"
            value={<CopyVal v={vm?.id} onCopy={() => copyText(vm?.id, 'Desktop ID')} />}
          />
        </div>
      </div>
    </div>
  );
}

export default DesktopOverviewSection;
