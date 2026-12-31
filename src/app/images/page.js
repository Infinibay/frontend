'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import axios from 'axios';
import { toast } from 'sonner';
import { useApolloClient, useMutation } from '@apollo/client/react';
import { getSocketService } from '@/services/socketService';
import {
  Page,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  Progress,
  Skeleton,
  FormattedBytes,
  Alert,
} from '@infinibay/harbor';
import {
  Camera,
  Download,
  Image as ImageIcon,
  Layers,
  RefreshCcw,
  Trash2,
  Upload,
  X as XIcon,
} from 'lucide-react';

import client from '@/apollo-client';
import { getBackendBaseUrl } from '@/lib/backendUrl';
import { PageHeader } from '@/components/common/PageHeader';
import { RowContextMenu } from '@/components/common/RowContextMenu';
import { StudioModal } from '@/components/common/StudioModal';
import { OsIcon } from '@/components/common/OsIcon';
import { StatusChip } from '@/components/common/StatusChip';
import { usePageHeader } from '@/hooks/usePageHeader';
import { useSystemStatus } from '@/hooks/useSystemStatus';
import {
  START_OS_ISO_DOWNLOAD,
  CANCEL_OS_ISO_DOWNLOAD,
  ISO_DOWNLOAD_STATUS,
} from '@/lib/setupOps';
import { createDebugger } from '@/utils/debug';
import {
  DELETE,
  DEPRECATE,
  FILTERS,
  GOLDEN_IMAGES_QUERY,
  PUBLISH,
  RETRY_BUILD,
  familyChip,
  groupIntoFamilies,
  normStatus,
  osLabel,
} from './imagesGql';
import {
  GoldenImageRow,
  CaptureGoldenImageModal,
  buildRowItems,
} from './GoldenImageComponents';

const debug = createDebugger('frontend:pages:images');

const ACTIVE_DOWNLOAD_STATES = new Set([
  'resolving',
  'downloading',
  'verifying',
  'registering',
]);

const BASE_ISO_SPECS = [
  {
    id: 'WINDOWS11',
    value: 'windows11',
    label: 'Windows 11',
    note: 'Enterprise / Pro x64 installer',
    downloadUrl: 'https://www.microsoft.com/software-download/windows11',
    autoDownloadable: false,
  },
  {
    id: 'WINDOWS10',
    value: 'windows10',
    label: 'Windows 10',
    note: 'LTSC / Pro x64 installer',
    downloadUrl: 'https://www.microsoft.com/software-download/windows10ISO',
    autoDownloadable: false,
  },
  {
    id: 'UBUNTU',
    value: 'ubuntu',
    label: 'Ubuntu 24.04 LTS',
    note: 'Desktop x64 installer · Auto-download supported',
    downloadUrl: 'https://ubuntu.com/download/desktop',
    autoDownloadable: true,
  },
  {
    id: 'FEDORA',
    value: 'fedora',
    label: 'Fedora Workstation',
    note: 'Everything netinstall ISO · Auto-download supported',
    downloadUrl:
      'https://download.fedoraproject.org/pub/fedora/linux/releases/41/Everything/x86_64/iso/',
    autoDownloadable: true,
  },
];

function formatSize(bytes) {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let i = 0;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i += 1;
  }
  return `${size.toFixed(2)} ${units[i]}`;
}

