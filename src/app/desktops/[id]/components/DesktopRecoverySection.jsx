'use client';

import { useEffect, useState } from 'react';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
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
  Progress,
  Skeleton,
  Switch,
  Tooltip,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  HardDrive,
  History,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useBackupsQuery,
  useBackupSchedulesQuery,
  useCreateBackupMutation,
  useCreateBackupScheduleMutation,
  useCreateSnapshotMutation,
  useDeleteBackupMutation,
  useDeleteBackupScheduleMutation,
  useDeleteSnapshotMutation,
  useRestoreBackupMutation,
  useRestoreSnapshotMutation,
  useUpdateBackupScheduleMutation,
} from '@/gql/hooks';
import { getSocketService } from '@/services/socketService';
import {
  emptyCreateForm,
  emptyScheduleForm,
  formatBytes,
  formatDate,
  hasActiveBackup,
  MANUAL_PRESETS,
  matchPreset,
  SCHEDULE_PRESETS,
  STATUS_TONE,
} from '@/app/departments/[name]/desktops/[id]/components/backups/helpers';
import {
  CreateBackupDialog,
  DeleteBackupDialog,
  RestoreBackupDialog,
  ScheduleDialog,
} from '@/app/departments/[name]/desktops/[id]/components/backups/BackupDialogs';
import { extractGqlError } from '../utils/gqlErrors';

const MACHINE_SNAPSHOTS_QUERY = gql`
  query MachineSnapshotsStudio($machineId: String!) {
    machineSnapshots(machineId: $machineId) {
      success
      message
      snapshots {
        id
        name
        description
        vmId
        vmName
        createdAt
        isCurrent
        parentId
        state
      }
    }
  }
`;

const humanizeCron = (cron) => {
  switch ((cron || '').trim()) {
    case '0 2 * * *':
      return 'Daily at 02:00';
    case '0 3 * * *':
      return 'Daily at 03:00';
    case '0 2 * * 0':
      return 'Weekly · Sun 02:00';
    case '0 */6 * * *':
      return 'Every 6 hours';
    case '0 */12 * * *':
      return 'Every 12 hours';
    case '0 3 1 * *':
      return 'Monthly · 1st at 03:00';
    default:
      return cron || 'Daily schedule';
  }
};

