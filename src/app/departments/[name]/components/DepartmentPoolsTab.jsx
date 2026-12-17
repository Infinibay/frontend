'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import { Layers, Minus, Pause, Play, Plus, Trash2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  EmptyState,
  FormField,
  NumberField,
  ResponsiveGrid,
  ResponsiveStack,
  Select,
  Skeleton,
  TextField,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { useMachineTemplatesQuery } from '@/gql/hooks';
import {
  CREATE_POOL,
  DELETE_POOL,
  DRAIN_POOL,
  POOLS_QUERY,
  SCALE_POOL,
  UNDRAIN_POOL,
} from '@/app/pools/_components/pools-gql';

const DepartmentPoolsTab = ({ department }) => {
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    templateId: '',
    type: 'non-persistent',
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
  const [deletePool] = useMutation(DELETE_POOL);

  const pools = useMemo(
    () => (data?.pools || []).filter((p) => p.departmentId === department?.id),
    [data?.pools, department?.id],
  );

  const templates = tplData?.machineTemplates || [];
  const templateNameById = useMemo(
    () => Object.fromEntries(templates.map((t) => [t.id, t.name])),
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
          type: 'non-persistent',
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
        await undrainPool({ variables: { id: pool.id } });
        toast.success(`Pool "${pool.name}" resumed`);
      } else {
        await drainPool({ variables: { id: pool.id } });
        toast.info(`Pool "${pool.name}" draining (no new spawns)`);
      }
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not toggle drain');
    } finally {
      setBusyPoolId(null);
    }
  };

  const handleDelete = async (pool) => {
    setBusyPoolId(pool.id);
    try {
      await deletePool({ variables: { id: pool.id } });
      toast.success(`Pool "${pool.name}" deleted`);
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
        <Skeleton height={150} />
        <Skeleton height={150} />
      </ResponsiveGrid>
    );
  }

  return (
    <ResponsiveStack direction="col" gap={4}>
      <Card
        variant="default"
        spotlight={false}
        glow={false}
        leadingIcon={<Layers size={18} />}
        leadingIconTone="purple"
        title="Desktop Pools"
        description="Auto-scaled groups of identical desktops spawned from blueprints."
        footer={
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

      {pools.length === 0 ? (
        <EmptyState
          variant="dashed"
          icon={<Layers size={18} />}
          title="No pools in this department yet"
          description="Create a pool to spawn pre-configured workstations in 1 click."
          actions={
            <Button
              size="sm"
              variant="primary"
              icon={<Plus size={14} />}
              onClick={() => setCreateOpen(true)}
            >
              Create Pool
            </Button>
          }
        />
      ) : (
        <ResponsiveGrid columns={{ base: 1, md: 2 }} gap={4}>
          {pools.map((pool) => (
            <Card
              key={pool.id}
              variant="default"
              spotlight={false}
              glow={false}
              title={
                <ResponsiveStack direction="row" gap={2} align="center" wrap>
                  <span>{pool.name}</span>
                  <Badge tone={pool.draining ? 'warning' : 'success'}>
                    {pool.draining ? 'Draining' : 'Active'}
                  </Badge>
                  <Badge tone="neutral">{pool.type}</Badge>
                </ResponsiveStack>
              }
              description={`Blueprint: ${templateNameById[pool.templateId] || pool.templateId} · ${pool.currentSize} active (min ${pool.sizeMin}, max ${pool.sizeMax})`}
              footer={
                <ResponsiveStack direction="row" justify="between" align="center" wrap>
                  <ResponsiveStack direction="row" gap={1.5}>
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Plus size={13} />}
                      loading={busyPoolId === pool.id}
                      disabled={pool.draining || pool.currentSize >= pool.sizeMax}
                      onClick={() => handleScale(pool, 1)}
                    >
                      Spawn +1
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Minus size={13} />}
                      disabled={busyPoolId === pool.id || pool.currentSize <= 0}
                      onClick={() => handleScale(pool, -1)}
                    >
                      -1
                    </Button>
                  </ResponsiveStack>
                  <ResponsiveStack direction="row" gap={1}>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={pool.draining ? <Play size={13} /> : <Pause size={13} />}
                      onClick={() => handleToggleDrain(pool)}
                    >
                      {pool.draining ? 'Resume' : 'Drain'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 size={13} />}
                      onClick={() => handleDelete(pool)}
                    />
                  </ResponsiveStack>
                </ResponsiveStack>
              }
            />
          ))}
        </ResponsiveGrid>
      )}

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} size="md">
        <DialogTitle>Create Department Pool</DialogTitle>
        <DialogDescription>
          Define a pool of desktops in {department?.name} backed by a blueprint.
        </DialogDescription>
        <DialogBody>
          <ResponsiveStack direction="col" gap={3}>
            <FormField label="Pool name">
              <TextField
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Ubuntu Dev Workstations"
              />
            </FormField>
            <FormField label="Blueprint">
              <Select
                value={form.templateId}
                onChange={(v) => setForm((f) => ({ ...f, templateId: v }))}
                options={[
                  { value: '', label: '— select a blueprint —' },
                  ...templates.map((t) => ({ value: t.id, label: t.name })),
                ]}
              />
            </FormField>
            <FormField label="Pool type">
              <Select
                value={form.type}
                onChange={(v) => setForm((f) => ({ ...f, type: v }))}
                options={[
                  { value: 'non-persistent', label: 'Non-persistent (fresh on logoff)' },
                  { value: 'persistent', label: 'Persistent (keeps user state)' },
                ]}
              />
            </FormField>
            <ResponsiveGrid columns={{ base: 3 }} gap={3}>
              <NumberField
                label="Min size"
                value={form.sizeMin}
                min={0}
                max={100}
                onChange={(v) => setForm((f) => ({ ...f, sizeMin: v }))}
              />
              <NumberField
                label="Max size"
                value={form.sizeMax}
                min={1}
                max={100}
                onChange={(v) => setForm((f) => ({ ...f, sizeMax: v }))}
              />
              <NumberField
                label="Idle timeout (m)"
                value={form.idleTimeoutMinutes}
                min={5}
                max={1440}
                onChange={(v) => setForm((f) => ({ ...f, idleTimeoutMinutes: v }))}
              />
            </ResponsiveGrid>
          </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={() => setCreateOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" loading={creating} onClick={handleCreate}>
            Create Pool
          </Button>
        </DialogButtons>
      </Dialog>
    </ResponsiveStack>
  );
};

export default DepartmentPoolsTab;
