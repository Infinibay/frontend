'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  ResponsiveStack,
} from '@infinibay/harbor';
import {
  ChevronRight,
  Download,
  ExternalLink,
  FileDown,
  Globe,
  Monitor,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  detectClientOs,
  downloadInfiniGpuConnectionFile,
  getClientDownloadLinks,
  getClientReleasesUrl,
} from '@/utils/displayProtocol';
import { createDebugger } from '@/utils/debug';

const debug = createDebugger('frontend:console:connect-dialog');

export function ConnectInfiniGpuDialog({
  open,
  onClose,
  machineId,
  machineName,
  endpoint,
  onRetry,
  onDownloadFile,
  retrying: controlledRetrying,
}) {
  const [clientOs, setClientOs] = useState('unknown');
  const [downloading, setDownloading] = useState(false);
  const [internalRetrying, setInternalRetrying] = useState(false);

  useEffect(() => {
    setClientOs(detectClientOs());
  }, []);

  const retrying = Boolean(controlledRetrying ?? internalRetrying);

  const { primaryDownload, secondaryDownloads } = useMemo(() => {
    const links = getClientDownloadLinks();
    const releasesUrl = getClientReleasesUrl();

    if (clientOs === 'windows') {
      return {
        primaryDownload: links.windows,
        secondaryDownloads: [links.macos, links.linux, links.linuxAppImage],
      };
    }
    if (clientOs === 'macos') {
      return {
        primaryDownload: links.macos,
        secondaryDownloads: [links.windows, links.linux, links.linuxAppImage],
      };
    }
    if (clientOs === 'linux') {
      return {
        primaryDownload: links.linux,
        secondaryDownloads: [links.linuxAppImage, links.windows, links.macos],
      };
    }
    return {
      primaryDownload: {
        os: 'unknown',
        label: 'Download Infinibay Client',
        shortLabel: 'All downloads',
        format: '',
        url: releasesUrl,
        note: 'Available for Windows (.exe), macOS (.dmg), and Linux (.deb / .AppImage).',
      },
      secondaryDownloads: [links.windows, links.macos, links.linux, links.linuxAppImage],
    };
  }, [clientOs]);

  const handleDownloadFile = async () => {
    if (downloading) return;
    if (!onDownloadFile && !machineId) {
      toast.error('Connection file unavailable', {
        description: 'No desktop is selected. Try launching Connect from your desktop card.',
      });
      return;
    }

    setDownloading(true);
    try {
      const result = onDownloadFile
        ? await onDownloadFile()
        : await downloadInfiniGpuConnectionFile(machineId, { machineName });
      toast.success('Connection file downloaded', {
        description: result?.filename
          ? `Saved ${result.filename}. Double-click it to open your desktop.`
          : 'Double-click the .infinibay file to open your desktop.',
      });
    } catch (err) {
      debug.error('download', 'Failed to download .infinibay connection file', {
        machineId,
        error: err?.message,
      });
      toast.error("Couldn't download connection file", {
        description:
          err?.message ||
          'The server could not generate a .infinibay file. Check your session and try again.',
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleRetry = async () => {
    if (!onRetry || retrying) return;
    setInternalRetrying(true);
    try {
      await onRetry();
    } catch (err) {
      debug.error('retry', 'Failed to retry InfiniGPU launch', {
        machineId,
        error: err?.message,
      });
      toast.error("Couldn't reconnect to InfiniGPU", {
        description:
          err?.message || 'Unable to request a fresh session ticket. Try again in a moment.',
      });
    } finally {
      setInternalRetrying(false);
    }
  };

  const canDownloadFile = Boolean(onDownloadFile || machineId);

  return (
    <Dialog open={open} onClose={onClose} size="md">
      <DialogTitle>
        <ResponsiveStack direction="row" align="center" gap={2} wrap>
          <Monitor size={18} className="text-accent shrink-0" />
          <span>Install Infinibay Client</span>
          <Badge tone="info">1-click</Badge>
        </ResponsiveStack>
      </DialogTitle>
      <DialogDescription>
        {machineName ? (
          <>
            Your browser didn&apos;t launch the Infinibay Client for{' '}
            <strong>{machineName}</strong>. Install the lightweight app once for
            60+ fps GPU streaming, USB redirection, audio, and drag-and-drop
            file sharing.
          </>
        ) : (
          <>
            Your browser didn&apos;t launch the Infinibay Client. Install the
            lightweight app once for 60+ fps GPU streaming, USB redirection,
            audio, and drag-and-drop file sharing.
          </>
        )}
      </DialogDescription>

      <DialogBody>
        <ResponsiveStack direction="col" gap={4}>
          {/* Primary OS-detected download */}
          <div className="rounded-md border border-border-default bg-surface-2 p-4">
            <ResponsiveStack direction="col" gap={3}>
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                  Step 1 · Install once
                </span>
                <p className="text-xs text-fg-muted leading-relaxed m-0">
                  {primaryDownload.note}
                </p>
              </div>

              <a
                href={primaryDownload.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Download size={16} />
                <span>{primaryDownload.label}</span>
                <ExternalLink size={13} className="opacity-80" />
              </a>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-fg-muted">
                <span>Other platforms:</span>
                {secondaryDownloads.map((item) => (
                  <a
                    key={item.shortLabel}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-fg hover:text-accent hover:underline"
                  >
                    <span>{item.shortLabel}</span>
                    <ExternalLink size={11} />
                  </a>
                ))}
              </div>
            </ResponsiveStack>
          </div>

          {/* Step 2 / Fallback .infinibay file */}
          <div className="rounded-md border border-border-subtle bg-surface-1 p-3.5">
            <ResponsiveStack direction="row" align="center" justify="between" gap={3} wrap>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-fg">
                  Browser blocked the app prompt?
                </div>
                <p className="text-xs text-fg-muted mt-0.5 leading-relaxed m-0">
                  Download a one-time <code className="text-xs">.infinibay</code>{' '}
                  file and double-click it instead. Connection tickets expire in 60
                  seconds (downloaded .infinibay files are deleted automatically
                  after opening).
                </p>
              </div>
              {canDownloadFile ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<FileDown size={14} />}
                  onClick={handleDownloadFile}
                  loading={downloading}
                >
                  Download .infinibay file
                </Button>
              ) : null}
            </ResponsiveStack>
          </div>

          {machineId ? (
            <div className="flex items-center justify-between gap-3 rounded-md border border-border-subtle bg-surface-1 px-3.5 py-2.5 text-xs">
              <span className="text-fg-muted">
                Prefer not to install an app right now?
              </span>
              <Link
                href={`/console/${encodeURIComponent(machineId)}?mode=web`}
                onClick={onClose}
                className="inline-flex shrink-0 items-center gap-1.5 font-medium text-accent hover:underline"
              >
                <Globe size={13} />
                <span>Open in browser (no install)</span>
              </Link>
            </div>
          ) : null}

          {/* Collapsed Troubleshooting / CLI disclosure */}
          <details className="group rounded-md border border-border-subtle bg-surface-sunken px-3.5 py-2.5 text-xs text-fg-muted">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 font-medium text-fg-muted hover:text-fg select-none">
              <ChevronRight
                size={14}
                className="transition-transform group-open:rotate-90 shrink-0"
              />
              <span>Troubleshooting / CLI</span>
            </summary>
            <div className="mt-2.5 space-y-2 border-t border-border-subtle pt-2.5 leading-relaxed">
              <p className="m-0">
                These details are intended for IT support. You do not normally
                need a terminal to use InfiniGPU.
              </p>
              <ul className="list-disc list-inside space-y-1 m-0">
                <li>
                  If the app is already installed, check your browser&apos;s
                  address bar for a blocked <code className="text-xs">infinibay://</code>{' '}
                  protocol prompt and choose <em>Always allow</em>.
                </li>
                <li>
                  To launch a downloaded connection file manually from a
                  terminal, run:{' '}
                  <code className="text-xs text-fg">
                    infinibay-client --file &lt;desktop&gt;.infinibay
                  </code>
                </li>
                {endpoint ? (
                  <li>
                    Relay endpoint:{' '}
                    <code className="font-mono text-fg">{endpoint}</code>
                  </li>
                ) : null}
                {machineId ? (
                  <li>
                    Desktop ID:{' '}
                    <code className="font-mono text-fg">{machineId}</code>
                  </li>
                ) : null}
              </ul>
            </div>
          </details>
        </ResponsiveStack>
      </DialogBody>

      <DialogButtons align="end">
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        {onRetry ? (
          <Button
            variant="primary"
            icon={<RefreshCw size={14} />}
            onClick={handleRetry}
            loading={retrying}
          >
            I installed it, retry
          </Button>
        ) : null}
      </DialogButtons>
    </Dialog>
  );
}

export default ConnectInfiniGpuDialog;
