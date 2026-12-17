'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { useMutation } from '@apollo/client/react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  FileCode,
  HardDrive,
  KeyRound,
  Layers,
  LayoutDashboard,
  Monitor,
  Moon,
  Network,
  Plus,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogButtons,
  LoadingOverlay,
  Page,
  ResponsiveGrid,
  ResponsiveStack,
  Skeleton,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Tooltip,
} from '@infinibay/harbor';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';

import { useDepartmentPage } from './hooks/useDepartmentPage';
import { usePageHeader } from '@/hooks/usePageHeader';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import { useGetNodeInventoryQuery } from '@/gql/hooks';
import { STOP_IDLE_DESKTOPS_M } from './components/departmentGql';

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
  { ssr: false, loading: () => <LoadingOverlay label="Loading team & quotas…" /> },
);
const DepartmentSharedStorageTab = dynamic(
  () => import('./components/DepartmentSharedStorageTab.jsx'),
  { ssr: false, loading: () => <LoadingOverlay label="Loading shared storage…" /> },
);
const SecuritySection = dynamic(() => import('./components/SecuritySection.jsx'), {
  ssr: false,
  loading: () => <LoadingOverlay label="Loading security…" />,
});
const DepartmentScriptsPage = dynamic(() => import('./scripts/page.jsx'), {
  ssr: false,
  loading: () => <LoadingOverlay label="Loading scripts…" />,
});
const DepartmentNetworkTab = dynamic(
  () => import('./components/DepartmentNetworkTab.jsx'),
  {
    ssr: false,
    loading: () => <LoadingOverlay label="Loading network…" />,
  },
);

const vmStatusToHarbor = (status, setupComplete) => {
  switch ((status || '').toLowerCase()) {
    case 'running':
      return setupComplete ? 'online' : 'provisioning';
    case 'paused':
    case 'suspended':
      return 'degraded';
    case 'starting':
    case 'provisioning':
      return 'provisioning';
    case 'stopping':
    case 'updating_hardware':
    case 'powering_off_update':
      return 'maintenance';
    case 'moving':
      // Cross-node migration in flight — locked, not "Stopped".
      return 'moving';
    default:
      return 'offline';
  }
};

const vmSubtitle = (vm) => {
  const bits = [];
  const os = vm?.configuration?.os || vm?.os;
  if (os) bits.push(os);
  if (vm?.cpuCores) bits.push(`${vm.cpuCores} vCPU`);
  if (vm?.ramGB) bits.push(`${vm.ramGB} GB`);
  return bits.join(' · ');
};

