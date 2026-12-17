import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  FormField,
  NumberField,
  Progress,
  ResponsiveStack,
  Switch,
  Textarea,
  TextField
} from '@infinibay/harbor';
import { Play, RotateCcw, Shield, Trash2 } from 'lucide-react';
import { BackupPresetPicker } from './BackupPresetPicker';
import {
  emptyScheduleForm,
  formatBytes,
  formatDate,
  MANUAL_PRESETS,
  SCHEDULE_PRESETS
} from './helpers';

export function CreateBackupDialog({
  open,
  onClose,
  form,
  setForm,
  onSubmit,
  loading
}) {
  return (
    <Dialog open={open} onClose={onClose} size="md">
      <DialogTitle>Create backup</DialogTitle>
      <DialogDescription>
        A new backup will be created from the desktop's current disks.
      </DialogDescription>
      <DialogBody>
        <ResponsiveStack direction="col" gap={3}>
          <BackupPresetPicker
            presets={MANUAL_PRESETS}
            value={form.presetId}
            onChange={(id) => setForm((f) => ({ ...f, presetId: id }))}
          />
          <Textarea
            label="Description (optional)"
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
            placeholder="e.g. before upgrading Postgres to 17"
            maxChars={200}
          />
        </ResponsiveStack>
      </DialogBody>
      <DialogButtons align="end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          icon={<Play size={14} />}
          onClick={onSubmit}
          loading={loading}>
          Start backup
        </Button>
      </DialogButtons>
    </Dialog>
  );
}

export function RestoreBackupDialog({ target, onClose, onConfirm, loading }) {
  return (
    <Dialog open={!!target} onClose={onClose} size="md">
      <DialogTitle>Restore from backup</DialogTitle>
      <DialogDescription>
        {target
          ? `Restore this VM to the state of backup ${target.backupId}? Current disks will be overwritten.`
          : ''}
      </DialogDescription>
      <DialogBody>
        {target ? (
          <ResponsiveStack direction="col" gap={3}>
            <Alert
              tone="warning"
              icon={<Shield size={14} />}
              title="Irreversible action">
              The VM should be stopped before restoring. Any changes made after
              the backup ({formatDate(target.createdAt)}) will be lost.
            </Alert>
            {target.disks?.length ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 12, opacity: 0.7 }}>
                  Disks to restore ({target.disks.length})
                </span>
                {target.disks.map((d, i) => (
                  <div
                    key={d.sourcePath || i}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                      fontSize: 12,
                      fontFamily: 'monospace'
                    }}>
                    <span
                      style={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap'
                      }}>
                      {d.sourcePath}
                    </span>
                    <span style={{ opacity: 0.6, flexShrink: 0 }}>
                      {formatBytes(d.backupSize ?? d.originalSize)}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
            {loading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <Progress tone="sky" shimmer />
                <span style={{ fontSize: 12, opacity: 0.7 }}>
                  Restoring… this can take a few minutes. Keep this dialog open.
                </span>
              </div>
            ) : null}
          </ResponsiveStack>
        ) : null}
      </DialogBody>
      <DialogButtons align="end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="destructive"
          icon={<RotateCcw size={14} />}
          onClick={onConfirm}
          loading={loading}>
          Restore now
        </Button>
      </DialogButtons>
    </Dialog>
  );
}

export function DeleteBackupDialog({ target, onClose, onConfirm, loading }) {
  return (
    <Dialog open={!!target} onClose={onClose} size="sm">
      <DialogTitle>Delete backup</DialogTitle>
      <DialogDescription>
        {target
          ? `Delete backup from ${formatDate(target.createdAt)}? The files on disk will be removed.`
          : ''}
      </DialogDescription>
      <DialogButtons align="end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="destructive"
          icon={<Trash2 size={14} />}
          onClick={onConfirm}
          loading={loading}>
          Delete
        </Button>
      </DialogButtons>
    </Dialog>
  );
}

const SIMPLE_CRON_PRESETS = [
  { label: 'Daily at 02:00', cron: '0 2 * * *' },
  { label: 'Weekly (Sun 02:00)', cron: '0 2 * * 0' },
  { label: 'Every 6 hours', cron: '0 */6 * * *' },
  { label: 'Monthly (1st 03:00)', cron: '0 3 1 * *' },
];

