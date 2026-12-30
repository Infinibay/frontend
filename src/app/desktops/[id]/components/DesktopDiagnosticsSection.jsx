'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Spinner,
  Switch,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  Bug,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Info,
  Layers,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { createDebugger } from '@/utils/debug';
import { PrivacyInspectorModal } from './PrivacyInspectorModal';

const debug = createDebugger('frontend:desktop-diagnostics');

const DEBUG_TTL_OPTIONS = [15, 30, 60];

const PROGRESS_STAGES = [
  { id: 1, label: 'Host & VMM' },
  { id: 2, label: 'Helios GPU & Streaming' },
  { id: 3, label: 'Guest Agent & Control Plane' },
  { id: 4, label: 'Zero-PII Sanitizer & Canary Gate' },
];

const DEFAULT_LAYER_NAMES = {
  L1: 'Host & GPUs',
  L2: 'VMM & Hyperion',
  L3: 'Helios vGPU & SHM',
  L4: 'InfiniGPU Streaming',
  L5: 'Guest Agent & HyperBus',
  L6: 'Control Plane & Contracts',
};

const SEVERITY_ORDER = {
  critical: 0,
  warning: 1,
  info: 2,
};

function buildAuthHeaders(extra = {}) {
  const headers = { ...extra };
  if (typeof window !== 'undefined' && window.localStorage) {
    const token = window.localStorage.getItem('token');
    if (token) {
      headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    }
  }
  return headers;
}

function parseContentDispositionFilename(headerValue) {
  if (!headerValue || typeof headerValue !== 'string') return null;
  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return null;
    }
  }
  const plainMatch = headerValue.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1]?.trim() || null;
}

