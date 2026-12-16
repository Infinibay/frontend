'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useSelector, useDispatch } from 'react-redux';
import {
  Badge,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogBody,
  TextField,
  Textarea,
  Select,
  Checkbox,
  ToggleGroup,
  Progress,
  Timestamp,
  FormattedBytes,
} from '@infinibay/harbor';
import {
  MoreHorizontal,
  CheckCircle2,
  CircleSlash,
  Trash2,
  RefreshCcw,
  Monitor,
  Terminal,
  HardDrive,
} from 'lucide-react';

import client from '@/apollo-client';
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

// OS family → leading IconTile glyph + tone. We tone-code by kernel family
// (blue for Windows, green for Linux) rather than by distro; the exact distro
// name is spelled out in the header text beside it.
export function osVisual(osType) {
  const t = (osType || '').toLowerCase();
  if (t.includes('win')) return { icon: <Monitor size={18} />, tone: 'sky' };
  if (/linux|ubuntu|debian|fedora|rhel|centos|rocky|alma|mint|suse|arch/.test(t)) {
    return { icon: <Terminal size={18} />, tone: 'green' };
  }
  return { icon: <HardDrive size={18} />, tone: 'neutral' };
}

// ---------------------------------------------------------------------------
// Row
// ---------------------------------------------------------------------------

