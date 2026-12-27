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
  EmptyState,
  ResponsiveStack,
  Skeleton,
  Switch,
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

const DepartmentSharedStorageTab = ({ department, onChanged }) => {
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
      onChanged?.();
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
      onChanged?.();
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
  const barTone = usedPct >= 90 ? 'bg-danger' : usedPct >= 75 ? 'bg-warning' : 'bg-accent';

  return (
    <div className="space-y-5">
      {/* 1. Shared Department Drive Header + Usage + Quota */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
              <HardDrive size={17} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-fg">Department Shared Drive</h2>
                <Badge tone={storage?.enabled ? 'success' : 'neutral'}>
                  {storage?.enabled ? 'Active' : 'Disabled'}
                </Badge>
              </div>
              <p className="text-xs text-fg-muted mt-0.5">
                {storage?.enabled
                  ? `${formatBytes(storage.usedBytes)} used of ${storage.quotaGB} GB · ${storage.fileCount} ${storage.fileCount === 1 ? 'file' : 'files'}`
                  : 'Enable a shared folder accessible across all desktops in this department.'}
              </p>
            </div>
          </div>

          <Switch
            label={storage?.enabled ? 'Enabled' : 'Enable shared drive'}
            checked={Boolean(storage?.enabled)}
            disabled={updating}
            onChange={(e) => handleToggle(e.target.checked)}
          />
        </div>

        {storage?.enabled ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end pt-3 border-t border-border-subtle text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono">
                <span className="text-fg-muted">Used: {formatBytes(storage.usedBytes)}</span>
                <span className="text-fg font-semibold">Quota: {storage.quotaGB} GB ({usedPct}%)</span>
              </div>
              <div className="h-2 w-full rounded-full bg-surface-3 overflow-hidden">
                <div
                  className={`h-full rounded-full ${barTone}`}
                  style={{ width: `${Math.max(usedPct > 0 ? 4 : 0, usedPct)}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-fg-subtle pt-1">
                <span>Host: {storage.hostPath}</span>
                <span>Tag: {storage.mountTag}</span>
              </div>
            </div>

            <div className="flex items-end gap-2 md:justify-end">
              <div className="w-40">
                <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                  Drive Quota (GB)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  step={50}
                  value={quotaGB}
                  onChange={(e) => setQuotaGB(Math.max(1, Number(e.target.value) || 100))}
                  className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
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
                Save Quota
              </Button>
            </div>
          </div>
        ) : null}
      </div>

      {/* 2. Desktop Access & Sync */}
      {storage?.enabled ? (
        <div className="studio-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-fg">How Desktops Access It</h3>
              <p className="text-xs text-fg-muted mt-0.5">
                Mounts VirtIO-9p on Linux VMs and syncs files to Windows 11 / 10 VMs via Infinibay Agent.
              </p>
            </div>
            <Button
              size="sm"
              variant="primary"
              icon={<PlugZap size={14} />}
              loading={mounting}
              onClick={handleMountAndSync}
            >
              Mount &amp; Sync on Running VMs
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
                  <Terminal size={13} className="text-emerald-400" /> Linux (Ubuntu, Fedora)
                </span>
                <Badge tone="success">VirtIO-9p</Badge>
              </div>
              <p className="text-fg-muted leading-relaxed">
                Auto-mounted at <code className="px-1 py-0.5 rounded bg-surface-2 font-mono text-[11px] text-fg">/mnt/shared</code> and{' '}
                <code className="px-1 py-0.5 rounded bg-surface-2 font-mono text-[11px] text-fg">~/Desktop/Shared</code> using tag{' '}
                <code className="px-1 py-0.5 rounded bg-surface-2 font-mono text-[11px] text-fg">{storage.mountTag}</code>.
              </p>
            </div>

            <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
                  <Monitor size={13} className="text-sky-400" /> Windows 11 / 10
                </span>
                <Badge tone="info">Agent Sync</Badge>
              </div>
              <p className="text-fg-muted leading-relaxed">
                Synced to <code className="px-1 py-0.5 rounded bg-surface-2 font-mono text-[11px] text-fg">C:\Users\Public\Desktop\Shared</code> via Infinibay Agent. Click Mount &amp; Sync anytime to push new files.
              </p>
            </div>
          </div>

          {mountResult ? (
            <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-3 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-medium text-fg">
                {mountResult.errors?.length ? (
                  <AlertCircle size={14} className="text-warning shrink-0" />
                ) : (
                  <CheckCircle2 size={14} className="text-success shrink-0" />
                )}
                <span>
                  Mounted &amp; synced on {mountResult.mountedCount}{' '}
                  {mountResult.mountedCount === 1 ? 'desktop' : 'desktops'}
                  {mountResult.skippedCount > 0 ? ` · ${mountResult.skippedCount} skipped` : ''}
                </span>
              </div>
              {mountResult.errors?.length ? (
                <ul className="list-disc pl-5 text-warning space-y-0.5">
                  {mountResult.errors.map((err, idx) => (
                    <li key={idx} className="break-words">
                      {err}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 3. Folders & Files */}
      {storage?.enabled ? (
        <div className="studio-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-fg">Folders &amp; Files</h3>
              <p className="text-xs text-fg-muted mt-0.5">
                Organize shared team assets, datasets, and documents (up to 25 MB per web upload).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                placeholder="New folder name…"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateFolder();
                }}
                className="h-8 w-44 rounded-md border border-border-default bg-surface-1 px-2.5 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
              />
              <Button
                size="sm"
                variant="secondary"
                icon={<FolderPlus size={13} />}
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
                variant="primary"
                icon={<Upload size={13} />}
                loading={uploadingFile}
                disabled={uploadingFile}
                onClick={() => fileInputRef.current?.click()}
              >
                Upload File
              </Button>
            </div>
          </div>

          {storage.entries?.length ? (
            <div className="space-y-1.5">
              {storage.entries.map((entry) => (
                <div
                  key={entry.name}
                  className="rounded-lg border border-border-subtle bg-surface-1/60 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {entry.isDirectory ? (
                      <Folder size={14} className="text-amber-400 shrink-0" />
                    ) : (
                      <File size={14} className="text-sky-400 shrink-0" />
                    )}
                    <span className="font-medium text-fg truncate">{entry.name}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-fg-muted">
                    <span className="font-mono">
                      {entry.isDirectory ? 'Folder' : formatBytes(entry.sizeBytes)}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 size={13} />}
                      aria-label={`Delete ${entry.name}`}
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
              description="Create folders here (e.g. Assets, Datasets, Models) so everyone in the department sees them."
            />
          )}
        </div>
      ) : null}
    </div>
  );
};

export default DepartmentSharedStorageTab;
