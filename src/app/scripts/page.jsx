'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  FileCode,
  Search,
  Plus,
  Trash2,
  Pencil,
  Copy,
  Lock,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Play,
  Check,
  CheckCircle2,
  Clock,
  Sliders,
  Monitor,
  Wrench,
} from 'lucide-react';
import {
  Page,
  Button,
  IconButton,
  Alert,
  Badge,
  Card,
  Checkbox,
  EmptyState,
  Spinner,
  TextField,
  SegmentedControl,
  Select,
  ResponsiveGrid,
  ResponsiveStack,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogButtons,
  MenuItem,
  Z,
} from '@infinibay/harbor';
import { PageHeader } from '@/components/common/PageHeader';
import { OsBadge } from '@/components/common/OsBadge';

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
  DISTRO_OPTIONS,
  TWEAK_PACKS,
  SIMPLE_MAINTENANCE_SCHEDULES,
  getScriptDistros,
  getTweakMeta,
  scriptMatchesVmOs,
} from '@/utils/tweakCatalog';

const VIEW_TABS = [
  { value: 'tweaks', label: 'Quick Tweaks', icon: <Sparkles size={13} /> },
  { value: 'library', label: 'Maintenance & Custom Scripts', icon: <FileCode size={13} /> },
];

const CATEGORY_FILTER_OPTIONS = [
  { value: 'all', label: 'All categories' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'security', label: 'Security' },
  { value: 'configuration', label: 'Configuration' },
  { value: 'monitoring', label: 'Monitoring' },
];

const helpConfig = {
  title: 'Tweaks & Scripts',
  description:
    'Apply 1-click optimizations to Windows, Ubuntu, and Fedora desktops without logging into the VM, or build custom maintenance scripts.',
  sections: [
    {
      title: 'Quick Tweaks',
      items: [
        'Pick an OS Starter Pack or toggle individual tweaks like removing Windows bloatware, disabling telemetry, or cleaning Ubuntu Snap bloat.',
        'Click Apply to Desktops to run them unattended via Infinibay Agent — either right now on running VMs or automatically on next boot.',
      ],
    },
    {
      title: 'Maintenance & Custom Scripts',
      items: [
        'System templates are read-only; duplicate any template to customize it.',
        'Create custom PowerShell or Bash scripts with parameters and run or schedule them on any desktop.',
      ],
    },
  ],
};

