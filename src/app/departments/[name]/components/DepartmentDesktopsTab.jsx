'use client';

import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  Camera,
  Check,
  Copy,
  Cpu,
  ExternalLink,
  LayoutGrid,
  List,
  Monitor,
  Pause,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  ResponsiveStack,
  TextField,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { StatusChip } from '@/components/common/StatusChip';
import { useOpenConsole } from '@/hooks/useOpenConsole';
import { POOLS_QUERY, SCALE_POOL } from '@/app/pools/_components/pools-gql';
import { BULK_DEPT_VM_ACTION_M, DEPARTMENT_DNS_Q } from './departmentGql';
import { buildVmDnsHostname, resolveDepartmentDnsDomain } from '@/utils/privateDns';

const DepartmentDesktopsTab = ({
  department,
  machines = [],
  nodeNameById = {},
  onOpenDesktop,
  onNewDesktop,
  onPlay,
  onPause,
  onStop,
  onDelete,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all | running | stopped | gpu
  const [viewMode, setViewMode] = useState('table'); // table | grid
  const [selectedIds, setSelectedIds] = useState([]);
  const [copiedIp, setCopiedIp] = useState(null);
  const [bulkBusy, setBulkBusy] = useState(null);
  const [spawningPoolId, setSpawningPoolId] = useState(null);
  const openConsole = useOpenConsole();

  const [bulkAction] = useMutation(BULK_DEPT_VM_ACTION_M);
  const { data: poolsData, refetch: refetchPools } = useQuery(POOLS_QUERY, {
    fetchPolicy: 'cache-and-network',
  });
  const { data: deptDnsData } = useQuery(DEPARTMENT_DNS_Q, {
    variables: { id: department?.id },
    skip: !department?.id,
    fetchPolicy: 'cache-and-network',
  });
  const [scalePool] = useMutation(SCALE_POOL);

  const dnsDept = deptDnsData?.department;
  const privateDnsDomain =
    dnsDept?.privateDnsEnabled !== false && (dnsDept || department)
      ? resolveDepartmentDnsDomain(dnsDept || department)
      : null;

  const dnsHostnameById = useMemo(() => {
    const map = new Map();
    for (const m of deptDnsData?.machines || []) {
      if (m.id && m.dnsHostname) map.set(m.id, m.dnsHostname);
    }
    return map;
  }, [deptDnsData?.machines]);

  const getVmDnsName = useCallback(
    (vm) =>
      vm?.localIP
        ? buildVmDnsHostname(vm.name, privateDnsDomain, {
            dnsHostname: vm.dnsHostname || dnsHostnameById.get(vm.id) || null,
          })
        : null,
    [privateDnsDomain, dnsHostnameById],
  );

  const deptPools = useMemo(
    () => (poolsData?.pools || []).filter((p) => p.departmentId === department?.id),
    [poolsData?.pools, department?.id],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return machines.filter((vm) => {
      const st = (vm.status || '').toLowerCase();
      const hasGpu =
        vm.configuration?.gpuMode === 'shared' ||
        vm.configuration?.gpuMode === 'passthrough' ||
        Boolean(vm.configuration?.gpuVramMinMb);

      if (statusFilter === 'running' && st !== 'running') return false;
      if (statusFilter === 'stopped' && st === 'running') return false;
      if (statusFilter === 'gpu' && !hasGpu) return false;

      if (!q) return true;
      const owner = vm.user
        ? `${vm.user.firstName || ''} ${vm.user.lastName || ''} ${vm.user.email || ''}`
        : '';
      const dnsName = getVmDnsName(vm);
      return (
        (vm.name || '').toLowerCase().includes(q) ||
        (vm.os || '').toLowerCase().includes(q) ||
        (vm.localIP || '').toLowerCase().includes(q) ||
        (dnsName || '').toLowerCase().includes(q) ||
        owner.toLowerCase().includes(q)
      );
    });
  }, [machines, search, statusFilter, getVmDnsName]);

  const allSelected =
    filtered.length > 0 && filtered.every((vm) => selectedIds.includes(vm.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((vm) => vm.id));
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const runBulk = async (action) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(action);
    try {
      const res = await bulkAction({
        variables: {
          departmentId: department.id,
          machineIds: selectedIds,
          action,
        },
      });
      const r = res.data?.bulkDepartmentVmAction;
      if (r?.affectedCount > 0) {
        toast.success(r.message || `Executed ${action} on ${r.affectedCount} desktop(s)`);
        setSelectedIds([]);
      } else {
        toast.error(r?.message || `Could not run ${action}`);
      }
    } catch (err) {
      toast.error(err?.message || `Bulk ${action} failed`);
    } finally {
      setBulkBusy(null);
    }
  };

  const handleSpawnPoolOne = async (pool) => {
    if (pool.currentSize >= pool.sizeMax) {
      toast.warning(`Pool "${pool.name}" is already at max size (${pool.sizeMax})`);
      return;
    }
    setSpawningPoolId(pool.id);
    try {
      const res = await scalePool({
        variables: { id: pool.id, targetSize: pool.currentSize + 1 },
      });
      const r = res.data?.scalePool;
      if (r?.success) {
        toast.success(`Spawning +1 desktop in "${pool.name}"`);
        refetchPools();
      } else {
        toast.error(r?.error || 'Could not scale pool');
      }
    } catch (err) {
      toast.error(err?.message || 'Could not scale pool');
    } finally {
      setSpawningPoolId(null);
    }
  };

  const copyIp = (ip) => {
    navigator.clipboard.writeText(ip);
    setCopiedIp(ip);
    setTimeout(() => setCopiedIp(null), 1500);
  };

  if (machines.length === 0 && deptPools.length === 0) {
    return (
      <EmptyState
        variant="dashed"
        icon={<Monitor size={18} />}
        title="No desktops in this department yet"
        description="Create your first desktop to start populating this department."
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
    );
  }

  return (
    <ResponsiveStack direction="col" gap={4}>
      {/* Bulk Action Bar */}
      {selectedIds.length > 0 ? (
        <div className="rounded-xl border border-[rgb(var(--harbor-accent)/0.45)] bg-[rgb(var(--harbor-accent)/0.10)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-fg">
            <Badge tone="purple">{selectedIds.length} selected</Badge>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-xs text-fg-muted hover:text-fg underline"
            >
              Clear
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              icon={<Play size={13} />}
              loading={bulkBusy === 'start'}
              disabled={Boolean(bulkBusy)}
              onClick={() => runBulk('start')}
            >
              Start
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<Pause size={13} />}
              loading={bulkBusy === 'pause'}
              disabled={Boolean(bulkBusy)}
              onClick={() => runBulk('pause')}
            >
              Suspend
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<Square size={13} />}
              loading={bulkBusy === 'stop'}
              disabled={Boolean(bulkBusy)}
              onClick={() => runBulk('stop')}
            >
              Stop
            </Button>
            <Button
              size="sm"
              variant="primary"
              icon={<Camera size={13} />}
              loading={bulkBusy === 'snapshot'}
              disabled={Boolean(bulkBusy)}
              onClick={() => runBulk('snapshot')}
            >
              Snapshot All
            </Button>
          </div>
        </div>
      ) : null}

      {/* Search + Filter Pills + View Toggle */}
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="w-full sm:w-64">
            <TextField
              placeholder="Search name, OS, IP, owner…"
              icon={<Search size={14} />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-1">
            {[
              { id: 'all', label: `All (${machines.length})` },
              {
                id: 'running',
                label: `Running (${machines.filter((m) => (m.status || '').toLowerCase() === 'running').length})`,
              },
              {
                id: 'stopped',
                label: `Stopped (${machines.filter((m) => (m.status || '').toLowerCase() !== 'running').length})`,
              },
              {
                id: 'gpu',
                label: `With GPU (${machines.filter((m) => m.configuration?.gpuMode === 'shared' || m.configuration?.gpuMode === 'passthrough' || Boolean(m.configuration?.gpuVramMinMb)).length})`,
              },
            ].map((pill) => (
              <Button
                key={pill.id}
                size="sm"
                variant={statusFilter === pill.id ? 'primary' : 'secondary'}
                onClick={() => setStatusFilter(pill.id)}
              >
                {pill.label}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant={viewMode === 'table' ? 'primary' : 'ghost'}
            icon={<List size={14} />}
            onClick={() => setViewMode('table')}
          />
          <Button
            size="sm"
            variant={viewMode === 'grid' ? 'primary' : 'ghost'}
            icon={<LayoutGrid size={14} />}
            onClick={() => setViewMode('grid')}
          />
        </div>
      </div>

      {/* Fleet Table or Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          variant="dashed"
          icon={<Search size={18} />}
          title="No matching desktops"
          description="Try clearing your search or status filter."
        />
      ) : viewMode === 'table' ? (
        <div className="rounded-xl border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[color:var(--harbor-border-subtle)] text-xs text-fg-muted uppercase tracking-wider">
                <th className="py-2.5 pl-3 pr-2 w-10">
                  <Checkbox checked={allSelected} onChange={toggleSelectAll} />
                </th>
                <th className="py-2.5 px-2">Desktop</th>
                <th className="py-2.5 px-2">Owner</th>
                <th className="py-2.5 px-2">Hardware & GPU</th>
                <th className="py-2.5 px-2">IP</th>
                <th className="py-2.5 pl-2 pr-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((vm) => {
                const isRunning = (vm.status || '').toLowerCase() === 'running';
                const checked = selectedIds.includes(vm.id);
                const ownerName = vm.user
                  ? `${vm.user.firstName || ''} ${vm.user.lastName || ''}`.trim() || vm.user.email
                  : 'Unassigned';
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
                  <tr
                    key={vm.id}
                    onClick={() => onOpenDesktop?.(vm)}
                    className="cursor-pointer border-b border-[color:var(--harbor-border-subtle)] last:border-b-0 hover:bg-[rgb(var(--harbor-accent)/0.05)] transition-colors"
                  >
                    <td
                      className="py-2.5 pl-3 pr-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={checked}
                        onChange={() => toggleSelect(vm.id)}
                      />
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2.5">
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
                        <div>
                          <div className="font-semibold text-fg">{vm.name}</div>
                          <div className="text-xs text-fg-muted">
                            <span className="capitalize">{vm.os || 'Desktop'}</span> · {nodeNameById[vm.nodeId] || 'master'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-xs text-fg-muted">{ownerName}</td>
                    <td className="py-2.5 px-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <Badge tone="neutral">{vm.cpuCores || 0} vCPU</Badge>
                        <Badge tone="neutral">{vm.ramGB || 0} GB</Badge>
                        {hasGpu ? (
                          <Badge tone="success" icon={<Zap size={11} />}>
                            InfiniGPU{vramMinGb ? ` ${vramMinGb}–${vramMaxGb || vramMinGb} GB` : ''}
                          </Badge>
                        ) : null}
                      </div>
                    </td>
                    <td
                      className="py-2.5 px-2 font-mono text-xs"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {vm.localIP ? (() => {
                        const dnsName = getVmDnsName(vm);
                        return (
                          <div className="flex flex-col items-start gap-0.5">
                            <button
                              type="button"
                              onClick={() => copyIp(vm.localIP)}
                              className="inline-flex items-center gap-1 text-fg-muted hover:text-fg"
                              title="Copy IP"
                            >
                              <span>{vm.localIP}</span>
                              {copiedIp === vm.localIP ? (
                                <Check size={12} className="text-emerald-400" />
                              ) : (
                                <Copy size={11} />
                              )}
                            </button>
                            {dnsName ? (
                              <button
                                type="button"
                                onClick={() => copyIp(dnsName)}
                                className="inline-flex items-center gap-1 text-[11px] text-fg-subtle hover:text-fg"
                                title={`Copy ${dnsName}`}
                              >
                                <span>{dnsName}</span>
                                {copiedIp === dnsName ? (
                                  <Check size={10} className="text-emerald-400" />
                                ) : (
                                  <Copy size={10} className="opacity-70" />
                                )}
                              </button>
                            ) : null}
                          </div>
                        );
                      })() : (
                        <span className="text-fg-muted">—</span>
                      )}
                    </td>
                    <td
                      className="py-2.5 pl-2 pr-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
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
                              icon={<Pause size={13} />}
                              onClick={() => onPause?.(vm)}
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              icon={<Square size={13} />}
                              onClick={() => onStop?.(vm)}
                            />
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
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<Trash2 size={13} />}
                          onClick={() => onDelete?.(vm)}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((vm) => {
            const isRunning = (vm.status || '').toLowerCase() === 'running';
            const checked = selectedIds.includes(vm.id);
            const hasGpu =
              vm.configuration?.gpuMode === 'shared' ||
              vm.configuration?.gpuMode === 'passthrough' ||
              Boolean(vm.configuration?.gpuVramMinMb);

            return (
              <Card
                key={vm.id}
                variant="default"
                spotlight={false}
                glow={false}
                title={
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-2 min-w-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Checkbox
                        checked={checked}
                        onChange={() => toggleSelect(vm.id)}
                      />
                      <button
                        type="button"
                        onClick={() => onOpenDesktop?.(vm)}
                        className="font-semibold text-sm text-fg hover:underline truncate"
                      >
                        {vm.name}
                      </button>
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
                    />
                  </div>
                }
                description={(() => {
                  const dnsName = getVmDnsName(vm);
                  return [
                    vm.os ? `${vm.os.charAt(0).toUpperCase()}${vm.os.slice(1)}` : 'Desktop',
                    `${vm.cpuCores || 0} vCPU`,
                    `${vm.ramGB || 0} GB RAM`,
                    vm.localIP,
                    dnsName,
                  ]
                    .filter(Boolean)
                    .join(' · ');
                })()}
                footer={
                  <div className="flex items-center justify-between gap-2">
                    {hasGpu ? (
                      <Badge tone="success" icon={<Zap size={11} />}>
                        InfiniGPU
                      </Badge>
                    ) : (
                      <span />
                    )}
                    <div className="flex items-center gap-1">
                      {isRunning ? (
                        <Button
                          size="sm"
                          variant="primary"
                          icon={<ExternalLink size={12} />}
                          onClick={() => openConsole(vm, vm.configuration?.graphic)}
                        >
                          Connect
                        </Button>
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
                }
              />
            );
          })}
        </div>
      )}

      {/* Instant Pool Scaling Strip */}
      {deptPools.length > 0 ? (
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Cpu size={16} />}
          leadingIconTone="purple"
          title="Instant Pool Scaling"
          description="Spawn ready-to-use desktops from this department's pools in 1 click."
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {deptPools.map((pool) => (
              <div
                key={pool.id}
                className="rounded-xl border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-fg truncate">
                    {pool.name}
                  </div>
                  <div className="text-xs text-fg-muted">
                    {pool.currentSize} / {pool.sizeMax} desktops · {pool.type}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Plus size={13} />}
                  loading={spawningPoolId === pool.id}
                  disabled={pool.draining || pool.currentSize >= pool.sizeMax}
                  onClick={() => handleSpawnPoolOne(pool)}
                >
                  Spawn +1
                </Button>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </ResponsiveStack>
  );
};

export default DepartmentDesktopsTab;