const decodeSegment = (segment) => {
  if (!segment) return undefined;
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

const DepartmentPage = () => {
  const params = useParams();
  const router = useRouter();
  // App Router keeps the segment percent-encoded; decode once at the boundary.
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

  const pendingActions = useSelector((state) => state.vms?.pendingActions || {});
  const [openVpnOnNetwork, setOpenVpnOnNetwork] = useState(false);
  const [stopIdleDesktops, { loading: stoppingIdle }] = useMutation(STOP_IDLE_DESKTOPS_M);

  const handleStopIdleHeader = async () => {
    if (!department?.id) return;
    try {
      const res = await stopIdleDesktops({ variables: { departmentId: department.id } });
      const r = res.data?.stopIdleDepartmentDesktops;
      if (r?.affectedCount > 0) {
        toast.success(r.message || `Suspended ${r.affectedCount} idle desktop(s)`);
      } else {
        toast.info(r?.message || 'No idle desktops to suspend');
      }
    } catch (err) {
      toast.error(err?.message || 'Could not suspend idle desktops');
    }
  };
  const { data: nodeData, refetch: refetchNodes } = useGetNodeInventoryQuery({
    fetchPolicy: 'cache-and-network',
  });
  // Live node inventory over websocket instead of a 30s poll (see useRealtimeRefetch).
  useRealtimeRefetch('nodes', refetchNodes, { actions: ['update', 'delete'], minIntervalMs: 4000 });

  const helpConfig = useMemo(
    () => ({
      title: 'Department',
      description:
        'Manage desktops, firewall, scripts and network for this department.',
      icon: <Building2 size={14} />,
      sections: [
        {
          id: 'desktops',
          title: 'Desktops',
          icon: <Monitor size={14} />,
          content:
            'The Desktops tab lists every desktop in this department. Click a card to open its detail view; use the inline controls for quick power actions.',
        },
        {
          id: 'firewall',
          title: 'Firewall',
          icon: <Shield size={14} />,
          content:
            'Firewall policy + department-wide rules that every desktop inherits. Individual desktops can add their own rules on top.',
        },
        {
          id: 'scripts',
          title: 'Scripts',
          icon: <FileCode size={14} />,
          content:
            'Automation scripts scoped to this department. Run them on individual desktops or on demand for the whole set.',
        },
        {
          id: 'network',
          title: 'Network',
          icon: <Network size={14} />,
          content:
            'Bridge / DHCP / NAT diagnostics for the subnet this department lives on.',
        },
      ],
      quickTips: [
        'Click any desktop card to open its detail page',
        'Firewall rules here apply to every desktop in the department',
        'Use the Scripts tab for department-wide automation',
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Departments', href: '/departments' },
        { label: department?.name || 'Department', isCurrent: true },
      ],
      title: department?.name || 'Department',
      backButton: { href: '/departments', label: 'Back' },
      actions: [],
      helpConfig,
      helpTooltip: 'Department help',
    },
    [department?.name],
  );

  const nodeNameById = useMemo(
    () => Object.fromEntries((nodeData?.nodes || []).map((node) => [node.id, node.name])),
    [nodeData?.nodes],
  );

  const hosts = useMemo(
    () => {
      return machines.map((vm) => {
        const nodeName = vm.nodeId ? nodeNameById[vm.nodeId] || vm.nodeId : null;
        const userName = vm.user
          ? `${vm.user.firstName || ''} ${vm.user.lastName || ''}`.trim() ||
            vm.user.email
          : null;

        return {
          id: vm.id,
          name: vm.name,
          status: vmStatusToHarbor(vm.status, vm.setupComplete),
          subtitle: vmSubtitle(vm),
          tags: [userName, nodeName].filter(Boolean),
          _raw: vm,
        };
      });
    },
    [machines, nodeNameById],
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
          <Skeleton height={36} />
          <Skeleton height={44} />
          <ResponsiveGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} height={108} />
            ))}
          </ResponsiveGrid>
        </ResponsiveStack>
      </Page>
    );
  }

  // Distinguish a genuine backend failure from a successful "not found".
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
                Back to departments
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
              Back to departments
            </Button>
          }
        >
          We couldn&apos;t find a department named{' '}
          <strong>{decodedName}</strong>.
        </Alert>
      </Page>
    );
  }

  const newComputerHref = `/departments/${encodeURIComponent(departmentName)}/desktops/new`;

  const countText = stats.total === 0
    ? null
    : [
        `${stats.total} ${stats.total === 1 ? 'desktop' : 'desktops'}`,
        stats.running > 0 ? `${stats.running} running` : null,
        stats.busy > 0 ? `${stats.busy} busy` : null,
      ].filter(Boolean).join(' · ');

  return (
    <>
      <Page>
        <PageHeader
          title={
            <span className="inline-flex items-center gap-2.5 flex-wrap">
              <span>{department?.name || 'Department'}</span>
              {department?.ipSubnet ? (
                <Badge tone="neutral">{department.ipSubnet}</Badge>
              ) : null}
            </span>
          }
          count={countText}
          primary={
            <ResponsiveStack direction="row" gap={2} align="center" wrap>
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
                icon={<KeyRound size={14} />}
                onClick={() => {
                  setOpenVpnOnNetwork(true);
                  setActiveTab('network');
                }}
              >
                VPN Access
              </Button>
              <Tooltip content="New Desktop">
                <span>
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Plus size={14} />}
                    onClick={() => router.push(newComputerHref)}
                  >
                    New Desktop
                  </Button>
                </span>
              </Tooltip>
            </ResponsiveStack>
          }
        />

        <Tabs
          value={activeTab || 'overview'}
          onValueChange={(val) => {
            if (val !== 'network') setOpenVpnOnNetwork(false);
            setActiveTab(val);
          }}
          variant="pill"
        >
          <TabList>
            <Tab value="overview" icon={<LayoutDashboard size={14} />}>
              Overview
            </Tab>
            <Tab value="computers" icon={<Monitor size={14} />}>
              Desktops{machines.length > 0 ? ` (${machines.length})` : ''}
            </Tab>
            <Tab value="pools" icon={<Layers size={14} />}>
              Pools
            </Tab>
            <Tab value="team" icon={<Users size={14} />}>
              Team & Quotas
            </Tab>
            <Tab value="security" icon={<Shield size={14} />}>
              Firewall
            </Tab>
            <Tab value="scripts" icon={<FileCode size={14} />}>
              Scripts
            </Tab>
            <Tab value="storage" icon={<HardDrive size={14} />}>
              Shared Storage
            </Tab>
            <Tab value="network" icon={<Network size={14} />}>
              Network
            </Tab>
          </TabList>

          <TabPanel value="overview">
            <DepartmentOverviewTab
              department={department}
              machines={machines}
              stats={stats}
              onNewDesktop={() => router.push(newComputerHref)}
              onOpenDesktop={handlePcSelect}
              onPlay={handlePlayAction}
              onStop={handleStopAction}
              onNavigateTab={setActiveTab}
            />
          </TabPanel>

          <TabPanel value="computers">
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
          </TabPanel>

          <TabPanel value="pools">
            <DepartmentPoolsTab department={department} />
          </TabPanel>

          <TabPanel value="team">
            <DepartmentTeamQuotasTab department={department} />
          </TabPanel>

          <TabPanel value="security">
            <SecuritySection departmentId={department?.id} />
          </TabPanel>

          <TabPanel value="scripts">
            <DepartmentScriptsPage embedded />
          </TabPanel>

          <TabPanel value="storage">
            <DepartmentSharedStorageTab department={department} />
          </TabPanel>

          <TabPanel value="network">
            <DepartmentNetworkTab
              departmentId={department?.id}
              initialOpenVpn={openVpnOnNetwork}
            />
          </TabPanel>
        </Tabs>
      </Page>

      <Dialog
        open={!!deleteConfirmation?.isOpen}
        onClose={cancelDelete}
        size="sm"
      >
        <DialogTitle>Delete desktop</DialogTitle>
        <DialogDescription>
          {deleteConfirmation?.vm
            ? `Remove "${deleteConfirmation.vm.name}"? This cannot be undone.`
            : 'This action cannot be undone.'}
        </DialogDescription>
        <DialogBody>
          <Alert
            tone="danger"
            size="sm"
            icon={<AlertCircle size={14} />}
          >
            All snapshots, volumes and configuration for this desktop will be
            permanently removed.
          </Alert>
        </DialogBody>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            onClick={cancelDelete}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            icon={<Trash2 size={14} />}
            onClick={confirmDelete}
            loading={isDeleting}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogButtons>
      </Dialog>
    </>
  );
};

export default DepartmentPage;