// Shared between the kebab Menu and the right-click RowContextMenu so both
// surfaces offer exactly the same actions for a given image.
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
  // `progress` is only present once a live 'progress' socket event has arrived.
  // Until then (e.g. right after a page load mid-build) we render an
  // indeterminate bar instead of a misleading "· 0%".
  const hasProgress = !!progress;
  const pct = progress?.progressPercent ?? 0;
  const step = progress?.step ?? '';
  const stepLabel = STEP_LABELS[step] || step;
  const bytes = Number(image.sizeBytes || 0);

  return (
    <div
      role="row"
      data-row-id={image.id}
      className="group flex gap-3 rounded-md px-2 py-2 hover:bg-white/[0.03] transition-colors"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-sm text-fg">v{image.version}</span>
          <Badge tone={tone} pulse={isBuilding}>{titleCase(image.status)}</Badge>
          {isCurrent && !isBuilding && <Badge tone="purple">Current</Badge>}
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
          <p className="mt-1 text-sm text-fg-muted truncate m-0" title={image.notes}>
            {image.notes}
          </p>
        ) : (
          <p className="mt-1 text-xs text-fg-subtle italic m-0">No notes</p>
        )}
      </div>

      <div className="flex items-center gap-4 shrink-0 self-start pt-0.5">
        <span className="font-mono text-xs text-fg-subtle tabular-nums w-16 text-right">
          {bytes > 0 ? <FormattedBytes value={bytes} binary decimals={1} /> : '—'}
        </span>
        <span className="text-xs text-fg-muted w-20 text-right">
          <Timestamp value={image.createdAt} refreshMs={0} />
        </span>
        <Menu
          trigger={
            <IconButton size="sm" variant="ghost" label="Actions" icon={<MoreHorizontal size={14} />} />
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
          <MenuItem
            icon={<Trash2 size={14} />}
            danger
            onClick={onDelete}
          >
            Delete
          </MenuItem>
        </Menu>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// New Golden Image dialog
// ---------------------------------------------------------------------------

export function NewGoldenImageDialog({ onClose, onCreated, prefillMachineId }) {
  const dispatch = useDispatch();
  const [mode, setMode] = useState(prefillMachineId ? 'desktop' : 'blueprint');
  const templates = useSelector((s) => s.templates?.items ?? []);
  const templatesLoading = useSelector((s) => s.templates?.loading?.fetch ?? false);
  const vms = useSelector((s) => s.vms?.items ?? []);
  const vmsLoading = useSelector((s) => s.vms?.loading?.fetch ?? false);

  // Neither blueprints nor desktops are part of this page's own data tier, so
  // fetch both when the dialog mounts — otherwise the "From Blueprint" and
  // "From existing Desktop" Selects are empty on a fresh session (and a
  // ?capture=<vmId> prefill can't resolve to an option) with no indication why.
  useEffect(() => {
    dispatch(fetchTemplates());
    dispatch(fetchVms());
  }, [dispatch]);

  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [machineId, setMachineId] = useState(prefillMachineId ?? '');
  const [sanitizeUserData, setSanitizeUserData] = useState(true);
  const [destroySource, setDestroySource] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // VMs eligible to be captured as a Golden Image must have completed install
  // (setupComplete=true) and not be in error state. Their power state can be
  // anything except error — capture handles snapshotting/stopping itself. A desktop
  // already frozen for an in-progress build (goldenImageBuildId set) is excluded so
  // you can't launch a second capture on top of a running one.
  const eligibleVms = vms.filter((v) => v.setupComplete && v.status !== 'error' && !v.goldenImageBuildId);

  const handleSubmit = useCallback(async () => {
    if (!name.trim()) {
      toast.error('Name is required');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'blueprint') {
        if (!templateId) {
          toast.error('Pick a blueprint');
          return;
        }
        const { data } = await client.mutate({
          mutation: CREATE_FROM_TEMPLATE,
          variables: { input: { templateId, name: name.trim(), notes: notes.trim() || undefined } },
        });
        const res = data?.createGoldenImageFromTemplate;
        if (!res?.success) throw new Error(res?.error || 'create failed');
        toast.success('Build started — this will take a while');
      } else {
        if (!machineId) {
          toast.error('Pick a desktop');
          return;
        }
        const { data } = await client.mutate({
          mutation: CAPTURE_FROM_MACHINE,
          variables: {
            input: {
              machineId,
              name: name.trim(),
              notes: notes.trim() || undefined,
              sanitizeUserData,
              destroySource,
            },
          },
        });
        const res = data?.captureGoldenImageFromMachine;
        if (!res?.success) throw new Error(res?.error || 'capture failed');
        toast.success('Capture started — desktop will power-cycle while sealing');
      }
      onCreated();
    } catch (err) {
      toast.error(err.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  }, [mode, templateId, machineId, name, notes, sanitizeUserData, destroySource, onCreated]);

  return (
    <Dialog open onClose={onClose} size="lg">
      <DialogTitle>New Golden Image</DialogTitle>
      <DialogBody>
        <div className="flex flex-col gap-4 w-full">
          <ToggleGroup
            className="self-start"
            value={mode}
            onChange={(v) => setMode(Array.isArray(v) ? v[0] : v)}
            items={[
              { value: 'blueprint', label: 'From Blueprint' },
              { value: 'desktop', label: 'From existing Desktop' },
            ]}
          />

          <TextField
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Win11 Office · v1"
            required
          />

          {mode === 'blueprint' ? (
            <div className="flex flex-col gap-1">
              <Select
                label="Blueprint"
                value={templateId}
                onChange={setTemplateId}
                disabled={templatesLoading}
                options={[
                  {
                    value: '',
                    label: templatesLoading ? 'Loading blueprints…' : '— pick a blueprint —',
                  },
                  ...templates.map((t) => ({ value: t.id, label: t.name })),
                ]}
              />
              {!templatesLoading && templates.length === 0 && (
                <p className="text-xs text-fg-muted m-0">
                  No blueprints yet.{' '}
                  <Link
                    href="/blueprints/new"
                    className="underline text-[rgb(var(--harbor-accent))]"
                  >
                    Create one
                  </Link>{' '}
                  to build a golden image from a blueprint.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <Select
                  label="Source desktop"
                  value={machineId}
                  onChange={setMachineId}
                  disabled={vmsLoading}
                  options={[
                    {
                      value: '',
                      label: vmsLoading ? 'Loading desktops…' : '— pick a desktop —',
                    },
                    ...eligibleVms.map((v) => {
                      // `os` isn't a top-level field on the machines query; it lives
                      // in the JSON `configuration`. Guard so the label never reads
                      // "name · undefined".
                      const os = v.configuration?.os || v.os;
                      return { value: v.id, label: os ? `${v.name} · ${os}` : v.name };
                    }),
                  ]}
                />
                {!vmsLoading && eligibleVms.length === 0 && (
                  <p className="text-xs text-fg-muted m-0">
                    No eligible desktops. A desktop must have finished installing and
                    not be in an error state before it can be sealed into a golden image.
                  </p>
                )}
              </div>
              <Checkbox
                label="Sanitize user data"
                description="Remove home directories / profiles from the sealed image."
                checked={sanitizeUserData}
                onChange={(e) => setSanitizeUserData(e.target.checked)}
              />
              <Checkbox
                label="Destroy source desktop after sealing"
                description="Faster but irreversible — the source desktop will no longer be usable."
                checked={destroySource}
                onChange={(e) => setDestroySource(e.target.checked)}
              />
            </>
          )}

          <Textarea
            label="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What changed in this version?"
            rows={3}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSubmit} loading={submitting}>
              Start build
            </Button>
          </div>
        </div>
      </DialogBody>
    </Dialog>
  );
}