export default function ImagesAndIsosPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const apolloClient = useApolloClient();

  const helpConfig = useMemo(
    () => ({
      title: 'Images & ISOs',
      description: 'Single source of truth for base OS installers and sealed immutable Golden Images.',
      icon: <Layers size={20} />,
      sections: [
        {
          id: 'what',
          title: 'What it is',
          content:
            'Base OS ISOs are operating system installers (Windows, Ubuntu, Fedora). Golden Images are immutable sealed disk snapshots that clone into ready desktops in seconds.',
        },
        {
          id: 'when',
          title: 'When to use it',
          content:
            'Auto-download Ubuntu/Fedora or upload a Windows ISO to provision desktops, then capture a configured desktop as a Golden Image.',
        },
        {
          id: 'action',
          title: 'Recommended action',
          content:
            'Ensure your base ISOs are ready, or switch to Golden Images and click Capture Golden Image.',
        },
      ],
    }),
    []
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Images & ISOs', isCurrent: true },
      ],
      helpConfig,
    },
    [helpConfig]
  );

  const initialTab = searchParams?.get('tab') === 'golden' ? 'golden' : 'isos';
  const [activeHubTab, setActiveHubTab] = useState(initialTab);

  // Sync URL query param tab switches
  useEffect(() => {
    const t = searchParams?.get('tab');
    if (t === 'golden' || t === 'isos') {
      setActiveHubTab(t);
    }
  }, [searchParams]);

  // ---------------------------------------------------------------------------
  // Base OS ISOs state (real backend ops)
  // ---------------------------------------------------------------------------
  const { isReady: isosReady, availableOS, checkStatus } = useSystemStatus({
    checkOnMount: true,
  });
  const [startOSIsoDownload] = useMutation(START_OS_ISO_DOWNLOAD);
  const [cancelOSIsoDownload] = useMutation(CANCEL_OS_ISO_DOWNLOAD);

  const fileInputRef = useRef(null);
  const pollRefs = useRef({});
  const [selectedOS, setSelectedOS] = useState('');
  const [isoFile, setIsoFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadController, setUploadController] = useState(null);
  const [draggedOverOS, setDraggedOverOS] = useState(null);
  const [downloads, setDownloads] = useState({});
  const [startingDownloads, setStartingDownloads] = useState({});

  const stopDownloadPoll = useCallback((osValue) => {
    const id = pollRefs.current[osValue];
    if (id) {
      clearInterval(id);
      delete pollRefs.current[osValue];
    }
  }, []);

  useEffect(() => {
    const refs = pollRefs.current;
    return () => {
      Object.values(refs).forEach((id) => clearInterval(id));
    };
  }, []);

  const pollDownloadStatus = useCallback(
    (osValue, label) => {
      stopDownloadPoll(osValue);
      pollRefs.current[osValue] = setInterval(async () => {
        try {
          const { data } = await apolloClient.query({
            query: ISO_DOWNLOAD_STATUS,
            variables: { os: osValue },
            fetchPolicy: 'network-only',
          });
          const status = data?.isoDownloadStatus;
          if (!status) return;
          setDownloads((prev) => ({ ...prev, [osValue]: status }));
          if (!ACTIVE_DOWNLOAD_STATES.has(status.state)) {
            stopDownloadPoll(osValue);
            if (status.state === 'done') {
              await checkStatus();
              toast.success(`${label} ISO downloaded and ready`);
            } else if (status.state === 'failed') {
              toast.error(`${label} ISO download failed`, {
                description: status.error || undefined,
              });
            } else if (status.state === 'cancelled') {
              toast.info(`${label} ISO download cancelled`);
            }
          }
        } catch {
          // Keep polling on transient network errors
        }
      }, 1500);
    },
    [apolloClient, checkStatus, stopDownloadPoll]
  );

  const handleAutoDownload = async (os) => {
    if (isUploading) {
      toast.info('An upload is already in progress');
      return;
    }
    setStartingDownloads((prev) => ({ ...prev, [os.value]: true }));
    setDownloads((prev) => ({
      ...prev,
      [os.value]: { state: 'resolving', receivedBytes: 0, totalBytes: 0 },
    }));
    try {
      await startOSIsoDownload({ variables: { os: os.value } });
      toast.info(`Started ${os.label} ISO auto-download`);
      pollDownloadStatus(os.value, os.label);
    } catch (err) {
      const msg = err?.message || 'Could not start the download';
      setDownloads((prev) => ({
        ...prev,
        [os.value]: { state: 'failed', error: msg },
      }));
      toast.error(`Failed to start ${os.label} download: ${msg}`);
    } finally {
      setStartingDownloads((prev) => ({ ...prev, [os.value]: false }));
    }
  };

  const handleCancelAutoDownload = async (os) => {
    try {
      await cancelOSIsoDownload({ variables: { os: os.value } });
    } catch (err) {
      toast.error(`Could not cancel ${os.label} download: ${err?.message || 'unknown error'}`);
    }
  };

  const isOSAvailable = (id) => (availableOS ? availableOS.includes(id) : false);
  const readyIsoCount = BASE_ISO_SPECS.filter((o) => isOSAvailable(o.id)).length;

  const handleUpload = async (fileArg, osArg) => {
    if (isUploading) {
      toast.info('An upload is already in progress');
      return;
    }
    const file = fileArg || isoFile;
    const os = osArg || selectedOS;
    if (!file || !os) {
      toast.error('Pick an OS and an ISO file first');
      return;
    }
    const MAX = 100 * 1024 * 1024 * 1024;
    if (file.size > MAX) {
      toast.error('ISO must be under 100 GB');
      return;
    }

    const controller = new AbortController();
    setUploadController(controller);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('os', os);
      const res = await axios.post(`${getBackendBaseUrl()}/isoUpload`, formData, {
        withCredentials: true,
        headers: {
          Authorization: localStorage.getItem('token') || '',
          'Content-Type': 'multipart/form-data',
        },
        signal: controller.signal,
        onUploadProgress: (e) => {
          if (e.total) setUploadProgress(Math.round((e.loaded * 100) / e.total));
        },
      });
      if (res.status !== 200) throw new Error(res.data);
      await checkStatus();
      setIsoFile(null);
      setSelectedOS('');
      toast.success('ISO uploaded successfully');
    } catch (err) {
      if (axios.isCancel(err)) {
        toast.info('Upload cancelled');
      } else {
        toast.error(`Upload failed: ${err.message}`);
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      setUploadController(null);
    }
  };

  const handleFileSelect = (file, osValue = null, autoUpload = false) => {
    if (!file || !file.name.toLowerCase().endsWith('.iso')) {
      toast.error('Please select a valid .iso file');
      return;
    }
    setIsoFile(file);
    if (osValue) setSelectedOS(osValue);
    if (autoUpload && osValue) {
      setTimeout(() => handleUpload(file, osValue), 100);
    }
  };

  const openFileDialog = (osValue) => {
    if (isUploading) {
      toast.info('An upload is already in progress');
      return;
    }
    setSelectedOS(osValue || 'windows11');
    fileInputRef.current?.click();
  };

  // ---------------------------------------------------------------------------
  // Golden Images state (real GraphQL + WebSocket)
  // ---------------------------------------------------------------------------
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [captureOpen, setCaptureOpen] = useState(false);
  const [prefillMachineId, setPrefillMachineId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const progressRef = useRef({});
  const inFlightRef = useRef(new Set());

  useEffect(() => {
    const capture = searchParams?.get('capture');
    if (capture) {
      setActiveHubTab('golden');
      setPrefillMachineId(capture);
      setCaptureOpen(true);
      router.replace('/images?tab=golden');
    }
  }, [searchParams, router]);

  const fetchImages = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await client.query({
        query: GOLDEN_IMAGES_QUERY,
        fetchPolicy: 'network-only',
      });
      const next = (data?.goldenImages ?? []).map((img) => ({
        ...img,
        status: normStatus(img.status),
      }));
      const building = new Set(
        next.filter((img) => img.status === 'building').map((img) => img.id)
      );
      for (const id of Object.keys(progressRef.current)) {
        if (!building.has(id)) delete progressRef.current[id];
      }
      setImages(next);
      setError(null);
    } catch (err) {
      debug.error('fetch', err);
      const message = err.message || 'Failed to load golden images';
      setError(message);
      toast.error(`Failed to load golden images: ${message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  useEffect(() => {
    let unsubProgress;
    let unsubUpdate;
    try {
      const socketService = getSocketService();
      unsubProgress = socketService.subscribeToResource('golden_images', 'progress', (event) => {
        const d = event?.data;
        if (!d?.id) return;
        progressRef.current[d.id] = {
          progressPercent: d.progressPercent ?? 0,
          step: d.step ?? '',
        };
        setImages((prev) => prev.map((img) => (img.id === d.id ? { ...img } : img)));
      });

      unsubUpdate = socketService.subscribeToResource('golden_images', 'update', (event) => {
        const d = event?.data;
        if (!d?.id) return;
        const patch = { ...d };
        if (patch.status != null) patch.status = normStatus(patch.status);
        if (patch.status && patch.status !== 'building') delete progressRef.current[d.id];
        setImages((prev) => {
          const exists = prev.some((img) => img.id === d.id);
          if (!exists) {
            queueMicrotask(() => fetchImages());
            return prev;
          }
          return prev.map((img) =>
            img.id === d.id
              ? { ...img, ...patch, updatedAt: patch.updatedAt ?? img.updatedAt }
              : img
          );
        });
      });
    } catch (err) {
      debug.warn('WebSocket subscription for golden_images failed', err);
    }

    return () => {
      unsubProgress?.();
      unsubUpdate?.();
    };
  }, [fetchImages]);

  const statusCounts = useMemo(() => {
    const c = { all: images.length, building: 0, published: 0, draft: 0, failed: 0, deprecated: 0 };
    for (const img of images) {
      if (c[img.status] !== undefined) c[img.status] += 1;
    }
    return c;
  }, [images]);

  useEffect(() => {
    if (statusFilter !== 'all' && !statusCounts[statusFilter]) {
      setStatusFilter('all');
    }
  }, [statusFilter, statusCounts]);

  const allFamilies = useMemo(() => groupIntoFamilies(images), [images]);
  const visibleFamilies = useMemo(() => {
    if (statusFilter === 'all') return allFamilies;
    return groupIntoFamilies(images.filter((img) => img.status === statusFilter));
  }, [images, statusFilter, allFamilies]);

  const totalBytes = useMemo(
    () => images.reduce((sum, img) => sum + Number(img.sizeBytes || 0), 0),
    [images]
  );

  const onAction = useCallback(
    async (mutation, id, successMsg, resultKey) => {
      const key = `${resultKey}:${id}`;
      if (inFlightRef.current.has(key)) return;
      inFlightRef.current.add(key);
      try {
        const { data } = await client.mutate({ mutation, variables: { id } });
        const payload = data?.[resultKey];
        if (!payload?.success) {
          throw new Error(payload?.error || 'Operation failed');
        }
        toast.success(successMsg);
        fetchImages();
      } catch (err) {
        toast.error(err.message || 'Operation failed');
      } finally {
        inFlightRef.current.delete(key);
      }
    },
    [fetchImages]
  );

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await client.mutate({
        mutation: DELETE,
        variables: { id: deleteTarget.id },
      });
      if (data?.deleteGoldenImage !== true) {
        throw new Error('Delete failed');
      }
      toast.success(`Deleted ${deleteTarget.name} v${deleteTarget.version}`);
      setDeleteTarget(null);
      fetchImages();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, fetchImages]);

  const switchTab = (next) => {
    setActiveHubTab(next);
    router.replace(next === 'golden' ? '/images?tab=golden' : '/images?tab=isos');
  };

  return (
    <Page size="xl" gap="lg">
      <PageHeader
        title="Images & ISOs"
        count={
          <>
            {readyIsoCount} ISOs ready · {images.length} golden image
            {images.length !== 1 ? 's' : ''}
            {totalBytes > 0 ? (
              <>
                {' '}
                · <FormattedBytes value={totalBytes} binary decimals={0} />
              </>
            ) : null}
          </>
        }
        description="Single source of truth for base OS installers and sealed immutable Golden Images."
        secondary={
          <IconButton
            size="sm"
            variant="ghost"
            label="Refresh"
            icon={<RefreshCcw size={14} />}
            onClick={() => {
              checkStatus();
              fetchImages();
            }}
            disabled={loading}
          />
        }
        primary={
          activeHubTab === 'golden' ? (
            <Button
              size="sm"
              variant="primary"
              icon={<Camera size={14} />}
              onClick={() => setCaptureOpen(true)}
            >
              Capture Golden Image
            </Button>
          ) : (
            <Button
              size="sm"
              variant="primary"
              icon={<Upload size={14} />}
              onClick={() => openFileDialog('windows11')}
              disabled={isUploading}
            >
              Upload ISO
            </Button>
          )
        }
      />

      {/* Hidden file picker for ISO upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".iso"
        hidden
        onChange={(e) => {
          handleFileSelect(e.target.files?.[0], selectedOS);
          e.target.value = '';
        }}
      />

      {/* Tab switcher + Golden Image status filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => switchTab('isos')}
            className={`px-3 py-1.5 rounded font-medium transition-colors ${
              activeHubTab === 'isos' ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
            }`}
          >
            Base OS ISOs ({BASE_ISO_SPECS.length})
          </button>
          <button
            type="button"
            onClick={() => switchTab('golden')}
            className={`px-3 py-1.5 rounded font-medium transition-colors ${
              activeHubTab === 'golden' ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
            }`}
          >
            Golden Images ({images.length})
          </button>
        </div>

        {activeHubTab === 'golden' && images.length > 0 && (
          <div className="inline-flex flex-wrap rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
            {FILTERS.filter((f) => f.value === 'all' || statusCounts[f.value] > 0).map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setStatusFilter(f.value)}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  statusFilter === f.value
                    ? 'bg-surface-3 text-fg'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                {f.label}{' '}
                <span className="font-mono text-[10px] text-fg-subtle ml-0.5">
                  {f.value === 'all' ? images.length : statusCounts[f.value]}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tab 1: Base OS ISOs */}
      {activeHubTab === 'isos' ? (
        <div className="space-y-4">
          {isosReady === false && (
            <Alert tone="warning">
              No base OS ISOs are available yet. Auto-download Ubuntu or Fedora, or upload a Windows
              ISO to start creating desktops.
            </Alert>
          )}

          {(isoFile || (selectedOS && isUploading)) && (
            <div className="studio-card p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-fg-muted">Selected OS:</span>
                  <Badge tone="info">
                    {BASE_ISO_SPECS.find((o) => o.value === selectedOS)?.label || selectedOS}
                  </Badge>
                  {isOSAvailable(BASE_ISO_SPECS.find((o) => o.value === selectedOS)?.id) && (
                    <Badge tone="warning">Will replace existing ISO</Badge>
                  )}
                </div>
                {isoFile && (
                  <div className="font-mono text-fg-muted">
                    {isoFile.name} ({formatSize(isoFile.size)})
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 min-w-[200px]">
                {isUploading ? (
                  <>
                    <div className="flex-1 min-w-[140px]">
                      <Progress value={uploadProgress} showValue tone="sky" label="Uploading" />
                    </div>
                    <Button
                      size="sm"
                      variant="destructive"
                      icon={<XIcon size={14} />}
                      onClick={() => uploadController?.abort()}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setIsoFile(null);
                        setSelectedOS('');
                      }}
                    >
                      Clear
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Upload size={14} />}
                      onClick={() => handleUpload()}
                      disabled={!selectedOS || !isoFile}
                    >
                      Upload ISO
                    </Button>
                  </>
                )}
              </div>
            </div>
          )}

          <div
            className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${
              isUploading ? 'opacity-65 pointer-events-none' : ''
            }`}
          >
            {BASE_ISO_SPECS.map((iso) => {
              const available = isOSAvailable(iso.id);
              const dl = downloads[iso.value];
              const isDownloading = Boolean(dl && ACTIVE_DOWNLOAD_STATES.has(dl.state));
              const isStarting = Boolean(startingDownloads[iso.value]);
              const isDrag = draggedOverOS === iso.value;
              const dlPct =
                dl && dl.totalBytes > 0 ? Math.round((dl.receivedBytes / dl.totalBytes) * 100) : 0;

              return (
                <div
                  key={iso.value}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDraggedOverOS(iso.value);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDraggedOverOS(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDraggedOverOS(null);
                    if (isUploading) return;
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFileSelect(file, iso.value, true);
                  }}
                  className={`studio-card studio-card-hover p-5 flex flex-col justify-between gap-4 transition-colors ${
                    isDrag ? '!border-accent ring-1 ring-accent' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-11 w-11 rounded-lg border border-border-subtle bg-surface-1 flex items-center justify-center shrink-0">
                        <OsIcon os={iso.value} size={24} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-fg m-0 truncate">{iso.label}</h3>
                        <div className="text-xs text-fg-muted mt-0.5">{iso.note}</div>
                      </div>
                    </div>
                    {available ? (
                      <StatusChip status="online" label="Ready" size="xs" pulse={false} />
                    ) : isDownloading ? (
                      <StatusChip status="provisioning" label="Downloading" size="xs" />
                    ) : (
                      <StatusChip status="offline" label="Missing" size="xs" />
                    )}
                  </div>

                  {isDownloading ? (
                    <div className="space-y-2 pt-3 border-t border-border-subtle">
                      <Progress
                        value={dlPct}
                        indeterminate={dl.state === 'resolving' || !dl.totalBytes}
                        tone="sky"
                        showValue={dl.state === 'downloading' && dl.totalBytes > 0}
                        label={
                          dl.state === 'downloading'
                            ? dl.totalBytes
                              ? `${formatSize(dl.receivedBytes)} / ${formatSize(dl.totalBytes)}`
                              : 'Downloading…'
                            : dl.state === 'resolving'
                              ? 'Resolving image…'
                              : dl.state === 'verifying'
                                ? 'Verifying checksum…'
                                : 'Registering ISO…'
                        }
                      />
                      <div className="flex justify-end">
                        <Button
                          size="sm"
                          variant="destructive"
                          icon={<XIcon size={13} />}
                          onClick={() => handleCancelAutoDownload(iso)}
                        >
                          Cancel Download
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-subtle text-xs">
                      <a
                        href={iso.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-fg-muted hover:text-accent underline underline-offset-2"
                      >
                        Official download ↗
                      </a>

                      <div className="flex items-center gap-2">
                        {iso.autoDownloadable && !available && (
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<Download size={13} />}
                            loading={isStarting}
                            disabled={isUploading || isStarting}
                            onClick={() => handleAutoDownload(iso)}
                          >
                            Auto-Download
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant={available ? 'secondary' : iso.autoDownloadable ? 'secondary' : 'primary'}
                          icon={<Upload size={13} />}
                          disabled={isUploading || isStarting}
                          onClick={() => openFileDialog(iso.value)}
                        >
                          {available ? 'Replace ISO' : 'Upload ISO'}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : loading && images.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="studio-card p-5 space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton height={40} width={40} />
                <div className="space-y-1.5 flex-1">
                  <Skeleton height={16} width="70%" />
                  <Skeleton height={12} width="45%" />
                </div>
              </div>
              <Skeleton height={14} width="60%" />
            </div>
          ))}
        </div>
      ) : error && images.length === 0 ? (
        <ErrorState
          title="Couldn’t load golden images"
          description={error}
          onRetry={fetchImages}
        />
      ) : images.length === 0 ? (
        <div className="studio-card p-10">
          <EmptyState
            icon={<ImageIcon size={24} />}
            title="No Golden Images captured yet"
            description="Seal any configured desktop into an immutable Golden Image to deploy identical clones in seconds."
            actions={
              <Button
                variant="primary"
                size="sm"
                icon={<Camera size={13} />}
                onClick={() => setCaptureOpen(true)}
              >
                Capture Golden Image
              </Button>
            }
          />
        </div>
      ) : visibleFamilies.length === 0 ? (
        <div className="studio-card p-10">
          <EmptyState
            icon={<Layers size={22} />}
            title={`No ${statusFilter} images`}
            description="Nothing matches this filter right now."
            actions={
              <Button variant="secondary" size="sm" onClick={() => setStatusFilter('all')}>
                Show all images
              </Button>
            }
          />
        </div>
      ) : (
        <RowContextMenu
          rows={images}
          buildItems={(img) => buildRowItems(img, { onAction, onRequestDelete: setDeleteTarget })}
          labelFor={(img) => `${img.name} · v${img.version}`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {visibleFamilies.map(({ root, versions }) => {
              const chip = familyChip(versions);
              const published = versions.filter((v) => v.status === 'published');
              const current = published.length
                ? published.reduce((a, b) => (a.version > b.version ? a : b))
                : null;
              const latest = versions[versions.length - 1];

              return (
                <div
                  key={root.id}
                  className="studio-card studio-card-hover p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-10 w-10 rounded-lg border border-border-subtle bg-surface-1 flex items-center justify-center shrink-0">
                          <OsIcon os={root.osType || 'windows11'} size={22} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-fg truncate m-0">{root.name}</h3>
                          <div className="text-xs text-fg-muted mt-0.5">
                            {osLabel(root.osType)}
                            {root.osVersion ? ` ${root.osVersion}` : ''} · {versions.length}{' '}
                            version{versions.length !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                      <Badge tone={chip.tone} pulse={chip.pulse}>
                        {chip.label}
                      </Badge>
                    </div>

                    <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface-1/50">
                      {versions
                        .slice()
                        .reverse()
                        .map((v) => (
                          <GoldenImageRow
                            key={v.id}
                            image={v}
                            progress={progressRef.current[v.id]}
                            isCurrent={!!current && v.id === current.id}
                            onPublish={() =>
                              onAction(
                                PUBLISH,
                                v.id,
                                `Published ${v.name} v${v.version}`,
                                'publishGoldenImage'
                              )
                            }
                            onDeprecate={() =>
                              onAction(
                                DEPRECATE,
                                v.id,
                                `Deprecated ${v.name} v${v.version}`,
                                'deprecateGoldenImage'
                              )
                            }
                            onRetry={() =>
                              onAction(
                                RETRY_BUILD,
                                v.id,
                                `Retrying build for ${v.name} v${v.version}`,
                                'retryBuildGoldenImage'
                              )
                            }
                            onDelete={() => setDeleteTarget(v)}
                          />
                        ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border-subtle text-xs">
                    <span className="text-fg-muted">
                      Immutable sealed snapshot
                    </span>
                    {latest && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 size={13} />}
                        onClick={() => setDeleteTarget(latest)}
                      >
                        Delete v{latest.version}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </RowContextMenu>
      )}

      <CaptureGoldenImageModal
        open={captureOpen}
        prefillMachineId={prefillMachineId}
        onClose={() => {
          setCaptureOpen(false);
          setPrefillMachineId(null);
        }}
        onCreated={() => {
          setCaptureOpen(false);
          setPrefillMachineId(null);
          fetchImages();
        }}
      />

      <StudioModal
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={
          deleteTarget
            ? `Delete "${deleteTarget.name} v${deleteTarget.version}"?`
            : 'Delete Golden Image'
        }
        description="This permanently removes the sealed qcow2 image. Existing clones remain unaffected, but you won’t be able to create new desktops from this version."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={confirmDelete}
              loading={deleting}
              disabled={deleting}
            >
              Delete Golden Image
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">This action cannot be undone.</p>
      </StudioModal>
    </Page>
  );
}
