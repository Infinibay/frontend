'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useSelector, useDispatch } from 'react-redux';
import {
  Badge,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Progress,
  Switch,
  Timestamp,
  FormattedBytes,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CircleSlash,
  Disc3,
  HardDrive,
  Monitor,
  MoreHorizontal,
  RefreshCcw,
  Terminal,
  Trash2,
} from 'lucide-react';

import client from '@/apollo-client';
import { StudioModal } from '@/components/common/StudioModal';
import { StudioSelect } from '@/components/common/StudioSelect';
import { OsIcon } from '@/components/common/OsIcon';
import { fetchTemplates } from '@/state/slices/templates';
import { fetchVms } from '@/state/slices/vms';
import {
  CAPTURE_FROM_MACHINE,
  CREATE_FROM_TEMPLATE,
  DEPRECATE,
  PUBLISH,
  RETRY_BUILD,
  STATUS_TONE,
  STEP_LABELS,
  titleCase,
} from './imagesGql';

export function osVisual(osType) {
  const t = (osType || '').toLowerCase();
  if (t.includes('win')) return { icon: <Monitor size={18} />, tone: 'sky' };
  if (/linux|ubuntu|debian|fedora|rhel|centos|rocky|alma|mint|suse|arch/.test(t)) {
    return { icon: <Terminal size={18} />, tone: 'green' };
  }
  return { icon: <HardDrive size={18} />, tone: 'neutral' };
}

export function buildRowItems(image, { onAction, onRequestDelete }) {
  const items = [];
  if (image.status === 'draft') {
    items.push({
      label: 'Publish',
      icon: <CheckCircle2 size={14} />,
      onSelect: () =>
        onAction(PUBLISH, image.id, `Published ${image.name} v${image.version}`, 'publishGoldenImage'),
    });
  }
  if (image.status === 'published') {
    items.push({
      label: 'Deprecate',
      icon: <CircleSlash size={14} />,
      onSelect: () =>
        onAction(DEPRECATE, image.id, `Deprecated ${image.name} v${image.version}`, 'deprecateGoldenImage'),
    });
  }
  if (image.status === 'failed') {
    items.push({
      label: 'Retry build',
      icon: <RefreshCcw size={14} />,
      onSelect: () =>
        onAction(RETRY_BUILD, image.id, `Retrying build for ${image.name} v${image.version}`, 'retryBuildGoldenImage'),
    });
  }
  items.push({
    label: 'Delete',
    icon: <Trash2 size={14} />,
    danger: true,
    onSelect: () => onRequestDelete(image),
  });
  return items;
}

