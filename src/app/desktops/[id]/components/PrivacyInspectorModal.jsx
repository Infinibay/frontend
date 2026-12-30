'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Skeleton,
} from '@infinibay/harbor';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { StudioModal } from '@/components/common/StudioModal';
import { createDebugger } from '@/utils/debug';

const debug = createDebugger('frontend:privacy-inspector-modal');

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

function formatBytes(bytes) {
  const safe = Number(bytes || 0);
  if (!Number.isFinite(safe) || safe <= 0) return '0 B';
  if (safe < 1024) return `${safe} B`;
  const kb = safe / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

function countOccurrences(text, needleLower) {
  if (!text || !needleLower) return 0;
  const hay = String(text).toLowerCase();
  let count = 0;
  let pos = 0;
  while (true) {
    const idx = hay.indexOf(needleLower, pos);
    if (idx === -1) break;
    count += 1;
    pos = idx + needleLower.length;
  }
  return count;
}

function renderHighlightedContent(content, query) {
  const text = typeof content === 'string' ? content : String(content ?? '');
  const trimmed = query.trim();
  if (!trimmed) return text;

  const needleLower = trimmed.toLowerCase();
  const hayLower = text.toLowerCase();
  const parts = [];
  let cursor = 0;
  let matchIdx = 0;
  const maxHighlights = 250;

  while (cursor < text.length && matchIdx < maxHighlights) {
    const found = hayLower.indexOf(needleLower, cursor);
    if (found === -1) break;
    if (found > cursor) {
      parts.push(text.slice(cursor, found));
    }
    const matchedText = text.slice(found, found + trimmed.length);
    parts.push(
      <mark
        key={`m-${matchIdx}-${found}`}
        className="bg-warning/20 text-fg rounded px-0.5 font-semibold"
      >
        {matchedText}
      </mark>,
    );
    cursor = found + trimmed.length;
    matchIdx += 1;
  }

  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }

  return parts.length > 0 ? parts : text;
}

function fileIconForPath(path) {
  const lower = String(path || '').toLowerCase();
  if (lower.endsWith('.json')) return <FileJson size={13} className="text-accent shrink-0" />;
  if (lower.endsWith('.md')) return <FileText size={13} className="text-info shrink-0" />;
  return <FileCode2 size={13} className="text-fg-muted shrink-0" />;
}

