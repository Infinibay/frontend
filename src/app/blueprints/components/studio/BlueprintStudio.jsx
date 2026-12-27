'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Code2,
  Cpu,
  FileCode,
  Info,
  Layers,
  LayoutGrid,
  Package,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import {
  Page,
  Button,
  ButtonGroup,
  Badge,
  Alert,
  Checkbox,
  ResponsiveStack,
  IconButton,
  Spinner,
} from '@infinibay/harbor';
import { StudioSelect } from '@/components/common/StudioSelect';
import { StudioModal } from '@/components/common/StudioModal';
import { AppIcon } from '@/components/common/AppIcon';
import { useScriptsQuery } from '@/gql/hooks';
import { toast } from 'sonner';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { fetchApplications } from '@/state/slices/applications';
import { getScriptDetails } from '../script-details';
import {
  osFamily,
  POWER_PLAN_OPTIONS,
  STATUS_OPTIONS,
  formatVramRange,
} from '../../lib/blueprint-model';
import { OsCardSelector } from './OsCardSelector';
import { HardwareCard } from './ComputeGpuSection';
import { LiveSummaryRail } from './LiveSummaryRail';
import { YamlEditorView } from './YamlEditorView';

const HARDENING_PRESETS = {
  'Calm Office': [
    'golden-image/windows-disable-telemetry.yaml',
    'golden-image/windows-disable-ads-suggestions.yaml',
    'golden-image/ubuntu-disable-telemetry.yaml',
    'golden-image/fedora-disable-telemetry.yaml',
  ],
  'Locked Down': [
    'golden-image/windows-disable-telemetry.yaml',
    'golden-image/windows-disable-cortana.yaml',
    'golden-image/windows-disable-ads-suggestions.yaml',
    'golden-image/windows-remove-bloatware.yaml',
    'golden-image/ubuntu-disable-telemetry.yaml',
    'golden-image/ubuntu-remove-snap-bloat.yaml',
    'golden-image/fedora-disable-telemetry.yaml',
    'golden-image/fedora-remove-tracker.yaml',
  ],
};

function isImageIconUrl(icon) {
  return typeof icon === 'string' && /^(https?:\/\/|\/|data:image\/)/i.test(icon.trim());
}

function inferAppCategory(app) {
  if (app.category) return app.category;
  const hay = `${app.name || ''} ${app.description || ''}`.toLowerCase();
  if (/code|studio|git|docker|node|python|ide|dev|jetbrains|cursor|postman/.test(hay)) return 'Development';
  if (/chrome|firefox|edge|brave|browser/.test(hay)) return 'Browser';
  if (/blender|davinci|obs|gimp|inkscape|figma|krita|adobe|3d|video|photo/.test(hay)) return 'Creative & 3D';
  if (/office|libreoffice|notion|obsidian|pdf|calc|writer|docs/.test(hay)) return 'Productivity';
  if (/slack|teams|discord|zoom|mail|thunderbird|chat/.test(hay)) return 'Communication';
  if (/steam|game|proton|lutris/.test(hay)) return 'Gaming';
  return 'Utilities';
}

function statusTone(status) {
  if (status === 'draft') return 'warning';
  if (status === 'archived') return 'neutral';
  return 'success';
}

function scriptMatchesOs(s, targetOs, targetFamily) {
  const matchesFamily = (s.os ?? []).some((o) => String(o).toLowerCase() === targetFamily);
  if (!matchesFamily) return false;
  if (targetFamily !== 'linux') return true;
  const haystack = `${s.name ?? ''} ${s.fileName ?? ''} ${(s.tags ?? []).join(' ')}`.toLowerCase();
  if (targetOs === 'ubuntu' && haystack.includes('fedora') && !haystack.includes('ubuntu')) return false;
  if (targetOs === 'fedora' && haystack.includes('ubuntu') && !haystack.includes('fedora')) return false;
  return true;
}

/**
 * BlueprintStudio — 3-tab (`General & OS`, `Hardware & GPU`, `Apps & Scripts`)
 * + bidirectional `YAML` view + sticky `LiveSummaryRail` for `/blueprints/new`
 * and `/blueprints/[id]/edit`.
 */
