'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Alert, Avatar, Button, EmptyState, Page, Skeleton } from '@infinibay/harbor';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Monitor,
  MonitorPlay,
  Play,
  Plus,
  RefreshCw,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';

import { fetchVms } from '@/state/slices/vms';
import { fetchDepartments } from '@/state/slices/departments';
import { selectUser } from '@/state/slices/auth';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import { usePageHeader } from '@/hooks/usePageHeader';
import { useOpenConsole } from '@/hooks/useOpenConsole';
import { useGetNodeInventoryQuery } from '@/gql/hooks';
import { StatusChip } from '@/components/common/StatusChip';
import { OsIcon } from '@/components/common/OsIcon';
import { DesktopMonitorPreview } from '@/components/common/DesktopMonitorPreview';
import { CreateDesktopModal } from '@/components/CreateMachine/CreateDesktopModal';
import { SelfHealExpandableCard } from '@/components/overview/SelfHealExpandableCard';
import { useComputerActions } from '@/app/desktops/hooks/useComputerActions';
import {
  extractActionError,
  normalizeMachine,
} from '@/app/desktops/hooks/desktopNormalizer';

const SOCKET_CONNECTION_STATS_QUERY = gql`
  query OverviewSocketConnectionStats {
    socketConnectionStats {
      totalConnections
      activeConnections
      connections {
        vmId
        isConnected
        lastMessageTime
        keepAlive {
          averageRtt
        }
      }
    }
  }
`;

const SYSTEM_DIAGNOSTICS_Q = gql`
  query OverviewSystemDiagnostics {
    systemDiagnostics {
      id
      category
      severity
      title
      description
      fixAction
      fixLabel
      targetId
      autoFixable
      href
    }
  }
`;

const RUN_SELF_HEAL_FIX_M = gql`
  mutation OverviewRunSelfHealFix($fixAction: String!, $targetId: String) {
    runSelfHealFix(fixAction: $fixAction, targetId: $targetId) {
      success
      message
      fixedCount
    }
  }
`;

/**
 * Format a millisecond latency / interval into crisp human-readable units:
 * <1000ms -> "42ms", <60s -> "2.4s", <60m -> "1m 9s", >=60m -> "1h 12m".
 */
function formatSmartDurationMs(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n < 1000) return `${Math.round(n)}ms`;
  if (n < 60_000) return `${(n / 1000).toFixed(1)}s`;
  const totalSec = Math.floor(n / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  }
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

