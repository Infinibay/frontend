'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { Alert, Badge, Button, ResponsiveStack, Skeleton } from '@infinibay/harbor';
import {
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { toast } from 'sonner';
import { useGraphicConnectionLazyQuery, useMachineQuery } from '@/gql/hooks';
import {
  DISPLAY_PROTOCOLS,
  downloadSpiceVvFile,
  getDisplayProtocol,
  parseInfinigpuUrl,
} from '@/utils/displayProtocol';
import { parseSpiceUrl } from '@/utils/spiceConnect';

const BACKEND_HOST =
  (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_BACKEND_HOST) ||
  'http://localhost:4000';

function extractTicketFromUrl(url) {
  const parsed = parseInfinigpuUrl(url);
  if (!parsed) return null;
  if (parsed.token) return parsed.token;
  const match = parsed.path?.match(/\/infinigpu\/session\/([^/?#]+)/i);
  return match ? decodeURIComponent(match[1]) : null;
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

  const viewportRef = useRef(null);
  const [ticket, setTicket] = useState(initialTicket);
  const [session, setSession] = useState(null);
  const [fallbackSpiceUrl, setFallbackSpiceUrl] = useState(null);
  const [fallbackPassword, setFallbackPassword] = useState('');
  const [validating, setValidating] = useState(true);
  const [error, setError] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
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
        `${BACKEND_HOST.replace(/\/$/, '')}/infinigpu/session/${encodeURIComponent(ticketToVerify)}`,
        { credentials: 'include' }
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body?.error || `Session verification failed (HTTP ${res.status})`);
      }
      setSession(body);
    } catch (err) {
      setSession(null);
      setError(err?.message || 'Unable to verify InfiniGPU session ticket.');
    } finally {
      setValidating(false);
    }
  }, []);

  const mintAndConnect = useCallback(async () => {
    if (!machineId || machineId === 'session') {
      setValidating(false);
      setError('No machine ID or session ticket provided.');
      return;
    }
    setValidating(true);
    setError(null);
    try {
      const { data } = await fetchGraphicConnection({ variables: { id: machineId } });
      const conn = data?.graphicConnection;
      if (!conn?.link) {
        throw new Error('No console connection returned by backend.');
      }

      const proto = getDisplayProtocol(conn.link);
      if (proto === DISPLAY_PROTOCOLS.SPICE) {
        setFallbackSpiceUrl(conn.link);
        setFallbackPassword(conn.password || '');
        setSession(null);
        setValidating(false);
        return;
      }

      const nextTicket = extractTicketFromUrl(conn.link);
      if (!nextTicket) {
        throw new Error('Invalid InfiniGPU session link returned by backend.');
      }
      setTicket(nextTicket);
      if (conn.password) setFallbackPassword(conn.password);
      await validateTicket(nextTicket);
    } catch (err) {
      setSession(null);
      setError(err?.message || 'Failed to establish InfiniGPU console session.');
      setValidating(false);
    }
  }, [machineId, fetchGraphicConnection, validateTicket]);

  // Initial session validation or ticket minting
  useEffect(() => {
    if (initialTicket) {
      validateTicket(initialTicket);
    } else {
      mintAndConnect();
    }
  }, [initialTicket, validateTicket, mintAndConnect]);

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
        title: machine?.name || machineId || 'Infinibay Desktop',
      });
      toast.success('SPICE fallback file downloaded', {
        description: `Saved ${res.filename}. Open it with virt-viewer to connect via SPICE.`,
      });
    } catch (err) {
      toast.error('Could not generate SPICE .vv file', {
        description: err?.message || 'Invalid SPICE endpoint.',
      });
    }
  }, [resolvedSpiceConfig, machine?.name, machineId]);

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
    if (!ticket) return null;
    const host =
      (typeof window !== 'undefined' && window.location?.hostname) || '127.0.0.1';
    const port =
      (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_INFINIGPU_PORT) ||
      '9443';
    return `infinigpu://${encodeURIComponent(ticket)}@${host}:${port}/${encodeURIComponent(machineId || 'session')}`;
  }, [ticket, machineId]);

  const handleLaunchNativeClient = useCallback(() => {
    if (!nativeClientUri) {
      toast.error('Session ticket not ready yet.');
      return;
    }
    window.location.href = nativeClientUri;
    toast.info('Launching InfiniGPU Client…', {
      description: 'If the app does not open, use "Copy CLI" or run infinigpu/scripts/install-uri-handler.sh once.',
    });
  }, [nativeClientUri]);

  const handleCopyCli = useCallback(async () => {
    if (!nativeClientUri) return;
    const cmd = `infinigpu-client --uri "${nativeClientUri}"`;
    try {
      await navigator.clipboard.writeText(cmd);
      toast.success('InfiniGPU CLI command copied');
    } catch {
      toast.error('Could not copy command to clipboard');
    }
  }, [nativeClientUri]);

  const ttlLabel = formatRemainingTtl(session?.expiresAt, nowMs);
  const ttlExpired = ttlLabel === '0:00';

  return (
    <div
      ref={viewportRef}
      className="min-h-screen w-full bg-[#090c12] text-white flex flex-col"
      data-testid="infinigpu-console-viewer"
    >
      {/* Top session toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0e131d] px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <Monitor size={16} className="text-sky-400 shrink-0" />
            <span className="text-sm font-semibold truncate">
              {machine?.name || `Desktop ${machineId || 'Session'}`}
            </span>
          </div>

          <Badge tone={session && !ttlExpired ? 'success' : 'neutral'}>
            InfiniGPU
          </Badge>

          {session?.renderNode && (
            <Badge tone="sky" icon={<Cpu size={12} />}>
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
            <>
              <Button
                size="sm"
                variant="primary"
                icon={<ExternalLink size={14} />}
                onClick={handleLaunchNativeClient}
              >
                Launch InfiniGPU Client
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={<Copy size={14} />}
                onClick={handleCopyCli}
              >
                Copy CLI
              </Button>
            </>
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
            onClick={mintAndConnect}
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
          <div className="w-full max-w-md space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-6">
            <Skeleton height={22} />
            <Skeleton height={16} />
            <Skeleton height={16} />
          </div>
        ) : error ? (
          <div className="w-full max-w-lg space-y-4">
            <Alert tone="danger" title="InfiniGPU session unavailable">
              {error}
            </Alert>
            <div className="flex items-center gap-3">
              <Button variant="primary" icon={<RefreshCw size={14} />} onClick={mintAndConnect}>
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
          <div className="w-full max-w-4xl aspect-video rounded-xl border border-white/10 bg-gradient-to-b from-[#111827] to-[#0b0f19] shadow-2xl flex flex-col items-center justify-center p-8 text-center gap-4">
            <div className="h-12 w-12 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center">
              <ShieldCheck size={24} className="text-sky-400" />
            </div>
            <div className="space-y-1">
              <h1 className="text-lg font-semibold m-0">
                InfiniGPU Accelerated Session Verified
              </h1>
              <p className="text-sm text-white/65 max-w-md m-0">
                Session ticket authenticated for{' '}
                <span className="font-mono text-white/90">{session.machineId}</span>
                {session.renderNode ? (
                  <>
                    {' '}on <span className="font-mono text-sky-300">{session.renderNode}</span>
                  </>
                ) : null}
                .
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-white/60 font-mono">
              <span>Protocol: {session.protocol}</span>
              <span>·</span>
              <span>Ticket: {ticket ? `${ticket.slice(0, 12)}…` : 'active'}</span>
              {ttlLabel ? (
                <>
                  <span>·</span>
                  <span>Expires in {ttlLabel}</span>
                </>
              ) : null}
            </div>
            {ttlExpired && (
              <Button size="sm" variant="primary" icon={<RefreshCw size={14} />} onClick={mintAndConnect}>
                Renew expired session
              </Button>
            )}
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
    </div>
  );
}
