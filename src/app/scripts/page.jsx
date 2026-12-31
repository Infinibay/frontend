'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Copy,
  FileCode,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  Page,
  Button,
  IconButton,
  Alert,
  Badge,
  Checkbox,
  EmptyState,
  Spinner,
  Tooltip,
} from '@infinibay/harbor';
import { PageHeader } from '@/components/common/PageHeader';
import { StudioSelect } from '@/components/common/StudioSelect';
import { StudioModal } from '@/components/common/StudioModal';
import { OsIcon } from '@/components/common/OsIcon';

import {
  useScriptsQuery,
  useDeleteScriptMutation,
  useExecuteScriptMutation,
  useScheduleScriptMutation,
} from '@/gql/hooks';
import { fetchVms } from '@/state/slices/vms';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { usePageHeader } from '@/hooks/usePageHeader';
import {
  SIMPLE_MAINTENANCE_SCHEDULES,
  getScriptDistros,
  getTweakMeta,
  scriptMatchesVmOs,
} from '@/utils/tweakCatalog';

function getScriptKind(script) {
  const meta = getTweakMeta(script);
  if (meta.kind === 'tweak') return 'tweak';
  if (meta.kind === 'maintenance') return 'maintenance';
  const tags = (script.tags || []).map((t) => String(t).toLowerCase());
  if (
    script.fileName?.startsWith('golden-image/') ||
    tags.some((t) => ['tweak', 'privacy', 'bloatware', 'optimization'].includes(t))
  ) {
    return 'tweak';
  }
  return 'maintenance';
}

function normalizeScriptCategory(script) {
  if (!script?.category) return 'Maintenance';
  const c = String(script.category).trim();
  return c.charAt(0).toUpperCase() + c.slice(1);
}

/**
 * Unattended Apply Modal — runs selected script on chosen desktops immediately
 * or on a simple maintenance schedule via real GraphQL mutations.
 */