export default function OverviewPage() {
  const router = useRouter();
  const currentUser = useSelector(selectUser);
  const pendingActions = useSelector((state) => state.vms?.pendingActions || {});
  const [createOpen, setCreateOpen] = useState(false);
  const [selfHealExpanded, setSelfHealExpanded] = useState(false);
  const [fixingId, setFixingId] = useState(null);
  const [applyingBatch, setApplyingBatch] = useState(false);
  const [recheckingDiag, setRecheckingDiag] = useState(false);
  const selfHealRef = useRef(null);

  const openConsole = useOpenConsole();
  const { handlePcSelect, handlePlay, handlePowerAction } = useComputerActions();

  const helpConfig = useMemo(
    () => ({
      title: 'Overview',
      description: 'Live workspace snapshot of running desktops, active sessions, and system health.',
      icon: <Activity size={20} />,
      sections: [
        {
          id: 'what',
          title: 'What it is',
          content:
            'Overview highlights live running desktops with real screen previews, standby machines ready for 1-click start, and any self-heal items that need attention.',
        },
        {
          id: 'when',
          title: 'When to use it',
          content:
            'Start here to see who is connected, launch a desktop session in one click, or spin up a new Windows or Linux workstation.',
        },
        {
          id: 'action',
          title: 'Recommended action',
          content:
            'Click Connect on any running workstation to launch InfiniGPU, or expand the health panel to inspect and apply individual fixes.',
        },
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Overview', isCurrent: true },
      ],
      actions: [],
      helpConfig,
    },
    [helpConfig],
  );

  const {
    data: machines,
    isLoading: vmsLoading,
    error: vmsError,
    refresh: refreshVms,
  } = useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 30 * 1000,
    transform: (data) => data.items || data || [],
  });

  const {
    isLoading: deptLoading,
    error: deptError,
    refresh: refreshDepartments,
  } = useEnsureData('departments', fetchDepartments, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 5 * 60 * 1000,
    transform: (data) => data.items || data || [],
  });

  const { data: nodeData, refetch: refetchNodes } = useGetNodeInventoryQuery({
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'ignore',
  });

  const { data: sessionData, refetch: refetchSessions } = useQuery(
    SOCKET_CONNECTION_STATS_QUERY,
    {
      fetchPolicy: 'cache-and-network',
      errorPolicy: 'ignore',
    },
  );

  const { data: diagData, refetch: refetchDiag } = useQuery(SYSTEM_DIAGNOSTICS_Q, {
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'ignore',
  });

  const [runSelfHealFix] = useMutation(RUN_SELF_HEAL_FIX_M);

  useRealtimeRefetch('vms', () => {
    refreshVms().catch(() => {});
    refetchSessions().catch(() => {});
    refetchDiag().catch(() => {});
  }, {
    minIntervalMs: 1500,
  });
  useRealtimeRefetch('agent_connections', refetchSessions, {
    actions: ['update'],
    minIntervalMs: 2000,
  });
  useRealtimeRefetch('nodes', refetchNodes, {
    actions: ['update', 'delete'],
    minIntervalMs: 4000,
  });

  const normalized = useMemo(
    () => (machines || []).map(normalizeMachine).filter(Boolean),
    [machines],
  );

  const runningDesktops = useMemo(
    () => normalized.filter((d) => d.isRunning),
    [normalized],
  );
  const inProgressDesktops = useMemo(
    () => normalized.filter((d) => !d.isRunning && d.isTransitioning),
    [normalized],
  );
  const standbyDesktops = useMemo(
    () => normalized.filter((d) => !d.isRunning && !d.isTransitioning),
    [normalized],
  );

  const connectionsByVmId = useMemo(() => {
    const map = new Map();
    for (const c of sessionData?.socketConnectionStats?.connections || []) {
      if (c?.vmId && c.isConnected) {
        map.set(c.vmId, c);
      }
    }
    return map;
  }, [sessionData]);

  const activeSessionCount =
    sessionData?.socketConnectionStats?.activeConnections ?? connectionsByVmId.size;

  const onlineHosts = useMemo(() => {
    const nodesList = nodeData?.nodes || [];
    if (nodesList.length === 0) return 1;
    return nodesList.filter((n) => String(n.status || '').toLowerCase() === 'online').length;
  }, [nodeData?.nodes]);
  const staleNodes = nodeData?.nodeInventorySummary?.staleNodes ?? 0;

  // Single canonical list of items needing attention so the top pulse pill
  // and expandable Self-Heal card always show the exact same count.
  const attentionItems = useMemo(() => {
    const list = [...(diagData?.systemDiagnostics || [])];
    const hasStaleDiag = list.some((item) => item.id === 'stale-nodes');
    if (staleNodes > 0 && !hasStaleDiag) {
      list.unshift({
        id: 'stale-nodes-inventory',
        category: 'infrastructure',
        severity: 'medium',
        title: `${staleNodes} infrastructure ${staleNodes === 1 ? 'node is' : 'nodes are'} offline or stale`,
        description:
          'One or more cluster hosts have stopped sending heartbeats. Inspect their status in Infrastructure.',
        fixAction: 'OPEN_INFRASTRUCTURE',
        fixLabel: 'Inspect nodes',
        targetId: null,
        autoFixable: false,
        href: '/infrastructure',
      });
    }
    return list;
  }, [diagData, staleNodes]);

  const handleOpenAttentionPanel = () => {
    setSelfHealExpanded(true);
    window.setTimeout(() => {
      selfHealRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  const handleRecheckDiagnostics = async () => {
    setRecheckingDiag(true);
    try {
      await Promise.all([refetchDiag(), refetchNodes()]);
    } catch (err) {
      toast.error(extractActionError(err, 'Failed to refresh system diagnostics'));
    } finally {
      setRecheckingDiag(false);
    }
  };

  const handleApplySingleFix = async (item) => {
    if (!item?.fixAction || fixingId || applyingBatch) return;
    setFixingId(item.id);
    try {
      const { data, error } = await runSelfHealFix({
        variables: {
          fixAction: item.fixAction,
          targetId: item.targetId ?? null,
        },
      });
      if (error) throw error;
      const result = data?.runSelfHealFix;
      if (result?.success === false) {
        toast.error(result.message || `Could not apply fix for "${item.title}".`);
      } else {
        toast.success(result?.message || `Fixed "${item.title}".`);
      }
      await Promise.all([refetchDiag(), refetchNodes()]);
    } catch (err) {
      toast.error(extractActionError(err, `Failed to apply fix for "${item.title}"`));
    } finally {
      setFixingId(null);
    }
  };

  const handleApplySelectedFixes = async (selectedItems) => {
    if (!selectedItems?.length || fixingId || applyingBatch) return;
    setApplyingBatch(true);
    let fixed = 0;
    let failed = 0;
    try {
      for (const item of selectedItems) {
        try {
          const { data, error } = await runSelfHealFix({
            variables: {
              fixAction: item.fixAction,
              targetId: item.targetId ?? null,
            },
          });
          if (error || data?.runSelfHealFix?.success === false) {
            failed += 1;
          } else {
            fixed += 1;
          }
        } catch {
          failed += 1;
        }
      }
      await Promise.all([refetchDiag(), refetchNodes()]);
      if (fixed > 0 && failed === 0) {
        toast.success(
          fixed === 1
            ? 'Applied 1 fix successfully.'
            : `Applied ${fixed} fixes successfully.`,
        );
      } else if (fixed > 0) {
        toast.warning(`Applied ${fixed} fix(es); ${failed} failed and still need review.`);
      } else {
        toast.error('Could not apply the selected fixes.');
      }
    } catch (err) {
      toast.error(extractActionError(err, 'Failed to apply selected fixes'));
    } finally {
      setApplyingBatch(false);
    }
  };

  const handleRetry = () => {
    if (vmsError) refreshVms().catch(() => {});
    if (deptError) refreshDepartments().catch(() => {});
  };

  const greetingName = currentUser?.firstName || 'Admin';
  const initialLoading = (vmsLoading || deptLoading) && normalized.length === 0 && !vmsError;
  const anyError = vmsError || deptError;
  const totalAttentionCount = attentionItems.length;

  return (
    <Page>
      <div className="space-y-8">
        {/* 1. Calm Top Header + Single-Line System Health Pulse */}
        <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-fg m-0">
              Welcome back, {greetingName}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-fg-muted">
              {totalAttentionCount === 0 ? (
                <span className="inline-flex items-center gap-1.5 text-success font-medium">
                  <CheckCircle2 size={16} />
                  System healthy · {onlineHosts} {onlineHosts === 1 ? 'host' : 'hosts'} online
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenAttentionPanel}
                  className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-xs font-semibold text-warning hover:bg-warning/15 transition-colors"
                >
                  <Wrench size={13} />
                  {totalAttentionCount} {totalAttentionCount === 1 ? 'item needs' : 'items need'} attention · Show details
                </button>
              )}
              <span className="text-fg-subtle">·</span>
              <span>
                <strong className="text-fg font-semibold">{runningDesktops.length}</strong> running
                {inProgressDesktops.length > 0 && (
                  <>
                    , <strong className="text-info font-semibold">{inProgressDesktops.length}</strong>{' '}
                    {inProgressDesktops.every((d) => d.isBuilding) ? 'building' : 'in progress'}
                  </>
                )}
                , <strong className="text-fg font-semibold">{standbyDesktops.length}</strong> off or paused
              </span>
              <span className="text-fg-subtle">·</span>
              <span>
                <strong className="text-fg font-semibold">{activeSessionCount}</strong> active{' '}
                {activeSessionCount === 1 ? 'session' : 'sessions'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              iconRight={<ArrowRight size={13} />}
              onClick={() => router.push('/desktops')}
            >
              All Desktops
            </Button>
            <div data-tour="new-desktop">
              <Button
                variant="primary"
                size="sm"
                icon={<Plus size={14} />}
                onClick={() => setCreateOpen(true)}
              >
                New Desktop
              </Button>
            </div>
          </div>
        </section>

        {/* Load Error Banner */}
        {anyError && (
          <Alert
            tone="danger"
            title="Couldn't load workspace overview"
            actions={
              <Button
                size="sm"
                variant="secondary"
                icon={<RefreshCw size={14} />}
                onClick={handleRetry}
              >
                Retry
              </Button>
            }
          >
            {String(anyError?.message || anyError)}
          </Alert>
        )}

        {/* Loading Skeleton */}
        {initialLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="studio-card p-4 space-y-4">
                <Skeleton height={165} />
                <Skeleton height={22} width="65%" />
                <Skeleton height={16} width="45%" />
              </div>
            ))}
          </div>
        ) : !anyError && normalized.length === 0 ? (
          <div className="studio-card p-12">
            <EmptyState
              icon={<Monitor size={24} />}
              title="Your workspace is ready"
              description="Create your first Windows or Linux desktop with the guided wizard to see live machines and active users here."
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
        ) : (
          <>
            {/* 2. Running Now — Live Monitor Preview Cards */}
            <section data-tour="overview-live" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-fg m-0">Running now</h2>
                  <p className="text-xs text-fg-muted mt-0.5 mb-0">
                    Active desktops with live screen previews and 1-click access.
                  </p>
                </div>
                <span className="text-xs text-fg-muted font-mono">
                  {runningDesktops.length} online
                </span>
              </div>

              {runningDesktops.length === 0 ? (
                <div className="studio-card p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-fg">No desktops running right now</div>
                    <p className="text-xs text-fg-muted mt-0.5 mb-0">
                      Start any standby desktop below in one click or spin up a fresh machine.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Plus size={14} />}
                    onClick={() => setCreateOpen(true)}
                  >
                    New Desktop
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {runningDesktops.map((d) => {
                    const liveConn = connectionsByVmId.get(d.id);
                    const formattedRtt = formatSmartDurationMs(liveConn?.keepAlive?.averageRtt);
                    return (
                      <div key={d.id} className="studio-card studio-card-hover p-4 space-y-4">
                        <DesktopMonitorPreview
                          desktop={d.previewDesktop}
                          refreshIntervalMs={15000}
                          onClick={() => handlePcSelect(d._raw)}
                          onConnect={d.isReady || d.isInstalling ? () => openConsole(d._raw) : undefined}
                          onPower={
                            !d.isLocked
                              ? (act) => handlePowerAction(d._raw, act)
                              : undefined
                          }
                        />

                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => handlePcSelect(d._raw)}
                              className="flex items-center gap-2.5 text-left min-w-0 group"
                            >
                              <OsIcon os={d.os} size={22} />
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-fg group-hover:text-accent transition-colors truncate">
                                  {d.name}
                                </div>
                                <div className="text-xs text-fg-muted truncate">
                                  {d.departmentName} · {d.osLabel}
                                </div>
                              </div>
                            </button>

                            <Button
                              variant="primary"
                              size="sm"
                              disabled={!d.isReady && !d.isInstalling}
                              icon={<MonitorPlay size={13} />}
                              onClick={() => openConsole(d._raw)}
                            >
                              {d.isInstalling ? 'View Install' : 'Connect'}
                            </Button>
                          </div>

                          {/* Owner & Live Status Footer */}
                          <div className="pt-3 border-t border-border-subtle flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2 min-w-0">
                              <Avatar name={d.ownerName} size="sm" />
                              <span className="text-fg font-medium truncate">
                                {d.ownerName}
                              </span>
                            </div>
                            {d.isInstalling ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-info shrink-0">
                                <span className="h-1.5 w-1.5 rounded-full bg-info animate-pulse" />
                                Installing OS…
                              </span>
                            ) : liveConn ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-success shrink-0">
                                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                                Connected{formattedRtt ? ` · ${formattedRtt}` : ''}
                              </span>
                            ) : (
                              <span className="text-[11px] text-fg-subtle shrink-0">
                                Ready for login
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 2b. Building & Starting — Provisioning / Transitional Desktops */}
            {inProgressDesktops.length > 0 && (
              <section className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-fg m-0">Building &amp; Starting</h2>
                    <p className="text-xs text-fg-muted mt-0.5 mb-0">
                      Desktops currently being provisioned or transitioning power state.
                    </p>
                  </div>
                  <span className="text-xs text-info font-mono">
                    {inProgressDesktops.length} in progress
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {inProgressDesktops.map((d) => {
                    const progressText = d.isBuilding
                      ? 'Provisioning disk & OS…'
                      : d.isStarting
                        ? 'Starting desktop…'
                        : d.isStopping
                          ? 'Shutting down…'
                          : d.isMoving
                            ? 'Moving host…'
                            : 'Working…';
                    return (
                      <div
                        key={d.id}
                        className="studio-card studio-card-hover px-4 py-3.5 flex items-center justify-between gap-4"
                      >
                        <button
                          type="button"
                          onClick={() => handlePcSelect(d._raw)}
                          className="flex items-center gap-3.5 min-w-0 text-left group"
                        >
                          <div className="h-10 w-10 rounded-lg border border-info/20 bg-info/10 flex items-center justify-center shrink-0">
                            <OsIcon os={d.os} size={22} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-fg group-hover:text-accent transition-colors truncate">
                                {d.name}
                              </span>
                              <StatusChip status={d.chipStatus} label={d.chipLabel} size="xs" />
                            </div>
                            <div className="text-xs text-fg-muted mt-0.5 flex items-center gap-1.5 truncate">
                              <span>{d.ownerName}</span>
                              <span>·</span>
                              <span>{d.departmentName}</span>
                            </div>
                          </div>
                        </button>

                        <span className="inline-flex items-center gap-1.5 rounded-md border border-info/20 bg-info/10 px-2.5 py-1 text-xs font-medium text-info shrink-0">
                          <span className="h-1.5 w-1.5 rounded-full bg-info animate-pulse" />
                          {progressText}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 3. Paused & Off — Clean Standby Shelf */}
            {standbyDesktops.length > 0 && (
              <section className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-fg m-0">Paused &amp; Off</h2>
                    <p className="text-xs text-fg-muted mt-0.5 mb-0">
                      Start any machine in one click when needed.
                    </p>
                  </div>
                  <span className="text-xs text-fg-muted font-mono">
                    {standbyDesktops.length} standby
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {standbyDesktops.map((d) => {
                    const isPending = Boolean(pendingActions[d.id]);
                    return (
                      <div
                        key={d.id}
                        className="studio-card studio-card-hover px-4 py-3.5 flex items-center justify-between gap-4"
                      >
                        <button
                          type="button"
                          onClick={() => handlePcSelect(d._raw)}
                          className="flex items-center gap-3.5 min-w-0 text-left group"
                        >
                          <div className="h-10 w-10 rounded-lg border border-border-subtle bg-surface-1 flex items-center justify-center shrink-0">
                            <OsIcon os={d.os} size={22} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-fg group-hover:text-accent transition-colors truncate">
                                {d.name}
                              </span>
                              <StatusChip status={d.chipStatus} label={d.chipLabel} size="xs" />
                            </div>
                            <div className="text-xs text-fg-muted mt-0.5 flex items-center gap-1.5 truncate">
                              <span>{d.ownerName}</span>
                              <span>·</span>
                              <span>{d.departmentName}</span>
                            </div>
                          </div>
                        </button>

                        <Button
                          variant="secondary"
                          size="sm"
                          loading={isPending}
                          disabled={isPending || d.isLocked || d.isTransitioning}
                          icon={<Play size={13} />}
                          onClick={() => handlePlay(d._raw)}
                        >
                          {d.isPaused ? 'Resume' : 'Start'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 4. Smoothly Expandable Inline Self-Heal Card — ONLY when issues exist */}
            {attentionItems.length > 0 && (
              <div ref={selfHealRef}>
                <SelfHealExpandableCard
                  items={attentionItems}
                  expanded={selfHealExpanded}
                  onToggleExpand={() => setSelfHealExpanded((v) => !v)}
                  onApplySingle={handleApplySingleFix}
                  onApplySelected={handleApplySelectedFixes}
                  onRecheck={handleRecheckDiagnostics}
                  rechecking={recheckingDiag}
                  fixingId={fixingId}
                  applyingBatch={applyingBatch}
                />
              </div>
            )}
          </>
        )}
      </div>

      <CreateDesktopModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
    </Page>
  );
}
