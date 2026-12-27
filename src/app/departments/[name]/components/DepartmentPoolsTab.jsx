'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { useMutation, useQuery } from '@apollo/client/react';
import { Layers, Pause, Play, Plus, Settings2, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  EmptyState,
  ResponsiveGrid,
  Skeleton,
  Tooltip,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { OsIcon } from '@/components/common/OsIcon';
import { StatusChip } from '@/components/common/StatusChip';
import { StudioModal } from '@/components/common/StudioModal';
import { StudioSelect } from '@/components/common/StudioSelect';
import { useMachineTemplatesQuery } from '@/gql/hooks';
import {
  CREATE_POOL,
  DELETE_POOL,
  DRAIN_POOL,
  POOLS_QUERY,
  SCALE_POOL,
  UNDRAIN_POOL,
} from '@/app/pools/_components/pools-gql';
import { computePoolSlots, isPersistentPool, typeLabel } from '@/app/pools/_components/pool-helpers';

const DepartmentPoolsTab = ({ department }) => {
  const router = useRouter();
  const vms = useSelector((s) => s.vms?.items ?? []);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    name: '',
    templateId: '',
    type: 'NON_PERSISTENT',
    sizeMin: 1,
    sizeMax: 5,
    idleTimeoutMinutes: 30,
  });
  const [busyPoolId, setBusyPoolId] = useState(null);

  const { data, loading, refetch } = useQuery(POOLS_QUERY, {
    fetchPolicy: 'cache-and-network',
  });
  const { data: tplData } = useMachineTemplatesQuery();

  const [createPool, { loading: creating }] = useMutation(CREATE_POOL);
  const [scalePool] = useMutation(SCALE_POOL);
  const [drainPool] = useMutation(DRAIN_POOL);
  const [undrainPool] = useMutation(UNDRAIN_POOL);
  const [deletePool, { loading: deleting }] = useMutation(DELETE_POOL);

  const pools = useMemo(
    () => (data?.pools || []).filter((p) => p.departmentId === department?.id),
    [data?.pools, department?.id],
  );

  const templates = useMemo(
    () => tplData?.machineTemplates || [],
    [tplData?.machineTemplates],
  );
  const templateById = useMemo(
    () => Object.fromEntries(templates.map((t) => [t.id, t])),
    [templates],
  );

  const handleCreate = async () => {
    if (!form.name.trim() || !form.templateId) {
      toast.error('Pool name and blueprint are required');
      return;
    }
    try {
      const res = await createPool({
        variables: {
          input: {
            name: form.name.trim(),
            templateId: form.templateId,
            departmentId: department.id,
            type: form.type,
            sizeMin: Number(form.sizeMin),
            sizeMax: Number(form.sizeMax),
            idleTimeoutMinutes: Number(form.idleTimeoutMinutes) || undefined,
            resetOnLogoff: true,
          },
        },
      });
      const r = res.data?.createPool;
      if (r?.success) {
        toast.success(`Pool "${form.name}" created`);
        setCreateOpen(false);
        setForm({
          name: '',
          templateId: '',
          type: 'NON_PERSISTENT',
          sizeMin: 1,
          sizeMax: 5,
          idleTimeoutMinutes: 30,
        });
        refetch();
      } else {
        toast.error(r?.error || 'Could not create pool');
      }
    } catch (err) {
      toast.error(err?.message || 'Could not create pool');
    }
  };

  const handleScale = async (pool, delta) => {
    const target = Math.max(0, Math.min(pool.sizeMax, pool.currentSize + delta));
    if (target === pool.currentSize) return;
    setBusyPoolId(pool.id);
    try {
      const res = await scalePool({ variables: { id: pool.id, targetSize: target } });
      if (res.data?.scalePool?.success) {
        toast.success(`Scaled "${pool.name}" to ${target} desktop(s)`);
        refetch();
      } else {
        toast.error(res.data?.scalePool?.error || 'Scale failed');
      }
    } catch (err) {
      toast.error(err?.message || 'Scale failed');
    } finally {
      setBusyPoolId(null);
    }
  };

  const handleToggleDrain = async (pool) => {
    setBusyPoolId(pool.id);
    try {
      if (pool.draining) {
        const res = await undrainPool({ variables: { id: pool.id } });
        if (res.data?.undrainPool?.success === false) {
          throw new Error(res.data.undrainPool.error || 'Could not resume pool');
        }
        toast.success(`Pool "${pool.name}" resumed`);
      } else {
        const res = await drainPool({ variables: { id: pool.id } });
        if (res.data?.drainPool?.success === false) {
          throw new Error(res.data.drainPool.error || 'Could not pause pool');
        }
        toast.info(`Pool "${pool.name}" paused (no new sessions)`);
      }
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not update pool state');
    } finally {
      setBusyPoolId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyPoolId(deleteTarget.id);
    try {
      const res = await deletePool({ variables: { id: deleteTarget.id } });
      if (res.data?.deletePool === false) {
        throw new Error('Could not delete pool');
      }
      toast.success(`Pool "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not delete pool');
    } finally {
      setBusyPoolId(null);
    }
  };

  if (loading && !data) {
    return (
      <ResponsiveGrid columns={{ base: 1, md: 2 }} gap={4}>
        <Skeleton height={180} />
        <Skeleton height={180} />
      </ResponsiveGrid>
    );
  }

  return (
    <div className="space-y-4">
      <div className="studio-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
            <Layers size={17} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-fg">Desktop Pools</h2>
            <p className="text-xs text-fg-muted mt-0.5">
              Ready-to-claim workstations that scale automatically and sleep when idle.
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="primary"
          icon={<Plus size={14} />}
          onClick={() => setCreateOpen(true)}
        >
          New Pool
        </Button>
      </div>

      {pools.length === 0 ? (
        <div className="studio-card p-10">
          <EmptyState
            variant="dashed"
            icon={<Layers size={18} />}
            title="No pools in this department yet"
            description="Create a pool from a Blueprint so team members log in without waiting."
            actions={
              <Button
                size="sm"
                variant="primary"
                icon={<Plus size={14} />}
                onClick={() => setCreateOpen(true)}
              >
                New Pool
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pools.map((pool) => {
            const tpl = templateById[pool.templateId];
            const { assigned, ready, totalActive } = computePoolSlots(pool, vms);
            const canRemove = ready > 0 && pool.currentSize > 0 && busyPoolId !== pool.id;
            const canAdd = !pool.draining && pool.currentSize < pool.sizeMax && busyPoolId !== pool.id;
            const visibleSlots = Math.min(pool.sizeMax, 36);
            const extraSlots = Math.max(0, pool.sizeMax - visibleSlots);

            return (
              <div
                key={pool.id}
                onClick={() => router.push(`/pools/${pool.id}`)}
                className="studio-card studio-card-hover p-5 flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-lg border border-border-subtle bg-surface-1 flex items-center justify-center shrink-0">
                        <OsIcon os={tpl?.os || 'ubuntu'} size={22} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-fg truncate">{pool.name}</h3>
                        <div className="text-xs text-fg-muted truncate mt-0.5">
                          {tpl?.name || pool.templateId}
                        </div>
                      </div>
                    </div>
                    <Badge tone={isPersistentPool(pool.type) ? 'info' : 'neutral'}>
                      {typeLabel(pool.type)}
                    </Badge>
                  </div>

                  {/* Visual Slot Grid */}
                  <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-3.5 space-y-2.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-fg-muted">
                        <strong className="text-accent">{assigned}</strong> in use ·{' '}
                        <strong className="text-success">{ready}</strong> ready
                      </span>
                      <span className="font-mono text-fg-subtle">
                        {totalActive}/{pool.sizeMax}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {Array.from({ length: visibleSlots }).map((_, idx) => {
                        const cls =
                          idx < assigned
                            ? 'bg-accent border-accent'
                            : idx < totalActive
                              ? 'bg-emerald-500 border-emerald-500'
                              : 'bg-transparent border-border-default';
                        return (
                          <span key={idx} className={`h-3 w-3 rounded-[4px] border ${cls}`} />
                        );
                      })}
                      {extraSlots > 0 ? (
                        <span className="text-[10px] font-mono text-fg-subtle ml-1">
                          +{extraSlots}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center justify-between pt-3 border-t border-border-subtle gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2">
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
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Settings2 size={13} />}
                      onClick={() => router.push(`/pools/${pool.id}`)}
                    >
                      Configure
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={pool.draining ? <Play size={13} /> : <Pause size={13} />}
                      disabled={busyPoolId === pool.id}
                      onClick={() => handleToggleDrain(pool)}
                    >
                      {pool.draining ? 'Resume' : 'Pause'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 size={13} />}
                      aria-label={`Delete ${pool.name}`}
                      disabled={busyPoolId === pool.id}
                      onClick={() => setDeleteTarget(pool)}
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Tooltip
                      content={
                        canRemove
                          ? 'Remove 1 unused ready desktop'
                          : 'No unused ready desktops left — assigned sessions cannot be removed'
                      }
                    >
                      <span className="inline-flex">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={!canRemove}
                          onClick={() => handleScale(pool, -1)}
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
                            ? 'Pool is paused — resume before scaling up'
                            : `Pool reached max capacity (${pool.sizeMax})`
                      }
                    >
                      <span className="inline-flex">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={!canAdd}
                          onClick={() => handleScale(pool, 1)}
                        >
                          +1
                        </Button>
                      </span>
                    </Tooltip>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <StudioModal
        open={createOpen}
        onClose={() => !creating && setCreateOpen(false)}
        title="New Department Pool"
        description={`Define a pool of ready desktops in ${department?.name} backed by a blueprint.`}
        size="md"
        footer={
          <>
            <Button variant="secondary" size="sm" disabled={creating} onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" loading={creating} onClick={handleCreate}>
              Create Pool
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">Pool Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Ubuntu Dev Workstations"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">Blueprint</label>
              <StudioSelect
                size="sm"
                value={form.templateId}
                onChange={(v) => setForm((f) => ({ ...f, templateId: v }))}
                placeholder="Select a blueprint…"
                searchable
                ariaLabel="Blueprint"
                options={templates.map((t) => ({
                  value: t.id,
                  label: t.name,
                  subtitle: [t.os, t.cores ? `${t.cores}c` : null, t.ram ? `${t.ram} GB` : null]
                    .filter(Boolean)
                    .join(' · '),
                  icon: <Layers size={13} />,
                }))}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">Persistence</label>
              <StudioSelect
                size="sm"
                value={form.type}
                onChange={(v) => setForm((f) => ({ ...f, type: v }))}
                ariaLabel="Pool persistence"
                options={[
                  { value: 'NON_PERSISTENT', label: 'Non-persistent', subtitle: 'Fresh desktop on sign-out' },
                  { value: 'PERSISTENT', label: 'Persistent', subtitle: 'Keeps user files & state' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">Min Ready</label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.sizeMin}
                onChange={(e) => setForm((f) => ({ ...f, sizeMin: Math.max(0, Number(e.target.value) || 0) }))}
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">Max Capacity</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.sizeMax}
                onChange={(e) => setForm((f) => ({ ...f, sizeMax: Math.max(1, Number(e.target.value) || 1) }))}
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">Idle Sleep (min)</label>
              <input
                type="number"
                min={5}
                max={1440}
                value={form.idleTimeoutMinutes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, idleTimeoutMinutes: Math.max(5, Number(e.target.value) || 30) }))
                }
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
          </div>
        </div>
      </StudioModal>

      <StudioModal
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={deleteTarget ? `Delete pool "${deleteTarget.name}"?` : 'Delete pool'}
        description={
          deleteTarget
            ? `This archives all ${deleteTarget.currentSize} desktop${deleteTarget.currentSize !== 1 ? 's' : ''} in "${deleteTarget.name}" and removes the pool.`
            : undefined
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" disabled={deleting} onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" loading={deleting} onClick={confirmDelete}>
              Delete Pool
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted">
          Active sessions on these desktops will be terminated. This action cannot be undone.
        </p>
      </StudioModal>
    </div>
  );
};

export default DepartmentPoolsTab;
