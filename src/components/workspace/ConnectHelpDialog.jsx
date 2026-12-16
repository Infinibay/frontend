'use client';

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
  Download,
  ExternalLink,
  Laptop,
  Sparkles,
  Terminal,
} from 'lucide-react';

const VIRT_VIEWER_URL = 'https://virt-manager.org/download/';

export function ConnectHelpDialog({ open, onClose, onDownloadVv, machineName }) {
  return (
    <Dialog open={open} onClose={onClose} size="md">
      <DialogTitle>How to connect to your desktop</DialogTitle>
      <DialogDescription>
        Infinibay opens your virtual desktop using the free Remote Viewer
        (SPICE) app for fast, responsive video, audio, and clipboard sharing.
      </DialogDescription>

      <DialogBody>
        <ResponsiveStack direction="col" gap={4}>
          <div className="rounded-md border border-white/10 bg-white/[0.02] p-3.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted mb-2">
              Quick start (3 steps)
            </div>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-fg">
              <li>
                Install <strong>Remote Viewer (virt-viewer)</strong> once using
                the link for your operating system below.
              </li>
              <li>
                Click <strong>Connect</strong> on any running desktop or pool —
                your browser downloads a small <code className="text-xs">.vv</code>{' '}
                connection file.
              </li>
              <li>
                Double-click the <code className="text-xs">.vv</code> file to
                open your desktop window.
              </li>
            </ol>
          </div>

          <div className="rounded-md border border-white/10 bg-white/[0.02] p-3.5">
            <ResponsiveStack direction="row" align="center" justify="between" gap={3} wrap>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-fg">
                  One-click <code className="text-xs">.vv</code> connection file
                </div>
                <p className="text-xs text-fg-muted mt-0.5 leading-relaxed">
                  A <code className="text-xs">.vv</code> file pre-fills your SPICE
                  host, port, and one-time password for Remote Viewer and
                  automatically deletes itself after launch.
                </p>
              </div>
              {onDownloadVv ? (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Download size={14} />}
                  onClick={onDownloadVv}
                >
                  {machineName ? `Download .vv (${machineName})` : 'Download .vv file'}
                </Button>
              ) : null}
            </ResponsiveStack>
          </div>

          <ResponsiveStack direction="col" gap={2}>
            <div className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
              Install Remote Viewer (virt-viewer)
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div className="rounded-md border border-white/10 bg-white/[0.02] p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium text-fg">
                    <Laptop size={14} className="text-fg-muted shrink-0" />
                    <span>Windows</span>
                  </div>
                  <p className="text-xs text-fg-muted mt-0.5">
                    Download and run the official Windows MSI installer
                    (x64 or ARM64).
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

              <div className="rounded-md border border-white/10 bg-white/[0.02] p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium text-fg">
                    <Terminal size={14} className="text-fg-muted shrink-0" />
                    <span>macOS</span>
                  </div>
                  <p className="text-xs text-fg-muted mt-0.5">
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

              <div className="rounded-md border border-white/10 bg-white/[0.02] p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium text-fg">
                    <Terminal size={14} className="text-fg-muted shrink-0" />
                    <span>Linux</span>
                  </div>
                  <p className="text-xs text-fg-muted mt-0.5">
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

          <div className="rounded-md border border-purple-400/25 bg-purple-500/10 p-3.5">
            <ResponsiveStack direction="row" align="center" gap={2} wrap>
              <Sparkles size={14} className="text-purple-300 shrink-0" />
              <span className="text-sm font-medium text-fg">
                Zero-install InfiniGPU streaming
              </span>
              <Badge tone="purple">Coming soon</Badge>
            </ResponsiveStack>
            <p className="text-xs text-fg-muted mt-1.5 leading-relaxed">
              Native, GPU-accelerated browser streaming powered by{' '}
              <strong>InfiniGPU</strong> is on the way — soon you will be able
              to launch your desktop directly in a browser tab with no client
              app required.
            </p>
          </div>
        </ResponsiveStack>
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
