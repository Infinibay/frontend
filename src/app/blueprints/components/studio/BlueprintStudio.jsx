'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Settings2,
  Package,
  ShieldCheck,
  Monitor,
  Info,
  RefreshCw,
  Code2,
  LayoutGrid,
  Search,
} from 'lucide-react';
import {
  Page,
  Card,
  Button,
  ButtonGroup,
  Badge,
  Alert,
  TextField,
  Textarea,
  Select,
  Checkbox,
  Tabs,
  TabList,
  Tab,
  TabPanel,
  ToggleGroup,
  FormField,
  FieldRow,
  ResponsiveStack,
  ResponsiveGrid,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogButtons,
  IconButton,
  Spinner,
} from '@infinibay/harbor';
import { useScriptsQuery } from '@/gql/hooks';
import { toast } from 'sonner';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { fetchApplications } from '@/state/slices/applications';
import { getScriptDetails } from '../script-details';
import { createSanitizedSVGMarkup } from '@/utils/svg-sanitizer';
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

const HARDENING_GROUPS = [
  {
    id: 'privacy',
    label: 'Privacy',
    matches: (s) => (s.tags ?? []).some((t) => ['privacy', 'telemetry', 'ads'].includes(t)),
  },
  {
    id: 'bloatware',
    label: 'Bloatware',
    matches: (s) => (s.tags ?? []).some((t) => ['bloatware', 'snap'].includes(t)),
  },
  {
    id: 'performance',
    label: 'Performance',
    matches: (s) => (s.tags ?? []).some((t) => ['performance', 'tracker'].includes(t)),
  },
];

function statusTone(status) {
  if (status === 'draft') return 'warning';
  if (status === 'archived') return 'neutral';
  return 'success';
}

function scriptMatchesOs(s, targetOs, targetFamily) {
  const matchesFamily = (s.os ?? []).some((o) => o.toLowerCase() === targetFamily);
  if (!matchesFamily) return false;
  if (targetFamily !== 'linux') return true;
  const haystack = `${s.name ?? ''} ${s.fileName ?? ''} ${(s.tags ?? []).join(' ')}`.toLowerCase();
  if (targetOs === 'ubuntu' && haystack.includes('fedora') && !haystack.includes('ubuntu')) return false;
  if (targetOs === 'fedora' && haystack.includes('ubuntu') && !haystack.includes('fedora')) return false;
  return true;
}

