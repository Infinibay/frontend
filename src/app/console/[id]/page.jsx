'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Alert, Badge, Button, ResponsiveStack, Skeleton } from '@infinibay/harbor';
import {
  Cpu,
  Download,
  ExternalLink,
  FileDown,
  Globe,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { toast } from 'sonner';
import { useGraphicConnectionLazyQuery, useMachineQuery } from '@/gql/hooks';
import { extractConsoleErrorMessage } from '@/hooks/useOpenConsole';
import { ConnectInfiniGpuDialog } from '@/components/workspace/ConnectInfiniGpuDialog';
import { WebCodecsViewer } from '@/components/console/WebCodecsViewer';
import {
  DISPLAY_PROTOCOLS,
  downloadInfiniGpuConnectionFile,
  downloadSpiceVvFile,
  getDisplayProtocol,
  openInfiniGpuUri,
  parseInfinigpuUrl,
} from '@/utils/displayProtocol';
import { parseSpiceUrl } from '@/utils/spiceConnect';
import { createDebugger } from '@/utils/debug';
import { getBackendBaseUrl } from '@/lib/backendUrl';

const debug = createDebugger('frontend:console:page');
const getBackendHost = () => getBackendBaseUrl();

function extractTicketFromUrl(url) {
  const parsed = parseInfinigpuUrl(url);
  if (!parsed) return null;
  if (parsed.token) return parsed.token;
  const match = parsed.path?.match(/\/infinigpu\/session\/([^/?#]+)/i);
  return match ? decodeURIComponent(match[1]) : null;
}

function buildCanonicalClientUri({ ticket, machineId, machineName }) {
  if (!ticket) return null;
  const host =
    (typeof window !== 'undefined' && window.location?.hostname) || '127.0.0.1';
  const port =
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_INFINIGPU_PORT) ||
    '9443';
  const params = new URLSearchParams({
    host,
    port: String(port),
    vm: machineId || 'session',
    ticket,
  });
  if (machineName) {
    params.set('name', String(machineName).slice(0, 64));
  }
  const normalizedHost = String(host).trim().toLowerCase().replace(/^\[|\]$/g, '');
  const isLoopback = normalizedHost === 'localhost' || normalizedHost === '127.0.0.1' || normalizedHost === '::1';
  if (typeof window !== 'undefined' && window.location?.protocol === 'http:' && isLoopback) {
    params.set('tls', '0');
  }
  return `infinibay://connect?${params.toString()}`;
}

function formatRemainingTtl(expiresAtIso, nowMs) {
  if (!expiresAtIso) return null;
  const expMs = new Date(expiresAtIso).getTime();
  if (Number.isNaN(expMs)) return null;
  const diffSec = Math.max(0, Math.floor((expMs - nowMs) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export default function InfiniGpuConsolePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const machineId = typeof params?.id === 'string' ? params.id : '';
  const initialTicket = searchParams?.get('ticket') || '';
  const initialWebMode =
    searchParams?.get('mode') === 'web' && Boolean(machineId && machineId !== 'session');

  const viewportRef = useRef(null);
  const cancelLaunchRef = useRef(null);
  const [webMode, setWebMode] = useState(initialWebMode);
  const [ticket, setTicket] = useState(initialTicket);
  const [connectionUri, setConnectionUri] = useState(null);
  const [session, setSession] = useState(null);
  const [fallbackSpiceUrl, setFallbackSpiceUrl] = useState(null);
  const [fallbackPassword, setFallbackPassword] = useState('');
  const [validating, setValidating] = useState(true);
  const [error, setError] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [connectDialogOpen, setConnectDialogOpen] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [fetchGraphicConnection] = useGraphicConnectionLazyQuery({
    fetchPolicy: 'network-only',
  });

  const { data: machineData } = useMachineQuery({
    variables: { id: machineId },
    skip: !machineId || machineId === 'session',
    fetchPolicy: 'cache-first',
  });

  const machine = machineData?.machine || null;
  const machineName = machine?.name;

  useEffect(() => {
    return () => {
      if (typeof cancelLaunchRef.current === 'function') {
        cancelLaunchRef.current();
        cancelLaunchRef.current = null;
      }
    };
  }, []);

  // Update TTL countdown every second while a session is active
  useEffect(() => {
    if (!session?.expiresAt) return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [session?.expiresAt]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const validateTicket = useCallback(async (ticketToVerify) => {
    setValidating(true);
    setError(null);
    try {
      const res = await fetch(
        `${getBackendHost().replace(/\/$/, '')}/infinigpu/session/${encodeURIComponent(ticketToVerify)}`,
        { credentials: 'include' }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || `Session verification failed (HTTP ${res.status})`);
      }
      setSession(body);
      return true;
    } catch (err) {
      debug.error('validate', 'Unable to verify InfiniGPU session ticket', {
        machineId,
        error: err?.message,
      });
      setSession(null);
      setError(err?.message || 'Unable to verify InfiniGPU session ticket.');
      return false;
    } finally {
      setValidating(false);
    }
  }, [machineId]);

  const launchUriWithDetection = useCallback((uri, endpointLabel) => {
    if (!uri) return;
    if (typeof cancelLaunchRef.current === 'function') {
      cancelLaunchRef.current();
      cancelLaunchRef.current = null;
    }
    cancelLaunchRef.current = openInfiniGpuUri(uri, {
      onOpened: () => {
        cancelLaunchRef.current = null;
        toast('Opening Infinibay Client…', {
          description: endpointLabel
            ? `Connecting to ${endpointLabel}.`
            : 'Handing off session to the native viewer.',
          action: {
            label: "Didn't open?",
            onClick: () => setConnectDialogOpen(true),
          },
        });
      },
      onNotInstalled: () => {
        cancelLaunchRef.current = null;
        setConnectDialogOpen(true);
      },
    });
  }, []);

  const mintAndConnect = useCallback(
    async ({ autoLaunch = false } = {}) => {
      if (!machineId || machineId === 'session') {
        setValidating(false);
        setError('No machine ID or session ticket provided.');
        return;
      }
      setValidating(true);
      setError(null);
      try {
        const { data, error: queryError } = await fetchGraphicConnection({
          variables: { id: machineId },
          fetchPolicy: 'network-only',
        });
        if (queryError) throw queryError;
        const conn = data?.graphicConnection;
        if (!conn?.link) {
          throw new Error('No console connection returned by backend.');
        }

        const proto =
          conn.protocol === DISPLAY_PROTOCOLS.INFINIGPU
            ? DISPLAY_PROTOCOLS.INFINIGPU
            : getDisplayProtocol(conn.link);

        if (proto === DISPLAY_PROTOCOLS.SPICE) {
          setFallbackSpiceUrl(conn.link);
          setFallbackPassword(conn.password || '');
          setConnectionUri(null);
          setSession(null);
          setValidating(false);
          return;
        }

        const nextTicket = extractTicketFromUrl(conn.link);
        if (!nextTicket) {
          throw new Error('Invalid InfiniGPU session link returned by backend.');
        }
        setTicket(nextTicket);
        setConnectionUri(conn.link);
        if (conn.password) setFallbackPassword(conn.password);

        const valid = await validateTicket(nextTicket);
        if (autoLaunch && valid) {
          const parsed = parseInfinigpuUrl(conn.link);
          const endpointLabel = parsed
            ? parsed.port
              ? `${parsed.host}:${parsed.port}`
              : parsed.host
            : machineName || undefined;
          launchUriWithDetection(conn.link, endpointLabel);
        }
      } catch (err) {
        const message = extractConsoleErrorMessage(err);
        debug.error('mint', 'Failed to establish InfiniGPU console session', {
          machineId,
          error: err?.message,
        });
        setSession(null);
        setError(message);
        setValidating(false);
      }
    },
    [machineId, machineName, fetchGraphicConnection, validateTicket, launchUriWithDetection]
  );

  // Initial session validation or ticket minting (skipped while the WebCodecs
  // relay owns its own session ticket on /api/machines/:id/stream).
  useEffect(() => {
    if (webMode) return;
    if (initialTicket) {
      validateTicket(initialTicket);
    } else {
      mintAndConnect();
    }
  }, [webMode, initialTicket, validateTicket, mintAndConnect]);

  const resolvedSpiceConfig = useMemo(() => {
    const candidateUrl = fallbackSpiceUrl || machine?.configuration?.graphic || null;
    if (candidateUrl) {
      const parsed = parseSpiceUrl(candidateUrl);
      if (parsed) {
        return {
          host: parsed.host,
          port: parsed.port,
          password: parsed.password || fallbackPassword || machine?.configuration?.graphicPassword || undefined,
        };
      }
    }
    const cfg = machine?.configuration;
    if (cfg?.graphicHost && cfg?.graphicPort) {
      return {
        host: cfg.graphicHost,
        port: Number(cfg.graphicPort),
        password: fallbackPassword || cfg.graphicPassword || undefined,
      };
    }
    return null;
  }, [fallbackSpiceUrl, fallbackPassword, machine]);

  const canFallbackToSpice = Boolean(
    session?.fallbackSpiceAvailable || resolvedSpiceConfig
  );

  const handleFallbackSpice = useCallback(() => {
    if (!resolvedSpiceConfig) {
      toast.error('SPICE fallback endpoint is not available for this VM.');
      return;
    }
    try {
      const res = downloadSpiceVvFile({
        host: resolvedSpiceConfig.host,
        port: resolvedSpiceConfig.port,
        password: resolvedSpiceConfig.password,
        title: machineName || machineId || 'Infinibay Desktop',
      });
      toast.success('SPICE fallback file downloaded', {
        description: `Saved ${res.filename}. Open it with virt-viewer to connect via SPICE.`,
      });
    } catch (err) {
      toast.error('Could not generate SPICE .vv file', {
        description: err?.message || 'Invalid SPICE endpoint.',
      });
    }
  }, [resolvedSpiceConfig, machineName, machineId]);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && viewportRef.current?.requestFullscreen) {
        await viewportRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen rejections from browser gesture policies
    }
  }, []);

  const nativeClientUri = useMemo(() => {
    if (connectionUri) return connectionUri;
    return buildCanonicalClientUri({
      ticket,
      machineId,
      machineName,
    });
  }, [connectionUri, ticket, machineId, machineName]);

  const parsedEndpoint = useMemo(() => {
    const parsed = parseInfinigpuUrl(nativeClientUri);
    if (!parsed) return undefined;
    return parsed.port ? `${parsed.host}:${parsed.port}` : parsed.host;
  }, [nativeClientUri]);

  const handleLaunchNativeClient = useCallback(() => {
    if (!nativeClientUri) {
      toast.error('Session ticket not ready yet.', {
        description: 'Click Reconnect to request a fresh session ticket.',
      });
      return;
    }
    launchUriWithDetection(nativeClientUri, machineName || parsedEndpoint);
  }, [nativeClientUri, machineName, parsedEndpoint, launchUriWithDetection]);

  const handleDownloadConnectionFile = useCallback(async () => {
    if (!machineId || machineId === 'session' || downloadingFile) return;
    setDownloadingFile(true);
    try {
      const res = await downloadInfiniGpuConnectionFile(machineId, {
        machineName,
      });
      toast.success('Connection file downloaded', {
        description: `Saved ${res.filename}. Double-click it to open your desktop.`,
      });
    } catch (err) {
      debug.error('download', 'Failed to download .infinibay file', {
        machineId,
        error: err?.message,
      });
      toast.error("Couldn't download connection file", {
        description:
          err?.message || 'Unable to generate a .infinibay file. Please try again.',
      });
    } finally {
      setDownloadingFile(false);
    }
  }, [machineId, machineName, downloadingFile]);

  const handleDialogRetry = useCallback(async () => {
    setConnectDialogOpen(false);
    await mintAndConnect({ autoLaunch: true });
  }, [mintAndConnect]);

  const ttlLabel = formatRemainingTtl(session?.expiresAt, nowMs);
  const ttlExpired = ttlLabel === '0:00';
  const hasRealMachineId = Boolean(machineId && machineId !== 'session');

  if (webMode && hasRealMachineId) {
    return (
      <>
        <WebCodecsViewer
          machineId={machineId}
          machineName={machine?.name}
          onBack={() => setWebMode(false)}
          onDownloadNative={() => setConnectDialogOpen(true)}
          onDownloadFile={handleDownloadConnectionFile}
        />
        <ConnectInfiniGpuDialog
          open={connectDialogOpen}
          onClose={() => setConnectDialogOpen(false)}
          machineId={machineId}
          machineName={machine?.name}
          endpoint={parsedEndpoint}
          onRetry={() => {
            setConnectDialogOpen(false);
            setWebMode(false);
          }}
          retrying={validating}
        />
      </>
    );
  }

  return (
    <div
      ref={viewportRef}
      className="min-h-screen w-full bg-surface text-fg flex flex-col"
      data-testid="infinigpu-console-viewer"
    >
      {/* Top session toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default bg-surface-toolbar px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Monitor size={16} className="text-accent shrink-0" />
            <span className="text-sm font-semibold truncate">
              {machine?.name || `Desktop ${machineId || 'Session'}`}
            </span>
          </div>

          <Badge tone={session && !ttlExpired ? 'success' : 'neutral'}>
            InfiniGPU
          </Badge>

          {session?.renderNode && (
            <Badge tone="info" icon={<Cpu size={12} />}>
              {session.renderNode}
            </Badge>
          )}

          {ttlLabel && (
            <Badge tone={ttlExpired ? 'danger' : 'neutral'} icon={<Timer size={12} />}>
              {ttlExpired ? 'Session expired' : `TTL ${ttlLabel}`}
            </Badge>
          )}
        </div>

        <ResponsiveStack direction="row" gap={2} align="center">
          {nativeClientUri && (
            <Button
              size="sm"
              variant="primary"
              icon={<ExternalLink size={14} />}
              onClick={handleLaunchNativeClient}
            >
              Launch Infinibay Client
            </Button>
          )}
          {hasRealMachineId && session && (
            <Button
              size="sm"
              variant="secondary"
              icon={<Globe size={14} />}
              onClick={() => setWebMode(true)}
            >
              Open in browser (WebCodecs)
            </Button>
          )}
          {hasRealMachineId && session && (
            <Button
              size="sm"
              variant="secondary"
              icon={<FileDown size={14} />}
              onClick={handleDownloadConnectionFile}
              loading={downloadingFile}
            >
              Download .infinibay
            </Button>
          )}
          {canFallbackToSpice && (
            <Button
              size="sm"
              variant="secondary"
              icon={<Download size={14} />}
              onClick={handleFallbackSpice}
              disabled={!resolvedSpiceConfig}
            >
              Fallback to SPICE (.vv)
            </Button>
          )}

          <Button
            size="sm"
            variant="secondary"
            icon={<RefreshCw size={14} />}
            onClick={() => mintAndConnect()}
            loading={validating}
          >
            Reconnect
          </Button>

          <Button
            size="sm"
            variant="ghost"
            icon={isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            onClick={handleToggleFullscreen}
          >
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </Button>
        </ResponsiveStack>
      </header>

      {/* Main accelerated session viewport */}
      <main className="flex-1 flex items-center justify-center p-6">
        {validating ? (
          <div className="w-full max-w-md space-y-3 rounded-xl border border-border-default bg-surface-1 p-6">
            <Skeleton height={22} />
            <Skeleton height={16} />
            <Skeleton height={16} />
          </div>
        ) : error ? (
          <div className="w-full max-w-lg space-y-4">
            <Alert tone="danger" title="InfiniGPU session unavailable">
              {error}
            </Alert>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" icon={<RefreshCw size={14} />} onClick={() => mintAndConnect()}>
                Mint new session ticket
              </Button>
              {resolvedSpiceConfig && (
                <Button variant="secondary" icon={<Download size={14} />} onClick={handleFallbackSpice}>
                  Fallback to SPICE (.vv)
                </Button>
              )}
            </div>
          </div>
        ) : session ? (
          <div className="w-full max-w-3xl rounded-xl border border-border-default bg-surface-raised shadow-2xl flex flex-col items-center justify-center p-8 text-center gap-5">
            <div className="h-12 w-12 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center">
              <ShieldCheck size={24} className="text-accent" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-semibold m-0 text-fg">
                InfiniGPU session ready
              </h1>
              <p className="text-sm text-fg-muted max-w-md m-0">
                Your one-time session ticket is verified for{' '}
                <strong className="text-fg">
                  {machine?.name || session.machineId}
                </strong>
                {session.renderNode ? (
                  <>
                    {' '}on <span className="font-mono text-fg">{session.renderNode}</span>
                  </>
                ) : null}
                . Click below to open it in the native Infinibay Client.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-fg-muted font-mono">
              <span>Protocol: {session.protocol}</span>
              <span>·</span>
              <span>Ticket: verified</span>
              {ttlLabel ? (
                <>
                  <span>·</span>
                  <span>Expires in {ttlLabel}</span>
                </>
              ) : null}
            </div>
            <ResponsiveStack direction="row" gap={2} align="center" justify="center" wrap>
              {ttlExpired ? (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<RefreshCw size={14} />}
                  onClick={() => mintAndConnect({ autoLaunch: true })}
                >
                  Renew expired session
                </Button>
              ) : nativeClientUri ? (
                <Button
                  variant="primary"
                  icon={<ExternalLink size={14} />}
                  onClick={handleLaunchNativeClient}
                >
                  Open in Infinibay Client
                </Button>
              ) : null}
              {hasRealMachineId && (
                <Button
                  variant="secondary"
                  icon={<Globe size={14} />}
                  onClick={() => setWebMode(true)}
                >
                  Open in browser (WebCodecs)
                </Button>
              )}
              <Button
                variant="secondary"
                icon={<Download size={14} />}
                onClick={() => setConnectDialogOpen(true)}
              >
                Need the app?
              </Button>
            </ResponsiveStack>
          </div>
        ) : (
          <div className="w-full max-w-lg space-y-4 text-center">
            <Alert tone="info" title="SPICE session detected">
              This desktop is currently using the SPICE display protocol. Download the .vv file to open it in virt-viewer.
            </Alert>
            {resolvedSpiceConfig && (
              <Button variant="primary" icon={<Download size={14} />} onClick={handleFallbackSpice}>
                Download SPICE (.vv)
              </Button>
            )}
          </div>
        )}
      </main>

      <ConnectInfiniGpuDialog
        open={connectDialogOpen}
        onClose={() => setConnectDialogOpen(false)}
        machineId={hasRealMachineId ? machineId : undefined}
        machineName={machine?.name}
        endpoint={parsedEndpoint}
        onRetry={hasRealMachineId ? handleDialogRetry : undefined}
        retrying={validating}
      />
    </div>
  );
}
