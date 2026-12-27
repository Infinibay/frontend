'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  Code2,
  FileCode,
  FolderSync,
  KeyRound,
  Layers,
  Monitor,
  Moon,
  Network,
  Palette,
  Pencil,
  Plus,
  Shield,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  LoadingOverlay,
  Page,
  ResponsiveGrid,
  ResponsiveStack,
  Skeleton,
  Tooltip,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { StudioModal } from '@/components/common/StudioModal';
import { useDepartmentPage } from './hooks/useDepartmentPage';
import { usePageHeader } from '@/hooks/usePageHeader';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import { useGetNodeInventoryQuery } from '@/gql/hooks';
import { updateDepartmentName } from '@/state/slices/departments';
import {
  DEPARTMENT_NETWORK_CONFIG_Q,
  DEPARTMENT_OVERVIEW_Q,
  STOP_IDLE_DESKTOPS_M,
  UPDATE_DEPT_SHARED_STORAGE_M,
} from './components/departmentGql';

const DepartmentOverviewTab = dynamic(
  () => import('./components/DepartmentOverviewTab.jsx'),
  { ssr: false, loading: () => <LoadingOverlay label="Loading overview…" /> },
);
const DepartmentDesktopsTab = dynamic(
  () => import('./components/DepartmentDesktopsTab.jsx'),
  { ssr: false, loading: () => <LoadingOverlay label="Loading desktops…" /> },
);
const DepartmentPoolsTab = dynamic(
  () => import('./components/DepartmentPoolsTab.jsx'),
  { ssr: false, loading: () => <LoadingOverlay label="Loading pools…" /> },
);
const DepartmentTeamQuotasTab = dynamic(
  () => import('./components/DepartmentTeamQuotasTab.jsx'),
  { ssr: false, loading: () => <LoadingOverlay label="Loading quotas…" /> },
);
const DepartmentSharedStorageTab = dynamic(
  () => import('./components/DepartmentSharedStorageTab.jsx'),
  { ssr: false, loading: () => <LoadingOverlay label="Loading shared drive…" /> },
);
const SecuritySection = dynamic(() => import('./components/SecuritySection.jsx'), {
  ssr: false,
  loading: () => <LoadingOverlay label="Loading firewall…" />,
});
const DepartmentNetworkFilterCard = dynamic(
  () => import('./components/DepartmentNetworkFilterCard.jsx'),
  { ssr: false, loading: () => <LoadingOverlay label="Loading content filters…" /> },
);
const DepartmentScriptsPage = dynamic(() => import('./scripts/page.jsx'), {
  ssr: false,
  loading: () => <LoadingOverlay label="Loading scripts…" />,
});
const DepartmentNetworkTab = dynamic(
  () => import('./components/DepartmentNetworkTab.jsx'),
  { ssr: false, loading: () => <LoadingOverlay label="Loading network…" /> },
);