function ApplyScriptModal({ open, onClose, script, machines }) {
  const [selectedVmIds, setSelectedVmIds] = useState([]);
  const [scheduleId, setScheduleId] = useState('now');
  const [applying, setApplying] = useState(false);
  const [results, setResults] = useState(null);

  const [executeScript] = useExecuteScriptMutation();
  const [scheduleScript] = useScheduleScriptMutation();

  const compatibleMachines = useMemo(() => {
    if (!script) return machines || [];
    return (machines || []).filter((vm) => {
      const vmOs = vm?.configuration?.os || vm?.os || '';
      return scriptMatchesVmOs(script, vmOs);
    });
  }, [machines, script]);

  useEffect(() => {
    if (open) {
      setResults(null);
      setScheduleId('now');
      if (compatibleMachines.length === 1) {
        setSelectedVmIds([compatibleMachines[0].id]);
      } else {
        setSelectedVmIds([]);
      }
    }
  }, [open, compatibleMachines]);

  const toggleVm = (id) => {
    setSelectedVmIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleApply = async () => {
    if (!script) return;
    if (selectedVmIds.length === 0) {
      toast.error('Select at least one desktop');
      return;
    }
    setApplying(true);
    const schedule = SIMPLE_MAINTENANCE_SCHEDULES.find((s) => s.id === scheduleId);
    const summary = [];

    try {
      if (scheduleId === 'now') {
        for (const vmId of selectedVmIds) {
          const vm = (machines || []).find((m) => m.id === vmId);
          const isRunningReady =
            (vm?.status || '').toLowerCase() === 'running' &&
            !!vm?.configuration?.setupComplete;

          try {
            if (isRunningReady) {
              const res = await executeScript({
                variables: {
                  input: {
                    scriptId: script.id,
                    machineId: vmId,
                    inputValues: {},
                  },
                },
              });
              const r = res.data?.executeScript;
              if (r?.success === false) {
                summary.push({
                  vmName: vm?.name || vmId,
                  ok: false,
                  detail: r.error || r.message || 'Execution failed',
                });
              } else {
                summary.push({
                  vmName: vm?.name || vmId,
                  ok: true,
                  detail: 'Executed live via Infinibay Agent',
                });
              }
            } else {
              const res = await scheduleScript({
                variables: {
                  input: {
                    scriptId: script.id,
                    machineIds: [vmId],
                    inputValues: {},
                    scheduleType: 'IMMEDIATE',
                  },
                },
              });
              const r = res.data?.scheduleScript;
              if (r?.success === false) {
                summary.push({
                  vmName: vm?.name || vmId,
                  ok: false,
                  detail: r.error || 'Could not queue script',
                });
              } else {
                summary.push({
                  vmName: vm?.name || vmId,
                  ok: true,
                  detail: 'Queued — runs automatically when desktop starts',
                });
              }
            }
          } catch (err) {
            summary.push({
              vmName: vm?.name || vmId,
              ok: false,
              detail: err?.message || 'Unexpected error',
            });
          }
        }
      } else {
        try {
          const res = await scheduleScript({
            variables: {
              input: {
                scriptId: script.id,
                machineIds: selectedVmIds,
                inputValues: {},
                scheduleType: 'PERIODIC',
                repeatIntervalMinutes: schedule.repeatIntervalMinutes,
              },
            },
          });
          const r = res.data?.scheduleScript;
          if (r?.success === false) {
            summary.push({
              vmName: `${selectedVmIds.length} desktop(s)`,
              ok: false,
              detail: r.error || 'Failed to schedule',
            });
          } else {
            summary.push({
              vmName: `${selectedVmIds.length} desktop(s)`,
              ok: true,
              detail: `Scheduled (${schedule.label})`,
            });
          }
        } catch (err) {
          summary.push({
            vmName: `${selectedVmIds.length} desktop(s)`,
            ok: false,
            detail: err?.message || 'Failed to schedule',
          });
        }
      }

      setResults(summary);
      const okCount = summary.filter((s) => s.ok).length;
      const failCount = summary.length - okCount;
      if (failCount === 0) {
        toast.success(`Executed "${script.name}" on ${okCount} target${okCount === 1 ? '' : 's'}`);
      } else if (okCount > 0) {
        toast.warning(`${okCount} succeeded, ${failCount} failed`);
      } else {
        toast.error('Could not execute script');
      }
    } finally {
      setApplying(false);
    }
  };

  return (
    <StudioModal
      open={open}
      onClose={() => !applying && onClose?.()}
      title={script ? `Run "${script.name}"` : 'Run Script'}
      description="Runs automatically inside the selected desktop(s) via Infinibay Agent."
      size="md"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={applying}>
            {results ? 'Done' : 'Cancel'}
          </Button>
          {!results && (
            <Button
              variant="primary"
              size="sm"
              icon={<Play size={13} />}
              loading={applying}
              disabled={applying || selectedVmIds.length === 0}
              onClick={handleApply}
            >
              {applying
                ? 'Running…'
                : `Run on ${selectedVmIds.length} desktop${selectedVmIds.length === 1 ? '' : 's'}`}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4 text-xs">
        {results ? (
          <div className="space-y-2">
            <div className="font-semibold text-fg">Execution summary</div>
            {results.map((r, i) => (
              <div
                key={`${r.vmName}-${i}`}
                className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 ${
                  r.ok
                    ? 'border-success/30 bg-success/10 text-fg'
                    : 'border-danger/30 bg-danger/10 text-fg'
                }`}
              >
                {r.ok ? (
                  <CheckCircle2 size={14} className="text-success shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle size={14} className="text-danger shrink-0 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{r.vmName}</div>
                  <div className="text-fg-muted mt-0.5">{r.detail}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-fg">1. Choose target desktop(s)</span>
                {compatibleMachines.length > 1 && (
                  <button
                    type="button"
                    className="text-xs text-accent hover:underline"
                    onClick={() =>
                      setSelectedVmIds(
                        selectedVmIds.length === compatibleMachines.length
                          ? []
                          : compatibleMachines.map((m) => m.id)
                      )
                    }
                  >
                    {selectedVmIds.length === compatibleMachines.length
                      ? 'Clear all'
                      : 'Select all compatible'}
                  </button>
                )}
              </div>

              {compatibleMachines.length === 0 ? (
                <Alert tone="warning" title="No compatible desktops found">
                  None of your desktops match the OS supported by this script.
                </Alert>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-1">
                  {compatibleMachines.map((vm) => {
                    const checked = selectedVmIds.includes(vm.id);
                    const status = (vm.status || '').toLowerCase();
                    const isSetupReady = !!vm?.configuration?.setupComplete;
                    const isBuilding = ['building', 'creating', 'rebuilding'].includes(status);
                    const isInstalling = status === 'running' && !isSetupReady;
                    const vmOs = vm?.configuration?.os || vm?.os || 'windows11';
                    const statusSummary =
                      status === 'running' && isSetupReady
                        ? 'Running · immediate'
                        : isInstalling
                          ? 'Installing… · queues until ready'
                          : isBuilding
                            ? 'Building… · queues for boot'
                            : `${vm.status || 'Off'} · queues for boot`;
                    return (
                      <label
                        key={vm.id}
                        className={`flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                          checked
                            ? 'border-accent bg-accent/10'
                            : 'border-border-subtle bg-surface-1 hover:border-border-strong'
                        }`}
                      >
                        <Checkbox checked={checked} onChange={() => toggleVm(vm.id)} />
                        <OsIcon os={vmOs} size={15} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-fg truncate">{vm.name}</div>
                          <div className="text-[11px] text-fg-muted">{statusSummary}</div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <span className="font-semibold text-fg">2. When should it run?</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SIMPLE_MAINTENANCE_SCHEDULES.map((opt) => {
                  const active = scheduleId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setScheduleId(opt.id)}
                      className={`rounded-lg border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-accent bg-accent/10'
                          : 'border-border-subtle bg-surface-1 hover:border-border-strong'
                      }`}
                    >
                      <div className="text-xs font-semibold text-fg flex items-center gap-1.5">
                        {opt.id === 'now' ? <Play size={12} /> : <Clock size={12} />}
                        {opt.label}
                      </div>
                      <div className="text-[11px] text-fg-muted mt-1 leading-snug">
                        {opt.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </StudioModal>
  );
}

export default function ScriptsPage() {
  const router = useRouter();

  const { data, loading, error, refetch } = useScriptsQuery();
  const [deleteScript, { loading: deleting }] = useDeleteScriptMutation();

  const { data: machines } = useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 2 * 60 * 1000,
    transform: (d) => d?.items || d || [],
  });

  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState('all'); // 'all' | 'tweak' | 'maintenance'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [osFilter, setOsFilter] = useState('all');
  const [runTargetScript, setRunTargetScript] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [needsForce, setNeedsForce] = useState(false);

  const scripts = useMemo(() => data?.scripts || [], [data?.scripts]);
  const nonPlaceholderScripts = useMemo(
    () => scripts.filter((s) => getTweakMeta(s).kind !== 'placeholder'),
    [scripts],
  );

  const helpConfig = useMemo(
    () => ({
      title: 'Scripts & Tweaks',
      description: 'Inspect or edit per-OS PowerShell and Bash scripts, or run them unattended on any desktop.',
      icon: <FileCode size={20} />,
      sections: [
        {
          id: 'what',
          title: 'What it is',
          content:
            'Central automation library combining Quick Tweaks and Maintenance Scripts with independent Windows PowerShell and Ubuntu/Fedora Bash implementations.',
        },
        {
          id: 'when',
          title: 'When to use it',
          content:
            'Use Quick Tweaks for 1-click optimizations, or author custom Maintenance Scripts to run on demand or on a schedule.',
        },
        {
          id: 'action',
          title: 'Recommended action',
          content:
            'Click any script row to open the per-OS Script Studio, or click Run to execute it unattended on a desktop.',
        },
      ],
    }),
    []
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Scripts & Tweaks', isCurrent: true },
      ],
      helpConfig,
      helpTooltip: 'Scripts & Tweaks help',
    },
    [helpConfig]
  );

  const categoryOptions = useMemo(() => {
    const cats = new Set(['Maintenance', 'Security', 'Configuration', 'Monitoring', 'Performance']);
    scripts.forEach((s) => {
      if (s.category) cats.add(normalizeScriptCategory(s));
    });
    return [
      { value: 'all', label: 'All categories' },
      ...Array.from(cats)
        .sort()
        .map((c) => ({ value: c.toLowerCase(), label: c })),
    ];
  }, [scripts]);

  const visibleScripts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return nonPlaceholderScripts.filter((s) => {
      const meta = getTweakMeta(s);

      if (kindFilter !== 'all' && getScriptKind(s) !== kindFilter) return false;
      if (categoryFilter !== 'all') {
        const scCat = normalizeScriptCategory(s).toLowerCase();
        if (scCat !== categoryFilter) return false;
      }
      if (osFilter !== 'all') {
        const distros = getScriptDistros(s);
        if (!distros.includes(osFilter)) return false;
      }
      if (q) {
        const hay = `${s.name || ''} ${meta.friendlyName || ''} ${s.description || ''} ${
          s.category || ''
        } ${(s.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [nonPlaceholderScripts, query, kindFilter, categoryFilter, osFilter]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteScript({
        variables: { id: deleteTarget.id, force: needsForce },
      });
      const payload = res.data?.deleteScript;
      if (payload && payload.success === false) {
        if (!needsForce && /active schedule/i.test(payload.error || '')) {
          setNeedsForce(true);
          return;
        }
        toast.error(payload.error || 'Failed to delete script');
        return;
      }
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      setNeedsForce(false);
      refetch();
    } catch (err) {
      toast.error(err?.message || 'Failed to delete script');
    }
  };

  return (
    <Page size="xl" gap="lg">
      <PageHeader
        title="Scripts & Tweaks"
        count={`${nonPlaceholderScripts.length} script${nonPlaceholderScripts.length !== 1 ? 's' : ''}`}
        description="Click any script to inspect or edit its per-OS PowerShell and Bash implementations, or run it on a desktop."
        secondary={
          <IconButton
            size="sm"
            variant="ghost"
            label="Refresh"
            icon={<RefreshCw size={14} />}
            onClick={() => refetch()}
            disabled={loading}
          />
        }
        primary={
          <Button
            variant="primary"
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => router.push('/scripts/new')}
          >
            New Script
          </Button>
        }
        filters={
          <div className="flex flex-wrap items-center gap-2.5 w-full">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search scripts and tweaks…"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-9 pr-3 text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>

            {/* Type filter: All / Quick Tweaks / Maintenance */}
            <div className="inline-flex h-9 items-center rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
              {[
                { id: 'all', label: 'All' },
                { id: 'tweak', label: 'Quick Tweaks' },
                { id: 'maintenance', label: 'Maintenance' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setKindFilter(t.id)}
                  className={`h-full px-3 rounded font-medium transition-colors ${
                    kindFilter === t.id ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Category filter */}
            <StudioSelect
              size="sm"
              value={categoryFilter}
              onChange={setCategoryFilter}
              ariaLabel="Filter scripts by category"
              className="w-44"
              options={categoryOptions}
            />

            {/* OS filter */}
            <div className="inline-flex h-9 items-center rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
              {[
                { id: 'all', label: 'All OS' },
                { id: 'windows', label: 'Windows' },
                { id: 'ubuntu', label: 'Ubuntu' },
                { id: 'fedora', label: 'Fedora' },
              ].map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setOsFilter(o.id)}
                  className={`h-full px-2.5 rounded font-medium transition-colors ${
                    osFilter === o.id
                      ? 'bg-surface-3 text-fg'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {error ? (
        <Alert
          tone="danger"
          title="Could not load scripts"
          actions={
            <Button size="sm" variant="secondary" onClick={() => refetch()}>
              Retry
            </Button>
          }
        >
          {error.message}
        </Alert>
      ) : loading && nonPlaceholderScripts.length === 0 ? (
        <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
          <Spinner />
          <span>Loading scripts…</span>
        </div>
      ) : nonPlaceholderScripts.length === 0 ? (
        <div className="studio-card p-10">
          <EmptyState
            icon={<FileCode size={24} />}
            title="No scripts created yet"
            description="Create PowerShell or Bash scripts to automate software setup, tuning, and maintenance."
            actions={
              <Button
                variant="primary"
                size="sm"
                icon={<Plus size={14} />}
                onClick={() => router.push('/scripts/new')}
              >
                New Script
              </Button>
            }
          />
        </div>
      ) : visibleScripts.length === 0 ? (
        <div className="studio-card p-10">
          <EmptyState
            icon={<FileCode size={22} />}
            title="No scripts match your filters"
            description="Try switching type, category, OS filter, or clearing your search."
            actions={
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setQuery('');
                  setKindFilter('all');
                  setCategoryFilter('all');
                  setOsFilter('all');
                }}
              >
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className="studio-card overflow-hidden divide-y divide-border-subtle">
          {visibleScripts.map((sc) => {
            const distros = getScriptDistros(sc);
            const isWinOnly = distros.length > 0 && distros.every((d) => d === 'windows');
            const isSystem = !!sc.isSystem;
            const kind = getScriptKind(sc);
            const categoryLabel = normalizeScriptCategory(sc);

            return (
              <div
                key={sc.id}
                role="button"
                tabIndex={0}
                onClick={() => router.push(`/scripts/${sc.id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    router.push(`/scripts/${sc.id}`);
                  }
                }}
                className="px-5 py-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-accent/5 cursor-pointer transition-colors group outline-none focus-visible:ring-1 focus-visible:ring-accent"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${
                      isSystem
                        ? 'bg-warning/15 text-warning'
                        : isWinOnly
                          ? 'bg-sky-500/15 text-sky-400'
                          : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {isSystem ? <Lock size={16} /> : <FileCode size={18} />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-fg group-hover:text-accent transition-colors">
                        {sc.name}
                      </span>
                      <Badge tone="neutral">{categoryLabel}</Badge>
                      <Badge tone={kind === 'tweak' ? 'info' : 'neutral'}>
                        {kind === 'tweak' ? 'Quick Tweak' : 'Maintenance'}
                      </Badge>
                      {isSystem && <Badge tone="warning">Built-in</Badge>}
                      <span className="font-mono text-[10px] text-fg-subtle">
                        {distros.length || 1} {(distros.length || 1) === 1 ? 'OS' : 'OSes'}
                      </span>
                    </div>
                    <p className="text-xs text-fg-muted mt-0.5 truncate max-w-2xl mb-0">
                      {sc.description || getTweakMeta(sc).summary}
                    </p>
                  </div>
                </div>

                <div
                  className="flex items-center gap-2.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="hidden md:flex items-center gap-1.5 mr-1">
                    {distros.map((d) => (
                      <OsIcon key={d} os={d === 'windows' ? 'windows11' : d} size={16} />
                    ))}
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push(`/scripts/${sc.id}`)}
                  >
                    {isSystem ? 'View' : 'View & Edit'}
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Play size={12} />}
                    onClick={() => setRunTargetScript(sc)}
                  >
                    Run
                  </Button>

                  {isSystem ? (
                    <Tooltip content="Duplicate to customize">
                      <span>
                        <IconButton
                          size="sm"
                          variant="ghost"
                          label="Duplicate script"
                          icon={<Copy size={13} />}
                          onClick={() =>
                            router.push(`/scripts/new?from=${encodeURIComponent(sc.id)}`)
                          }
                        />
                      </span>
                    </Tooltip>
                  ) : (
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={`Delete ${sc.name}`}
                      icon={<Trash2 size={13} />}
                      onClick={() => {
                        setDeleteTarget(sc);
                        setNeedsForce(false);
                      }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ApplyScriptModal
        open={!!runTargetScript}
        onClose={() => setRunTargetScript(null)}
        script={runTargetScript}
        machines={machines || []}
      />

      <StudioModal
        open={!!deleteTarget}
        onClose={() => {
          if (deleting) return;
          setDeleteTarget(null);
          setNeedsForce(false);
        }}
        title={`Delete "${deleteTarget?.name || 'script'}"?`}
        description={
          needsForce
            ? `"${deleteTarget?.name}" has active schedules. Deleting it will also cancel those schedules.`
            : 'This permanently deletes the script and its per-OS implementations. This cannot be undone.'
        }
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={deleting}
              onClick={() => {
                setDeleteTarget(null);
                setNeedsForce(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              loading={deleting}
              disabled={deleting}
              onClick={handleConfirmDelete}
            >
              {needsForce ? 'Cancel schedules & Delete' : 'Delete Script'}
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">
          Existing scheduled runs using this script will no longer execute.
        </p>
      </StudioModal>
    </Page>
  );
}