export function PrivacyInspectorModal({
  open,
  onClose,
  bundleId,
  vmAlias,
  onDownload,
  downloading = false,
  initialSummaryMarkdown = '',
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [bundle, setBundle] = useState(null);
  const [selectedPath, setSelectedPath] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedFile, setCopiedFile] = useState(false);
  const abortRef = useRef(null);

  const fetchBundle = useCallback(async () => {
    if (!bundleId) return;
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/diagnostics/bundles/${encodeURIComponent(bundleId)}`,
        {
          method: 'GET',
          credentials: 'include',
          headers: buildAuthHeaders({ Accept: 'application/json' }),
          signal: controller.signal,
        },
      );

      if (!res.ok) {
        let serverMsg = '';
        try {
          const body = await res.json();
          serverMsg = body?.error || body?.message || '';
        } catch {
          // Ignore non-JSON error bodies
        }

        if (res.status === 404) {
          throw new Error(
            serverMsg ||
              'This diagnostic bundle has expired from temporary storage. Run a fresh diagnostic to inspect and download a new bundle.',
          );
        }
        if (res.status === 403) {
          throw new Error(
            serverMsg ||
              'You do not have permission to inspect diagnostic bundles for this desktop. Ask an administrator for access.',
          );
        }
        throw new Error(
          serverMsg || `Could not load diagnostic bundle preview (HTTP ${res.status}).`,
        );
      }

      const data = await res.json();
      setBundle(data);
      const files = Array.isArray(data?.files) ? data.files : [];
      const defaultFile =
        files.find((f) => String(f.path || '').toLowerCase() === 'summary.md') ||
        files[0] ||
        null;
      setSelectedPath(defaultFile ? defaultFile.path : null);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      debug('Failed to fetch diagnostic bundle %s: %o', bundleId, err);
      setError(err?.message || 'Could not load bundle contents. Check your connection and retry.');
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, [bundleId]);

  useEffect(() => {
    if (!open || !bundleId) return undefined;
    setSearchQuery('');
    setCopiedSummary(false);
    setCopiedFile(false);
    fetchBundle();
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [open, bundleId, fetchBundle]);

  const files = useMemo(
    () => (Array.isArray(bundle?.files) ? bundle.files : []),
    [bundle],
  );

  const searchLower = searchQuery.trim().toLowerCase();

  const fileMatchCounts = useMemo(() => {
    const map = new Map();
    if (!searchLower) return map;
    for (const file of files) {
      map.set(file.path, countOccurrences(file.content || '', searchLower));
    }
    return map;
  }, [files, searchLower]);

  const searchTotals = useMemo(() => {
    if (!searchLower) return { totalMatches: 0, matchedFiles: 0 };
    let totalMatches = 0;
    let matchedFiles = 0;
    for (const count of fileMatchCounts.values()) {
      if (count > 0) {
        totalMatches += count;
        matchedFiles += 1;
      }
    }
    return { totalMatches, matchedFiles };
  }, [fileMatchCounts, searchLower]);

  const selectedFile = useMemo(
    () => files.find((f) => f.path === selectedPath) || files[0] || null,
    [files, selectedPath],
  );

  const totalCheckedBytes = useMemo(() => {
    if (bundle?.canaryGate?.checkedBytes) return bundle.canaryGate.checkedBytes;
    return files.reduce((acc, f) => acc + Number(f.sizeBytes || 0), 0);
  }, [bundle, files]);

  const canaryPassed = bundle?.canaryGate?.passed !== false;
  const canaryHits = Number(bundle?.canaryGate?.hitsCount ?? 0);

  const summaryMarkdown = useMemo(() => {
    if (bundle?.summaryMarkdown) return bundle.summaryMarkdown;
    const summaryFile = files.find((f) => String(f.path || '').toLowerCase() === 'summary.md');
    if (summaryFile?.content) return summaryFile.content;
    return initialSummaryMarkdown || '';
  }, [bundle, files, initialSummaryMarkdown]);

  const handleCopySummary = async () => {
    if (!summaryMarkdown) {
      toast.error('No summary available to copy');
      return;
    }
    try {
      await navigator.clipboard.writeText(summaryMarkdown);
      setCopiedSummary(true);
      toast.success('Copied summary.md to clipboard');
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch (err) {
      debug('Clipboard write failed for summary.md: %o', err);
      toast.error('Could not copy summary', {
        description: 'Your browser blocked clipboard access. Select and copy the text manually.',
      });
    }
  };

  const handleCopySelectedFile = async () => {
    if (!selectedFile?.content) return;
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopiedFile(true);
      toast.success(`Copied ${selectedFile.path}`);
      setTimeout(() => setCopiedFile(false), 2000);
    } catch (err) {
      debug('Clipboard write failed for %s: %o', selectedFile.path, err);
      toast.error('Could not copy file contents');
    }
  };

  const handleDownloadClick = async () => {
    if (!bundleId || !onDownload) return;
    await onDownload(bundleId, bundle?.vmAlias || vmAlias);
  };

  return (
    <StudioModal
      open={open}
      onClose={onClose}
      title="Pre-Download Privacy Inspector"
      description="Inspect every file in this Zero-PII diagnostic archive before downloading or sharing with Infinibay support."
      size="xl"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={!summaryMarkdown || loading}
            icon={copiedSummary ? <Check size={13} /> : <Copy size={13} />}
            onClick={handleCopySummary}
          >
            {copiedSummary ? 'Copied summary.md' : 'Copy summary.md'}
          </Button>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={downloading}
              disabled={!bundleId || loading || Boolean(error) || !canaryPassed}
              icon={<Download size={14} />}
              onClick={handleDownloadClick}
            >
              Download Zero-PII Bundle (.tar.gz)
            </Button>
          </div>
        </div>
      }
    >
      {loading ? (
        <div className="space-y-4">
          <Skeleton width="100%" height={52} />
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 space-y-2">
              <Skeleton width="100%" height={36} />
              <Skeleton width="100%" height={36} />
              <Skeleton width="100%" height={36} />
              <Skeleton width="100%" height={36} />
            </div>
            <div className="md:col-span-8">
              <Skeleton width="100%" height={320} />
            </div>
          </div>
        </div>
      ) : error ? (
        <Alert
          tone="danger"
          icon={<ShieldAlert size={16} />}
          title="Could not load bundle contents"
          actions={
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={13} />}
              onClick={fetchBundle}
            >
              Retry
            </Button>
          }
        >
          <p className="text-xs m-0">{error}</p>
        </Alert>
      ) : (
        <div className="space-y-3">
          {/* TOP ZERO-PII TRUST BAR + LOCAL CLIENT-SIDE PII VERIFIER */}
          <div className="rounded-xl border border-border-default bg-surface-1 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {canaryPassed ? (
                <div className="inline-flex items-center gap-2 rounded-lg border border-success/20 bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
                  <ShieldCheck size={15} className="shrink-0" />
                  <span>
                    Zero-PII Canary Gate Passed · {canaryHits} sensitive hit
                    {canaryHits === 1 ? '' : 's'} across {formatBytes(totalCheckedBytes)}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-lg border border-danger/20 bg-danger/10 px-3 py-1.5 text-xs font-semibold text-danger">
                  <ShieldAlert size={15} className="shrink-0" />
                  <span>
                    Canary Gate Alert · {canaryHits} potential match
                    {canaryHits === 1 ? '' : 'es'} detected
                  </span>
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] font-mono text-fg-muted">
                <span>{files.length} files</span>
                {bundle?.vmAlias ? (
                  <>
                    <span>·</span>
                    <span>{bundle.vmAlias}</span>
                  </>
                ) : null}
              </div>
            </div>

            {/* Client-side PII Search Box */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="relative flex-1 min-w-0">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Verify locally: type your name, email, hostname, or IP to confirm 0 matches…"
                  aria-label="Search all bundle files for personal data"
                  className="w-full h-9 rounded-lg border border-border-default bg-surface-raised pl-9 pr-8 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-fg-subtle hover:text-fg"
                  >
                    <X size={13} />
                  </button>
                ) : null}
              </div>

              {searchLower ? (
                searchTotals.totalMatches === 0 ? (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-success/20 bg-success/10 px-2.5 py-1.5 text-xs font-semibold text-success shrink-0">
                    <ShieldCheck size={13} />
                    <span>0 matches across all {files.length} files</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-warning/20 bg-warning/10 px-2.5 py-1.5 text-xs font-semibold text-warning shrink-0">
                    <Search size={13} />
                    <span>
                      {searchTotals.totalMatches} match
                      {searchTotals.totalMatches === 1 ? '' : 'es'} in {searchTotals.matchedFiles}{' '}
                      file{searchTotals.matchedFiles === 1 ? '' : 's'}
                    </span>
                  </div>
                )
              ) : (
                <span className="text-[11px] text-fg-subtle shrink-0">
                  100% client-side check
                </span>
              )}
            </div>
          </div>

          {/* SPLIT PANE: FILE TREE + MONOSPACE PREVIEW */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 h-[420px] min-h-[320px]">
            {/* Left File List */}
            <div
              role="listbox"
              aria-label="Bundle files"
              className="md:col-span-4 rounded-xl border border-border-default bg-surface-1 overflow-y-auto p-1.5 space-y-1"
            >
              {files.length === 0 ? (
                <div className="p-4 text-xs text-fg-muted text-center">
                  No files in this bundle.
                </div>
              ) : (
                files.map((file) => {
                  const isSelected = selectedFile?.path === file.path;
                  const matchCount = searchLower ? fileMatchCounts.get(file.path) || 0 : null;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full text-left rounded-lg px-2.5 py-2 transition-colors flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-accent/10 border border-accent/20 text-fg'
                          : 'border border-transparent text-fg-muted hover:bg-surface-2 hover:text-fg'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {fileIconForPath(file.path)}
                        <span className="text-xs font-mono truncate">{file.path}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {matchCount !== null ? (
                          <span
                            className={`rounded-full px-1.5 py-px font-mono text-[10px] font-semibold ${
                              matchCount > 0
                                ? 'bg-warning/20 text-warning'
                                : 'bg-success/10 text-success'
                            }`}
                          >
                            {matchCount}
                          </span>
                        ) : null}
                        <span className="text-[10px] font-mono text-fg-subtle">
                          {formatBytes(file.sizeBytes)}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right File Preview */}
            <div className="md:col-span-8 rounded-xl border border-border-default bg-surface-sunken flex flex-col min-h-0 overflow-hidden">
              {selectedFile ? (
                <>
                  <div className="px-3.5 py-2 border-b border-border-subtle bg-surface-1 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      {fileIconForPath(selectedFile.path)}
                      <span className="text-xs font-mono font-semibold text-fg truncate">
                        {selectedFile.path}
                      </span>
                      <Badge tone="neutral">{formatBytes(selectedFile.sizeBytes)}</Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedFile.sha256 ? (
                        <span
                          title={`SHA-256: ${selectedFile.sha256}`}
                          className="hidden sm:inline font-mono text-[10px] text-fg-subtle"
                        >
                          sha256:{String(selectedFile.sha256).slice(0, 12)}…
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={handleCopySelectedFile}
                        className="inline-flex items-center gap-1 rounded-md border border-border-default bg-surface-raised px-2 py-1 text-[11px] font-medium text-fg-muted hover:text-fg transition-colors"
                      >
                        {copiedFile ? <Check size={11} /> : <Copy size={11} />}
                        <span>{copiedFile ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                  <pre className="m-0 p-3.5 text-xs font-mono text-fg whitespace-pre-wrap break-words leading-relaxed overflow-auto flex-1">
                    {renderHighlightedContent(selectedFile.content, searchQuery)}
                  </pre>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center p-6 text-xs text-fg-muted">
                  Select a file on the left to inspect its sanitized contents.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </StudioModal>
  );
}

export default PrivacyInspectorModal;
