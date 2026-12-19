import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  LoadingOverlay,
  Progress,
  ResponsiveStack,
  Switch,
  Tooltip
} from '@infinibay/harbor';
import {
  AlertTriangle,
  Archive,
  CalendarClock,
  CheckCircle,
  Clock,
  Database,
  HardDrive,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import {
  useBackupsQuery,
  useBackupSchedulesQuery,
  useCreateBackupMutation,
  useRestoreBackupMutation,
  useDeleteBackupMutation,
  useCreateBackupScheduleMutation,
  useUpdateBackupScheduleMutation,
  useDeleteBackupScheduleMutation
} from '@/gql/hooks';
import { getSocketService } from '@/services/socketService';
import {
  emptyCreateForm,
  emptyScheduleForm,
  formatBytes,
  formatDate,
  formatDuration,
  hasActiveBackup,
  MANUAL_PRESETS,
  matchPreset,
  SCHEDULE_PRESETS,
  STATUS_TONE
} from './backups/helpers';
import {
  CreateBackupDialog,
  DeleteBackupDialog,
  DeleteScheduleDialog,
  RestoreBackupDialog,
  ScheduleDialog
} from './backups/BackupDialogs';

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
      return cron || 'Custom schedule';
  }
};

const VMBackupsTab = ({ vmId, vmStatus }) => {
  const vmIsRunning = vmStatus === 'running';
  const backupBlockedReason = vmIsRunning
    ? 'Stop the VM before creating a backup. Disk is locked while the VM runs.'
    : null;
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(emptyCreateForm);

  const [restoreTarget, setRestoreTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [scheduleDialog, setScheduleDialog] = useState({
    open: false,
    mode: 'create',
    form: emptyScheduleForm
  });
  const [deleteScheduleTarget, setDeleteScheduleTarget] = useState(null);
  // Tracks a user-clicked Refresh so its button spinner reflects THAT action only.
  // backupsQ keeps notifyOnNetworkStatusChange:true (for progress polling), so
  // backupsQ.loading pulses on every 3s poll during an active backup — binding the
  // button to it made the Refresh control flicker constantly.
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const backupsQ = useBackupsQuery({
    variables: { vmId },
    skip: !vmId,
    notifyOnNetworkStatusChange: true,
    pollInterval: 0
  });
  const schedulesQ = useBackupSchedulesQuery({
    variables: { vmId },
    skip: !vmId
  });

  const backups = backupsQ.data?.backups?.backups ?? [];
  const schedules = schedulesQ.data?.backupSchedules?.schedules ?? [];

  // Apollo binds refetch/startPolling/stopPolling to the observable query, so
  // these references are stable across renders — depending on THEM (instead of
  // the whole query result object, whose identity changes on every poll tick)
  // avoids tearing down and re-creating the socket/polling effects repeatedly.
  const { refetch: refetchBackups, startPolling, stopPolling } = backupsQ;
  const { refetch: refetchSchedules } = schedulesQ;

  const showProgress = hasActiveBackup(backups);

  useEffect(() => {
    if (showProgress) startPolling?.(3000);
    else stopPolling?.();
    return () => stopPolling?.();
  }, [showProgress, startPolling, stopPolling]);

  // Live updates from backend BackupEventManager — saves a round-trip
  // compared to the 3s poll once the backup finishes.
  useEffect(() => {
    if (!vmId) return undefined;
    const socketService = getSocketService();
    const unsubBackups = socketService.subscribeToAllResourceEvents(
      'backups',
      (_action, event) => {
        if (event?.data?.vmId !== vmId) return;
        refetchBackups().catch(() => {});
      },
      // The backend (BackupService) emits the run lifecycle as
      // backups:started|completed|failed in addition to create/update/delete.
      // Without this override subscribeToAllResourceEvents defaults to only
      // create/update/delete, so a finishing backup would never push a refetch
      // (we'd be stuck waiting on the 3s poll). Matches events/page.js.
      ['create', 'update', 'delete', 'started', 'completed', 'failed']
    );
    const unsubSchedules = socketService.subscribeToAllResourceEvents(
      'backup_schedules',
      (_action, event) => {
        if (event?.data?.vmId !== vmId) return;
        refetchSchedules().catch(() => {});
      }
    );
    return () => {
      unsubBackups?.();
      unsubSchedules?.();
    };
  }, [vmId, refetchBackups, refetchSchedules]);

  const [createBackup, createBackupState] = useCreateBackupMutation();
  const [restoreBackup, restoreBackupState] = useRestoreBackupMutation();
  const [deleteBackup, deleteBackupState] = useDeleteBackupMutation();
  const [createSchedule, createScheduleState] =
    useCreateBackupScheduleMutation();
  const [updateSchedule, updateScheduleState] =
    useUpdateBackupScheduleMutation();
  const [deleteSchedule, deleteScheduleState] =
    useDeleteBackupScheduleMutation();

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
            diskPaths: []
          }
        }
      });
      const r = res.data?.createBackup;
      if (r?.success) {
        toast({
          title: 'Backup started',
          description: 'Progress will appear in the list below.'
        });
        setCreateOpen(false);
        setCreateForm(emptyCreateForm);
        backupsQ.refetch();
      } else {
        toast({
          title: 'Could not start backup',
          description: r?.error || 'Unknown error',
          variant: 'destructive'
        });
      }
    } catch (err) {
      toast({
        title: 'Backup failed',
        description: err?.message || 'Unknown error',
        variant: 'destructive'
      });
    }
  };

  const onConfirmRestore = async () => {
    if (!restoreTarget) return;
    try {
      const res = await restoreBackup({
        variables: {
          input: {
            vmId,
            backupId: restoreTarget.backupId,
            diskPaths: [],
            overwriteExisting: true
          }
        }
      });
      const r = res.data?.restoreBackup;
      if (r?.success) {
        toast({
          title: 'Restore started',
          description: 'The VM is being restored from backup.'
        });
      } else {
        toast({
          title: 'Restore failed',
          description: r?.error || 'Unknown error',
          variant: 'destructive'
        });
      }
    } catch (err) {
      toast({
        title: 'Restore failed',
        description: err?.message || 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setRestoreTarget(null);
    }
  };

  const onConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteBackup({
        variables: {
          input: { vmId, backupId: deleteTarget.id }
        }
      });
      const r = res.data?.deleteBackup;
      if (r?.success) {
        toast({ title: 'Backup deleted' });
        backupsQ.refetch();
      } else {
        toast({
          title: 'Delete failed',
          description: r?.message || 'Unknown error',
          variant: 'destructive'
        });
      }
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: err?.message || 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setDeleteTarget(null);
    }
  };

  const openCreateSchedule = () =>
    setScheduleDialog({
      open: true,
      mode: 'create',
      form: emptyScheduleForm
    });

  const openEditSchedule = (s) =>
    setScheduleDialog({
      open: true,
      mode: 'edit',
      form: {
        id: s.id,
        presetId: matchPreset(SCHEDULE_PRESETS, s.type, s.compression),
        cronExpression: s.cronExpression,
        retentionCount: s.retentionCount,
        label: s.label || '',
        enabled: s.enabled
      }
    });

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
              enabled: f.enabled
            }
          }
        });
        toast({ title: 'Schedule created' });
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
              enabled: f.enabled
            }
          }
        });
        toast({ title: 'Schedule updated' });
      }
      setScheduleDialog({ open: false, mode: 'create', form: emptyScheduleForm });
      schedulesQ.refetch();
    } catch (err) {
      toast({
        title: 'Could not save schedule',
        description: err?.message || 'Unknown error',
        variant: 'destructive'
      });
    }
  };

  const onConfirmDeleteSchedule = async () => {
    if (!deleteScheduleTarget) return;
    try {
      const res = await deleteSchedule({
        variables: { id: deleteScheduleTarget.id }
      });
      const r = res.data?.deleteBackupSchedule;
      if (r?.success) {
        toast({ title: 'Schedule deleted' });
        schedulesQ.refetch();
      } else {
        toast({
          title: 'Delete failed',
          description: r?.message || 'Unknown error',
          variant: 'destructive'
        });
      }
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: err?.message || 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setDeleteScheduleTarget(null);
    }
  };

  const columns = useMemo(
    () => [
      {
        id: 'type',
        header: 'Type',
        width: 140,
        cell: ({ row }) => (
          <Badge tone="neutral" icon={<Archive size={12} />}>
            {row.type}
          </Badge>
        )
      },
      {
        id: 'status',
        header: 'Status',
        width: 220,
        cell: ({ row }) => {
          if (row.status === 'IN_PROGRESS' || row.status === 'PENDING') {
            const pct = row.progressPercent ?? 0;
            return (
              <div style={{ minWidth: 180 }}>
                <Progress value={pct} tone="sky" shimmer showValue />
              </div>
            );
          }
          const badge = (
            <Badge
              tone={STATUS_TONE[row.status] || 'neutral'}
              icon={
                row.status === 'COMPLETED' ? (
                  <CheckCircle size={12} />
                ) : row.status === 'FAILED' ? (
                  <AlertTriangle size={12} />
                ) : undefined
              }>
              {row.status.replace('_', ' ').toLowerCase()}
            </Badge>
          );
          // Surface the recorded failure reason instead of hiding it behind a bare
          // "failed" badge.
          if (row.status === 'FAILED' && row.errorMessage) {
            return (
              <Tooltip content={row.errorMessage}>
                <span>{badge}</span>
              </Tooltip>
            );
          }
          return badge;
        }
      },
      {
        id: 'totalSize',
        header: 'Size',
        width: 120,
        align: 'right',
        sortable: true,
        cell: ({ row }) => formatBytes(row.totalSize)
      },
      {
        id: 'durationMs',
        header: 'Duration',
        width: 110,
        align: 'right',
        cell: ({ row }) => formatDuration(row.durationMs)
      },
      {
        id: 'description',
        header: 'Description',
        cell: ({ row }) => (
          <span style={{ opacity: row.description ? 1 : 0.5 }}>
            {row.description || '—'}
          </span>
        )
      },
      {
        id: 'createdAt',
        header: 'Created',
        width: 180,
        sortable: true,
        cell: ({ row }) => formatDate(row.createdAt)
      },
      {
        id: 'actions',
        header: '',
        width: 200,
        align: 'right',
        cell: ({ row }) => (
          <ResponsiveStack direction="row" gap={1} justify="end">
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCcw size={12} />}
              disabled={row.status !== 'COMPLETED'}
              onClick={() => setRestoreTarget(row)}>
              Restore
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 size={12} />}
              disabled={row.status === 'IN_PROGRESS'}
              onClick={() => setDeleteTarget(row)}
            />
          </ResponsiveStack>
        )
      }
    ],
    []
  );

  const enabledSchedule = schedules.find((s) => s.enabled) || null;

  const isInitialLoading =
    backupsQ.loading && !backupsQ.data && !backupsQ.error;

  if (isInitialLoading) {
    return (
      <ResponsiveStack direction="col" gap={6}>
        <Card variant="default" spotlight={false} glow={false}>
          <LoadingOverlay label="Loading backups…" />
        </Card>
      </ResponsiveStack>
    );
  }

  if (backupsQ.error) {
    return (
      <ResponsiveStack direction="col" gap={6}>
        <Alert
          tone="danger"
          icon={<AlertTriangle size={14} />}
          title="Could not load backups"
          actions={
            <Button
              size="sm"
              variant="primary"
              icon={<RefreshCw size={14} />}
              onClick={() => backupsQ.refetch()}>
              Retry
            </Button>
          }>
          {backupsQ.error.message}
        </Alert>
      </ResponsiveStack>
    );
  }

  const onQuickEnableAutoBackup = async () => {
    try {
      await createSchedule({
        variables: {
          input: {
            vmId,
            type: 'FULL',
            compression: 'QCOW2',
            cronExpression: '0 2 * * *',
            retentionCount: 7,
            label: 'Daily Auto-Backup',
            enabled: true
          }
        }
      });
      toast({
        title: 'Auto-backup enabled',
        description: 'This desktop will be backed up daily at 02:00 (keeping last 7).'
      });
      schedulesQ.refetch();
    } catch (err) {
      toast({
        title: 'Could not enable auto-backup',
        description: err?.message || 'Unknown error',
        variant: 'destructive'
      });
    }
  };

  const onToggleSchedule = async (s, nextEnabled) => {
    try {
      await updateSchedule({
        variables: {
          id: s.id,
          input: {
            type: s.type,
            compression: s.compression,
            cronExpression: s.cronExpression,
            retentionCount: s.retentionCount,
            label: s.label || undefined,
            enabled: nextEnabled
          }
        }
      });
      toast({ title: nextEnabled ? 'Schedule enabled' : 'Schedule paused' });
      schedulesQ.refetch();
    } catch (err) {
      toast({
        title: 'Could not update schedule',
        description: err?.message || 'Unknown error',
        variant: 'destructive'
      });
    }
  };

  return (
    <ResponsiveStack direction="col" gap={6}>
      <Card
        variant="default"
        spotlight={false}
        glow={false}
        leadingIcon={enabledSchedule ? <ShieldCheck size={18} /> : <Sparkles size={18} />}
        leadingIconTone={enabledSchedule ? 'emerald' : 'amber'}
        title={
          <ResponsiveStack direction="row" gap={2} align="center" wrap>
            <span>{enabledSchedule ? 'Auto-Backup Protected' : 'Autopilot Backup'}</span>
            <Badge tone={enabledSchedule ? 'success' : 'warning'}>
              {enabledSchedule ? humanizeCron(enabledSchedule.cronExpression) : 'Not protected'}
            </Badge>
          </ResponsiveStack>
        }
        description={
          enabledSchedule
            ? `Keeping last ${enabledSchedule.retentionCount} backups${enabledSchedule.nextRunAt ? ` · Next run ${formatDate(enabledSchedule.nextRunAt)}` : ''}`
            : 'Turn on hands-free nightly protection in 1 click. No cron expressions required.'
        }
        footer={
          <ResponsiveStack direction="row" gap={2} align="center" wrap>
            {enabledSchedule ? (
              <Button
                size="sm"
                variant="secondary"
                icon={<Pencil size={14} />}
                onClick={() => openEditSchedule(enabledSchedule)}>
                Adjust schedule
              </Button>
            ) : (
              <Button
                size="sm"
                variant="primary"
                icon={<Sparkles size={14} />}
                loading={createScheduleState.loading}
                onClick={onQuickEnableAutoBackup}>
                Enable Daily Auto-Backup (02:00 · keep 7)
              </Button>
            )}
          </ResponsiveStack>
        }
      />

      <Card
        variant="default"
        spotlight={false}
        glow={false}
        leadingIcon={<Database size={18} />}
        leadingIconTone="sky"
        title={
          <ResponsiveStack direction="row" gap={2} align="center" wrap>
            <span>Backups</span>
            {showProgress ? (
              <Badge tone="info" pulse icon={<RefreshCw size={12} />}>
                Backup in progress
              </Badge>
            ) : null}
          </ResponsiveStack>
        }
        description={
          <ResponsiveStack direction="row" gap={3} wrap align="center">
            <span>
              {backups.length} backup{backups.length === 1 ? '' : 's'}
            </span>
            {backups.length > 0 ? (
              <span style={{ opacity: 0.7 }}>
                total size{' '}
                {formatBytes(
                  backups.reduce((acc, b) => acc + Number(b.totalSize || 0), 0)
                )}
              </span>
            ) : null}
          </ResponsiveStack>
        }
        footer={
          <ResponsiveStack direction="row" gap={2} wrap>
            {backupBlockedReason ? (
              <Tooltip content={backupBlockedReason}>
                <span>
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Plus size={14} />}
                    disabled>
                    Create backup
                  </Button>
                </span>
              </Tooltip>
            ) : (
              <Button
                size="sm"
                variant="primary"
                icon={<Plus size={14} />}
                onClick={() => setCreateOpen(true)}
                disabled={showProgress}>
                Create backup
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={14} />}
              onClick={async () => {
                setManualRefreshing(true);
                try {
                  await Promise.all([backupsQ.refetch(), schedulesQ.refetch()]);
                } finally {
                  setManualRefreshing(false);
                }
              }}
              loading={manualRefreshing}>
              Refresh
            </Button>
          </ResponsiveStack>
        }
      />

      {backupBlockedReason ? (
        <Alert tone="info" title="Desktop must be powered off to create a backup">
          {backupBlockedReason}
        </Alert>
      ) : null}

      {backups.length === 0 ? (
        <EmptyState
          variant="dashed"
          icon={<HardDrive size={18} />}
          title="No backups yet"
          description="Create your first backup to protect this desktop against data loss."
          actions={
            backupBlockedReason ? (
              <Tooltip content={backupBlockedReason}>
                <span>
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Plus size={14} />}
                    disabled>
                    Create backup
                  </Button>
                </span>
              </Tooltip>
            ) : (
              <Button
                size="sm"
                variant="primary"
                icon={<Plus size={14} />}
                onClick={() => setCreateOpen(true)}>
                Create backup
              </Button>
            )
          }
        />
      ) : (
        <Card variant="default" spotlight={false} glow={false}>
          <DataTable
            rows={backups}
            columns={columns}
            rowId={(row) => row.id}
            defaultDensity="compact"
          />
        </Card>
      )}

      <Card
        variant="default"
        spotlight={false}
        glow={false}
        leadingIcon={<CalendarClock size={18} />}
        leadingIconTone="purple"
        title="Scheduled backups"
        description={
          schedules.length === 0
            ? 'Set up hands-free automatic backups on your preferred cadence.'
            : `${schedules.length} schedule${schedules.length === 1 ? '' : 's'}`
        }
        footer={
          <Button
            size="sm"
            variant="secondary"
            icon={<Plus size={14} />}
            onClick={openCreateSchedule}>
            New schedule
          </Button>
        }>
        {schedules.length === 0 ? null : (
          <ResponsiveStack direction="col" gap={2}>
            {schedules.map((s) => (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 12,
                  alignItems: 'center',
                  padding: 10,
                  borderRadius: 10,
                  background: 'rgb(var(--harbor-bg-elev-1))',
                  border: '1px solid var(--harbor-border-subtle)'
                }}>
                <Switch
                  checked={s.enabled}
                  disabled={updateScheduleState.loading}
                  onChange={(e) => onToggleSchedule(s, e.target.checked)}
                />
                <Badge tone="neutral" icon={<Archive size={12} />}>
                  {s.type}
                </Badge>
                <Tooltip content={`Cron: ${s.cronExpression}`}>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>
                    {humanizeCron(s.cronExpression)}
                  </span>
                </Tooltip>
                {s.label ? (
                  <span style={{ opacity: 0.75, fontSize: 12 }}>{s.label}</span>
                ) : null}
                <span style={{ opacity: 0.6, fontSize: 12 }}>
                  keep last {s.retentionCount}
                </span>
                {s.nextRunAt ? (
                  <span style={{ opacity: 0.6, fontSize: 12 }}>
                    <Clock
                      size={11}
                      style={{ verticalAlign: -1, marginRight: 4 }}
                    />
                    next {formatDate(s.nextRunAt)}
                  </span>
                ) : null}
                <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Pencil size={12} />}
                    onClick={() => openEditSchedule(s)}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Trash2 size={12} />}
                    onClick={() => setDeleteScheduleTarget(s)}
                  />
                </div>
              </div>
            ))}
          </ResponsiveStack>
        )}
      </Card>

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
        onConfirm={onConfirmRestore}
        loading={restoreBackupState.loading}
      />

      <DeleteBackupDialog
        target={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={onConfirmDelete}
        loading={deleteBackupState.loading}
      />

      <ScheduleDialog
        dialog={scheduleDialog}
        setDialog={setScheduleDialog}
        onSave={onSaveSchedule}
        loading={createScheduleState.loading || updateScheduleState.loading}
      />

      <DeleteScheduleDialog
        target={deleteScheduleTarget}
        onClose={() => setDeleteScheduleTarget(null)}
        onConfirm={onConfirmDeleteSchedule}
        loading={deleteScheduleState.loading}
      />
    </ResponsiveStack>
  );
};

export default VMBackupsTab;
