'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  EmptyState,
  IconButton,
  Page,
  ResponsiveStack,
  Skeleton,
  Tooltip,
} from '@infinibay/harbor';
import {
  AlertCircle,
  ArrowUpRight,
  Building2,
  Columns2,
  Cpu,
  History,
  LayoutGrid,
  Monitor,
  MonitorPlay,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  Search,
  Sliders,
  Square,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';

import { fetchVms } from '@/state/slices/vms';
import { fetchDepartments } from '@/state/slices/departments';
import {
  selectDesktopsView,
  setDesktopsView,
} from '@/state/slices/appSettings';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { usePageHeader } from '@/hooks/usePageHeader';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import { useOpenConsole } from '@/hooks/useOpenConsole';
import { useGetNodeInventoryQuery } from '@/gql/hooks';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusChip } from '@/components/common/StatusChip';
import { OsIcon } from '@/components/common/OsIcon';
import { DesktopMonitorPreview } from '@/components/common/DesktopMonitorPreview';
import { StudioSelect } from '@/components/common/StudioSelect';
import { CreateDesktopModal } from '@/components/CreateMachine/CreateDesktopModal';
import { useComputerActions } from './hooks/useComputerActions';
import { formatVramRangeGb, normalizeMachine } from './hooks/desktopNormalizer';

const INSPECTOR_HEALTH_SNAPSHOT_QUERY = gql`
  query DesktopsInspectorHealthSnapshot($machineId: ID!) {
    latestVMHealthSnapshot(machineId: $machineId) {
      id
      snapshotDate
      overallStatus
      diskSpaceInfo
      resourceOptInfo
    }
  }
`;

function parseResourceOptMetric(raw) {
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
  const src = data.details && typeof data.details === 'object' ? data.details : data;
  const cpuPct = Number(src.cpu_usage ?? src.cpuUsage ?? src.cpu_percent ?? src.cpuPercent);
  const ramPct = Number(src.memory_usage ?? src.memoryUsage ?? src.ram_percent ?? src.ramPercent);
  return {
    cpuPct: Number.isFinite(cpuPct) ? Math.max(0, Math.min(100, Math.round(cpuPct))) : null,
    ramPct: Number.isFinite(ramPct) ? Math.max(0, Math.min(100, Math.round(ramPct))) : null,
  };
}

