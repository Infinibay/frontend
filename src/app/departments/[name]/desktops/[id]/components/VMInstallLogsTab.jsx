'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getBackendBaseUrl } from '@/lib/backendUrl';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ResponsiveStack,
  Spinner,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  ArrowDownToLine,
  Check,
  CheckCircle2,
  Copy,
  RefreshCw,
  ScrollText,
  Terminal,
} from 'lucide-react';
import { toast } from 'sonner';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';

const LEVEL_TEXT_CLASS = {
  ERROR: 'text-rose-400',
  WARN: 'text-amber-400',
  INFO: 'text-sky-400',
};

const getBackendHost = () => getBackendBaseUrl();

const AUTO_REFRESH_INTERVAL_MS = 5000;

const LIVE_STATUSES = new Set([
  'creating',
  'installing',
  'starting',
  'degraded',
  'error',
  'provisioning',
]);

const HOST_SOURCES = new Set(['host', 'qemu']);
const GUEST_SOURCES = new Set(['ubuntu', 'fedora', 'windows', 'serial']);

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'host', label: 'Host / QEMU' },
  { id: 'guest', label: 'Guest OS' },
  { id: 'errors', label: 'Errors only' },
];

function getLevelMeta(level) {
  switch ((level || '').toLowerCase()) {
    case 'error':
      return { tone: 'danger', label: 'ERROR' };
    case 'warn':
    case 'warning':
      return { tone: 'warning', label: 'WARN' };
    case 'info':
    default:
      return { tone: 'info', label: 'INFO' };
  }
}

function getSourcePhaseLabel(entry) {
  const source = entry?.source || '';
  const phase = entry?.phase || '';
  if (source && phase) return `${source}:${phase}`;
  return source || phase || 'system';
}

function formatTimestamp(iso) {
  if (!iso) return '--:--:--';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleTimeString([], {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return String(iso);
  }
}

function formatFullTimestamp(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString();
  } catch {
    return String(iso);
  }
}

function matchesFilter(entry, filterId) {
  const source = (entry?.source || '').toLowerCase();
  const level = (entry?.level || '').toLowerCase();
  switch (filterId) {
    case 'host':
      return HOST_SOURCES.has(source);
    case 'guest':
      return GUEST_SOURCES.has(source);
    case 'errors':
      return level === 'error';
    case 'all':
    default:
      return true;
  }
}

function formatLogsForClipboard(entries) {
  return entries
    .map((entry) => {
      const ts = entry?.createdAt || '';
      const lvl = getLevelMeta(entry?.level).label;
      const tag = getSourcePhaseLabel(entry);
      const msg = entry?.message ?? '';
      return `[${ts}] [${lvl}] [${tag}] ${msg}`;
    })
    .join('\n');
}

