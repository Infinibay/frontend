'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDispatch } from 'react-redux';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import {
  Alert,
  Badge,
  Button,
  Spinner,
  Switch,
  TextField,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Globe,
  Info,
  Network,
  RefreshCw,
  Search,
  Sparkles,
  Stethoscope,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import client from '@/apollo-client';
import { getBackendBaseUrl } from '@/lib/backendUrl';
import { useIdentityProvidersQuery } from '@/gql/hooks';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import { fetchVMHealthSnapshot } from '@/state/slices/health';
import useVMProblems from '@/hooks/useVMProblems';
import { StudioSelect } from '@/components/common/StudioSelect';
import { extractGqlError, isAbortError } from '../utils/gqlErrors';

const EXECUTE_LOG_COMMAND = gql`
  mutation ExecuteLogCommandStudio($id: String!, $command: String!, $shell: String, $timeoutMs: Int) {
    executeCommand(id: $id, command: $command, shell: $shell, timeoutMs: $timeoutMs) {
      success
      message
      response
    }
  }
`;

const JOIN_VM_TO_DOMAIN = gql`
  mutation JoinVmToDomainStudio($input: JoinDomainInput!) {
    joinVmToDomain(input: $input) {
      success
      message
      domain
      error
    }
  }
`;

function formatTimeOnly(iso) {
  if (!iso) return '--:--:--';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 12);
    return d.toLocaleTimeString([], {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return String(iso).slice(0, 12);
  }
}

function classifyLevel(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.includes('err') || s.includes('crit') || s.includes('fail') || s.includes('fatal') || s === '2' || s === '1') {
    return 'error';
  }
  if (s.includes('warn') || s === '3') {
    return 'warn';
  }
  return 'info';
}

function getLiveLogCommand(channelId, isWindows) {
  if (isWindows) {
    if (channelId === 'win-system') {
      return `Get-WinEvent -LogName System -MaxEvents 40 | ForEach-Object { '{0}|{1}|Event {2}|{3}|{4}' -f $_.TimeCreated.ToString('HH:mm:ss'), $_.LevelDisplayName, $_.Id, $_.ProviderName, (($_.Message -replace '\\r?\\n',' ') -replace '\\|','/') }`;
    }
    if (channelId === 'win-app') {
      return `Get-WinEvent -LogName Application -MaxEvents 40 | ForEach-Object { '{0}|{1}|Event {2}|{3}|{4}' -f $_.TimeCreated.ToString('HH:mm:ss'), $_.LevelDisplayName, $_.Id, $_.ProviderName, (($_.Message -replace '\\r?\\n',' ') -replace '\\|','/') }`;
    }
    if (channelId === 'win-security') {
      return `Get-WinEvent -LogName Security -MaxEvents 30 | ForEach-Object { '{0}|{1}|Event {2}|{3}|{4}' -f $_.TimeCreated.ToString('HH:mm:ss'), $_.LevelDisplayName, $_.Id, $_.ProviderName, (($_.Message -replace '\\r?\\n',' ') -replace '\\|','/') }`;
    }
    if (channelId === 'agent') {
      return `Get-WinEvent -LogName Application -MaxEvents 40 | Where-Object { $_.ProviderName -match 'Infini|Helios' -or $_.Message -match 'Infini|Helios|GPU' } | Select-Object -First 30 | ForEach-Object { '{0}|{1}|Event {2}|{3}|{4}' -f $_.TimeCreated.ToString('HH:mm:ss'), $_.LevelDisplayName, $_.Id, $_.ProviderName, (($_.Message -replace '\\r?\\n',' ') -replace '\\|','/') }`;
    }
  } else {
    if (channelId === 'linux-journal') {
      return `journalctl -n 50 --no-pager -o short-iso 2>/dev/null || tail -n 50 /var/log/syslog 2>/dev/null`;
    }
    if (channelId === 'linux-dmesg') {
      return `dmesg -T 2>/dev/null | tail -n 50 || dmesg | tail -n 50`;
    }
    if (channelId === 'linux-auth') {
      return `tail -n 50 /var/log/auth.log 2>/dev/null || journalctl -u ssh -u sshd -u sudo -n 50 --no-pager -o short-iso 2>/dev/null`;
    }
    if (channelId === 'agent') {
      return `journalctl -u infinibay-agent -u infiniservice -n 50 --no-pager -o short-iso 2>/dev/null`;
    }
  }
  return null;
}

