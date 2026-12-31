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
  Activity,
  AlertTriangle,
  Bug,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Download,
  FileJson,
  Gauge,
  Info,
  Layers,
  Radio,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Terminal,
  Upload,
  XCircle,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { createDebugger } from '@/utils/debug';
import { PrivacyInspectorModal } from './PrivacyInspectorModal';

const debug = createDebugger('frontend:desktop-diagnostics');

const DEBUG_TTL_OPTIONS = [15, 30, 60];
const MAX_OFFLINE_DIAG_BYTES = 128 * 1024; // 128 KiB
const AUTO_UPLOAD_POLL_INTERVAL_MS = 3000; // 3 seconds
const AUTO_UPLOAD_POLL_MAX_MS = 120000; // 2 minutes

const OFFLINE_DIAG_COMMANDS = {
  windows:
    'powershell -ExecutionPolicy Bypass -File "C:\\Program Files\\Infinibay\\infinibay-guest-diag.ps1" -OutFile "$env:USERPROFILE\\Desktop\\guest-diag.json"',
  linux: 'sudo /opt/infinibay/agent/infinibay-guest-diag.sh --out ~/guest-diag.json',
};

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

function bottleneckRatingMeta(rating) {
  switch (String(rating || '').toLowerCase()) {
    case 'optimal':
      return { label: 'Optimal', tone: 'success' };
    case 'watch':
      return { label: 'Watch', tone: 'warning' };
    case 'bottlenecked':
      return { label: 'Bottlenecked', tone: 'warning' };
    case 'critical':
      return { label: 'Critical', tone: 'danger' };
    default:
      return { label: 'Ready', tone: 'neutral' };
  }
}

function bottleneckStageMeta(status) {
  switch (String(status || '').toLowerCase()) {
    case 'healthy':
      return { label: 'Healthy', tone: 'success', barClass: 'bg-success' };
    case 'watch':
      return { label: 'Watch', tone: 'warning', barClass: 'bg-warning' };
    case 'bottleneck':
      return { label: 'Bottleneck', tone: 'warning', barClass: 'bg-warning' };
    case 'critical_bottleneck':
      return { label: 'Critical', tone: 'danger', barClass: 'bg-danger' };
    case 'idle':
      return { label: 'Idle', tone: 'neutral', barClass: 'bg-fg-subtle' };
    case 'skip':
    default:
      return { label: 'Skipped', tone: 'neutral', barClass: 'bg-fg-subtle' };
  }
}