const decodeSegment = (segment) => {
  if (!segment) return undefined;
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

function getDeptHeroVisual(name = '') {
  const lower = name.toLowerCase();
  if (lower.includes('studio') || lower.includes('design') || lower.includes('creative')) {
    return { icon: <Palette size={22} />, bg: 'bg-amber-500/15 text-amber-400 border-amber-500/25' };
  }
  if (lower.includes('eng') || lower.includes('dev') || lower.includes('tech')) {
    return { icon: <Code2 size={22} />, bg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' };
  }
  return { icon: <Building2 size={22} />, bg: 'bg-blue-500/15 text-blue-400 border-blue-500/25' };
}

function normalizeSection(raw) {
  switch ((raw || '').toLowerCase()) {
    case 'overview':
      return 'overview';
    case 'desktops':
    case 'computers':
      return 'desktops';
    case 'pools':
      return 'pools';
    case 'quotas':
    case 'team':
    case 'storage':
    case 'drive':
      return 'quotas';
    case 'network':
      return 'network';
    case 'firewall':
    case 'security':
    case 'filters':
      return 'firewall';
    case 'scripts':
      return 'scripts';
    default:
      return 'overview';
  }
}

const DepartmentPage = () => {
  const params = useParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const decodedName = decodeSegment(params.name);
  const departmentName = decodedName?.toLowerCase();

  const {
    isLoading,
    department,
    fetchError,
    machines = [],
    activeTab,
    setActiveTab,
    retryLoadDepartment,
    handlePcSelect,
    handlePlayAction,
    handlePauseAction,
    handleStopAction,
    handleDeleteAction,
    deleteConfirmation,
    confirmDelete,
    cancelDelete,
    isDeleting,
  } = useDepartmentPage(departmentName);

  const [openVpnOnNetwork, setOpenVpnOnNetwork] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [renaming, setRenaming] = useState(false);

  const [stopIdleDesktops, { loading: stoppingIdle }] = useMutation(STOP_IDLE_DESKTOPS_M);
  const [updateSharedStorage, { loading: togglingDrive }] = useMutation(UPDATE_DEPT_SHARED_STORAGE_M);

  const { data: ovData, refetch: refetchOverview } = useQuery(DEPARTMENT_OVERVIEW_Q, {
    variables: { departmentId: department?.id },
    skip: !department?.id,
    fetchPolicy: 'cache-and-network',
  });

  const { data: netData, refetch: refetchNetConfig } = useQuery(DEPARTMENT_NETWORK_CONFIG_Q, {
    variables: { departmentId: department?.id },
    skip: !department?.id,
    fetchPolicy: 'cache-and-network',
  });

  const { data: nodeData, refetch: refetchNodes } = useGetNodeInventoryQuery({
    fetchPolicy: 'cache-and-network',
  });
  useRealtimeRefetch('nodes', refetchNodes, { actions: ['update', 'delete'], minIntervalMs: 4000 });

  // Sync optional ?tab= query parameter on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const sp = new URLSearchParams(window.location.search);
    const tabParam = sp.get('tab');
    if (tabParam) {
      setActiveTab(normalizeSection(tabParam));
    }
  }, [setActiveTab]);

  const section = normalizeSection(activeTab);

  const navigateSection = useCallback(
    (next) => {
      const normalized = normalizeSection(next);
      if (normalized !== 'network') setOpenVpnOnNetwork(false);
      setActiveTab(normalized);
      if (next === 'storage' && typeof document !== 'undefined') {
        window.setTimeout(() => {
          document.getElementById('department-shared-drive')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      }
    },
    [setActiveTab],
  );

  const handleStopIdleHeader = async () => {
    if (!department?.id) return;
    try {
      const res = await stopIdleDesktops({ variables: { departmentId: department.id } });
      const r = res.data?.stopIdleDepartmentDesktops;
      if (r?.affectedCount > 0) {
        toast.success(r.message || `Suspended ${r.affectedCount} idle desktop(s)`);
        refetchOverview();
      } else {
        toast.info(r?.message || 'No idle desktops to suspend');
      }
    } catch (err) {
      toast.error(err?.message || 'Could not suspend idle desktops');
    }
  };

  const ov = ovData?.departmentOverview;
  const net = netData?.departmentNetworkConfig;
  const driveEnabled = ov?.sharedStorageEnabled ?? Boolean(department?.sharedStorageEnabled);

  const handleToggleDriveHero = async () => {
    if (!department?.id || togglingDrive) return;
    const nextEnabled = !driveEnabled;
    try {
      await updateSharedStorage({
        variables: { departmentId: department.id, input: { enabled: nextEnabled } },
      });
      toast.success(nextEnabled ? 'Shared drive mounted' : 'Shared drive unmounted');
      refetchOverview();
    } catch (err) {
      toast.error(err?.message || 'Could not update shared drive');
    }
  };

  const handleSaveRename = async (e) => {
    e?.preventDefault?.();
    const trimmed = draftName.trim();
    if (!trimmed || !department?.id || trimmed === department.name) {
      setEditingName(false);
      return;
    }
    setRenaming(true);
    try {
      const updated = await dispatch(
        updateDepartmentName({ id: department.id, name: trimmed }),
      ).unwrap();
      toast.success(`Renamed department to "${updated?.name || trimmed}"`);
      setEditingName(false);
      router.replace(`/departments/${encodeURIComponent(updated?.name || trimmed)}`);
    } catch (err) {
      toast.error(err?.message || 'Could not rename department');
    } finally {
      setRenaming(false);
    }
  };

  const helpConfig = useMemo(
    () => ({
      title: 'Department Studio',
      description: 'Configure team quotas, shared drive, subnet networking, firewall rules, and content filters.',
      icon: <Building2 size={14} />,
      sections: [
        {
          id: 'overview',
          title: 'What it is',
          icon: <Activity size={14} />,
          content:
            'Central management studio for this department’s desktops, pools, quotas, shared drive, network subnet, and security posture.',
        },
        {
          id: 'firewall',
          title: 'Firewall & content filtering',
          icon: <Shield size={14} />,
          content:
            'Department firewall rules apply to every desktop. Use Content & Network Filters to block or redirect domains and IPv4/CIDR ranges.',
        },
        {
          id: 'network',
          title: 'Networking & VPN',
          icon: <Network size={14} />,
          content:
            'Manage WireGuard VPN peers, Private DNS, VM lateral isolation, DHCP IP pinning, port forwards, and live bridge diagnostics.',
        },
      ],
      quickTips: [
        'Use the left section rail to jump between Overview, Quotas & Drive, Network, Firewall & Filters, and Scripts',
        'Click the pencil icon next to the department name to rename it inline',
        'Enable Auto-Sleep to automatically reclaim idle RAM and InfiniGPU VRAM',
      ],
    }),
    [],
  );

  // Omit `title` so GlobalHeader does not emit a duplicate H1 alongside the Hero bar.
  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Departments', href: '/departments' },
        { label: department?.name || decodedName || 'Department', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Department Studio help',
    },
    [department?.name, decodedName],
  );

  const nodeNameById = useMemo(
    () => Object.fromEntries((nodeData?.nodes || []).map((node) => [node.id, node.name])),
    [nodeData?.nodes],
  );

  const stats = useMemo(() => {
    const total = machines.length;
    const running = machines.filter(
      (m) => (m.status || '').toLowerCase() === 'running',
    ).length;
    const paused = machines.filter((m) =>
      ['paused', 'suspended'].includes((m.status || '').toLowerCase()),
    ).length;
    const busy = machines.filter((m) =>
      ['starting', 'provisioning', 'moving', 'stopping', 'updating_hardware', 'powering_off_update'].includes(
        (m.status || '').toLowerCase(),
      ),
    ).length;
    const stopped = Math.max(0, total - running - paused - busy);
    return { total, running, paused, stopped, busy };
  }, [machines]);

  if (isLoading) {
    return (
      <Page>
        <ResponsiveStack direction="col" gap={4}>
          <Skeleton height={24} width={160} />
          <Skeleton height={104} />
          <ResponsiveGrid columns={{ base: 1, md: 2, lg: 4 }} gap={4}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} height={108} />
            ))}
          </ResponsiveGrid>
        </ResponsiveStack>
      </Page>
    );
  }

  if (fetchError && !department) {
    return (
      <Page size="md">
        <Alert
          tone="danger"
          title="Couldn't load this department"
          actions={
            <ResponsiveStack direction="row" gap={2}>
              <Button
                size="sm"
                variant="primary"
                onClick={() => retryLoadDepartment?.()}
              >
                Retry
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={<ArrowLeft size={14} />}
                onClick={() => router.push('/departments')}
              >
                Back to Departments
              </Button>
            </ResponsiveStack>
          }
        >
          {fetchError}
        </Alert>
      </Page>
    );
  }

  if (departmentName && !department) {
    return (
      <Page size="md">
        <Alert
          tone="warning"
          title="Department not found"
          actions={
            <Button
              size="sm"
              variant="secondary"
              icon={<ArrowLeft size={14} />}
              onClick={() => router.push('/departments')}
            >
              Back to Departments
            </Button>
          }
        >
          We couldn&apos;t find a department named <strong>{decodedName}</strong>.
        </Alert>
      </Page>
    );
  }

  const newComputerHref = `/departments/${encodeURIComponent(department?.name || departmentName)}/desktops/new`;
  const heroVisual = getDeptHeroVisual(department?.name);
  const firewallBaselineLabel =
    department?.firewallPolicy === 'ALLOW_ALL'
      ? 'Open (Allow All)'
      : department?.firewallDefaultConfig === 'block_all_strict'
        ? 'Strict Lockdown'
        : 'Zero-Trust';
  const filterCount = net?.networkFilters?.length || 0;

  const navRail = [
    { id: 'overview', label: 'Overview', icon: <Activity size={15} />, badge: machines.length },
    { id: 'desktops', label: 'Desktops', icon: <Monitor size={15} />, badge: machines.length },
    { id: 'pools', label: 'Pools', icon: <Layers size={15} />, badge: ov?.poolsCount || undefined },
    { id: 'quotas', label: 'Quotas & Drive', icon: <Sliders size={15} /> },
    { id: 'network', label: 'Network', icon: <Network size={15} /> },
    {
      id: 'firewall',
      label: 'Firewall & Filters',
      icon: <Shield size={15} />,
      badge: filterCount > 0 ? filterCount : undefined,
    },
    { id: 'scripts', label: 'Scripts', icon: <FileCode size={15} /> },
  ];

  return (
    <>
      <Page>
        <div className="space-y-6">
          {/* Back Breadcrumb — Mirrors Desktop Detail Studio */}
          <button
            type="button"
            onClick={() => router.push('/departments')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted hover:text-fg transition-colors"
          >
            <ArrowLeft size={13} />
            <span>Back to Departments</span>
          </button>

          {/* DEPARTMENT HERO BAR — Mirrors Workstation Detail Hero Bar 1:1 */}
          <div className="studio-card p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className={`h-14 w-14 rounded-xl border flex items-center justify-center shrink-0 ${heroVisual.bg}`}
              >
                {heroVisual.icon}
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  {editingName ? (
                    <form className="flex items-center gap-1.5" onSubmit={handleSaveRename}>
                      <input
                        autoFocus
                        value={draftName}
                        disabled={renaming}
                        onChange={(e) => setDraftName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setEditingName(false);
                        }}
                        className="h-9 rounded-lg border border-accent bg-surface-1 px-2.5 text-xl font-bold text-fg focus:outline-none"
                      />
                      <Button
                        type="submit"
                        size="sm"
                        variant="primary"
                        loading={renaming}
                        icon={<Check size={13} />}
                      >
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={renaming}
                        onClick={() => setEditingName(false)}
                      >
                        Cancel
                      </Button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-2 min-w-0">
                      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-fg whitespace-nowrap">
                        {department?.name || 'Department'}
                      </h1>
                      <Tooltip content="Rename department">
                        <button
                          type="button"
                          onClick={() => {
                            setDraftName(department?.name || '');
                            setEditingName(true);
                          }}
                          className="p-1.5 rounded-md text-fg-subtle hover:text-fg hover:bg-surface-2 transition-colors"
                          aria-label="Rename department"
                        >
                          <Pencil size={13} />
                        </button>
                      </Tooltip>
                    </div>
                  )}

                  <Badge tone={driveEnabled ? 'success' : 'neutral'}>
                    {driveEnabled ? 'Drive Mounted' : 'Drive Offline'}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-fg-muted">
                  <span className="font-mono text-fg font-medium">
                    {department?.ipSubnet || net?.ipSubnet || 'Subnet pending'}
                  </span>
                  {ov?.privateDnsEnabled && ov?.privateDnsDomain ? (
                    <>
                      <span>·</span>
                      <span className="font-mono">*.{ov.privateDnsDomain}</span>
                    </>
                  ) : null}
                  <span>·</span>
                  <span>
                    {stats.running} / {stats.total} desktops live
                  </span>
                  <span>·</span>
                  <span>
                    {department?.internetSpeed
                      ? `${department.internetSpeed} Mbps cap`
                      : 'Unlimited uplink'}
                  </span>
                  <span>·</span>
                  <span className="text-accent font-semibold">{firewallBaselineLabel}</span>
                </div>
              </div>
            </div>

            {/* Hero Right Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {stats.running > 0 ? (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Moon size={14} />}
                  loading={stoppingIdle}
                  onClick={handleStopIdleHeader}
                >
                  Stop Idle
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="secondary"
                icon={<FolderSync size={14} />}
                loading={togglingDrive}
                onClick={handleToggleDriveHero}
              >
                {driveEnabled ? 'Unmount Drive' : 'Mount Drive'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={<KeyRound size={14} />}
                onClick={() => {
                  setOpenVpnOnNetwork(true);
                  navigateSection('network');
                }}
              >
                VPN Access
              </Button>
              <Button
                size="sm"
                variant="primary"
                icon={<Plus size={14} />}
                onClick={() => router.push(newComputerHref)}
              >
                New Desktop
              </Button>
            </div>
          </div>

          {/* STUDIO 2-COLUMN LAYOUT: STICKY LEFT VERTICAL SUB-NAV RAIL + MAIN CONTENT */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <nav
              aria-label="Department management navigation"
              className="lg:col-span-3 xl:col-span-2 flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0 lg:sticky lg:top-20"
            >
              {navRail.map((item) => {
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateSection(item.id)}
                    className={`shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-accent/15 text-accent border border-accent/30'
                        : 'text-fg-muted hover:text-fg hover:bg-surface-1 border border-transparent'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined ? (
                      <span className="rounded-full px-1.5 py-px font-mono text-[10px] bg-surface-3/80 text-fg-muted">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            <div className="lg:col-span-9 xl:col-span-10 space-y-5 min-w-0">
              {section === 'overview' && (
                <DepartmentOverviewTab
                  department={department}
                  machines={machines}
                  stats={stats}
                  onNewDesktop={() => router.push(newComputerHref)}
                  onOpenDesktop={handlePcSelect}
                  onPlay={handlePlayAction}
                  onStop={handleStopAction}
                  onNavigateTab={navigateSection}
                />
              )}

              {section === 'desktops' && (
                <DepartmentDesktopsTab
                  department={department}
                  machines={machines}
                  nodeNameById={nodeNameById}
                  onOpenDesktop={handlePcSelect}
                  onNewDesktop={() => router.push(newComputerHref)}
                  onPlay={handlePlayAction}
                  onPause={handlePauseAction}
                  onStop={handleStopAction}
                  onDelete={handleDeleteAction}
                />
              )}

              {section === 'pools' && (
                <DepartmentPoolsTab department={department} />
              )}

              {section === 'quotas' && (
                <div className="space-y-6">
                  <DepartmentTeamQuotasTab department={department} />
                  <div id="department-shared-drive">
                    <DepartmentSharedStorageTab
                      department={department}
                      onChanged={() => refetchOverview()}
                    />
                  </div>
                </div>
              )}

              {section === 'network' && (
                <DepartmentNetworkTab
                  departmentId={department?.id}
                  initialOpenVpn={openVpnOnNetwork}
                />
              )}

              {section === 'firewall' && (
                <div className="space-y-6">
                  <SecuritySection departmentId={department?.id} />
                  {department?.id ? (
                    <DepartmentNetworkFilterCard
                      departmentId={department.id}
                      gatewayIP={net?.gatewayIP}
                      filters={net?.networkFilters || []}
                      desktopOptions={(net?.dhcpLeases || [])
                        .filter((l) => l.ipAddress)
                        .map((l) => ({
                          value: l.ipAddress,
                          label: l.machineName || l.hostname || 'Desktop',
                          subtitle: `${l.ipAddress}${l.machineStatus ? ` · ${l.machineStatus}` : ''}`,
                        }))}
                      onChanged={() => refetchNetConfig()}
                    />
                  ) : null}
                </div>
              )}

              {section === 'scripts' && <DepartmentScriptsPage embedded />}
            </div>
          </div>
        </div>
      </Page>

      <StudioModal
        open={!!deleteConfirmation?.isOpen}
        onClose={() => !isDeleting && cancelDelete()}
        title={
          deleteConfirmation?.vm
            ? `Delete "${deleteConfirmation.vm.name}"?`
            : 'Delete desktop'
        }
        description="All snapshots, volumes, and configuration for this desktop will be permanently removed."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={cancelDelete}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={<Trash2 size={14} />}
              onClick={confirmDelete}
              loading={isDeleting}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting…' : 'Delete Desktop'}
            </Button>
          </>
        }
      >
        <Alert tone="danger" size="sm" icon={<AlertCircle size={14} />}>
          This action cannot be undone.
        </Alert>
      </StudioModal>
    </>
  );
};

export default DepartmentPage;