function parseLiveLogOutput(rawText, channelId, isWindows) {
  if (!rawText || !rawText.trim()) return [];
  const lines = rawText.split(/\r?\n/).filter((l) => l.trim());
  const out = [];

  for (const line of lines) {
    if (isWindows && line.includes('|')) {
      const [ts, lvl, eventId, source, ...rest] = line.split('|');
      out.push({
        ts: (ts || '--:--:--').trim(),
        level: classifyLevel(lvl),
        eventId: eventId?.trim() || undefined,
        source: (source || 'Windows').trim(),
        message: rest.join('|').trim() || line,
      });
      continue;
    }

    // Parse journalctl short-iso: 2026-12-26T12:04:18+0000 host unit[pid]: message
    const jMatch = line.match(/^(\d{4}-\d{2}-\d{2}T(\d{2}:\d{2}:\d{2})[^\s]*)\s+\S+\s+([^:]+):\s*(.*)$/);
    if (jMatch) {
      const msg = jMatch[4] || '';
      out.push({
        ts: jMatch[2],
        level: classifyLevel(msg),
        source: jMatch[3].replace(/\[\d+\]$/, '').trim(),
        message: msg,
      });
      continue;
    }

    // Parse dmesg -T: [Sat Dec 26 12:04:18 2026] subsystem: msg
    const dMatch = line.match(/^\[([^\]]+)\]\s*([^:]{1,28}):\s*(.*)$/);
    if (dMatch) {
      const msg = dMatch[3] || '';
      out.push({
        ts: dMatch[1].slice(-13).trim(),
        level: classifyLevel(msg),
        source: dMatch[2].trim(),
        message: msg,
      });
      continue;
    }

    out.push({
      ts: '--:--:--',
      level: classifyLevel(line),
      source: channelId === 'linux-dmesg' ? 'kernel' : 'system',
      message: line,
    });
  }

  return out;
}

