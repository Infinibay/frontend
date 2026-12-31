'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gql, CombinedGraphQLErrors, ServerError } from '@apollo/client';
import { useSelector } from 'react-redux';
import {
  Alert,
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  EmptyState,
  Page,
  ResponsiveGrid,
  ResponsiveStack,
  Skeleton,
  Tooltip,
} from '@infinibay/harbor';
import {
  AlertCircle,
  Download,
  FolderOpen,
  HelpCircle,
  History,
  Layers,
  Mic,
  Monitor,
  MonitorPlay,
  Play,
  RefreshCw,
  RotateCw,
  Square,
  Usb,
} from 'lucide-react';
import { toast } from 'sonner';

import client from '@/apollo-client';
import { fetchVms } from '@/state/slices/vms';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { selectUser } from '@/state/slices/auth';
import { useOpenConsole } from '@/hooks/useOpenConsole';
import { usePageHeader } from '@/hooks/usePageHeader';
import { usePermissions } from '@/hooks/usePermissions';
import {
  useCreateSnapshotMutation,
  usePowerOffMachineMutation,
  usePowerOnMachineMutation,
  useRestartMachineMutation,
  useSuspendMutation,
} from '@/gql/hooks';
import {
  DISPLAY_PROTOCOLS,
  getDisplayProtocol,
  isSupportedGraphicUrl,
} from '@/utils/displayProtocol';
import { getPowerActionError } from '@/utils/powerActionResult';
import { isPersistentPool } from '@/app/pools/_components/pool-helpers';
import { StatusChip } from '@/components/common/StatusChip';
import { DesktopMonitorPreview } from '@/components/common/DesktopMonitorPreview';
import { ConnectHelpDialog } from '@/components/workspace/ConnectHelpDialog';

const POOLS_QUERY = gql`
  query WorkspacePools {
    pools {
      id
      name
      type
      draining
      currentSize
      sizeMax
      departmentId
    }
  }
`;

const CONNECT_POOL = gql`
  mutation ConnectToPool($poolId: ID!) { connectToPool(poolId: $poolId) }
`;

const MACHINE_QUERY = gql`
  query WorkspaceMachine($id: String!) {
    machine(id: $id) {
      id
      name
      status
      configuration
    }
  }
`;

const PERIPHERALS_STORAGE_KEY = 'infinibay.workspace.peripherals';

function extractErrorMsg(err, fallback = 'Something went wrong') {
  if (!err) return fallback;
  if (CombinedGraphQLErrors.is(err) && err.errors?.length > 0) {
    return err.errors[0].message || fallback;
  }
  if (ServerError.is(err)) {
    try {
      const parsed = JSON.parse(err.bodyText);
      if (parsed?.errors?.[0]?.message) return parsed.errors[0].message;
    } catch {
      // ignore non-JSON
    }
    return err.message || fallback;
  }
  return err.message || fallback;
}

function statusMeta(desktop) {
  if (desktop?.goldenImageBuildId) {
    return {
      chip: 'locked',
      label: 'Building image',
      isRunning: false,
      isOff: false,
      isTransitioning: true,
    };
  }
  const s = String(desktop?.status || '').toLowerCase();
  if (s === 'running' || s === 'active') {
    return { chip: 'online', label: 'Running', isRunning: true, isOff: false };
  }
  if (s === 'paused' || s === 'suspended') {
    return { chip: 'degraded', label: 'Paused', isRunning: false, isOff: false };
  }
  if (s === 'building' || s === 'creating' || s === 'rebuilding') {
    return {
      chip: s === 'rebuilding' ? 'rebuilding' : 'building',
      label: s === 'rebuilding' ? 'Rebuilding…' : 'Building…',
      isRunning: false,
      isOff: false,
      isTransitioning: true,
    };
  }
  if (s === 'starting' || s === 'provisioning') {
    return { chip: 'provisioning', label: 'Starting', isRunning: false, isOff: false, isTransitioning: true };
  }
  if (s === 'moving') {
    return { chip: 'moving', label: 'Moving…', isRunning: false, isOff: false, isTransitioning: true };
  }
  if (s === 'error') {
    return { chip: 'error', label: 'Error', isRunning: false, isOff: true };
  }
  return { chip: 'offline', label: 'Stopped', isRunning: false, isOff: true };
}

