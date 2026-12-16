"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { getBackendBaseUrl } from "@/lib/backendUrl";
import { toast } from "sonner";
import { useApolloClient, useMutation } from "@apollo/client/react";
import {
  Disc,
  Download,
  Upload,
  CheckCircle,
  X as XIcon,
} from "lucide-react";
import { FaUbuntu, FaWindows } from "react-icons/fa";
import { SiFedora } from "react-icons/si";
import {
  Card,
  Button,
  Badge,
  Alert,
  IconTile,
  Progress,
  ResponsiveStack,
  ResponsiveGrid,
} from "@infinibay/harbor";

import { useSystemStatus } from "@/hooks/useSystemStatus";
import {
  START_OS_ISO_DOWNLOAD,
  CANCEL_OS_ISO_DOWNLOAD,
  ISO_DOWNLOAD_STATUS,
} from "@/lib/setupOps";

const ACTIVE_DOWNLOAD_STATES = new Set([
  "resolving",
  "downloading",
  "verifying",
  "registering",
]);

const OS_CARDS = [
  {
    id: "WINDOWS10",
    value: "windows10",
    label: "Windows 10",
    Icon: FaWindows,
    tone: "sky",
    note: "Microsoft Windows 10",
    downloadUrl: "https://www.microsoft.com/software-download/windows10ISO",
  },
  {
    id: "WINDOWS11",
    value: "windows11",
    label: "Windows 11",
    Icon: FaWindows,
    tone: "sky",
    note: "Latest Windows release",
    downloadUrl: "https://www.microsoft.com/software-download/windows11",
  },
  {
    id: "UBUNTU",
    value: "ubuntu",
    label: "Ubuntu",
    Icon: FaUbuntu,
    tone: "amber",
    note: "Popular Linux distribution",
    downloadUrl: "https://ubuntu.com/download/desktop",
    autoDownloadable: true,
  },
  {
    id: "FEDORA",
    value: "fedora",
    label: "Fedora",
    Icon: SiFedora,
    tone: "purple",
    note: "Needs the Everything netinstall ISO, not Live.",
    downloadUrl:
      "https://download.fedoraproject.org/pub/fedora/linux/releases/41/Everything/x86_64/iso/",
    autoDownloadable: true,
  },
];

const formatSize = (bytes) => {
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let i = 0;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i++;
  }
  return `${size.toFixed(2)} ${units[i]}`;
};

// ─── ISOs tab ─────────────────────────────────────────────────────

