'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import { Button, Spinner, Tooltip } from '@infinibay/harbor';
import {
  Copy,
  Eraser,
  Play,
  ShieldAlert,
  Square,
  Terminal as TerminalIcon,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { createDebugger } from '@/utils/debug';
import { extractGqlError, isAbortError } from '../utils/gqlErrors';

const EXECUTE_COMMAND_STUDIO = gql`
  mutation ExecuteCommandStudio(
    $id: String!
    $command: String!
    $shell: String
    $runAs: String
    $timeoutMs: Int
  ) {
    executeCommand(
      id: $id
      command: $command
      shell: $shell
      runAs: $runAs
      timeoutMs: $timeoutMs
    ) {
      success
      message
      response
    }
  }
`;

const debug = createDebugger('frontend:desktop-detail:console');

const COMMAND_TIMEOUT_MS = 65000;
const MAX_INLINE_OUTPUT_LINES = 250;
const PREVIEW_HEAD_LINES = 140;
const PREVIEW_TAIL_LINES = 60;

const KNOWN_CMDS_WIN = [
  'whoami',
  'hostname',
  'ipconfig',
  'nvidia-smi',
  'tasklist',
  'Get-Process',
  'Get-Service',
  'Get-ComputerInfo',
  'systeminfo',
  'netstat -ano',
  'dir',
  'cls',
  'clear',
];

const KNOWN_CMDS_LINUX = [
  'whoami',
  'hostname',
  'ip a',
  'nvidia-smi',
  'df -h',
  'free -h',
  'uptime',
  'ps aux',
  'uname -a',
  'ls -la',
  'systemctl status',
  'clear',
];

function resolveShellParam(isWin, shellKind) {
  if (isWin) return shellKind === 'primary' ? 'powershell' : 'cmd';
  return shellKind === 'primary' ? 'bash' : 'sh';
}

export function RealTerminalConsole({
  vm,
  osLabel,
  isRunning,
  setupComplete,
  onStartDesktop,
  startingDesktop = false,
}) {
  const rawOs = String(vm?.configuration?.os || vm?.os || '').toLowerCase();
  const isWin = rawOs.includes('win');
  const ownerFirst =
    (vm?.user?.firstName || vm?.user?.email?.split('@')[0] || 'user')
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '') || 'user';
  const vmHostSlug = (vm?.name || 'desktop').toLowerCase().replace(/\s+/g, '-');

  const [runAs, setRunAs] = useState('root');
  const [shellKind, setShellKind] = useState('primary');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [runningCmd, setRunningCmd] = useState(false);
  const [expandedEntries, setExpandedEntries] = useState({});
  const [entries, setEntries] = useState(() => [
    {
      id: 'init-1',
      kind: 'banner',
      text: `${vm?.name || 'Desktop'} (${osLabel || vm?.os || 'Guest OS'}) — Infinibay Agent Shell`,
    },
  ]);

  const [executeCommandMutation] = useMutation(EXECUTE_COMMAND_STUDIO);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const activeCmdIdRef = useRef(null);

  const cancelRunningCommand = useCallback((reason = 'cancelled') => {
    const controller = abortRef.current;
    const cmdId = activeCmdIdRef.current;
    if (!controller && !cmdId) return;
    abortRef.current = null;
    activeCmdIdRef.current = null;
    try {
      controller?.abort(reason);
    } catch {
      // Ignore double abort
    }
    setRunningCmd(false);
    if (cmdId) {
      const isTimeout = reason === 'timeout';
      setEntries((prev) => [
        ...prev.map((e) =>
          e.id === cmdId
            ? { ...e, meta: isTimeout ? `${Math.round(COMMAND_TIMEOUT_MS / 1000)}s · timed out` : 'cancelled' }
            : e,
        ),
        {
          id: `cancel-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: 'error',
          text: isTimeout
            ? `Command timed out after ${Math.round(COMMAND_TIMEOUT_MS / 1000)}s. Ensure Infinibay Agent is responding and avoid interactive prompts.`
            : '^C (cancelled)',
        },
      ]);
    }
    setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  // Cleanup any in-flight command on unmount or VM switch
  useEffect(() => {
    return () => {
      try {
        abortRef.current?.abort('unmount');
      } catch {
        // ignore
      }
      abortRef.current = null;
      activeCmdIdRef.current = null;
    };
  }, [vm?.id]);

  // Global Ctrl+C while a command is executing
  useEffect(() => {
    if (!runningCmd) return undefined;
    const onGlobalKey = (e) => {
      if (e.ctrlKey && e.key.toLowerCase() === 'c') {
        const selection = window.getSelection?.()?.toString();
        if (selection) return; // Don't hijack copy when user highlighted text
        e.preventDefault();
        cancelRunningCommand('cancelled');
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [runningCmd, cancelRunningCommand]);

  useEffect(() => {
    setEntries([
      {
        id: `init-${vm?.id || 'vm'}`,
        kind: 'banner',
        text: `${vm?.name || 'Desktop'} (${osLabel || vm?.os || 'Guest OS'}) — Infinibay Agent Shell`,
      },
    ]);
    setHistory([]);
    setHistoryIdx(-1);
    setInput('');
  }, [vm?.id, vm?.name, osLabel, vm?.os]);

  const shellLabel = isWin
    ? shellKind === 'primary'
      ? 'PowerShell'
      : 'CMD'
    : shellKind === 'primary'
      ? 'bash'
      : 'sh';

  const promptText = isWin
    ? shellKind === 'primary'
      ? runAs === 'root'
        ? 'PS C:\\Windows\\system32>'
        : `PS C:\\Users\\${ownerFirst}>`
      : runAs === 'root'
        ? 'C:\\Windows\\system32>'
        : `C:\\Users\\${ownerFirst}>`
    : shellKind === 'primary'
      ? runAs === 'root'
        ? `root@${vmHostSlug}:~#`
        : `${ownerFirst}@${vmHostSlug}:~$`
      : runAs === 'root'
        ? '#'
        : '$';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, runningCmd]);

  const execute = async (rawCmd) => {
    const trimmed = rawCmd.trim();
    if (!trimmed || runningCmd || !vm?.id) return;

    if (trimmed.toLowerCase() === 'clear' || trimmed.toLowerCase() === 'cls') {
      setEntries([]);
      setInput('');
      return;
    }

    const cmdId = `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const activeRunAs = runAs;
    const activePrompt = promptText;

    const controller = new AbortController();
    abortRef.current = controller;
    activeCmdIdRef.current = cmdId;

    setEntries((prev) => [
      ...prev,
      {
        id: cmdId,
        kind: 'command',
        prompt: activePrompt,
        runAs: activeRunAs,
        text: trimmed,
        meta: 'running…',
      },
    ]);
    setHistory((prev) => [trimmed, ...prev.filter((c) => c !== trimmed)].slice(0, 50));
    setHistoryIdx(-1);
    setInput('');
    setRunningCmd(true);

    const startedAt = performance.now();
    const timeoutId = window.setTimeout(() => {
      if (activeCmdIdRef.current === cmdId) {
        cancelRunningCommand('timeout');
      }
    }, COMMAND_TIMEOUT_MS);

    try {
      const shellParam = resolveShellParam(isWin, shellKind);
      const runAsParam = activeRunAs === 'user' ? ownerFirst : 'system';

      const { data } = await executeCommandMutation({
        variables: {
          id: vm.id,
          command: trimmed,
          shell: shellParam,
          runAs: runAsParam,
          timeoutMs: 60000,
        },
        context: {
          fetchOptions: {
            signal: controller.signal,
          },
        },
      });

      window.clearTimeout(timeoutId);
      if (activeCmdIdRef.current !== cmdId) return; // Already cancelled or timed out
      abortRef.current = null;
      activeCmdIdRef.current = null;

      const elapsed = Math.max(1, Math.round(performance.now() - startedAt));
      const res = data?.executeCommand;
      const ok = Boolean(res?.success);
      const rawOutput = ok ? res?.response ?? res?.message : res?.message ?? res?.response;
      const outputText =
        rawOutput ||
        (ok ? '(no output)' : 'Command exited with an error.');

      const hint =
        !ok && rawOutput === 'Failed to execute command on the virtual machine'
          ? '\nHint: Infinibay Agent is not connected or did not respond in time on this desktop.'
          : '';

      setEntries((prev) => [
        ...prev.map((e) =>
          e.id === cmdId
            ? { ...e, meta: `${elapsed}ms · ${ok ? 'exit 0' : 'error'}` }
            : e,
        ),
        {
          id: `out-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: ok ? 'output' : 'error',
          text: `${outputText}${hint}`,
        },
      ]);
    } catch (err) {
      window.clearTimeout(timeoutId);
      if (activeCmdIdRef.current !== cmdId) return; // Already handled by cancelRunningCommand
      abortRef.current = null;
      activeCmdIdRef.current = null;

      if (isAbortError(err)) {
        setEntries((prev) =>
          prev.map((e) => (e.id === cmdId ? { ...e, meta: 'cancelled' } : e)),
        );
        return;
      }

      const elapsed = Math.max(1, Math.round(performance.now() - startedAt));
      const friendly = extractGqlError(err, 'Failed to execute command on the virtual machine.');
      debug.error('executeCommand failed', err);

      setEntries((prev) => [
        ...prev.map((e) =>
          e.id === cmdId ? { ...e, meta: `${elapsed}ms · failed` } : e,
        ),
        {
          id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          kind: 'error',
          text: friendly || 'Command execution failed.',
        },
      ]);
    } finally {
      window.clearTimeout(timeoutId);
      setRunningCmd(false);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  const knownCmds = isWin ? KNOWN_CMDS_WIN : KNOWN_CMDS_LINUX;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      execute(input);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIdx = Math.min(history.length - 1, historyIdx + 1);
      if (nextIdx >= 0 && history[nextIdx]) {
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (!input.trim()) return;
      const match = knownCmds.find((c) =>
        c.toLowerCase().startsWith(input.toLowerCase()),
      );
      if (match) setInput(match);
    } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      setEntries([]);
    }
  };

  const copyTranscript = () => {
    const text = entries
      .map((e) => (e.kind === 'command' ? `${e.prompt} ${e.text}` : e.text))
      .join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    toast.success('Terminal output copied');
  };

  const canExecute = isRunning && setupComplete;

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="w-full max-w-full min-w-0 rounded-xl border border-[#232b3e] bg-[#090b10] text-[#e5e9f0] shadow-xl overflow-hidden flex flex-col cursor-text"
    >
      {/* Always-dark terminal header with explicit hex colors immune to Harbor Light Mode */}
      <div className="min-h-[44px] py-1.5 px-4 border-b border-[#1e2636] bg-[#11141c] flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <TerminalIcon size={13} className="text-[#60a5fa] shrink-0" />
          <span className="truncate text-[#e2e8f0]">
            {runAs === 'root' ? (isWin ? 'SYSTEM' : 'root') : ownerFirst}@{vmHostSlug} — {shellLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full" onClick={(e) => e.stopPropagation()}>
          {runningCmd && (
            <button
              type="button"
              onClick={() => cancelRunningCommand('cancelled')}
              className="inline-flex items-center gap-1 rounded border border-[#f43f5e]/40 bg-[#f43f5e]/15 px-2 py-0.5 text-[11px] font-semibold text-[#fda4af] hover:bg-[#f43f5e]/25 transition-colors"
              aria-label="Cancel running command"
            >
              <Square size={9} />
              Cancel (Ctrl+C)
            </button>
          )}

          {/* Shell Type Selector (PowerShell / CMD on Windows; bash / sh on Linux) */}
          <div
            role="group"
            aria-label="Shell type"
            className="inline-flex items-center rounded border border-[#2a3347] bg-[#07090d] p-0.5 text-[11px]"
          >
            <button
              type="button"
              onClick={() => {
                setShellKind('primary');
                inputRef.current?.focus();
              }}
              className={`px-2 py-0.5 rounded transition-colors ${
                shellKind === 'primary'
                  ? 'bg-[#3b82f6]/25 text-[#93c5fd]'
                  : 'text-[#94a3b8] hover:text-[#f8fafc]'
              }`}
            >
              {isWin ? 'PowerShell' : 'bash'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShellKind('secondary');
                inputRef.current?.focus();
              }}
              className={`px-2 py-0.5 rounded transition-colors ${
                shellKind === 'secondary'
                  ? 'bg-[#3b82f6]/25 text-[#93c5fd]'
                  : 'text-[#94a3b8] hover:text-[#f8fafc]'
              }`}
            >
              {isWin ? 'CMD' : 'sh'}
            </button>
          </div>

          {/* Identity Toggle: SYSTEM/root vs user */}
          <div
            role="group"
            aria-label="Execution identity"
            className="inline-flex items-center rounded border border-[#2a3347] bg-[#07090d] p-0.5 text-[11px]"
          >
            <button
              type="button"
              onClick={() => {
                setRunAs('root');
                inputRef.current?.focus();
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
                runAs === 'root'
                  ? 'bg-[#f59e0b]/20 text-[#fcd34d]'
                  : 'text-[#94a3b8] hover:text-[#f8fafc]'
              }`}
            >
              <ShieldAlert size={11} />
              {isWin ? 'SYSTEM' : 'root'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunAs('user');
                inputRef.current?.focus();
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition-colors ${
                runAs === 'user'
                  ? 'bg-[#10b981]/20 text-[#6ee7b7]'
                  : 'text-[#94a3b8] hover:text-[#f8fafc]'
              }`}
            >
              <User size={11} />
              {ownerFirst}
            </button>
          </div>

          <Tooltip content="Copy output">
            <button
              type="button"
              onClick={copyTranscript}
              className="p-1.5 rounded text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#1e2636] transition-colors"
              aria-label="Copy terminal output"
            >
              <Copy size={13} />
            </button>
          </Tooltip>
          <Tooltip content="Clear (Ctrl+L)">
            <button
              type="button"
              onClick={() => setEntries([])}
              className="p-1.5 rounded text-[#94a3b8] hover:text-[#f8fafc] hover:bg-[#1e2636] transition-colors"
              aria-label="Clear terminal"
            >
              <Eraser size={13} />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* Pure Full-Height Continuous Terminal Buffer (NO preset command chips) */}
      <div
        ref={scrollRef}
        className="h-[520px] w-full overflow-y-auto overflow-x-hidden p-4 font-mono text-[13px] leading-relaxed select-text bg-[#090b10] text-[#e5e9f0]"
      >
        {!canExecute ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 text-[#94a3b8]">
            <TerminalIcon size={28} className="text-[#475569]" />
            <div>
              <div className="text-sm font-sans font-semibold text-[#f8fafc]">
                {!isRunning
                  ? `Desktop is ${vm?.status || 'off'}`
                  : 'Waiting for OS setup to finish'}
              </div>
              <p className="text-xs font-sans text-[#94a3b8] mt-1 max-w-sm">
                {!isRunning
                  ? `Start ${vm?.name || 'this desktop'} to open a live remote shell session.`
                  : 'The remote shell becomes available once initial OS provisioning and Infinibay Agent handshake complete.'}
              </p>
            </div>
            {!isRunning && onStartDesktop && (
              <Button
                variant="primary"
                size="sm"
                icon={<Play size={13} />}
                loading={startingDesktop}
                onClick={(e) => {
                  e.stopPropagation();
                  onStartDesktop();
                }}
              >
                Start Desktop
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-1 min-w-0">
            {entries.map((entry) => {
              if (entry.kind === 'banner') {
                return (
                  <div key={entry.id} className="text-[#64748b] text-xs mb-2 break-words">
                    {entry.text}
                  </div>
                );
              }
              if (entry.kind === 'command') {
                const isRootPrompt = (entry.runAs ?? 'root') === 'root';
                return (
                  <div key={entry.id} className="pt-1.5 flex items-baseline justify-between gap-3 min-w-0">
                    <div className="min-w-0 flex-1 break-words">
                      <span
                        className={
                          isRootPrompt
                            ? 'text-[#fbbf24] font-semibold'
                            : 'text-[#34d399] font-semibold'
                        }
                      >
                        {entry.prompt}
                      </span>{' '}
                      <span className="text-[#f8fafc]">{entry.text}</span>
                    </div>
                    {entry.meta && (
                      <span className="text-[10px] text-[#64748b] shrink-0 whitespace-nowrap">
                        {entry.meta}
                      </span>
                    )}
                  </div>
                );
              }
              if (entry.kind === 'error') {
                return (
                  <pre key={entry.id} className="whitespace-pre-wrap break-words text-[#fb7185] m-0">
                    {entry.text}
                  </pre>
                );
              }
              const allLines = String(entry.text || '').split('\n');
              const isLong = allLines.length > MAX_INLINE_OUTPUT_LINES;
              const isExpanded = Boolean(expandedEntries[entry.id]);
              const displayedText =
                isLong && !isExpanded
                  ? [
                      ...allLines.slice(0, PREVIEW_HEAD_LINES),
                      `\n… ${allLines.length - PREVIEW_HEAD_LINES - PREVIEW_TAIL_LINES} lines hidden (${Math.round(String(entry.text || '').length / 1024)} KB total) …\n`,
                      ...allLines.slice(-PREVIEW_TAIL_LINES),
                    ].join('\n')
                  : entry.text;
              return (
                <div key={entry.id} className="space-y-1">
                  <pre className="whitespace-pre-wrap break-words text-[#cbd5e1] m-0">
                    {displayedText}
                  </pre>
                  {isLong && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedEntries((prev) => ({
                          ...prev,
                          [entry.id]: !prev[entry.id],
                        }));
                      }}
                      className="text-[11px] font-sans text-[#60a5fa] hover:text-[#93c5fd] underline underline-offset-2"
                    >
                      {isExpanded
                        ? `Collapse output (${allLines.length.toLocaleString()} lines)`
                        : `Show all ${allLines.length.toLocaleString()} lines`}
                    </button>
                  )}
                </div>
              );
            })}

            {/* Live Prompt */}
            <div className="pt-1.5 flex items-center gap-2 min-w-0">
              <span
                className={
                  runAs === 'root'
                    ? 'text-[#fbbf24] font-semibold shrink-0'
                    : 'text-[#34d399] font-semibold shrink-0'
                }
              >
                {promptText}
              </span>
              {runningCmd ? (
                <span className="inline-flex items-center gap-2.5 text-xs text-[#94a3b8]">
                  <Spinner size="xs" />
                  <span>Executing…</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      cancelRunningCommand('cancelled');
                    }}
                    className="rounded border border-[#f43f5e]/40 bg-[#f43f5e]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#fda4af] hover:bg-[#f43f5e]/25 transition-colors"
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  autoComplete="off"
                  aria-label="Console command input"
                  className="min-w-0 flex-1 bg-transparent text-[#f8fafc] placeholder-[#475569] focus:outline-none font-mono text-[13px] caret-[#60a5fa]"
                  placeholder="Type a command and press Enter…"
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default RealTerminalConsole;
