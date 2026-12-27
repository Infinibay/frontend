'use client';

import { use, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { gql } from '@apollo/client';
import { toast } from 'sonner';
import { useDispatch, useSelector } from 'react-redux';
import {
  Page,
  Alert,
  Badge,
  Button,
  Checkbox,
  EmptyState,
  IconButton,
  Menu,
  MenuItem,
  ResponsiveStack,
  Skeleton,
  Spinner,
  Tabs,
  TabList,
  Tab,
  TabPanel,
  TextField,
  Tooltip,
} from '@infinibay/harbor';
import {
  ArrowLeft,
  RefreshCcw,
  Pause,
  Play,
  Power,
  PowerOff,
  ExternalLink,
  MoreHorizontal,
  Move3d,
  Settings2,
  Layers,
  Monitor,
  Save,
} from 'lucide-react';

import client from '@/apollo-client';
import { OsIcon } from '@/components/common/OsIcon';
import { StatusChip } from '@/components/common/StatusChip';
import { StudioModal } from '@/components/common/StudioModal';
import { usePageHeader } from '@/hooks/usePageHeader';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { fetchVms, playVm, pauseVm, stopVm } from '@/state/slices/vms';
import { fetchTemplates } from '@/state/slices/templates';
import { createDebugger } from '@/utils/debug';
import {
  IDLE_STATUSES,
  computePoolSlots,
  typeLabel,
  isPersistentPool,
} from '../_components/pool-helpers';
import {
  SCALE_POOL,
  DRAIN_POOL,
  UNDRAIN_POOL,
  UPDATE_POOL,
  POOL_FIELDS,
} from '../_components/pools-gql';

const debug = createDebugger('frontend:pages:pool-detail');

const GOLDEN_IMAGES_QUERY = gql`
  query PoolGoldenImages {
    goldenImages { id name version osType }
  }
`;

const POOL_QUERY = gql`
  query PoolDetail($id: ID!) {
    pool(id: $id) { ...PoolFields }
  }
  ${POOL_FIELDS}
`;

export default function PoolDetailPage({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const [pool, setPool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [goldenImages, setGoldenImages] = useState([]);

  const departments = useSelector((s) => s.departments?.items ?? []);
  const templates = useSelector((s) => s.templates?.items ?? []);

  useEnsureData('templates', fetchTemplates, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 5 * 60 * 1000,
  });

  const {
    data: vms,
    isLoading: vmsLoading,
    error: vmsError,
    hasData: hasVms,
    refresh: refreshVms,
  } = useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 30 * 1000,
    transform: (data) => data.items || data || [],
  });

  const deptName = departments.find((d) => d.id === pool?.departmentId)?.name;
  const templateObj = templates.find((t) => t.id === pool?.templateId);
  const templateName = templateObj?.name;
  const goldenImageName = pool?.goldenImageId
    ? goldenImages.find((g) => g.id === pool.goldenImageId)?.name
    : null;

  const fetchPool = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const { data, error: gqlErr } = await client.query({
        query: POOL_QUERY,
        variables: { id },
        fetchPolicy: 'network-only',
      });
      if (silent && (gqlErr || !data?.pool)) return;
      setPool(data?.pool ?? null);
      setError(null);
    } catch (err) {
      if (!silent) {
        setError(err);
        toast.error(`Failed to load pool: ${err.message}`);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [id]);

  const refresh = useCallback(() => {
    fetchPool();
    refreshVms();
  }, [fetchPool, refreshVms]);

  useEffect(() => {
    fetchPool();
  }, [fetchPool]);

  useEffect(() => {
    let cancelled = false;
    client
      .query({ query: GOLDEN_IMAGES_QUERY, fetchPolicy: 'cache-first' })
      .then(({ data }) => {
        if (!cancelled) setGoldenImages(data?.goldenImages ?? []);
      })
      .catch((err) => debug.warn('golden images load', err));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchPool({ silent: true });
      refreshVms();
    }, 15000);
    return () => clearInterval(interval);
  }, [fetchPool, refreshVms]);

  const poolMachines = useMemo(
    () => (vms || []).filter((v) => v.poolId === id && v.status !== 'archived'),
    [vms, id],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Desktop Pools', href: '/pools' },
        { label: pool?.name || 'Pool', isCurrent: true },
      ],
      actions: [],
    },
    [pool?.name],
  );

  const run = async (mutation, variables, msg) => {
    setBusy(true);
    try {
      const { data } = await client.mutate({ mutation, variables });
      const result = data && Object.values(data)[0];
      if (result && typeof result === 'object' && result.success === false) {
        throw new Error(result.error || 'mutation failed');
      }
      toast.success(msg);
      refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading && !pool) {
    return (
      <Page>
        <ResponsiveStack direction="row" gap={3} justify="center" align="center">
          <Spinner /> <span className="text-fg-muted text-sm">Loading pool…</span>
        </ResponsiveStack>
      </Page>
    );
  }

  if (error && !pool) {
    return (
      <Page>
        <Alert
          tone="danger"
          title="Couldn't load pool"
          actions={
            <ResponsiveStack direction="row" gap={2} align="center">
              <Button size="sm" icon={<RefreshCcw size={16} />} onClick={() => fetchPool()}>
                Retry
              </Button>
              <Button size="sm" variant="secondary" onClick={() => router.push('/pools')}>
                Back to pools
              </Button>
            </ResponsiveStack>
          }
        >
          {String(error?.message || error)}
        </Alert>
      </Page>
    );
  }

  if (!pool) {
    return (
      <Page>
        <Alert tone="danger" title="Pool not found">
          <Button size="sm" variant="secondary" onClick={() => router.push('/pools')}>
            Back to pools
          </Button>
        </Alert>
      </Page>
    );
  }

  const { assigned, ready, totalActive } = computePoolSlots(pool, vms);
  const canRemove = !busy && ready > 0 && pool.currentSize > 0;
  const canAdd = !busy && !pool.draining && pool.currentSize < pool.sizeMax;

  return (
    <Page>
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => router.push('/pools')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-fg-muted hover:text-fg transition-colors"
        >
          <ArrowLeft size={13} />
          <span>Back to Desktop Pools</span>
        </button>

        {/* Pool Hero Bar */}
        <div className="studio-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="h-12 w-12 rounded-xl border border-border-subtle bg-surface-1 flex items-center justify-center shrink-0">
              <OsIcon os={templateObj?.os || 'ubuntu'} size={26} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-fg truncate">{pool.name}</h1>
                <StatusChip
                  status={
                    pool.draining
                      ? 'degraded'
                      : pool.currentSize < pool.sizeMin
                        ? 'provisioning'
                        : 'online'
                  }
                  label={
                    pool.draining
                      ? 'Paused'
                      : pool.currentSize < pool.sizeMin
                        ? 'Scaling'
                        : 'Healthy'
                  }
                  size="xs"
                />
                <Badge tone={isPersistentPool(pool.type) ? 'info' : 'neutral'}>
                  {typeLabel(pool.type)}
                </Badge>
              </div>
              <div className="text-xs text-fg-muted flex flex-wrap items-center gap-2">
                <span>{deptName || pool.departmentId.slice(0, 8)}</span>
                <span>·</span>
                <span>{templateName || pool.templateId.slice(0, 8)}</span>
                <span>·</span>
                <span className="font-mono">
                  {assigned} in use · {ready} ready ({totalActive}/{pool.sizeMax})
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <IconButton
              size="sm"
              variant="ghost"
              label="Refresh"
              icon={<RefreshCcw size={14} />}
              onClick={refresh}
              disabled={loading}
            />
            <Tooltip
              content={
                canRemove
                  ? 'Remove 1 unused ready desktop'
                  : 'No unused ready desktops left — assigned sessions cannot be removed'
              }
            >
              <span className="inline-flex">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!canRemove}
                  onClick={() =>
                    run(
                      SCALE_POOL,
                      { id: pool.id, targetSize: Math.max(assigned, pool.currentSize - 1) },
                      'Removing 1 unused ready desktop',
                    )
                  }
                >
                  −1
                </Button>
              </span>
            </Tooltip>
            <Tooltip
              content={
                canAdd
                  ? 'Add 1 ready desktop to pool'
                  : pool.draining
                    ? 'Pool is paused — resume before adding desktops'
                    : `Pool reached max capacity (${pool.sizeMax})`
              }
            >
              <span className="inline-flex">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!canAdd}
                  onClick={() =>
                    run(
                      SCALE_POOL,
                      { id: pool.id, targetSize: Math.min(pool.sizeMax, pool.currentSize + 1) },
                      'Adding 1 ready desktop',
                    )
                  }
                >
                  +1
                </Button>
              </span>
            </Tooltip>
            <Button
              size="sm"
              variant={pool.draining ? 'primary' : 'secondary'}
              icon={pool.draining ? <Play size={14} /> : <Pause size={14} />}
              loading={busy}
              disabled={busy}
              onClick={() =>
                run(
                  pool.draining ? UNDRAIN_POOL : DRAIN_POOL,
                  { id: pool.id },
                  pool.draining ? 'Pool resumed' : 'Pool paused for new sessions',
                )
              }
            >
              {pool.draining ? 'Resume Pool' : 'Pause New Sessions'}
            </Button>
          </div>
        </div>

        <Tabs defaultValue="overview" variant="underline">
          <TabList>
            <Tab value="overview" icon={<Layers size={14} />}>
              Overview
            </Tab>
            <Tab value="desktops" icon={<Monitor size={14} />}>
              {hasVms ? `Desktops · ${poolMachines.length}` : 'Desktops'}
            </Tab>
            <Tab value="settings" icon={<Settings2 size={14} />}>
              Settings
            </Tab>
          </TabList>

          <TabPanel value="overview">
            <OverviewTab
              pool={pool}
              deptName={deptName}
              templateName={templateName}
              goldenImageName={goldenImageName}
              poolMachines={poolMachines}
              assigned={assigned}
              ready={ready}
              busy={busy}
              onScale={(t) => run(SCALE_POOL, { id: pool.id, targetSize: t }, 'Pool scaling')}
            />
          </TabPanel>

          <TabPanel value="desktops">
            <DesktopsTab
              machines={poolMachines}
              loading={vmsLoading && !hasVms}
              error={vmsError}
              onRetry={refreshVms}
              onRefresh={refresh}
            />
          </TabPanel>

          <TabPanel value="settings">
            <SettingsTab
              pool={pool}
              assigned={assigned}
              busy={busy}
              onSaved={(patch, msg) => run(UPDATE_POOL, { id: pool.id, input: patch }, msg)}
            />
          </TabPanel>
        </Tabs>
      </div>
    </Page>
  );
}

