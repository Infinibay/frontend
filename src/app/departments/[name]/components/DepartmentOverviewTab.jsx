'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import {
  Activity,
  ExternalLink,
  Monitor,
  Moon,
  Network,
  Play,
  Plus,
  Shield,
  Sparkles,
  Square,
} from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  ResponsiveGrid,
  ResponsiveStack,
  Skeleton,
  Switch,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { StatusChip } from '@/components/common/StatusChip';
import { OsIcon } from '@/components/common/OsIcon';
import { useOpenConsole } from '@/hooks/useOpenConsole';
import {
  DEPARTMENT_OVERVIEW_Q,
  STOP_IDLE_DESKTOPS_M,
  UPDATE_DEPARTMENT_SETTINGS_M,
} from './departmentGql';

const pctOf = (used, max) => {
  if (!max || max <= 0) return Math.min(100, used > 0 ? 18 : 0);
  return Math.min(100, Math.round((used / max) * 100));
};

// Unified telemetry color language: accent (<75%), amber (>=75%), red (>=90%)
const barToneClass = (pct, hasQuota) => {
  if (!hasQuota) return 'bg-accent';
  if (pct >= 90) return 'bg-danger';
  if (pct >= 75) return 'bg-warning';
  return 'bg-accent';
};

const formatRelative = (ts) => {
  if (!ts) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(ts).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
};