export function DesktopRecoverySection({
  vmId,
  vmName,
  vmStatus,
  onOpenCreateCheckpoint,
  snapshotRefreshKey = 0,
}) {
  const isRunning = String(vmStatus || '').toLowerCase() === 'running';

  // Snapshots (Undo Time Machine)
  const snapshotsQ = useQuery(MACHINE_SNAPSHOTS_QUERY, {
    variables: { machineId: vmId },
    skip: !vmId,
    fetchPolicy: 'cache-and-network',
  });
  const [restoreSnapshot, { loading: restoringSnap }] = useRestoreSnapshotMutation();
  const [deleteSnapshot, { loading: deletingSnap }] = useDeleteSnapshotMutation();
  const [createSnapshot, { loading: creatingSnap }] = useCreateSnapshotMutation();

  const [rewindTarget, setRewindTarget] = useState(null);
  const [deleteSnapTarget, setDeleteSnapTarget] = useState(null);
  const [localCreateSnapOpen, setLocalCreateSnapOpen] = useState(false);
  const [snapName, setSnapName] = useState('');
  const [snapDesc, setSnapDesc] = useState('');

  useEffect(() => {
    if (snapshotRefreshKey > 0) {
      snapshotsQ.refetch().catch(() => {});
    }
  }, [snapshotRefreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Backups & Schedules
  const backupsQ = useBackupsQuery({
    variables: { vmId },
    skip: !vmId,
    notifyOnNetworkStatusChange: true,
    pollInterval: 0,
  });
  const schedulesQ = useBackupSchedulesQuery({
    variables: { vmId },
    skip: !vmId,
  });

  const backups = backupsQ.data?.backups?.backups ?? [];
  const schedules = schedulesQ.data?.backupSchedules?.schedules ?? [];
  const snapshots = snapshotsQ.data?.machineSnapshots?.snapshots ?? [];

  const { refetch: refetchBackups, startPolling, stopPolling } = backupsQ;
  const { refetch: refetchSchedules } = schedulesQ;

  const showProgress = hasActiveBackup(backups);

  useEffect(() => {
    if (showProgress) startPolling?.(3000);
    else stopPolling?.();
    return () => stopPolling?.();
  }, [showProgress, startPolling, stopPolling]);

  useEffect(() => {
    if (!vmId) return undefined;
    const socketService = getSocketService();
    const unsubBackups = socketService.subscribeToAllResourceEvents(
      'backups',
      (_action, event) => {
        if (event?.data?.vmId !== vmId) return;
        refetchBackups().catch(() => {});
      },
      ['create', 'update', 'delete', 'started', 'completed', 'failed'],
    );
    const unsubSchedules = socketService.subscribeToAllResourceEvents(
      'backup_schedules',
      (_action, event) => {
        if (event?.data?.vmId !== vmId) return;
        refetchSchedules().catch(() => {});
      },
    );
    return () => {
      unsubBackups?.();
      unsubSchedules?.();
    };
  }, [vmId, refetchBackups, refetchSchedules]);

  const [createBackup, createBackupState] = useCreateBackupMutation();
  const [restoreBackup, restoreBackupState] = useRestoreBackupMutation();
  const [deleteBackup, deleteBackupState] = useDeleteBackupMutation();
  const [createSchedule, createScheduleState] = useCreateBackupScheduleMutation();
  const [updateSchedule, updateScheduleState] = useUpdateBackupScheduleMutation();
  const [deleteSchedule] = useDeleteBackupScheduleMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [restoreTarget, setRestoreTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [scheduleDialog, setScheduleDialog] = useState({
    open: false,
    mode: 'create',
    form: emptyScheduleForm,
  });

  const enabledSchedule = schedules.find((s) => s.enabled) || null;
  const primarySchedule = enabledSchedule || schedules[0] || null;

  const handleSaveSnapshot = async () => {
    const cleanName = snapName.trim() || `undo-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`;
    try {
      const { data } = await createSnapshot({
        variables: {
          input: {
            machineId: vmId,
            name: cleanName,
            description: snapDesc.trim() || undefined,
          },
        },
      });
      const res = data?.createSnapshot;
      if (res && res.success === false) {
        throw new Error(res.message || 'Could not create Undo point.');
      }
      toast.success(`Undo point "${cleanName}" saved`);
      setLocalCreateSnapOpen(false);
      setSnapName('');
      setSnapDesc('');
      snapshotsQ.refetch().catch(() => {});
    } catch (err) {
      const msg = extractGqlError(err, 'Could not create Undo point.');
      if (msg) toast.error('Undo point failed', { description: msg });
    }
  };

  const handleConfirmRewind = async () => {
    if (!rewindTarget) return;
    try {
      const { data } = await restoreSnapshot({
        variables: {
          input: {
            machineId: vmId,
            snapshotName: rewindTarget.name,
          },
        },
      });
      const res = data?.restoreSnapshot;
      if (res && res.success === false) {
        throw new Error(res.message || 'Could not restore Undo point.');
      }
      toast.success(`Rewound ${vmName || 'desktop'} to "${rewindTarget.name}"`);
      setRewindTarget(null);
      snapshotsQ.refetch().catch(() => {});
    } catch (err) {
      const msg = extractGqlError(err, 'Could not rewind to Undo point.');
      if (msg) toast.error('Rewind failed', { description: msg });
    }
  };

  const handleConfirmDeleteSnap = async () => {
    if (!deleteSnapTarget) return;
    try {
      const { data } = await deleteSnapshot({
        variables: {
          input: {
            machineId: vmId,
            snapshotName: deleteSnapTarget.name,
          },
        },
      });
      const res = data?.deleteSnapshot;
      if (res && res.success === false) {
        throw new Error(res.message || 'Could not delete Undo point.');
      }
      toast.success(`Deleted Undo point "${deleteSnapTarget.name}"`);
      setDeleteSnapTarget(null);
      snapshotsQ.refetch().catch(() => {});
    } catch (err) {
      const msg = extractGqlError(err, 'Could not delete Undo point.');
      if (msg) toast.error('Delete failed', { description: msg });
    }
  };

  const handleToggleAutopilot = async () => {
    try {
      if (primarySchedule) {
        const nextEnabled = !primarySchedule.enabled;
        await updateSchedule({
          variables: {
            id: primarySchedule.id,
            input: {
              type: primarySchedule.type,
              compression: primarySchedule.compression,
              cronExpression: primarySchedule.cronExpression,
              retentionCount: primarySchedule.retentionCount,
              label: primarySchedule.label || undefined,
              enabled: nextEnabled,
            },
          },
        });
        toast.success(nextEnabled ? 'Autopilot backup enabled' : 'Autopilot backup paused');
      } else {
        await createSchedule({
          variables: {
            input: {
              vmId,
              type: 'FULL',
              compression: 'QCOW2',
              cronExpression: '0 2 * * *',
              retentionCount: 7,
              label: 'Daily Auto-Backup',
              enabled: true,
            },
          },
        });
        toast.success('Autopilot backup enabled', {
          description: 'Nightly full backup at 02:00 (keeping last 7).',
        });
      }
      schedulesQ.refetch().catch(() => {});
    } catch (err) {
      const msg = extractGqlError(err, 'Could not update Autopilot backup.');
      if (msg) toast.error('Backup schedule failed', { description: msg });
    }
  };

  const onCreateBackup = async () => {
    try {
      const preset =
        MANUAL_PRESETS.find((p) => p.id === createForm.presetId) ||
        MANUAL_PRESETS.find((p) => p.recommended);
      const res = await createBackup({
        variables: {
          input: {
            vmId,
            type: preset.type,
            compression: preset.compression,
            description: createForm.description || undefined,
            diskPaths: [],
          },
        },
      });
      const r = res.data?.createBackup;
      if (r?.success) {
        toast.success('Backup started', {
          description: 'Progress updates live below.',
        });
        setCreateOpen(false);
        setCreateForm(emptyCreateForm);
        backupsQ.refetch();
      } else {
        toast.error('Could not start backup', {
          description: r?.error || 'Unknown error',
        });
      }
    } catch (err) {
      const msg = extractGqlError(err, 'Could not start backup.');
      if (msg) toast.error('Backup failed', { description: msg });
    }
  };

  const onConfirmRestoreBackup = async () => {
    if (!restoreTarget) return;
    try {
      const res = await restoreBackup({
        variables: {
          input: {
            vmId,
            backupId: restoreTarget.backupId,
            diskPaths: [],
            overwriteExisting: true,
          },
        },
      });
      const r = res.data?.restoreBackup;
      if (r?.success) {
        toast.success('Restore started', {
          description: `${vmName || 'Desktop'} is being restored from backup.`,
        });
      } else {
        toast.error('Restore failed', { description: r?.error || 'Unknown error' });
      }
    } catch (err) {
      const msg = extractGqlError(err, 'Could not restore backup.');
      if (msg) toast.error('Restore failed', { description: msg });
    } finally {
      setRestoreTarget(null);
    }
  };

  const onConfirmDeleteBackup = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteBackup({
        variables: { input: { vmId, backupId: deleteTarget.id } },
      });
      const r = res.data?.deleteBackup;
      if (r?.success) {
        toast.success('Backup deleted');
        backupsQ.refetch();
      } else {
        toast.error('Delete failed', { description: r?.message || 'Unknown error' });
      }
    } catch (err) {
      const msg = extractGqlError(err, 'Could not delete backup.');
      if (msg) toast.error('Delete failed', { description: msg });
    } finally {
      setDeleteTarget(null);
    }
  };

  const onSaveSchedule = async () => {
    const f = scheduleDialog.form;
    const preset =
      SCHEDULE_PRESETS.find((p) => p.id === f.presetId && !p.disabled) ||
      SCHEDULE_PRESETS.find((p) => p.recommended && !p.disabled);
    try {
      if (scheduleDialog.mode === 'create') {
        await createSchedule({
          variables: {
            input: {
              vmId,
              type: preset.type,
              compression: preset.compression,
              cronExpression: f.cronExpression,
              retentionCount: f.retentionCount,
              label: f.label || undefined,
              enabled: f.enabled,
            },
          },
        });
        toast.success('Backup schedule created');
      } else {
        await updateSchedule({
          variables: {
            id: f.id,
            input: {
              type: preset.type,
              compression: preset.compression,
              cronExpression: f.cronExpression,
              retentionCount: f.retentionCount,
              label: f.label || undefined,
              enabled: f.enabled,
            },
          },
        });
        toast.success('Backup schedule updated');
      }
      setScheduleDialog({ open: false, mode: 'create', form: emptyScheduleForm });
      schedulesQ.refetch();
    } catch (err) {
      const msg = extractGqlError(err, 'Could not save backup schedule.');
      if (msg) toast.error('Schedule save failed', { description: msg });
    }
  };

  return (
    <div className="space-y-5">
      {/* INSTANT UNDO TIME MACHINE (Real Snapshots) */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-fg">Instant Undo Time Machine</h2>
            <p className="text-xs text-fg-muted mt-0.5">
              Fast copy-on-write checkpoints — roll back driver installs or experiments in seconds.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw size={13} />}
              onClick={() => snapshotsQ.refetch()}
            >
              Refresh
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => {
                if (onOpenCreateCheckpoint) {
                  onOpenCreateCheckpoint();
                } else {
                  setSnapName('');
                  setSnapDesc('');
                  setLocalCreateSnapOpen(true);
                }
              }}
            >
              Save Undo Point
            </Button>
          </div>
        </div>

        {snapshotsQ.loading && !snapshotsQ.data ? (
          <div className="space-y-2">
            <Skeleton width="100%" height={60} />
            <Skeleton width="100%" height={60} />
          </div>
        ) : snapshotsQ.error && !snapshotsQ.data ? (
          <Alert
            tone="warning"
            icon={<AlertTriangle size={14} />}
            title="Could not load Undo checkpoints"
            actions={
              <Button size="sm" variant="secondary" onClick={() => snapshotsQ.refetch()}>
                Retry
              </Button>
            }
          >
            {extractGqlError(snapshotsQ.error, 'Unable to read snapshots for this desktop.')}
          </Alert>
        ) : snapshots.length === 0 ? (
          <EmptyState
            variant="dashed"
            icon={<History size={20} />}
            title="No Undo points yet"
            description="Save a checkpoint before driver updates or risky experiments."
          />
        ) : (
          <div className="space-y-3 border-l-2 border-accent/30 pl-5 ml-2">
            {snapshots.map((cp) => (
              <div
                key={cp.id || cp.name}
                className="relative rounded-xl border border-border-subtle bg-surface-1/60 p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <span className="absolute -left-[27px] top-5 h-3 w-3 rounded-full bg-accent ring-4 ring-surface" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-fg">{cp.name}</span>
                    {cp.isCurrent && <Badge tone="success">Current</Badge>}
                    {cp.state && <Badge tone="neutral">{cp.state}</Badge>}
                  </div>
                  <div className="text-xs text-fg-muted mt-0.5">
                    {formatDate(cp.createdAt)}
                    {cp.description ? ` · ${cp.description}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<RotateCcw size={13} />}
                    onClick={() => setRewindTarget(cp)}
                  >
                    Rewind here
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 size={13} />}
                    onClick={() => setDeleteSnapTarget(cp)}
                    aria-label={`Delete snapshot ${cp.name}`}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AUTOPILOT DAILY BACKUP & FULL BACKUPS */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-subtle">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-fg">Autopilot Daily Backup</h2>
              <Badge tone={enabledSchedule ? 'success' : 'neutral'}>
                {enabledSchedule ? humanizeCron(enabledSchedule.cronExpression) : 'Off'}
              </Badge>
              {showProgress && (
                <Badge tone="info" pulse>
                  Backup in progress
                </Badge>
              )}
            </div>
            <p className="text-xs text-fg-muted mt-0.5">
              {enabledSchedule
                ? `Keeping last ${enabledSchedule.retentionCount} verified backups${enabledSchedule.nextRunAt ? ` · Next run ${formatDate(enabledSchedule.nextRunAt)}` : ''}.`
                : 'Verified nightly full backups stored safely in your Backup Vault.'}
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <Switch
              checked={Boolean(enabledSchedule)}
              disabled={createScheduleState.loading || updateScheduleState.loading}
              onChange={handleToggleAutopilot}
              aria-label="Toggle Autopilot Daily Backup"
            />
            {primarySchedule && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setScheduleDialog({
                    open: true,
                    mode: 'edit',
                    form: {
                      id: primarySchedule.id,
                      presetId: matchPreset(
                        SCHEDULE_PRESETS,
                        primarySchedule.type,
                        primarySchedule.compression,
                      ),
                      cronExpression: primarySchedule.cronExpression,
                      retentionCount: primarySchedule.retentionCount,
                      label: primarySchedule.label || '',
                      enabled: primarySchedule.enabled,
                    },
                  })
                }
              >
                Schedule…
              </Button>
            )}
            <Tooltip
              content={
                isRunning
                  ? 'Stop this desktop first for a consistent cold full backup'
                  : 'Create full backup now'
              }
            >
              <span>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Plus size={13} />}
                  disabled={isRunning || showProgress}
                  onClick={() => setCreateOpen(true)}
                >
                  Create backup
                </Button>
              </span>
            </Tooltip>
          </div>
        </div>

        {backupsQ.loading && !backupsQ.data ? (
          <Skeleton width="100%" height={90} />
        ) : backupsQ.error && !backupsQ.data ? (
          <Alert
            tone="danger"
            title="Could not load backups"
            actions={
              <Button size="sm" variant="primary" onClick={() => backupsQ.refetch()}>
                Retry
              </Button>
            }
          >
            {extractGqlError(backupsQ.error, 'Unable to load backup history.')}
          </Alert>
        ) : backups.length === 0 ? (
          <EmptyState
            variant="dashed"
            icon={<HardDrive size={20} />}
            title="No full backups yet"
            description="Turn on Autopilot above for automatic nightly protection or create a manual backup when stopped."
          />
        ) : (
          <div className="divide-y divide-border-subtle">
            {backups.map((b) => (
              <div
                key={b.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-semibold text-fg flex items-center gap-2 flex-wrap">
                    <span className="truncate">{b.description || `${b.type} backup`}</span>
                    <Badge tone={STATUS_TONE[b.status] || 'neutral'}>
                      {b.status === 'COMPLETED'
                        ? 'Verified'
                        : String(b.status || '').replace('_', ' ').toLowerCase()}
                    </Badge>
                  </div>
                  <div className="text-xs text-fg-muted font-mono">
                    {formatDate(b.createdAt)} · {formatBytes(b.totalSize)}
                  </div>
                  {(b.status === 'IN_PROGRESS' || b.status === 'PENDING') && (
                    <div className="max-w-xs pt-1">
                      <Progress value={b.progressPercent ?? 0} tone="sky" shimmer showValue />
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<RotateCcw size={13} />}
                    disabled={b.status !== 'COMPLETED'}
                    onClick={() => setRestoreTarget(b)}
                  >
                    Restore
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 size={13} />}
                    disabled={b.status === 'IN_PROGRESS'}
                    onClick={() => setDeleteTarget(b)}
                    aria-label="Delete backup"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Undo Checkpoint Dialog (fallback when opened inside tab) */}
      <Dialog open={localCreateSnapOpen} onClose={() => setLocalCreateSnapOpen(false)} size="sm">
        <DialogTitle>Save Undo Checkpoint</DialogTitle>
        <DialogDescription>
          Captures a fast copy-on-write restore point of <strong>{vmName || 'this desktop'}</strong>.
        </DialogDescription>
        <DialogBody>
          <div className="space-y-3">
            <input
              value={snapName}
              onChange={(e) => setSnapName(e.target.value)}
              placeholder="e.g. Before GPU driver update"
              className="w-full h-9 rounded-lg border border-border-default bg-surface-1 px-3 text-sm text-fg focus:outline-none focus:border-accent"
            />
            <input
              value={snapDesc}
              onChange={(e) => setSnapDesc(e.target.value)}
              placeholder="Optional note"
              className="w-full h-9 rounded-lg border border-border-default bg-surface-1 px-3 text-sm text-fg focus:outline-none focus:border-accent"
            />
          </div>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" size="sm" onClick={() => setLocalCreateSnapOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={creatingSnap}
            icon={<History size={13} />}
            onClick={handleSaveSnapshot}
          >
            Save Undo Point
          </Button>
        </DialogButtons>
      </Dialog>

      {/* Confirm Rewind Snapshot Dialog */}
      <Dialog open={!!rewindTarget} onClose={() => setRewindTarget(null)} size="sm">
        <DialogTitle>Restore checkpoint &ldquo;{rewindTarget?.name}&rdquo;?</DialogTitle>
        <DialogDescription>
          Rewinds <strong>{vmName || 'this desktop'}</strong> back to {formatDate(rewindTarget?.createdAt)}.
          Unsaved changes made after this checkpoint will be lost.
        </DialogDescription>
        <DialogButtons align="end">
          <Button variant="secondary" size="sm" disabled={restoringSnap} onClick={() => setRewindTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            loading={restoringSnap}
            icon={<RotateCcw size={13} />}
            onClick={handleConfirmRewind}
          >
            Restore checkpoint
          </Button>
        </DialogButtons>
      </Dialog>

      {/* Confirm Delete Snapshot Dialog */}
      <Dialog open={!!deleteSnapTarget} onClose={() => setDeleteSnapTarget(null)} size="sm">
        <DialogTitle>Delete checkpoint &ldquo;{deleteSnapTarget?.name}&rdquo;?</DialogTitle>
        <DialogDescription>
          This Undo checkpoint will be permanently removed. Your desktop&apos;s current state is not affected.
        </DialogDescription>
        <DialogButtons align="end">
          <Button variant="secondary" size="sm" disabled={deletingSnap} onClick={() => setDeleteSnapTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            loading={deletingSnap}
            icon={<Trash2 size={13} />}
            onClick={handleConfirmDeleteSnap}
          >
            Delete checkpoint
          </Button>
        </DialogButtons>
      </Dialog>

      {/* Backup Dialogs */}
      <CreateBackupDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        form={createForm}
        setForm={setCreateForm}
        onSubmit={onCreateBackup}
        loading={createBackupState.loading}
      />
      <RestoreBackupDialog
        target={restoreTarget}
        onClose={() => setRestoreTarget(null)}
        onConfirm={onConfirmRestoreBackup}
        loading={restoreBackupState.loading}
      />
      <DeleteBackupDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={onConfirmDeleteBackup}
        loading={deleteBackupState.loading}
      />
      <ScheduleDialog
        dialog={scheduleDialog}
        setDialog={setScheduleDialog}
        onSubmit={onSaveSchedule}
        loading={createScheduleState.loading || updateScheduleState.loading}
      />
    </div>
  );
}

export default DesktopRecoverySection;