function OverviewTab({
  pool,
  deptName,
  templateName,
  goldenImageName,
  poolMachines,
  assigned,
  ready,
  busy,
  onScale,
}) {
  const [scaleInput, setScaleInput] = useState(String(pool.currentSize));
  const runningCount = poolMachines.filter((m) => m.status === 'running').length;
  const idleCount = poolMachines.filter((m) => IDLE_STATUSES.includes(m.status)).length;

  useEffect(() => {
    setScaleInput(String(pool.currentSize));
  }, [pool.currentSize]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Stat label="In Use" value={assigned} hint="Assigned sessions" />
        <Stat label="Ready" value={ready} hint={`Min ready ${pool.sizeMin}`} />
        <Stat label="Running" value={runningCount} hint={`${idleCount} idle/off`} />
        <Stat label="Capacity" value={`${pool.currentSize}/${pool.sizeMax}`} hint={typeLabel(pool.type)} mono />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="studio-card p-5 space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-fg-subtle mb-3">
            Configuration
          </h3>
          <KV label="Department" value={deptName ?? pool.departmentId.slice(0, 8)} />
          <KV label="Blueprint" value={templateName ?? pool.templateId.slice(0, 8)} />
          <KV
            label="Base image"
            value={
              goldenImageName ??
              (pool.goldenImageId ? `${pool.goldenImageId.slice(0, 8)}…` : 'Inherited from blueprint')
            }
            mono={!goldenImageName}
          />
          <KV
            label="Idle sleep"
            value={pool.idleTimeoutMinutes ? `${pool.idleTimeoutMinutes} min` : 'Never'}
          />
          <KV
            label="Reset on sign-out"
            value={
              isPersistentPool(pool.type)
                ? 'N/A (persistent)'
                : pool.resetOnLogoff
                  ? 'Yes'
                  : 'No'
            }
          />
        </div>

        <div className="studio-card p-5 space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-fg-subtle">
              Target Capacity
            </h3>
            <p className="text-xs text-fg-muted mt-1">
              Scale to a specific total desktop count (cannot scale below {assigned} active assigned session{assigned === 1 ? '' : 's'}).
            </p>
          </div>
          <div className="flex items-end gap-2">
            <TextField
              label="Target desktops"
              type="number"
              min={assigned}
              max={pool.sizeMax}
              value={scaleInput}
              onChange={(e) => setScaleInput(e.target.value)}
            />
            <Button
              size="sm"
              variant="primary"
              icon={<Move3d size={14} />}
              loading={busy}
              disabled={busy}
              onClick={() => {
                const n = parseInt(scaleInput, 10);
                if (!Number.isFinite(n) || n < assigned) {
                  return toast.error(`Target cannot be below ${assigned} assigned desktop(s)`);
                }
                if (n > pool.sizeMax) return toast.error(`Max capacity is ${pool.sizeMax}`);
                onScale(n);
              }}
            >
              Apply
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DesktopsTab({ machines, loading, error, onRetry, onRefresh }) {
  const router = useRouter();
  const dispatch = useDispatch();
  const [busyId, setBusyId] = useState(null);
  const [powerOffTarget, setPowerOffTarget] = useState(null);

  const openDesktop = useCallback(
    (m) => {
      const dept = m.department?.name || m.departmentId || '';
      router.push(`/departments/${encodeURIComponent(dept)}/desktops/${m.id}`);
    },
    [router],
  );

  const act = useCallback(
    async (m, thunk, msg) => {
      setBusyId(m.id);
      try {
        await dispatch(thunk({ id: m.id })).unwrap();
        toast.success(msg);
        onRefresh?.();
      } catch (err) {
        toast.error(typeof err === 'string' ? err : err?.message || 'Action failed');
      } finally {
        setBusyId(null);
      }
    },
    [dispatch, onRefresh],
  );

  let body;
  if (loading) {
    body = (
      <ResponsiveStack direction="col" gap={2}>
        <Skeleton height={44} />
        <Skeleton height={44} />
        <Skeleton height={44} />
      </ResponsiveStack>
    );
  } else if (error) {
    body = (
      <Alert
        tone="danger"
        title="Couldn't load desktops"
        actions={
          <Button size="sm" icon={<RefreshCcw size={16} />} onClick={onRetry}>
            Retry
          </Button>
        }
      >
        {String(error?.message || error)}
      </Alert>
    );
  } else if (machines.length === 0) {
    body = (
      <div className="studio-card p-10">
        <EmptyState
          icon={<Monitor size={18} />}
          title="No desktops in this pool yet"
          description="Desktops appear here as the pool spins them up to meet its minimum ready count."
        />
      </div>
    );
  } else {
    body = (
      <div className="studio-card overflow-x-auto">
        <table className="clean-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Desktop</th>
              <th>Assigned To</th>
              <th>IP Address</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {machines.map((r) => {
              const isRunning = r.status === 'running';
              const isBusy =
                busyId === r.id ||
                r.status === 'starting' ||
                r.status === 'rebuilding' ||
                r.status === 'moving';
              return (
                <tr key={r.id} onClick={() => openDesktop(r)} className="cursor-pointer">
                  <td>
                    <StatusChip
                      status={desktopChipStatus(r.status)}
                      label={r.status === 'rebuilding' ? 'Resetting' : undefined}
                      size="xs"
                    />
                  </td>
                  <td className="font-semibold text-fg">{r.name}</td>
                  <td className="text-fg-muted text-xs">
                    {r.user?.email ?? <span className="text-fg-subtle">Ready (unassigned)</span>}
                  </td>
                  <td className="font-mono text-xs text-fg-muted">{r.localIP || '—'}</td>
                  <td className="text-right" onClick={(e) => e.stopPropagation()}>
                    <Menu
                      trigger={
                        <IconButton
                          size="sm"
                          variant="ghost"
                          label="Desktop actions"
                          icon={<MoreHorizontal size={14} />}
                          disabled={isBusy}
                        />
                      }
                    >
                      <MenuItem icon={<ExternalLink size={14} />} onClick={() => openDesktop(r)}>
                        Open desktop
                      </MenuItem>
                      {isRunning ? (
                        <>
                          <MenuItem
                            icon={<Pause size={14} />}
                            onClick={() => act(r, pauseVm, 'Suspending desktop')}
                          >
                            Suspend
                          </MenuItem>
                          <MenuItem
                            icon={<PowerOff size={14} />}
                            danger
                            onClick={() => setPowerOffTarget(r)}
                          >
                            Force power off
                          </MenuItem>
                        </>
                      ) : (
                        <MenuItem
                          icon={<Power size={14} />}
                          onClick={() => act(r, playVm, 'Starting desktop')}
                        >
                          Start
                        </MenuItem>
                      )}
                    </Menu>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <>
      {body}
      <StudioModal
        open={!!powerOffTarget}
        onClose={() => setPowerOffTarget(null)}
        title={powerOffTarget ? `Force power off "${powerOffTarget.name}"?` : 'Force power off'}
        description={
          powerOffTarget?.user?.email
            ? `"${powerOffTarget.name}" is currently assigned to ${powerOffTarget.user.email}.`
            : 'Any active session will be terminated immediately and unsaved work will be lost.'
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setPowerOffTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={<PowerOff size={13} />}
              onClick={() => {
                const target = powerOffTarget;
                setPowerOffTarget(null);
                act(target, stopVm, 'Powering off desktop');
              }}
            >
              Force Power Off
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted">
          Hard power off ends the session immediately without graceful OS shutdown.
        </p>
      </StudioModal>
    </>
  );
}

function SettingsTab({ pool, assigned, busy, onSaved }) {
  const isPersistent = isPersistentPool(pool.type);
  const [name, setName] = useState(pool.name);
  const [sizeMin, setSizeMin] = useState(String(pool.sizeMin));
  const [sizeMax, setSizeMax] = useState(String(pool.sizeMax));
  const [idle, setIdle] = useState(pool.idleTimeoutMinutes ? String(pool.idleTimeoutMinutes) : '');
  const [resetOnLogoff, setResetOnLogoff] = useState(pool.resetOnLogoff);
  const [errors, setErrors] = useState({});

  const save = () => {
    const min = parseInt(sizeMin, 10);
    const max = parseInt(sizeMax, 10);
    const e = {};
    if (!name.trim()) e.name = 'Name is required';
    if (!Number.isFinite(min)) e.sizeMin = 'Enter a number';
    else if (min < 0) e.sizeMin = 'Cannot be negative';
    if (!Number.isFinite(max)) e.sizeMax = 'Enter a number';
    else if (max < Math.max(1, assigned)) e.sizeMax = `Must be at least ${Math.max(1, assigned)}`;
    if (Number.isFinite(min) && Number.isFinite(max) && min > max) {
      e.sizeMax = 'Min cannot exceed Max';
    }
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    onSaved(
      {
        name: name.trim(),
        sizeMin: min,
        sizeMax: max,
        idleTimeoutMinutes: idle ? parseInt(idle, 10) : null,
        resetOnLogoff,
      },
      'Pool updated',
    );
  };

  return (
    <div className="studio-card p-6 max-w-2xl space-y-4">
      <TextField
        label="Pool name"
        value={name}
        error={errors.name}
        onChange={(e) => {
          setName(e.target.value);
          setErrors((p) => (p.name ? { ...p, name: undefined } : p));
        }}
      />

      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Min ready"
          type="number"
          min={0}
          value={sizeMin}
          error={errors.sizeMin}
          onChange={(e) => {
            setSizeMin(e.target.value);
            setErrors((p) =>
              p.sizeMin || p.sizeMax ? { ...p, sizeMin: undefined, sizeMax: undefined } : p,
            );
          }}
        />

        <TextField
          label="Max capacity"
          type="number"
          min={Math.max(1, assigned)}
          value={sizeMax}
          error={errors.sizeMax}
          onChange={(e) => {
            setSizeMax(e.target.value);
            setErrors((p) =>
              p.sizeMin || p.sizeMax ? { ...p, sizeMin: undefined, sizeMax: undefined } : p,
            );
          }}
        />
      </div>

      <TextField
        label="Idle sleep timeout (minutes)"
        type="number"
        placeholder="Empty = never"
        value={idle}
        onChange={(e) => setIdle(e.target.value)}
      />

      <Checkbox
        label="Reset desktop on sign-out"
        description={
          isPersistent
            ? 'Ignored for persistent pools — each user keeps their own desktop and state across sessions.'
            : 'Delta disk is wiped on sign-out so every session starts from a clean base image.'
        }
        checked={isPersistent ? false : resetOnLogoff}
        disabled={isPersistent}
        onChange={(e) => setResetOnLogoff(!!e.target.checked)}
      />

      <div className="pt-2 flex justify-end">
        <Button variant="primary" size="sm" icon={<Save size={13} />} onClick={save} loading={busy} disabled={busy}>
          Save Changes
        </Button>
      </div>
    </div>
  );
}

function desktopChipStatus(status) {
  switch ((status || '').toLowerCase()) {
    case 'running':
      return 'online';
    case 'starting':
    case 'rebuilding':
    case 'provisioning':
      return 'provisioning';
    case 'paused':
    case 'suspended':
      return 'degraded';
    case 'moving':
      return 'moving';
    case 'error':
      return 'error';
    default:
      return 'offline';
  }
}

function Stat({ label, value, hint, mono }) {
  return (
    <div className="studio-card p-4 flex flex-col gap-0.5">
      <span className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">{label}</span>
      <span className={`text-2xl text-fg ${mono ? 'font-mono font-bold' : 'font-bold'}`}>{value}</span>
      {hint ? <span className="text-xs text-fg-muted">{hint}</span> : null}
    </div>
  );
}

function KV({ label, value, mono }) {
  return (
    <div className="flex items-center gap-4 py-2 border-b border-border-subtle last:border-b-0 text-xs">
      <span className="text-fg-muted w-36 shrink-0">{label}</span>
      <span className={`text-fg ${mono ? 'font-mono' : 'font-medium'} truncate`}>{value}</span>
    </div>
  );
}
