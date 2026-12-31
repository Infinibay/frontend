'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useSelector } from 'react-redux';
import {
  Page,
  Button,
  IconButton,
  ResponsiveStack,
} from '@infinibay/harbor';
import { Building2, Layers, Plus, RefreshCcw } from 'lucide-react';

import client from '@/apollo-client';
import { PageHeader } from '@/components/common/PageHeader';
import { StudioSelect } from '@/components/common/StudioSelect';
import { usePageHeader } from '@/hooks/usePageHeader';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { fetchVms } from '@/state/slices/vms';
import { fetchTemplates } from '@/state/slices/templates';
import { createDebugger } from '@/utils/debug';

import { POOLS_QUERY, SCALE_POOL, DELETE_POOL } from './_components/pools-gql';
import { computePoolSlots } from './_components/pool-helpers';
import { HELP_CONFIG } from './_components/help-config';
import { PoolsList } from './_components/pools-list';
import { PoolEditorModal } from './_components/pool-editor-modal';
import { DeletePoolDialog } from './_components/delete-pool-dialog';

const debug = createDebugger('frontend:pages:pools');

export default function PoolsListPage() {
  const router = useRouter();
  const [pools, setPools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingPool, setEditingPool] = useState(null);
  const [poolToDelete, setPoolToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [scalingPoolId, setScalingPoolId] = useState(null);
  const [deptFilter, setDeptFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const departments = useSelector((s) => s.departments?.items ?? []);
  const templates = useSelector((s) => s.templates?.items ?? []);

  const { isLoading: templatesLoading } = useEnsureData('templates', fetchTemplates, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 5 * 60 * 1000,
  });

  const deptNameById = useMemo(
    () => Object.fromEntries(departments.map((d) => [d.id, d.name])),
    [departments],
  );
  const templateById = useMemo(
    () => Object.fromEntries(templates.map((t) => [t.id, t])),
    [templates],
  );

  // Pull VM inventory so we can compute assigned (in use) vs unused ready counts per pool.
  const { data: vms, refresh: refreshVms } = useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 30 * 1000,
    transform: (data) => data.items || data || [],
  });

  const fetchPools = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const { data, error: gqlErr } = await client.query({
        query: POOLS_QUERY,
        fetchPolicy: 'network-only',
      });
      if (gqlErr) {
        if (silent) return;
        throw gqlErr;
      }
      if (silent && !data?.pools) return;
      setPools(data?.pools ?? []);
      setError(null);
    } catch (err) {
      debug.error('fetch', err);
      if (!silent) {
        setError(err);
        toast.error(`Failed to load pools: ${err.message}`);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPools();
  }, [fetchPools]);

  // Background refill spins desktops up/down, so refresh quietly on an interval.
  useEffect(() => {
    const interval = setInterval(() => fetchPools({ silent: true }), 20000);
    return () => clearInterval(interval);
  }, [fetchPools]);

  // Instant updates from realTimeReduxService pool events.
  useEffect(() => {
    const onPoolsChanged = () => fetchPools({ silent: true });
    window.addEventListener('infinibay:pools:changed', onPoolsChanged);
    return () => window.removeEventListener('infinibay:pools:changed', onPoolsChanged);
  }, [fetchPools]);

  const handleQuickScale = useCallback(
    async (pool, delta) => {
      const { ready, assigned } = computePoolSlots(pool, vms);
      if (delta < 0 && (ready <= 0 || pool.currentSize <= assigned)) {
        toast.warning('No unused ready desktops left — assigned sessions cannot be removed');
        return;
      }
      const nextTarget = Math.max(assigned, Math.min(pool.sizeMax, pool.currentSize + delta));
      if (nextTarget === pool.currentSize) return;

      setScalingPoolId(pool.id);
      try {
        const { data } = await client.mutate({
          mutation: SCALE_POOL,
          variables: { id: pool.id, targetSize: nextTarget },
        });
        const res = data?.scalePool;
        if (res && res.success === false) {
          throw new Error(res.error || 'Could not scale pool');
        }
        toast.success(
          delta > 0
            ? `Adding 1 ready desktop to "${pool.name}" (${nextTarget}/${pool.sizeMax})`
            : `Removing 1 unused ready desktop from "${pool.name}" (${nextTarget}/${pool.sizeMax})`,
        );
        await fetchPools({ silent: true });
        refreshVms();
      } catch (err) {
        toast.error(err?.message || 'Could not scale pool');
      } finally {
        setScalingPoolId(null);
      }
    },
    [vms, fetchPools, refreshVms],
  );

  const filteredPools = useMemo(
    () =>
      pools.filter((p) => {
        if (deptFilter !== 'all' && p.departmentId !== deptFilter) return false;
        if (typeFilter !== 'all' && String(p.type).toUpperCase() !== typeFilter) return false;
        return true;
      }),
    [pools, deptFilter, typeFilter],
  );

  const totalDesktops = useMemo(() => pools.reduce((n, p) => n + p.currentSize, 0), [pools]);
  const totalReady = useMemo(
    () => pools.reduce((n, p) => n + computePoolSlots(p, vms).ready, 0),
    [pools, vms],
  );

  const countText =
    pools.length === 0
      ? null
      : [
          `${pools.length} pool${pools.length !== 1 ? 's' : ''}`,
          `${totalDesktops} desktop${totalDesktops !== 1 ? 's' : ''}`,
          totalReady > 0 ? `${totalReady} ready` : null,
        ]
          .filter(Boolean)
          .join(' · ');

  // Omit `title` because <PageHeader> renders the page H1.
  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Desktop Pools', isCurrent: true },
      ],
      actions: [],
      helpConfig: HELP_CONFIG,
      helpTooltip: 'Desktop Pools help',
    },
    [],
  );

  const hasFilters = deptFilter !== 'all' || typeFilter !== 'all';

  const openCreate = () => {
    setEditingPool(null);
    setEditorOpen(true);
  };

  const openEdit = (pool) => {
    setEditingPool(pool);
    setEditorOpen(true);
  };

  const editingAssignedCount = useMemo(
    () => (editingPool ? computePoolSlots(editingPool, vms).assigned : 0),
    [editingPool, vms],
  );

  return (
    <Page>
      <ResponsiveStack direction="col" gap={4}>
        <PageHeader
          title="Desktop Pools"
          count={countText}
          description="Ready-to-claim workstations that scale automatically and sleep when idle."
          secondary={
            <IconButton
              size="sm"
              variant="ghost"
              label="Refresh"
              icon={<RefreshCcw size={14} />}
              onClick={() => {
                fetchPools();
                refreshVms();
              }}
              disabled={loading}
            />
          }
          primary={
            <Button
              size="sm"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={openCreate}
            >
              New Pool
            </Button>
          }
          filters={
            pools.length > 0 ? (
              <>
                <div className="w-full sm:w-[200px]">
                  <StudioSelect
                    size="sm"
                    ariaLabel="Filter by department"
                    value={deptFilter}
                    onChange={setDeptFilter}
                    options={[
                      { value: 'all', label: 'All departments', icon: <Building2 size={13} /> },
                      ...departments.map((d) => ({
                        value: d.id,
                        label: d.name,
                        icon: <Building2 size={13} />,
                      })),
                    ]}
                  />
                </div>
                <div className="w-full sm:w-[190px]">
                  <StudioSelect
                    size="sm"
                    ariaLabel="Filter by pool type"
                    value={typeFilter}
                    onChange={setTypeFilter}
                    options={[
                      { value: 'all', label: 'All types', icon: <Layers size={13} /> },
                      { value: 'PERSISTENT', label: 'Persistent' },
                      { value: 'NON_PERSISTENT', label: 'Non-persistent' },
                    ]}
                  />
                </div>
                {hasFilters ? (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setDeptFilter('all');
                      setTypeFilter('all');
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
              </>
            ) : null
          }
        />

        <PoolsList
          error={error}
          pools={pools}
          loading={loading}
          filteredPools={filteredPools}
          vms={vms || []}
          deptNameById={deptNameById}
          templateById={templateById}
          scalingPoolId={scalingPoolId}
          hasBlueprints={templatesLoading || templates.length > 0}
          onRetry={() => fetchPools()}
          onNew={openCreate}
          onCreateBlueprint={() => router.push('/blueprints')}
          onClearFilters={() => {
            setDeptFilter('all');
            setTypeFilter('all');
          }}
          onEdit={openEdit}
          onInspect={(pool) => router.push(`/pools/${pool.id}`)}
          onQuickScale={handleQuickScale}
        />
      </ResponsiveStack>

      <PoolEditorModal
        open={editorOpen}
        pool={editingPool}
        assignedCount={editingAssignedCount}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          fetchPools();
          refreshVms();
        }}
        onRequestDelete={(pool) => setPoolToDelete(pool)}
      />

      <DeletePoolDialog
        pool={poolToDelete}
        loading={deleting}
        onClose={() => setPoolToDelete(null)}
        onConfirm={async () => {
          const target = poolToDelete;
          if (!target) return;
          setDeleting(true);
          try {
            const { data } = await client.mutate({
              mutation: DELETE_POOL,
              variables: { id: target.id },
            });
            const first = data && Object.values(data)[0];
            if (
              first === false ||
              (first && typeof first === 'object' && first.success === false)
            ) {
              throw new Error((first && first.error) || 'Failed to delete pool');
            }
            toast.success(`Pool "${target.name}" deleted`);
            setPoolToDelete(null);
            fetchPools();
            refreshVms();
          } catch (err) {
            toast.error(err.message);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </Page>
  );
}
