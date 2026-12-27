'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import {
  Check,
  Code2,
  Cpu,
  FileCode,
  HardDrive,
  Layers,
  LayoutGrid,
  MemoryStick,
  Package,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Alert, Badge, Button, Checkbox, Spinner } from '@infinibay/harbor';
import { StudioModal } from '@/components/common/StudioModal';
import { StudioSelect } from '@/components/common/StudioSelect';
import { OsIcon } from '@/components/common/OsIcon';
import { AppIcon } from '@/components/common/AppIcon';
import { createTemplate, updateTemplate } from '@/state/slices/templates';
import { fetchApplications } from '@/state/slices/applications';
import { useScriptsQuery } from '@/gql/hooks';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import {
  DEFAULT_BLUEPRINT_FORM,
  HARDWARE_PRESETS,
  OS_CARDS,
  POWER_PLAN_OPTIONS,
  STATUS_OPTIONS,
  detectHardwarePreset,
  formToMutationInput,
  osFamily,
  templateToForm,
  validateBlueprint,
} from '../lib/blueprint-model';
import { YamlEditorView } from './studio/YamlEditorView';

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

function scriptMatchesOs(script, targetOs, targetFamily) {
  const matchesFamily = (script.os ?? []).some(
    (o) => String(o).toLowerCase() === targetFamily
  );
  if (!matchesFamily) return false;
  if (targetFamily !== 'linux') return true;
  const haystack = `${script.name ?? ''} ${script.fileName ?? ''} ${(script.tags ?? []).join(' ')}`.toLowerCase();
  if (targetOs === 'ubuntu' && haystack.includes('fedora') && !haystack.includes('ubuntu')) return false;
  if (targetOs === 'fedora' && haystack.includes('ubuntu') && !haystack.includes('fedora')) return false;
  return true;
}

