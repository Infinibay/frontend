'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Alert, Button, Switch } from '@infinibay/harbor';
import { Building2, Disc, Layers, Plus, Save, Trash2 } from 'lucide-react';

import client from '@/apollo-client';
import { StudioModal } from '@/components/common/StudioModal';
import { StudioSelect } from '@/components/common/StudioSelect';
import { createDebugger } from '@/utils/debug';
import { CREATE_POOL, GOLDEN_IMAGES_FOR_POOLS, UPDATE_POOL } from './pools-gql';
import { isPersistentPool } from './pool-helpers';

const debug = createDebugger('frontend:pages:pools');

export function PoolEditorModal({
  open,
  pool, // null = create new pool, object = edit existing pool
  assignedCount = 0,
  onClose,
  onSaved,
  onRequestDelete,
}) {
  const router = useRouter();
  const isNew = !pool;
  const departments = useSelector((s) => s.departments?.items ?? []);
  const templates = useSelector((s) => s.templates?.items ?? []);

  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [goldenImageId, setGoldenImageId] = useState('');
  const [type, setType] = useState('NON_PERSISTENT');
  const [sizeMin, setSizeMin] = useState(1);
  const [sizeMax, setSizeMax] = useState(8);
  const [idleTimeoutMinutes, setIdleTimeoutMinutes] = useState('45');
  const [resetOnLogoff, setResetOnLogoff] = useState(true);
  const [draining, setDraining] = useState(false);

  const [goldenImages, setGoldenImages] = useState([]);
  const [goldenImagesLoading, setGoldenImagesLoading] = useState(false);
  const [goldenImagesError, setGoldenImagesError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const loadGoldenImages = useCallback(async () => {
    setGoldenImagesLoading(true);
    setGoldenImagesError(false);
    try {
      const { data } = await client.query({
        query: GOLDEN_IMAGES_FOR_POOLS,
        fetchPolicy: 'cache-first',
      });
      setGoldenImages(data?.goldenImages ?? []);
    } catch (err) {
      debug.warn('golden images load', err);
      setGoldenImagesError(true);
    } finally {
      setGoldenImagesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    loadGoldenImages();
    setErrors({});
    if (pool) {
      setName(pool.name || '');
      setDepartmentId(pool.departmentId || '');
      setTemplateId(pool.templateId || '');
      setGoldenImageId(pool.goldenImageId || '');
      setType(isPersistentPool(pool.type) ? 'PERSISTENT' : 'NON_PERSISTENT');
      setSizeMin(pool.sizeMin ?? 0);
      setSizeMax(pool.sizeMax ?? 8);
      setIdleTimeoutMinutes(
        pool.idleTimeoutMinutes != null ? String(pool.idleTimeoutMinutes) : '',
      );
      setResetOnLogoff(Boolean(pool.resetOnLogoff));
      setDraining(Boolean(pool.draining));
    } else {
      setName('');
      setDepartmentId(departments[0]?.id ?? '');
      setTemplateId(templates[0]?.id ?? '');
      setGoldenImageId('');
      setType('NON_PERSISTENT');
      setSizeMin(1);
      setSizeMax(8);
      setIdleTimeoutMinutes('45');
      setResetOnLogoff(true);
      setDraining(false);
    }
  }, [open, pool, departments, templates, loadGoldenImages]);

  const clearError = (...fields) =>
    setErrors((prev) => {
      if (!fields.some((f) => prev[f])) return prev;
      const next = { ...prev };
      fields.forEach((f) => delete next[f]);
      return next;
    });

  const validate = () => {
    const e = {};
    if (!name.trim()) e.name = 'Pool name is required';
    if (isNew && !departmentId) e.departmentId = 'Department is required';
    if (isNew && !templateId) e.templateId = 'Blueprint is required';
    const min = Number(sizeMin);
    const max = Number(sizeMax);
    if (!Number.isFinite(min) || min < 0) e.sizeMin = 'Must be 0 or higher';
    if (!Number.isFinite(max) || max < 1) e.sizeMax = 'Must be at least 1';
    if (Number.isFinite(min) && Number.isFinite(max) && min > max) {
      e.sizeMax = 'Max capacity cannot be lower than Min ready';
    }
    if (!isNew && Number.isFinite(max) && max < assignedCount) {
      e.sizeMax = `Cannot set below ${assignedCount} active assigned session${assignedCount === 1 ? '' : 's'}`;
    }
    return e;
  };

  const handleSave = async () => {
    const validation = validate();
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const parsedIdle =
      idleTimeoutMinutes.trim() === ''
        ? null
        : Math.max(5, parseInt(idleTimeoutMinutes, 10) || 30);

    setSubmitting(true);
    try {
      if (isNew) {
        const { data } = await client.mutate({
          mutation: CREATE_POOL,
          variables: {
            input: {
              name: name.trim(),
              departmentId,
              templateId,
              goldenImageId: goldenImageId || null,
              type,
              sizeMin: Math.max(0, Math.round(Number(sizeMin))),
              sizeMax: Math.max(1, Math.round(Number(sizeMax))),
              idleTimeoutMinutes: parsedIdle,
              resetOnLogoff: type === 'PERSISTENT' ? false : resetOnLogoff,
            },
          },
        });
        const res = data?.createPool;
        if (!res?.success) throw new Error(res?.error || 'Could not create pool');
        toast.success(`Pool "${name.trim()}" created`);
      } else {
        const { data } = await client.mutate({
          mutation: UPDATE_POOL,
          variables: {
            id: pool.id,
            input: {
              name: name.trim(),
              sizeMin: Math.max(0, Math.round(Number(sizeMin))),
              sizeMax: Math.max(1, Math.round(Number(sizeMax))),
              idleTimeoutMinutes: parsedIdle,
              resetOnLogoff: type === 'PERSISTENT' ? false : resetOnLogoff,
              draining,
            },
          },
        });
        const res = data?.updatePool;
        if (!res?.success) throw new Error(res?.error || 'Could not update pool');
        toast.success(`Pool "${name.trim()}" updated`);
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(err?.message || 'Could not save pool');
    } finally {
      setSubmitting(false);
    }
  };

  const publishedGoldenImages = goldenImages.filter(
    (g) => String(g.status || '').toUpperCase() === 'PUBLISHED',
  );

  return (
    <StudioModal
      open={open}
      onClose={() => !submitting && onClose?.()}
      title={isNew ? 'New Desktop Pool' : `Configure Pool — ${pool?.name}`}
      description="Control how many ready desktops stay available, capacity limits, and idle sleep timeout."
      size="md"
      footer={
        <div className="flex items-center justify-between w-full gap-3">
          <div>
            {!isNew && pool && onRequestDelete ? (
              <Button
                variant="destructive"
                size="sm"
                icon={<Trash2 size={13} />}
                disabled={submitting}
                onClick={() => {
                  onClose?.();
                  onRequestDelete(pool);
                }}
              >
                Delete Pool
              </Button>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={submitting}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Save size={13} />}
              loading={submitting}
              disabled={submitting || (isNew && templates.length === 0)}
              onClick={handleSave}
            >
              {isNew ? 'Create Pool' : 'Save Changes'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {isNew && templates.length === 0 ? (
          <Alert
            tone="info"
            title="No Blueprints yet"
            actions={
              <Button
                size="sm"
                variant="primary"
                icon={<Plus size={13} />}
                onClick={() => {
                  onClose?.();
                  router.push('/blueprints');
                }}
              >
                Create Blueprint
              </Button>
            }
          >
            A pool needs a Blueprint to define OS, CPU, RAM, and pre-installed apps.
          </Alert>
        ) : null}

        <div>
          <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
            Pool Name
          </label>
          <input
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearError('name');
            }}
            placeholder="e.g. QA Ephemeral Lab"
            className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
          />
          {errors.name ? <p className="text-[11px] text-danger mt-1">{errors.name}</p> : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Department
            </label>
            <StudioSelect
              size="sm"
              disabled={!isNew}
              value={departmentId}
              onChange={(v) => {
                setDepartmentId(v);
                clearError('departmentId');
              }}
              placeholder="Select department…"
              ariaLabel="Department"
              options={departments.map((d) => ({
                value: d.id,
                label: d.name,
                subtitle: d.ipSubnet || undefined,
                icon: <Building2 size={13} />,
              }))}
            />
            {errors.departmentId ? (
              <p className="text-[11px] text-danger mt-1">{errors.departmentId}</p>
            ) : null}
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Blueprint
            </label>
            <StudioSelect
              size="sm"
              disabled={!isNew}
              searchable={isNew}
              value={templateId}
              onChange={(v) => {
                setTemplateId(v);
                clearError('templateId');
              }}
              placeholder="Select blueprint…"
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
            {errors.templateId ? (
              <p className="text-[11px] text-danger mt-1">{errors.templateId}</p>
            ) : null}
          </div>
        </div>

        {isNew ? (
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Base Disk Image (optional)
            </label>
            <StudioSelect
              size="sm"
              disabled={goldenImagesLoading}
              value={goldenImageId}
              onChange={setGoldenImageId}
              ariaLabel="Base Disk Image"
              options={[
                {
                  value: '',
                  label: goldenImagesLoading
                    ? 'Loading base images…'
                    : 'Use Blueprint default image',
                  icon: <Disc size={13} />,
                },
                ...publishedGoldenImages.map((g) => ({
                  value: g.id,
                  label: `${g.name} · v${g.version}`,
                  subtitle: g.osType,
                  icon: <Disc size={13} />,
                })),
              ]}
            />
            {goldenImagesError ? (
              <p className="text-[11px] text-danger mt-1">
                Couldn&apos;t load base images.{' '}
                <button type="button" className="underline" onClick={loadGoldenImages}>
                  Retry
                </button>
              </p>
            ) : null}
          </div>
        ) : null}

        <div>
          <label className="block text-[11px] font-semibold text-fg-subtle mb-1.5">
            Desktop Persistence
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              {
                id: 'NON_PERSISTENT',
                title: 'Shared (Ready Pool)',
                desc: 'Users claim any ready desktop; resets clean on sign-out.',
              },
              {
                id: 'PERSISTENT',
                title: 'Personal (Dedicated)',
                desc: 'Each user keeps their own desktop, files, and settings.',
              },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={!isNew}
                onClick={() => setType(opt.id)}
                className={`rounded-lg border p-3 text-left transition-colors disabled:opacity-75 ${
                  type === opt.id
                    ? 'border-accent bg-accent/10'
                    : 'border-border-subtle bg-surface-1 hover:border-border-strong'
                }`}
              >
                <div className="font-bold text-fg">{opt.title}</div>
                <div className="text-[11px] text-fg-muted mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Min Ready
            </label>
            <input
              type="number"
              min={0}
              max={sizeMax}
              value={sizeMin}
              onChange={(e) => {
                setSizeMin(Math.max(0, Number(e.target.value) || 0));
                clearError('sizeMin', 'sizeMax');
              }}
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
            />
            {errors.sizeMin ? <p className="text-[11px] text-danger mt-1">{errors.sizeMin}</p> : null}
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Max Capacity
            </label>
            <input
              type="number"
              min={Math.max(1, assignedCount)}
              max={200}
              value={sizeMax}
              onChange={(e) => {
                setSizeMax(Math.max(1, Number(e.target.value) || 1));
                clearError('sizeMin', 'sizeMax');
              }}
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
            />
            {errors.sizeMax ? <p className="text-[11px] text-danger mt-1">{errors.sizeMax}</p> : null}
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Idle Sleep (min)
            </label>
            <input
              type="number"
              min={5}
              max={1440}
              placeholder="Never"
              value={idleTimeoutMinutes}
              onChange={(e) => setIdleTimeoutMinutes(e.target.value)}
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          {type !== 'PERSISTENT' ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-1/60 px-3.5 py-2.5">
              <div>
                <div className="font-semibold text-fg">Reset desktop on sign-out</div>
                <div className="text-[11px] text-fg-muted">
                  Wipes delta disk after logoff so the next user starts clean.
                </div>
              </div>
              <Switch
                checked={resetOnLogoff}
                onChange={(e) => setResetOnLogoff(e.target.checked)}
              />
            </div>
          ) : null}

          {!isNew ? (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface-1/60 px-3.5 py-2.5">
              <div>
                <div className="font-semibold text-fg">Pause new sessions (Drain)</div>
                <div className="text-[11px] text-fg-muted">
                  Active sessions keep running, but no new users will be assigned.
                </div>
              </div>
              <Switch
                checked={draining}
                onChange={(e) => setDraining(e.target.checked)}
              />
            </div>
          ) : null}
        </div>
      </div>
    </StudioModal>
  );
}