function formatOsLabel(desktop) {
  const raw = desktop?.os || desktop?.configuration?.os || desktop?.template?.osType || '';
  if (!raw) return 'Desktop';
  return String(raw).replace(/_/g, ' ');
}

function PoolTile({ pool, onConnect, connecting, busy }) {
  const atCapacity = pool.currentSize >= pool.sizeMax;
  const disabled = pool.draining || (atCapacity && pool.currentSize === 0) || busy;
  return (
    <div className="studio-card studio-card-hover p-5 flex flex-col justify-between gap-4">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-8 w-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0">
              <Layers size={15} />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-fg m-0 truncate">{pool.name}</h3>
              <div className="text-xs text-fg-muted">
                {isPersistentPool(pool.type) ? 'Persistent pool' : 'Non-persistent pool'}
              </div>
            </div>
          </div>
          {pool.draining ? (
            <Badge tone="warning">Draining</Badge>
          ) : atCapacity ? (
            <Badge tone="neutral">At capacity</Badge>
          ) : (
            <Badge tone="success">Available</Badge>
          )}
        </div>
        <div className="text-xs font-mono text-fg-muted">
          {pool.currentSize} / {pool.sizeMax} desktops active
        </div>
      </div>

      <div className="flex items-center justify-end pt-3 border-t border-border-subtle">
        <Button
          variant="primary"
          size="sm"
          icon={<Play size={13} />}
          disabled={disabled}
          loading={connecting}
          onClick={() => onConnect(pool)}
        >
          Connect
        </Button>
      </div>
    </div>
  );
}

