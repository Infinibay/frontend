'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { useDispatch } from 'react-redux';
import {
  Alert,
  Badge,
  Button,
  Page,
  Skeleton,
  Switch,
  Tooltip,
} from '@infinibay/harbor';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Check,
  FileText,
  History,
  Image as ImageIcon,
  MonitorPlay,
  MoreHorizontal,
  Package,
  Pause,
  Pencil,
  Play,
  PowerOff,
  RefreshCw,
  RotateCw,
  Server,
  Shield,
  Sliders,
  Square,
  Stethoscope,
  Terminal,
  Trash2,
  X,
  Zap,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';

import { useVMDetail } from '@/app/departments/[name]/desktops/[id]/hooks/useVMDetail';
import LoadingState from '@/app/departments/[name]/desktops/[id]/components/LoadingState';
import ErrorState from '@/app/departments/[name]/desktops/[id]/components/ErrorState';
import NodePlacementDialog from '@/app/departments/[name]/desktops/[id]/components/NodePlacementDialog';

import {
  useBackupsQuery,
  useCreateSnapshotMutation,
  useGetNodeInventoryQuery,
  useMigrateMachineToNodeMutation,
  useUpdateMachineNameMutation,
  useUpdateMachineUserMutation,
  useUsersQuery,
} from '@/gql/hooks';
import { useOpenConsole } from '@/hooks/useOpenConsole';
import { usePageHeader } from '@/hooks/usePageHeader';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import { downloadInfiniGpuConnectionFile, isSupportedGraphicUrl } from '@/utils/displayProtocol';
import { deleteVm, pauseVm } from '@/state/slices/vms';
import { fetchVMHealthSnapshot } from '@/state/slices/health';
import { getSocketService } from '@/services/socketService';
import { createDebugger } from '@/utils/debug';

import { StatusChip } from '@/components/common/StatusChip';
import { DesktopMonitorPreview } from '@/components/common/DesktopMonitorPreview';
import { OsIcon } from '@/components/common/OsIcon';
import { StudioSelect } from '@/components/common/StudioSelect';
import { StudioModal } from '@/components/common/StudioModal';

import { DesktopOverviewSection } from './DesktopOverviewSection';
import { extractGqlError } from '../utils/gqlErrors';

const debug = createDebugger('frontend:pages:desktop-detail-studio');

const DesktopHardwareSection = dynamic(
  () => import('./DesktopHardwareSection').then((m) => m.DesktopHardwareSection),
  { ssr: false, loading: () => <SectionSkeleton /> },
);
const RealTerminalConsole = dynamic(
  () => import('./RealTerminalConsole').then((m) => m.RealTerminalConsole),
  { ssr: false, loading: () => <SectionSkeleton /> },
);
const DesktopRecoverySection = dynamic(
  () => import('./DesktopRecoverySection').then((m) => m.DesktopRecoverySection),
  { ssr: false, loading: () => <SectionSkeleton /> },
);
const DesktopAppsTweaksSection = dynamic(
  () => import('./DesktopAppsTweaksSection').then((m) => m.DesktopAppsTweaksSection),
  { ssr: false, loading: () => <SectionSkeleton /> },
);
const DesktopFirewallPanel = dynamic(
  () => import('./DesktopFirewallPanel').then((m) => m.DesktopFirewallPanel),
  { ssr: false, loading: () => <SectionSkeleton /> },
);
const DesktopLogsDomainSection = dynamic(
  () => import('./DesktopLogsDomainSection').then((m) => m.DesktopLogsDomainSection),
  { ssr: false, loading: () => <SectionSkeleton /> },
);
const DesktopDiagnosticsSection = dynamic(
  () => import('./DesktopDiagnosticsSection').then((m) => m.DesktopDiagnosticsSection),
  { ssr: false, loading: () => <SectionSkeleton /> },
);

const CAPTURE_GOLDEN_IMAGE_MUTATION = gql`
  mutation CaptureGoldenImageFromDesktopStudio($input: CaptureGoldenImageFromMachineInput!) {
    captureGoldenImageFromMachine(input: $input) {
      success
      error
      image {
        id
        name
        status
      }
    }
  }
`;

const SNAPSHOT_COUNT_QUERY = gql`
  query DesktopSnapshotCount($machineId: String!) {
    machineSnapshots(machineId: $machineId) {
      success
      snapshots {
        id
      }
    }
  }
`;

const UNASSIGN_OWNER = '__unassign__';

const TAB_ALIASES = {
  overview: 'overview',
  hardware: 'hardware',
  gpu: 'hardware',
  console: 'console',
  terminal: 'console',
  recovery: 'recovery',
  backups: 'recovery',
  snapshots: 'recovery',
  tweaks: 'tweaks',
  scripts: 'tweaks',
  apps: 'tweaks',
  firewall: 'firewall',
  security: 'firewall',
  logs: 'logs',
  'install-logs': 'logs',
  domain: 'logs',
  diagnostics: 'diagnostics',
  debug: 'diagnostics',
  diag: 'diagnostics',
};

function SectionSkeleton() {
  return (
    <div className="studio-card p-6 space-y-4">
      <Skeleton width="35%" height={20} />
      <Skeleton width="100%" height={120} />
      <Skeleton width="100%" height={160} />
    </div>
  );
}