const COMPONENT_LABELS = {
  guest_driver: 'Guest Driver / API',
  helios: 'Helios vGPU',
  host_gpu: 'Host GPU',
  present_capture: 'Present / Capture',
  infinigpu_encoder: 'InfiniGPU Encoder',
  network_transport: 'Network Transport',
  client_decoder: 'Client Decoder',
  none: 'None',
};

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
  // Probe options (all ON by default)
  const [includeHeadlessProbe, setIncludeHeadlessProbe] = useState(true);
  const [includeGuestProbe, setIncludeGuestProbe] = useState(true);
  const [includeActiveProbes, setIncludeActiveProbes] = useState(true);

  // Tier 3 Offline Guest Diagnostic Merge state
  const defaultOfflineOs = String(vm?.os || '').toUpperCase().includes('WIN')
    ? 'windows'
    : 'linux';
  const [offlinePanelOpen, setOfflinePanelOpen] = useState(false);
  const [offlineOsTab, setOfflineOsTab] = useState(defaultOfflineOs);
  const [copiedOfflineCmd, setCopiedOfflineCmd] = useState(false);
  const [offlineUploading, setOfflineUploading] = useState(false);
  const [offlineUploadError, setOfflineUploadError] = useState(null);
  const [offlineDiagUpload, setOfflineDiagUpload] = useState(null);
  const [guestDiagRunning, setGuestDiagRunning] = useState(false);
  const [autoUploadSession, setAutoUploadSession] = useState(null);
  const [listeningForAutoUpload, setListeningForAutoUpload] = useState(false);
  const offlineFileInputRef = useRef(null);
  const runDiagnosticRef = useRef(null);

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

  // GPU Pipeline Bottleneck Profiler state
  const [gpuBenchmark, setGpuBenchmark] = useState(null);
  const [benchmarkRunning, setBenchmarkRunning] = useState(false);
  const [benchmarkError, setBenchmarkError] = useState(null);
  const [expandedStageIds, setExpandedStageIds] = useState({});
  const [copiedBenchmark, setCopiedBenchmark] = useState(false);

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
            includeActiveProbes,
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
      if (payload?.gpuBottleneck) {
        setGpuBenchmark(payload.gpuBottleneck);
        setBenchmarkError(null);
      }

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
        toast.warning('Diagnostic complete — issues found', {
          description: `${payload?.rootCauses?.length || 0} root cause(s) identified across ${payload?.counts?.total || 0} checks. Zero-PII bundle ready.`,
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

  useEffect(() => {
    runDiagnosticRef.current = handleRunDiagnostic;
  });

  // Reset auto-upload polling session & benchmark state when switching desktops
  useEffect(() => {
    setListeningForAutoUpload(false);
    setAutoUploadSession(null);
    setGpuBenchmark(null);
    setBenchmarkError(null);
    setExpandedStageIds({});
  }, [vmId]);

  const handleRunGpuBenchmark = async () => {
    if (!vmId || !isRunning || benchmarkRunning) return;
    setBenchmarkRunning(true);
    setBenchmarkError(null);

    try {
      const res = await fetch(
        `/api/diagnostics/vms/${encodeURIComponent(vmId)}/gpu-benchmark`,
        {
          method: 'POST',
          credentials: 'include',
          headers: buildAuthHeaders({
            'Content-Type': 'application/json',
            Accept: 'application/json',
          }),
          body: JSON.stringify({}),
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
            title: 'Benchmark blocked by Zero-PII Canary Gate',
            description:
              payload?.error ||
              `The fail-closed privacy scanner detected ${hits || 'one or more'} sensitive pattern hit${hits === 1 ? '' : 's'} and refused to release the benchmark report.`,
            details:
              categories.length > 0
                ? `Flagged categories: ${categories.join(', ')}. No sensitive data left the server.`
                : 'No sensitive data left the server.',
          };
          if (mountedRef.current) setBenchmarkError(errObj);
          toast.error(errObj.title, { description: errObj.description });
          return;
        }

        if (res.status === 429) {
          const errObj = {
            kind: 'rate_limit',
            title: 'GPU benchmark rate limit reached',
            description:
              payload?.error ||
              'A GPU benchmark ran moments ago for this desktop. Wait a few seconds and retry.',
          };
          if (mountedRef.current) setBenchmarkError(errObj);
          toast.warning(errObj.title, { description: errObj.description });
          return;
        }

        if (res.status === 403) {
          const errObj = {
            kind: 'forbidden',
            title: 'Permission required',
            description:
              payload?.error ||
              'You do not have permission to run GPU benchmarks on this desktop. Ask an administrator for access.',
          };
          if (mountedRef.current) setBenchmarkError(errObj);
          toast.error(errObj.title, { description: errObj.description });
          return;
        }

        const errObj = {
          kind: 'generic',
          title: 'GPU pipeline benchmark failed',
          description:
            payload?.error ||
            payload?.message ||
            `The benchmark endpoint returned HTTP ${res.status}. Check that the desktop is running and try again.`,
        };
        if (mountedRef.current) setBenchmarkError(errObj);
        toast.error(errObj.title, { description: errObj.description });
        return;
      }

      if (!mountedRef.current) return;
      const benchReport = payload?.report || null;
      setGpuBenchmark(benchReport);
      setExpandedStageIds({});

      const rating = String(benchReport?.overallRating || 'optimal').toLowerCase();
      const pb = benchReport?.primaryBottleneck || null;
      if (rating === 'critical' || rating === 'bottlenecked') {
        toast.warning(
          rating === 'critical'
            ? 'GPU benchmark found a critical bottleneck'
            : 'GPU benchmark detected a pipeline bottleneck',
          {
            description: pb
              ? `Primary bottleneck: ${pb.stageName} (${COMPONENT_LABELS[pb.component] || pb.component}).`
              : 'Inspect the 6-stage pipeline waterfall for details.',
          },
        );
      } else if (rating === 'watch') {
        toast.info('GPU benchmark complete — minor watch item', {
          description: pb
            ? `${pb.stageName} is approaching budget thresholds.`
            : 'Pipeline stays within the 16.67 ms (60 FPS) budget.',
        });
      } else {
        toast.success('GPU pipeline benchmark optimal', {
          description: 'All measured stages are within the 16.67 ms (60 FPS) frame budget.',
        });
      }
    } catch (err) {
      debug('GPU benchmark failed for %s: %o', vmId, err);
      const errObj = {
        kind: 'network',
        title: 'Could not reach GPU benchmark service',
        description:
          err?.message ||
          'The request failed before completing. Verify backend connectivity and try again.',
      };
      if (mountedRef.current) setBenchmarkError(errObj);
      toast.error(errObj.title, { description: errObj.description });
    } finally {
      if (mountedRef.current) setBenchmarkRunning(false);
    }
  };

  const toggleStageMetrics = (stageId) => {
    setExpandedStageIds((prev) => ({ ...prev, [stageId]: !prev[stageId] }));
  };

  // Poll every 3s (up to 2 min) while waiting for a self-uploading console 1-liner
  useEffect(() => {
    if (!listeningForAutoUpload || !vmId) return undefined;
    const baseline = autoUploadSession?.baselineReceivedAt || null;
    const startedAt = autoUploadSession?.startedAt || Date.now();
    let inFlight = false;

    const pollStatus = async () => {
      if (inFlight || !mountedRef.current) return;
      if (Date.now() - startedAt >= AUTO_UPLOAD_POLL_MAX_MS) {
        setListeningForAutoUpload(false);
        return;
      }
      inFlight = true;
      try {
        const res = await fetch(
          `/api/diagnostics/vms/${encodeURIComponent(vmId)}/offline-guest-diag/status`,
          {
            method: 'GET',
            credentials: 'include',
            headers: buildAuthHeaders({ Accept: 'application/json' }),
          },
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!mountedRef.current) return;
        const arrived =
          Boolean(data?.present) &&
          (!baseline || (data?.receivedAt && data.receivedAt !== baseline));
        if (arrived) {
          setListeningForAutoUpload(false);
          setAutoUploadSession(null);
          setOfflineUploadError(null);
          setOfflineDiagUpload({
            attached: true,
            filename: data?.os
              ? `Auto-uploaded (${data.os})`
              : 'Auto-uploaded from guest',
            uploadedAt: data?.receivedAt || new Date().toISOString(),
            checksCount: null,
          });
          toast.success(
            'Guest diagnostics uploaded automatically — refreshing report…',
          );
          runDiagnosticRef.current?.();
        }
      } catch (err) {
        debug('Polling offline guest diag status failed for %s: %o', vmId, err);
      } finally {
        inFlight = false;
      }
    };

    const intervalId = setInterval(pollStatus, AUTO_UPLOAD_POLL_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [
    listeningForAutoUpload,
    vmId,
    autoUploadSession?.baselineReceivedAt,
    autoUploadSession?.startedAt,
  ]);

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

  const handleCopyGpuBenchmark = async () => {
    if (!gpuBenchmark) {
      toast.error('No GPU benchmark results available');
      return;
    }
    const rating = String(gpuBenchmark.overallRating || 'unknown').toUpperCase();
    const budget = Number(gpuBenchmark.budgetMs || 16.67).toFixed(2);
    const fps = gpuBenchmark.measuredStreamFps != null ? `${Number(gpuBenchmark.measuredStreamFps).toFixed(1)} FPS` : '—';
    const enc = gpuBenchmark.measuredEncodeMs != null ? `${Number(gpuBenchmark.measuredEncodeMs).toFixed(2)} ms` : '—';
    const mbps = gpuBenchmark.measuredBitrateMbps != null ? `${Number(gpuBenchmark.measuredBitrateMbps).toFixed(2)} Mbps` : '—';
    const rtt = gpuBenchmark.measuredRttMs != null ? `${Number(gpuBenchmark.measuredRttMs).toFixed(2)} ms` : '—';
    const lines = [
      `# Infinibay — Zero-PII GPU Pipeline Bottleneck Profile`,
      '',
      `> **OVERALL RATING: ${rating}** · Stream: \`${fps}\` · Encode: \`${enc}\` · Bitrate: \`${mbps}\` · RTT: \`${rtt}\` · Frame Budget: \`${budget} ms (60 FPS)\``,
      '',
    ];
    if (gpuBenchmark.primaryBottleneck) {
      const pb = gpuBenchmark.primaryBottleneck;
      lines.push(`## Primary Bottleneck: \`${pb.component}\` (${pb.stageId})`);
      lines.push(`- **Summary:** ${pb.summary}`);
      if (pb.recommendedAction) {
        lines.push(`- **Recommended Action:** ${pb.recommendedAction}`);
      }
      lines.push('');
    } else {
      lines.push('## Primary Bottleneck: None detected');
      lines.push('');
    }
    lines.push('## 6-Stage Pipeline Waterfall');
    lines.push('');
    lines.push('| Stage | Component | Status | Latency | Budget % | Finding |');
    lines.push('|---|---|---|---:|---:|---|');
    for (const st of gpuBenchmark.stages || []) {
      const lat = st.latencyMs != null ? `${Number(st.latencyMs).toFixed(2)} ms` : '—';
      const pct = st.budgetPct != null ? `${Number(st.budgetPct).toFixed(1)}%` : '—';
      lines.push(`| **${st.title || st.id}** | \`${st.component || st.id}\` | \`${st.status}\` | ${lat} | ${pct} | ${st.finding || ''} |`);
    }
    const evidenceLines = (gpuBenchmark.stages || [])
      .filter((st) => st.metrics && Object.keys(st.metrics).length > 0)
      .map((st) => `- **${st.id}:** ${normalizeEvidenceItems(st.metrics).map((item) => `\`${item}\``).join(', ')}`);
    if (evidenceLines.length > 0) {
      lines.push('', '## Stage Metrics (Zero-PII)', '', ...evidenceLines);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedBenchmark(true);
      toast.success('Copied GPU benchmark summary to clipboard');
      setTimeout(() => setCopiedBenchmark(false), 2000);
    } catch (err) {
      debug('Failed to copy GPU benchmark summary: %o', err);
      toast.error('Could not copy GPU benchmark summary', {
        description: 'Clipboard permission was denied.',
      });
    }
  };

  const activeGuestCommand = autoUploadSession
    ? (offlineOsTab === 'windows'
      ? autoUploadSession.oneLinerWin
      : autoUploadSession.oneLinerLinux)
    : (OFFLINE_DIAG_COMMANDS[offlineOsTab] || OFFLINE_DIAG_COMMANDS.windows);

  const handleCopyOfflineCommand = async () => {
    const cmd = activeGuestCommand;
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedOfflineCmd(true);
      toast.success(
        autoUploadSession
          ? 'Copied auto-upload diagnostic command'
          : 'Copied offline diagnostic command',
      );
      setTimeout(() => {
        if (mountedRef.current) setCopiedOfflineCmd(false);
      }, 2000);
    } catch (err) {
      debug('Failed to copy offline guest diagnostic command: %o', err);
      toast.error('Could not copy command', {
        description: 'Clipboard permission was denied. Select and copy the command manually.',
      });
    }
  };

  const handleRunGuestDiag = async () => {
    if (!vmId || guestDiagRunning) return;
    setGuestDiagRunning(true);
    setOfflineUploadError(null);

    try {
      const res = await fetch(
        `/api/diagnostics/vms/${encodeURIComponent(vmId)}/run-guest-diag`,
        {
          method: 'POST',
          credentials: 'include',
          headers: buildAuthHeaders({
            'Content-Type': 'application/json',
            Accept: 'application/json',
          }),
          body: JSON.stringify({}),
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
            title: 'Guest diagnostic blocked by Zero-PII Canary Gate',
            description:
              payload?.error ||
              `The fail-closed privacy scanner detected ${hits || 'one or more'} sensitive pattern hit${hits === 1 ? '' : 's'} in the guest output and rejected it.`,
            details:
              categories.length > 0
                ? `Flagged categories: ${categories.join(', ')}. No sensitive data was stored.`
                : 'No sensitive data was stored.',
          };
          if (mountedRef.current) {
            setOfflinePanelOpen(true);
            setOfflineUploadError(errObj);
          }
          toast.error(errObj.title, { description: errObj.description });
          return;
        }

        const errObj = {
          kind: res.status === 403 ? 'forbidden' : 'generic',
          title:
            res.status === 403
              ? 'Permission required'
              : 'Could not run guest diagnostics',
          description:
            payload?.error ||
            payload?.message ||
            `Request failed with HTTP ${res.status}. Try again.`,
        };
        if (mountedRef.current) {
          setOfflinePanelOpen(true);
          setOfflineUploadError(errObj);
        }
        toast.error(errObj.title, { description: errObj.description });
        return;
      }

      if (!mountedRef.current) return;

      if (payload?.mode === 'auto_executed') {
        setListeningForAutoUpload(false);
        setAutoUploadSession(null);
        const checksCount = Number(payload?.checksMergedCount || 0);
        setOfflineDiagUpload({
          attached: true,
          filename: payload?.os
            ? `HyperBus auto-collected (${payload.os})`
            : 'HyperBus auto-collected',
          uploadedAt: new Date().toISOString(),
          checksCount: Number.isFinite(checksCount) && checksCount > 0 ? checksCount : null,
        });
        toast.success(
          'Guest diagnostics collected & Zero-PII verified — refreshing report…',
        );
        runDiagnosticRef.current?.();
        return;
      }

      if (payload?.mode === 'console_one_liner') {
        const nextSession = {
          oneLinerWin: payload.oneLinerWin || '',
          oneLinerLinux: payload.oneLinerLinux || '',
          expiresAt: payload.expiresAt || null,
          reason:
            payload.reason || 'HyperBus is currently offline for this desktop',
          baselineReceivedAt: payload.currentReceivedAt || null,
          startedAt: Date.now(),
        };
        setAutoUploadSession(nextSession);
        setListeningForAutoUpload(true);
        setOfflinePanelOpen(true);

        const preferredCmd =
          offlineOsTab === 'windows'
            ? nextSession.oneLinerWin
            : nextSession.oneLinerLinux;
        let copiedAutomatically = false;
        if (
          preferredCmd &&
          typeof navigator !== 'undefined' &&
          navigator.clipboard?.writeText
        ) {
          try {
            await navigator.clipboard.writeText(preferredCmd);
            copiedAutomatically = true;
            if (mountedRef.current) {
              setCopiedOfflineCmd(true);
              setTimeout(() => {
                if (mountedRef.current) setCopiedOfflineCmd(false);
              }, 2500);
            }
          } catch {
            // Clipboard permission denied — user can click Copy Auto-Upload Command
          }
        }

        toast.info(
          copiedAutomatically
            ? 'Auto-upload command copied — paste it into the VM console'
            : 'Auto-upload command ready — copy and paste it into the VM console',
          {
            description:
              'Single-use 5-minute upload token created. This page will automatically refresh once the guest uploads.',
          },
        );
      }
    } catch (err) {
      debug('Run guest diagnostic failed for %s: %o', vmId, err);
      const errObj = {
        kind: 'network',
        title: 'Could not reach diagnostic service',
        description:
          err?.message ||
          'The request failed before completing. Check backend connectivity and retry.',
      };
      if (mountedRef.current) {
        setOfflinePanelOpen(true);
        setOfflineUploadError(errObj);
      }
      toast.error(errObj.title, { description: errObj.description });
    } finally {
      if (mountedRef.current) setGuestDiagRunning(false);
    }
  };

  const handleOfflineDiagFileChange = async (e) => {
    const file = e?.target?.files?.[0];
    if (e?.target) {
      e.target.value = '';
    }
    if (!file || !vmId || offlineUploading) return;

    setOfflineUploadError(null);

    const lowerName = String(file.name || '').toLowerCase();
    if (!lowerName.endsWith('.json') && file.type !== 'application/json') {
      const errObj = {
        kind: 'validation',
        title: 'Unsupported file format',
        description: 'Select the .json output produced by infinibay-guest-diag.ps1 or infinibay-guest-diag.sh.',
      };
      setOfflineUploadError(errObj);
      toast.error(errObj.title, { description: errObj.description });
      return;
    }

    if (file.size <= 0 || file.size > MAX_OFFLINE_DIAG_BYTES) {
      const errObj = {
        kind: 'validation',
        title: 'File exceeds 128 KiB limit',
        description: `Selected file is ${formatBytes(file.size)}. Offline guest diagnostic payloads are capped at 128 KiB to enforce bounded Zero-PII telemetry.`,
      };
      setOfflineUploadError(errObj);
      toast.error(errObj.title, { description: errObj.description });
      return;
    }

    let parsedJson = null;
    try {
      const rawText = await file.text();
      parsedJson = JSON.parse(rawText);
      if (!parsedJson || typeof parsedJson !== 'object' || Array.isArray(parsedJson)) {
        throw new Error('Root JSON value must be an object.');
      }
    } catch (parseErr) {
      debug('Invalid offline guest diagnostic JSON (%s): %o', file.name, parseErr);
      const errObj = {
        kind: 'validation',
        title: 'Invalid JSON file',
        description:
          'Could not parse the selected file as a JSON object. Verify it is the unmodified output from the offline guest diagnostic script.',
      };
      setOfflineUploadError(errObj);
      toast.error(errObj.title, { description: errObj.description });
      return;
    }

    setOfflineUploading(true);
    try {
      const res = await fetch(
        `/api/diagnostics/vms/${encodeURIComponent(vmId)}/offline-guest-diag`,
        {
          method: 'POST',
          credentials: 'include',
          headers: buildAuthHeaders({
            'Content-Type': 'application/json',
            Accept: 'application/json',
          }),
          body: JSON.stringify(parsedJson),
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
            title: 'Offline guest diagnostic blocked by Zero-PII Canary Gate',
            description:
              payload?.error ||
              `The fail-closed privacy scanner detected ${hits || 'one or more'} sensitive pattern hit${hits === 1 ? '' : 's'} in the uploaded file and rejected it.`,
            details:
              categories.length > 0
                ? `Flagged categories: ${categories.join(', ')}. Re-run the official guest diagnostic script without adding custom logs or personal paths.`
                : 'Re-run the official guest diagnostic script without adding custom logs or personal paths.',
          };
          if (mountedRef.current) setOfflineUploadError(errObj);
          toast.error(errObj.title, { description: errObj.description });
          return;
        }

        const errObj = {
          kind: res.status === 403 ? 'forbidden' : 'generic',
          title:
            res.status === 403
              ? 'Permission required'
              : 'Could not attach offline guest diagnostic',
          description:
            payload?.error ||
            payload?.message ||
            `Upload failed with HTTP ${res.status}. Verify the JSON matches the guest diagnostic schema and try again.`,
        };
        if (mountedRef.current) setOfflineUploadError(errObj);
        toast.error(errObj.title, { description: errObj.description });
        return;
      }

      if (!mountedRef.current) return;
      const checksCount = Number(
        payload?.checksCount ??
          (Array.isArray(payload?.checks) ? payload.checks.length : 0),
      );
      setOfflineDiagUpload({
        attached: true,
        filename: file.name,
        uploadedAt: new Date().toISOString(),
        checksCount: Number.isFinite(checksCount) && checksCount > 0 ? checksCount : null,
      });
      setOfflineUploadError(null);
      toast.success('Offline guest diagnostic attached', {
        description:
          'Zero-PII guest data verified and staged. Re-run diagnostic to merge it into the report and bundle.',
      });
    } catch (err) {
      debug('Offline guest diagnostic upload failed for %s: %o', vmId, err);
      const errObj = {
        kind: 'network',
        title: 'Could not upload offline guest diagnostic',
        description:
          err?.message ||
          'The upload request could not reach the diagnostic service. Check backend connectivity and retry.',
      };
      if (mountedRef.current) setOfflineUploadError(errObj);
      toast.error(errObj.title, { description: errObj.description });
    } finally {
      if (mountedRef.current) setOfflineUploading(false);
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

  const defaultGpuAccelCheck = useMemo(() => {
    const l5 = layers.find((l) => l?.layer === 'L5');
    const checks = Array.isArray(l5?.checks) ? l5.checks : [];
    return checks.find((c) => c?.id === 'L5-GPU-01') || null;
  }, [layers]);

  const hasHyperBusOffline = useMemo(() => {
    if (!report) return false;
    if (
      sortedRootCauses.some(
        (rc) => String(rc?.id || rc?.rule_id || '').toUpperCase() === 'RC-01',
      )
    ) {
      return true;
    }
    for (const layer of layers) {
      const checks = Array.isArray(layer?.checks) ? layer.checks : [];
      for (const chk of checks) {
        const id = String(chk?.id || '').toUpperCase();
        const st = String(chk?.status || '').toLowerCase();
        if (
          (id === 'L2-VSOCK-01' ||
            id === 'L5-HB-01' ||
            id === 'L5-HB-02' ||
            id === 'L5-WIN-01') &&
          st === 'fail'
        ) {
          return true;
        }
      }
    }
    return false;
  }, [report, sortedRootCauses, layers]);

  useEffect(() => {
    if (hasHyperBusOffline) {
      setOfflinePanelOpen(true);
    }
  }, [hasHyperBusOffline]);

  const clientSnapshotAttached = Boolean(report?.clientSnapshotPresent);
  const offlineGuestDiagAttached = Boolean(
    report?.offlineGuestDiagPresent || offlineDiagUpload?.attached,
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
              {clientSnapshotAttached && (
                <Badge tone="info" icon={<Radio size={11} />}>
                  Client Telemetry Attached
                </Badge>
              )}
              {offlineGuestDiagAttached && (
                <Badge tone="info" icon={<FileJson size={11} />}>
                  Offline Guest Diag Attached
                </Badge>
              )}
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
              <label className="flex items-center gap-2 text-xs text-fg cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeActiveProbes}
                  disabled={running}
                  onChange={(e) => setIncludeActiveProbes(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-border-default accent-accent"
                />
                <span>
                  Active GPU &amp; Encoder Probe (<code className="font-mono text-[11px] text-fg-muted">__diag_ephemeral__</code>)
                </span>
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

      {/* GPU PIPELINE BOTTLENECK PROFILER */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Gauge size={16} className="text-accent shrink-0" />
              <h3 className="text-sm font-bold text-fg m-0">
                GPU Pipeline Bottleneck Profiler
              </h3>
              {gpuBenchmark ? (
                <Badge tone={bottleneckRatingMeta(gpuBenchmark.overallRating).tone}>
                  {bottleneckRatingMeta(gpuBenchmark.overallRating).label}
                </Badge>
              ) : (
                <Badge tone="neutral">60 FPS / 16.67 ms Budget</Badge>
              )}
              {gpuBenchmark?.durationMs != null && gpuBenchmark.durationMs > 0 && (
                <span className="font-mono text-[11px] text-fg-subtle">
                  {formatDurationMs(gpuBenchmark.durationMs)}
                </span>
              )}
            </div>
            <p className="text-xs text-fg-muted m-0">
              Pinpoints slowness across Guest 3D API routing, Helios SHM/IPC, Host GPU compute/VRAM, HPRS/HFB0 capture, hardware video encoding, and network/client decode.
            </p>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              {gpuBenchmark && (
                <Button
                  variant="secondary"
                  size="sm"
                  icon={copiedBenchmark ? <Check size={13} /> : <Copy size={13} />}
                  onClick={handleCopyGpuBenchmark}
                >
                  {copiedBenchmark ? 'Copied Summary' : 'Quick Copy Summary'}
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                loading={benchmarkRunning}
                disabled={!vmId || !isRunning || benchmarkRunning}
                title={
                  !isRunning
                    ? 'Start this desktop to run a live GPU pipeline benchmark'
                    : 'Profile all 6 GPU pipeline stages (~1–3s)'
                }
                icon={<Activity size={14} />}
                onClick={handleRunGpuBenchmark}
              >
                {benchmarkRunning ? 'Profiling GPU Pipeline…' : 'Run GPU Benchmark'}
              </Button>
            </div>
            {!isRunning && (
              <span className="text-[11px] text-fg-subtle">
                Start this desktop to run a live benchmark
              </span>
            )}
          </div>
        </div>

        {benchmarkRunning && (
          <div className="rounded-xl border border-accent/20 bg-accent/10 px-4 py-3 flex items-center gap-2.5 text-xs text-fg">
            <Spinner size="sm" />
            <span>
              Sampling live HFB0/HPRS capture FPS, Helios SHM/IPC latency, Host GPU telemetry, and InfiniGPU video encode timing…
            </span>
          </div>
        )}

        {benchmarkError && (
          <Alert
            tone="danger"
            icon={
              benchmarkError.kind === 'canary' ? (
                <ShieldAlert size={16} />
              ) : (
                <AlertTriangle size={16} />
              )
            }
            title={benchmarkError.title}
            actions={
              benchmarkError.kind !== 'forbidden' && isRunning ? (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={benchmarkRunning}
                  onClick={handleRunGpuBenchmark}
                >
                  Retry benchmark
                </Button>
              ) : undefined
            }
          >
            <div className="space-y-1 text-xs">
              <p className="m-0">{benchmarkError.description}</p>
              {benchmarkError.details ? (
                <p className="m-0 text-fg-muted">{benchmarkError.details}</p>
              ) : null}
            </div>
          </Alert>
        )}

        {gpuBenchmark ? (
          <div className="space-y-4">
            {/* Primary Bottleneck Callout */}
            {gpuBenchmark.primaryBottleneck ? (
              <Alert
                tone={
                  gpuBenchmark.primaryBottleneck.status === 'critical_bottleneck'
                    ? 'danger'
                    : 'warning'
                }
                icon={
                  gpuBenchmark.primaryBottleneck.status === 'critical_bottleneck' ? (
                    <XCircle size={16} />
                  ) : (
                    <AlertTriangle size={16} />
                  )
                }
                title={`Primary Bottleneck: ${gpuBenchmark.primaryBottleneck.stageName} (${
                  COMPONENT_LABELS[gpuBenchmark.primaryBottleneck.component] ||
                  gpuBenchmark.primaryBottleneck.component
                })`}
              >
                <div className="space-y-2 text-xs">
                  <p className="m-0">{gpuBenchmark.primaryBottleneck.summary}</p>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-fg-muted">
                    {gpuBenchmark.primaryBottleneck.latencyMs != null && (
                      <span className="rounded border border-border-default bg-surface-raised px-2 py-0.5 text-fg">
                        Latency: {gpuBenchmark.primaryBottleneck.latencyMs.toFixed(2)} ms
                      </span>
                    )}
                    {gpuBenchmark.primaryBottleneck.budgetPct != null && (
                      <span className="rounded border border-border-default bg-surface-raised px-2 py-0.5 text-fg">
                        Budget Impact: {gpuBenchmark.primaryBottleneck.budgetPct.toFixed(1)}% of{' '}
                        {gpuBenchmark.budgetMs} ms
                      </span>
                    )}
                  </div>
                  {gpuBenchmark.primaryBottleneck.recommendedAction && (
                    <div className="rounded-lg border border-border-default bg-surface-raised px-3 py-2 text-fg">
                      <span className="font-bold text-accent">Recommended Action: </span>
                      <span>{gpuBenchmark.primaryBottleneck.recommendedAction}</span>
                    </div>
                  )}
                </div>
              </Alert>
            ) : (
              <Alert
                tone="success"
                icon={<CheckCircle2 size={16} />}
                title={`No GPU pipeline bottlenecks detected (${gpuBenchmark.budgetMs} ms / ${gpuBenchmark.targetFps} FPS budget)`}
              >
                <p className="text-xs m-0">
                  Every measured stage from guest 3D routing through hardware video encoding and transport is operating within target latency bounds.
                </p>
              </Alert>
            )}

            {/* Summary KPI Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              <div className="rounded-xl border border-border-default bg-surface-1 px-3 py-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                  Capture FPS
                </div>
                <div className="font-mono text-sm font-bold text-fg mt-0.5">
                  {gpuBenchmark.measuredCaptureFps != null
                    ? `${gpuBenchmark.measuredCaptureFps} FPS`
                    : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-border-default bg-surface-1 px-3 py-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                  Encode Time
                </div>
                <div className="font-mono text-sm font-bold text-fg mt-0.5">
                  {gpuBenchmark.measuredEncodeMs != null
                    ? `${gpuBenchmark.measuredEncodeMs.toFixed(2)} ms`
                    : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-border-default bg-surface-1 px-3 py-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                  Wire Bitrate
                </div>
                <div className="font-mono text-sm font-bold text-fg mt-0.5">
                  {gpuBenchmark.measuredBitrateMbps != null
                    ? `${gpuBenchmark.measuredBitrateMbps.toFixed(2)} Mbps`
                    : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-border-default bg-surface-1 px-3 py-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                  Stream RTT
                </div>
                <div className="font-mono text-sm font-bold text-fg mt-0.5">
                  {gpuBenchmark.measuredRttMs != null
                    ? `${gpuBenchmark.measuredRttMs.toFixed(1)} ms`
                    : '—'}
                </div>
              </div>
              <div className="rounded-xl border border-border-default bg-surface-1 px-3 py-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">
                  Frame Budget
                </div>
                <div className="font-mono text-sm font-bold text-fg mt-0.5">
                  {gpuBenchmark.budgetMs} ms
                  <span className="text-[11px] font-normal text-fg-muted ml-1">
                    ({gpuBenchmark.targetFps} FPS)
                  </span>
                </div>
              </div>
            </div>

            {/* 6-Stage Pipeline Waterfall */}
            <div className="rounded-xl border border-border-default bg-surface-1 divide-y divide-border-subtle overflow-hidden">
              {(Array.isArray(gpuBenchmark.stages) ? gpuBenchmark.stages : []).map((stage, idx) => {
                const meta = bottleneckStageMeta(stage.status);
                const pct =
                  typeof stage.budgetPct === 'number' && Number.isFinite(stage.budgetPct)
                    ? stage.budgetPct
                    : null;
                const barWidthPct = pct != null ? Math.min(100, Math.max(pct > 0 ? 4 : 0, pct)) : 0;
                const metricChips = normalizeEvidenceItems(stage.metrics);
                const isExpanded = Boolean(expandedStageIds[stage.id]);

                return (
                  <div key={stage.id} className="px-4 py-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-md border border-border-default bg-surface-raised font-mono text-[10px] font-bold text-fg-muted shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-bold text-fg">{stage.name}</span>
                        <span className="rounded-md border border-border-default bg-surface-raised px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
                          {COMPONENT_LABELS[stage.component] || stage.component}
                        </span>
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </div>

                      <div className="flex items-center gap-2.5 font-mono text-[11px] shrink-0">
                        <span className="text-fg font-semibold">
                          {stage.latencyMs != null ? `${stage.latencyMs.toFixed(2)} ms` : '—'}
                        </span>
                        <span className="text-fg-muted">
                          {pct != null ? `${pct.toFixed(1)}% of ${gpuBenchmark.budgetMs} ms` : 'n/a'}
                        </span>
                        {metricChips.length > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleStageMetrics(stage.id)}
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-0.5 text-[11px] font-sans font-medium text-accent hover:underline"
                          >
                            {isExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                            <span>Metrics</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Horizontal Budget Bar */}
                    <div className="h-2 w-full rounded-full bg-surface-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${meta.barClass}`}
                        style={{ width: `${barWidthPct}%` }}
                      />
                    </div>

                    {/* Finding & Recommendation */}
                    <div className="space-y-1">
                      <p className="text-xs text-fg-muted m-0 leading-relaxed">
                        {stage.finding}
                      </p>
                      {stage.recommendation && (
                        <p className="text-xs text-accent m-0">
                          <strong>Recommendation:</strong> {stage.recommendation}
                        </p>
                      )}
                    </div>

                    {/* Expandable Zero-PII Metrics */}
                    {isExpanded && metricChips.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {metricChips.map((chip, mIdx) => (
                          <code
                            key={`${stage.id}-m-${mIdx}`}
                            className="rounded border border-border-subtle bg-surface-sunken px-2 py-0.5 font-mono text-[11px] text-fg-muted break-all"
                          >
                            {chip}
                          </code>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          !benchmarkRunning &&
          !benchmarkError && (
            <div className="rounded-xl border border-dashed border-border-default bg-surface-1 px-4 py-3 text-xs text-fg-muted flex flex-wrap items-center justify-between gap-2">
              <span>
                Click <strong>Run GPU Benchmark</strong> to measure live capture FPS, Helios SHM/IPC roundtrip, host GPU utilization, and encoder timing (~1–3s), or run a Full Diagnostic above.
              </span>
              <span className="font-mono text-[11px] text-fg-subtle">
                Target: 60 FPS · 16.67 ms budget
              </span>
            </div>
          )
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
                    {clientSnapshotAttached && (
                      <Badge tone="info" icon={<Radio size={11} />}>
                        Client Telemetry Attached
                      </Badge>
                    )}
                    {offlineGuestDiagAttached && (
                      <Badge tone="info" icon={<FileJson size={11} />}>
                        Offline Guest Diag Attached
                      </Badge>
                    )}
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

            {/* DEFAULT GUEST GPU ACCELERATION (L5-GPU-01) SUMMARY ROW */}
            {defaultGpuAccelCheck && (() => {
              const ev = defaultGpuAccelCheck.evidence || {};
              const gpuModeLabel =
                typeof ev.gpu_accel_mode === 'string' && ev.gpu_accel_mode
                  ? ev.gpu_accel_mode
                  : 'unknown';
              const isWinEv = ev.guest_os === 'windows';
              const apiChips =
                ev.guest_diag_present === true
                  ? isWinEv
                    ? [
                        { label: `WDDM ${ev.wddm_driver_version_major || 0}.x`, ok: Boolean(ev.wddm_pci_device_ok && Number(ev.wddm_driver_version_major) >= 2) },
                        { label: 'D3D11', ok: ev.gpu_accel_api_d3d11 === true },
                        { label: 'D3D12', ok: ev.gpu_accel_api_d3d12 === true },
                        { label: 'OpenGL', ok: ev.gpu_accel_api_opengl === true },
                        { label: 'Vulkan', ok: ev.gpu_accel_api_vulkan === true },
                      ]
                    : [
                        { label: 'Vulkan', ok: ev.gpu_accel_api_vulkan === true },
                        { label: 'OpenGL/Zink', ok: ev.gpu_accel_api_opengl === true },
                        { label: 'EGL', ok: ev.gpu_accel_egl_ok === true },
                        { label: 'Browser Policy', ok: ev.gpu_accel_browser_policy_ok === true },
                      ]
                  : [];

              return (
                <div className="mt-3 pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Zap size={14} className="text-accent shrink-0" />
                    <span className="text-xs font-bold text-fg">
                      Default GPU Acceleration
                    </span>
                    <span className="font-mono text-[10px] text-fg-subtle">
                      L5-GPU-01
                    </span>
                    <Badge tone={statusToBadgeTone(defaultGpuAccelCheck.status)}>
                      {String(defaultGpuAccelCheck.status || 'skip').toUpperCase()}
                    </Badge>
                    <span className="rounded-md border border-border-default bg-surface-1 px-2 py-0.5 font-mono text-[11px] text-fg-muted">
                      mode={gpuModeLabel}
                    </span>
                    {ev.wddm_allowlist_restricting_defaults === true && (
                      <Badge tone="warning">Allowlist Restricted</Badge>
                    )}
                    {ev.gpu_accel_software_fallback === true && (
                      <Badge tone="danger">Software Fallback</Badge>
                    )}
                  </div>
                  {apiChips.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {apiChips.map((chip) => (
                        <span
                          key={chip.label}
                          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            chip.ok
                              ? 'border-success/20 bg-success/10 text-success'
                              : 'border-danger/20 bg-danger/10 text-danger'
                          }`}
                        >
                          {chip.label}: {chip.ok ? 'OK' : 'OFF'}
                        </span>
                      ))}
                    </div>
                  )}
                  {defaultGpuAccelCheck.summary && (
                    <p className="w-full text-xs text-fg-muted m-0">
                      {defaultGpuAccelCheck.summary}
                    </p>
                  )}
                </div>
              );
            })()}
          </div>

          {/* ISSUES FOUND (ROOT-CAUSE FINDINGS) */}
          <div className="studio-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-fg m-0">Issues Found</h3>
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

      {/* TIER 3 GUEST DIAGNOSTIC MERGE */}
      <div
        className={`studio-card overflow-hidden border ${
          hasHyperBusOffline ? 'border-warning/20' : 'border-border-default'
        }`}
      >
        <div
          className={`px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors ${
            hasHyperBusOffline ? 'bg-warning/10' : 'bg-surface-1'
          }`}
        >
          <button
            type="button"
            onClick={() => setOfflinePanelOpen((open) => !open)}
            aria-expanded={offlinePanelOpen}
            className="flex flex-1 items-center gap-2.5 min-w-0 text-left hover:opacity-90 transition-opacity"
          >
            {offlinePanelOpen ? (
              <ChevronDown size={15} className="text-fg-muted shrink-0" />
            ) : (
              <ChevronRight size={15} className="text-fg-muted shrink-0" />
            )}
            <Terminal
              size={15}
              className={hasHyperBusOffline ? 'text-warning shrink-0' : 'text-accent shrink-0'}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-fg">
                  Tier 3 Guest Diagnostic Merge
                </span>
                {hasHyperBusOffline && (
                  <Badge tone="warning">HyperBus Offline · Recommended</Badge>
                )}
                {offlineGuestDiagAttached && (
                  <Badge tone="info">Offline Guest Diag Attached</Badge>
                )}
                {listeningForAutoUpload && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/10 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                    Listening for auto-upload…
                  </span>
                )}
              </div>
              <p className="text-[11px] text-fg-muted m-0 mt-0.5">
                {hasHyperBusOffline
                  ? 'HyperBus / virtio-vsock is unreachable (RC-01). Run & Auto-Upload to generate a self-uploading console command or upload JSON manually.'
                  : 'Collect L5 guest checks directly over HyperBus or via a self-uploading console command and merge them into the diagnostic bundle.'}
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="primary"
              size="sm"
              loading={guestDiagRunning}
              disabled={!vmId || guestDiagRunning}
              icon={<Zap size={13} />}
              onClick={handleRunGuestDiag}
            >
              {guestDiagRunning
                ? 'Running…'
                : hasHyperBusOffline
                  ? 'Generate Auto-Upload Command'
                  : 'Run & Auto-Upload'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOfflinePanelOpen((open) => !open)}
            >
              {offlinePanelOpen ? 'Hide' : 'Expand'}
            </Button>
          </div>
        </div>

        {offlinePanelOpen && (
          <div className="border-t border-border-subtle p-5 space-y-4">
            {/* Step 1: 1-line command inside VM console */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-fg">
                    {autoUploadSession
                      ? '1. Paste this self-uploading command in a terminal inside the desktop (Connect)'
                      : '1. Run in a terminal inside the desktop (Connect)'}
                  </span>
                  {autoUploadSession && listeningForAutoUpload && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent">
                      <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                      Listening for auto-upload…
                    </span>
                  )}
                </div>
                <div
                  role="group"
                  aria-label="Guest OS diagnostic command"
                  className="inline-flex items-center rounded-lg border border-border-default bg-surface-raised p-0.5 gap-0.5"
                >
                  {[
                    { id: 'windows', label: 'Windows (PowerShell)' },
                    { id: 'linux', label: 'Linux (Shell)' },
                  ].map((tab) => {
                    const active = offlineOsTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setOfflineOsTab(tab.id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                          active
                            ? 'bg-accent/10 text-accent border border-accent/20'
                            : 'text-fg-muted hover:text-fg border border-transparent'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {autoUploadSession && (
                <div className="rounded-lg border border-accent/20 bg-accent/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-fg">
                  <span className="min-w-0">
                    <strong className="text-accent">Auto-Upload Ready:</strong>{' '}
                    {autoUploadSession.reason}. Single-use token expires in 5 minutes and passes the Zero-PII Canary Gate automatically.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setListeningForAutoUpload(false);
                      setAutoUploadSession(null);
                    }}
                    className="text-[11px] font-semibold text-fg-muted hover:text-fg underline shrink-0"
                  >
                    Reset to manual
                  </button>
                </div>
              )}

              <div
                className={`rounded-lg border p-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                  autoUploadSession
                    ? 'border-accent/20 bg-surface-sunken'
                    : 'border-border-default bg-surface-sunken'
                }`}
              >
                <code className="font-mono text-[11px] text-fg break-all leading-relaxed select-all min-w-0 flex-1">
                  {activeGuestCommand}
                </code>
                <Button
                  size="sm"
                  className="shrink-0 whitespace-nowrap"
                  variant={autoUploadSession ? 'primary' : 'secondary'}
                  icon={copiedOfflineCmd ? <Check size={12} /> : <Copy size={12} />}
                  onClick={handleCopyOfflineCommand}
                >
                  {copiedOfflineCmd
                    ? 'Copied'
                    : autoUploadSession
                      ? 'Copy Command'
                      : 'Copy'}
                </Button>
              </div>
            </div>

            {/* Step 2: Upload .json (max 128 KiB) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-fg">
                    2. Upload the generated Zero-PII JSON
                  </div>
                  <p className="text-[11px] text-fg-muted m-0">
                    Accepts <code className="font-mono">.json</code> up to 128 KiB. Every upload passes through the server-side Zero-PII Canary Gate.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={offlineFileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleOfflineDiagFileChange}
                    className="sr-only"
                    aria-label="Upload offline guest diagnostic JSON file"
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={offlineUploading}
                    disabled={!vmId || offlineUploading}
                    icon={<Upload size={13} />}
                    onClick={() => offlineFileInputRef.current?.click()}
                  >
                    {offlineUploading ? 'Validating & Uploading…' : 'Upload Guest Diag (.json)'}
                  </Button>
                </div>
              </div>

              {offlineUploadError && (
                <Alert
                  tone="danger"
                  icon={
                    offlineUploadError.kind === 'canary' ? (
                      <ShieldAlert size={16} />
                    ) : (
                      <AlertTriangle size={16} />
                    )
                  }
                  title={offlineUploadError.title}
                >
                  <div className="space-y-1 text-xs">
                    <p className="m-0">{offlineUploadError.description}</p>
                    {offlineUploadError.details ? (
                      <p className="m-0 text-fg-muted">{offlineUploadError.details}</p>
                    ) : null}
                  </div>
                </Alert>
              )}

              {offlineDiagUpload?.attached && (
                <div className="rounded-lg border border-success/20 bg-success/10 px-3.5 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2 min-w-0">
                    <CheckCircle2 size={15} className="text-success shrink-0 mt-0.5" />
                    <div className="min-w-0 text-xs">
                      <div className="font-semibold text-fg">
                        Offline guest diagnostic staged
                        {offlineDiagUpload.filename ? (
                          <span className="font-mono text-[11px] text-fg-muted ml-1.5">
                            ({offlineDiagUpload.filename})
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-fg-muted m-0 mt-0.5">
                        {offlineDiagUpload.checksCount
                          ? `${offlineDiagUpload.checksCount} guest check(s) passed Zero-PII Canary Gate. Re-run to correlate and include in the bundle.`
                          : 'Passed Zero-PII Canary Gate. Re-run the diagnostic to correlate and include in the support bundle.'}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    loading={running}
                    disabled={!vmId || running}
                    icon={<RefreshCw size={13} />}
                    onClick={handleRunDiagnostic}
                  >
                    Re-run Diagnostic with Merged Guest Data
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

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