export default function VMInstallLogsTab({
  machineId,
  machineStatus,
  vmSetupComplete,
}) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [copied, setCopied] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  const mountedRef = useRef(true);
  const copyTimerRef = useRef(null);
  const logContainerRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const normalizedStatus = (machineStatus || '').toLowerCase();
  const shouldAutoRefresh =
    LIVE_STATUSES.has(normalizedStatus) ||
    (normalizedStatus === 'running' && vmSetupComplete === false);

  const fetchLogs = useCallback(
    async ({ silent = false } = {}) => {
      if (!machineId) {
        if (mountedRef.current) {
          setLogs([]);
          setLoading(false);
        }
        return;
      }

      if (!silent && mountedRef.current) {
        setRefreshing(true);
      }

      try {
        const headers = {};
        if (typeof window !== 'undefined') {
          const token = window.localStorage.getItem('token');
          if (token) {
            headers.Authorization = token.startsWith('Bearer ')
              ? token
              : `Bearer ${token}`;
          }
        }

        const res = await fetch(
          `${getBackendHost()}/api/install-logs/${encodeURIComponent(machineId)}`,
          {
            method: 'GET',
            credentials: 'include',
            headers,
          },
        );

        if (!res.ok) {
          let detail = `Request failed (${res.status})`;
          try {
            const body = await res.json();
            if (body?.error || body?.message) {
              detail = body.error || body.message;
            }
          } catch {
            // Ignore JSON parse errors on non-JSON error responses.
          }
          throw new Error(detail);
        }

        const data = await res.json();
        const nextLogs = Array.isArray(data?.logs) ? data.logs : [];

        if (mountedRef.current) {
          setLogs(nextLogs);
          setError(null);
          setLastUpdatedAt(new Date());
        }
      } catch (err) {
        if (mountedRef.current) {
          setError(err?.message || 'Failed to load install logs.');
        }
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [machineId],
  );

  // Initial load and reload when machineId changes.
  useEffect(() => {
    setLoading(true);
    fetchLogs({ silent: true });
  }, [fetchLogs]);

  // Real-time WebSocket updates via Infinibay's Socket.IO event bus
  useRealtimeRefetch('vms', () => {
    if (machineId) {
      fetchLogs({ silent: true });
    }
  });

  // Fallback polling every 5 seconds while the machine is in an active/errored install state.
  useEffect(() => {
    if (!shouldAutoRefresh || !machineId) return undefined;
    const intervalId = setInterval(() => {
      fetchLogs({ silent: true });
    }, AUTO_REFRESH_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [shouldAutoRefresh, machineId, fetchLogs]);

  const filterCounts = useMemo(() => {
    const counts = { all: logs.length, host: 0, guest: 0, errors: 0 };
    for (const entry of logs) {
      if (matchesFilter(entry, 'host')) counts.host += 1;
      if (matchesFilter(entry, 'guest')) counts.guest += 1;
      if (matchesFilter(entry, 'errors')) counts.errors += 1;
    }
    return counts;
  }, [logs]);

  const filteredLogs = useMemo(
    () => logs.filter((entry) => matchesFilter(entry, filter)),
    [logs, filter],
  );

  // Automatically scroll to the bottom whenever new logs arrive while autoScroll is active.
  useEffect(() => {
    if (!autoScroll) return;
    const el = logContainerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [filteredLogs.length, autoScroll]);

  const handleLogScroll = useCallback(() => {
    const el = logContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    // Pause auto-scroll if user scrolls up > 32px; re-enable if they scroll back to bottom.
    if (distanceFromBottom > 32 && autoScroll) {
      setAutoScroll(false);
    } else if (distanceFromBottom <= 12 && !autoScroll) {
      setAutoScroll(true);
    }
  }, [autoScroll]);

  const toggleAutoScroll = useCallback(() => {
    setAutoScroll((prev) => {
      const next = !prev;
      if (next && logContainerRef.current) {
        logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
      }
      return next;
    });
  }, []);

  const handleCopyLogs = async () => {
    if (filteredLogs.length === 0) return;
    const text = formatLogsForClipboard(filteredLogs);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(`Copied ${filteredLogs.length} log ${filteredLogs.length === 1 ? 'entry' : 'entries'}`);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => {
        if (mountedRef.current) setCopied(false);
      }, 2000);
    } catch {
      toast.error('Could not copy logs to clipboard');
    }
  };

  return (
    <ResponsiveStack direction="col" gap={6}>
      <Card
        variant="default"
        spotlight={false}
        glow={false}
        leadingIcon={<ScrollText size={18} />}
        leadingIconTone="purple"
        title={
          <ResponsiveStack direction="row" gap={2} align="center" wrap>
            <span>Install Logs</span>
            {shouldAutoRefresh ? (
              <Badge tone="info" pulse>
                Live · 5s
              </Badge>
            ) : null}
            {filterCounts.errors > 0 ? (
              vmSetupComplete ? (
                <Badge tone="neutral">
                  {filterCounts.errors}{' '}
                  {filterCounts.errors === 1 ? 'warning' : 'warnings'} (resolved)
                </Badge>
              ) : (
                <Badge tone="danger">
                  {filterCounts.errors}{' '}
                  {filterCounts.errors === 1 ? 'error' : 'errors'}
                </Badge>
              )
            ) : null}
          </ResponsiveStack>
        }
        description="Host, QEMU, and guest OS provisioning events recorded for this desktop."
        actions={
          <ResponsiveStack direction="row" gap={2} align="center">
            <Button
              variant={autoScroll ? 'primary' : 'secondary'}
              size="sm"
              icon={<ArrowDownToLine size={14} />}
              onClick={toggleAutoScroll}
              aria-pressed={autoScroll}
            >
              Auto-scroll
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={copied ? <Check size={14} /> : <Copy size={14} />}
              onClick={handleCopyLogs}
              disabled={filteredLogs.length === 0}
            >
              {copied ? 'Copied' : 'Copy Logs'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={() => fetchLogs({ silent: false })}
              loading={refreshing}
              disabled={refreshing}
            >
              Refresh
            </Button>
          </ResponsiveStack>
        }
      >
        <ResponsiveStack direction="col" gap={4}>
          {vmSetupComplete ? (
            <Alert
              tone="success"
              icon={<CheckCircle2 size={15} />}
              title="Operating system installation completed successfully"
            >
              {filterCounts.errors > 0
                ? `Setup finished cleanly. ${filterCounts.errors} transient installer ${
                    filterCounts.errors === 1 ? 'warning was' : 'warnings were'
                  } resolved automatically during provisioning.`
                : 'All provisioning steps finished and this desktop is ready to use.'}
            </Alert>
          ) : null}

          <ResponsiveStack
            direction={{ base: 'col', md: 'row' }}
            gap={3}
            justify="between"
            className="items-stretch md:items-center"
          >
            <ResponsiveStack direction="row" gap={2} align="center" wrap>
              {FILTERS.map((item) => {
                const active = filter === item.id;
                const count = filterCounts[item.id] ?? 0;
                const label =
                  item.id === 'errors' && vmSetupComplete ? 'Warnings' : item.label;
                return (
                  <Button
                    key={item.id}
                    variant={active ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setFilter(item.id)}
                  >
                    {label} ({count})
                  </Button>
                );
              })}
            </ResponsiveStack>

            {lastUpdatedAt ? (
              <span className="text-xs text-fg-muted">
                Last updated {formatTimestamp(lastUpdatedAt.toISOString())}
              </span>
            ) : null}
          </ResponsiveStack>

          {error ? (
            <Alert
              tone="danger"
              icon={<AlertTriangle size={14} />}
              title="Could not load install logs"
              actions={
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => fetchLogs({ silent: false })}
                >
                  Retry
                </Button>
              }
            >
              {error}
            </Alert>
          ) : null}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-fg-muted">
              <Spinner size="sm" />
              <span>Loading install logs…</span>
            </div>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<Terminal size={18} />}
              title="No install logs yet"
              description="Provisioning logs from the host, QEMU, and guest installer appear here while a desktop is created. Desktops created before Install Logs were enabled will not have historical entries."
            />
          ) : filteredLogs.length === 0 ? (
            <EmptyState
              icon={<ScrollText size={18} />}
              title="No matching log entries"
              description="No install logs match the active filter."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setFilter('all')}
                >
                  Show all logs
                </Button>
              }
            />
          ) : (
            <div
              ref={logContainerRef}
              onScroll={handleLogScroll}
              className="max-h-[560px] overflow-y-auto rounded-xl border border-white/[0.08] bg-[#090A0F]/85 py-2 font-mono text-xs shadow-inner"
              role="log"
              aria-live={shouldAutoRefresh ? 'polite' : 'off'}
            >
              {filteredLogs.map((entry, idx) => {
                const levelMeta = getLevelMeta(entry.level);
                const sourcePhase = getSourcePhaseLabel(entry);
                const isError = levelMeta.label === 'ERROR';
                const isWarn = levelMeta.label === 'WARN';
                const calmResolvedError = isError && vmSetupComplete;
                const levelColor = calmResolvedError
                  ? 'text-amber-400'
                  : LEVEL_TEXT_CLASS[levelMeta.label] || 'text-sky-400';
                const rowKey = entry.id || `${entry.createdAt || 'ts'}-${idx}`;

                return (
                  <div
                    key={rowKey}
                    className={`grid grid-cols-1 items-baseline gap-x-3 gap-y-0.5 px-4 py-1.5 transition-colors hover:bg-white/[0.03] sm:grid-cols-[68px_46px_156px_minmax(0,1fr)] ${
                      calmResolvedError
                        ? 'border-l-2 border-amber-400/70 bg-amber-400/[0.05]'
                        : isError
                          ? 'border-l-2 border-rose-500/80 bg-rose-500/[0.08]'
                          : isWarn
                            ? 'border-l-2 border-amber-400/70 bg-amber-400/[0.05]'
                            : 'border-l-2 border-transparent'
                    }`}
                  >
                    <span
                      className="select-none text-[11px] tabular-nums text-white/35"
                      title={formatFullTimestamp(entry.createdAt)}
                    >
                      {formatTimestamp(entry.createdAt)}
                    </span>
                    <span
                      className={`select-none text-[10px] font-semibold tracking-wider ${levelColor}`}
                    >
                      {levelMeta.label}
                    </span>
                    <span
                      className="truncate text-[11px] text-white/45"
                      title={sourcePhase}
                    >
                      {sourcePhase}
                    </span>
                    <pre className="m-0 min-w-0 whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed text-white/90">
                      {String(entry.message || '')
                        .replace(/([?&]token=)[^&\s'"`)]+/gi, '$1[REDACTED]')
                        .replace(/(Authorization:\s*Bearer\s+)[^\s'"`]+/gi, '$1[REDACTED]')}
                    </pre>
                  </div>
                );
              })}
            </div>
          )}
        </ResponsiveStack>
      </Card>
    </ResponsiveStack>
  );
}