export function GoldenImageRow({
  image,
  progress,
  isCurrent,
  onPublish,
  onDeprecate,
  onRetry,
  onDelete,
}) {
  const tone = STATUS_TONE[image.status] || 'neutral';
  const isBuilding = image.status === 'building';
  const hasProgress = !!progress;
  const pct = progress?.progressPercent ?? 0;
  const step = progress?.step ?? '';
  const stepLabel = STEP_LABELS[step] || step;
  const bytes = Number(image.sizeBytes || 0);

  return (
    <div
      role="row"
      data-row-id={image.id}
      className="group flex items-center justify-between gap-3 rounded-md px-3 py-2.5 hover:bg-surface-2/60 transition-colors"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-xs font-semibold text-fg">v{image.version}</span>
          <Badge tone={tone} pulse={isBuilding}>
            {titleCase(image.status)}
          </Badge>
          {isCurrent && !isBuilding && <Badge tone="accent">Current</Badge>}
        </div>

        {isBuilding ? (
          <div className="mt-2 flex items-center gap-2">
            <div className="flex-1 min-w-[120px] max-w-[280px]">
              <Progress
                value={pct}
                tone="sky"
                indeterminate={!hasProgress}
                showValue={false}
              />
            </div>
            <span className="text-xs text-fg-muted whitespace-nowrap">
              {hasProgress ? `${stepLabel ? `${stepLabel} · ` : ''}${pct}%` : 'Building…'}
            </span>
          </div>
        ) : image.notes ? (
          <p className="mt-1 text-xs text-fg-muted truncate m-0" title={image.notes}>
            {image.notes}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <span className="font-mono text-xs text-fg-subtle tabular-nums">
          {bytes > 0 ? <FormattedBytes value={bytes} binary decimals={1} /> : '—'}
        </span>
        <span className="text-xs text-fg-muted hidden sm:inline">
          <Timestamp value={image.createdAt} refreshMs={0} />
        </span>

        {image.status === 'draft' && (
          <Button size="sm" variant="secondary" icon={<CheckCircle2 size={12} />} onClick={onPublish}>
            Publish
          </Button>
        )}
        {image.status === 'failed' && (
          <Button size="sm" variant="secondary" icon={<RefreshCcw size={12} />} onClick={onRetry}>
            Retry
          </Button>
        )}

        <Menu
          trigger={
            <IconButton
              size="sm"
              variant="ghost"
              label="Image actions"
              icon={<MoreHorizontal size={14} />}
            />
          }
        >
          {image.status === 'draft' && (
            <MenuItem icon={<CheckCircle2 size={14} />} onClick={onPublish}>
              Publish
            </MenuItem>
          )}
          {image.status === 'published' && (
            <MenuItem icon={<CircleSlash size={14} />} onClick={onDeprecate}>
              Deprecate
            </MenuItem>
          )}
          {image.status === 'failed' && (
            <MenuItem icon={<RefreshCcw size={14} />} onClick={onRetry}>
              Retry build
            </MenuItem>
          )}
          <MenuItem icon={<Trash2 size={14} />} danger onClick={onDelete}>
            Delete
          </MenuItem>
        </Menu>
      </div>
    </div>
  );
}

/**
 * Interactive Capture Golden Image modal using `<StudioModal>` and `<StudioSelect>`.
 * Wired to real `CAPTURE_FROM_MACHINE` and `CREATE_FROM_TEMPLATE` GraphQL mutations.
 */
export function CaptureGoldenImageModal({
  open = true,
  onClose,
  onCreated,
  prefillMachineId,
}) {
  const dispatch = useDispatch();
  const [mode, setMode] = useState('desktop');
  const templates = useSelector((s) => s.templates?.items ?? []);
  const templatesLoading = useSelector((s) => s.templates?.loading?.fetch ?? false);
  const vms = useSelector((s) => s.vms?.items ?? []);
  const vmsLoading = useSelector((s) => s.vms?.loading?.fetch ?? false);

  useEffect(() => {
    if (!open) return;
    dispatch(fetchTemplates());
    dispatch(fetchVms());
  }, [open, dispatch]);

  const eligibleVms = useMemo(
    () => vms.filter((v) => v.setupComplete && v.status !== 'error' && !v.goldenImageBuildId),
    [vms]
  );

  const [machineId, setMachineId] = useState(prefillMachineId ?? '');
  const [templateId, setTemplateId] = useState('');
  const [imageName, setImageName] = useState('');
  const [family, setFamily] = useState('');
  const [version, setVersion] = useState('v1');
  const [notes, setNotes] = useState('');
  const [sanitizeUserData, setSanitizeUserData] = useState(true);
  const [destroySource, setDestroySource] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode('desktop');
    setVersion('v1');
    setNotes('');
    setSanitizeUserData(true);
    setDestroySource(false);

    const targetVm =
      (prefillMachineId && eligibleVms.find((v) => v.id === prefillMachineId)) ||
      eligibleVms[0] ||
      null;

    if (targetVm) {
      setMachineId(targetVm.id);
      const slug = String(targetVm.name || 'desktop')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-');
      setImageName(`${slug}-golden`);
      setFamily(targetVm.configuration?.os || targetVm.os || '');
    } else {
      setMachineId(prefillMachineId ?? '');
      setImageName('');
      setFamily('');
    }
  }, [open, prefillMachineId, eligibleVms]);

  const selectedVm = useMemo(
    () => eligibleVms.find((v) => v.id === machineId) || null,
    [eligibleVms, machineId]
  );

  const selectedVmOs = selectedVm?.configuration?.os || selectedVm?.os || '';
  const isRunningVm =
    selectedVm &&
    ['running', 'online', 'active'].includes(String(selectedVm.status || '').toLowerCase());
  const isWindowsVm = String(selectedVmOs).toLowerCase().includes('win');

  const handleSelectDesktop = (id) => {
    setMachineId(id);
    const vm = eligibleVms.find((v) => v.id === id);
    if (vm) {
      const slug = String(vm.name || 'desktop')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-');
      setImageName(`${slug}-golden`);
      setFamily(vm.configuration?.os || vm.os || '');
    }
  };

  const handleSelectTemplate = (id) => {
    setTemplateId(id);
    const tpl = templates.find((t) => t.id === id);
    if (tpl) {
      const slug = String(tpl.name || 'blueprint')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-');
      setImageName(`${slug}-golden`);
      setFamily(tpl.osType || '');
    }
  };

  const handleSubmit = useCallback(async () => {
    if (!imageName.trim()) {
      toast.warning('Enter a name for the Golden Image');
      return;
    }

    const combinedNotes = [
      family.trim() ? `Family: ${family.trim()}` : null,
      version.trim() && version.trim() !== 'v1' ? `Tag: ${version.trim()}` : null,
      notes.trim() || null,
    ]
      .filter(Boolean)
      .join(' · ');

    setSubmitting(true);
    try {
      if (mode === 'blueprint') {
        if (!templateId) {
          toast.warning('Select a Blueprint to build from');
          setSubmitting(false);
          return;
        }
        const { data } = await client.mutate({
          mutation: CREATE_FROM_TEMPLATE,
          variables: {
            input: {
              templateId,
              name: imageName.trim(),
              notes: combinedNotes || undefined,
            },
          },
        });
        const res = data?.createGoldenImageFromTemplate;
        if (!res?.success) throw new Error(res?.error || 'Golden image build failed');
        toast.success('Golden image build started — progress will appear live');
      } else {
        if (!machineId) {
          toast.warning('Select a source desktop to capture');
          setSubmitting(false);
          return;
        }
        const { data } = await client.mutate({
          mutation: CAPTURE_FROM_MACHINE,
          variables: {
            input: {
              machineId,
              name: imageName.trim(),
              notes: combinedNotes || undefined,
              sanitizeUserData,
              destroySource,
            },
          },
        });
        const res = data?.captureGoldenImageFromMachine;
        if (!res?.success) throw new Error(res?.error || 'Golden image capture failed');
        toast.success('Capture started — desktop will seal into an immutable Golden Image');
      }
      onCreated?.();
    } catch (err) {
      toast.error(err?.message || 'Could not start Golden Image capture');
    } finally {
      setSubmitting(false);
    }
  }, [
    mode,
    templateId,
    machineId,
    imageName,
    family,
    version,
    notes,
    sanitizeUserData,
    destroySource,
    onCreated,
  ]);

  const vmOptions = useMemo(
    () =>
      eligibleVms.map((v) => {
        const os = v.configuration?.os || v.os || '';
        const disk = v.configuration?.storage || v.storage;
        const dept = v.department?.name || '';
        const subParts = [os, disk ? `${disk} GB disk` : null, dept].filter(Boolean);
        return {
          value: v.id,
          label: v.name,
          subtitle: subParts.join(' · ') || 'Ready to seal',
          badge: String(v.status || '').toLowerCase(),
          icon: <OsIcon os={os || 'windows11'} size={15} />,
        };
      }),
    [eligibleVms]
  );

  const templateOptions = useMemo(
    () =>
      templates.map((t) => ({
        value: t.id,
        label: t.name,
        subtitle: `${t.osType || 'OS'} · ${t.cores}c · ${t.ram} GB RAM · ${t.storage} GB Disk`,
        icon: <OsIcon os={t.osType || 'windows11'} size={15} />,
      })),
    [templates]
  );

  return (
    <StudioModal
      open={open}
      onClose={() => !submitting && onClose?.()}
      title="Capture Golden Image"
      description="Seal a configured desktop or blueprint into an immutable Golden Image so new desktops and pools clone in seconds."
      size="md"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Camera size={13} />}
            loading={submitting}
            disabled={
              submitting ||
              !imageName.trim() ||
              (mode === 'desktop' ? !machineId : !templateId)
            }
            onClick={handleSubmit}
          >
            {mode === 'desktop' ? 'Start Capture' : 'Start Build'}
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Source mode switcher */}
        <div className="inline-flex rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode('desktop')}
            className={`px-3 py-1.5 rounded font-medium transition-colors ${
              mode === 'desktop' ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
            }`}
          >
            From existing Desktop
          </button>
          <button
            type="button"
            onClick={() => setMode('blueprint')}
            className={`px-3 py-1.5 rounded font-medium transition-colors ${
              mode === 'blueprint' ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
            }`}
          >
            From Blueprint
          </button>
        </div>

        {mode === 'desktop' ? (
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Source Desktop
            </label>
            <StudioSelect
              size="sm"
              value={machineId}
              onChange={handleSelectDesktop}
              ariaLabel="Source desktop"
              searchable
              disabled={vmsLoading}
              placeholder={vmsLoading ? 'Loading desktops…' : 'Select a source desktop'}
              options={vmOptions}
            />
            {!vmsLoading && eligibleVms.length === 0 && (
              <p className="text-[11px] text-fg-muted mt-1.5 mb-0">
                No eligible desktops found. A desktop must finish OS setup and not be in an error
                state before sealing.
              </p>
            )}
          </div>
        ) : (
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Source Blueprint
            </label>
            <StudioSelect
              size="sm"
              value={templateId}
              onChange={handleSelectTemplate}
              ariaLabel="Source blueprint"
              searchable
              disabled={templatesLoading}
              placeholder={templatesLoading ? 'Loading blueprints…' : 'Select a blueprint'}
              options={templateOptions}
            />
            {!templatesLoading && templates.length === 0 && (
              <p className="text-[11px] text-fg-muted mt-1.5 mb-0">
                No blueprints yet.{' '}
                <Link href="/blueprints/new" className="text-accent underline">
                  Create one
                </Link>{' '}
                first.
              </p>
            )}
          </div>
        )}

        {mode === 'desktop' && isRunningVm && (
          <div className="rounded-md border border-warning/35 bg-warning/10 p-3 flex items-start gap-2.5 text-xs">
            <AlertTriangle size={14} className="text-warning shrink-0 mt-0.5" />
            <div className="text-fg-muted">
              <strong className="text-fg">{selectedVm.name}</strong> is currently running.
              Infinibay will gracefully shut it down and flush disk buffers before sealing the
              image.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Golden Image Name *
            </label>
            <input
              value={imageName}
              onChange={(e) => setImageName(e.target.value)}
              placeholder="e.g. win11-studio-2026-12"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
              Version Tag
            </label>
            <input
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              placeholder="v1"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
            Image Family
          </label>
          <input
            value={family}
            onChange={(e) => setFamily(e.target.value)}
            placeholder="e.g. Windows 11 Studio"
            className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
          />
        </div>

        {mode === 'desktop' && (
          <div className="space-y-2.5">
            <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Disc3 size={15} className="text-accent shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-fg">
                    {isWindowsVm
                      ? 'Run Windows Sysprep Generalize'
                      : 'Run Cloud-Init & Machine-ID Seal'}
                  </div>
                  <div className="text-[11px] text-fg-muted mt-0.5">
                    Strips unique SIDs, user profiles, SSH host keys, and temp logs so every cloned
                    desktop gets a clean identity.
                  </div>
                </div>
              </div>
              <Switch
                checked={sanitizeUserData}
                onChange={(e) =>
                  setSanitizeUserData(
                    typeof e === 'boolean' ? e : !!e?.target?.checked
                  )
                }
              />
            </div>

            <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-3 flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-fg">Destroy source desktop after sealing</div>
                <div className="text-[11px] text-fg-muted mt-0.5">
                  Faster disk promotion, but permanently removes the source desktop.
                </div>
              </div>
              <Switch
                checked={destroySource}
                onChange={(e) =>
                  setDestroySource(typeof e === 'boolean' ? e : !!e?.target?.checked)
                }
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
            Notes (optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What apps, updates, or settings are included in this sealed image?"
            className="w-full rounded-md border border-border-default bg-surface-1 px-3 py-2 text-xs text-fg focus:outline-none focus:border-accent resize-none"
          />
        </div>
      </div>
    </StudioModal>
  );
}

// Preserve backwards-compatible export name
export const NewGoldenImageDialog = CaptureGoldenImageModal;
