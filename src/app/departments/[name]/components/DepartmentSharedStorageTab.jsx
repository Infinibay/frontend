'use client';

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  AlertCircle,
  CheckCircle2,
  File,
  Folder,
  FolderPlus,
  HardDrive,
  Monitor,
  PlugZap,
  Save,
  Terminal,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  NumberField,
  Progress,
  ResponsiveStack,
  Skeleton,
  Switch,
  TextField,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import {
  CREATE_DEPT_SHARED_FOLDER_M,
  DELETE_DEPT_SHARED_ENTRY_M,
  DEPARTMENT_SHARED_STORAGE_Q,
  MOUNT_DEPT_SHARED_STORAGE_M,
  UPDATE_DEPT_SHARED_STORAGE_M,
  UPLOAD_DEPT_SHARED_FILE_M,
} from './departmentGql';

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const formatBytes = (bytes) => {
  const n = Number(bytes || 0);
  if (!n) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let v = n;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${units[i]}`;
};

const DepartmentSharedStorageTab = ({ department }) => {
  const [quotaGB, setQuotaGB] = useState(100);
  const [newFolderName, setNewFolderName] = useState('');
  const [deletingName, setDeletingName] = useState(null);
  const [mountResult, setMountResult] = useState(null);
  const fileInputRef = useRef(null);

  const { data, loading, refetch } = useQuery(DEPARTMENT_SHARED_STORAGE_Q, {
    variables: { departmentId: department?.id },
    skip: !department?.id,
    fetchPolicy: 'cache-and-network',
  });

  const [updateStorage, { loading: updating }] = useMutation(
    UPDATE_DEPT_SHARED_STORAGE_M,
  );
  const [createFolder, { loading: creatingFolder }] = useMutation(
    CREATE_DEPT_SHARED_FOLDER_M,
  );
  const [uploadFile, { loading: uploadingFile }] = useMutation(
    UPLOAD_DEPT_SHARED_FILE_M,
  );
  const [deleteEntry] = useMutation(DELETE_DEPT_SHARED_ENTRY_M);
  const [mountSharedStorage, { loading: mounting }] = useMutation(
    MOUNT_DEPT_SHARED_STORAGE_M,
  );

  const storage = data?.departmentSharedStorage;

  useEffect(() => {
    if (storage?.quotaGB) setQuotaGB(storage.quotaGB);
  }, [storage?.quotaGB]);

  const handleToggle = async (enabled) => {
    try {
      await updateStorage({
        variables: { departmentId: department.id, input: { enabled } },
      });
      setMountResult(null);
      toast.success(enabled ? 'Shared drive enabled' : 'Shared drive disabled');
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not update shared storage');
    }
  };

  const handleSaveQuota = async () => {
    try {
      await updateStorage({
        variables: {
          departmentId: department.id,
          input: { quotaGB: Number(quotaGB) },
        },
      });
      toast.success(`Quota updated to ${quotaGB} GB`);
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not update quota');
    }
  };

  const handleMountAndSync = async () => {
    try {
      const { data: resData } = await mountSharedStorage({
        variables: { departmentId: department.id },
      });
      const result = resData?.mountDepartmentSharedStorage;
      setMountResult(result || null);

      if (!result) return;
      const { mountedCount, skippedCount, errors } = result;
      if (errors?.length > 0 && mountedCount === 0) {
        toast.error(`Mount & sync failed on ${errors.length} desktop(s)`);
      } else if (mountedCount > 0 && errors?.length > 0) {
        toast.warning(
          `Mounted/synced on ${mountedCount} desktop(s), with ${errors.length} error(s)`,
        );
      } else if (mountedCount > 0) {
        toast.success(
          `Mounted & synced shared drive on ${mountedCount} running desktop(s)`,
        );
      } else if (skippedCount > 0) {
        toast.info(
          `No eligible running desktops found (${skippedCount} desktop(s) skipped)`,
        );
      } else {
        toast.info('No running desktops in this department right now');
      }
    } catch (err) {
      toast.error(err?.message || 'Could not mount or sync shared drive on desktops');
    }
  };

  const handleCreateFolder = async () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) return;
    try {
      await createFolder({
        variables: { departmentId: department.id, name: trimmed },
      });
      toast.success(`Folder "${trimmed}" created`);
      setNewFolderName('');
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not create folder');
    }
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error('File exceeds the 25 MB upload limit');
      return;
    }

    try {
      const contentBase64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          const commaIdx = result.indexOf(',');
          resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
        };
        reader.onerror = () => reject(new Error('Could not read selected file'));
        reader.readAsDataURL(file);
      });

      await uploadFile({
        variables: {
          departmentId: department.id,
          fileName: file.name,
          contentBase64,
        },
      });
      toast.success(`Uploaded "${file.name}"`);
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not upload file');
    }
  };

  const handleDelete = async (entryName) => {
    setDeletingName(entryName);
    try {
      await deleteEntry({
        variables: { departmentId: department.id, name: entryName },
      });
      toast.success(`Deleted "${entryName}"`);
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not delete entry');
    } finally {
      setDeletingName(null);
    }
  };

  if (loading && !storage) {
    return (
      <ResponsiveStack direction="col" gap={4}>
        <Skeleton height={140} />
        <Skeleton height={160} />
        <Skeleton height={200} />
      </ResponsiveStack>
    );
  }

  const quotaBytes = (storage?.quotaGB || 100) * 1024 * 1024 * 1024;
  const usedPct = Math.min(
    100,
    Math.round(((storage?.usedBytes || 0) / quotaBytes) * 100),
  );
  const quotaChanged =
    storage?.quotaGB != null && Number(quotaGB) !== Number(storage.quotaGB);

  return (
    <ResponsiveStack direction="col" gap={4}>
      {/* 1. Storage Usage Meter + Enable/Quota Controls */}
      <Card
        variant="default"
        spotlight={false}
        glow={false}
        leadingIcon={<HardDrive size={18} />}
        leadingIconTone="emerald"
        title={
          <ResponsiveStack direction="row" gap={2} align="center">
            <span>Shared Department Drive</span>
            <Badge tone={storage?.enabled ? 'success' : 'neutral'}>
              {storage?.enabled ? 'Active' : 'Disabled'}
            </Badge>
          </ResponsiveStack>
        }
        description={
          storage?.enabled
            ? `${formatBytes(storage.usedBytes)} used of ${storage.quotaGB} GB · ${storage.fileCount} ${storage.fileCount === 1 ? 'file' : 'files'}`
            : 'Enable a shared folder accessible across desktops in this department.'
        }
        footer={
          <ResponsiveStack
            direction="row"
            justify="between"
            align="center"
            wrap
            gap={3}
          >
            <Switch
              label={
                storage?.enabled ? 'Shared drive enabled' : 'Enable shared drive'
              }
              checked={Boolean(storage?.enabled)}
              disabled={updating}
              onChange={(e) => handleToggle(e.target.checked)}
            />
            {storage?.enabled ? (
              <div className="flex items-end gap-2">
                <div className="w-36">
                  <NumberField
                    label="Quota limit (GB)"
                    value={quotaGB}
                    min={1}
                    max={100000}
                    onChange={(v) => setQuotaGB(v || 100)}
                  />
                </div>
                <Button
                  size="sm"
                  variant={quotaChanged ? 'primary' : 'secondary'}
                  icon={<Save size={13} />}
                  loading={updating}
                  disabled={!quotaChanged}
                  onClick={handleSaveQuota}
                >
                  Save
                </Button>
              </div>
            ) : null}
          </ResponsiveStack>
        }
      >
        {storage?.enabled ? (
          <ResponsiveStack direction="col" gap={2.5}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-fg">
                {formatBytes(storage.usedBytes)}{' '}
                <span className="text-fg-muted font-normal">
                  / {storage.quotaGB} GB
                </span>
              </span>
              <span className="text-fg-muted tabular-nums">{usedPct}% used</span>
            </div>
            <Progress
              value={usedPct}
              tone={usedPct >= 85 ? 'warning' : 'purple'}
            />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-fg-muted">
              <span>Host: {storage.hostPath}</span>
              <span>Tag: {storage.mountTag}</span>
            </div>
          </ResponsiveStack>
        ) : null}
      </Card>

      {/* 2. How desktops access it */}
      {storage?.enabled ? (
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Monitor size={18} />}
          leadingIconTone="purple"
          title="How desktops access it"
          description="Attach and mount this shared drive inside department desktops."
          footer={
            <ResponsiveStack
              direction="row"
              justify="between"
              align="center"
              wrap
              gap={3}
            >
              <span className="text-xs text-fg-muted">
                Mounts VirtIO-9p on Linux VMs and syncs files to Windows 11 / 10
                VMs via Infinibay Agent.
              </span>
              <Button
                size="sm"
                variant="primary"
                icon={<PlugZap size={14} />}
                loading={mounting}
                onClick={handleMountAndSync}
              >
                Mount &amp; Sync on Running VMs
              </Button>
            </ResponsiveStack>
          }
        >
          <ResponsiveStack direction="col" gap={3}>
            <div className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-medium text-fg">
                  <Terminal size={14} className="text-emerald-400 shrink-0" />
                  <span>Linux (Ubuntu, Fedora &amp; others)</span>
                </div>
                <Badge tone="success">VirtIO-9p Auto-mount</Badge>
              </div>
              <p className="text-xs text-fg-muted">
                Auto-mounted at{' '}
                <code className="px-1.5 py-0.5 rounded bg-[rgb(var(--harbor-bg-elev-2))] text-fg font-mono text-[11px]">
                  /mnt/shared
                </code>{' '}
                (and{' '}
                <code className="px-1.5 py-0.5 rounded bg-[rgb(var(--harbor-bg-elev-2))] text-fg font-mono text-[11px]">
                  ~/Desktop/Shared
                </code>
                ) via VirtIO-9p using mount tag{' '}
                <code className="px-1.5 py-0.5 rounded bg-[rgb(var(--harbor-bg-elev-2))] text-fg font-mono text-[11px]">
                  {storage.mountTag}
                </code>
                . Desktops that were already running before you enabled the
                drive need one restart so QEMU attaches the shared device.
              </p>
            </div>

            <div className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-medium text-fg">
                  <Monitor size={14} className="text-sky-400 shrink-0" />
                  <span>Windows 11 / 10</span>
                </div>
                <Badge tone="success">Infinibay Agent Sync</Badge>
              </div>
              <p className="text-xs text-fg-muted">
                Synced to{' '}
                <code className="px-1.5 py-0.5 rounded bg-[rgb(var(--harbor-bg-elev-2))] text-fg font-mono text-[11px]">
                  C:\Users\Public\Desktop\Shared
                </code>{' '}
                via Infinibay Agent. Click{' '}
                <span className="font-medium text-fg">
                  Mount &amp; Sync on Running VMs
                </span>{' '}
                anytime to push new or updated department files and client
                uploads to running Windows desktops.
              </p>
            </div>

            {mountResult ? (
              <div className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] p-3 flex flex-col gap-2 text-xs">
                <div className="flex items-center gap-2 font-medium text-fg">
                  {mountResult.errors?.length ? (
                    <AlertCircle size={14} className="text-amber-400 shrink-0" />
                  ) : (
                    <CheckCircle2
                      size={14}
                      className="text-emerald-400 shrink-0"
                    />
                  )}
                  <span>
                    Mounted &amp; synced on {mountResult.mountedCount}{' '}
                    {mountResult.mountedCount === 1 ? 'desktop' : 'desktops'}
                    {mountResult.skippedCount > 0
                      ? ` · ${mountResult.skippedCount} skipped`
                      : ''}
                  </span>
                </div>
                {mountResult.errors?.length ? (
                  <ul className="list-disc pl-5 text-amber-300/90 space-y-0.5">
                    {mountResult.errors.map((err, idx) => (
                      <li key={idx} className="break-words">
                        {err}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </ResponsiveStack>
        </Card>
      ) : null}

      {/* 3. Folder Browser */}
      {storage?.enabled ? (
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          title="Folders & Files"
          description="Create top-level folders to organize team assets, datasets, and shared documents."
          footer={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex-1 min-w-[180px] max-w-xs">
                <TextField
                  placeholder="New folder name…"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateFolder();
                  }}
                />
              </div>
              <Button
                size="sm"
                variant="primary"
                icon={<FolderPlus size={14} />}
                loading={creatingFolder}
                disabled={!newFolderName.trim()}
                onClick={handleCreateFolder}
              >
                New Folder
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleFileSelected}
              />
              <Button
                size="sm"
                variant="secondary"
                icon={<Upload size={14} />}
                loading={uploadingFile}
                disabled={uploadingFile}
                onClick={() => fileInputRef.current?.click()}
              >
                Upload file
              </Button>
            </div>
          }
        >
          {storage.entries?.length ? (
            <div className="flex flex-col gap-1.5">
              {storage.entries.map((entry) => (
                <div
                  key={entry.name}
                  className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {entry.isDirectory ? (
                      <Folder size={14} className="text-amber-400 shrink-0" />
                    ) : (
                      <File size={14} className="text-sky-400 shrink-0" />
                    )}
                    <span className="font-medium text-fg truncate">
                      {entry.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-fg-muted">
                    <span>
                      {entry.isDirectory ? 'Folder' : formatBytes(entry.sizeBytes)}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 size={13} />}
                      loading={deletingName === entry.name}
                      disabled={deletingName === entry.name}
                      onClick={() => handleDelete(entry.name)}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              variant="dashed"
              icon={<Folder size={18} />}
              title="Shared drive is empty"
              description="Create folders here (e.g. Assets, Datasets, Models) so everyone in the department sees them under /mnt/shared."
            />
          )}
        </Card>
      ) : null}
    </ResponsiveStack>
  );
};

export default DepartmentSharedStorageTab;