/** Dense row for the Maintenance & Custom Scripts tab. */
function ScriptRow({ script, onOpen, onRun, onDelete, onDuplicate }) {
  const isSystem = !!script.isSystem;
  const meta = getTweakMeta(script);
  const distros = getScriptDistros(script);
  const [ctx, setCtx] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!ctx) return;
    const down = (e) => {
      if (!menuRef.current?.contains(e.target)) setCtx(null);
    };
    const key = (e) => {
      if (e.key === 'Escape') setCtx(null);
    };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [ctx]);

  const handleContextMenu = (e) => {
    e.preventDefault();
    const W = 200;
    const H = 130;
    let x = e.clientX;
    let y = e.clientY;
    if (x + W > window.innerWidth - 8) x = window.innerWidth - W - 8;
    if (y + H > window.innerHeight - 8) y = window.innerHeight - H - 8;
    setCtx({ x, y });
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(script.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen(script.id);
        }
      }}
      onContextMenu={handleContextMenu}
      className="group flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-[var(--harbor-state-hover)] transition-colors duration-150 cursor-pointer outline-none focus-visible:ring-1 focus-visible:ring-accent"
    >
      <div
        className={`shrink-0 h-7 w-7 rounded-md flex items-center justify-center ${
          isSystem ? 'bg-warning/10 text-warning' : 'bg-white/5 text-fg-muted'
        }`}
      >
        {isSystem ? <Lock size={13} /> : <FileCode size={14} />}
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-0.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium truncate">{script.name}</span>
          {isSystem ? (
            <span className="text-[10px] uppercase tracking-wide font-medium text-warning bg-warning/10 border border-warning/30 px-1.5 py-0.5 rounded shrink-0">
              Built-in
            </span>
          ) : null}
          {meta.comingSoon ? (
            <Badge tone="neutral">Coming soon</Badge>
          ) : null}
          {script.category ? (
            <span className="text-fg-muted text-xs shrink-0">
              · {script.category.toLowerCase()}
            </span>
          ) : null}
        </div>
        {script.description ? (
          <span className="text-fg-muted text-xs truncate">{script.description}</span>
        ) : null}
      </div>

      <div className="hidden md:flex items-center gap-1.5 shrink-0">
        {distros.map((d) => (
          <OsBadge key={d} os={d} />
        ))}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {!meta.comingSoon ? (
          <Button
            size="sm"
            variant="secondary"
            icon={<Play size={12} />}
            onClick={(e) => {
              e.stopPropagation();
              onRun(script);
            }}
          >
            Run
          </Button>
        ) : null}
        {isSystem ? (
          <Tooltip content="Duplicate to customize">
            <span>
              <IconButton
                size="sm"
                variant="ghost"
                label="Duplicate script"
                icon={<Copy size={14} />}
                onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate(script);
                }}
              />
            </span>
          </Tooltip>
        ) : (
          <>
            <IconButton
              size="sm"
              variant="ghost"
              label="Edit script"
              icon={<Pencil size={14} />}
              onClick={(e) => {
                e.stopPropagation();
                onOpen(script.id);
              }}
            />
            <IconButton
              size="sm"
              variant="ghost"
              label="Delete script"
              icon={<Trash2 size={14} />}
              onClick={(e) => {
                e.stopPropagation();
                onDelete(script);
              }}
            />
          </>
        )}
      </div>

      {ctx && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              aria-label={`Actions for ${script.name}`}
              style={{
                position: 'fixed',
                left: ctx.x,
                top: ctx.y,
                zIndex: Z.CONTEXT_MENU,
                minWidth: 180,
              }}
              className="rounded-md bg-surface-2 border border-[var(--harbor-overlay-border)] shadow-harbor-lg p-1"
            >
              {!meta.comingSoon ? (
                <MenuItem
                  icon={<Play size={14} />}
                  onClick={() => {
                    setCtx(null);
                    onRun(script);
                  }}
                >
                  Run on desktop…
                </MenuItem>
              ) : null}
              <MenuItem
                icon={<Pencil size={14} />}
                onClick={() => {
                  setCtx(null);
                  onOpen(script.id);
                }}
              >
                {isSystem ? 'View source' : 'Edit'}
              </MenuItem>
              <MenuItem
                icon={<Copy size={14} />}
                onClick={() => {
                  setCtx(null);
                  onDuplicate(script);
                }}
              >
                Duplicate
              </MenuItem>
              {isSystem ? null : (
                <MenuItem
                  icon={<Trash2 size={14} />}
                  danger
                  onClick={() => {
                    setCtx(null);
                    onDelete(script);
                  }}
                >
                  Delete
                </MenuItem>
              )}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

/**
 * Unattended Apply Dialog — runs 1 or more selected tweaks/scripts on chosen VMs
 * immediately (live via Infinibay Agent) or on a simple maintenance schedule (no cron).
 */
function ApplyTweaksDialog({ open, onClose, scriptsToApply, machines }) {
  const [selectedVmIds, setSelectedVmIds] = useState([]);
  const [scheduleId, setScheduleId] = useState('now');
  const [applying, setApplying] = useState(false);
  const [results, setResults] = useState(null);

  const [executeScript] = useExecuteScriptMutation();
  const [scheduleScript] = useScheduleScriptMutation();

  const compatibleMachines = useMemo(() => {
    if (!scriptsToApply?.length) return machines || [];
    return (machines || []).filter((vm) => {
      const vmOs = vm?.configuration?.os || vm?.os || '';
      return scriptsToApply.every((s) => scriptMatchesVmOs(s, vmOs));
    });
  }, [machines, scriptsToApply]);

  useEffect(() => {
    if (open) {
      setResults(null);
      setScheduleId('now');
      // Auto-select if there is only 1 compatible desktop so applying takes 1 click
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
    if (selectedVmIds.length === 0) {
      toast.error('Select at least one desktop');
      return;
    }
    setApplying(true);
    const schedule = SIMPLE_MAINTENANCE_SCHEDULES.find((s) => s.id === scheduleId);
    const summary = [];

    try {
      for (const script of scriptsToApply) {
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
                    scriptName: getTweakMeta(script).friendlyName,
                    vmName: vm?.name || vmId,
                    ok: false,
                    detail: r.error || r.message || 'Execution failed',
                  });
                } else {
                  summary.push({
                    scriptName: getTweakMeta(script).friendlyName,
                    vmName: vm?.name || vmId,
                    ok: true,
                    detail: 'Applied live on desktop',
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
                    scriptName: getTweakMeta(script).friendlyName,
                    vmName: vm?.name || vmId,
                    ok: false,
                    detail: r.error || 'Could not queue tweak',
                  });
                } else {
                  summary.push({
                    scriptName: getTweakMeta(script).friendlyName,
                    vmName: vm?.name || vmId,
                    ok: true,
                    detail: 'Queued — will apply automatically when desktop starts',
                  });
                }
              }
            } catch (err) {
              summary.push({
                scriptName: getTweakMeta(script).friendlyName,
                vmName: vm?.name || vmId,
                ok: false,
                detail: err?.message || 'Unexpected error',
              });
            }
          }
        } else {
          // Periodic maintenance (daily / weekly)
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
                scriptName: getTweakMeta(script).friendlyName,
                vmName: `${selectedVmIds.length} desktop(s)`,
                ok: false,
                detail: r.error || 'Failed to schedule',
              });
            } else {
              summary.push({
                scriptName: getTweakMeta(script).friendlyName,
                vmName: `${selectedVmIds.length} desktop(s)`,
                ok: true,
                detail: `Scheduled (${schedule.label})`,
              });
            }
          } catch (err) {
            summary.push({
              scriptName: getTweakMeta(script).friendlyName,
              vmName: `${selectedVmIds.length} desktop(s)`,
              ok: false,
              detail: err?.message || 'Failed to schedule',
            });
          }
        }
      }

      setResults(summary);
      const okCount = summary.filter((s) => s.ok).length;
      const failCount = summary.length - okCount;
      if (failCount === 0) {
        toast.success(`Applied ${okCount} unattended task${okCount === 1 ? '' : 's'}`);
      } else if (okCount > 0) {
        toast.warning(`${okCount} succeeded, ${failCount} failed`);
      } else {
        toast.error('Could not apply selected tweaks');
      }
    } finally {
      setApplying(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} size="lg">
      <DialogTitle>
        Apply unattended ({scriptsToApply.length}{' '}
        {scriptsToApply.length === 1 ? 'tweak' : 'tweaks'})
      </DialogTitle>
      <DialogDescription>
        Runs automatically inside the selected desktop(s) via Infinibay Agent — no need to log in manually.
      </DialogDescription>
      <DialogBody>
        <ResponsiveStack direction="col" gap={4}>
          <div className="rounded-lg border border-white/10 bg-white/[0.02] p-3">
            <div className="text-xs font-medium text-fg-muted mb-2">What will be applied</div>
            <div className="flex flex-wrap gap-1.5">
              {scriptsToApply.map((s) => (
                <Badge key={s.id} tone="info">
                  {getTweakMeta(s).friendlyName}
                </Badge>
              ))}
            </div>
          </div>

          {results ? (
            <div className="space-y-2">
              <div className="text-xs font-medium text-fg">Execution summary</div>
              {results.map((r, i) => (
                <div
                  key={`${r.scriptName}-${r.vmName}-${i}`}
                  className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-xs ${
                    r.ok
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                      : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  {r.ok ? (
                    <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium">
                      {r.scriptName} → {r.vmName}
                    </div>
                    <div className="opacity-85 mt-0.5">{r.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-fg">
                    1. Choose target desktop(s)
                  </span>
                  {compatibleMachines.length > 1 ? (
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
                  ) : null}
                </div>

                {compatibleMachines.length === 0 ? (
                  <Alert tone="warning" title="No compatible desktops found">
                    None of your current desktops match the OS required by the selected tweak(s).
                  </Alert>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                    {compatibleMachines.map((vm) => {
                      const checked = selectedVmIds.includes(vm.id);
                      const status = (vm.status || '').toLowerCase();
                      const vmOs = vm?.configuration?.os || vm?.os || '';
                      return (
                        <button
                          key={vm.id}
                          type="button"
                          onClick={() => toggleVm(vm.id)}
                          className={`flex items-center gap-3 rounded-lg border p-2.5 text-left transition ${
                            checked
                              ? 'border-accent bg-accent/10'
                              : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]'
                          }`}
                        >
                          <Checkbox checked={checked} onChange={() => {}} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium truncate">{vm.name}</span>
                              {vmOs ? <OsBadge os={vmOs} size={12} /> : null}
                            </div>
                            <div className="text-[11px] text-fg-muted mt-0.5">
                              {status === 'running'
                                ? 'Running · applies immediately'
                                : `${vm.status || 'Stopped'} · queues for next boot`}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-fg">2. When should it run?</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {SIMPLE_MAINTENANCE_SCHEDULES.map((opt) => {
                    const active = scheduleId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setScheduleId(opt.id)}
                        className={`rounded-lg border p-2.5 text-left transition ${
                          active
                            ? 'border-accent bg-accent/10'
                            : 'border-white/10 bg-white/[0.02] hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="text-xs font-medium text-fg flex items-center gap-1.5">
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
        </ResponsiveStack>
      </DialogBody>
      <DialogButtons align="end">
        <Button variant="secondary" onClick={onClose}>
          {results ? 'Done' : 'Cancel'}
        </Button>
        {!results ? (
          <Button
            variant="primary"
            icon={<Play size={14} />}
            loading={applying}
            disabled={applying || selectedVmIds.length === 0}
            onClick={handleApply}
          >
            {applying ? 'Applying…' : `Apply to ${selectedVmIds.length || 0} desktop${selectedVmIds.length === 1 ? '' : 's'}`}
          </Button>
        ) : null}
      </DialogButtons>
    </Dialog>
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

  const [activeTab, setActiveTab] = useState('tweaks');
  const [distroFilter, setDistroFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedTweakIds, setSelectedTweakIds] = useState([]);
  const [applyModalScripts, setApplyModalScripts] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [needsForce, setNeedsForce] = useState(false);

  const scripts = useMemo(() => data?.scripts || [], [data?.scripts]);

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Tweaks & Scripts' },
      ],
      helpConfig,
      helpTooltip: 'Tweaks & Scripts help',
    },
    []
  );

  // Curated tweaks (built-in system scripts excluding unimplemented placeholders when applying)
  const tweakScripts = useMemo(() => {
    return scripts.filter((s) => {
      const meta = getTweakMeta(s);
      if (meta.kind === 'placeholder') return false;
      if (distroFilter !== 'all') {
        const distros = getScriptDistros(s);
        if (!distros.includes(distroFilter)) return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${meta.friendlyName} ${meta.summary} ${s.name} ${s.description || ''} ${(s.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return s.isSystem || meta.kind === 'tweak';
    });
  }, [scripts, distroFilter, search]);

  const visiblePacks = useMemo(() => {
    return TWEAK_PACKS.filter(
      (pack) => distroFilter === 'all' || pack.distro === distroFilter
    ).map((pack) => {
      const matched = scripts.filter((s) => pack.keys.includes(getTweakMeta(s).key));
      return { ...pack, scripts: matched };
    }).filter((p) => p.scripts.length > 0);
  }, [scripts, distroFilter]);

  const filteredLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scripts.filter((s) => {
      if (q) {
        const hay =
          s.name?.toLowerCase().includes(q) ||
          s.description?.toLowerCase().includes(q) ||
          s.tags?.some((t) => t.toLowerCase().includes(q));
        if (!hay) return false;
      }
      if (distroFilter !== 'all') {
        const distros = getScriptDistros(s);
        if (!distros.includes(distroFilter)) return false;
      }
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      return true;
    });
  }, [scripts, search, distroFilter, categoryFilter]);

  const selectedTweaks = useMemo(
    () => scripts.filter((s) => selectedTweakIds.includes(s.id)),
    [scripts, selectedTweakIds]
  );

  const toggleTweak = (id) => {
    setSelectedTweakIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectPack = (pack, openImmediately = false) => {
    const ids = pack.scripts.map((s) => s.id);
    setSelectedTweakIds(ids);
    if (openImmediately) {
      setApplyModalScripts(pack.scripts);
    } else {
      toast.info(`Selected ${ids.length} tweaks from "${pack.title}"`);
    }
  };

  const handleDuplicate = (script) => {
    router.push(`/scripts/new?from=${encodeURIComponent(script.id)}`);
  };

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
    <Page>
      <ResponsiveStack direction="col" gap={6}>
        <PageHeader
          title="Tweaks & Scripts"
          description="Optimize Windows, Ubuntu, and Fedora desktops unattended in a few clicks, or write custom maintenance scripts."
          secondary={
            <Button
              variant="secondary"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={() => refetch()}
              loading={loading}
            >
              Refresh
            </Button>
          }
          primary={
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => router.push('/scripts/new')}
            >
              New Custom Script
            </Button>
          }
        />

        {/* Top mode switch + OS filter */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <SegmentedControl
            value={activeTab}
            onChange={setActiveTab}
            items={VIEW_TABS}
          />
          <SegmentedControl
            value={distroFilter}
            onChange={setDistroFilter}
            items={DISTRO_OPTIONS}
          />
        </div>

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
        ) : loading && scripts.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <Spinner />
          </div>
        ) : activeTab === 'tweaks' ? (
          <ResponsiveStack direction="col" gap={6}>
            {/* 1-Click Starter Packs */}
            {visiblePacks.length > 0 ? (
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-fg m-0 flex items-center gap-2">
                      <Sparkles size={15} className="text-accent" />
                      1-Click Starter Packs
                    </h2>
                    <p className="text-xs text-fg-muted m-0 mt-0.5">
                      Pre-built optimization bundles that run unattended without opening the VM.
                    </p>
                  </div>
                </div>
                <ResponsiveGrid columns={{ base: 1, md: 3 }} gap={4}>
                  {visiblePacks.map((pack) => (
                    <Card
                      key={pack.id}
                      variant="default"
                      spotlight={false}
                      glow={false}
                      fullHeight
                    >
                      <div className="flex flex-col h-full justify-between gap-3">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <OsBadge os={pack.distro} />
                            <Badge tone="success">{pack.badge}</Badge>
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-fg">{pack.title}</div>
                            <p className="text-xs text-fg-muted mt-1 m-0 leading-relaxed">
                              {pack.description}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1 pt-1">
                            {pack.scripts.map((s) => (
                              <span
                                key={s.id}
                                className="text-[11px] text-fg-muted bg-white/5 border border-white/10 rounded px-1.5 py-0.5"
                              >
                                {getTweakMeta(s).friendlyName}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<Play size={12} />}
                            onClick={() => handleSelectPack(pack, true)}
                          >
                            Apply pack
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleSelectPack(pack, false)}
                          >
                            Select ({pack.scripts.length})
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </ResponsiveGrid>
              </section>
            ) : null}

            {/* Selection action bar */}
            {selectedTweaks.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent/40 bg-accent/10 px-4 py-2.5">
                <div className="flex items-center gap-2 text-sm">
                  <Check size={16} className="text-accent" />
                  <span className="font-medium text-fg">
                    {selectedTweaks.length}{' '}
                    {selectedTweaks.length === 1 ? 'tweak' : 'tweaks'} selected
                  </span>
                  <span className="text-xs text-fg-muted hidden sm:inline">
                    — ready to apply unattended
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedTweakIds([])}
                  >
                    Clear
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Play size={13} />}
                    onClick={() => setApplyModalScripts(selectedTweaks)}
                  >
                    Apply to Desktops…
                  </Button>
                </div>
              </div>
            ) : null}

            {/* Individual Tweak Cards */}
            <section className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-fg m-0 flex items-center gap-2">
                    <Sliders size={15} className="text-fg-muted" />
                    Individual Tweaks & Maintenance
                  </h2>
                  <p className="text-xs text-fg-muted m-0 mt-0.5">
                    Toggle the optimizations you want, then apply them to any desktop in one step.
                  </p>
                </div>
                <div className="w-full sm:w-64">
                  <TextField
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search tweaks by name or OS…"
                    icon={<Search size={14} />}
                  />
                </div>
              </div>

              {tweakScripts.length === 0 ? (
                <EmptyState
                  variant="dashed"
                  icon={<Sparkles size={18} />}
                  title="No tweaks match this filter"
                  description="Try switching OS filter or clearing your search query."
                />
              ) : (
                <ResponsiveGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
                  {tweakScripts.map((script) => {
                    const meta = getTweakMeta(script);
                    const distros = getScriptDistros(script);
                    const isSelected = selectedTweakIds.includes(script.id);
                    return (
                      <div
                        key={script.id}
                        className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition ${
                          isSelected
                            ? 'border-accent bg-accent/[0.08]'
                            : 'border-white/10 bg-surface-1 hover:border-white/20'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => toggleTweak(script.id)}
                              className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                            >
                              <div className="mt-0.5">
                                <Checkbox checked={isSelected} onChange={() => {}} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-fg leading-snug">
                                  {meta.friendlyName}
                                </div>
                              </div>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              {distros.map((d) => (
                                <OsBadge key={d} os={d} size={12} />
                              ))}
                            </div>
                          </div>

                          <p className="text-xs text-fg-muted m-0 leading-relaxed">
                            {meta.summary}
                          </p>

                          {meta.badges.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {meta.badges.map((b) => (
                                <Badge key={b.label} tone={b.tone}>
                                  {b.label}
                                </Badge>
                              ))}
                            </div>
                          ) : null}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/5">
                          <button
                            type="button"
                            className="text-xs text-fg-muted hover:text-fg transition-colors"
                            onClick={() => router.push(`/scripts/${script.id}`)}
                          >
                            View script
                          </button>
                          <Button
                            size="sm"
                            variant={isSelected ? 'primary' : 'secondary'}
                            icon={<Play size={12} />}
                            onClick={() => setApplyModalScripts([script])}
                          >
                            Apply…
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </ResponsiveGrid>
              )}
            </section>
          </ResponsiveStack>
        ) : (
          /* Tab 2: Maintenance & Custom Scripts Library */
          <ResponsiveStack direction="col" gap={4}>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <TextField
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search scripts by name, description, or tag…"
                  icon={<Search size={14} />}
                />
              </div>
              <div className="w-full sm:w-48">
                <Select
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  options={CATEGORY_FILTER_OPTIONS}
                />
              </div>
            </div>

            {filteredLibrary.length === 0 ? (
              <EmptyState
                variant="dashed"
                icon={<Wrench size={18} />}
                title="No scripts found"
                description="Create a custom PowerShell or Bash script, or adjust your filters."
                actions={
                  <Button
                    variant="primary"
                    size="sm"
                    icon={<Plus size={14} />}
                    onClick={() => router.push('/scripts/new')}
                  >
                    New Custom Script
                  </Button>
                }
              />
            ) : (
              <Card variant="default" spotlight={false} glow={false}>
                <div className="divide-y divide-white/5">
                  {filteredLibrary.map((script) => (
                    <ScriptRow
                      key={script.id}
                      script={script}
                      onOpen={(id) => router.push(`/scripts/${id}`)}
                      onRun={(s) => setApplyModalScripts([s])}
                      onDuplicate={handleDuplicate}
                      onDelete={(s) => {
                        setDeleteTarget(s);
                        setNeedsForce(false);
                      }}
                    />
                  ))}
                </div>
              </Card>
            )}
          </ResponsiveStack>
        )}
      </ResponsiveStack>

      <ApplyTweaksDialog
        open={!!applyModalScripts}
        onClose={() => setApplyModalScripts(null)}
        scriptsToApply={applyModalScripts || []}
        machines={machines || []}
      />

      <Dialog
        open={!!deleteTarget}
        onClose={() => {
          setDeleteTarget(null);
          setNeedsForce(false);
        }}
        size="sm"
      >
        <DialogTitle>Delete script?</DialogTitle>
        <DialogDescription>
          {needsForce
            ? `"${deleteTarget?.name}" has active schedules. Deleting it will also cancel those schedules.`
            : `Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        </DialogDescription>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            onClick={() => {
              setDeleteTarget(null);
              setNeedsForce(false);
            }}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={deleting}
            onClick={handleConfirmDelete}
          >
            {needsForce ? 'Cancel schedules & Delete' : 'Delete'}
          </Button>
        </DialogButtons>
      </Dialog>
    </Page>
  );
}