/**
 * BlueprintStudio — Full-width 70/30 Studio shell for /blueprints/new and
 * /blueprints/[id]/edit. Uses horizontal underline tabs inside the existing
 * Infinibay AppShell (no double sidebar) + sticky LiveSummaryRail + UI|YAML sync.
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
  const [appSearch, setAppSearch] = useState('');
  const [infoScript, setInfoScript] = useState(null);

  const osType = form.osType ?? '';
  const family = osFamily(osType);
  const activeTab = form._activeTab || 'basics';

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

  const categoryOptions = useMemo(
    () => [
      { value: '', label: '— pick a category —' },
      ...(categories ?? []).map((c) => ({ value: c.id, label: c.name })),
    ],
    [categories]
  );

  const filteredApps = useMemo(() => {
    if (!family) return [];
    const q = appSearch.trim().toLowerCase();
    return apps.filter((a) => {
      const osOk = (a.os ?? []).some((o) => {
        const v = o.toLowerCase();
        return v === family || v === osType;
      });
      if (!osOk) return false;
      if (!q) return true;
      return `${a.name ?? ''} ${a.description ?? ''}`.toLowerCase().includes(q);
    });
  }, [apps, family, osType, appSearch]);

  const goldenImageScripts = useMemo(() => {
    if (!family) return [];
    return scripts.filter(
      (s) =>
        (s.category === 'Golden Image' || s.fileName?.startsWith('golden-image/')) &&
        scriptMatchesOs(s, osType, family)
    );
  }, [scripts, family, osType]);

  const otherScripts = useMemo(() => {
    if (!family) return [];
    return scripts.filter(
      (s) =>
        !(s.category === 'Golden Image' || s.fileName?.startsWith('golden-image/')) &&
        scriptMatchesOs(s, osType, family)
    );
  }, [scripts, family, osType]);

  const scriptsByGroup = useMemo(() => {
    const out = HARDENING_GROUPS.map((g) => ({ ...g, items: [] }));
    const other = { id: 'other', label: 'Other', items: [] };
    for (const s of goldenImageScripts) {
      const group = out.find((g) => g.matches(s));
      if (group) group.items.push(s);
      else other.items.push(s);
    }
    const result = out.filter((g) => g.items.length > 0);
    if (other.items.length > 0) result.push(other);
    return result;
  }, [goldenImageScripts]);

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
            const v = o.toLowerCase();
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
    const nextScripts = scripts.length > 0 ? prevScripts.filter((id) => validScripts.has(id)) : prevScripts;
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
    const customPicks = (form.scriptIds ?? []).filter((id) => !hardeningIds.has(id));
    onChange({ scriptIds: [...customPicks, ...presetIds] });
  };

  const appsCount = (form.applicationIds ?? []).length;
  const scriptsCount = (form.scriptIds ?? []).length;
  const gpuTag = form.gpuEnabled
    ? formatVramRange(form.gpuVramMinMb, form.gpuVramMaxMb, form.gpuMode)
    : null;

  const infoDetails = infoScript ? getScriptDetails(infoScript) : null;
  const titleText =
    form.name?.trim() || (mode === 'edit' ? 'Edit blueprint' : 'New blueprint');

  return (
    <Page size="2xl">
      <ResponsiveStack direction="col" gap={5}>
        {/* ------------------------ Studio Top Header ------------------------ */}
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
            <ToggleGroup
              size="sm"
              value={viewMode}
              onChange={(v) => {
                if (typeof v === 'string') setViewMode(v);
              }}
              items={[
                { value: 'ui', label: 'UI', icon: <LayoutGrid size={13} /> },
                { value: 'yaml', label: 'YAML', icon: <Code2 size={13} /> },
              ]}
            />
            <ButtonGroup attached={false}>
              <Button variant="secondary" onClick={onCancel} disabled={submitting}>
                Cancel
              </Button>
              <Button onClick={onSubmit} loading={submitting} disabled={submitting}>
                {mode === 'edit' ? 'Save changes' : 'Create blueprint'}
              </Button>
            </ButtonGroup>
          </div>
        </div>

        {submitError ? <Alert tone="danger">{submitError}</Alert> : null}

        {/* -------------------- Main 70/30 Studio Workspace ------------------ */}
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
          {/* Left 70% column */}
          <div className="min-w-0">
            {viewMode === 'yaml' ? (
              <YamlEditorView form={form} onChange={onChange} catalogs={catalogs} />
            ) : (
              <Tabs
                value={activeTab}
                onValueChange={(v) => onChange({ _activeTab: v })}
                variant="underline"
              >
                <TabList>
                  <Tab value="basics" icon={<Settings2 size={14} />}>
                    Basics &amp; Hardware
                  </Tab>
                  <Tab value="apps" icon={<Package size={14} />}>
                    Apps{appsCount > 0 ? ` (${appsCount})` : ''}
                  </Tab>
                  <Tab value="hardening" icon={<ShieldCheck size={14} />}>
                    Hardening{scriptsCount > 0 ? ` (${scriptsCount})` : ''}
                  </Tab>
                  <Tab value="os" icon={<Monitor size={14} />}>
                    OS Settings
                  </Tab>
                </TabList>

                {/* ---------------- Tab 1: Basics & Hardware ---------------- */}
                <TabPanel value="basics">
                  <ResponsiveStack direction="col" gap={4} className="pt-2">
                    <Card spotlight={false} className="p-5">
                      <div className="mb-4">
                        <h3 className="text-sm font-semibold text-fg m-0">
                          Identity &amp; Operating System
                        </h3>
                        <p className="text-xs text-fg-muted mt-0.5 mb-0">
                          Pick an OS to filter compatible apps and hardening scripts automatically.
                        </p>
                      </div>

                      <ResponsiveStack direction="col" gap={4}>
                        <FormField label="Operating system" required error={errors.osType}>
                          <OsCardSelector
                            value={osType}
                            onChange={handleOsChange}
                            error={errors.osType}
                          />
                        </FormField>

                        <FieldRow template="2fr 1fr 1fr">
                          <FormField label="Blueprint Name" required error={errors.name}>
                            <TextField
                              placeholder="e.g. Win11 CAD & 3D Workstation"
                              value={form.name ?? ''}
                              onChange={(e) => onChange({ name: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey && onSubmit) {
                                  e.preventDefault();
                                  onSubmit();
                                }
                              }}
                              autoFocus={mode === 'create'}
                              required
                            />
                          </FormField>

                          <FormField label="Category" required error={errors.categoryId}>
                            <Select
                              value={form.categoryId ?? ''}
                              onChange={(v) => onChange({ categoryId: v })}
                              options={categoryOptions}
                            />
                          </FormField>

                          <FormField label="Status">
                            <Select
                              value={form.status || 'active'}
                              onChange={(v) => onChange({ status: v })}
                              options={STATUS_OPTIONS}
                            />
                          </FormField>
                        </FieldRow>

                        <FormField label="Description">
                          <Textarea
                            value={form.description ?? ''}
                            onChange={(e) => onChange({ description: e.target.value })}
                            rows={2}
                            placeholder="What department or workload is this blueprint designed for?"
                          />
                        </FormField>
                      </ResponsiveStack>
                    </Card>

                    <HardwareCard form={form} onChange={onChange} errors={errors} />
                  </ResponsiveStack>
                </TabPanel>

                {/* ---------------- Tab 2: Apps ---------------- */}
                <TabPanel value="apps">
                  <Card spotlight={false} className="p-5 mt-2">
                    {!family ? (
                      <Alert tone="info" size="sm">
                        Select an <strong>operating system</strong> under{' '}
                        <button
                          type="button"
                          className="underline font-medium"
                          onClick={() => onChange({ _activeTab: 'basics' })}
                        >
                          Basics &amp; OS
                        </button>{' '}
                        to browse compatible applications.
                      </Alert>
                    ) : (
                      <ResponsiveStack direction="col" gap={4}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-semibold text-fg m-0">
                              Pre-installed Applications
                            </h3>
                            <p className="text-xs text-fg-muted mt-0.5 mb-0">
                              Installed via Infinibay Agent on desktops created from this blueprint ({filteredApps.length} compatible with {osType}).
                            </p>
                          </div>
                          <div className="w-full sm:w-64">
                            <TextField
                              size="sm"
                              icon={<Search size={13} />}
                              placeholder="Filter apps…"
                              value={appSearch}
                              onChange={(e) => setAppSearch(e.target.value)}
                            />
                          </div>
                        </div>

                        {appsLoading && apps.length === 0 ? (
                          <ResponsiveStack direction="row" gap={3} align="center" justify="center" className="py-8">
                            <Spinner />
                            <span className="text-sm text-fg-muted">Loading applications…</span>
                          </ResponsiveStack>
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
                        ) : filteredApps.length === 0 ? (
                          <div className="text-sm text-fg-muted py-6 text-center">
                            No matching applications for this OS. Add some from the{' '}
                            <Link
                              className="text-accent underline underline-offset-2 hover:no-underline"
                              href="/applications"
                            >
                              Applications
                            </Link>{' '}
                            catalog.
                          </div>
                        ) : (
                          <ResponsiveGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={2.5}>
                            {filteredApps.map((app) => (
                              <AppTile
                                key={app.id}
                                app={app}
                                checked={(form.applicationIds ?? []).includes(app.id)}
                                onToggle={() => toggleId('applicationIds', app.id)}
                              />
                            ))}
                          </ResponsiveGrid>
                        )}
                      </ResponsiveStack>
                    )}
                  </Card>
                </TabPanel>

                {/* ---------------- Tab 4: Hardening & Scripts ---------------- */}
                <TabPanel value="hardening">
                  <Card spotlight={false} className="p-5 mt-2">
                    {!family ? (
                      <Alert tone="info" size="sm">
                        Select an <strong>operating system</strong> under{' '}
                        <button
                          type="button"
                          className="underline font-medium"
                          onClick={() => onChange({ _activeTab: 'basics' })}
                        >
                          Basics &amp; OS
                        </button>{' '}
                        to configure hardening and first-boot scripts.
                      </Alert>
                    ) : scriptsLoading ? (
                      <ResponsiveStack direction="row" gap={3} align="center" justify="center" className="py-8">
                        <Spinner />
                        <span className="text-sm text-fg-muted">Loading scripts…</span>
                      </ResponsiveStack>
                    ) : scriptsError ? (
                      <Alert
                        tone="danger"
                        title="Couldn't load scripts"
                        actions={
                          <Button size="sm" icon={<RefreshCw size={14} />} onClick={() => refetchScripts()}>
                            Retry
                          </Button>
                        }
                      >
                        {scriptsError.message || 'The scripts catalog failed to load.'}
                      </Alert>
                    ) : (
                      <ResponsiveStack direction="col" gap={5}>
                        <ResponsiveStack direction="col" gap={3}>
                          <ResponsiveStack direction="row" gap={2} align="center" justify="between" wrap>
                            <div>
                              <h3 className="text-sm font-semibold text-fg m-0">
                                OS Hardening Scripts
                              </h3>
                              <p className="text-xs text-fg-muted mt-0.5 mb-0">
                                Run automatically on first boot for every desktop instantiated from this blueprint.
                              </p>
                            </div>
                            <ResponsiveStack direction="row" gap={2} align="center" wrap>
                              <span className="text-xs text-fg-muted whitespace-nowrap">Presets:</span>
                              {Object.keys(HARDENING_PRESETS).map((name) => (
                                <button
                                  key={name}
                                  type="button"
                                  className="px-2.5 py-1 text-xs rounded-[var(--harbor-radius-sm)] bg-white/[0.04] hover:bg-white/[0.08] border border-[color:var(--harbor-border-subtle)] whitespace-nowrap"
                                  onClick={() => applyHardeningPreset(name)}
                                >
                                  {name}
                                </button>
                              ))}
                              <button
                                type="button"
                                className="px-2.5 py-1 text-xs rounded-[var(--harbor-radius-sm)] text-fg-muted hover:bg-white/[0.04] whitespace-nowrap"
                                onClick={() => {
                                  const hardeningIds = new Set(goldenImageScripts.map((s) => s.id));
                                  const next = (form.scriptIds ?? []).filter((id) => !hardeningIds.has(id));
                                  onChange({ scriptIds: next });
                                }}
                              >
                                Clear
                              </button>
                            </ResponsiveStack>
                          </ResponsiveStack>

                          {goldenImageScripts.length === 0 ? (
                            <div className="text-sm text-fg-muted py-4">
                              No hardening scripts seeded for {osType}.
                            </div>
                          ) : (
                            <ResponsiveStack direction="col" gap={4}>
                              {scriptsByGroup.map((group) => (
                                <ScriptGroup
                                  key={group.id}
                                  title={group.label}
                                  scripts={group.items}
                                  selected={form.scriptIds ?? []}
                                  onToggle={(id) => toggleId('scriptIds', id)}
                                  onShowInfo={setInfoScript}
                                />
                              ))}
                            </ResponsiveStack>
                          )}
                        </ResponsiveStack>

                        <div className="border-t border-[color:var(--harbor-border-subtle)]" />

                        <ResponsiveStack direction="col" gap={3}>
                          <div>
                            <h3 className="text-sm font-semibold text-fg m-0">Custom scripts</h3>
                            <p className="text-xs text-fg-muted mt-0.5 mb-0">
                              Scripts authored under <code>/scripts</code> compatible with this OS.
                            </p>
                          </div>

                          {otherScripts.length === 0 ? (
                            <div className="text-sm text-fg-muted py-2">
                              No custom scripts available for {osType}.{' '}
                              <Link
                                className="text-accent underline underline-offset-2 hover:no-underline"
                                href="/scripts/new"
                              >
                                Create one
                              </Link>
                              .
                            </div>
                          ) : (
                            <ScriptGroup
                              title="Available"
                              scripts={otherScripts}
                              selected={form.scriptIds ?? []}
                              onToggle={(id) => toggleId('scriptIds', id)}
                              onShowInfo={setInfoScript}
                            />
                          )}
                        </ResponsiveStack>
                      </ResponsiveStack>
                    )}
                  </Card>
                </TabPanel>

                {/* ---------------- Tab 5: OS Settings ---------------- */}
                <TabPanel value="os">
                  <Card spotlight={false} className="p-5 mt-2">
                    {!family ? (
                      <Alert tone="info" size="sm">
                        Select an <strong>operating system</strong> under{' '}
                        <button
                          type="button"
                          className="underline font-medium"
                          onClick={() => onChange({ _activeTab: 'basics' })}
                        >
                          Basics &amp; OS
                        </button>{' '}
                        to configure OS settings and disk encryption.
                      </Alert>
                    ) : (
                      <ResponsiveStack direction="col" gap={4}>
                        <div>
                          <h3 className="text-sm font-semibold text-fg m-0">
                            OS Experience &amp; Encryption
                          </h3>
                          <p className="text-xs text-fg-muted mt-0.5 mb-0">
                            Applied automatically on first boot via guest provisioning.
                          </p>
                        </div>

                        <FieldRow template="1fr 1fr">
                          <FormField label="Desktop wallpaper URL">
                            <TextField
                              placeholder="https://…  or  /wallpapers/company.jpg"
                              value={form.wallpaperUrl ?? ''}
                              onChange={(e) => onChange({ wallpaperUrl: e.target.value })}
                            />
                          </FormField>
                          <FormField label="Power plan">
                            <Select
                              value={form.powerPlan ?? ''}
                              onChange={(v) => onChange({ powerPlan: v })}
                              options={POWER_PLAN_OPTIONS}
                            />
                          </FormField>
                        </FieldRow>

                        {family === 'windows' ? (
                          <div className="p-4 rounded-[var(--harbor-radius-md)] bg-white/[0.02] border border-[color:var(--harbor-border-subtle)]">
                            <label className="flex items-start gap-3 cursor-pointer">
                              <Checkbox
                                checked={!!form.encryptDisk}
                                onChange={(e) => onChange({ encryptDisk: !!e.target.checked })}
                              />
                              <div className="flex flex-col">
                                <span className="text-sm font-medium text-fg">
                                  Enable BitLocker (TPM 2.0)
                                </span>
                                <span className="text-xs text-fg-muted mt-0.5">
                                  Full-disk encryption on C: with TPM protection. Encrypted Vault key escrow arrives in Phase 2.
                                </span>
                              </div>
                            </label>
                          </div>
                        ) : (
                          <div className="p-4 rounded-[var(--harbor-radius-md)] bg-white/[0.02] border border-[color:var(--harbor-border-subtle)]">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-fg-muted">Disk encryption (LUKS)</span>
                              <Badge tone="warning" size="sm">Coming soon</Badge>
                            </div>
                            <span className="text-xs text-fg-muted mt-1 block">
                              LUKS disk encryption on Linux requires install-time partitioning (preseed / cloud-init).
                            </span>
                          </div>
                        )}
                      </ResponsiveStack>
                    )}
                  </Card>
                </TabPanel>
              </Tabs>
            )}
          </div>

          {/* Right 30% sticky inspector */}
          <LiveSummaryRail form={form} />
        </div>
      </ResponsiveStack>

      {/* --------------------- Script info dialog --------------------- */}
      <Dialog open={!!infoScript} onClose={() => setInfoScript(null)} size="md">
        <DialogTitle>{infoScript?.name ?? ''}</DialogTitle>
        <DialogDescription>{infoScript?.description ?? ''}</DialogDescription>
        <DialogBody>
          <ResponsiveStack direction="col" gap={4}>
            <div>
              <div className="text-xs uppercase tracking-wide text-fg-muted mb-1">
                What it does
              </div>
              <div className="text-sm">
                {infoDetails?.whatItDoes || infoScript?.description || ''}
              </div>
            </div>

            {infoDetails?.pros?.length ? (
              <div>
                <div className="text-xs uppercase tracking-wide text-fg-muted mb-1">Pros</div>
                <ul className="list-disc list-inside text-sm text-success">
                  {infoDetails.pros.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {infoDetails?.cons?.length ? (
              <div>
                <div className="text-xs uppercase tracking-wide text-fg-muted mb-1">Cons</div>
                <ul className="list-disc list-inside text-sm text-danger">
                  {infoDetails.cons.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {infoDetails?.notes ? (
              <div className="p-3 rounded-[var(--harbor-radius-md)] bg-white/[0.02] border border-[color:var(--harbor-border-subtle)]">
                <div className="text-xs uppercase tracking-wide text-fg-muted mb-1">Notes</div>
                <div className="text-sm text-warning">{infoDetails.notes}</div>
              </div>
            ) : null}
          </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={() => setInfoScript(null)}>
            Close
          </Button>
        </DialogButtons>
      </Dialog>
    </Page>
  );
}

function AppTile({ app, checked, onToggle }) {
  return (
    <label
      className={[
        'flex items-start gap-2.5 px-3 py-2.5 rounded-[var(--harbor-radius-md)] cursor-pointer border transition-colors',
        checked
          ? 'border-[rgb(var(--harbor-accent)/0.6)] bg-[rgb(var(--harbor-accent)/0.08)]'
          : 'border-[color:var(--harbor-border-subtle)] bg-white/[0.015] hover:bg-white/[0.04]',
      ].join(' ')}
    >
      <Checkbox checked={checked} onChange={onToggle} />
      {app.icon ? (
        <div className="shrink-0 mt-0.5 w-5 h-5 overflow-hidden flex items-center justify-center">
          {app.icon.startsWith('<svg') ? (
            <span
              dangerouslySetInnerHTML={createSanitizedSVGMarkup(app.icon)}
              className="w-5 h-5 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:block"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={app.icon} alt="" className="w-5 h-5 object-contain" />
          )}
        </div>
      ) : null}
      <div className="flex flex-col min-w-0">
        <span className="text-sm font-medium text-fg truncate">{app.name}</span>
        {app.description ? (
          <Tooltip content={app.description}>
            <span className="text-xs text-fg-muted truncate block">
              {app.description}
            </span>
          </Tooltip>
        ) : null}
      </div>
    </label>
  );
}

function ScriptGroup({ title, scripts, selected, onToggle, onShowInfo }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="text-xs uppercase tracking-wide text-fg-muted">{title}</div>
        <div className="flex-1 border-b border-[color:var(--harbor-border-subtle)]" />
        <span className="text-xs text-fg-muted tabular-nums">{scripts.length}</span>
      </div>
      <ResponsiveGrid columns={{ base: 1, md: 2 }} gap={2}>
        {scripts.map((s) => {
          const isChecked = selected.includes(s.id);
          return (
            <label
              key={s.id}
              className={[
                'group flex items-start gap-2.5 px-3 py-2.5 rounded-[var(--harbor-radius-md)] cursor-pointer border transition-colors',
                isChecked
                  ? 'border-[rgb(var(--harbor-accent)/0.6)] bg-[rgb(var(--harbor-accent)/0.08)]'
                  : 'border-[color:var(--harbor-border-subtle)] bg-white/[0.015] hover:bg-white/[0.04]',
              ].join(' ')}
            >
              <Checkbox checked={isChecked} onChange={() => onToggle(s.id)} />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-sm font-medium text-fg truncate">{s.name}</span>
                {s.description ? (
                  <Tooltip content={s.description}>
                    <span className="text-xs text-fg-muted truncate block">
                      {s.description}
                    </span>
                  </Tooltip>
                ) : null}
              </div>
              {onShowInfo ? (
                <IconButton
                  size="sm"
                  variant="ghost"
                  label="More info"
                  icon={<Info size={14} />}
                  className="shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-within:opacity-100 transition-opacity"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShowInfo(s);
                  }}
                />
              ) : null}
            </label>
          );
        })}
      </ResponsiveGrid>
    </div>
  );
}