export function BlueprintStudio({
  mode = 'create',
  form,
  onChange,
  errors = {},
  categories = [],
  submitError = null,
  submitting = false,
  onCancel,
  onSubmit,
}) {
  const [viewMode, setViewMode] = useState('ui');
  const [appQuery, setAppQuery] = useState('');
  const [appCategory, setAppCategory] = useState('all');
  const [showSelectedAppsOnly, setShowSelectedAppsOnly] = useState(false);
  const [scriptQuery, setScriptQuery] = useState('');
  const [infoScript, setInfoScript] = useState(null);

  const osType = form.osType ?? '';
  const family = osFamily(osType);

  // Map legacy tab names cleanly to the 3 canonical studio tabs
  const rawTab = form._activeTab || 'general';
  const activeTab =
    rawTab === 'basics' || rawTab === 'os'
      ? 'general'
      : rawTab === 'apps' || rawTab === 'hardening'
        ? 'software'
        : rawTab;

  const {
    data: apps = [],
    isLoading: appsLoading,
    error: appsError,
    refresh: refreshApps,
  } = useEnsureData('applications', fetchApplications, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 5 * 60 * 1000,
  });

  const {
    data: scriptsData,
    loading: scriptsLoading,
    error: scriptsError,
    refetch: refetchScripts,
  } = useScriptsQuery();

  const scripts = useMemo(() => scriptsData?.scripts ?? [], [scriptsData]);
  const selectedAppIds = useMemo(() => form.applicationIds ?? [], [form.applicationIds]);
  const selectedScriptIds = useMemo(() => form.scriptIds ?? [], [form.scriptIds]);

  const categoryOptions = useMemo(
    () => [
      { value: '', label: '— Pick a category —' },
      ...(categories ?? []).map((c) => ({ value: c.id, label: c.name })),
    ],
    [categories]
  );

  const compatibleApps = useMemo(() => {
    if (!family) return [];
    return apps.filter((a) =>
      (a.os ?? []).some((o) => {
        const v = String(o).toLowerCase();
        return v === family || v === osType;
      })
    );
  }, [apps, family, osType]);

  const appCategories = useMemo(
    () => Array.from(new Set(compatibleApps.map((a) => inferAppCategory(a)))).sort(),
    [compatibleApps]
  );

  const filteredApps = useMemo(() => {
    const q = appQuery.trim().toLowerCase();
    return compatibleApps.filter((a) => {
      if (showSelectedAppsOnly && !selectedAppIds.includes(a.id)) return false;
      const cat = inferAppCategory(a);
      if (appCategory !== 'all' && cat !== appCategory) return false;
      if (
        q &&
        !String(a.name ?? '').toLowerCase().includes(q) &&
        !cat.toLowerCase().includes(q) &&
        !String(a.description ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [compatibleApps, appQuery, appCategory, showSelectedAppsOnly, selectedAppIds]);

  const compatibleScripts = useMemo(() => {
    if (!family) return [];
    return scripts.filter((s) => scriptMatchesOs(s, osType, family));
  }, [scripts, family, osType]);

  const goldenImageScripts = useMemo(
    () =>
      compatibleScripts.filter(
        (s) => s.category === 'Golden Image' || s.fileName?.startsWith('golden-image/')
      ),
    [compatibleScripts]
  );

  const filteredScripts = useMemo(() => {
    const q = scriptQuery.trim().toLowerCase();
    return compatibleScripts.filter(
      (s) =>
        !q ||
        String(s.name ?? '').toLowerCase().includes(q) ||
        String(s.category ?? '').toLowerCase().includes(q) ||
        String(s.description ?? '').toLowerCase().includes(q)
    );
  }, [compatibleScripts, scriptQuery]);

  const catalogs = useMemo(
    () => ({ categories, apps, scripts }),
    [categories, apps, scripts]
  );

  const toggleId = (key, id) => {
    const cur = new Set(form[key] ?? []);
    if (cur.has(id)) cur.delete(id);
    else cur.add(id);
    onChange({ [key]: Array.from(cur) });
  };

  const handleOsChange = (newOsType) => {
    const newFamily = osFamily(newOsType);
    if (!newFamily) {
      onChange({ osType: newOsType });
      return;
    }
    const validApps = new Set(
      apps
        .filter((a) =>
          (a.os ?? []).some((o) => {
            const v = String(o).toLowerCase();
            return v === newFamily || v === newOsType;
          })
        )
        .map((a) => a.id)
    );
    const validScripts = new Set(
      scripts
        .filter((s) => scriptMatchesOs(s, newOsType, newFamily))
        .map((s) => s.id)
    );
    const prevApps = form.applicationIds ?? [];
    const prevScripts = form.scriptIds ?? [];
    const nextApps = apps.length > 0 ? prevApps.filter((id) => validApps.has(id)) : prevApps;
    const nextScripts =
      scripts.length > 0 ? prevScripts.filter((id) => validScripts.has(id)) : prevScripts;
    const dropped =
      prevApps.length - nextApps.length + (prevScripts.length - nextScripts.length);

    onChange({ osType: newOsType, applicationIds: nextApps, scriptIds: nextScripts });
    if (dropped > 0) {
      toast.warning(
        `${dropped} selection${dropped !== 1 ? 's' : ''} removed because they were incompatible with the selected OS.`
      );
    }
  };

  const applyHardeningPreset = (presetName) => {
    const fileNames = HARDENING_PRESETS[presetName] ?? [];
    const presetIds = goldenImageScripts
      .filter((s) => fileNames.includes(s.fileName))
      .map((s) => s.id);
    if (presetIds.length === 0) {
      toast.info(`No "${presetName}" hardening scripts available for this OS yet.`);
      return;
    }
    const hardeningIds = new Set(goldenImageScripts.map((s) => s.id));
    const customPicks = selectedScriptIds.filter((id) => !hardeningIds.has(id));
    onChange({ scriptIds: [...customPicks, ...presetIds] });
  };

  const gpuTag = form.gpuEnabled
    ? formatVramRange(form.gpuVramMinMb, form.gpuVramMaxMb, form.gpuMode)
    : null;

  const infoDetails = infoScript ? getScriptDetails(infoScript) : null;
  const titleText =
    form.name?.trim() || (mode === 'edit' ? 'Edit Blueprint' : 'New Blueprint');

  return (
    <Page size="2xl">
      <ResponsiveStack direction="col" gap={5}>
        {/* Studio Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-fg m-0 truncate">
              {titleText}
            </h1>
            <Badge tone={statusTone(form.status)} size="sm">
              {(form.status || 'active').replace(/^\w/, (c) => c.toUpperCase())}
            </Badge>
            {gpuTag ? (
              <Badge tone="accent" size="sm">
                InfiniGPU {gpuTag}
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('ui')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-medium transition-colors ${
                  viewMode === 'ui' ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
                }`}
              >
                <LayoutGrid size={13} /> UI
              </button>
              <button
                type="button"
                onClick={() => setViewMode('yaml')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-medium transition-colors ${
                  viewMode === 'yaml' ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
                }`}
              >
                <Code2 size={13} /> YAML
              </button>
            </div>
            <ButtonGroup attached={false}>
              <Button variant="secondary" size="sm" onClick={onCancel} disabled={submitting}>
                Cancel
              </Button>
              <Button size="sm" onClick={onSubmit} loading={submitting} disabled={submitting}>
                {mode === 'edit' ? 'Save Blueprint' : 'Create Blueprint'}
              </Button>
            </ButtonGroup>
          </div>
        </div>

        {submitError ? <Alert tone="danger">{submitError}</Alert> : null}

        {/* Main 70/30 Studio Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          <div className="min-w-0 space-y-4">
            {viewMode === 'yaml' ? (
              <YamlEditorView form={form} onChange={onChange} catalogs={catalogs} />
            ) : (
              <>
                {/* 3-Tab Studio Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex flex-wrap rounded-lg border border-border-default bg-surface-1 p-0.5 gap-0.5 text-xs">
                    {[
                      { id: 'general', label: 'General & OS', icon: <Layers size={13} /> },
                      { id: 'hardware', label: 'Hardware & GPU', icon: <Cpu size={13} /> },
                      {
                        id: 'software',
                        label: `Apps & Scripts (${selectedAppIds.length + selectedScriptIds.length})`,
                        icon: <Package size={13} />,
                      },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onChange({ _activeTab: t.id })}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                          activeTab === t.id
                            ? 'bg-accent text-white'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        {t.icon}
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>

                  <span className="font-mono text-xs text-fg-muted">
                    {form.cores}c · {form.ram} GB RAM · {form.storage} GB Disk
                  </span>
                </div>

                {/* Tab 1: General & OS */}
                {activeTab === 'general' && (
                  <div className="studio-card p-5 space-y-5">
                    <div>
                      <h3 className="text-sm font-semibold text-fg m-0">
                        Identity &amp; Operating System
                      </h3>
                      <p className="text-xs text-fg-muted mt-0.5 mb-0">
                        Pick an OS to filter compatible applications and startup scripts
                        automatically.
                      </p>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-fg-subtle mb-2">
                        Operating System *
                      </label>
                      <OsCardSelector
                        value={osType}
                        onChange={handleOsChange}
                        error={errors.osType}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                          Blueprint Name *
                        </label>
                        <input
                          placeholder="e.g. Win11 CAD & 3D Workstation"
                          value={form.name ?? ''}
                          onChange={(e) => onChange({ name: e.target.value })}
                          autoFocus={mode === 'create'}
                          className={`w-full h-9 rounded-md border bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent ${
                            errors.name ? 'border-danger' : 'border-border-default'
                          }`}
                        />
                        {errors.name ? (
                          <span className="text-[11px] text-danger mt-0.5 block">
                            {errors.name}
                          </span>
                        ) : null}
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                          Category *
                        </label>
                        <StudioSelect
                          size="sm"
                          value={form.categoryId ?? ''}
                          onChange={(v) => onChange({ categoryId: v })}
                          ariaLabel="Category"
                          options={categoryOptions}
                        />
                        {errors.categoryId ? (
                          <span className="text-[11px] text-danger mt-0.5 block">
                            {errors.categoryId}
                          </span>
                        ) : null}
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                          Status
                        </label>
                        <StudioSelect
                          size="sm"
                          value={form.status || 'active'}
                          onChange={(v) => onChange({ status: v })}
                          ariaLabel="Status"
                          options={STATUS_OPTIONS}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                        Description
                      </label>
                      <textarea
                        rows={2}
                        value={form.description ?? ''}
                        onChange={(e) => onChange({ description: e.target.value })}
                        placeholder="What department or workload is this blueprint designed for?"
                        className="w-full rounded-md border border-border-default bg-surface-1 px-3 py-2 text-xs text-fg focus:outline-none focus:border-accent resize-none"
                      />
                    </div>

                    <div className="pt-3 border-t border-border-subtle space-y-3">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
                        OS Experience &amp; Encryption
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                            Desktop Wallpaper URL
                          </label>
                          <input
                            placeholder="https://… or /wallpapers/company.jpg"
                            value={form.wallpaperUrl ?? ''}
                            onChange={(e) => onChange({ wallpaperUrl: e.target.value })}
                            className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                            Power Plan
                          </label>
                          <StudioSelect
                            size="sm"
                            value={form.powerPlan ?? ''}
                            onChange={(v) => onChange({ powerPlan: v })}
                            ariaLabel="Power plan"
                            options={POWER_PLAN_OPTIONS}
                          />
                        </div>
                      </div>

                      {family === 'windows' ? (
                        <div className="p-3.5 rounded-lg bg-surface-1/60 border border-border-subtle">
                          <label className="flex items-start gap-3 cursor-pointer">
                            <Checkbox
                              checked={!!form.encryptDisk}
                              onChange={(e) => onChange({ encryptDisk: !!e.target.checked })}
                            />
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-fg">
                                Enable BitLocker (TPM 2.0)
                              </span>
                              <span className="text-[11px] text-fg-muted mt-0.5">
                                Full-disk encryption on C: with TPM protection.
                              </span>
                            </div>
                          </label>
                        </div>
                      ) : family === 'linux' ? (
                        <div className="p-3.5 rounded-lg bg-surface-1/60 border border-border-subtle flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold text-fg-muted">
                              Disk encryption (LUKS)
                            </div>
                            <div className="text-[11px] text-fg-subtle mt-0.5">
                              Requires install-time partitioning (preseed / cloud-init).
                            </div>
                          </div>
                          <Badge tone="warning" size="sm">
                            Coming soon
                          </Badge>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* Tab 2: Hardware & GPU */}
                {activeTab === 'hardware' && (
                  <HardwareCard form={form} onChange={onChange} errors={errors} />
                )}

                {/* Tab 3: Apps & Scripts */}
                {activeTab === 'software' && (
                  <div className="studio-card p-5 space-y-5">
                    {!family ? (
                      <Alert tone="info" size="sm">
                        Select an <strong>operating system</strong> under{' '}
                        <button
                          type="button"
                          className="underline font-medium"
                          onClick={() => onChange({ _activeTab: 'general' })}
                        >
                          General &amp; OS
                        </button>{' '}
                        to browse compatible applications and scripts.
                      </Alert>
                    ) : (
                      <>
                        {/* Scalable Pre-Installed Applications Picker */}
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-fg m-0">
                                Pre-Installed Applications ({selectedAppIds.length} selected of{' '}
                                {compatibleApps.length})
                              </h3>
                              <p className="text-xs text-fg-muted mt-0.5 mb-0">
                                Installed silently via Infinibay Agent on desktops created from
                                this blueprint.
                              </p>
                            </div>
                            {selectedAppIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() => onChange({ applicationIds: [] })}
                                className="text-xs text-fg-muted hover:text-danger transition-colors"
                              >
                                Clear all
                              </button>
                            )}
                          </div>

                          {/* Selected Apps Pill Strip */}
                          {selectedAppIds.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 rounded-lg border border-border-subtle bg-surface-1/60 p-2 max-h-24 overflow-y-auto">
                              {selectedAppIds.map((appId) => {
                                const matched = apps.find((a) => a.id === appId);
                                const label = matched?.name || appId;
                                return (
                                  <span
                                    key={appId}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-accent/35 bg-accent/10 px-2 py-1 text-[11px] font-medium text-fg"
                                  >
                                    <AppIcon
                                      appId={appId}
                                      name={label}
                                      iconUrl={
                                        isImageIconUrl(matched?.icon) ? matched.icon : undefined
                                      }
                                      size="sm"
                                      className="!h-5 !w-5"
                                    />
                                    <span>{label}</span>
                                    <button
                                      type="button"
                                      onClick={() => toggleId('applicationIds', appId)}
                                      className="text-fg-muted hover:text-danger"
                                      aria-label={`Remove ${label}`}
                                    >
                                      <X size={11} />
                                    </button>
                                  </span>
                                );
                              })}
                            </div>
                          )}

                          {/* Search + Category Filter + Selected-Only Toggle */}
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="relative flex-1 min-w-[200px]">
                              <Search
                                size={13}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"
                              />
                              <input
                                value={appQuery}
                                onChange={(e) => setAppQuery(e.target.value)}
                                placeholder="Search applications by name or category…"
                                className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-8 pr-3 text-xs text-fg focus:outline-none focus:border-accent"
                              />
                            </div>
                            <StudioSelect
                              size="sm"
                              value={appCategory}
                              onChange={setAppCategory}
                              ariaLabel="Filter applications by category"
                              className="w-44"
                              options={[
                                { value: 'all', label: 'All categories' },
                                ...appCategories.map((c) => ({ value: c, label: c })),
                              ]}
                            />
                            <button
                              type="button"
                              onClick={() => setShowSelectedAppsOnly((v) => !v)}
                              className={`h-9 px-3 rounded-md border text-xs font-medium transition-colors ${
                                showSelectedAppsOnly
                                  ? 'border-accent bg-accent/15 text-accent'
                                  : 'border-border-default bg-surface-1 text-fg-muted hover:text-fg'
                              }`}
                            >
                              Selected only
                            </button>
                          </div>

                          {appsLoading && apps.length === 0 ? (
                            <div className="py-6 flex items-center justify-center gap-2 text-xs text-fg-muted">
                              <Spinner size="xs" /> Loading applications…
                            </div>
                          ) : appsError && apps.length === 0 ? (
                            <Alert
                              tone="danger"
                              title="Couldn't load applications"
                              actions={
                                <Button
                                  size="sm"
                                  icon={<RefreshCw size={14} />}
                                  onClick={() => refreshApps().catch(() => {})}
                                >
                                  Retry
                                </Button>
                              }
                            >
                              {String(appsError?.message || appsError)}
                            </Alert>
                          ) : (
                            <div className="rounded-lg border border-border-subtle bg-surface-1/40 max-h-60 overflow-y-auto divide-y divide-border-subtle">
                              {filteredApps.length === 0 ? (
                                <div className="p-5 text-center text-xs text-fg-muted">
                                  No matching applications for {osType}. Add some in the{' '}
                                  <Link
                                    className="text-accent underline underline-offset-2"
                                    href="/applications"
                                  >
                                    Applications
                                  </Link>{' '}
                                  catalog.
                                </div>
                              ) : (
                                filteredApps.map((app) => {
                                  const active = selectedAppIds.includes(app.id);
                                  const cat = inferAppCategory(app);
                                  return (
                                    <button
                                      key={app.id}
                                      type="button"
                                      onClick={() => toggleId('applicationIds', app.id)}
                                      className={`w-full px-3 py-2 flex items-center justify-between gap-3 text-left transition-colors ${
                                        active ? 'bg-accent/10' : 'hover:bg-surface-2/60'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <AppIcon
                                          appId={app.id}
                                          name={app.name}
                                          category={cat}
                                          iconUrl={isImageIconUrl(app.icon) ? app.icon : undefined}
                                          size="sm"
                                        />
                                        <div className="min-w-0">
                                          <div className="text-xs font-semibold text-fg truncate">
                                            {app.name}
                                          </div>
                                          <div className="text-[11px] text-fg-muted truncate">
                                            {cat}
                                            {app.description ? ` · ${app.description}` : ''}
                                          </div>
                                        </div>
                                      </div>
                                      <span
                                        className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                          active
                                            ? 'bg-accent border-accent text-white'
                                            : 'border-border-strong bg-surface-raised'
                                        }`}
                                      >
                                        {active && <Check size={11} strokeWidth={3} />}
                                      </span>
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>

                        {/* Searchable Startup & Hardening Scripts Picker */}
                        <div className="pt-4 border-t border-border-subtle space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-semibold text-fg m-0 flex items-center gap-1.5">
                                <FileCode size={14} className="text-accent" />
                                Startup &amp; Hardening Scripts ({selectedScriptIds.length}{' '}
                                selected)
                              </h3>
                              <p className="text-xs text-fg-muted mt-0.5 mb-0">
                                Run automatically on first boot for every desktop created from this
                                blueprint.
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {Object.keys(HARDENING_PRESETS).map((presetName) => (
                                <button
                                  key={presetName}
                                  type="button"
                                  onClick={() => applyHardeningPreset(presetName)}
                                  className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-border-subtle bg-surface-1 text-fg-muted hover:text-fg hover:border-border-strong transition-colors"
                                >
                                  {presetName}
                                </button>
                              ))}
                              <div className="relative w-48">
                                <Search
                                  size={12}
                                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-subtle"
                                />
                                <input
                                  value={scriptQuery}
                                  onChange={(e) => setScriptQuery(e.target.value)}
                                  placeholder="Filter scripts…"
                                  className="w-full h-8 rounded-md border border-border-default bg-surface-1 pl-7 pr-2.5 text-xs text-fg focus:outline-none focus:border-accent"
                                />
                              </div>
                            </div>
                          </div>

                          {scriptsLoading && scripts.length === 0 ? (
                            <div className="py-4 flex items-center justify-center gap-2 text-xs text-fg-muted">
                              <Spinner size="xs" /> Loading scripts…
                            </div>
                          ) : scriptsError ? (
                            <Alert
                              tone="danger"
                              title="Couldn't load scripts"
                              actions={
                                <Button
                                  size="sm"
                                  icon={<RefreshCw size={14} />}
                                  onClick={() => refetchScripts()}
                                >
                                  Retry
                                </Button>
                              }
                            >
                              {scriptsError.message || 'The scripts catalog failed to load.'}
                            </Alert>
                          ) : (
                            <div className="rounded-lg border border-border-subtle bg-surface-1/40 max-h-48 overflow-y-auto divide-y divide-border-subtle">
                              {filteredScripts.length === 0 ? (
                                <div className="p-4 text-center text-xs text-fg-muted">
                                  No matching scripts for {osType}.{' '}
                                  <Link className="text-accent underline" href="/scripts/new">
                                    Create one
                                  </Link>
                                  .
                                </div>
                              ) : (
                                filteredScripts.map((sc) => {
                                  const active = selectedScriptIds.includes(sc.id);
                                  return (
                                    <div
                                      key={sc.id}
                                      onClick={() => toggleId('scriptIds', sc.id)}
                                      role="button"
                                      tabIndex={0}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          toggleId('scriptIds', sc.id);
                                        }
                                      }}
                                      className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                                        active ? 'bg-accent/10' : 'hover:bg-surface-2/60'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="text-xs font-medium text-fg truncate">
                                          {sc.name}
                                        </span>
                                        {sc.category ? (
                                          <Badge tone="neutral">{sc.category}</Badge>
                                        ) : null}
                                      </div>
                                      <div
                                        className="flex items-center gap-1.5 shrink-0"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <IconButton
                                          size="sm"
                                          variant="ghost"
                                          label={`Details for ${sc.name}`}
                                          icon={<Info size={13} />}
                                          onClick={() => setInfoScript(sc)}
                                        />
                                        <button
                                          type="button"
                                          onClick={() => toggleId('scriptIds', sc.id)}
                                          className={`h-4 w-4 rounded border flex items-center justify-center transition-colors ${
                                            active
                                              ? 'bg-accent border-accent text-white'
                                              : 'border-border-strong bg-surface-raised'
                                          }`}
                                          aria-label={`Toggle ${sc.name}`}
                                        >
                                          {active && <Check size={11} strokeWidth={3} />}
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right 30% sticky inspector */}
          <LiveSummaryRail form={form} />
        </div>
      </ResponsiveStack>

      {/* Script info dialog */}
      <StudioModal
        open={!!infoScript}
        onClose={() => setInfoScript(null)}
        title={infoScript?.name ?? ''}
        description={infoScript?.description ?? ''}
        size="md"
        footer={
          <Button variant="secondary" size="sm" onClick={() => setInfoScript(null)}>
            Close
          </Button>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <div className="text-[11px] uppercase tracking-wider font-semibold text-fg-subtle mb-1">
              What it does
            </div>
            <div className="text-fg leading-relaxed">
              {infoDetails?.whatItDoes || infoScript?.description || ''}
            </div>
          </div>

          {infoDetails?.pros?.length ? (
            <div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-fg-subtle mb-1">
                Pros
              </div>
              <ul className="list-disc list-inside text-success space-y-0.5">
                {infoDetails.pros.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {infoDetails?.cons?.length ? (
            <div>
              <div className="text-[11px] uppercase tracking-wider font-semibold text-fg-subtle mb-1">
                Cons
              </div>
              <ul className="list-disc list-inside text-danger space-y-0.5">
                {infoDetails.cons.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {infoDetails?.notes ? (
            <div className="p-3 rounded-lg bg-surface-1 border border-border-subtle">
              <div className="text-[11px] uppercase tracking-wider font-semibold text-fg-subtle mb-1">
                Notes
              </div>
              <div className="text-warning">{infoDetails.notes}</div>
            </div>
          ) : null}
        </div>
      </StudioModal>
    </Page>
  );
}