function toHarborStatus(state, setupComplete) {
  switch ((state || '').toLowerCase()) {
    case 'running':
      return setupComplete ? 'online' : 'provisioning';
    case 'paused':
    case 'suspended':
      return 'degraded';
    case 'error':
      return 'error';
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
    case 'powered_off':
    case 'off':
    default:
      return 'offline';
  }
}

function formatStatusLabel(status, isInstalling, rawState) {
  const raw = (rawState || '').toLowerCase();
  if (raw === 'paused' || raw === 'suspended') return 'Paused';
  switch (status) {
    case 'online':
      return 'Running';
    case 'degraded':
      return 'Paused';
    case 'error':
      return 'Error';
    case 'building':
      return raw === 'rebuilding' ? 'Rebuilding…' : 'Building…';
    case 'provisioning':
      return isInstalling ? 'Installing…' : 'Starting';
    case 'maintenance':
      return 'Updating';
    case 'offline':
      return 'Off';
    case 'locked':
      return 'Building image';
    case 'moving':
      return 'Moving…';
    default:
      return 'Unknown';
  }
}

function formatOsLabel(rawOs) {
  if (!rawOs) return 'Desktop OS';
  const s = String(rawOs).toLowerCase();
  if (s.includes('windows11') || s.includes('win11') || s === 'windows_11') return 'Windows 11';
  if (s.includes('windows10') || s.includes('win10') || s === 'windows_10') return 'Windows 10';
  if (s.includes('windows')) return 'Windows';
  if (s.includes('ubuntu')) return 'Ubuntu Linux';
  if (s.includes('fedora')) return 'Fedora Linux';
  return rawOs.charAt(0).toUpperCase() + rawOs.slice(1);
}

function formatGb(mb) {
  const safe = Number(mb || 0);
  if (!safe) return '0 GB';
  const gb = safe / 1024;
  return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
}