export default function DesktopsPage() {
  const dispatch = useDispatch();
  const pendingActions = useSelector((state) => state.vms?.pendingActions || {});
  const persistedView = useSelector(selectDesktopsView);
  const mode = persistedView === 'grid' ? 'wall' : 'split';
  const setMode = (next) => dispatch(setDesktopsView(next === 'wall' ? 'grid' : 'table'));

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [activeId, setActiveId] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);

  const openConsole = useOpenConsole();
  const {
    handlePcSelect,
    handlePlay,
    handlePause,
    handleStop,
    handlePowerAction,
    handleSaveCheckpoint,
    handleDelete,
    deleteConfirmation,
    confirmDelete,
    cancelDelete,
    isDeleting,
  } = useComputerActions();

  const {
    data: machines,
    isLoading: vmsLoading,
    error: vmsError,
    refresh: refreshVms,
  } = useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 2 * 60 * 1000,
    transform: (d) => d.items || d || [],
  });

  const {
    data: departments,
    isLoading: departmentsLoading,
    error: departmentsError,
  } = useEnsureData('departments', fetchDepartments, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 10 * 60 * 1000,
    transform: (d) => d.items || d || [],
  });

  const { refetch: refetchNodes } = useGetNodeInventoryQuery({
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'ignore',
  });
  useRealtimeRefetch('nodes', refetchNodes, {
    actions: ['update', 'delete'],
    minIntervalMs: 4000,
  });

  const helpConfig = useMemo(
    () => ({
      title: 'Desktops',
      description: 'Inspect workstations live in Split Studio or monitor all screens in Monitor Wall.',
      icon: <Monitor size={20} />,
      sections: [
        {
          id: 'split',
          title: 'Split Studio & Live Inspector',
          icon: <Columns2 size={16} />,
          content: (
            <p>
              Use ↑/↓ arrow keys to step through workstations and inspect live screen captures,
              telemetry, and compact power controls on the right. Press Enter to open Full Studio.
            </p>
          ),
        },
        {
          id: 'wall',
          title: 'Monitor Wall',
          icon: <LayoutGrid size={16} />,
          content: (
            <p>
              Switch to Monitor Wall to keep an eye on every desktop screen at once with 1-click
              Connect, power controls, and Console access.
            </p>
          ),
        },
        {
          id: 'batch',
          title: 'Batch power actions',
          icon: <Cpu size={16} />,
          content: (
            <p>
              Select checkboxes on multiple workstations to Start, Pause, or Stop them together
              from the batch action bar.
            </p>
          ),
        },
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Desktops', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Desktops help',
    },
    [helpConfig],
  );

  const desktops = useMemo(
    () => (machines || []).map(normalizeMachine).filter(Boolean),
    [machines],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return desktops.filter((d) => {
      if (statusFilter === 'running' && !d.isRunning) return false;
      if (statusFilter === 'paused' && !d.isPaused) return false;
      if (statusFilter === 'off' && (d.isRunning || d.isPaused || d.isTransitioning)) return false;
      if (deptFilter !== 'all' && String(d.departmentId) !== String(deptFilter)) return false;
      if (
        q &&
        !d.name.toLowerCase().includes(q) &&
        !d.localIp.toLowerCase().includes(q) &&
        !d.ownerName.toLowerCase().includes(q) &&
        !d.osLabel.toLowerCase().includes(q) &&
        !d.departmentName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [desktops, query, statusFilter, deptFilter]);

  const inspected = useMemo(
    () => filtered.find((d) => d.id === activeId) ?? filtered[0] ?? null,
    [filtered, activeId],
  );

  // Live telemetry for the currently inspected running workstation:
  // combine real-time Socket.IO metrics (state.health.vmHealthData[id].metrics)
  // with persisted latestVMHealthSnapshot(machineId) fallback.
  const inspectedSocketMetrics = useSelector(
    (state) => (inspected?.id ? state.health?.vmHealthData?.[inspected.id]?.metrics || null : null),
  );
  const { data: inspectedSnapshotData } = useQuery(INSPECTOR_HEALTH_SNAPSHOT_QUERY, {
    variables: { machineId: inspected?.id || '' },
    skip: !inspected?.id || !inspected?.isRunning,
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'ignore',
  });
  const snapResource = useMemo(
    () => parseResourceOptMetric(inspectedSnapshotData?.latestVMHealthSnapshot?.resourceOptInfo),
    [inspectedSnapshotData?.latestVMHealthSnapshot?.resourceOptInfo],
  );
  const liveCpuPct =
    inspectedSocketMetrics?.cpu?.usage != null &&
    Number.isFinite(Number(inspectedSocketMetrics.cpu.usage))
      ? Math.max(0, Math.min(100, Math.round(Number(inspectedSocketMetrics.cpu.usage))))
      : snapResource?.cpuPct ?? null;
  const liveRamPct =
    inspectedSocketMetrics?.memory?.usage != null &&
    Number.isFinite(Number(inspectedSocketMetrics.memory.usage))
      ? Math.max(0, Math.min(100, Math.round(Number(inspectedSocketMetrics.memory.usage))))
      : snapResource?.ramPct ?? null;
  const liveRamUsedGb =
    liveRamPct != null && inspected?.ramGB > 0
      ? ((inspected.ramGB * liveRamPct) / 100).toFixed(1)
      : null;

  // Keyboard ↑/↓ navigation + Enter to open Full Studio in Split Studio mode
  useEffect(() => {
    if (mode !== 'split' || filtered.length === 0 || createOpen || deleteConfirmation?.isOpen) {
      return undefined;
    }
    const onKey = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const idx = filtered.findIndex((d) => d.id === inspected?.id);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveId(filtered[(idx + 1) % filtered.length].id);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveId(filtered[(idx - 1 + filtered.length) % filtered.length].id);
      } else if (e.key === 'Enter' && inspected) {
        handlePcSelect(inspected._raw);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, filtered, inspected, createOpen, deleteConfirmation?.isOpen, handlePcSelect]);

  // Clean up batch selection if machines are removed
  useEffect(() => {
    if (selectedIds.length === 0) return;
    const validIds = new Set(desktops.map((d) => d.id));
    setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [desktops, selectedIds.length]);

  const runningCount = desktops.filter((d) => d.isRunning).length;
  const hasFilters = query !== '' || statusFilter !== 'all' || deptFilter !== 'all';
  const loading = vmsLoading || departmentsLoading;
  const error = vmsError || departmentsError;
  const initialLoading = loading && desktops.length === 0 && !error;

  const toggleBatch = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const runBatchAction = (action) => {
    const targets = desktops.filter((d) => selectedIds.includes(d.id) && !d.isLocked);
    targets.forEach((d) => {
      handlePowerAction(d._raw, action);
    });
    setSelectedIds([]);
  };

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setDeptFilter('all');
  };

  const inspectedPending = inspected ? Boolean(pendingActions[inspected.id]) : false;

  return (
    <Page gap="lg">
      <PageHeader
        title="Desktops"
        count={desktops.length > 0 ? `${desktops.length} fleet · ${runningCount} live` : undefined}
        description="Inspect any workstation live on the right, or switch to Monitor Wall to see all screens at once."
        secondary={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-border-default bg-surface-1 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('split')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-medium transition-colors ${
                  mode === 'split'
                    ? 'bg-accent text-[rgb(var(--harbor-brand-fg))]'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                <Columns2 size={13} />
                <span>Split Studio</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('wall')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-medium transition-colors ${
                  mode === 'wall'
                    ? 'bg-accent text-[rgb(var(--harbor-brand-fg))]'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                <LayoutGrid size={13} />
                <span>Monitor Wall</span>
              </button>
            </div>

            <IconButton
              size="sm"
              variant="ghost"
              label="Refresh desktops"
              icon={<RefreshCw size={14} className={vmsLoading ? 'animate-spin' : undefined} />}
              onClick={() => refreshVms().catch(() => {})}
              disabled={vmsLoading}
            />
          </div>
        }
        primary={
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => setCreateOpen(true)}
          >
            New Desktop
          </Button>
        }
        filters={
          desktops.length > 0 ? (
            <>
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name, owner, IP, or OS…"
                  className="w-full h-9 rounded-lg border border-border-default bg-surface-1 pl-9 pr-8 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg"
                    aria-label="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="inline-flex h-9 items-center rounded-lg border border-border-default bg-surface-1 p-0.5 text-xs">
                {['all', 'running', 'paused', 'off'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusFilter(s)}
                    className={`h-full px-2.5 rounded-md capitalize transition-colors ${
                      statusFilter === s
                        ? 'bg-surface-3 text-fg font-semibold'
                        : 'text-fg-muted hover:text-fg'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <StudioSelect
                size="sm"
                value={deptFilter}
                onChange={setDeptFilter}
                ariaLabel="Filter by department"
                className="w-52"
                options={[
                  {
                    value: 'all',
                    label: 'All departments',
                    icon: <Building2 size={13} />,
                  },
                  ...(departments || []).map((d) => ({
                    value: String(d.id),
                    label: d.name,
                    subtitle: d.ipSubnet || undefined,
                  })),
                ]}
              />

              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              )}
            </>
          ) : null
        }
      />

      {/* Load Error Alert */}
      {error && (
        <Alert
          tone="danger"
          title="Couldn't load desktops"
          actions={
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={14} />}
              onClick={() => refreshVms().catch(() => {})}
            >
              Retry
            </Button>
          }
        >
          {String(error?.message || error)}
        </Alert>
      )}

      {/* Batch Power Action Dock */}
      {selectedIds.length > 0 && (
        <div className="rounded-xl border border-accent/35 bg-accent/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-fg">
            {selectedIds.length} selected for batch power action
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<Play size={13} />}
              onClick={() => runBatchAction('start')}
            >
              Start
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Pause size={13} />}
              onClick={() => runBatchAction('pause')}
            >
              Pause
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Square size={12} />}
              onClick={() => runBatchAction('stop')}
            >
              Stop
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Main Content */}
      {initialLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 studio-card p-4 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={54} />
            ))}
          </div>
          <div className="lg:col-span-5 studio-card p-5 space-y-4">
            <Skeleton height={180} />
            <Skeleton height={26} width="60%" />
            <Skeleton height={58} />
          </div>
        </div>
      ) : error && desktops.length === 0 ? null : desktops.length === 0 ? (
        <div className="studio-card p-12">
          <EmptyState
            icon={<Monitor size={24} />}
            title="No desktops created yet"
            description="Spin up a Windows 11, Ubuntu, or Fedora desktop in seconds with shared InfiniGPU acceleration."
            actions={
              <Button
                variant="primary"
                size="sm"
                icon={<Plus size={14} />}
                onClick={() => setCreateOpen(true)}
              >
                New Desktop
              </Button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="studio-card p-12">
          <EmptyState
            icon={<Search size={22} />}
            title="No desktops match your filters"
            description="Clear search or status filters to see your full fleet."
            actions={
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        </div>
      ) : mode === 'split' ? (
        /* MASTER-DETAIL SPLIT STUDIO */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Selectable Fleet List */}
          <div className="lg:col-span-7 studio-card overflow-hidden divide-y divide-border-subtle">
            <div className="px-4 py-2.5 bg-surface-1/70 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
              <span>Workstations ({filtered.length})</span>
              <span className="hidden sm:inline font-normal normal-case">
                Use ↑/↓ keys to inspect · Enter to open
              </span>
            </div>

            {filtered.map((d) => {
              const isSelected = inspected?.id === d.id;
              const isPending = Boolean(pendingActions[d.id]);
              return (
                <div
                  key={d.id}
                  onClick={() => setActiveId(d.id)}
                  className={`px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-accent/10 border-l-2 border-l-accent'
                      : 'hover:bg-surface-1/60 border-l-2 border-l-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(d.id)}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleBatch(d.id)}
                      aria-label={`Select ${d.name}`}
                      className="rounded border-border-default accent-accent shrink-0"
                    />
                    <OsIcon os={d.os} size={22} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-fg truncate">{d.name}</span>
                        <StatusChip status={d.chipStatus} label={d.chipLabel} size="xs" />
                      </div>
                      <div className="text-xs text-fg-muted mt-0.5 truncate">
                        {d.ownerName} · {d.departmentName} ·{' '}
                        <span className="font-mono">
                          {d.cpuCores}c / {d.ramGB}G{d.diskGB ? ` / ${d.diskGB}G` : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {d.isRunning ? (
                      <Tooltip content={d.isInstalling ? 'Watch OS installation' : 'Connect via InfiniGPU'}>
                        <span>
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={(!d.isReady && !d.isInstalling) || isPending}
                            icon={<MonitorPlay size={13} />}
                            onClick={() => openConsole(d._raw)}
                          >
                            {d.isInstalling ? 'View Install' : 'Connect'}
                          </Button>
                        </span>
                      </Tooltip>
                    ) : d.isTransitioning ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        loading
                        disabled
                      >
                        {d.isBuilding
                          ? 'Building…'
                          : d.isStarting
                            ? 'Starting…'
                            : d.isStopping
                              ? 'Stopping…'
                              : 'Working…'}
                      </Button>
                    ) : (
                      <Tooltip content={d.isPaused ? 'Resume desktop' : 'Start desktop'}>
                        <span>
                          <Button
                            variant="secondary"
                            size="sm"
                            loading={isPending}
                            disabled={isPending || d.isLocked}
                            icon={<Play size={13} />}
                            onClick={() => handlePlay(d._raw)}
                          >
                            {d.isPaused ? 'Resume' : 'Start'}
                          </Button>
                        </span>
                      </Tooltip>
                    )}

                    <Tooltip content="Open full Workstation Studio">
                      <span>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Open ${d.name}`}
                          icon={<ArrowUpRight size={14} />}
                          onClick={() => handlePcSelect(d._raw)}
                        />
                      </span>
                    </Tooltip>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Sticky Live Inspector Panel */}
          {inspected && (
            <div className="lg:col-span-5 lg:sticky lg:top-20 studio-card p-5 space-y-4">
              <DesktopMonitorPreview
                desktop={inspected.previewDesktop}
                compact
                refreshIntervalMs={15000}
                onClick={() => handlePcSelect(inspected._raw)}
                onConnect={
                  inspected.isReady || inspected.isInstalling
                    ? () => openConsole(inspected._raw)
                    : undefined
                }
                onPower={
                  !inspected.isLocked && !inspected.isTransitioning
                    ? (act) => handlePowerAction(inspected._raw, act)
                    : undefined
                }
              />

              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold tracking-tight text-fg m-0 truncate">
                    {inspected.name}
                  </h2>
                  <p className="text-xs text-fg-muted mt-0.5 mb-0 truncate">
                    {inspected.osLabel} · {inspected.ownerName} ·{' '}
                    <span className="font-mono">{inspected.localIp}</span>
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  iconRight={<ArrowUpRight size={13} />}
                  onClick={() => handlePcSelect(inspected._raw)}
                >
                  Full Studio
                </Button>
              </div>

              {/* Compact Tactile Power & Access Bar (Play/Start ALWAYS Accessible when paused/off) */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {inspected.isRunning ? (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={(!inspected.isReady && !inspected.isInstalling) || inspectedPending}
                      icon={<MonitorPlay size={14} />}
                      onClick={() => openConsole(inspected._raw)}
                    >
                      {inspected.isInstalling ? 'View Install' : 'Connect'}
                    </Button>
                  ) : inspected.isTransitioning ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading
                      disabled
                    >
                      {inspected.isBuilding
                        ? 'Building…'
                        : inspected.isStarting
                          ? 'Starting…'
                          : inspected.isStopping
                            ? 'Stopping…'
                            : 'Working…'}
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      loading={inspectedPending}
                      disabled={inspectedPending || inspected.isLocked}
                      icon={<Play size={14} />}
                      onClick={() => handlePlay(inspected._raw)}
                    >
                      {inspected.isPaused ? 'Resume' : 'Start'}
                    </Button>
                  )}

                  <div className="inline-flex items-center rounded-md border border-border-default bg-surface-1 p-0.5 gap-0.5 shadow-sm">
                    <Tooltip
                      content={
                        inspected.isRunning
                          ? 'Pause desktop'
                          : inspected.isTransitioning
                            ? 'Desktop is provisioning'
                            : inspected.isPaused
                              ? 'Resume desktop'
                              : 'Start desktop'
                      }
                    >
                      <button
                        type="button"
                        disabled={inspectedPending || inspected.isLocked || inspected.isTransitioning}
                        onClick={() =>
                          handlePowerAction(
                            inspected._raw,
                            inspected.isRunning ? 'pause' : 'start',
                          )
                        }
                        className="h-7 w-8 rounded flex items-center justify-center text-fg-muted hover:text-fg hover:bg-surface-2 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                        aria-label={inspected.isRunning ? 'Pause' : 'Start'}
                      >
                        {inspected.isRunning ? <Pause size={14} /> : <Play size={14} />}
                      </button>
                    </Tooltip>

                    <Tooltip content="Reboot desktop">
                      <button
                        type="button"
                        disabled={!inspected.isRunning || inspectedPending || inspected.isLocked}
                        onClick={() => handlePowerAction(inspected._raw, 'reboot')}
                        className="h-7 w-8 rounded flex items-center justify-center text-fg-muted hover:text-fg hover:bg-surface-2 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                        aria-label="Reboot"
                      >
                        <RotateCw size={14} />
                      </button>
                    </Tooltip>

                    <Tooltip content="Stop desktop">
                      <button
                        type="button"
                        disabled={
                          (!inspected.isRunning && !inspected.isPaused) ||
                          inspectedPending ||
                          inspected.isLocked
                        }
                        onClick={() => handlePowerAction(inspected._raw, 'stop')}
                        className="h-7 w-8 rounded flex items-center justify-center text-fg-muted hover:text-danger hover:bg-danger/10 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                        aria-label="Stop"
                      >
                        <Square size={12} />
                      </button>
                    </Tooltip>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Terminal size={13} />}
                  onClick={() => handlePcSelect(inspected._raw, 'tab=console')}
                >
                  Console
                </Button>
              </div>

              {/* Live Spec Readout */}
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-border-subtle bg-surface-1/70 p-3 text-center">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-fg-subtle">CPU</div>
                  <div className="font-mono text-sm font-bold text-fg mt-0.5">
                    {inspected.cpuCores} vCPU
                  </div>
                  <div className="font-mono text-[10px] text-fg-muted">
                    {inspected.isRunning
                      ? liveCpuPct != null
                        ? `${liveCpuPct}% live`
                        : 'Running'
                      : inspected.isBuilding
                        ? 'Building…'
                        : inspected.isPaused
                          ? 'Paused'
                          : 'Idle'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-fg-subtle">Memory</div>
                  <div className="font-mono text-sm font-bold text-fg mt-0.5">
                    {inspected.ramGB} GB
                  </div>
                  <div className="font-mono text-[10px] text-fg-muted">
                    {inspected.isRunning && liveRamUsedGb != null
                      ? `${liveRamUsedGb}G used`
                      : inspected.diskGB
                        ? `${inspected.diskGB}G disk`
                        : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-fg-subtle">GPU VRAM</div>
                  <div className="font-mono text-sm font-bold text-accent mt-0.5">
                    {inspected.gpuMode === 'shared'
                      ? formatVramRangeGb(inspected.gpuVramMinMb, inspected.gpuVramMaxMb)
                      : inspected.gpuMode === 'vfio'
                        ? 'VFIO'
                        : 'None'}
                  </div>
                  <div className="font-mono text-[10px] text-fg-muted">
                    {inspected.gpuMode === 'shared'
                      ? 'InfiniGPU Shared'
                      : inspected.gpuMode === 'vfio'
                        ? 'Dedicated'
                        : 'CPU only'}
                  </div>
                </div>
              </div>

              {/* Quick Jumps & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Sliders size={13} />}
                    onClick={() => handlePcSelect(inspected._raw, 'tab=hardware')}
                  >
                    Tune Hardware &amp; VRAM
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={inspected.isLocked}
                    icon={<History size={13} />}
                    onClick={() => handleSaveCheckpoint(inspected._raw)}
                  >
                    Save Undo Point
                  </Button>
                </div>

                <Tooltip content="Delete desktop">
                  <span>
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={`Delete ${inspected.name}`}
                      disabled={inspected.isLocked}
                      icon={<Trash2 size={13} className="text-danger" />}
                      onClick={() => handleDelete(inspected._raw)}
                    />
                  </span>
                </Tooltip>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* MONITOR WALL MODE */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((d) => (
            <div key={d.id} className="studio-card studio-card-hover p-3.5 space-y-3.5">
              <DesktopMonitorPreview
                desktop={d.previewDesktop}
                refreshIntervalMs={20000}
                onClick={() => handlePcSelect(d._raw)}
                onConnect={d.isReady || d.isInstalling ? () => openConsole(d._raw) : undefined}
                onPower={
                  !d.isLocked && !d.isTransitioning ? (act) => handlePowerAction(d._raw, act) : undefined
                }
              />
              <div className="px-1 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handlePcSelect(d._raw)}
                  className="flex items-center gap-2.5 text-left min-w-0 group"
                >
                  <OsIcon os={d.os} size={20} />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-fg group-hover:text-accent transition-colors truncate">
                      {d.name}
                    </div>
                    <div className="text-xs text-fg-muted truncate">
                      {d.ownerName} · {d.departmentName}
                    </div>
                  </div>
                </button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Terminal size={13} />}
                  onClick={() => handlePcSelect(d._raw, 'tab=console')}
                >
                  Console
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteConfirmation?.isOpen)}
        onClose={() => {
          if (!isDeleting) cancelDelete();
        }}
        size="sm"
      >
        <DialogTitle>
          <ResponsiveStack direction="row" gap={2} align="center">
            <AlertCircle size={16} className="text-danger" />
            Delete {deleteConfirmation?.machine?.name ? `"${deleteConfirmation.machine.name}"` : 'desktop'}?
          </ResponsiveStack>
        </DialogTitle>
        <DialogDescription>
          {deleteConfirmation?.machine
            ? `This permanently removes ${deleteConfirmation.machine.name} and all its disk data.`
            : 'This action cannot be undone.'}
        </DialogDescription>
        <DialogBody>
          <p className="text-xs text-fg-muted m-0">
            All undo checkpoints, volumes, and attached configuration will be lost and cannot be recovered.
          </p>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={cancelDelete} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={confirmDelete}
            loading={isDeleting}
            disabled={isDeleting}
          >
            Delete desktop
          </Button>
        </DialogButtons>
      </Dialog>

      {/* New Desktop Wizard Modal */}
      <CreateDesktopModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </Page>
  );
}
