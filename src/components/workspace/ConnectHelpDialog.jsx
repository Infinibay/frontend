'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  ResponsiveStack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from '@infinibay/harbor';
import {
  Download,
  ExternalLink,
  FileDown,
  Laptop,
  Monitor,
  Terminal,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  detectClientOs,
  downloadInfiniGpuConnectionFile,
  getClientDownloadLinks,
  getClientReleasesUrl,
} from '@/utils/displayProtocol';
import { createDebugger } from '@/utils/debug';

const VIRT_VIEWER_URL = 'https://virt-manager.org/download/';
const debug = createDebugger('frontend:console:help-dialog');

export function ConnectHelpDialog({
  open,
  onClose,
  onDownloadVv,
  machineName,
  machineId,
  infinigpuMachineName,
  onDownloadConnectionFile,
  defaultTab = 'infinigpu',
}) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [clientOs, setClientOs] = useState('unknown');
  const [downloadingFile, setDownloadingFile] = useState(false);

  useEffect(() => {
    setClientOs(detectClientOs());
  }, []);

  useEffect(() => {
    if (open) {
      setActiveTab(defaultTab);
    }
  }, [open, defaultTab]);

  const { primaryDownload, allDownloads } = useMemo(() => {
    const links = getClientDownloadLinks();
    const releasesUrl = getClientReleasesUrl();
    const ordered = [links.windows, links.macos, links.linux, links.linuxAppImage];

    if (clientOs === 'windows') {
      return { primaryDownload: links.windows, allDownloads: ordered };
    }
    if (clientOs === 'macos') {
      return { primaryDownload: links.macos, allDownloads: ordered };
    }
    if (clientOs === 'linux') {
      return { primaryDownload: links.linux, allDownloads: ordered };
    }
    return {
      primaryDownload: {
        label: 'Download InfiniGPU Client',
        url: releasesUrl,
        note: 'Available for Windows (.exe), macOS (.dmg), and Linux (.deb / .AppImage).',
      },
      allDownloads: ordered,
    };
  }, [clientOs]);

  const handleDownloadConnectionFile = async () => {
    if (downloadingFile || (!onDownloadConnectionFile && !machineId)) return;
    setDownloadingFile(true);
    try {
      const targetName = infinigpuMachineName || machineName;
      const res = onDownloadConnectionFile
        ? await onDownloadConnectionFile()
        : await downloadInfiniGpuConnectionFile(machineId, { machineName: targetName });
      toast.success('Connection file downloaded', {
        description: res?.filename
          ? `Saved ${res.filename}. Double-click it to open your desktop.`
          : 'Double-click the .infinibay file to open your desktop.',
      });
    } catch (err) {
      debug.error('download', 'Failed to download .infinibay file from help dialog', {
        machineId,
        error: err?.message,
      });
      toast.error("Couldn't download connection file", {
        description:
          err?.message || 'Unable to download the .infinibay file. Please try again.',
      });
    } finally {
      setDownloadingFile(false);
    }
  };

  const canDownloadInfinibay = Boolean(onDownloadConnectionFile || machineId);

  return (
    <Dialog open={open} onClose={onClose} size="md">
      <DialogTitle>How to connect to your desktop</DialogTitle>
      <DialogDescription>
        Use the native <strong>InfiniGPU Client</strong> for 1-click,
        GPU-accelerated streaming, or Remote Viewer (SPICE) for legacy SPICE
        desktops.
      </DialogDescription>

      <DialogBody>
        <Tabs value={activeTab} onValueChange={setActiveTab} variant="pill">
          <TabList>
            <Tab value="infinigpu">
              <span className="inline-flex items-center gap-1.5">
                <Zap size={13} />
                <span>InfiniGPU</span>
                <Badge tone="success">Recommended</Badge>
              </span>
            </Tab>
            <Tab value="spice">SPICE (virt-viewer)</Tab>
          </TabList>

          <TabPanel value="infinigpu">
            <ResponsiveStack direction="col" gap={4} className="mt-4">
              <div className="rounded-md border border-border-default bg-surface-2 p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted mb-2">
                  Quick start (2 steps)
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-fg">
                  <li>
                    Install the <strong>InfiniGPU Client</strong> once using the
                    installer below. It registers{' '}
                    <code className="text-xs">infinibay://</code> links and{' '}
                    <code className="text-xs">.infinibay</code> files
                    automatically — no terminal or password needed.
                  </li>
                  <li>
                    Click <strong>Connect</strong> on any running desktop or
                    pool to open a low-latency 60+ fps window directly.
                  </li>
                </ol>
              </div>

              <div className="rounded-md border border-border-default bg-surface-1 p-3.5">
                <ResponsiveStack direction="col" gap={3}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                      Download InfiniGPU Client
                    </span>
                    <span className="text-xs text-fg-subtle">
                      USB 3.0 · Audio/Mic · Drag &amp; drop files
                    </span>
                  </div>

                  <a
                    href={primaryDownload.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Download size={15} />
                    <span>{primaryDownload.label}</span>
                    <ExternalLink size={12} className="opacity-80" />
                  </a>

                  <div className="grid grid-cols-1 gap-2">
                    {allDownloads.map((item) => (
                      <div
                        key={item.shortLabel}
                        className="rounded-md border border-border-subtle bg-surface-2 p-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-medium text-fg">
                            <Monitor size={14} className="text-fg-muted shrink-0" />
                            <span>{item.shortLabel}</span>
                          </div>
                          <p className="text-xs text-fg-muted mt-0.5 m-0">
                            {item.note}
                          </p>
                        </div>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline shrink-0"
                        >
                          Download
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    ))}
                  </div>
                </ResponsiveStack>
              </div>

              <div className="rounded-md border border-border-subtle bg-surface-1 p-3.5">
                <ResponsiveStack direction="row" align="center" justify="between" gap={3} wrap>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-fg">
                      Fallback <code className="text-xs">.infinibay</code>{' '}
                      connection file
                    </div>
                    <p className="text-xs text-fg-muted mt-0.5 leading-relaxed m-0">
                      If your browser blocks custom app prompts, download a
                      signed one-time <code className="text-xs">.infinibay</code>{' '}
                      file and double-click it to connect.
                    </p>
                  </div>
                  {canDownloadInfinibay ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<FileDown size={14} />}
                      onClick={handleDownloadConnectionFile}
                      loading={downloadingFile}
                    >
                      {infinigpuMachineName
                        ? `Download .infinibay (${infinigpuMachineName})`
                        : 'Download .infinibay file'}
                    </Button>
                  ) : null}
                </ResponsiveStack>
              </div>
            </ResponsiveStack>
          </TabPanel>

          <TabPanel value="spice">
            <ResponsiveStack direction="col" gap={4} className="mt-4">
              <div className="rounded-md border border-border-subtle bg-surface-2 p-3.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted mb-2">
                  Quick start (3 steps)
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-sm text-fg">
                  <li>
                    Install <strong>Remote Viewer (virt-viewer)</strong> once
                    using the link for your operating system below.
                  </li>
                  <li>
                    Click <strong>Connect</strong> on a SPICE desktop — your
                    browser downloads a small <code className="text-xs">.vv</code>{' '}
                    connection file.
                  </li>
                  <li>
                    Double-click the <code className="text-xs">.vv</code> file to
                    open your desktop window.
                  </li>
                </ol>
              </div>

              <div className="rounded-md border border-border-subtle bg-surface-1 p-3.5">
                <ResponsiveStack direction="row" align="center" justify="between" gap={3} wrap>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-fg">
                      One-click <code className="text-xs">.vv</code> connection
                      file
                    </div>
                    <p className="text-xs text-fg-muted mt-0.5 leading-relaxed m-0">
                      A <code className="text-xs">.vv</code> file pre-fills your
                      SPICE host, port, and one-time password for Remote Viewer
                      and automatically deletes itself after launch.
                    </p>
                  </div>
                  {onDownloadVv ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Download size={14} />}
                      onClick={onDownloadVv}
                    >
                      {machineName
                        ? `Download .vv (${machineName})`
                        : 'Download .vv file'}
                    </Button>
                  ) : null}
                </ResponsiveStack>
              </div>

              <ResponsiveStack direction="col" gap={2}>
                <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                  Install Remote Viewer (virt-viewer)
                </div>

                <div className="grid grid-cols-1 gap-2">
                  <div className="rounded-md border border-border-subtle bg-surface-2 p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium text-fg">
                        <Laptop size={14} className="text-fg-muted shrink-0" />
                        <span>Windows</span>
                      </div>
                      <p className="text-xs text-fg-muted mt-0.5 m-0">
                        Download and run the official Windows MSI installer (x64
                        or ARM64).
                      </p>
                    </div>
                    <a
                      href={VIRT_VIEWER_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline shrink-0"
                    >
                      Download MSI
                      <ExternalLink size={12} />
                    </a>
                  </div>

                  <div className="rounded-md border border-border-subtle bg-surface-2 p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium text-fg">
                        <Terminal size={14} className="text-fg-muted shrink-0" />
                        <span>macOS</span>
                      </div>
                      <p className="text-xs text-fg-muted mt-0.5 m-0">
                        Install via Homebrew:{' '}
                        <code className="text-xs text-fg">
                          brew install --cask remote-viewer
                        </code>
                      </p>
                    </div>
                    <a
                      href={VIRT_VIEWER_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline shrink-0"
                    >
                      Downloads
                      <ExternalLink size={12} />
                    </a>
                  </div>

                  <div className="rounded-md border border-border-subtle bg-surface-2 p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium text-fg">
                        <Terminal size={14} className="text-fg-muted shrink-0" />
                        <span>Linux</span>
                      </div>
                      <p className="text-xs text-fg-muted mt-0.5 m-0">
                        Ubuntu/Debian:{' '}
                        <code className="text-xs text-fg">
                          sudo apt install virt-viewer
                        </code>{' '}
                        · Fedora:{' '}
                        <code className="text-xs text-fg">
                          sudo dnf install virt-viewer
                        </code>
                      </p>
                    </div>
                    <a
                      href={VIRT_VIEWER_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline shrink-0"
                    >
                      Downloads
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </ResponsiveStack>
            </ResponsiveStack>
          </TabPanel>
        </Tabs>
      </DialogBody>

      <DialogButtons align="end">
        <Button variant="primary" onClick={onClose}>
          Got it
        </Button>
      </DialogButtons>
    </Dialog>
  );
}

export default ConnectHelpDialog;