export function ScheduleDialog({ dialog, setDialog, onSave, loading }) {
  const [showCustomCron, setShowCustomCron] = useState(false);
  const closeDialog = () => {
    setShowCustomCron(false);
    setDialog({ open: false, mode: 'create', form: emptyScheduleForm });
  };
  const isPresetCron = SIMPLE_CRON_PRESETS.some((p) => p.cron === dialog.form.cronExpression);
  const activePresets = SCHEDULE_PRESETS.filter((p) => !p.disabled);

  return (
    <Dialog open={dialog.open} onClose={closeDialog} size="md">
      <DialogTitle>
        {dialog.mode === 'create' ? 'New backup schedule' : 'Edit schedule'}
      </DialogTitle>
      <DialogDescription>
        Choose how often this desktop should be backed up automatically.
      </DialogDescription>
      <DialogBody>
        <ResponsiveStack direction="col" gap={3}>
          <FormField label="Label" optional>
            <TextField
              value={dialog.form.label}
              onChange={(e) =>
                setDialog((d) => ({
                  ...d,
                  form: { ...d.form, label: e.target.value }
                }))
              }
              placeholder="e.g. Nightly backup"
            />
          </FormField>
          <BackupPresetPicker
            presets={activePresets}
            value={dialog.form.presetId}
            onChange={(id) =>
              setDialog((d) => ({
                ...d,
                form: { ...d.form, presetId: id }
              }))
            }
          />
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-fg">Frequency</span>
              <button
                type="button"
                className="text-xs text-accent hover:underline"
                onClick={() => setShowCustomCron((v) => !v)}
              >
                {showCustomCron || !isPresetCron ? 'Hide custom cron' : 'Custom cron…'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {SIMPLE_CRON_PRESETS.map((preset) => {
                const selected = dialog.form.cronExpression === preset.cron;
                return (
                  <Button
                    key={preset.cron}
                    type="button"
                    size="sm"
                    variant={selected ? 'primary' : 'secondary'}
                    onClick={() =>
                      setDialog((d) => ({
                        ...d,
                        form: { ...d.form, cronExpression: preset.cron }
                      }))
                    }
                  >
                    {preset.label}
                  </Button>
                );
              })}
            </div>
            {(showCustomCron || !isPresetCron) ? (
              <FormField
                label="Custom cron expression"
                helper="Minute Hour Day Month Weekday — e.g. 0 2 * * * = daily at 02:00"
              >
                <TextField
                  value={dialog.form.cronExpression}
                  onChange={(e) =>
                    setDialog((d) => ({
                      ...d,
                      form: { ...d.form, cronExpression: e.target.value }
                    }))
                  }
                  placeholder="0 2 * * *"
                />
              </FormField>
            ) : null}
          </div>
          <NumberField
            label="Retention (keep last N)"
            value={dialog.form.retentionCount}
            min={1}
            max={365}
            onChange={(v) =>
              setDialog((d) => ({
                ...d,
                form: { ...d.form, retentionCount: v }
              }))
            }
          />
          <Switch
            label="Enabled"
            description="If off, the schedule won't fire."
            checked={dialog.form.enabled}
            onChange={(e) =>
              setDialog((d) => ({
                ...d,
                form: { ...d.form, enabled: e.target.checked }
              }))
            }
          />
        </ResponsiveStack>
      </DialogBody>
      <DialogButtons align="end">
        <Button variant="secondary" onClick={closeDialog}>
          Cancel
        </Button>
        <Button variant="primary" onClick={onSave} loading={loading}>
          {dialog.mode === 'create' ? 'Create' : 'Save'}
        </Button>
      </DialogButtons>
    </Dialog>
  );
}

export function DeleteScheduleDialog({ target, onClose, onConfirm, loading }) {
  return (
    <Dialog open={!!target} onClose={onClose} size="sm">
      <DialogTitle>Delete schedule</DialogTitle>
      <DialogDescription>
        {target
          ? `Delete schedule "${target.label || target.cronExpression}"? Existing backups are kept.`
          : ''}
      </DialogDescription>
      <DialogButtons align="end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="destructive"
          icon={<Trash2 size={14} />}
          onClick={onConfirm}
          loading={loading}>
          Delete
        </Button>
      </DialogButtons>
    </Dialog>
  );
}