function formatBytes(bytes) {
  const safe = Number(bytes || 0);
  if (!Number.isFinite(safe) || safe <= 0) return '0 B';
  if (safe < 1024) return `${safe} B`;
  const kb = safe / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

function formatDurationMs(ms) {
  const safe = Number(ms || 0);
  if (!Number.isFinite(safe) || safe <= 0) return '0 ms';
  if (safe < 1000) return `${Math.round(safe)} ms`;
  return `${(safe / 1000).toFixed(2)} s`;
}

function formatCountdown(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds || 0)));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) return `${hours}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function statusToBadgeTone(status) {
  switch (String(status || '').toLowerCase()) {
    case 'pass':
      return 'success';
    case 'warn':
    case 'warning':
      return 'warning';
    case 'fail':
    case 'error':
    case 'critical':
      return 'danger';
    case 'info':
      return 'info';
    case 'skip':
    default:
      return 'neutral';
  }
}

function statusDotClass(status) {
  switch (String(status || '').toLowerCase()) {
    case 'pass':
      return 'bg-success';
    case 'warn':
    case 'warning':
      return 'bg-warning';
    case 'fail':
    case 'error':
    case 'critical':
      return 'bg-danger';
    default:
      return 'bg-fg-subtle';
  }
}

function normalizeEvidenceItems(evidence) {
  if (evidence == null) return [];
  if (Array.isArray(evidence)) {
    return evidence
      .map((item) => {
        if (item == null) return null;
        if (typeof item === 'string') return item.trim();
        try {
          return JSON.stringify(item);
        } catch {
          return String(item);
        }
      })
      .filter(Boolean);
  }
  if (typeof evidence === 'string') {
    const trimmed = evidence.trim();
    return trimmed ? [trimmed] : [];
  }
  if (typeof evidence === 'object') {
    return Object.entries(evidence)
      .filter(([, val]) => val !== undefined && val !== null && val !== '')
      .map(([key, val]) => {
        const formatted = typeof val === 'object' ? JSON.stringify(val) : String(val);
        return `${key}=${formatted}`;
      });
  }
  return [String(evidence)];
}

export function DesktopDiagnosticsSection({
  vm,
  vmId,
  isRunning,
  onDebugModeChange,
}) {
  // Probe options (both ON by default)
  const [includeHeadlessProbe, setIncludeHeadlessProbe] = useState(true);
  const [includeGuestProbe, setIncludeGuestProbe] = useState(true);

  // Bounded Debug Mode state
  const [debugMode, setDebugMode] = useState({
    enabled: false,
    expiresAt: null,
    remainingSeconds: 0,
    ttlMinutes: 30,
  });
  const [selectedTtl, setSelectedTtl] = useState(30);
  const [debugModeLoading, setDebugModeLoading] = useState(false);

  // Diagnostic Run state
  const [running, setRunning] = useState(false);
  const [activeStage, setActiveStage] = useState(0);
  const [report, setReport] = useState(null);
  const [runError, setRunError] = useState(null);

  // Accordion & UI states
  const [expandedLayers, setExpandedLayers] = useState({});
  const [expandedEvidenceIds, setExpandedEvidenceIds] = useState({});
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Notify parent when debug mode active state changes (e.g. nav badge)
  useEffect(() => {
    onDebugModeChange?.(Boolean(debugMode.enabled && debugMode.remainingSeconds > 0));
  }, [debugMode.enabled, debugMode.remainingSeconds, onDebugModeChange]);

  // Load bounded debug-mode state on mount / vmId change
  const fetchDebugMode = useCallback(async () => {
    if (!vmId) return;
    try {
      const res = await fetch(
        `/api/diagnostics/vms/${encodeURIComponent(vmId)}/debug-mode`,
        {
          method: 'GET',
          credentials: 'include',
          headers: buildAuthHeaders({ Accept: 'application/json' }),
        },
      );
      if (!res.ok) return;
      const data = await res.json();
      if (!mountedRef.current) return;
      const remaining = Math.max(0, Number(data?.remainingSeconds || 0));
      const enabled = Boolean(data?.enabled) && remaining > 0;
      const ttl = DEBUG_TTL_OPTIONS.includes(Number(data?.ttlMinutes))
        ? Number(data.ttlMinutes)
        : 30;
      setDebugMode({
        enabled,
        expiresAt: data?.expiresAt || null,
        remainingSeconds: remaining,
        ttlMinutes: ttl,
      });
      setSelectedTtl(ttl);
    } catch (err) {
      debug('Could not fetch debug-mode status for %s: %o', vmId, err);
    }
  }, [vmId]);

  useEffect(() => {
    fetchDebugMode();
  }, [fetchDebugMode]);

  // Live 1-second countdown while Debug Mode is active
  useEffect(() => {
    if (!debugMode.enabled) return undefined;
    const interval = setInterval(() => {
      setDebugMode((prev) => {
        if (!prev.enabled) return prev;
        let nextRemaining = prev.remainingSeconds - 1;
        if (prev.expiresAt) {
          const msLeft = new Date(prev.expiresAt).getTime() - Date.now();
          if (Number.isFinite(msLeft)) {
            nextRemaining = Math.max(0, Math.floor(msLeft / 1000));
          }
        }
        if (nextRemaining <= 0) {
          return {
            ...prev,
            enabled: false,
            remainingSeconds: 0,
            expiresAt: null,
          };
        }
        return { ...prev, remainingSeconds: nextRemaining };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [debugMode.enabled]);

  // Advance 4-stage progress indicator while diagnostic run is in flight
  useEffect(() => {
    if (!running) {
      setActiveStage(0);
      return undefined;
    }
    setActiveStage(1);
    const t2 = setTimeout(() => setActiveStage(2), 900);
    const t3 = setTimeout(() => setActiveStage(3), 2200);
    const t4 = setTimeout(() => setActiveStage(4), 3800);
    return () => {
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [running]);

  const updateDebugMode = async (enabled, ttlMinutes) => {
    if (!vmId || debugModeLoading) return;
    setDebugModeLoading(true);
    try {
      const res = await fetch(
        `/api/diagnostics/vms/${encodeURIComponent(vmId)}/debug-mode`,
        {
          method: 'POST',
          credentials: 'include',
          headers: buildAuthHeaders({
            'Content-Type': 'application/json',
            Accept: 'application/json',
          }),
          body: JSON.stringify({ enabled, ttlMinutes }),
        },
      );
      if (!res.ok) {
        let serverMsg = '';
        try {
          const body = await res.json();
          serverMsg = body?.error || body?.message || '';
        } catch {
          // Ignore non-JSON body
        }
        if (res.status === 403) {
          throw new Error(
            serverMsg ||
              'You do not have permission to change Debug Mode on this desktop. Ask an administrator.',
          );
        }
        throw new Error(serverMsg || `Could not update Debug Mode (HTTP ${res.status}).`);
      }

      const data = await res.json();
      if (!mountedRef.current) return;
      const remaining = Math.max(0, Number(data?.remainingSeconds || 0));
      const nextEnabled = Boolean(data?.enabled);
      const nextTtl = DEBUG_TTL_OPTIONS.includes(Number(data?.ttlMinutes))
        ? Number(data.ttlMinutes)
        : ttlMinutes;
      setDebugMode({
        enabled: nextEnabled,
        expiresAt: data?.expiresAt || null,
        remainingSeconds: remaining,
        ttlMinutes: nextTtl,
      });
      setSelectedTtl(nextTtl);

      if (nextEnabled) {
        toast.success(`Debug Mode enabled for ${nextTtl} min`, {
          description: 'Verbose Zero-PII telemetry will auto-expire when the timer ends.',
        });
      } else {
        toast.info('Debug Mode disabled', {
          description: 'Telemetry verbosity returned to normal.',
        });
      }
    } catch (err) {
      debug('Failed to update debug-mode for %s: %o', vmId, err);
      toast.error('Debug Mode update failed', {
        description: err?.message || 'Could not toggle Debug Mode. Try again.',
      });
    } finally {
      if (mountedRef.current) setDebugModeLoading(false);
    }
  };

  const handleToggleDebugMode = (e) => {
    const nextEnabled = Boolean(e?.target?.checked);
    updateDebugMode(nextEnabled, selectedTtl);
  };

  const handleSelectTtl = (ttl) => {
    setSelectedTtl(ttl);
    if (debugMode.enabled) {
      updateDebugMode(true, ttl);
    }
  };

  const handleRunDiagnostic = async () => {
    if (!vmId || running) return;
    setRunning(true);
    setRunError(null);

    try {
      const res = await fetch(
        `/api/diagnostics/vms/${encodeURIComponent(vmId)}/run`,
        {
          method: 'POST',
          credentials: 'include',
          headers: buildAuthHeaders({
            'Content-Type': 'application/json',
            Accept: 'application/json',
          }),
          body: JSON.stringify({
            includeHeadlessProbe,
            includeGuestProbe,
          }),
        },
      );

      let payload = null;
      try {
        payload = await res.json();
      } catch {
        payload = null;
      }

      if (!res.ok) {
        if (res.status === 422) {
          const gate = payload?.canaryGate || {};
          const hits = Number(gate.hitsCount || 0);
          const categories = Array.isArray(gate.categoriesHit) ? gate.categoriesHit : [];
          const errObj = {
            kind: 'canary',
            title: 'Bundle blocked by Zero-PII Canary Gate',
            description:
              payload?.error ||
              `The fail-closed privacy scanner detected ${hits || 'one or more'} sensitive pattern hit${hits === 1 ? '' : 's'} and refused to release the bundle.`,
            details:
              categories.length > 0
                ? `Flagged categories: ${categories.join(', ')}. No sensitive data left the server. Retry or ask an operator to check sanitizer rules.`
                : 'No sensitive data left the server. Retry or ask an operator to check sanitizer rules.',
          };
          if (mountedRef.current) setRunError(errObj);
          toast.error(errObj.title, { description: errObj.description });
          return;
        }

        if (res.status === 429) {
          const errObj = {
            kind: 'rate_limit',
            title: 'Diagnostic rate limit reached',
            description:
              payload?.error ||
              'A full diagnostic was run on this desktop moments ago. Wait a short moment before starting another run.',
          };
          if (mountedRef.current) setRunError(errObj);
          toast.warning(errObj.title, { description: errObj.description });
          return;
        }

        if (res.status === 403) {
          const errObj = {
            kind: 'forbidden',
            title: 'Permission required',
            description:
              payload?.error ||
              'You do not have permission to run diagnostics on this desktop. Ask an operator or administrator for access.',
          };
          if (mountedRef.current) setRunError(errObj);
          toast.error(errObj.title, { description: errObj.description });
          return;
        }

        const errObj = {
          kind: 'generic',
          title: 'Diagnostic run failed',
          description:
            payload?.error ||
            payload?.message ||
            `The diagnostic service returned HTTP ${res.status}. Try running the diagnostic again.`,
        };
        if (mountedRef.current) setRunError(errObj);
        toast.error(errObj.title, { description: errObj.description });
        return;
      }

      if (!mountedRef.current) return;
      setReport(payload);

      // Sync bounded debug mode if returned by run endpoint
      if (payload?.debugMode) {
        const remaining = Math.max(0, Number(payload.debugMode.remainingSeconds || 0));
        setDebugMode((prev) => ({
          ...prev,
          enabled: Boolean(payload.debugMode.enabled) && remaining > 0,
          expiresAt: payload.debugMode.expiresAt || null,
          remainingSeconds: remaining,
        }));
      }

      // Auto-expand layers with failures or warnings; collapse passing layers
      const layers = Array.isArray(payload?.layers) ? payload.layers : [];
      const initialExpanded = {};
      for (const l of layers) {
        const st = String(l.status || '').toLowerCase();
        initialExpanded[l.layer] = st === 'fail' || st === 'warn';
      }
      setExpandedLayers(initialExpanded);
      setExpandedEvidenceIds({});

      const overall = String(payload?.overallStatus || 'pass').toLowerCase();
      if (overall === 'fail') {
        toast.error('Diagnostic complete — issues found', {
          description: `${payload?.rootCauses?.length || 0} root cause(s) identified across ${payload?.counts?.total || 0} checks.`,
        });
      } else if (overall === 'warn') {
        toast.warning('Diagnostic complete — warnings detected', {
          description: `${payload?.counts?.warn || 0} warning check(s) found. Zero-PII bundle ready.`,
        });
      } else {
        toast.success('Diagnostic passed across all layers', {
          description: `${payload?.counts?.pass || 0} checks passed · Zero-PII bundle ready.`,
        });
      }
    } catch (err) {
      debug('Diagnostic run failed for %s: %o', vmId, err);
      const errObj = {
        kind: 'network',
        title: 'Could not reach diagnostic service',
        description:
          err?.message ||
          'The request failed before completing. Check that the backend is reachable and retry.',
      };
      if (mountedRef.current) setRunError(errObj);
      toast.error(errObj.title, { description: errObj.description });
    } finally {
      if (mountedRef.current) setRunning(false);
    }
  };

  const handleDownloadBundle = useCallback(async (bundleIdToDownload, aliasOverride) => {
    if (!bundleIdToDownload) return;
    setDownloading(true);
    try {
      const res = await fetch(
        `/api/diagnostics/bundles/${encodeURIComponent(bundleIdToDownload)}/download`,
        {
          method: 'POST',
          credentials: 'include',
          headers: buildAuthHeaders({
            Accept: 'application/gzip, application/octet-stream, application/json',
          }),
        },
      );

      if (!res.ok) {
        let detail = `Could not download support bundle (HTTP ${res.status}).`;
        try {
          const body = await res.json();
          if (body?.error || body?.message) {
            detail = body.error || body.message;
          }
        } catch {
          // Ignore non-JSON body
        }
        throw new Error(detail);
      }

      const rawBlob = await res.blob();
      const blob =
        rawBlob.type === 'application/gzip'
          ? rawBlob
          : new Blob([rawBlob], { type: 'application/gzip' });

      const headerName = parseContentDispositionFilename(
        res.headers.get('content-disposition'),
      );
      const safeAlias = String(aliasOverride || 'desktop')
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'desktop';
      const filename = headerName || `infinibay-diag-${safeAlias}.tar.gz`;

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

      toast.success(`Downloaded ${filename}`, {
        description: 'Zero-PII support archive saved to your computer.',
      });
    } catch (err) {
      debug('Bundle download failed for %s: %o', bundleIdToDownload, err);
      toast.error('Bundle download failed', {
        description: err?.message || 'Could not download the archive. Run a new diagnostic if it expired.',
      });
    } finally {
      if (mountedRef.current) setDownloading(false);
    }
  }, []);

  const handleCopySummary = async () => {
    const md = report?.summaryMarkdown;
    if (!md) {
      toast.error('No diagnostic summary available');
      return;
    }
    try {
      await navigator.clipboard.writeText(md);
      setCopiedSummary(true);
      toast.success('Copied diagnostic summary to clipboard');
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch (err) {
      debug('Failed to copy summaryMarkdown: %o', err);
      toast.error('Could not copy summary', {
        description: 'Clipboard permission was denied. Open Privacy Inspector to copy manually.',
      });
    }
  };

  const sortedRootCauses = useMemo(() => {
    const list = Array.isArray(report?.rootCauses) ? [...report.rootCauses] : [];
    return list.sort((a, b) => {
      const rankA = SEVERITY_ORDER[String(a?.severity || 'info').toLowerCase()] ?? 3;
      const rankB = SEVERITY_ORDER[String(b?.severity || 'info').toLowerCase()] ?? 3;
      return rankA - rankB;
    });
  }, [report]);

  const layers = useMemo(
    () => (Array.isArray(report?.layers) ? report.layers : []),
    [report],
  );

  const allLayersExpanded = useMemo(
    () => layers.length > 0 && layers.every((l) => Boolean(expandedLayers[l.layer])),
    [layers, expandedLayers],
  );

  const toggleAllLayers = () => {
    const next = !allLayersExpanded;
    const updated = {};
    for (const l of layers) {
      updated[l.layer] = next;
    }
    setExpandedLayers(updated);
  };

  const toggleLayer = (layerCode) => {
    setExpandedLayers((prev) => ({ ...prev, [layerCode]: !prev[layerCode] }));
  };

  const toggleEvidence = (id) => {
    setExpandedEvidenceIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const overallStatus = String(report?.overallStatus || 'pass').toLowerCase();
  const counts = report?.counts || { total: 0, pass: 0, warn: 0, fail: 0, skip: 0 };
  const canaryGate = report?.canaryGate || { passed: true, hitsCount: 0, checkedBytes: 0 };

  return (
    <div className="space-y-5">
      {/* TOP HEADER & CONTROLS CARD */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-fg m-0">
                System Diagnostics &amp; Support Bundle
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-success/20 bg-success/10 px-2.5 py-0.5 text-[11px] font-semibold text-success">
                <ShieldCheck size={12} />
                Zero-PII Verified
              </span>
            </div>
            <p className="text-xs text-fg-muted m-0">
              Inspect all 6 workstation layers for {vm?.name || 'this desktop'} and export a sanitized, privacy-audited support archive.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            loading={running}
            disabled={!vmId || running}
            icon={<Stethoscope size={14} />}
            onClick={handleRunDiagnostic}
          >
            {running ? 'Running Diagnostic…' : 'Run Full Diagnostic'}
          </Button>
        </div>

        {/* BOUNDED DEBUG MODE + PROBE OPTIONS BAR */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 pt-1">
          {/* Bounded Debug Mode Card */}
          <div className="xl:col-span-7 rounded-xl border border-border-default bg-surface-1 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="mt-0.5">
                <Switch
                  size="sm"
                  checked={debugMode.enabled}
                  disabled={debugModeLoading || !vmId}
                  onChange={handleToggleDebugMode}
                  aria-label="Enable bounded Debug Mode"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-fg inline-flex items-center gap-1.5">
                    <Bug size={13} className="text-accent" />
                    Bounded Debug Mode
                  </span>
                  {debugMode.enabled && debugMode.remainingSeconds > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-warning/20 bg-warning/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-warning">
                      <Clock size={11} />
                      <span>Active · {formatCountdown(debugMode.remainingSeconds)}</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-fg-subtle">Auto-expires cleanly</span>
                  )}
                </div>
                <p className="text-[11px] text-fg-muted mt-0.5 mb-0">
                  Temporarily captures verbose Helios, streaming, and guest traces for deeper root-cause evidence.
                </p>
              </div>
            </div>

            <div
              role="group"
              aria-label="Debug mode duration"
              className="inline-flex items-center rounded-lg border border-border-default bg-surface-raised p-0.5 gap-0.5 shrink-0"
            >
              {DEBUG_TTL_OPTIONS.map((ttl) => {
                const selected = selectedTtl === ttl;
                return (
                  <button
                    key={ttl}
                    type="button"
                    disabled={debugModeLoading}
                    onClick={() => handleSelectTtl(ttl)}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors ${
                      selected
                        ? 'bg-accent/10 text-accent border border-accent/20'
                        : 'text-fg-muted hover:text-fg border border-transparent'
                    }`}
                  >
                    {ttl} min
                  </button>
                );
              })}
            </div>
          </div>

          {/* Probe Options Card */}
          <div className="xl:col-span-5 rounded-xl border border-border-default bg-surface-1 p-3.5 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
              Active Probes
            </div>
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 text-xs text-fg cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeHeadlessProbe}
                  disabled={running}
                  onChange={(e) => setIncludeHeadlessProbe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border-default accent-accent"
                />
                <span>
                  Headless Streaming Probe (<code className="font-mono text-[11px] text-fg-muted">infinigpu-client</code>)
                </span>
              </label>
              <label className="flex items-center gap-2 text-xs text-fg cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeGuestProbe}
                  disabled={running}
                  onChange={(e) => setIncludeGuestProbe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border-default accent-accent"
                />
                <span>In-Guest Service Probe (HyperBus)</span>
              </label>
            </div>
            {!isRunning && (
              <p className="text-[11px] text-fg-subtle m-0">
                Desktop is currently off — host &amp; VMM layers still run; live guest/streaming probes will gracefully skip.
              </p>
            )}
          </div>
        </div>

        {/* 4-STAGE LIVE PROGRESS BAR WHILE RUNNING */}
        {running && (
          <div className="rounded-xl border border-accent/20 bg-accent/10 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-fg">
                <Spinner size="sm" />
                <span>Collecting Zero-PII telemetry across all 6 layers…</span>
              </div>
              <span className="font-mono text-[11px] text-fg-muted">
                Stage {Math.max(1, activeStage)} / {PROGRESS_STAGES.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {PROGRESS_STAGES.map((stage) => {
                const done = activeStage > stage.id;
                const current = activeStage === stage.id;
                return (
                  <div
                    key={stage.id}
                    className={`rounded-lg border px-3 py-2 flex items-center gap-2 text-xs transition-colors ${
                      done
                        ? 'border-success/20 bg-success/10 text-success'
                        : current
                          ? 'border-accent/20 bg-surface-raised text-fg font-semibold'
                          : 'border-border-subtle bg-surface-1 text-fg-subtle'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 size={14} className="shrink-0" />
                    ) : current ? (
                      <Spinner size="sm" />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-fg-subtle shrink-0 ml-1 mr-0.5" />
                    )}
                    <span className="truncate">
                      {stage.id}. {stage.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ERROR SURFACE (422 CANARY GATE / 429 RATE LIMIT / 403 / NETWORK) */}
      {runError && (
        <Alert
          tone="danger"
          icon={runError.kind === 'canary' ? <ShieldAlert size={16} /> : <AlertTriangle size={16} />}
          title={runError.title}
          actions={
            runError.kind !== 'forbidden' ? (
              <Button
                size="sm"
                variant="secondary"
                disabled={running}
                onClick={handleRunDiagnostic}
              >
                Retry diagnostic
              </Button>
            ) : undefined
          }
        >
          <div className="space-y-1 text-xs">
            <p className="m-0">{runError.description}</p>
            {runError.details ? <p className="m-0 text-fg-muted">{runError.details}</p> : null}
          </div>
        </Alert>
      )}

      {/* EMPTY STATE (BEFORE FIRST RUN) */}
      {!report && !running && !runError && (
        <div className="studio-card p-6">
          <EmptyState
            variant="dashed"
            icon={<Stethoscope size={22} />}
            title="No diagnostic run yet"
            description="Inspect all 6 layers (L1 Host & GPUs through L6 Control Plane) with guaranteed Zero-PII sanitization and export a support-ready .tar.gz bundle."
            actions={
              <Button
                variant="primary"
                size="sm"
                icon={<Stethoscope size={14} />}
                onClick={handleRunDiagnostic}
              >
                Run Full Diagnostic
              </Button>
            }
          />
        </div>
      )}

      {/* RESULTS VIEW */}
      {report && (
        <>
          {/* EXECUTIVE STATUS BANNER */}
          <div
            className={`studio-card p-5 space-y-4 border ${
              overallStatus === 'fail'
                ? 'border-danger/20'
                : overallStatus === 'warn'
                  ? 'border-warning/20'
                  : 'border-success/20'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${
                    overallStatus === 'fail'
                      ? 'bg-danger/10 border-danger/20 text-danger'
                      : overallStatus === 'warn'
                        ? 'bg-warning/10 border-warning/20 text-warning'
                        : 'bg-success/10 border-success/20 text-success'
                  }`}
                >
                  {overallStatus === 'fail' ? (
                    <XCircle size={20} />
                  ) : overallStatus === 'warn' ? (
                    <AlertTriangle size={20} />
                  ) : (
                    <CheckCircle2 size={20} />
                  )}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusToBadgeTone(overallStatus)}>
                      {overallStatus.toUpperCase()}
                    </Badge>
                    <span className="text-sm font-bold text-fg">
                      {overallStatus === 'fail'
                        ? 'Actionable issues detected'
                        : overallStatus === 'warn'
                          ? 'Completed with warnings'
                          : 'All diagnostic checks healthy'}
                    </span>
                    {report.vmAlias ? (
                      <span className="font-mono text-[11px] text-fg-subtle">
                        {report.vmAlias}
                        {report.nodeAlias ? ` @ ${report.nodeAlias}` : ''}
                      </span>
                    ) : null}
                  </div>

                  {/* Metrics strip */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-muted">
                    <span className="font-mono text-fg font-semibold">
                      {counts.total} checks
                    </span>
                    <span className="font-mono text-success">{counts.pass} pass</span>
                    <span className="font-mono text-warning">{counts.warn} warn</span>
                    <span className="font-mono text-danger">{counts.fail} fail</span>
                    {counts.skip > 0 && (
                      <span className="font-mono text-fg-subtle">{counts.skip} skip</span>
                    )}
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-success">
                      <ShieldCheck size={13} />
                      Canary Gate: {canaryGate.hitsCount ?? 0} hits
                    </span>
                    <span>·</span>
                    <span className="font-mono">{formatDurationMs(report.durationMs)}</span>
                    {report.archiveSizeBytes ? (
                      <>
                        <span>·</span>
                        <span className="font-mono">{formatBytes(report.archiveSizeBytes)}</span>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  icon={<ShieldCheck size={14} />}
                  onClick={() => setInspectorOpen(true)}
                >
                  Inspect Privacy &amp; Download (.tar.gz)
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={copiedSummary ? <Check size={13} /> : <Copy size={13} />}
                  onClick={handleCopySummary}
                >
                  {copiedSummary ? 'Copied Summary' : 'Quick Copy Summary'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={downloading}
                  icon={<Download size={13} />}
                  onClick={() => handleDownloadBundle(report.bundleId, report.vmAlias)}
                >
                  Direct Download (.tar.gz)
                </Button>
              </div>
            </div>
          </div>

          {/* PROBLEMAS ENCONTRADOS (ROOT-CAUSE FINDINGS) */}
          <div className="studio-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-fg m-0">Problemas Encontrados</h3>
                <Badge tone={sortedRootCauses.length > 0 ? 'danger' : 'success'}>
                  {sortedRootCauses.length}
                </Badge>
              </div>
              <span className="text-xs text-fg-muted">
                Root causes ranked Critical → Warning → Info
              </span>
            </div>

            {sortedRootCauses.length === 0 ? (
              <Alert
                tone="success"
                icon={<CheckCircle2 size={16} />}
                title="No issues detected across all 6 layers"
              >
                <p className="text-xs m-0">
                  Every host, VMM, Helios vGPU, InfiniGPU streaming, guest agent, and control-plane check completed without root-cause failures.
                </p>
              </Alert>
            ) : (
              <div className="space-y-3">
                {sortedRootCauses.map((rc, index) => {
                  const sev = String(rc?.severity || 'info').toLowerCase();
                  const cardId = rc?.id || `RC-${index + 1}`;
                  const evidenceItems = normalizeEvidenceItems(rc?.evidence);
                  const affectedLayers = Array.isArray(rc?.affectedLayers)
                    ? rc.affectedLayers
                    : [];
                  const suppressedCount = Array.isArray(rc?.suppressedCascadeIds)
                    ? rc.suppressedCascadeIds.length
                    : 0;
                  const showAllEvidence = Boolean(expandedEvidenceIds[cardId]);
                  const visibleEvidence = showAllEvidence
                    ? evidenceItems
                    : evidenceItems.slice(0, 4);

                  return (
                    <div
                      key={cardId}
                      className={`rounded-xl border bg-surface-raised p-4 space-y-3 ${
                        sev === 'critical'
                          ? 'border-danger/20'
                          : sev === 'warning'
                            ? 'border-warning/20'
                            : 'border-border-default'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {sev === 'critical' ? (
                            <XCircle size={17} className="text-danger shrink-0 mt-0.5" />
                          ) : sev === 'warning' ? (
                            <AlertTriangle size={17} className="text-warning shrink-0 mt-0.5" />
                          ) : (
                            <Info size={17} className="text-info shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md border border-border-default bg-surface-1 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-fg">
                                {cardId}
                              </span>
                              <Badge tone={statusToBadgeTone(sev)}>{sev.toUpperCase()}</Badge>
                              <span className="text-sm font-bold text-fg">{rc.title}</span>
                            </div>
                            <p className="text-xs text-fg-muted leading-relaxed m-0">
                              {rc.summary}
                            </p>
                          </div>
                        </div>

                        {affectedLayers.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 shrink-0">
                            {affectedLayers.map((layerCode) => (
                              <span
                                key={layerCode}
                                className="rounded-md border border-border-default bg-surface-1 px-2 py-0.5 font-mono text-[10px] font-semibold text-fg-muted"
                              >
                                {layerCode}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Zero-PII Evidence Chips */}
                      {evidenceItems.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {visibleEvidence.map((item, eIdx) => (
                              <code
                                key={`${cardId}-ev-${eIdx}`}
                                className="rounded-md border border-border-subtle bg-surface-sunken px-2 py-1 font-mono text-[11px] text-fg-muted break-all"
                              >
                                {item}
                              </code>
                            ))}
                          </div>
                          {evidenceItems.length > 4 && (
                            <button
                              type="button"
                              onClick={() => toggleEvidence(cardId)}
                              className="text-[11px] font-medium text-accent hover:underline"
                            >
                              {showAllEvidence
                                ? 'Show fewer evidence items'
                                : `Show all ${evidenceItems.length} evidence items`}
                            </button>
                          )}
                        </div>
                      )}

                      {suppressedCount > 0 && (
                        <div className="text-[11px] text-fg-subtle">
                          Consolidated {suppressedCount} downstream cascade symptom
                          {suppressedCount === 1 ? '' : 's'} into this root cause.
                        </div>
                      )}

                      {/* Highlighted Recommended Action */}
                      {rc.recommendedAction && (
                        <div className="rounded-lg border border-accent/20 bg-accent/10 px-3.5 py-2.5 text-xs text-fg">
                          <span className="font-bold text-accent">Recommended Action: </span>
                          <span>{rc.recommendedAction}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 6-LAYER HEALTH MATRIX (L1..L6) */}
          <div className="studio-card p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers size={15} className="text-accent" />
                <h3 className="text-sm font-bold text-fg m-0">
                  6-Layer Health Matrix (L1–L6)
                </h3>
              </div>
              {layers.length > 0 && (
                <Button variant="ghost" size="sm" onClick={toggleAllLayers}>
                  {allLayersExpanded ? 'Collapse all' : 'Expand all'}
                </Button>
              )}
            </div>

            <div className="space-y-2">
              {layers.map((layerItem) => {
                const code = layerItem.layer;
                const expanded = Boolean(expandedLayers[code]);
                const layerCounts = layerItem.counts || {
                  total: 0,
                  pass: 0,
                  warn: 0,
                  fail: 0,
                  skip: 0,
                };
                const checks = Array.isArray(layerItem.checks) ? layerItem.checks : [];
                const displayName = layerItem.name || DEFAULT_LAYER_NAMES[code] || code;

                return (
                  <div
                    key={code}
                    className="rounded-xl border border-border-default bg-surface-1 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleLayer(code)}
                      aria-expanded={expanded}
                      className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-surface-2 transition-colors"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {expanded ? (
                          <ChevronDown size={15} className="text-fg-muted shrink-0" />
                        ) : (
                          <ChevronRight size={15} className="text-fg-muted shrink-0" />
                        )}
                        <span className="rounded-md border border-border-default bg-surface-raised px-2 py-0.5 font-mono text-[11px] font-bold text-fg">
                          {code}
                        </span>
                        <span className="text-xs font-bold text-fg truncate">
                          {displayName}
                        </span>
                        <Badge tone={statusToBadgeTone(layerItem.status)}>
                          {String(layerItem.status || 'skip').toUpperCase()}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] shrink-0">
                        <span className="text-success">{layerCounts.pass} pass</span>
                        {layerCounts.warn > 0 && (
                          <span className="text-warning">{layerCounts.warn} warn</span>
                        )}
                        {layerCounts.fail > 0 && (
                          <span className="text-danger">{layerCounts.fail} fail</span>
                        )}
                        {layerCounts.skip > 0 && (
                          <span className="text-fg-subtle">{layerCounts.skip} skip</span>
                        )}
                      </div>
                    </button>

                    {expanded && (
                      <div className="border-t border-border-subtle bg-surface-raised divide-y divide-border-subtle">
                        {checks.length === 0 ? (
                          <div className="px-4 py-3 text-xs text-fg-muted">
                            No checks reported in this layer.
                          </div>
                        ) : (
                          checks.map((chk) => {
                            const checkEvidence = normalizeEvidenceItems(chk.evidence);
                            return (
                              <div key={chk.id} className="px-4 py-3 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span
                                      className={`h-2 w-2 rounded-full shrink-0 ${statusDotClass(chk.status)}`}
                                    />
                                    <span className="text-xs font-semibold text-fg">
                                      {chk.title}
                                    </span>
                                    <span className="font-mono text-[10px] text-fg-subtle">
                                      {chk.id}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {chk.durationMs != null && (
                                      <span className="font-mono text-[10px] text-fg-subtle">
                                        {formatDurationMs(chk.durationMs)}
                                      </span>
                                    )}
                                    <Badge tone={statusToBadgeTone(chk.status)}>
                                      {String(chk.status || 'skip').toUpperCase()}
                                    </Badge>
                                  </div>
                                </div>

                                {chk.summary && (
                                  <p className="text-xs text-fg-muted m-0 pl-4">
                                    {chk.summary}
                                  </p>
                                )}

                                {checkEvidence.length > 0 && (
                                  <div className="pl-4 flex flex-wrap gap-1.5 pt-0.5">
                                    {checkEvidence.map((ev, idx) => (
                                      <code
                                        key={`${chk.id}-ev-${idx}`}
                                        className="rounded border border-border-subtle bg-surface-sunken px-2 py-0.5 font-mono text-[11px] text-fg-muted break-all"
                                      >
                                        {ev}
                                      </code>
                                    ))}
                                  </div>
                                )}

                                {chk.recommendation && (
                                  <p className="text-xs text-accent m-0 pl-4">
                                    <strong>Recommendation:</strong> {chk.recommendation}
                                  </p>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* 10-SECOND PRE-DOWNLOAD PRIVACY INSPECTOR MODAL */}
      <PrivacyInspectorModal
        open={inspectorOpen}
        onClose={() => setInspectorOpen(false)}
        bundleId={report?.bundleId || null}
        vmAlias={report?.vmAlias || vm?.name || ''}
        onDownload={handleDownloadBundle}
        downloading={downloading}
        initialSummaryMarkdown={report?.summaryMarkdown || ''}
      />
    </div>
  );
}

export default DesktopDiagnosticsSection;
