'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import {
  Activity,
  Cpu,
  ExternalLink,
  FolderOpen,
  HardDrive,
  MemoryStick,
  Monitor,
  Moon,
  Network,
  Play,
  Plus,
  Shield,
  Sparkles,
  Square,
  Zap,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Progress,
  ResponsiveGrid,
  ResponsiveStack,
  Skeleton,
  Switch,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { StatusChip } from '@/components/common/StatusChip';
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

const toneForPct = (pct, hasQuota) => {
  if (!hasQuota) return 'purple';
  if (pct >= 90) return 'danger';
  if (pct >= 75) return 'warning';
  return 'purple';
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

  return (
    <ResponsiveStack direction="col" gap={5}>
      {/* 4-Card Resource & Quota Strip */}
      <ResponsiveGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={3}>
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Cpu size={16} />}
          leadingIconTone="sky"
          title="vCPU"
          description={
            ov?.maxVcpus
              ? `${ov.runningVcpus} active · ${ov.allocatedVcpus} / ${ov.maxVcpus} quota`
              : `${ov?.runningVcpus ?? 0} active · ${ov?.allocatedVcpus ?? 0} allocated`
          }
        >
          <Progress
            value={vcpuPct}
            tone={toneForPct(vcpuPct, Boolean(ov?.maxVcpus))}
          />
        </Card>

        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<MemoryStick size={16} />}
          leadingIconTone="purple"
          title="Memory"
          description={
            ov?.maxRamGB
              ? `${ov.runningRamGB} GB active · ${ov.allocatedRamGB} / ${ov.maxRamGB} GB`
              : `${ov?.runningRamGB ?? 0} GB active · ${ov?.allocatedRamGB ?? 0} GB alloc`
          }
        >
          <Progress
            value={ramPct}
            tone={toneForPct(ramPct, Boolean(ov?.maxRamGB))}
          />
        </Card>

        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Zap size={16} />}
          leadingIconTone="emerald"
          title="InfiniGPU VRAM"
          description={
            ov?.gpuDesktops > 0
              ? `${ov.runningVramGB} GB live · ${ov.reservedVramMinGB}–${ov.reservedVramMaxGB} GB elastic`
              : 'No GPU desktops yet'
          }
        >
          <Progress
            value={vramPct}
            tone={toneForPct(vramPct, Boolean(ov?.maxVramGB))}
          />
        </Card>

        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<HardDrive size={16} />}
          leadingIconTone="amber"
          title="Storage & Backup"
          description={
            <>
              {ov?.allocatedStorageGB ?? 0} GB disks ·{' '}
              <span className="whitespace-nowrap">
                {ov?.protectedDesktops ?? 0}/{totalDesktopsCount} backed up
              </span>
            </>
          }
        >
          <Progress
            value={storagePct}
            tone={toneForPct(storagePct, Boolean(ov?.maxStorageGB))}
          />
        </Card>
      </ResponsiveGrid>

      {/* Smart Autopilot Banner */}
      <Card
        variant="default"
        spotlight={false}
        glow={false}
        leadingIcon={ov?.autoSleepEnabled ? <Moon size={18} /> : <Sparkles size={18} />}
        leadingIconTone={ov?.autoSleepEnabled ? 'emerald' : 'amber'}
        title={
          <ResponsiveStack direction="row" gap={2} align="center" wrap>
            <span>Smart Autopilot</span>
            <Badge tone={ov?.autoSleepEnabled ? 'success' : 'neutral'}>
              {ov?.autoSleepEnabled
                ? `Auto-Sleep active · ${ov.autoSleepIdleMinutes}m idle`
                : 'Manual power'}
            </Badge>
            {ov?.idleDesktopsCount > 0 ? (
              <Badge tone="warning">
                {ov.idleDesktopsCount} idle · reclaim {ov.reclaimableRamGB} GB RAM
                {ov.reclaimableVramGB > 0 ? ` + ${ov.reclaimableVramGB} GB VRAM` : ''}
              </Badge>
            ) : null}
          </ResponsiveStack>
        }
        description={
          ov?.autoSleepEnabled
            ? 'Idle desktops are suspended automatically to free host RAM and InfiniGPU VRAM.'
            : 'Automatically suspend idle desktops to reclaim RAM and GPU VRAM without losing user sessions.'
        }
        footer={
          <ResponsiveStack direction="row" gap={3} align="center" wrap justify="between">
            <Switch
              label="Auto-Sleep idle desktops"
              checked={Boolean(ov?.autoSleepEnabled)}
              disabled={savingSettings}
              onChange={(e) => handleToggleAutoSleep(e.target.checked)}
            />
            <ResponsiveStack direction="row" gap={2} align="center">
              {ov?.idleDesktopsCount > 0 ? (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Moon size={14} />}
                  loading={stoppingIdle}
                  onClick={handleStopIdle}
                >
                  Suspend {ov.idleDesktopsCount} Idle Now
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onNavigateTab?.('team')}
              >
                Edit Quotas & Policy
              </Button>
            </ResponsiveStack>
          </ResponsiveStack>
        }
      />

      {/* Active Desktops + Right Sidebar (Defaults & Activity) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-[color:var(--harbor-border-subtle)]">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold m-0">Desktops</h2>
              <Badge tone="neutral">{machines.length}</Badge>
              {stats.running > 0 ? (
                <StatusChip status="online" label={`${stats.running} running`} />
              ) : null}
            </div>
            {machines.length > 5 ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onNavigateTab?.('computers')}
              >
                View all ({machines.length})
              </Button>
            ) : null}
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
            <div className="flex flex-col gap-2">
              {machines.slice(0, 6).map((vm) => {
                const isRunning = (vm.status || '').toLowerCase() === 'running';
                const hasGpu =
                  vm.configuration?.gpuMode === 'shared' ||
                  vm.configuration?.gpuMode === 'passthrough' ||
                  Boolean(vm.configuration?.gpuVramMinMb);
                const vramMinGb = vm.configuration?.gpuVramMinMb
                  ? Math.round((vm.configuration.gpuVramMinMb / 1024) * 10) / 10
                  : null;
                const vramMaxGb = vm.configuration?.gpuVramMaxMb
                  ? Math.round((vm.configuration.gpuVramMaxMb / 1024) * 10) / 10
                  : null;

                return (
                  <div
                    key={vm.id}
                    onClick={() => onOpenDesktop?.(vm)}
                    className="cursor-pointer rounded-xl border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] hover:border-[rgb(var(--harbor-accent)/0.45)] transition-colors px-3.5 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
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
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-fg truncate">
                          {vm.name}
                        </div>
                        <div className="text-xs text-fg-muted flex items-center gap-2 flex-wrap">
                          <span className="capitalize">
                            {vm.os || vm.configuration?.os || 'Desktop'}
                          </span>
                          <span>·</span>
                          <span>
                            {vm.cpuCores ?? vm.configuration?.cores ?? vm.template?.cores ?? 0} vCPU
                          </span>
                          <span>·</span>
                          <span>
                            {vm.ramGB ?? vm.configuration?.ram ?? vm.template?.ram ?? 0} GB RAM
                          </span>
                          {hasGpu ? (
                            <>
                              <span>·</span>
                              <span className="text-emerald-400">
                                InfiniGPU{vramMinGb ? ` ${vramMinGb}–${vramMaxGb || vramMinGb} GB` : ''}
                              </span>
                            </>
                          ) : null}
                          {vm.localIP ? (
                            <>
                              <span>·</span>
                              <span className="font-mono">{vm.localIP}</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isRunning ? (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<ExternalLink size={13} />}
                            onClick={() => openConsole(vm, vm.configuration?.graphic)}
                          >
                            Connect
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<Square size={13} />}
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
                          icon={<Play size={13} />}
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

        {/* Right column: Defaults + Recent Activity */}
        <div className="flex flex-col gap-4">
          <Card
            variant="default"
            spotlight={false}
            glow={false}
            leadingIcon={<Shield size={16} />}
            leadingIconTone="purple"
            title="Department Defaults"
          >
            <div className="flex flex-col gap-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-fg-muted">Subnet</span>
                <span className="font-mono text-fg">{department?.ipSubnet || '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-fg-muted">Firewall baseline</span>
                <Badge tone={department?.firewallPolicy === 'BLOCK_ALL' ? 'info' : 'warning'}>
                  {department?.firewallPolicy === 'BLOCK_ALL' ? 'Zero-Trust (Block All)' : 'Open (Allow All)'}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-fg-muted">Private DNS</span>
                <span className="font-mono text-fg">
                  {ov?.privateDnsEnabled ? `*.${ov.privateDnsDomain}` : 'Disabled'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-fg-muted">WireGuard VPN</span>
                <button
                  type="button"
                  onClick={() => onNavigateTab?.('network')}
                  className="text-accent hover:underline font-medium"
                >
                  {ov?.vpnEnabled ? `Active (${ov.vpnPeersCount} devices)` : 'Configure →'}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-fg-muted">Shared Storage</span>
                <button
                  type="button"
                  onClick={() => onNavigateTab?.('storage')}
                  className="text-accent hover:underline font-medium"
                >
                  {ov?.sharedStorageEnabled ? 'Mounted' : 'Enable →'}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-fg-muted">Pools & Members</span>
                <span className="text-fg">
                  {ov?.poolsCount ?? 0} pools · {ov?.membersCount ?? 0} members
                </span>
              </div>
            </div>
          </Card>

          <Card
            variant="default"
            spotlight={false}
            glow={false}
            leadingIcon={<Activity size={16} />}
            leadingIconTone="sky"
            title="Recent Activity"
          >
            {ov?.recentActivity?.length ? (
              <div className="flex flex-col gap-2.5">
                {ov.recentActivity.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col gap-0.5 pb-2 border-b border-[color:var(--harbor-border-subtle)] last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-fg truncate">
                        {item.title}
                      </span>
                      <span className="text-[11px] text-fg-muted shrink-0">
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
              <div className="text-xs text-fg-muted py-2">
                No recent department events recorded yet.
              </div>
            )}
          </Card>
        </div>
      </div>
    </ResponsiveStack>
  );
};

export default DepartmentOverviewTab;