const DepartmentOverviewTab = ({
  department,
  machines = [],
  stats,
  onNewDesktop,
  onOpenDesktop,
  onPlay,
  onStop,
  onNavigateTab,
}) => {
  const [stoppingIdle, setStoppingIdle] = useState(false);
  const openConsole = useOpenConsole();

  const { data, loading, refetch } = useQuery(DEPARTMENT_OVERVIEW_Q, {
    variables: { departmentId: department?.id },
    skip: !department?.id,
    fetchPolicy: 'cache-and-network',
  });

  const [updateSettings, { loading: savingSettings }] = useMutation(
    UPDATE_DEPARTMENT_SETTINGS_M,
  );
  const [stopIdle] = useMutation(STOP_IDLE_DESKTOPS_M);

  const ov = data?.departmentOverview;

  const handleToggleAutoSleep = async (nextEnabled) => {
    try {
      await updateSettings({
        variables: {
          input: {
            departmentId: department.id,
            autoSleepEnabled: nextEnabled,
            autoSleepIdleMinutes: ov?.autoSleepIdleMinutes || 30,
          },
        },
      });
      toast.success(
        nextEnabled
          ? `Auto-Sleep enabled (${ov?.autoSleepIdleMinutes || 30}m idle timeout)`
          : 'Auto-Sleep disabled',
      );
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not update Auto-Sleep');
    }
  };

  const handleStopIdle = async () => {
    setStoppingIdle(true);
    try {
      const res = await stopIdle({ variables: { departmentId: department.id } });
      const r = res.data?.stopIdleDepartmentDesktops;
      if (r?.affectedCount > 0) {
        toast.success(r.message || `Suspended ${r.affectedCount} idle desktop(s)`);
      } else {
        toast.info(r?.message || 'No idle desktops found');
      }
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Failed to suspend idle desktops');
    } finally {
      setStoppingIdle(false);
    }
  };

  if (loading && !ov) {
    return (
      <ResponsiveStack direction="col" gap={4}>
        <ResponsiveGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={3}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} height={110} />
          ))}
        </ResponsiveGrid>
        <Skeleton height={86} />
        <Skeleton height={220} />
      </ResponsiveStack>
    );
  }

  const vcpuPct = ov?.maxVcpus
    ? pctOf(ov?.runningVcpus ?? 0, ov.maxVcpus)
    : pctOf(ov?.runningVcpus ?? 0, ov?.allocatedVcpus || 0);
  const ramPct = ov?.maxRamGB
    ? pctOf(ov?.runningRamGB ?? 0, ov.maxRamGB)
    : pctOf(ov?.runningRamGB ?? 0, ov?.allocatedRamGB || 0);
  const vramPct = ov?.maxVramGB
    ? pctOf(ov?.runningVramGB ?? 0, ov.maxVramGB)
    : pctOf(ov?.runningVramGB ?? 0, ov?.reservedVramMaxGB || ov?.reservedVramMinGB || 0);
  const totalDesktopsCount = ov?.totalDesktops ?? machines.length;
  const storagePct = ov?.maxStorageGB
    ? pctOf(ov?.allocatedStorageGB ?? 0, ov.maxStorageGB)
    : totalDesktopsCount > 0
      ? Math.round(((ov?.protectedDesktops ?? 0) / totalDesktopsCount) * 100)
      : 0;

  const capacityCards = [
    {
      label: 'vCPU',
      value: ov?.maxVcpus
        ? `${ov.allocatedVcpus} / ${ov.maxVcpus}`
        : `${ov?.allocatedVcpus ?? 0} alloc`,
      sub: `${ov?.runningVcpus ?? 0} active now`,
      pct: vcpuPct,
      hasQuota: Boolean(ov?.maxVcpus),
    },
    {
      label: 'Allocated RAM',
      value: ov?.maxRamGB
        ? `${ov.allocatedRamGB} / ${ov.maxRamGB} GB`
        : `${ov?.allocatedRamGB ?? 0} GB`,
      sub: `${ov?.runningRamGB ?? 0} GB active now`,
      pct: ramPct,
      hasQuota: Boolean(ov?.maxRamGB),
    },
    {
      label: 'InfiniGPU VRAM',
      value: ov?.maxVramGB
        ? `${ov.runningVramGB} / ${ov.maxVramGB} GB`
        : ov?.gpuDesktops > 0
          ? `${ov.runningVramGB} GB live`
          : '0 GB',
      sub:
        ov?.gpuDesktops > 0
          ? `${ov.reservedVramMinGB}–${ov.reservedVramMaxGB} GB elastic`
          : 'No GPU desktops yet',
      pct: vramPct,
      hasQuota: Boolean(ov?.maxVramGB),
    },
    {
      label: 'Storage & Backups',
      value: ov?.maxStorageGB
        ? `${ov.allocatedStorageGB} / ${ov.maxStorageGB} GB`
        : `${ov?.allocatedStorageGB ?? 0} GB`,
      sub: `${ov?.protectedDesktops ?? 0}/${totalDesktopsCount} backed up`,
      pct: storagePct,
      hasQuota: Boolean(ov?.maxStorageGB),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Live Department Capacity Strip */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-fg">Department Capacity &amp; Allocation</h2>
            <p className="text-xs text-fg-muted mt-0.5">
              Real-time compute, elastic VRAM, and storage footprint across {department?.name || 'this team'}.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => onNavigateTab?.('quotas')}>
            Edit quotas →
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {capacityCards.map((m) => (
            <div
              key={m.label}
              className="rounded-lg border border-border-subtle bg-surface-1/60 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-fg-muted font-medium truncate">{m.label}</span>
                <span className="font-mono font-bold text-fg shrink-0">{m.value}</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-surface-3 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${barToneClass(m.pct, m.hasQuota)}`}
                  style={{ width: `${Math.max(m.pct > 0 ? 4 : 0, m.pct)}%` }}
                />
              </div>
              <div className="text-[11px] text-fg-subtle truncate">{m.sub}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Policy Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="studio-card p-5 flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle flex items-center gap-1.5">
              <Network size={12} className="text-accent" /> Network &amp; VPN
            </div>
            <div className="text-sm font-bold text-fg font-mono truncate">
              {department?.ipSubnet || 'Subnet active'}
            </div>
            <div className="text-xs text-fg-muted truncate">
              {ov?.privateDnsEnabled ? `*.${ov.privateDnsDomain}` : 'Private DNS off'} ·{' '}
              {ov?.vpnEnabled ? `VPN active (${ov.vpnPeersCount} devices)` : 'VPN off'}
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => onNavigateTab?.('network')}>
            Configure
          </Button>
        </div>

        <div className="studio-card p-5 flex items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle flex items-center gap-1.5">
              <Shield size={12} className="text-accent" /> Firewall &amp; Content Filter
            </div>
            <div className="text-sm font-bold text-fg flex items-center gap-1.5">
              <span>
                {department?.firewallPolicy === 'ALLOW_ALL'
                  ? 'Open (Allow All)'
                  : 'Zero-Trust (Block All)'}
              </span>
            </div>
            <div className="text-xs text-fg-muted truncate">
              {ov?.poolsCount ?? 0} pools · {ov?.membersCount ?? 0} team members ·{' '}
              {ov?.sharedStorageEnabled ? 'Drive mounted' : 'Drive offline'}
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => onNavigateTab?.('firewall')}>
            Manage Rules
          </Button>
        </div>
      </div>

      {/* Smart Autopilot Strip */}
      <div className="studio-card p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
                ov?.autoSleepEnabled
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-amber-500/15 text-amber-400'
              }`}
            >
              {ov?.autoSleepEnabled ? <Moon size={16} /> : <Sparkles size={16} />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-fg">Smart Autopilot</h2>
                <Badge tone={ov?.autoSleepEnabled ? 'success' : 'neutral'}>
                  {ov?.autoSleepEnabled
                    ? `Auto-Sleep · ${ov.autoSleepIdleMinutes}m idle`
                    : 'Manual power'}
                </Badge>
                {ov?.idleDesktopsCount > 0 ? (
                  <Badge tone="warning">
                    {ov.idleDesktopsCount} idle · reclaim {ov.reclaimableRamGB} GB RAM
                    {ov.reclaimableVramGB > 0 ? ` + ${ov.reclaimableVramGB} GB VRAM` : ''}
                  </Badge>
                ) : null}
              </div>
              <p className="text-xs text-fg-muted mt-0.5">
                {ov?.autoSleepEnabled
                  ? 'Idle desktops are suspended automatically to free host RAM and InfiniGPU VRAM.'
                  : 'Automatically suspend idle desktops to reclaim RAM and GPU VRAM without losing user sessions.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Switch
              label="Auto-Sleep"
              checked={Boolean(ov?.autoSleepEnabled)}
              disabled={savingSettings}
              onChange={(e) => handleToggleAutoSleep(e.target.checked)}
            />
            {ov?.idleDesktopsCount > 0 ? (
              <Button
                size="sm"
                variant="primary"
                icon={<Moon size={13} />}
                loading={stoppingIdle}
                onClick={handleStopIdle}
              >
                Suspend {ov.idleDesktopsCount} Idle
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Member Workstations + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 studio-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-fg">
                Workstations in {department?.name} ({machines.length})
              </h2>
              <p className="text-xs text-fg-muted mt-0.5">
                Click any desktop to open its live studio view.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {machines.length > 6 ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => onNavigateTab?.('desktops')}
                >
                  View all ({machines.length})
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="secondary"
                icon={<Plus size={12} />}
                onClick={onNewDesktop}
              >
                New Desktop
              </Button>
            </div>
          </div>

          {machines.length === 0 ? (
            <EmptyState
              variant="dashed"
              icon={<Monitor size={18} />}
              title={`${department?.name || 'This department'} has no desktops yet`}
              description="Create a desktop or spin up a pool from a blueprint to get started."
              actions={
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Plus size={14} />}
                  onClick={onNewDesktop}
                >
                  New Desktop
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {machines.slice(0, 6).map((vm) => {
                const isRunning = (vm.status || '').toLowerCase() === 'running';
                const ownerName = vm.user
                  ? `${vm.user.firstName || ''} ${vm.user.lastName || ''}`.trim() ||
                    vm.user.email
                  : 'Unassigned';
                const cores = vm.cpuCores ?? vm.configuration?.cores ?? vm.template?.cores ?? 0;
                const ram = vm.ramGB ?? vm.configuration?.ram ?? vm.template?.ram ?? 0;

                return (
                  <div
                    key={vm.id}
                    onClick={() => onOpenDesktop?.(vm)}
                    className="cursor-pointer rounded-lg border border-border-subtle bg-surface-1/60 hover:border-border-strong p-3.5 flex flex-col justify-between gap-3 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg border border-border-subtle bg-surface-raised flex items-center justify-center shrink-0">
                          <OsIcon os={vm.os || vm.configuration?.os || 'ubuntu'} size={20} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-fg truncate">{vm.name}</div>
                          <div className="text-xs text-fg-muted truncate">
                            {ownerName} · {cores}c / {ram} GB
                            {vm.localIP ? (
                              <>
                                {' · '}
                                <span className="font-mono">{vm.localIP}</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>
                      <StatusChip
                        status={
                          isRunning
                            ? 'online'
                            : ['paused', 'suspended'].includes((vm.status || '').toLowerCase())
                              ? 'degraded'
                              : (vm.status || '').toLowerCase() === 'starting'
                                ? 'provisioning'
                                : (vm.status || '').toLowerCase() === 'error'
                                  ? 'error'
                                  : 'offline'
                        }
                        size="xs"
                      />
                    </div>

                    <div
                      className="flex items-center justify-end gap-1.5 pt-2 border-t border-border-subtle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isRunning ? (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<ExternalLink size={12} />}
                            onClick={() => openConsole(vm, vm.configuration?.graphic)}
                          >
                            Connect
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<Square size={12} />}
                            onClick={() => onStop?.(vm)}
                            aria-label={`Stop ${vm.name}`}
                          >
                            Stop
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Play size={12} />}
                          onClick={() => onPlay?.(vm)}
                        >
                          Start
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="studio-card p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Activity size={15} className="text-accent" />
            <h2 className="text-sm font-bold text-fg">Recent Activity</h2>
          </div>

          {ov?.recentActivity?.length ? (
            <div className="divide-y divide-border-subtle">
              {ov.recentActivity.slice(0, 6).map((item) => (
                <div key={item.id} className="py-2.5 first:pt-0 last:pb-0 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-fg truncate">
                      {item.title}
                    </span>
                    <span className="text-[11px] text-fg-subtle shrink-0">
                      {formatRelative(item.timestamp)}
                    </span>
                  </div>
                  <span className="text-[11px] text-fg-muted truncate">
                    {item.detail}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-fg-muted py-2">
              No recent department events recorded yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default DepartmentOverviewTab;