export default function IsosTab() {
  const { isReady, availableOS, checkStatus } = useSystemStatus({
    checkOnMount: true,
  });
  const apolloClient = useApolloClient();
  const [startOSIsoDownload] = useMutation(START_OS_ISO_DOWNLOAD);
  const [cancelOSIsoDownload] = useMutation(CANCEL_OS_ISO_DOWNLOAD);

  const fileInputRef = useRef(null);
  const pollRefs = useRef({});
  const [selectedOS, setSelectedOS] = useState("");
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
    (osValue, osLabel) => {
      stopDownloadPoll(osValue);
      pollRefs.current[osValue] = setInterval(async () => {
        try {
          const { data } = await apolloClient.query({
            query: ISO_DOWNLOAD_STATUS,
            variables: { os: osValue },
            fetchPolicy: "network-only",
          });
          const status = data?.isoDownloadStatus;
          if (!status) return;
          setDownloads((prev) => ({ ...prev, [osValue]: status }));
          if (!ACTIVE_DOWNLOAD_STATES.has(status.state)) {
            stopDownloadPoll(osValue);
            if (status.state === "done") {
              await checkStatus();
              toast.success(`${osLabel} ISO downloaded and ready`);
            } else if (status.state === "failed") {
              toast.error(`${osLabel} ISO download failed`, {
                description: status.error || undefined,
              });
            } else if (status.state === "cancelled") {
              toast.info(`${osLabel} ISO download cancelled`);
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
      toast.info("An upload is already in progress");
      return;
    }
    setStartingDownloads((prev) => ({ ...prev, [os.value]: true }));
    setDownloads((prev) => ({
      ...prev,
      [os.value]: { state: "resolving", receivedBytes: 0, totalBytes: 0 },
    }));
    try {
      await startOSIsoDownload({ variables: { os: os.value } });
      toast.info(`Started ${os.label} ISO auto-download`);
      pollDownloadStatus(os.value, os.label);
    } catch (err) {
      const msg = err?.message || "Could not start the download";
      setDownloads((prev) => ({
        ...prev,
        [os.value]: { state: "failed", error: msg },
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
      toast.error(`Could not cancel ${os.label} download: ${err?.message || "unknown error"}`);
    }
  };

  const isOSAvailable = (id) =>
    availableOS ? availableOS.includes(id) : false;

  const handleFileSelect = (file, osValue = null, autoUpload = false) => {
    if (!file || !file.name.toLowerCase().endsWith(".iso")) {
      toast.error("Please select a valid ISO file");
      return;
    }
    setIsoFile(file);
    if (osValue) setSelectedOS(osValue);
    if (autoUpload && osValue) {
      setTimeout(() => handleUpload(file, osValue), 100);
    }
  };

  const handleUpload = async (fileArg, osArg) => {
    if (isUploading) {
      toast.info("An upload is already in progress");
      return;
    }
    const file = fileArg || isoFile;
    const os = osArg || selectedOS;
    if (!file || !os) {
      toast.error("Pick an OS and an ISO file first");
      return;
    }
    const MAX = 100 * 1024 * 1024 * 1024;
    if (file.size > MAX) {
      toast.error("ISO must be under 100 GB");
      return;
    }

    const controller = new AbortController();
    setUploadController(controller);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("os", os);
      const res = await axios.post(
        `${getBackendBaseUrl()}/isoUpload`,
        formData,
        {
          withCredentials: true,
          headers: {
            Authorization: localStorage.getItem("token") || "",
            "Content-Type": "multipart/form-data",
          },
          signal: controller.signal,
          onUploadProgress: (e) => {
            setUploadProgress(Math.round((e.loaded * 100) / e.total));
          },
        }
      );
      if (res.status !== 200) throw new Error(res.data);
      await checkStatus();
      setIsoFile(null);
      setSelectedOS("");
      toast.success("ISO uploaded successfully");
    } catch (err) {
      if (axios.isCancel(err)) {
        toast.info("Upload cancelled");
      } else {
        toast.error(`Upload failed: ${err.message}`);
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      setUploadController(null);
    }
  };

  const cancelUpload = () => {
    uploadController?.abort();
  };

  const handleDragOver = (e, osValue) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggedOverOS(osValue);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggedOverOS(null);
  };
  const handleDrop = (e, osValue) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggedOverOS(null);
    if (isUploading) {
      toast.info("An upload is already in progress");
      return;
    }
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file, osValue, true);
  };
  const openFileDialog = (osValue) => {
    if (isUploading) {
      toast.info("An upload is already in progress");
      return;
    }
    setSelectedOS(osValue);
    fileInputRef.current?.click();
  };

  return (
    <ResponsiveStack direction="col" gap={6}>
      <Card
        variant="default"
        leadingIcon={<Disc size={20} />}
        leadingIconTone="sky"
        title="ISO library"
        description="Upload the installer ISO for each OS you want to provision. Drop a file on any card to upload it automatically."
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".iso"
          hidden
          onChange={(e) => {
            handleFileSelect(e.target.files?.[0], selectedOS);
            // Reset so re-picking the same .iso (after Clear or a cancel) still fires onChange.
            e.target.value = "";
          }}
        />

        <div
          aria-busy={isUploading}
          style={
            isUploading ? { opacity: 0.6, pointerEvents: "none" } : undefined
          }
        >
        <ResponsiveGrid columns={{ base: 1, sm: 2, lg: 4 }} gap={3}>
          {OS_CARDS.map((os) => {
            const available = isOSAvailable(os.id);
            const isDraggingMe = draggedOverOS === os.value;
            const dl = downloads[os.value];
            const isDownloading = Boolean(
              dl && ACTIVE_DOWNLOAD_STATES.has(dl.state)
            );
            const isStarting = Boolean(startingDownloads[os.value]);
            const dlPct =
              dl && dl.totalBytes > 0
                ? Math.round((dl.receivedBytes / dl.totalBytes) * 100)
                : 0;
            const Icon = os.Icon;
            return (
              <Card
                key={os.value}
                variant="default"
                selected={isDraggingMe}
                onDragOver={(e) => handleDragOver(e, os.value)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, os.value)}
              >
                <ResponsiveStack direction="row" justify="between" align="center">
                  <IconTile icon={<Icon />} tone={os.tone} size="md" />
                  {available ? (
                    <Badge tone="success" icon={<CheckCircle size={12} />}>
                      Ready
                    </Badge>
                  ) : isDownloading ? (
                    <Badge tone="info">Downloading…</Badge>
                  ) : (
                    <Badge tone="neutral">Missing</Badge>
                  )}
                </ResponsiveStack>
                <ResponsiveStack direction="col" gap={0}>
                  <strong>{os.label}</strong>
                  <span style={{ fontSize: 12, opacity: 0.65 }}>{os.note}</span>
                </ResponsiveStack>
                {isDownloading ? (
                  <ResponsiveStack direction="col" gap={2}>
                    <Progress
                      value={dlPct}
                      indeterminate={
                        dl.state === "resolving" || !dl.totalBytes
                      }
                      tone="sky"
                      showValue={dl.state === "downloading" && dl.totalBytes > 0}
                      label={
                        dl.state === "downloading"
                          ? dl.totalBytes
                            ? `${formatSize(dl.receivedBytes)} / ${formatSize(dl.totalBytes)}`
                            : "Downloading…"
                          : dl.state === "resolving"
                          ? "Resolving image…"
                          : dl.state === "verifying"
                          ? "Verifying checksum…"
                          : "Registering ISO…"
                      }
                    />
                    <Button
                      size="sm"
                      variant="destructive"
                      icon={<XIcon size={14} />}
                      onClick={() => handleCancelAutoDownload(os)}
                    >
                      Cancel download
                    </Button>
                  </ResponsiveStack>
                ) : (
                  <ResponsiveStack
                    direction="row"
                    justify="between"
                    align="center"
                    gap={2}
                    wrap
                  >
                    <ResponsiveStack direction="row" align="center" gap={2} wrap>
                      {os.autoDownloadable && (
                        <Button
                          size="sm"
                          variant="primary"
                          icon={<Download size={14} />}
                          loading={isStarting}
                          disabled={isUploading || isStarting}
                          onClick={() => handleAutoDownload(os)}
                        >
                          Auto-download
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<Upload size={14} />}
                        disabled={isUploading || isStarting}
                        onClick={() => openFileDialog(os.value)}
                      >
                        {available ? "Replace ISO" : "Upload ISO"}
                      </Button>
                    </ResponsiveStack>
                    <a
                      href={os.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-fg-muted hover:text-accent underline underline-offset-2"
                    >
                      Download ↗
                    </a>
                  </ResponsiveStack>
                )}
              </Card>
            );
          })}
        </ResponsiveGrid>
        </div>
      </Card>

      {(isoFile || selectedOS) && (
        <Card variant="default" title="Selection">
          <ResponsiveStack
            direction={{ base: "col", md: "row" }}
            gap={4}
            justify="between"
            align="stretch"
          >
            <ResponsiveStack direction="col" gap={1}>
              {selectedOS && (
                <ResponsiveStack direction="row" gap={2} align="center" wrap>
                  <span>OS:</span>
                  <Badge tone="info">
                    {OS_CARDS.find((o) => o.value === selectedOS)?.label}
                  </Badge>
                  {isOSAvailable(
                    OS_CARDS.find((o) => o.value === selectedOS)?.id
                  ) && (
                    <Badge tone="warning">
                      ⚠ Already uploaded — this will replace the existing ISO.
                    </Badge>
                  )}
                </ResponsiveStack>
              )}
              {isoFile && (
                <ResponsiveStack direction="row" gap={2} align="center" wrap>
                  <span>File:</span>
                  <code>{isoFile.name}</code>
                  <span style={{ opacity: 0.5 }}>
                    ({formatSize(isoFile.size)})
                  </span>
                </ResponsiveStack>
              )}
            </ResponsiveStack>
            <ResponsiveStack direction="row" gap={2} align="center">
              {isUploading ? (
                <>
                  <Progress
                    value={uploadProgress}
                    showValue
                    tone="sky"
                    label="Uploading"
                  />
                  <Button
                    size="sm"
                    variant="destructive"
                    icon={<XIcon size={16} />}
                    onClick={cancelUpload}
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
                      setSelectedOS("");
                    }}
                  >
                    Clear
                  </Button>
                  <Button
                    size="sm"
                    icon={<Upload size={16} />}
                    onClick={() => handleUpload()}
                    disabled={!selectedOS || !isoFile}
                  >
                    Upload ISO
                  </Button>
                </>
              )}
            </ResponsiveStack>
          </ResponsiveStack>
        </Card>
      )}

      {isReady === false && (
        <Alert tone="warning">
          No ISOs are available yet. Upload at least one before creating VMs.
        </Alert>
      )}
    </ResponsiveStack>
  );
}