export default function WorkspacePage() {
  const user = useSelector(selectUser);
  const openConsole = useOpenConsole();
  const { can } = usePermissions();

  const helpConfig = useMemo(
    () => ({
      title: 'My Workspace',
      description: 'Connect to your assigned workstations or claim a ready desktop from an available pool.',
      icon: <Monitor size={20} />,
      sections: [
        {
          id: 'connect',
          title: 'Connecting to your desktop',
          content: 'Click Connect to launch your workstation with 1-click GPU streaming. If your desktop is powered off, click Start first.',
        },
        {
          id: 'undo',
          title: 'Quick Undo Points',
          content: 'Save a quick undo checkpoint before installing updates or making big changes so you can roll back safely.',
        },
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [{ label: 'Workspace', isCurrent: true }],
      actions: [],
      helpConfig,
      helpTooltip: 'Workspace help',
    },
    [helpConfig],
  );

  const {
    data: machines,
    isLoading,
    error,
    refresh,
  } = useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 30 * 1000,
    transform: (data) => data.items || data || [],
  });

  const myDesktops = useMemo(() => {
    const uid = user?.id;
    if (!uid) return [];
    const list = (machines || []).filter(
      (m) => m.userId === uid || m.user?.id === uid,
    );
    // Prefer a running desktop as the primary hero workstation
    return [...list].sort((a, b) => {
      const aRun = String(a.status || '').toLowerCase() === 'running' ? 0 : 1;
      const bRun = String(b.status || '').toLowerCase() === 'running' ? 0 : 1;
      return aRun - bRun;
    });
  }, [machines, user?.id]);

  const hero = myDesktops[0] || null;
  const others = myDesktops.slice(1);

  const firstSpiceDesktop = useMemo(() => {
    return (
      myDesktops.find((d) => {
        if (d?.goldenImageBuildId) return false;
        const meta = statusMeta(d);
        const graphic =
          typeof d?.configuration?.graphic === 'string' ? d.configuration.graphic : null;
        return meta.isRunning && getDisplayProtocol(graphic) === DISPLAY_PROTOCOLS.SPICE;
      }) || null
    );
  }, [myDesktops]);

  const firstInfiniGpuDesktop = useMemo(() => {
    return (
      myDesktops.find((d) => {
        if (d?.goldenImageBuildId) return false;
        const meta = statusMeta(d);
        const graphic =
          typeof d?.configuration?.graphic === 'string' ? d.configuration.graphic : null;
        return meta.isRunning && getDisplayProtocol(graphic) === DISPLAY_PROTOCOLS.INFINIGPU;
      }) || null
    );
  }, [myDesktops]);

  const [pools, setPools] = useState([]);
  const [poolsLoading, setPoolsLoading] = useState(true);
  const [poolsError, setPoolsError] = useState(null);
  const [connectingPoolId, setConnectingPoolId] = useState(null);
  const [connectingDesktopId, setConnectingDesktopId] = useState(null);
  const [powerBusyId, setPowerBusyId] = useState(null);
  const [savingUndoId, setSavingUndoId] = useState(null);
  const [stopConfirmDesktop, setStopConfirmDesktop] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);

  const [peripherals, setPeripherals] = useState({
    usb: true,
    mic: true,
    folder: true,
  });

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PERIPHERALS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setPeripherals((prev) => ({ ...prev, ...parsed }));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const togglePeripheral = (key, label) => {
    setPeripherals((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(PERIPHERALS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      toast.success(
        `${label} ${next[key] ? 'enabled' : 'muted'} for your next connection`,
      );
      return next;
    });
  };

  const [powerOnMachine] = usePowerOnMachineMutation();
  const [powerOffMachine] = usePowerOffMachineMutation();
  const [restartMachine] = useRestartMachineMutation();
  const [suspendMachine] = useSuspendMutation();
  const [createSnapshot] = useCreateSnapshotMutation();

  const anyPoolConnecting = connectingPoolId !== null;
  const canSaveCheckpoint = can('snapshot:create') || can('vm:edit');

  const abortedRef = useRef(false);
  useEffect(() => {
    abortedRef.current = false;
    return () => {
      abortedRef.current = true;
    };
  }, []);

  const fetchPools = useCallback(async () => {
    setPoolsLoading(true);
    setPoolsError(null);
    try {
      const { data } = await client.query({
        query: POOLS_QUERY,
        fetchPolicy: 'network-only',
      });
      setPools(data?.pools ?? []);
    } catch (err) {
      setPoolsError(extractErrorMsg(err, 'Could not load desktop pools.'));
      setPools([]);
    } finally {
      setPoolsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPools();
  }, [fetchPools]);

  const handleRefresh = useCallback(() => {
    refresh();
    fetchPools();
  }, [refresh, fetchPools]);

  const handleConnectDesktop = useCallback(
    async (desktop) => {
      const graphic =
        typeof desktop?.configuration?.graphic === 'string'
          ? desktop.configuration.graphic
          : null;
      if (!isSupportedGraphicUrl(graphic) || connectingDesktopId) return;
      setConnectingDesktopId(desktop.id);
      try {
        await openConsole(desktop, graphic);
      } finally {
        setConnectingDesktopId(null);
      }
    },
    [openConsole, connectingDesktopId],
  );

  const handlePowerAction = useCallback(
    async (desktop, action) => {
      if (!desktop?.id || powerBusyId) return;
      if (action === 'stop') {
        setStopConfirmDesktop(desktop);
        return;
      }
      setPowerBusyId(desktop.id);
      try {
        if (action === 'start') {
          const { data } = await powerOnMachine({ variables: { id: desktop.id } });
          const errMsg = getPowerActionError('start', data);
          if (errMsg) {
            toast.error(`Couldn't start ${desktop.name}`, { description: errMsg });
            return;
          }
          toast.success(`Starting ${desktop.name}…`);
        } else if (action === 'pause') {
          const { data } = await suspendMachine({ variables: { id: desktop.id } });
          if (data?.suspend?.success === false) {
            toast.error(`Couldn't pause ${desktop.name}`, {
              description: data.suspend.message || 'Pause request failed.',
            });
            return;
          }
          toast.success(`Pausing ${desktop.name}…`);
        } else if (action === 'reboot') {
          const { data } = await restartMachine({ variables: { id: desktop.id } });
          if (data?.restartMachine?.success === false) {
            toast.error(`Couldn't restart ${desktop.name}`, {
              description: data.restartMachine.message || 'Restart request failed.',
            });
            return;
          }
          toast.success(`Restarting ${desktop.name}…`);
        }
        refresh();
      } catch (err) {
        toast.error(`Power action failed for ${desktop.name}`, {
          description: extractErrorMsg(err),
        });
      } finally {
        setPowerBusyId(null);
      }
    },
    [powerBusyId, powerOnMachine, suspendMachine, restartMachine, refresh, setStopConfirmDesktop],
  );

  const confirmStopDesktop = useCallback(async () => {
    if (!stopConfirmDesktop) return;
    const target = stopConfirmDesktop;
    setPowerBusyId(target.id);
    try {
      const { data } = await powerOffMachine({ variables: { id: target.id } });
      const errMsg = getPowerActionError('stop', data);
      if (errMsg) {
        toast.error(`Couldn't shut down ${target.name}`, { description: errMsg });
        return;
      }
      toast.success(`Shutting down ${target.name}…`);
      setStopConfirmDesktop(null);
      refresh();
    } catch (err) {
      toast.error(`Couldn't shut down ${target.name}`, {
        description: extractErrorMsg(err),
      });
    } finally {
      setPowerBusyId(null);
    }
  }, [stopConfirmDesktop, powerOffMachine, refresh, setStopConfirmDesktop]);

  const handleSaveUndoPoint = useCallback(
    async (desktop) => {
      if (!desktop?.id || savingUndoId) return;
      setSavingUndoId(desktop.id);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 16);
      try {
        const { data } = await createSnapshot({
          variables: {
            input: {
              machineId: desktop.id,
              name: `undo-${stamp}`,
              description: 'Quick Undo Point saved from Workspace',
            },
          },
        });
        const res = data?.createSnapshot;
        if (res && res.success === false) {
          toast.error('Could not save Undo Point', {
            description: res.message || 'Snapshot creation did not complete.',
          });
          return;
        }
        toast.success(`Saved Quick Undo Point for ${desktop.name}`);
      } catch (err) {
        toast.error('Could not save Undo Point', {
          description: extractErrorMsg(err, 'Unable to save checkpoint right now.'),
        });
      } finally {
        setSavingUndoId(null);
      }
    },
    [createSnapshot, savingUndoId],
  );

  const handlePoolConnect = useCallback(
    async (pool) => {
      setConnectingPoolId(pool.id);
      try {
        const { data } = await client.mutate({
          mutation: CONNECT_POOL,
          variables: { poolId: pool.id },
        });
        const machineId = data?.connectToPool;
        if (!machineId) throw new Error('No desktop returned from pool');

        const deadline = Date.now() + 60_000;
        let launched = false;
        while (Date.now() < deadline) {
          if (abortedRef.current) return;
          const { data: mdata } = await client.query({
            query: MACHINE_QUERY,
            variables: { id: machineId },
            fetchPolicy: 'network-only',
          });
          const m = mdata?.machine;
          const graphic =
            typeof m?.configuration?.graphic === 'string'
              ? m.configuration.graphic
              : null;
          if (isSupportedGraphicUrl(graphic)) {
            if (abortedRef.current) return;
            await openConsole(m, graphic);
            launched = true;
            break;
          }
          await new Promise((r) => setTimeout(r, 2500));
        }
        if (abortedRef.current) return;
        if (!launched) {
          toast('Desktop is still starting', {
            description:
              'It is taking longer than usual. Once it shows as Running, click Connect on its card.',
          });
        }
        refresh();
        fetchPools();
      } catch (err) {
        if (abortedRef.current) return;
        toast.error('Could not connect', {
          description: extractErrorMsg(err),
        });
      } finally {
        if (!abortedRef.current) setConnectingPoolId(null);
      }
    },
    [refresh, fetchPools, openConsole],
  );

  const heroMeta = hero ? statusMeta(hero) : null;
  const heroGraphic =
    typeof hero?.configuration?.graphic === 'string'
      ? hero.configuration.graphic
      : null;
  const heroCanConnect =
    Boolean(heroMeta?.isRunning) &&
    isSupportedGraphicUrl(heroGraphic) &&
    !hero?.goldenImageBuildId;
  const heroIsInfiniGpu =
    getDisplayProtocol(heroGraphic) === DISPLAY_PROTOCOLS.INFINIGPU;

  return (
    <Page size="xl" gap="lg">
      <div className="space-y-6">
        {/* Clean Welcome Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-fg m-0">Workspace</h1>
            <p className="text-sm text-fg-muted mt-0.5 mb-0">
              {user?.firstName
                ? `Welcome back, ${user.firstName}. Your assigned workstations are ready below.`
                : 'Your assigned desktops and available pools.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              icon={<HelpCircle size={14} />}
              onClick={() => setHelpOpen(true)}
            >
              Connection help
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={handleRefresh}
              disabled={isLoading || poolsLoading}
            >
              Refresh
            </Button>
          </div>
        </div>

        {error ? (
          <Alert
            tone="danger"
            icon={<AlertCircle size={14} />}
            title="Couldn't load your desktops"
            actions={
              <Button size="sm" icon={<RefreshCw size={14} />} onClick={refresh}>
                Retry
              </Button>
            }
          >
            {extractErrorMsg(error)}
          </Alert>
        ) : null}

        {poolsError ? (
          <Alert
            tone="danger"
            icon={<AlertCircle size={14} />}
            title="Couldn't load desktop pools"
            actions={
              <Button
                size="sm"
                icon={<RefreshCw size={14} />}
                onClick={fetchPools}
                disabled={poolsLoading}
              >
                Retry
              </Button>
            }
          >
            {poolsError}
          </Alert>
        ) : null}

        {(isLoading || poolsLoading) && myDesktops.length === 0 && pools.length === 0 ? (
          <div className="studio-card p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5"><Skeleton height={220} /></div>
            <div className="lg:col-span-7 space-y-3">
              <Skeleton height={32} />
              <Skeleton height={24} />
              <Skeleton height={44} />
            </div>
          </div>
        ) : !error && !poolsError && myDesktops.length === 0 && pools.length === 0 ? (
          <div className="studio-card p-12">
            <EmptyState
              icon={<Monitor size={26} />}
              title="No desktops assigned to you yet"
              description="Once your team assigns a workstation or desktop pool to you, it will appear here ready to launch in one click."
            />
          </div>
        ) : (
          <div className="space-y-7">
            {/* Primary Workstation Hero */}
            {hero && heroMeta ? (
              <section className="studio-card p-6 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-5">
                  <DesktopMonitorPreview
                    desktop={hero}
                    livePreview
                    onConnect={heroCanConnect ? () => handleConnectDesktop(hero) : undefined}
                    onPower={
                      hero.goldenImageBuildId
                        ? undefined
                        : (act) => handlePowerAction(hero, act)
                    }
                  />
                </div>

                <div className="lg:col-span-7 space-y-5">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-accent">
                        Primary Workstation
                      </span>
                      <StatusChip status={heroMeta.chip} label={heroMeta.label} size="xs" />
                      {hero.department?.name ? (
                        <Badge tone="neutral">{hero.department.name}</Badge>
                      ) : null}
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-fg m-0">
                      {hero.name}
                    </h2>
                    <p className="text-sm text-fg-muted m-0">
                      {[
                        formatOsLabel(hero),
                        hero.cpuCores ? `${hero.cpuCores} vCPU` : null,
                        hero.ramGB ? `${hero.ramGB} GB RAM` : null,
                        hero.localIP ? hero.localIP : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>

                  {/* Interactive Peripherals Bar */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => togglePeripheral('usb', 'USB Peripherals')}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                        peripherals.usb
                          ? 'border-accent/40 bg-accent/10 text-accent'
                          : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg'
                      }`}
                    >
                      <Usb size={13} /> USB Devices {peripherals.usb ? 'On' : 'Off'}
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePeripheral('mic', 'Microphone')}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                        peripherals.mic
                          ? 'border-accent/40 bg-accent/10 text-accent'
                          : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg'
                      }`}
                    >
                      <Mic size={13} /> Microphone {peripherals.mic ? 'Live' : 'Muted'}
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePeripheral('folder', 'Shared Folder')}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all ${
                        peripherals.folder
                          ? 'border-accent/40 bg-accent/10 text-accent'
                          : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg'
                      }`}
                    >
                      <FolderOpen size={13} /> Drag &amp; Drop Share{' '}
                      {peripherals.folder ? 'Ready' : 'Off'}
                    </button>
                  </div>

                  {/* Primary Launch & Power Bar */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    {heroMeta.isRunning ? (
                      <Button
                        variant="primary"
                        size="md"
                        icon={<MonitorPlay size={16} />}
                        disabled={!heroCanConnect || anyPoolConnecting}
                        loading={connectingDesktopId === hero.id}
                        onClick={() => handleConnectDesktop(hero)}
                      >
                        {heroIsInfiniGpu ? 'Connect with InfiniGPU' : 'Connect'}
                      </Button>
                    ) : heroMeta.isTransitioning ? (
                      <Button
                        variant="secondary"
                        size="md"
                        loading
                        disabled
                      >
                        {heroMeta.label}
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="md"
                        icon={<Play size={15} />}
                        disabled={Boolean(hero.goldenImageBuildId) || powerBusyId === hero.id}
                        loading={powerBusyId === hero.id}
                        onClick={() => handlePowerAction(hero, 'start')}
                      >
                        Start Workstation
                      </Button>
                    )}

                    {canSaveCheckpoint ? (
                      <Button
                        variant="secondary"
                        size="md"
                        icon={<History size={14} />}
                        disabled={Boolean(hero.goldenImageBuildId) || savingUndoId === hero.id}
                        loading={savingUndoId === hero.id}
                        onClick={() => handleSaveUndoPoint(hero)}
                      >
                        Save Undo Point
                      </Button>
                    ) : null}

                    <Button
                      variant="ghost"
                      size="md"
                      icon={<Download size={14} />}
                      onClick={() => setHelpOpen(true)}
                    >
                      1-Click App
                    </Button>

                    {heroMeta.isRunning && !hero.goldenImageBuildId ? (
                      <div className="flex items-center gap-1 ml-auto">
                        <Tooltip content="Restart workstation">
                          <span>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={<RotateCw size={14} />}
                              disabled={powerBusyId === hero.id}
                              onClick={() => handlePowerAction(hero, 'reboot')}
                            />
                          </span>
                        </Tooltip>
                        <Tooltip content="Shut down workstation">
                          <span>
                            <Button
                              variant="ghost"
                              size="sm"
                              icon={<Square size={13} />}
                              disabled={powerBusyId === hero.id}
                              onClick={() => handlePowerAction(hero, 'stop')}
                            />
                          </span>
                        </Tooltip>
                      </div>
                    ) : null}
                  </div>
                </div>
              </section>
            ) : null}

            {/* Other Assigned Desktops */}
            {others.length > 0 ? (
              <section className="space-y-3.5">
                <h2 className="text-base font-bold tracking-tight text-fg m-0">
                  Other Assigned Desktops
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {others.map((d) => {
                    const meta = statusMeta(d);
                    const graphic =
                      typeof d?.configuration?.graphic === 'string'
                        ? d.configuration.graphic
                        : null;
                    const canConn =
                      meta.isRunning &&
                      isSupportedGraphicUrl(graphic) &&
                      !d.goldenImageBuildId;

                    return (
                      <div
                        key={d.id}
                        className="studio-card studio-card-hover p-4 flex flex-col sm:flex-row gap-4 items-center"
                      >
                        <div className="w-full sm:w-44 shrink-0">
                          <DesktopMonitorPreview
                            desktop={d}
                            compact
                            livePreview
                            onConnect={canConn ? () => handleConnectDesktop(d) : undefined}
                            onPower={
                              d.goldenImageBuildId
                                ? undefined
                                : (act) => handlePowerAction(d, act)
                            }
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-2.5 w-full">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-fg truncate">
                                {d.name}
                              </span>
                              <StatusChip status={meta.chip} label={meta.label} size="xs" />
                            </div>
                            <div className="text-xs text-fg-muted mt-0.5 truncate">
                              {[
                                formatOsLabel(d),
                                d.department?.name,
                                d.cpuCores ? `${d.cpuCores}c` : null,
                                d.ramGB ? `${d.ramGB} GB` : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {meta.isRunning ? (
                              <Button
                                variant="primary"
                                size="sm"
                                icon={<MonitorPlay size={13} />}
                                disabled={!canConn || anyPoolConnecting}
                                loading={connectingDesktopId === d.id}
                                onClick={() => handleConnectDesktop(d)}
                              >
                                Connect
                              </Button>
                            ) : meta.isTransitioning ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                loading
                                disabled
                              >
                                {meta.label}
                              </Button>
                            ) : (
                              <Button
                                variant="primary"
                                size="sm"
                                icon={<Play size={13} />}
                                disabled={Boolean(d.goldenImageBuildId) || powerBusyId === d.id}
                                loading={powerBusyId === d.id}
                                onClick={() => handlePowerAction(d, 'start')}
                              >
                                Start
                              </Button>
                            )}
                            <Tooltip content={meta.isRunning ? 'Restart' : 'Desktop must be running'}>
                              <span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Restart ${d.name}`}
                                  icon={<RotateCw size={13} />}
                                  disabled={!meta.isRunning || powerBusyId === d.id}
                                  onClick={() => handlePowerAction(d, 'reboot')}
                                />
                              </span>
                            </Tooltip>
                            <Tooltip
                              content={
                                meta.isOff
                                  ? 'Already stopped'
                                  : meta.isTransitioning
                                    ? 'Desktop is busy'
                                    : 'Shut down'
                              }
                            >
                              <span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  aria-label={`Shut down ${d.name}`}
                                  icon={<Square size={12} />}
                                  disabled={
                                    meta.isOff ||
                                    meta.isTransitioning ||
                                    Boolean(d.goldenImageBuildId) ||
                                    powerBusyId === d.id
                                  }
                                  onClick={() => handlePowerAction(d, 'stop')}
                                />
                              </span>
                            </Tooltip>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Available Pools */}
            {pools.length > 0 ? (
              <section className="space-y-3.5">
                <h2 className="text-base font-bold tracking-tight text-fg m-0">
                  Available Desktop Pools
                </h2>
                <ResponsiveGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
                  {pools.map((p) => (
                    <PoolTile
                      key={p.id}
                      pool={p}
                      onConnect={handlePoolConnect}
                      connecting={connectingPoolId === p.id}
                      busy={anyPoolConnecting}
                    />
                  ))}
                </ResponsiveGrid>
              </section>
            ) : null}
          </div>
        )}
      </div>

      {/* Shut down confirmation dialog */}
      <Dialog
        open={Boolean(stopConfirmDesktop)}
        onClose={() => {
          if (!powerBusyId) setStopConfirmDesktop(null);
        }}
        size="sm"
      >
        <DialogTitle>
          Shut down {stopConfirmDesktop ? `"${stopConfirmDesktop.name}"` : 'desktop'}?
        </DialogTitle>
        <DialogDescription>
          Any unsaved work in open applications may be lost when the desktop powers off.
        </DialogDescription>
        <DialogBody>
          <p className="text-xs text-fg-muted m-0">
            You can start your workstation back up at any time from Workspace.
          </p>
        </DialogBody>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            size="sm"
            disabled={Boolean(powerBusyId)}
            onClick={() => setStopConfirmDesktop(null)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            loading={Boolean(powerBusyId)}
            onClick={confirmStopDesktop}
          >
            Shut down desktop
          </Button>
        </DialogButtons>
      </Dialog>

      <ConnectHelpDialog
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        machineId={firstInfiniGpuDesktop?.id}
        infinigpuMachineName={firstInfiniGpuDesktop?.name}
        machineName={firstSpiceDesktop?.name}
        onDownloadVv={
          firstSpiceDesktop
            ? () => openConsole(firstSpiceDesktop, firstSpiceDesktop.configuration.graphic)
            : undefined
        }
      />
    </Page>
  );
}