export function BlueprintEditorModal({
  open,
  blueprint,
  categories = [],
  defaultCategoryId = '',
  onClose,
  onSaved,
  onRequestDelete,
}) {
  const dispatch = useDispatch();
  const isNew = !blueprint;

  const [viewMode, setViewMode] = useState('ui');
  const [tab, setTab] = useState('general');
  const [form, setForm] = useState(() => ({
    ...DEFAULT_BLUEPRINT_FORM,
    osType: 'windows11',
    categoryId: defaultCategoryId || '',
  }));
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);

  // Scalable software picker filters
  const [appQuery, setAppQuery] = useState('');
  const [appCategory, setAppCategory] = useState('all');
  const [showSelectedAppsOnly, setShowSelectedAppsOnly] = useState(false);
  const [scriptQuery, setScriptQuery] = useState('');

  const { data: apps = [], isLoading: appsLoading } = useEnsureData(
    'applications',
    fetchApplications,
    {
      strategy: LOADING_STRATEGIES.BACKGROUND,
      ttl: 5 * 60 * 1000,
    }
  );
  const { data: scriptsData, loading: scriptsLoading } = useScriptsQuery();
  const scripts = useMemo(() => scriptsData?.scripts ?? [], [scriptsData]);

  useEffect(() => {
    if (!open) return;
    setViewMode('ui');
    setTab('general');
    setErrors({});
    setSubmitError(null);
    setAppQuery('');
    setAppCategory('all');
    setShowSelectedAppsOnly(false);
    setScriptQuery('');

    if (blueprint) {
      setForm(templateToForm(blueprint));
    } else {
      setForm({
        ...DEFAULT_BLUEPRINT_FORM,
        osType: 'windows11',
        cores: 8,
        ram: 16,
        storage: 80,
        gpuEnabled: true,
        gpuMode: 'shared',
        gpuVramMinMb: 2048,
        gpuVramMaxMb: 8192,
        categoryId: defaultCategoryId || categories?.[0]?.id || '',
      });
    }
  }, [open, blueprint, defaultCategoryId, categories]);

  const patchForm = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setErrors((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      const next = { ...prev };
      let changed = false;
      for (const k of Object.keys(patch)) {
        if (k in next) {
          delete next[k];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  };

  const osType = form.osType || 'windows11';
  const family = osFamily(osType);
  const selectedAppIds = useMemo(() => form.applicationIds ?? [], [form.applicationIds]);
  const selectedScriptIds = useMemo(() => form.scriptIds ?? [], [form.scriptIds]);

  const compatibleApps = useMemo(() => {
    if (!family) return apps;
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
        !String(a.name || '').toLowerCase().includes(q) &&
        !cat.toLowerCase().includes(q) &&
        !String(a.description || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [compatibleApps, appQuery, appCategory, showSelectedAppsOnly, selectedAppIds]);

  const compatibleScripts = useMemo(() => {
    if (!family) return scripts;
    return scripts.filter((s) => scriptMatchesOs(s, osType, family));
  }, [scripts, osType, family]);

  const filteredScripts = useMemo(() => {
    const q = scriptQuery.trim().toLowerCase();
    return compatibleScripts.filter(
      (s) =>
        !q ||
        String(s.name || '').toLowerCase().includes(q) ||
        String(s.category || '').toLowerCase().includes(q) ||
        String(s.description || '').toLowerCase().includes(q)
    );
  }, [compatibleScripts, scriptQuery]);

  const catalogs = useMemo(
    () => ({ categories, apps, scripts }),
    [categories, apps, scripts]
  );

  const handleOsChange = (nextOs) => {
    const nextFamily = osFamily(nextOs);
    if (!nextFamily) {
      patchForm({ osType: nextOs });
      return;
    }
    const validAppSet = new Set(
      apps
        .filter((a) =>
          (a.os ?? []).some((o) => {
            const v = String(o).toLowerCase();
            return v === nextFamily || v === nextOs;
          })
        )
        .map((a) => a.id)
    );
    const validScriptSet = new Set(
      scripts
        .filter((s) => scriptMatchesOs(s, nextOs, nextFamily))
        .map((s) => s.id)
    );
    const nextApps =
      apps.length > 0 ? selectedAppIds.filter((id) => validAppSet.has(id)) : selectedAppIds;
    const nextScripts =
      scripts.length > 0 ? selectedScriptIds.filter((id) => validScriptSet.has(id)) : selectedScriptIds;

    patchForm({ osType: nextOs, applicationIds: nextApps, scriptIds: nextScripts });
  };

  const toggleAppId = (id) => {
    const next = selectedAppIds.includes(id)
      ? selectedAppIds.filter((x) => x !== id)
      : [...selectedAppIds, id];
    patchForm({ applicationIds: next });
  };

  const toggleScriptId = (id) => {
    const next = selectedScriptIds.includes(id)
      ? selectedScriptIds.filter((x) => x !== id)
      : [...selectedScriptIds, id];
    patchForm({ scriptIds: next });
  };

  const gpuModeValue = form.gpuEnabled ? form.gpuMode || 'shared' : 'none';
  const vramMinGB = Math.max(1, Math.round(Number(form.gpuVramMinMb || 2048) / 1024));
  const vramMaxGB = Math.max(vramMinGB, Math.round(Number(form.gpuVramMaxMb || 8192) / 1024));
  const activePreset = detectHardwarePreset(form);

  const handleGpuModeChange = (nextMode) => {
    if (nextMode === 'none') {
      patchForm({ gpuEnabled: false, gpuMode: 'none' });
    } else if (nextMode === 'vfio') {
      patchForm({ gpuEnabled: true, gpuMode: 'vfio' });
    } else {
      patchForm({
        gpuEnabled: true,
        gpuMode: 'shared',
        gpuVramMinMb: form.gpuVramMinMb || 2048,
        gpuVramMaxMb: Math.max(form.gpuVramMinMb || 2048, form.gpuVramMaxMb || 8192),
      });
    }
  };

  const handleSave = async () => {
    const fieldErrors = validateBlueprint(form);
    if (Object.keys(fieldErrors).length > 0) {
      setErrors(fieldErrors);
      setViewMode('ui');
      if (fieldErrors.name || fieldErrors.osType || fieldErrors.categoryId) {
        setTab('general');
      } else {
        setTab('hardware');
      }
      toast.error(Object.values(fieldErrors)[0]);
      return;
    }

    setSaving(true);
    setSubmitError(null);
    try {
      const input = formToMutationInput(form);
      if (isNew) {
        await dispatch(createTemplate(input)).unwrap();
        toast.success(`Blueprint "${input.name}" created`);
      } else {
        await dispatch(updateTemplate({ id: blueprint.id, input })).unwrap();
        toast.success(`Blueprint "${input.name}" updated`);
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      const message = err?.message || String(err);
      setSubmitError(message);
      toast.error(`Could not save blueprint: ${message}`);
    } finally {
      setSaving(false);
    }
  };

  const inUse = (blueprint?.totalMachines || 0) > 0;

  return (
    <StudioModal
      open={open}
      onClose={() => !saving && onClose?.()}
      title={isNew ? 'New Blueprint' : `Blueprint — ${blueprint?.name}`}
      description="Configure OS, exact hardware profile, pre-installed applications, and startup scripts."
      size="lg"
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <div>
            {!isNew && blueprint && onRequestDelete && (
              <Button
                variant="destructive"
                size="sm"
                icon={<Trash2 size={13} />}
                disabled={inUse || saving}
                onClick={() => {
                  onClose?.();
                  onRequestDelete(blueprint);
                }}
              >
                Delete Blueprint
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              icon={<Save size={13} />}
              loading={saving}
              disabled={saving}
              onClick={handleSave}
            >
              {isNew ? 'Create Blueprint' : 'Save Blueprint'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {submitError ? <Alert tone="danger">{submitError}</Alert> : null}

        {/* Compact 3-Tab + YAML Navigation — Fits Comfortably on 1920x1080 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
          <div className="inline-flex flex-wrap rounded-lg border border-border-default bg-surface-1 p-0.5 gap-0.5">
            {[
              { id: 'general', label: 'General & OS', icon: <Layers size={13} /> },
              { id: 'hardware', label: 'Hardware & GPU', icon: <Cpu size={13} /> },
              {
                id: 'software',
                label: `Apps & Scripts (${selectedAppIds.length + selectedScriptIds.length})`,
                icon: <Package size={13} />,
              },
            ].map((t) => {
              const active = viewMode === 'ui' && tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setViewMode('ui');
                    setTab(t.id);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                    active ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'yaml' ? 'ui' : 'yaml')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                viewMode === 'yaml' ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
              }`}
            >
              {viewMode === 'yaml' ? <LayoutGrid size={13} /> : <Code2 size={13} />}
              <span>YAML</span>
            </button>
          </div>

          <span className="font-mono text-[11px] text-fg-muted">
            {form.cores}c · {form.ram} GB RAM · {form.storage} GB Disk
          </span>
        </div>

        {/* Fixed Compact Body Height (Comfortably Inside 1080p) */}
        <div className="min-h-[340px] max-h-[54vh] overflow-y-auto pr-1 space-y-4">
          {viewMode === 'yaml' ? (
            <YamlEditorView
              form={form}
              onChange={patchForm}
              catalogs={catalogs}
              height="340px"
            />
          ) : tab === 'general' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                    Blueprint Name *
                  </label>
                  <input
                    value={form.name ?? ''}
                    onChange={(e) => patchForm({ name: e.target.value })}
                    placeholder="e.g. 3D CAD & Blender Workstation"
                    className={`w-full h-9 rounded-md border bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent ${
                      errors.name ? 'border-danger' : 'border-border-default'
                    }`}
                  />
                  {errors.name ? (
                    <span className="text-[11px] text-danger mt-0.5 block">{errors.name}</span>
                  ) : null}
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                    Category *
                  </label>
                  <StudioSelect
                    size="sm"
                    value={form.categoryId ?? ''}
                    onChange={(v) => patchForm({ categoryId: v })}
                    ariaLabel="Category"
                    placeholder="Pick category"
                    options={categories.map((c) => ({
                      value: c.id,
                      label: c.name,
                    }))}
                  />
                  {errors.categoryId ? (
                    <span className="text-[11px] text-danger mt-0.5 block">{errors.categoryId}</span>
                  ) : null}
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                    Status
                  </label>
                  <StudioSelect
                    size="sm"
                    value={form.status || 'active'}
                    onChange={(v) => patchForm({ status: v })}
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
                  onChange={(e) => patchForm({ description: e.target.value })}
                  placeholder="Describe what kind of user or team this desktop recipe is built for."
                  className="w-full rounded-md border border-border-default bg-surface-1 px-3 py-2 text-xs text-fg focus:outline-none focus:border-accent resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-semibold text-fg-subtle">
                  Base Operating System *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {OS_CARDS.map((o) => {
                    const selected = form.osType === o.value;
                    return (
                      <button
                        key={o.value}
                        type="button"
                        onClick={() => handleOsChange(o.value)}
                        className={`rounded-lg border p-3 flex items-center gap-2.5 text-left transition-colors ${
                          selected
                            ? 'border-accent bg-accent/15 text-fg font-semibold'
                            : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg hover:border-border-strong'
                        }`}
                      >
                        <OsIcon os={o.value} size={18} />
                        <span className="truncate text-xs">{o.label}</span>
                      </button>
                    );
                  })}
                </div>
                {errors.osType ? (
                  <span className="text-[11px] text-danger block">{errors.osType}</span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                    Power Plan
                  </label>
                  <StudioSelect
                    size="sm"
                    value={form.powerPlan ?? ''}
                    onChange={(v) => patchForm({ powerPlan: v })}
                    ariaLabel="Power Plan"
                    options={POWER_PLAN_OPTIONS}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                    Wallpaper URL (optional)
                  </label>
                  <input
                    value={form.wallpaperUrl ?? ''}
                    onChange={(e) => patchForm({ wallpaperUrl: e.target.value })}
                    placeholder="https://… or /wallpapers/company.jpg"
                    className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
                  />
                </div>
              </div>
            </>
          ) : tab === 'hardware' ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-border-subtle bg-surface-1/50 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
                    Compute &amp; Storage
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface-raised p-0.5">
                    {HARDWARE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          patchForm({
                            cores: preset.cores,
                            ram: preset.ram,
                            storage: preset.storage,
                            gpuEnabled: preset.gpuEnabled,
                            gpuMode: preset.gpuMode,
                            gpuVramMinMb: preset.gpuVramMinMb ?? form.gpuVramMinMb ?? 2048,
                            gpuVramMaxMb: preset.gpuVramMaxMb ?? form.gpuVramMaxMb ?? 8192,
                          })
                        }
                        className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                          activePreset === preset.id
                            ? 'bg-accent text-white'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-fg-subtle mb-1">
                      <Cpu size={12} /> CPU Cores
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={64}
                      value={form.cores}
                      onChange={(e) =>
                        patchForm({ cores: Math.min(64, Math.max(1, Number(e.target.value) || 1)) })
                      }
                      className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
                    />
                    {errors.cores ? (
                      <span className="text-[11px] text-danger mt-0.5 block">{errors.cores}</span>
                    ) : null}
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-fg-subtle mb-1">
                      <MemoryStick size={12} /> RAM (GB)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={512}
                      value={form.ram}
                      onChange={(e) =>
                        patchForm({ ram: Math.min(512, Math.max(1, Number(e.target.value) || 1)) })
                      }
                      className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
                    />
                    {errors.ram ? (
                      <span className="text-[11px] text-danger mt-0.5 block">{errors.ram}</span>
                    ) : null}
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-fg-subtle mb-1">
                      <HardDrive size={12} /> Disk (GB)
                    </label>
                    <input
                      type="number"
                      min={20}
                      max={1024}
                      step={10}
                      value={form.storage}
                      onChange={(e) =>
                        patchForm({
                          storage: Math.min(1024, Math.max(1, Number(e.target.value) || 20)),
                        })
                      }
                      className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
                    />
                    {errors.storage ? (
                      <span className="text-[11px] text-danger mt-0.5 block">{errors.storage}</span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-fg">
                    <Checkbox
                      checked={form.thinProvisioned ?? true}
                      onChange={(e) => patchForm({ thinProvisioned: !!e.target.checked })}
                    />
                    <span>NVMe Thin-provisioned</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-fg">
                    <Checkbox
                      checked={form.copyOnWrite ?? true}
                      onChange={(e) => patchForm({ copyOnWrite: !!e.target.checked })}
                    />
                    <span>Copy-on-Write Clone</span>
                  </label>
                  {family === 'windows' && (
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-fg">
                      <Checkbox
                        checked={!!form.encryptDisk}
                        onChange={(e) => patchForm({ encryptDisk: !!e.target.checked })}
                      />
                      <span>BitLocker (TPM 2.0)</span>
                    </label>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface-1/50 p-4 space-y-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
                  Graphics &amp; Elastic VRAM
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-semibold text-fg-subtle mb-1">
                      <Sparkles size={12} /> GPU Mode
                    </label>
                    <StudioSelect
                      size="sm"
                      value={gpuModeValue}
                      onChange={handleGpuModeChange}
                      ariaLabel="GPU Mode"
                      options={[
                        { value: 'shared', label: 'Shared InfiniGPU' },
                        { value: 'vfio', label: 'Dedicated Passthrough' },
                        { value: 'none', label: 'CPU Only (No GPU)' },
                      ]}
                    />
                  </div>
                  {gpuModeValue === 'shared' && (
                    <>
                      <div>
                        <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                          Guaranteed VRAM (GB)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={64}
                          value={vramMinGB}
                          onChange={(e) => {
                            const minGb = Math.min(64, Math.max(1, Number(e.target.value) || 1));
                            const nextMinMb = minGb * 1024;
                            patchForm({
                              gpuVramMinMb: nextMinMb,
                              gpuVramMaxMb: Math.max(nextMinMb, form.gpuVramMaxMb || nextMinMb),
                            });
                          }}
                          className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                          Burst VRAM Cap (GB)
                        </label>
                        <input
                          type="number"
                          min={vramMinGB}
                          max={64}
                          value={vramMaxGB}
                          onChange={(e) => {
                            const maxGb = Math.min(
                              64,
                              Math.max(vramMinGB, Number(e.target.value) || vramMinGB)
                            );
                            patchForm({ gpuVramMaxMb: maxGb * 1024 });
                          }}
                          className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Scalable Pre-Installed Applications Picker */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
                    Pre-Installed Applications ({selectedAppIds.length} selected of{' '}
                    {compatibleApps.length})
                  </div>
                  {selectedAppIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => patchForm({ applicationIds: [] })}
                      className="text-[11px] text-fg-muted hover:text-danger transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {/* Selected Apps Pill Strip */}
                {selectedAppIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 rounded-lg border border-border-subtle bg-surface-1/60 p-2 max-h-20 overflow-y-auto">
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
                            iconUrl={isImageIconUrl(matched?.icon) ? matched.icon : undefined}
                            size="sm"
                            className="!h-5 !w-5"
                          />
                          <span>{label}</span>
                          <button
                            type="button"
                            onClick={() => toggleAppId(appId)}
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
                  <div className="relative flex-1 min-w-[180px]">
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

                {/* Fixed-Height Scrollable App List */}
                <div className="rounded-lg border border-border-subtle bg-surface-1/40 max-h-44 overflow-y-auto divide-y divide-border-subtle">
                  {appsLoading && apps.length === 0 ? (
                    <div className="p-4 flex items-center justify-center gap-2 text-xs text-fg-muted">
                      <Spinner size="xs" /> Loading applications…
                    </div>
                  ) : filteredApps.length === 0 ? (
                    <div className="p-4 text-center text-xs text-fg-muted">
                      No matching applications for this OS.
                    </div>
                  ) : (
                    filteredApps.map((app) => {
                      const active = selectedAppIds.includes(app.id);
                      const cat = inferAppCategory(app);
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => toggleAppId(app.id)}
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
                              <div className="text-[10px] text-fg-muted truncate">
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
              </div>

              {/* Searchable Startup & Hardening Scripts Picker */}
              <div className="space-y-2 pt-2 border-t border-border-subtle">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle flex items-center gap-1.5">
                    <FileCode size={12} /> Startup &amp; Hardening Scripts ({selectedScriptIds.length}{' '}
                    selected)
                  </div>
                  <div className="relative w-52">
                    <Search
                      size={12}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-subtle"
                    />
                    <input
                      value={scriptQuery}
                      onChange={(e) => setScriptQuery(e.target.value)}
                      placeholder="Filter scripts…"
                      className="w-full h-7 rounded-md border border-border-default bg-surface-1 pl-7 pr-2.5 text-[11px] text-fg focus:outline-none focus:border-accent"
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-border-subtle bg-surface-1/40 max-h-28 overflow-y-auto divide-y divide-border-subtle">
                  {scriptsLoading && scripts.length === 0 ? (
                    <div className="p-3 flex items-center justify-center gap-2 text-xs text-fg-muted">
                      <Spinner size="xs" /> Loading scripts…
                    </div>
                  ) : filteredScripts.length === 0 ? (
                    <div className="p-3 text-center text-xs text-fg-muted">
                      No matching scripts for this OS.
                    </div>
                  ) : (
                    filteredScripts.map((sc) => {
                      const active = selectedScriptIds.includes(sc.id);
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => toggleScriptId(sc.id)}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left transition-colors ${
                            active ? 'bg-accent/10' : 'hover:bg-surface-2/60'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-medium text-fg truncate">{sc.name}</span>
                            {sc.category ? <Badge tone="neutral">{sc.category}</Badge> : null}
                          </div>
                          <span
                            className={`h-4 w-4 rounded border flex items-center justify-center shrink-0 ${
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
              </div>
            </div>
          )}
        </div>
      </div>
    </StudioModal>
  );
}