export function DesktopDetailStudio({ vmId, departmentName = null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  const openConsole = useOpenConsole();

  const initialTabParam = (searchParams?.get('tab') || '').toLowerCase();
  const [section, setSection] = useState(TAB_ALIASES[initialTabParam] || 'overview');

  useEffect(() => {
    const mapped = TAB_ALIASES[initialTabParam];
    if (mapped) setSection(mapped);
  }, [initialTabParam]);

  useEffect(() => {
    const onOpenDiagnostics = () => setSection('diagnostics');
    window.addEventListener('infinibay:open-desktop-diagnostics', onOpenDiagnostics);
    return () => {
      window.removeEventListener('infinibay:open-desktop-diagnostics', onOpenDiagnostics);
    };
  }, []);

  // Inline rename state
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');

  // Menus & Modals
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);
  const [ownerOpen, setOwnerOpen] = useState(false);
  const [selectedOwnerId, setSelectedOwnerId] = useState(UNASSIGN_OWNER);
  const [checkpointOpen, setCheckpointOpen] = useState(false);
  const [cpName, setCpName] = useState('');
  const [cpNote, setCpNote] = useState('');
  const [snapshotRefreshKey, setSnapshotRefreshKey] = useState(0);

  const [goldenOpen, setGoldenOpen] = useState(false);
  const [goldenName, setGoldenName] = useState('');
  const [goldenNotes, setGoldenNotes] = useState('');
  const [goldenSanitize, setGoldenSanitize] = useState(true);

  const [placementOpen, setPlacementOpen] = useState(false);
  const [forceStopOpen, setForceStopOpen] = useState(false);
  const [forceResetOpen, setForceResetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [downloadingAccess, setDownloadingAccess] = useState(false);

  // Nav badge counts synced from children
  const [recsCount, setRecsCount] = useState(0);
  const [hwDirty, setHwDirty] = useState(false);
  const [installedAppsCount, setInstalledAppsCount] = useState(null);
  const [debugModeActive, setDebugModeActive] = useState(false);

  const {
    isLoading,
    vm,
    error,
    showToast,
    toastProps,
    setShowToast,
    refreshVM,
    reloadVM,
    handlePowerAction,
    powerActionLoading,
    isAdmin,
  } = useVMDetail(vmId);

  // Bridge legacy toast state from useVMDetail to Sonner
  useEffect(() => {
    if (!showToast) return;
    const { variant, title, description } = toastProps || {};
    const message = title || description || '';
    const opts = title && description ? { description } : undefined;
    if (variant === 'destructive' || variant === 'error') {
      toast.error(message, opts);
    } else if (variant === 'success') {
      toast.success(message, opts);
    } else if (variant === 'warning') {
      toast.warning(message, opts);
    } else {
      toast(message, opts);
    }
    setShowToast(false);
  }, [showToast, toastProps, setShowToast]);

  // Close More menu on outside click / Escape
  useEffect(() => {
    if (!moreOpen) return undefined;
    const onDocClick = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  // Real Queries & Mutations
  const { data: nodeData, refetch: refetchNodes } = useGetNodeInventoryQuery({
    fetchPolicy: 'cache-and-network',
  });
  useRealtimeRefetch('nodes', refetchNodes, {
    actions: ['update', 'delete'],
    minIntervalMs: 4000,
  });

  const { data: usersData, loading: usersLoading } = useUsersQuery({
    variables: { pagination: { take: 500 } },
    skip: !ownerOpen,
    fetchPolicy: 'cache-and-network',
  });

  const { data: backupsCountData } = useBackupsQuery({
    variables: { vmId },
    skip: !vmId,
  });
  const { data: snapCountData, refetch: refetchSnapCount } = useQuery(SNAPSHOT_COUNT_QUERY, {
    variables: { machineId: vmId },
    skip: !vmId,
    fetchPolicy: 'cache-first',
    errorPolicy: 'ignore',
  });

  const [updateMachineName, { loading: renaming }] = useUpdateMachineNameMutation();
  const [updateMachineUser, { loading: savingOwner }] = useUpdateMachineUserMutation();
  const [createSnapshot, { loading: creatingSnap }] = useCreateSnapshotMutation();
  const [migrateMachineToNode, { loading: migrationLoading }] = useMigrateMachineToNodeMutation();
  const [captureGoldenImage, { loading: capturingGolden }] = useMutation(CAPTURE_GOLDEN_IMAGE_MUTATION);

  // Track migrations via Socket.IO
  useEffect(() => {
    if (!vmId) return undefined;
    const socketService = getSocketService();
    const unsub = socketService.subscribeToAllResourceEvents(
      'migrations',
      (action, event) => {
        const data = event?.data;
        if (!data || data.vmId !== vmId) return;
        if (action === 'completed' || action === 'failed') {
          Promise.all([reloadVM(), refetchNodes()]).catch(() => {});
        }
      },
      ['completed', 'failed'],
    );
    return () => unsub?.();
  }, [vmId, reloadVM, refetchNodes]);

  const effectiveDeptName = vm?.department?.name || departmentName || null;
  const backHref = departmentName
    ? `/departments/${encodeURIComponent(effectiveDeptName || departmentName)}`
    : '/desktops';
  const backLabel = departmentName
    ? `Back to ${effectiveDeptName || departmentName}`
    : 'Back to Desktops';

  const helpConfig = useMemo(
    () => ({
      title: 'Desktop Detail Studio',
      description: 'Control power, hardware, remote console, backups, apps, firewall, and OS logs',
      icon: <Server size={14} />,
      sections: [
        {
          id: 'studio-nav',
          title: 'What it is',
          content:
            'A unified workstation studio with live telemetry, Elastic GPU VRAM controls, a live Infinibay Agent terminal, Undo checkpoints, and OS-aware diagnostics.',
        },
        {
          id: 'hardware-live',
          title: 'Live vs. reboot changes',
          content:
            'Elastic GPU VRAM policy updates apply live without restarting. CPU, RAM, and firewall edits take effect on the next boot; disk expansion requires the desktop Off.',
        },
        {
          id: 'recovery',
          title: 'Recommended action',
          content:
            'Save an Undo Point before installing drivers or applying major tweaks, and keep Autopilot Daily Backup enabled for full recovery.',
        },
      ],
      quickTips: [
        'Click the monitor thumbnail or Connect (InfiniGPU) to launch the native viewer',
        'Use the pencil icon next to the desktop name for quick inline rename',
        'Click any Firewall profile to preview rule conflicts before applying',
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: departmentName
        ? [
            { label: 'Home', href: '/overview' },
            { label: 'Departments', href: '/departments' },
            {
              label: effectiveDeptName || 'Department',
              href: `/departments/${encodeURIComponent(effectiveDeptName || '')}`,
            },
            { label: vm?.name || 'Desktop', isCurrent: true },
          ]
        : [
            { label: 'Home', href: '/overview' },
            { label: 'Desktops', href: '/desktops' },
            { label: vm?.name || 'Desktop', isCurrent: true },
          ],
      backButton: { href: backHref, label: 'Back' },
      actions: [],
      helpConfig,
      helpTooltip: 'Desktop studio help',
    },
    [vm?.name, effectiveDeptName, departmentName, backHref, helpConfig],
  );

  const handleRenameSubmit = async () => {
    const trimmed = draftName.trim();
    setEditingName(false);
    if (!vm?.id || !trimmed || trimmed === vm.name) return;
    try {
      await updateMachineName({
        variables: { input: { id: vm.id, name: trimmed } },
      });
      toast.success(`Renamed desktop to "${trimmed}"`);
      reloadVM();
    } catch (err) {
      const msg = extractGqlError(err, 'Could not rename desktop.');
      if (msg) toast.error('Rename failed', { description: msg });
    }
  };

  if (isLoading && !vm) {
    return <LoadingState />;
  }

  if (!vm) {
    return (
      <div className="p-6">
        <ErrorState error={error} vmId={vmId} onRetry={refreshVM} />
      </div>
    );
  }

  const setupComplete = Boolean(vm?.setupComplete);
  const rawStatus = String(vm?.status || '').toLowerCase();
  const status = toHarborStatus(vm.status, setupComplete);
  const isInstalling = rawStatus === 'running' && !setupComplete;
  const isRunning = rawStatus === 'running';
  const isBuilding = rawStatus === 'building' || rawStatus === 'creating' || rawStatus === 'rebuilding';
  const isPaused = rawStatus === 'paused' || rawStatus === 'suspended';
  const isOff =
    !isRunning &&
    !isPaused &&
    !isBuilding &&
    rawStatus !== 'starting' &&
    rawStatus !== 'provisioning';
  const isLocked = Boolean(vm?.goldenImageBuildId);
  const isMoving = rawStatus === 'moving';
  const isBusy =
    isBuilding || status === 'provisioning' || status === 'maintenance' || isLocked || isMoving;
  const actionBusy = isBusy || powerActionLoading || pausing;

  const osRaw = vm?.configuration?.os || vm?.os || '';
  const osLabel = formatOsLabel(osRaw);
  const diskGB = Number(
    vm?.diskSizeGB ?? vm?.template?.storage ?? vm?.configuration?.storage ?? 60,
  );
  const isSharedGpu =
    vm?.configuration?.gpuMode === 'shared' ||
    vm?.configuration?.graphicProtocol === 'infinigpu' ||
    (typeof vm?.configuration?.graphic === 'string' &&
      vm.configuration.graphic.startsWith('infinigpu://'));
  const gpuVramMinMb = Number(vm?.configuration?.gpuVramMinMb ?? 2048);
  const gpuVramMaxMb = Number(vm?.configuration?.gpuVramMaxMb ?? 8192);

  const lastError = vm?.configuration?.lastError;
  const showFailure = Boolean(lastError) && rawStatus !== 'running';
  const failedInstall = showFailure && !setupComplete;

  const graphicUrl =
    typeof vm?.configuration?.graphic === 'string' ? vm.configuration.graphic : null;
  const canConnect =
    (isRunning || isInstalling) && isSupportedGraphicUrl(graphicUrl) && !isLocked;

  const nodes = nodeData?.nodes || [];
  const totalNodes = nodeData?.nodeInventorySummary?.totalNodes ?? nodes.length;
  const isMultiNode = totalNodes > 1;
  const currentNode = nodes.find((n) => n.id === vm.nodeId);
  const migrationTargets = nodes.filter(
    (n) => n.id !== vm.nodeId && !n.maintenanceMode,
  );
  const canShowPlacement = isAdmin && isMultiNode;
  const hostNodeName = isMultiNode ? currentNode?.name || null : null;

  const recoveryBadgeCount =
    (snapCountData?.machineSnapshots?.snapshots?.length || 0) +
    (backupsCountData?.backups?.backups?.length || 0);

  const navRail = [
    {
      id: 'overview',
      label: 'Overview',
      icon: <Activity size={15} />,
      badge: recsCount > 0 ? recsCount : undefined,
    },
    {
      id: 'hardware',
      label: 'Hardware & GPU',
      icon: <Sliders size={15} />,
      badge: hwDirty ? 'Unsaved' : undefined,
    },
    {
      id: 'console',
      label: 'Console',
      icon: <Terminal size={15} />,
    },
    {
      id: 'recovery',
      label: 'Undo & Backups',
      icon: <History size={15} />,
      badge: recoveryBadgeCount > 0 ? recoveryBadgeCount : undefined,
    },
    {
      id: 'tweaks',
      label: 'Apps & Tweaks',
      icon: <Package size={15} />,
      badge: installedAppsCount != null ? installedAppsCount : undefined,
    },
    {
      id: 'firewall',
      label: 'Firewall',
      icon: <Shield size={15} />,
    },
    {
      id: 'logs',
      label: 'Logs & Domain',
      icon: <FileText size={15} />,
    },
    {
      id: 'diagnostics',
      label: 'Diagnostics',
      icon: <Stethoscope size={15} />,
      badge: debugModeActive ? 'Debug' : undefined,
    },
  ];

  const handleConnect = () => {
    if (!isRunning && !isInstalling) {
      toast.info(`Start ${vm.name} first to connect.`);
      return;
    }
    openConsole(vm, graphicUrl);
  };

  const handlePause = async () => {
    if (!vm || actionBusy) return;
    setPausing(true);
    try {
      await dispatch(pauseVm({ id: vm.id })).unwrap();
      await reloadVM();
      toast.success('Pause requested', {
        description: `${vm.name} is pausing in memory.`,
      });
    } catch (err) {
      const msg = extractGqlError(err, 'Could not pause the desktop.');
      if (msg) toast.error('Pause failed', { description: msg });
    } finally {
      setPausing(false);
    }
  };

  const handleDownloadOneClick = async () => {
    setMoreOpen(false);
    if (downloadingAccess) return;
    setDownloadingAccess(true);
    try {
      const { filename } = await downloadInfiniGpuConnectionFile(vm.id, {
        machineName: vm.name,
      });
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      const msg = extractGqlError(err, 'Could not download 1-click access file.');
      if (msg) toast.error('Download failed', { description: msg });
    } finally {
      setDownloadingAccess(false);
    }
  };

  const handleDiagnoseAndFix = () => {
    setMoreOpen(false);
    setSection('logs');
    if (isRunning && setupComplete) {
      dispatch(fetchVMHealthSnapshot({ vmId }));
    }
    toast.info(`Opened Logs & Diagnostics for ${vm.name}`);
  };

  const handleSaveCheckpoint = async () => {
    const cleanName =
      cpName.trim() ||
      `undo-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`;
    try {
      const { data } = await createSnapshot({
        variables: {
          input: {
            machineId: vm.id,
            name: cleanName,
            description: cpNote.trim() || undefined,
          },
        },
      });
      const res = data?.createSnapshot;
      if (res && res.success === false) {
        throw new Error(res.message || 'Could not save Undo point.');
      }
      toast.success(`Undo point "${cleanName}" saved`);
      setCheckpointOpen(false);
      setCpName('');
      setCpNote('');
      setSnapshotRefreshKey((k) => k + 1);
      refetchSnapCount().catch(() => {});
    } catch (err) {
      const msg = extractGqlError(err, 'Could not save Undo point.');
      if (msg) toast.error('Undo point failed', { description: msg });
    }
  };

  const handleSaveOwner = async () => {
    const userId = selectedOwnerId === UNASSIGN_OWNER ? null : selectedOwnerId;
    try {
      await updateMachineUser({ variables: { input: { id: vm.id, userId } } });
      toast.success(userId ? 'Desktop owner updated' : 'Desktop owner removed');
      setOwnerOpen(false);
      reloadVM();
    } catch (err) {
      const msg = extractGqlError(err, 'Could not change desktop owner.');
      if (msg) toast.error('Owner change failed', { description: msg });
    }
  };

  const handleCaptureGoldenImage = async () => {
    const cleanName = goldenName.trim();
    if (!cleanName) {
      toast.error('Enter a name for the Golden Image');
      return;
    }
    try {
      const { data } = await captureGoldenImage({
        variables: {
          input: {
            machineId: vm.id,
            name: cleanName,
            notes: goldenNotes.trim() || undefined,
            sanitizeUserData: goldenSanitize,
            destroySource: false,
          },
        },
      });
      const res = data?.captureGoldenImageFromMachine;
      if (res && res.success === false) {
        throw new Error(res.error || 'Could not start Golden Image capture.');
      }
      toast.success(`Capturing Golden Image "${cleanName}"`, {
        description: 'Track progress in Images & ISOs or the header activity menu.',
      });
      setGoldenOpen(false);
      reloadVM();
    } catch (err) {
      const msg = extractGqlError(err, 'Could not capture Golden Image.');
      if (msg) toast.error('Capture failed', { description: msg });
    }
  };

  const handleMigrate = async (targetNodeId) => {
    if (!targetNodeId) return;
    try {
      const result = await migrateMachineToNode({
        variables: { id: vmId, targetNodeId },
      });
      const migration = result?.data?.migrateMachineToNode;
      if (!migration?.accepted) {
        toast.error('Migration blocked', {
          description:
            migration?.error || 'The desktop could not be moved to the selected node.',
        });
        return;
      }
      setPlacementOpen(false);
      toast.info('Desktop migration started', {
        description: 'Track progress in the header background tasks menu.',
      });
    } catch (err) {
      const msg = extractGqlError(err, 'Could not move desktop.');
      if (msg) toast.error('Migration failed', { description: msg });
    }
  };

  const handleDeleteDesktop = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await dispatch(deleteVm({ id: vmId })).unwrap();
      toast.success(`Deleted ${vm.name}`);
      router.push(backHref);
    } catch (err) {
      const msg = extractGqlError(err, 'Failed to delete desktop.');
      if (msg) toast.error('Delete failed', { description: msg });
      setIsDeleting(false);
    }
  };

  const ownerOptions = [
    { value: UNASSIGN_OWNER, label: 'Unassigned (no owner)', subtitle: 'Clear owner' },
    ...(usersData?.users || []).map((u) => {
      const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email;
      return {
        value: u.id,
        label: fullName,
        subtitle: u.email,
        avatarName: fullName,
        badge: u.role,
      };
    }),
  ];

  const effectiveChipStatus = isLocked ? 'locked' : isMoving ? 'moving' : status;

  return (
    <Page size="xl" gap="md" className="min-w-0 overflow-x-clip">
      {/* Back Breadcrumb */}
      <button
        type="button"
        onClick={() => router.push(backHref)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted hover:text-fg transition-colors"
      >
        <ArrowLeft size={13} />
        <span>{backLabel}</span>
      </button>

      {/* CINEMATIC WORKSTATION HERO BAR */}
      <div className="studio-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0 flex-1 basis-[340px]">
          <div className="hidden sm:block w-32 lg:w-36 shrink-0">
            <DesktopMonitorPreview
              desktop={vm}
              compact
              onClick={handleConnect}
            />
          </div>

          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {editingName ? (
                <form
                  className="flex items-center gap-1.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleRenameSubmit();
                  }}
                >
                  <input
                    autoFocus
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setEditingName(false);
                        setDraftName(vm.name);
                      }
                    }}
                    aria-label="Desktop name"
                    className="h-9 rounded-lg border border-accent bg-surface-1 px-2.5 text-lg font-bold text-fg focus:outline-none"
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
                    variant="ghost"
                    icon={<X size={13} />}
                    onClick={() => setEditingName(false)}
                    aria-label="Cancel rename"
                  />
                </form>
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-fg truncate m-0">
                    {vm.name}
                  </h1>
                  {isAdmin && (
                    <Tooltip content="Rename desktop">
                      <button
                        type="button"
                        onClick={() => {
                          setDraftName(vm.name || '');
                          setEditingName(true);
                        }}
                        className="p-1.5 rounded-md text-fg-subtle hover:text-fg hover:bg-surface-2 transition-colors shrink-0"
                        aria-label="Rename desktop"
                      >
                        <Pencil size={13} />
                      </button>
                    </Tooltip>
                  )}
                </div>
              )}

              <StatusChip
                status={effectiveChipStatus}
                pulse={isRunning || isBuilding || status === 'provisioning' || isLocked || isMoving}
                label={formatStatusLabel(effectiveChipStatus, isInstalling, vm?.status)}
              />
              {vm.template?.name && <Badge tone="neutral">{vm.template.name}</Badge>}
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-fg-muted">
              <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                <OsIcon os={osRaw} size={14} />
                <span>{osLabel}</span>
              </span>
              <span>·</span>
              <span className="font-mono">{vm.cpuCores || vm.template?.cores || '?'} vCPU</span>
              <span>·</span>
              <span className="font-mono">{vm.ramGB || vm.template?.ram || '?'} GB RAM</span>
              <span>·</span>
              <span className="font-mono">{diskGB} GB NVMe</span>
              {isSharedGpu && (
                <>
                  <span>·</span>
                  <span className="font-mono text-accent font-semibold">
                    InfiniGPU {formatGb(gpuVramMinMb)}–{formatGb(gpuVramMaxMb)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* TACTILE ICON POWER DOCK */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {isRunning || isInstalling ? (
            <Button
              variant="primary"
              size="sm"
              disabled={!canConnect && !isRunning}
              icon={<MonitorPlay size={15} />}
              onClick={handleConnect}
            >
              {isInstalling
                ? 'View Install'
                : isSharedGpu
                  ? 'Connect (InfiniGPU)'
                  : 'Connect'}
            </Button>
          ) : isBuilding ? (
            <Button
              variant="secondary"
              size="sm"
              loading
              disabled
            >
              {rawStatus === 'rebuilding' ? 'Rebuilding…' : 'Building…'}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              icon={<Play size={14} />}
              loading={powerActionLoading}
              disabled={actionBusy}
              onClick={() => handlePowerAction('start')}
            >
              {isPaused ? 'Resume' : 'Start'}
            </Button>
          )}

          <div className="inline-flex items-center rounded-lg border border-border-default bg-surface-1 p-0.5 gap-0.5">
            <Tooltip content={isRunning ? 'Pause in memory' : 'Available while running'}>
              <span>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Pause size={14} />}
                  loading={pausing}
                  disabled={!isRunning || isInstalling || actionBusy}
                  onClick={handlePause}
                >
                  Pause
                </Button>
              </span>
            </Tooltip>
            <Tooltip content={isRunning ? 'Graceful reboot' : 'Available while running'}>
              <span>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<RotateCw size={14} />}
                  disabled={!isRunning || isInstalling || actionBusy}
                  onClick={() => handlePowerAction('restart')}
                >
                  Reboot
                </Button>
              </span>
            </Tooltip>
            <Tooltip content={!isOff ? 'Shut down cleanly' : 'Already Off'}>
              <span>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Square size={12} />}
                  disabled={isOff || actionBusy}
                  onClick={() => handlePowerAction('stop')}
                >
                  Stop
                </Button>
              </span>
            </Tooltip>
          </div>

          <Tooltip content="Save instant Undo checkpoint">
            <Button
              variant="secondary"
              size="sm"
              disabled={isLocked || isMoving || isBuilding || isInstalling}
              icon={<History size={14} />}
              onClick={() => {
                setCpName('');
                setCpNote('');
                setCheckpointOpen(true);
              }}
            >
              Undo Point
            </Button>
          </Tooltip>

          <div ref={moreRef} className="relative">
            <Tooltip content="More actions">
              <Button
                variant="secondary"
                size="sm"
                icon={<MoreHorizontal size={15} />}
                onClick={() => setMoreOpen((o) => !o)}
                aria-label="More actions"
                aria-expanded={moreOpen}
              />
            </Tooltip>
            {moreOpen && (
              <div className="absolute right-0 mt-1.5 w-60 rounded-xl border border-border-strong bg-surface-raised shadow-2xl py-1.5 z-40 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    refreshVM();
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-fg hover:bg-surface-2"
                >
                  <RefreshCw size={13} className="text-fg-muted" /> Refresh Status
                </button>
                <button
                  type="button"
                  onClick={handleDownloadOneClick}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-fg hover:bg-surface-2"
                >
                  <Download size={13} className="text-fg-muted" /> Download 1-Click Access
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreOpen(false);
                    setSection('diagnostics');
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-fg hover:bg-surface-2"
                >
                  <Stethoscope size={13} className="text-accent" /> Run Diagnostics
                </button>
                <button
                  type="button"
                  onClick={handleDiagnoseAndFix}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-fg hover:bg-surface-2"
                >
                  <Stethoscope size={13} className="text-fg-muted" /> Diagnose &amp; Fix
                </button>
                <div className="my-1 border-t border-border-subtle" />
                {isAdmin && (
                  <button
                    type="button"
                    disabled={isLocked || isMoving}
                    onClick={() => {
                      setMoreOpen(false);
                      setGoldenName(`${vm.name.toLowerCase().replace(/\s+/g, '-')}-golden`);
                      setGoldenNotes('');
                      setGoldenSanitize(true);
                      setGoldenOpen(true);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-fg hover:bg-surface-2 disabled:opacity-40"
                  >
                    <ImageIcon size={13} className="text-fg-muted" /> Capture Golden Image
                  </button>
                )}
                {canShowPlacement && (
                  <button
                    type="button"
                    disabled={isLocked || isMoving}
                    onClick={() => {
                      setMoreOpen(false);
                      setPlacementOpen(true);
                    }}
                    className="w-full px-3 py-2 text-left flex items-center gap-2 text-fg hover:bg-surface-2 disabled:opacity-40"
                  >
                    <Server size={13} className="text-fg-muted" /> Move to another host…
                  </button>
                )}
                <div className="my-1 border-t border-border-subtle" />
                <button
                  type="button"
                  disabled={isOff || isLocked || isMoving}
                  onClick={() => {
                    setMoreOpen(false);
                    setForceStopOpen(true);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-warning hover:bg-warning/10 disabled:opacity-40"
                >
                  <PowerOff size={13} /> Force Power Off
                </button>
                <button
                  type="button"
                  disabled={!isRunning || isLocked || isMoving}
                  onClick={() => {
                    setMoreOpen(false);
                    setForceResetOpen(true);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-warning hover:bg-warning/10 disabled:opacity-40"
                >
                  <Zap size={13} /> Force Reset
                </button>
                <button
                  type="button"
                  disabled={isLocked || isMoving}
                  onClick={() => {
                    setMoreOpen(false);
                    setDeleteOpen(true);
                  }}
                  className="w-full px-3 py-2 text-left flex items-center gap-2 text-danger hover:bg-danger/10 disabled:opacity-40"
                >
                  <Trash2 size={13} /> Delete Desktop…
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Failure / Install Error Banner */}
      {showFailure && (
        <Alert
          tone="danger"
          icon={<AlertCircle size={15} />}
          title={failedInstall ? 'Installation failed' : 'Desktop error'}
        >
          <div className="space-y-1 text-xs">
            <div>{lastError}</div>
            {failedInstall && (
              <div className="opacity-85">
                The installation did not complete, so this desktop has no bootable OS. Delete it and create a new one to retry.
              </div>
            )}
          </div>
        </Alert>
      )}

      {/* WORKSTATION STUDIO: STICKY LEFT VERTICAL SUB-NAV RAIL + MAIN CANVAS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <nav
          aria-label="Workstation studio navigation"
          className="lg:col-span-3 xl:col-span-2 flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0 lg:sticky lg:top-20"
        >
          {navRail.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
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
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-1.5 py-px font-mono text-[10px] ${
                      item.badge === 'Unsaved' || item.badge === 'Debug'
                        ? 'bg-warning/20 text-warning'
                        : 'bg-surface-3/80 text-fg-muted'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="lg:col-span-9 xl:col-span-10 min-w-0">
          {section === 'overview' && (
            <DesktopOverviewSection
              vm={vm}
              vmId={vmId}
              isRunning={isRunning}
              isPaused={isPaused}
              setupComplete={setupComplete}
              isAdmin={isAdmin}
              hostNodeName={hostNodeName}
              diskGB={diskGB}
              onNavigateSection={setSection}
              onOpenChangeOwner={() => {
                setSelectedOwnerId(vm?.user?.id || UNASSIGN_OWNER);
                setOwnerOpen(true);
              }}
              onRecommendationsCountChange={setRecsCount}
            />
          )}

          {section === 'hardware' && (
            <DesktopHardwareSection
              vm={vm}
              isRunning={isRunning}
              isAdmin={isAdmin}
              diskGB={diskGB}
              onHardwareSaved={reloadVM}
              onDirtyChange={setHwDirty}
            />
          )}

          {section === 'console' && (
            <RealTerminalConsole
              vm={vm}
              osLabel={osLabel}
              isRunning={isRunning}
              setupComplete={setupComplete}
              onStartDesktop={() => handlePowerAction('start')}
              startingDesktop={powerActionLoading}
            />
          )}

          {section === 'recovery' && (
            <DesktopRecoverySection
              vmId={vmId}
              vmName={vm.name}
              vmStatus={vm.status}
              snapshotRefreshKey={snapshotRefreshKey}
              onOpenCreateCheckpoint={() => {
                setCpName('');
                setCpNote('');
                setCheckpointOpen(true);
              }}
            />
          )}

          {section === 'tweaks' && (
            <DesktopAppsTweaksSection
              vmId={vmId}
              vmName={vm.name}
              vmOs={osRaw}
              vmStatus={vm.status}
              vmSetupComplete={setupComplete}
              departmentId={vm?.department?.id}
              onInstalledCountChange={setInstalledAppsCount}
            />
          )}

          {section === 'firewall' && (
            <DesktopFirewallPanel
              vmId={vmId}
              vmName={vm.name}
              vmOs={osRaw}
              vmStatus={vm.status}
              vmSetupComplete={setupComplete}
              departmentId={vm?.department?.id}
              onVMStopped={reloadVM}
            />
          )}

          {section === 'logs' && (
            <DesktopLogsDomainSection
              vm={vm}
              vmId={vmId}
              isRunning={isRunning}
              setupComplete={setupComplete}
              isAdmin={isAdmin}
              onDomainUpdated={reloadVM}
            />
          )}

          {section === 'diagnostics' && (
            <DesktopDiagnosticsSection
              vm={vm}
              vmId={vmId}
              isRunning={isRunning}
              onDebugModeChange={setDebugModeActive}
            />
          )}
        </div>
      </div>

      {/* MODALS */}
      {/* Change Owner Modal */}
      <StudioModal
        open={ownerOpen}
        onClose={() => (!savingOwner ? setOwnerOpen(false) : undefined)}
        title="Change desktop owner"
        description={`Assign ${vm.name} to another team member or leave it unassigned.`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" disabled={savingOwner} onClick={() => setOwnerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" loading={savingOwner} onClick={handleSaveOwner}>
              Save owner
            </Button>
          </>
        }
      >
        <StudioSelect
          value={selectedOwnerId}
          onChange={setSelectedOwnerId}
          searchable
          disabled={usersLoading}
          placeholder={usersLoading ? 'Loading users…' : 'Select team member…'}
          ariaLabel="Select desktop owner"
          options={ownerOptions}
        />
      </StudioModal>

      {/* Save Undo Checkpoint Modal */}
      <StudioModal
        open={checkpointOpen}
        onClose={() => (!creatingSnap ? setCheckpointOpen(false) : undefined)}
        title="Save Undo Checkpoint"
        description={`Captures a fast copy-on-write restore point of ${vm.name}.`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" disabled={creatingSnap} onClick={() => setCheckpointOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={creatingSnap}
              icon={<History size={13} />}
              onClick={handleSaveCheckpoint}
            >
              Save Undo Point
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Checkpoint name</label>
            <input
              value={cpName}
              onChange={(e) => setCpName(e.target.value)}
              placeholder="e.g. Before GPU driver update"
              className="w-full h-9 rounded-lg border border-border-default bg-surface-1 px-3 text-sm text-fg focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Note (optional)</label>
            <input
              value={cpNote}
              onChange={(e) => setCpNote(e.target.value)}
              placeholder="Optional description"
              className="w-full h-9 rounded-lg border border-border-default bg-surface-1 px-3 text-sm text-fg focus:outline-none focus:border-accent"
            />
          </div>
        </div>
      </StudioModal>

      {/* Capture Golden Image Modal */}
      <StudioModal
        open={goldenOpen}
        onClose={() => (!capturingGolden ? setGoldenOpen(false) : undefined)}
        title="Capture Golden Image"
        description={`Seal ${vm.name} into a reusable Golden Image for rapid desktop deployment.`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" disabled={capturingGolden} onClick={() => setGoldenOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={capturingGolden}
              icon={<ImageIcon size={13} />}
              onClick={handleCaptureGoldenImage}
            >
              Capture Image
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Image name</label>
            <input
              value={goldenName}
              onChange={(e) => setGoldenName(e.target.value)}
              placeholder="e.g. win11-design-v2"
              className="w-full h-9 rounded-lg border border-border-default bg-surface-1 px-3 text-sm text-fg focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Notes (optional)</label>
            <input
              value={goldenNotes}
              onChange={(e) => setGoldenNotes(e.target.value)}
              placeholder="Installed tools, drivers, or baseline notes"
              className="w-full h-9 rounded-lg border border-border-default bg-surface-1 px-3 text-sm text-fg focus:outline-none focus:border-accent"
            />
          </div>
          <Switch
            label="Sysprep / Seal & sanitize user data"
            description="Prepares the OS for cloning by clearing machine-specific identity."
            checked={goldenSanitize}
            onChange={(e) => setGoldenSanitize(e.target.checked)}
          />
        </div>
      </StudioModal>

      {/* Move to Another Host Dialog */}
      {canShowPlacement && (
        <NodePlacementDialog
          open={placementOpen}
          onClose={() => setPlacementOpen(false)}
          vm={vm}
          currentNodeName={currentNode?.name}
          targets={migrationTargets}
          onMigrate={handleMigrate}
          migrating={migrationLoading}
          onStopVM={() => handlePowerAction('stop')}
          stopping={powerActionLoading}
        />
      )}

      {/* Force Power Off Confirm Modal */}
      <StudioModal
        open={forceStopOpen}
        onClose={() => setForceStopOpen(false)}
        title={`Force power off "${vm.name}"?`}
        description="Immediately cuts power without shutting down the operating system. Any unsaved work in open applications will be lost."
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setForceStopOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={<PowerOff size={13} />}
              onClick={() => {
                setForceStopOpen(false);
                handlePowerAction('forceStop');
              }}
            >
              Force power off
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">
          Use this only if the desktop is unresponsive to a normal Stop request.
        </p>
      </StudioModal>

      {/* Force Reset Confirm Modal */}
      <StudioModal
        open={forceResetOpen}
        onClose={() => setForceResetOpen(false)}
        title={`Force reset "${vm.name}"?`}
        description="Immediately hardware-resets this desktop without flushing open applications."
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setForceResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={<Zap size={13} />}
              onClick={() => {
                setForceResetOpen(false);
                handlePowerAction('reset');
              }}
            >
              Force reset
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">
          Any unsaved files in memory will be lost.
        </p>
      </StudioModal>

      {/* Delete Desktop Confirm Modal */}
      <StudioModal
        open={deleteOpen}
        onClose={() => (!isDeleting ? setDeleteOpen(false) : undefined)}
        title={`Delete "${vm.name}"?`}
        description={`Permanently deletes ${vm.name} and its ${diskGB} GB virtual disk. Disk data cannot be recovered. Verified vault backups remain safe.`}
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" disabled={isDeleting} onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              loading={isDeleting}
              icon={<Trash2 size={13} />}
              onClick={handleDeleteDesktop}
            >
              Delete desktop
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">
          This action is permanent and immediately removes the desktop from its department.
        </p>
      </StudioModal>
    </Page>
  );
}

export default DesktopDetailStudio;
