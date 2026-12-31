'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  EmptyState,
  IconButton,
  LoadingOverlay,
  Page,
  ResponsiveStack,
  Switch,
  Tooltip,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ChevronDown,
  Code2,
  FolderSync,
  Layers,
  Lock,
  Palette,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { StatusChip } from '@/components/common/StatusChip';
import { OsIcon } from '@/components/common/OsIcon';
import { StudioModal } from '@/components/common/StudioModal';
import { StudioSelect } from '@/components/common/StudioSelect';
import { usePageHeader } from '@/hooks/usePageHeader';
import { usePermissions } from '@/hooks/usePermissions';
import { useDepartmentsPage } from './hooks/useDepartmentsPage';
import { UPDATE_DEPT_SHARED_STORAGE_M } from './[name]/components/departmentGql';

const DEPARTMENTS_META_Q = gql`
  query DepartmentsListMeta {
    departments {
      id
      name
      ipSubnet
      gatewayIP
      internetSpeed
      firewallPolicy
      firewallDefaultConfig
      sharedStorageEnabled
      sharedStorageQuotaGB
      privateDnsEnabled
      privateDnsDomain
      vmIsolationEnabled
      airGappedEnabled
      vpnEnabled
      maxDesktops
      maxRamGB
      maxVramGB
    }
  }
`;

const DEPT_ICON_PALETTE = [
  { icon: Building2, bg: 'bg-blue-500/15 text-blue-400' },
  { icon: Palette, bg: 'bg-amber-500/15 text-amber-400' },
  { icon: Code2, bg: 'bg-emerald-500/15 text-emerald-400' },
  { icon: Layers, bg: 'bg-sky-500/15 text-sky-400' },
];

function getDepartmentVisual(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('studio') || lower.includes('design') || lower.includes('creative')) {
    return DEPT_ICON_PALETTE[1];
  }
  if (lower.includes('eng') || lower.includes('dev') || lower.includes('tech')) {
    return DEPT_ICON_PALETTE[2];
  }
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return DEPT_ICON_PALETTE[hash % DEPT_ICON_PALETTE.length];
}

function vmStatusToChip(status, setupComplete) {
  switch ((status || '').toLowerCase()) {
    case 'running':
      return setupComplete === false ? 'provisioning' : 'online';
    case 'paused':
    case 'suspended':
      return 'degraded';
    case 'building':
    case 'creating':
    case 'rebuilding':
      return 'building';
    case 'starting':
    case 'provisioning':
      return 'provisioning';
    case 'stopping':
    case 'updating_hardware':
    case 'powering_off_update':
      return 'maintenance';
    case 'moving':
      return 'moving';
    case 'error':
      return 'error';
    default:
      return 'offline';
  }
}

function formatBaselineLabel(policy, defaultConfig) {
  if (policy === 'ALLOW_ALL') return 'Open (Allow All)';
  if (defaultConfig === 'block_all_strict') return 'Strict Lockdown';
  return 'Zero-Trust (Block All)';
}

const FIREWALL_POLICY_OPTIONS = [
  {
    value: 'BLOCK_ALL',
    label: 'Zero-Trust (Block All)',
    subtitle: 'Blocks unsolicited inbound traffic; recommended default',
  },
  {
    value: 'ALLOW_ALL',
    label: 'Open (Allow All)',
    subtitle: 'Permissive mode for trusted development or lab teams',
  },
];