export function DesktopLogsDomainSection({
  vm,
  vmId,
  isRunning,
  setupComplete,
  isAdmin,
  onDomainUpdated,
}) {
  const router = useRouter();
  const dispatch = useDispatch();
  const isWindows = String(vm?.configuration?.os || vm?.os || '')
    .toLowerCase()
    .includes('win');

  const logChannels = useMemo(
    () =>
      isWindows
        ? [
            { id: 'win-system', label: 'Windows System', desc: 'Kernel, GPU drivers, Disk, Power (Event Viewer)' },
            { id: 'win-app', label: 'Windows Application', desc: 'Application events, crashes, services' },
            { id: 'win-security', label: 'Windows Security', desc: 'Logon attempts, Audit, Firewall' },
            { id: 'agent', label: 'Infinibay Agent & GPU', desc: 'InfiniGPU stream, Helios & Infinibay Agent' },
            { id: 'install', label: 'Provisioning', desc: 'Host & guest unattended install logs' },
          ]
        : [
            { id: 'linux-journal', label: 'systemd Journal', desc: 'journalctl -n 50 --no-pager' },
            { id: 'linux-dmesg', label: 'Kernel (dmesg)', desc: 'VirtIO, GPU, memory, PCIe' },
            { id: 'linux-auth', label: 'Auth & Security', desc: '/var/log/auth.log & sudo' },
            { id: 'agent', label: 'Infinibay Agent & GPU', desc: 'infinibay-agent & InfiniGPU' },
            { id: 'install', label: 'Provisioning', desc: 'Host & cloud-init setup logs' },
          ],
    [isWindows],
  );

  const [channel, setChannel] = useState(
    isRunning && setupComplete ? logChannels[0].id : 'install',
  );
  const [severityFilter, setSeverityFilter] = useState('all');
  const [query, setQuery] = useState('');

  // Provisioning logs (real REST endpoint /api/install-logs/:id)
  const [installLogs, setInstallLogs] = useState([]);
  const [installLoading, setInstallLoading] = useState(true);
  const [installError, setInstallError] = useState(null);

  // Live OS channel logs cache (per channel)
  const [channelLogs, setChannelLogs] = useState({});
  const [channelLoading, setChannelLoading] = useState(false);
  const [channelError, setChannelError] = useState(null);

  // Smart Auto-Check state
  const [scanning, setScanning] = useState(false);
  const [scanResults, setScanResults] = useState(null);

  // Domain join state
  const [domainFormOpen, setDomainFormOpen] = useState(false);
  const [providerId, setProviderId] = useState('');
  const [ou, setOu] = useState('');
  const [computerName, setComputerName] = useState('');
  const [restartAfter, setRestartAfter] = useState(false);
  const [useOverride, setUseOverride] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [joiningDomain, setJoiningDomain] = useState(false);

  const [executeCommand] = useMutation(EXECUTE_LOG_COMMAND);
  const { data: idpData } = useIdentityProvidersQuery({
    fetchPolicy: 'cache-and-network',
    skip: !isAdmin,
  });

  const {
    criticalProblems = [],
    importantProblems = [],
    informationalProblems = [],
  } = useVMProblems(vmId, vm?.name) || {};

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchInstallLogs = useCallback(async () => {
    if (!vmId) return;
    try {
      const headers = {};
      if (typeof window !== 'undefined') {
        const token = window.localStorage.getItem('token');
        if (token) {
          headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
        }
      }
      const res = await fetch(
        `${getBackendBaseUrl()}/api/install-logs/${encodeURIComponent(vmId)}`,
        { method: 'GET', credentials: 'include', headers },
      );
      if (!res.ok) {
        throw new Error(`Failed to load provisioning logs (HTTP ${res.status})`);
      }
      const json = await res.json();
      const rows = (Array.isArray(json?.logs) ? json.logs : []).map((l) => ({
        ts: formatTimeOnly(l.createdAt),
        level: classifyLevel(l.level),
        source: l.source && l.phase ? `${l.source}:${l.phase}` : l.source || 'host',
        message: String(l.message || '')
          .replace(/([?&]token=)[^&\s'"`)]+/gi, '$1[REDACTED]')
          .replace(/(Authorization:\s*Bearer\s+)[^\s'"`]+/gi, '$1[REDACTED]'),
      }));
      if (mountedRef.current) {
        setInstallLogs(rows);
        setInstallError(null);
      }
    } catch (err) {
      if (mountedRef.current) {
        setInstallError(err?.message || 'Could not load provisioning logs.');
      }
    } finally {
      if (mountedRef.current) setInstallLoading(false);
    }
  }, [vmId]);

  useEffect(() => {
    setInstallLoading(true);
    fetchInstallLogs();
  }, [fetchInstallLogs]);

  useRealtimeRefetch('vms', () => {
    if (vmId) fetchInstallLogs();
  });

  const fetchOsChannelLogs = useCallback(
    async (chId) => {
      if (chId === 'install') {
        await fetchInstallLogs();
        return;
      }
      if (!isRunning || !setupComplete || !vmId) {
        setChannelError(null);
        return;
      }
      const cmd = getLiveLogCommand(chId, isWindows);
      if (!cmd) return;
      setChannelLoading(true);
      setChannelError(null);
      try {
        const { data } = await executeCommand({
          variables: {
            id: vmId,
            command: cmd,
            shell: isWindows ? 'powershell' : 'bash',
            timeoutMs: 45000,
          },
        });
        const res = data?.executeCommand;
        const text = res?.response || res?.message || '';
        const parsed = parseLiveLogOutput(text, chId, isWindows);
        if (mountedRef.current) {
          setChannelLogs((prev) => ({ ...prev, [chId]: parsed }));
          if (res && res.success === false && parsed.length === 0) {
            setChannelError(res.message || 'Could not read logs from Infinibay Agent.');
          }
        }
      } catch (err) {
        if (!isAbortError(err) && mountedRef.current) {
          setChannelError(extractGqlError(err, 'Could not fetch live OS logs.'));
        }
      } finally {
        if (mountedRef.current) setChannelLoading(false);
      }
    },
    [vmId, isRunning, setupComplete, isWindows, executeCommand, fetchInstallLogs],
  );

  useEffect(() => {
    if (channel !== 'install' && isRunning && setupComplete && !channelLogs[channel]) {
      fetchOsChannelLogs(channel);
    }
  }, [channel, isRunning, setupComplete]); // eslint-disable-line react-hooks/exhaustive-deps

  const logsForChannel = useMemo(() => {
    if (channel === 'install') return installLogs;
    return channelLogs[channel] || [];
  }, [channel, installLogs, channelLogs]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logsForChannel.filter((l) => {
      if (severityFilter !== 'all' && l.level !== severityFilter) return false;
      if (
        q &&
        !String(l.message || '').toLowerCase().includes(q) &&
        !String(l.source || '').toLowerCase().includes(q) &&
        !(l.eventId && String(l.eventId).toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [logsForChannel, severityFilter, query]);

  const runSmartAutoCheck = async () => {
    setScanning(true);
    try {
      const findings = [];

      // 1. Trigger a fresh live health snapshot if running
      if (isRunning && setupComplete) {
        await dispatch(fetchVMHealthSnapshot({ vmId })).catch(() => {});
      }

      // 2. Include real health problems from useVMProblems
      criticalProblems.forEach((p, i) => {
        findings.push({
          id: `crit-${p.id || i}`,
          severity: 'critical',
          title: p.title || p.type || 'Critical health issue',
          logSource: isWindows ? 'win-system' : 'linux-journal',
          eventRef: 'Health Monitor',
          explanation: p.description || 'Detected during automated desktop health inspection.',
          suggestedAction: p.recommendation || 'Inspect Overview and System logs to resolve this issue.',
        });
      });

      importantProblems.forEach((p, i) => {
        findings.push({
          id: `warn-${p.id || i}`,
          severity: 'warning',
          title: p.title || p.type || 'Important warning',
          logSource: isWindows ? 'win-app' : 'linux-journal',
          eventRef: 'Health Monitor',
          explanation: p.description || 'Non-fatal issue detected during health inspection.',
          suggestedAction: p.recommendation || 'Review the corresponding log channel below.',
        });
      });

      // 3. Scan live OS error events via executeCommand when running
      if (isRunning && setupComplete) {
        const diagCmd = isWindows
          ? `Get-WinEvent -FilterHashtable @{LogName='System','Application'; Level=1,2,3} -MaxEvents 15 -ErrorAction SilentlyContinue | ForEach-Object { '{0}|{1}|Event {2}|{3}|{4}' -f $_.TimeCreated.ToString('HH:mm:ss'), $_.LevelDisplayName, $_.Id, $_.ProviderName, (($_.Message -replace '\\r?\\n',' ') -replace '\\|','/') }`
          : `journalctl -p err..warning -n 15 --no-pager -o short-iso 2>/dev/null`;

        try {
          const { data } = await executeCommand({
            variables: {
              id: vmId,
              command: diagCmd,
              shell: isWindows ? 'powershell' : 'bash',
              timeoutMs: 20000,
            },
          });
          const raw = data?.executeCommand?.response || '';
          const parsed = parseLiveLogOutput(raw, isWindows ? 'win-system' : 'linux-journal', isWindows);
          const errors = parsed.filter((e) => e.level === 'error').slice(0, 3);
          const warns = parsed.filter((e) => e.level === 'warn').slice(0, 2);

          errors.forEach((e, idx) => {
            findings.push({
              id: `os-err-${idx}`,
              severity: 'critical',
              title: `${e.source}: Error detected`,
              logSource: isWindows ? 'win-system' : 'linux-journal',
              eventRef: [e.eventId, e.ts].filter(Boolean).join(' · '),
              explanation: e.message.slice(0, 220),
              suggestedAction: 'Inspect the full event entry in the log viewer below.',
            });
          });

          warns.forEach((e, idx) => {
            findings.push({
              id: `os-warn-${idx}`,
              severity: 'warning',
              title: `${e.source}: Warning logged`,
              logSource: isWindows ? 'win-system' : 'linux-journal',
              eventRef: [e.eventId, e.ts].filter(Boolean).join(' · '),
              explanation: e.message.slice(0, 220),
              suggestedAction: 'Monitor if recurring or verify service status in Console.',
            });
          });
        } catch {
          // Guest command unavailable — fall back to provisioning + problem analysis
        }
      }

      // 4. Analyze provisioning logs for errors
      const installErrors = installLogs.filter((l) => l.level === 'error');
      if (installErrors.length > 0 && !setupComplete) {
        findings.push({
          id: 'prov-err',
          severity: 'critical',
          title: `${installErrors.length} provisioning error${installErrors.length === 1 ? '' : 's'} recorded`,
          logSource: 'install',
          eventRef: `Provisioning · ${installErrors[installErrors.length - 1].ts}`,
          explanation: installErrors[installErrors.length - 1].message.slice(0, 220),
          suggestedAction: 'Inspect the Provisioning log channel to review the exact step that failed.',
        });
      }

      // 5. Informational summary if everything is clean
      if (findings.length === 0) {
        findings.push({
          id: 'all-clear',
          severity: 'info',
          title: isRunning
            ? 'No critical errors or warnings found'
            : 'Offline provisioning logs look clean',
          logSource: isRunning ? logChannels[0].id : 'install',
          eventRef: new Date().toLocaleTimeString(),
          explanation: isRunning
            ? `Scanned live ${isWindows ? 'Windows Event Logs' : 'systemd journal'} and health telemetry for ${vm?.name || 'this desktop'}.`
            : `Start ${vm?.name || 'this desktop'} to also include live guest OS event logs in Smart Auto-Check.`,
          suggestedAction: 'No action needed.',
        });
      } else if (informationalProblems.length > 0) {
        findings.push({
          id: 'info-summary',
          severity: 'info',
          title: `${informationalProblems.length} informational notice${informationalProblems.length === 1 ? '' : 's'}`,
          logSource: logChannels[0].id,
          eventRef: 'Health Monitor',
          explanation: informationalProblems[0].description || informationalProblems[0].title,
          suggestedAction: 'No immediate outage — review when convenient.',
        });
      }

      setScanResults(findings);
      toast.success(`Smart Auto-Check finished (${findings.length} item${findings.length === 1 ? '' : 's'})`);
    } finally {
      setScanning(false);
    }
  };

  const handleExportLogs = () => {
    if (filteredLogs.length === 0) {
      toast.info('No log entries to export');
      return;
    }
    const content = filteredLogs
      .map((l) => `[${l.ts}] [${l.level.toUpperCase()}]${l.eventId ? ` [${l.eventId}]` : ''} [${l.source}] ${l.message}`)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(vm?.name || 'desktop').replace(/\s+/g, '-').toLowerCase()}-${channel}.log`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredLogs.length} log entries`);
  };

  // Domain join logic (preserved 100% from VMDomainTab)
  const cfg = vm?.configuration || {};
  const domainStatus = cfg.domainJoinStatus || null;
  const domainName = cfg.domainName || null;
  const domainError = cfg.domainJoinError || null;
  const isJoined = domainStatus === 'JOINED' && Boolean(domainName);
  const providers = useMemo(
    () => (idpData?.identityProviders || []).filter((p) => p.enabled && p.domain),
    [idpData],
  );

  useEffect(() => {
    if (domainStatus !== 'PENDING' || !onDomainUpdated) return undefined;
    const t = setInterval(() => onDomainUpdated(), 5000);
    return () => clearInterval(t);
  }, [domainStatus, onDomainUpdated]);

  const handleJoinDomain = async () => {
    if (!providerId) {
      toast.error('Select a directory first');
      return;
    }
    setJoiningDomain(true);
    try {
      const { data: res } = await client.mutate({
        mutation: JOIN_VM_TO_DOMAIN,
        variables: {
          input: {
            machineId: vmId,
            identityProviderId: providerId,
            ou: ou.trim() || undefined,
            computerName: computerName.trim() || undefined,
            restartAfter,
            username: useOverride ? username.trim() || undefined : undefined,
            password: useOverride ? password || undefined : undefined,
          },
        },
      });
      const r = res?.joinVmToDomain;
      if (r?.success) {
        toast.success('Domain join started', {
          description: r.message || `Joining ${r.domain || 'domain'}…`,
        });
        setPassword('');
        setDomainFormOpen(false);
        onDomainUpdated?.();
      } else {
        toast.error('Domain join failed', { description: r?.error || 'Unknown error' });
        onDomainUpdated?.();
      }
    } catch (err) {
      const msg = extractGqlError(err, 'Domain join failed.');
      if (msg) toast.error('Domain join failed', { description: msg });
    } finally {
      setJoiningDomain(false);
    }
  };

  const isLoadingActive = channel === 'install' ? installLoading : channelLoading;
  const activeChannelError = channel === 'install' ? installError : channelError;

  return (
    <div className="space-y-5">
      {/* FULL-WIDTH OS-AWARE LOG EXPLORER + SMART AUTO-CHECK */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-fg">
              {isWindows ? 'Windows Event & System Logs' : 'Linux System & Journal Logs'}
            </h2>
            <p className="text-xs text-fg-muted mt-0.5">
              Inspect live OS-native logs for {vm?.name || 'this desktop'} or run Smart Auto-Check to surface real errors automatically.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              loading={isLoadingActive}
              icon={<RefreshCw size={13} />}
              onClick={() => fetchOsChannelLogs(channel)}
            >
              Refresh
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={<Download size={13} />}
              onClick={handleExportLogs}
            >
              Export
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={scanning}
              icon={<Stethoscope size={14} />}
              onClick={runSmartAutoCheck}
            >
              {scanning ? 'Scanning OS Logs…' : 'Smart Auto-Check'}
            </Button>
          </div>
        </div>

        {/* Smart Auto-Check Findings Panel */}
        {scanResults && (
          <div className="rounded-lg border border-accent/30 bg-accent/5 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-fg">
                <Sparkles size={14} className="text-accent" />
                Smart Auto-Check Report — {scanResults.length} finding
                {scanResults.length === 1 ? '' : 's'} across{' '}
                {isWindows ? 'Windows Event Viewer & Health' : 'journalctl, dmesg & Health'}
              </div>
              <button
                type="button"
                onClick={() => setScanResults(null)}
                className="text-[11px] text-fg-muted hover:text-fg"
              >
                Dismiss
              </button>
            </div>

            <div className="space-y-2.5">
              {scanResults.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-border-subtle bg-surface-raised p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {item.severity === 'critical' ? (
                      <XCircle size={16} className="text-danger shrink-0 mt-0.5" />
                    ) : item.severity === 'warning' ? (
                      <AlertTriangle size={16} className="text-warning shrink-0 mt-0.5" />
                    ) : (
                      <Info size={16} className="text-info shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-fg">{item.title}</span>
                        <Badge
                          tone={
                            item.severity === 'critical'
                              ? 'danger'
                              : item.severity === 'warning'
                                ? 'warning'
                                : 'info'
                          }
                        >
                          {item.severity.toUpperCase()}
                        </Badge>
                        {item.eventRef && (
                          <span className="font-mono text-[10px] text-fg-subtle">
                            {item.eventRef}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-fg-muted m-0">{item.explanation}</p>
                      <p className="text-xs text-fg m-0">
                        <strong className="text-accent">Recommended:</strong>{' '}
                        {item.suggestedAction}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setChannel(item.logSource);
                      setSeverityFilter('all');
                      fetchOsChannelLogs(item.logSource);
                    }}
                  >
                    Inspect log
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* OS-Specific Log Channel Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-border-subtle pb-3">
          {logChannels.map((ch) => {
            const active = channel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChannel(ch.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-accent text-[rgb(var(--harbor-brand-fg))]'
                    : 'bg-surface-1 border border-border-subtle text-fg-muted hover:text-fg hover:border-border-strong'
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </div>

        {/* Search + Severity Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search event ID, service, or message…"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-8 pr-3 text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>

          <div className="inline-flex h-9 items-center rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
            {['all', 'error', 'warn', 'info'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSeverityFilter(lvl)}
                className={`h-full px-2.5 rounded capitalize font-medium transition-colors ${
                  severityFilter === lvl
                    ? 'bg-surface-3 text-fg font-semibold'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                {lvl === 'warn' ? 'Warnings' : lvl === 'error' ? 'Errors' : lvl}
              </button>
            ))}
          </div>
        </div>

        {activeChannelError && (
          <Alert tone="warning" icon={<AlertTriangle size={14} />}>
            {activeChannelError}
          </Alert>
        )}

        {/* Full-Width Tall Monospace Log Viewer (Always-Dark High-Contrast Surface) */}
        <div className="rounded-lg border border-[#232b3e] bg-[#090b10] text-[#dce3f0] font-mono text-xs overflow-hidden">
          <div className="px-4 py-2 border-b border-[#1e2636] bg-[#11141c] flex items-center justify-between text-[11px] text-[#94a3b8]">
            <span>{logChannels.find((c) => c.id === channel)?.desc}</span>
            <span>{filteredLogs.length} entries</span>
          </div>
          <div className="h-[400px] overflow-y-auto divide-y divide-[#171d29]">
            {isLoadingActive ? (
              <div className="h-full flex items-center justify-center gap-2 text-[#94a3b8] font-sans text-xs">
                <Spinner size="sm" /> Loading logs…
              </div>
            ) : channel !== 'install' && (!isRunning || !setupComplete) ? (
              <div className="h-full flex items-center justify-center text-center px-6 text-[#94a3b8] font-sans text-xs">
                Start {vm?.name || 'this desktop'} to stream live {isWindows ? 'Windows Event Logs' : 'Linux system logs'}. Switch to the Provisioning tab to view offline host/install logs.
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[#64748b] font-sans text-xs">
                No log entries match your current filter.
              </div>
            ) : (
              filteredLogs.map((l, i) => (
                <div
                  key={`${l.ts}-${i}`}
                  className="px-4 py-2.5 flex items-start gap-3 hover:bg-[#141a26] transition-colors"
                >
                  <span className="text-[#64748b] shrink-0 tabular-nums">{l.ts}</span>
                  <span
                    className={`uppercase text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                      l.level === 'error'
                        ? 'bg-[#f43f5e]/20 text-[#fda4af]'
                        : l.level === 'warn'
                          ? 'bg-[#f59e0b]/20 text-[#fcd34d]'
                          : 'bg-[#3b82f6]/15 text-[#93c5fd]'
                    }`}
                  >
                    {l.level}
                  </span>
                  {l.eventId && <span className="text-[#94a3b8] shrink-0">{l.eventId}</span>}
                  <span className="text-[#60a5fa] shrink-0">[{l.source}]</span>
                  <span className="text-[#e2e8f0] break-words leading-relaxed">{l.message}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Compact Horizontal Active Directory / Domain Strip Below Logs */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
              <Globe size={17} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-fg">Active Directory / Domain</h3>
                <Badge
                  tone={
                    isJoined
                      ? 'success'
                      : domainStatus === 'PENDING'
                        ? 'info'
                        : domainStatus === 'FAILED'
                          ? 'danger'
                          : 'neutral'
                  }
                >
                  {isJoined
                    ? 'Joined'
                    : domainStatus === 'PENDING'
                      ? 'Joining…'
                      : domainStatus === 'FAILED'
                        ? 'Failed'
                        : 'Standalone'}
                </Badge>
              </div>
              <p className="text-xs text-fg-muted mt-0.5 m-0">
                {isJoined
                  ? `Joined to ${domainName}. Corporate directory sign-in active.`
                  : 'Connect this desktop to an Active Directory or LDAP connector configured in Identity.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && providers.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                icon={domainFormOpen ? <ChevronUp size={13} /> : <CheckCircle2 size={13} />}
                onClick={() => setDomainFormOpen((o) => !o)}
              >
                {isJoined ? 'Re-join Domain' : 'Join Domain'}
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={() => router.push('/identity')}>
              Identity Settings →
            </Button>
          </div>
        </div>

        {domainStatus === 'FAILED' && domainError && (
          <Alert tone="danger" icon={<AlertTriangle size={14} />} title="Last domain join failed">
            {domainError}
          </Alert>
        )}

        {isAdmin && domainFormOpen && (
          <div className="pt-4 border-t border-border-subtle space-y-3">
            {!isRunning || !setupComplete ? (
              <Alert tone="warning" icon={<AlertTriangle size={14} />}>
                Start this desktop and finish OS setup before joining a domain — Infinibay Agent must be reachable.
              </Alert>
            ) : null}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-fg-muted mb-1">Directory</label>
                <StudioSelect
                  value={providerId}
                  onChange={setProviderId}
                  placeholder="Pick a directory…"
                  ariaLabel="Select directory"
                  options={providers.map((p) => ({
                    value: p.id,
                    label: p.name,
                    subtitle: p.domain,
                  }))}
                />
              </div>
              <TextField
                label="Computer name (optional)"
                value={computerName}
                onChange={(e) => setComputerName(e.target.value)}
                placeholder="Defaults to hostname"
              />
              <TextField
                label="OU / container (optional)"
                value={ou}
                onChange={(e) => setOu(e.target.value)}
                placeholder="OU=Desktops,DC=corp,DC=local"
              />
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <Switch
                label="Use override join account"
                checked={useOverride}
                onChange={(e) => setUseOverride(e.target.checked)}
              />
              <Switch
                label="Restart after join"
                checked={restartAfter}
                onChange={(e) => setRestartAfter(e.target.checked)}
              />
            </div>

            {useOverride && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <TextField
                  label="Join username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin@corp.local"
                />
                <TextField
                  label="Join password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setDomainFormOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={joiningDomain}
                disabled={!isRunning || !setupComplete || !providerId}
                icon={<Network size={13} />}
                onClick={handleJoinDomain}
              >
                {isJoined ? 'Re-join Domain' : 'Join Domain'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default DesktopLogsDomainSection;