const DepartmentsPage = () => {
  const router = useRouter();
  const {
    isLoading,
    hasFatalError,
    vmsError,
    searchQuery,
    isCreateDeptDialogOpen,
    newDepartmentName,
    departments: rawDepartments,
    filteredDepartments,
    isCreating,
    createError,
    retryLoading,
    setSearchQuery,
    setIsCreateDeptDialogOpen,
    setNewDepartmentName,
    handleCreateDepartment,
    handleDeleteDepartment,
    refreshDepartments,
  } = useDepartmentsPage();

  const vms = useSelector((state) => state.vms?.items || []);
  const [expandedIds, setExpandedIds] = useState([]);
  const didAutoExpandRef = useRef(false);
  const [newDeptPolicy, setNewDeptPolicy] = useState('BLOCK_ALL');
  const [togglingDriveId, setTogglingDriveId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [dismissedVmsError, setDismissedVmsError] = useState(null);
  const showVmsWarning = !!vmsError && vmsError !== dismissedVmsError;

  const { data: metaData, refetch: refetchMeta } = useQuery(DEPARTMENTS_META_Q, {
    fetchPolicy: 'cache-and-network',
  });
  const [updateSharedStorage] = useMutation(UPDATE_DEPT_SHARED_STORAGE_M);

  const metaById = useMemo(() => {
    const map = new Map();
    for (const d of metaData?.departments || []) {
      map.set(d.id, d);
    }
    return map;
  }, [metaData?.departments]);

  const { can, isLoading: permsLoading } = usePermissions();
  const canCreate = permsLoading || can('department:create');
  const canDelete = permsLoading || can('department:delete');

  const helpConfig = useMemo(
    () => ({
      title: 'Departments',
      description: 'Organize desktops by team with isolated subnets, firewall baselines, and shared drives.',
      icon: <Building2 size={14} />,
      sections: [
        {
          id: 'what',
          title: 'What it is',
          icon: <Building2 size={14} />,
          content:
            'Departments group desktops under a shared network subnet, firewall policy, content filter, and team drive.',
        },
        {
          id: 'compare',
          title: 'Multi-expand comparison',
          icon: <Layers size={14} />,
          content:
            'Click multiple department rows to expand them simultaneously and compare live desktops, subnets, and drive state.',
        },
        {
          id: 'manage',
          title: 'Full configuration',
          icon: <Shield size={14} />,
          content:
            'Click any department name or "Manage" to configure quotas, shared storage, VPN, DHCP leases, firewall rules, and domain blocking.',
        },
      ],
      quickTips: [
        'Expand multiple teams at once to compare capacity',
        'Click Manage to open the full Department Studio',
        'Filter by department name or subnet CIDR',
      ],
    }),
    [],
  );

  // Omit `title` because <PageHeader> renders the page H1.
  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Departments', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Departments help',
    },
    [],
  );

  const enrichedDepartments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const source = rawDepartments || filteredDepartments || [];
    return source
      .map((dept) => {
        const meta = metaById.get(dept.id);
        return meta ? { ...dept, ...meta } : dept;
      })
      .filter((dept) => {
        if (!q) return true;
        return (
          (dept.name || '').toLowerCase().includes(q) ||
          (dept.ipSubnet || '').toLowerCase().includes(q) ||
          (dept.privateDnsDomain || '').toLowerCase().includes(q)
        );
      });
  }, [rawDepartments, filteredDepartments, metaById, searchQuery]);

  // Auto-expand the first department once departments load
  useEffect(() => {
    if (!didAutoExpandRef.current && enrichedDepartments.length > 0) {
      didAutoExpandRef.current = true;
      setExpandedIds([enrichedDepartments[0].id]);
    }
  }, [enrichedDepartments]);

  const vmsByDeptId = useMemo(() => {
    const byId = new Map();
    const byName = new Map();
    for (const vm of vms) {
      const dId = vm.departmentId || vm.department?.id;
      const dName = vm.department?.name?.toLowerCase();
      if (dId) {
        if (!byId.has(dId)) byId.set(dId, []);
        byId.get(dId).push(vm);
      } else if (dName) {
        if (!byName.has(dName)) byName.set(dName, []);
        byName.get(dName).push(vm);
      }
    }
    return { byId, byName };
  }, [vms]);

  const getDeptVms = (dept) => {
    const list = vmsByDeptId.byId.get(dept.id) || vmsByDeptId.byName.get(dept.name?.toLowerCase()) || [];
    return list;
  };

  const toggleExpand = (id) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleRefreshAll = async () => {
    await Promise.allSettled([
      Promise.resolve(refreshDepartments()),
      refetchMeta(),
    ]);
  };

  const handleToggleSharedDrive = async (dept, enabled) => {
    setTogglingDriveId(dept.id);
    try {
      await updateSharedStorage({
        variables: {
          departmentId: dept.id,
          input: { enabled },
        },
      });
      toast.success(
        enabled
          ? `Shared drive mounted for ${dept.name}`
          : `Shared drive disabled for ${dept.name}`,
      );
      await refetchMeta();
    } catch (err) {
      toast.error(err?.message || 'Could not update shared drive');
    } finally {
      setTogglingDriveId(null);
    }
  };

  const submitCreate = async (e) => {
    e?.preventDefault?.();
    await handleCreateDepartment(e || { preventDefault() {} }, {
      name: newDepartmentName.trim(),
      firewallPolicy: newDeptPolicy,
      firewallDefaultConfig: newDeptPolicy === 'ALLOW_ALL' ? 'none' : 'allow_internet',
    });
    setNewDeptPolicy('BLOCK_ALL');
    refetchMeta().catch(() => {});
  };

  const submitDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await handleDeleteDepartment(deleteTarget.id, deleteTarget.name);
      setExpandedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      setDeleteTarget(null);
      refetchMeta().catch(() => {});
    } catch {
      // Hook already surfaced error toast; keep dialog open so user can retry or cancel.
    } finally {
      setIsDeleting(false);
    }
  };

  const totalDepartments = enrichedDepartments.length;
  const totalMachines = vms.length;
  const totalRunning = useMemo(
    () => vms.filter((vm) => (vm.status || '').toLowerCase() === 'running').length,
    [vms],
  );

  if (hasFatalError) {
    return (
      <Page>
        <Alert
          tone="danger"
          icon={<AlertTriangle size={14} />}
          title="Couldn't load departments"
          actions={
            <Button
              size="sm"
              variant="primary"
              icon={<RefreshCw size={14} />}
              onClick={retryLoading}
            >
              Retry
            </Button>
          }
        >
          The departments API is unreachable. Check the backend service or retry.
        </Alert>
      </Page>
    );
  }

  return (
    <>
      <Page>
        <PageHeader
          title="Departments"
          count={
            totalDepartments === 0
              ? null
              : [
                  `${totalDepartments} ${totalDepartments === 1 ? 'team' : 'teams'}`,
                  totalMachines > 0
                    ? `${totalMachines} ${totalMachines === 1 ? 'desktop' : 'desktops'}`
                    : null,
                  totalRunning > 0 ? `${totalRunning} running` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
          }
          description="Expand multiple teams to compare live capacity, or open any department to manage its network, firewall, IP & website blocking."
          secondary={
            <IconButton
              size="sm"
              variant="ghost"
              label="Refresh"
              icon={<RefreshCw size={14} />}
              onClick={handleRefreshAll}
              disabled={isLoading}
            />
          }
          primary={
            <Tooltip
              content={
                canCreate
                  ? 'New Department'
                  : "You don't have permission to create departments"
              }
            >
              <span>
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Plus size={14} />}
                  disabled={!canCreate}
                  onClick={() => setIsCreateDeptDialogOpen(true)}
                >
                  New Department
                </Button>
              </span>
            </Tooltip>
          }
          filters={
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none"
              />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter departments or subnets…"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-9 pr-3 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
              />
            </div>
          }
        />

        {showVmsWarning ? (
          <div className="mb-4">
            <Alert
              tone="warning"
              icon={<AlertTriangle size={14} />}
              title="Couldn't load desktops"
              actions={
                <ResponsiveStack direction="row" gap={2}>
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<RefreshCw size={14} />}
                    onClick={retryLoading}
                  >
                    Retry
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDismissedVmsError(vmsError)}
                  >
                    Dismiss
                  </Button>
                </ResponsiveStack>
              }
            >
              Desktop counts and running status may be incomplete. The departments
              list itself is unaffected — retry to reload desktops.
            </Alert>
          </div>
        ) : null}

        {isLoading && enrichedDepartments.length === 0 ? (
          <LoadingOverlay label="Loading departments…" />
        ) : enrichedDepartments.length === 0 ? (
          <div className="studio-card p-10">
            <EmptyState
              icon={<Building2 size={22} />}
              title={searchQuery ? 'No departments match your filter' : 'No departments yet'}
              description={
                searchQuery
                  ? `Nothing matches "${searchQuery}". Try a different department name or subnet.`
                  : 'Group desktops by department to configure isolated subnets, firewall rules, and shared drives.'
              }
              actions={
                searchQuery ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setSearchQuery('')}
                  >
                    Clear filter
                  </Button>
                ) : (
                  <Tooltip
                    content={
                      canCreate
                        ? 'New Department'
                        : "You don't have permission to create departments"
                    }
                  >
                    <span>
                      <Button
                        size="sm"
                        variant="primary"
                        icon={<Plus size={14} />}
                        disabled={!canCreate}
                        onClick={() => setIsCreateDeptDialogOpen(true)}
                      >
                        New Department
                      </Button>
                    </span>
                  </Tooltip>
                )
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            {enrichedDepartments.map((dept) => {
              const deptVms = getDeptVms(dept);
              const running = deptVms.filter(
                (v) => (v.status || '').toLowerCase() === 'running',
              ).length;
              const isExpanded = expandedIds.includes(dept.id);
              const visual = getDepartmentVisual(dept.name);
              const VisualIcon = visual.icon;
              const owners = Array.from(
                new Set(
                  deptVms
                    .map((v) =>
                      v.user
                        ? `${v.user.firstName || ''} ${v.user.lastName || ''}`.trim() ||
                          v.user.email
                        : null,
                    )
                    .filter(Boolean),
                ),
              ).slice(0, 4);
              const deptHref = `/departments/${encodeURIComponent(dept.name)}`;
              const driveEnabled = Boolean(dept.sharedStorageEnabled);
              const driveQuotaGB = dept.sharedStorageQuotaGB || 100;
              const baselineLabel = formatBaselineLabel(
                dept.firewallPolicy,
                dept.firewallDefaultConfig,
              );

              return (
                <div key={dept.id} className="studio-card overflow-hidden">
                  {/* Accordion Header Row */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpand(dept.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleExpand(dept.id);
                      }
                    }}
                    className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-accent/5 transition-colors cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${visual.bg}`}
                      >
                        <VisualIcon size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(deptHref);
                            }}
                            className="text-sm font-bold text-fg hover:text-accent transition-colors text-left"
                          >
                            {dept.name}
                          </button>
                          <Badge tone={driveEnabled ? 'success' : 'neutral'}>
                            {driveEnabled ? 'Drive mounted' : 'Drive offline'}
                          </Badge>
                          {dept.vmIsolationEnabled ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-fg-muted">
                              <Lock size={11} className="text-warning" /> Isolated
                            </span>
                          ) : null}
                          {dept.airGappedEnabled ? (
                            <span className="inline-flex items-center gap-1 text-[11px] text-danger">
                              <WifiOff size={11} /> Air-gapped
                            </span>
                          ) : null}
                        </div>
                        <p className="text-xs text-fg-muted mt-0.5 truncate max-w-xl">
                          {dept.privateDnsEnabled && dept.privateDnsDomain
                            ? `Private DNS *.${dept.privateDnsDomain} · ${baselineLabel}`
                            : `${baselineLabel} · ${dept.vpnEnabled ? 'WireGuard VPN active' : 'Dedicated team subnet'}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5 shrink-0">
                      {owners.length > 0 ? (
                        <div className="hidden md:flex items-center -space-x-2">
                          {owners.map((ownerName) => (
                            <div
                              key={ownerName}
                              className="ring-2 ring-surface-raised rounded-full"
                            >
                              <Avatar name={ownerName} size="sm" />
                            </div>
                          ))}
                        </div>
                      ) : null}

                      <div className="text-right font-mono text-xs">
                        <div className="font-bold text-fg">
                          {running} / {deptVms.length} live
                        </div>
                        <div className="text-[11px] text-fg-subtle">
                          {dept.ipSubnet || 'Subnet pending'}
                        </div>
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        iconRight={<ArrowRight size={12} />}
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(deptHref);
                        }}
                      >
                        Manage
                      </Button>

                      {canDelete ? (
                        <Tooltip content={`Delete ${dept.name}`}>
                          <span onClick={(e) => e.stopPropagation()}>
                            <IconButton
                              size="sm"
                              variant="ghost"
                              label={`Delete ${dept.name}`}
                              icon={<Trash2 size={14} />}
                              onClick={() => setDeleteTarget(dept)}
                            />
                          </span>
                        </Tooltip>
                      ) : null}

                      <motion.span
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        className="text-fg-subtle inline-flex items-center justify-center h-7 w-7 rounded-md hover:bg-surface-2"
                      >
                        <ChevronDown size={16} />
                      </motion.span>
                    </div>
                  </div>

                  {/* Smoothly Animated Multi-Expandable Content */}
                  <AnimatePresence initial={false}>
                    {isExpanded ? (
                      <motion.div
                        key="content"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-5 pt-4 border-t border-border-subtle bg-surface-1/35 space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                            {/* Shared Drive */}
                            <div className="rounded-lg border border-border-subtle bg-surface-raised p-3.5 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <FolderSync size={16} className="text-accent shrink-0" />
                                <div className="min-w-0">
                                  <div className="font-semibold text-fg">Shared Drive</div>
                                  <div className="text-[11px] text-fg-muted font-mono truncate">
                                    {driveEnabled
                                      ? `${driveQuotaGB} GB quota · active`
                                      : 'Disabled'}
                                  </div>
                                </div>
                              </div>
                              <Switch
                                checked={driveEnabled}
                                disabled={togglingDriveId === dept.id}
                                onChange={(e) =>
                                  handleToggleSharedDrive(dept, e.target.checked)
                                }
                              />
                            </div>

                            {/* Network & Bandwidth */}
                            <div className="rounded-lg border border-border-subtle bg-surface-raised p-3.5">
                              <div className="text-[10px] uppercase font-bold text-fg-subtle">
                                Network &amp; Bandwidth
                              </div>
                              <div className="font-mono text-xs font-bold text-fg mt-1 truncate">
                                {dept.ipSubnet || 'Unassigned'} ·{' '}
                                {dept.internetSpeed
                                  ? `${dept.internetSpeed} Mbps cap`
                                  : 'Unlimited'}
                              </div>
                              <div className="text-[11px] text-fg-muted mt-0.5 truncate">
                                {dept.privateDnsEnabled && dept.privateDnsDomain
                                  ? `*.${dept.privateDnsDomain}`
                                  : dept.gatewayIP
                                    ? `Gateway ${dept.gatewayIP}`
                                    : 'Private DNS disabled'}
                              </div>
                            </div>

                            {/* Firewall & Filters */}
                            <div className="rounded-lg border border-border-subtle bg-surface-raised p-3.5 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[10px] uppercase font-bold text-fg-subtle">
                                  Firewall &amp; Filters
                                </div>
                                <div className="text-xs font-bold text-fg mt-1 flex items-center gap-1.5">
                                  <Shield size={13} className="text-accent shrink-0" />
                                  <span className="truncate">{baselineLabel}</span>
                                </div>
                                <div className="text-[11px] text-fg-muted mt-0.5 truncate">
                                  Port rules, IP &amp; website blocking
                                </div>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => router.push(`${deptHref}?tab=firewall`)}
                              >
                                Configure
                              </Button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
                              Desktops in {dept.name} ({deptVms.length})
                            </span>
                            <Button
                              variant="secondary"
                              size="sm"
                              icon={<Plus size={12} />}
                              onClick={() => router.push(`${deptHref}/desktops/new`)}
                            >
                              New Desktop
                            </Button>
                          </div>

                          {deptVms.length === 0 ? (
                            <p className="text-xs text-fg-muted py-3 text-center rounded-lg border border-dashed border-border-subtle">
                              No desktops in {dept.name} yet. Click &ldquo;New Desktop&rdquo; to deploy one.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {deptVms.map((vm) => {
                                const ownerName = vm.user
                                  ? `${vm.user.firstName || ''} ${vm.user.lastName || ''}`.trim() ||
                                    vm.user.email
                                  : 'Unassigned';
                                const cores =
                                  vm.cpuCores ?? vm.configuration?.cores ?? vm.template?.cores ?? 0;
                                const ram =
                                  vm.ramGB ?? vm.configuration?.ram ?? vm.template?.ram ?? 0;

                                return (
                                  <button
                                    key={vm.id}
                                    type="button"
                                    onClick={() =>
                                      router.push(`${deptHref}/desktops/${vm.id}`)
                                    }
                                    className="rounded-lg border border-border-subtle bg-surface-raised hover:border-border-strong p-3 flex items-center justify-between gap-3 text-left transition-colors"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <OsIcon
                                        os={vm.os || vm.configuration?.os || 'ubuntu'}
                                        size={20}
                                      />
                                      <div className="min-w-0">
                                        <div className="text-sm font-bold text-fg truncate">
                                          {vm.name}
                                        </div>
                                        <div className="text-xs text-fg-muted truncate">
                                          {ownerName} · {cores}c / {ram} GB
                                          {vm.localIP ? ` · ${vm.localIP}` : ''}
                                        </div>
                                      </div>
                                    </div>
                                    <StatusChip
                                      status={vmStatusToChip(vm.status, vm.setupComplete)}
                                      label={
                                        String(vm.status || '').toLowerCase() === 'running' &&
                                        vm.setupComplete === false
                                          ? 'Installing…'
                                          : undefined
                                      }
                                      size="xs"
                                    />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </Page>

      {/* New Department Modal */}
      <StudioModal
        open={isCreateDeptDialogOpen}
        onClose={() => {
          if (isCreating) return;
          setNewDepartmentName('');
          setNewDeptPolicy('BLOCK_ALL');
          setIsCreateDeptDialogOpen(false);
        }}
        title="New Department"
        description="Create a team group with its own subnet, firewall policy, and shared drive."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={isCreating}
              onClick={() => {
                setNewDepartmentName('');
                setNewDeptPolicy('BLOCK_ALL');
                setIsCreateDeptDialogOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={isCreating}
              disabled={isCreating || !newDepartmentName.trim()}
              onClick={submitCreate}
            >
              Create Department
            </Button>
          </>
        }
      >
        <form onSubmit={submitCreate} className="space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Department Name
            </label>
            <input
              autoFocus
              value={newDepartmentName}
              onChange={(e) => setNewDepartmentName(e.target.value)}
              placeholder="e.g. Engineering or Finance & Legal"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Firewall Baseline
            </label>
            <StudioSelect
              size="sm"
              value={newDeptPolicy}
              onChange={setNewDeptPolicy}
              ariaLabel="Firewall Baseline"
              options={FIREWALL_POLICY_OPTIONS}
            />
          </div>

          {createError ? (
            <Alert tone="danger" size="sm">
              {createError}
            </Alert>
          ) : null}
        </form>
      </StudioModal>

      {/* Delete Department Confirmation */}
      <StudioModal
        open={!!deleteTarget}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        title={deleteTarget ? `Delete "${deleteTarget.name}"?` : 'Delete department'}
        description={
          deleteTarget
            ? `Its desktops will need to be reassigned to another department. Subnet and firewall rules for "${deleteTarget.name}" will be removed.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={<Trash2 size={14} />}
              loading={isDeleting}
              disabled={isDeleting}
              onClick={submitDelete}
            >
              Delete Department
            </Button>
          </>
        }
      >
        <Alert tone="danger" size="sm" icon={<AlertTriangle size={14} />}>
          This action cannot be undone.
        </Alert>
      </StudioModal>
    </>
  );
};

export default DepartmentsPage;
