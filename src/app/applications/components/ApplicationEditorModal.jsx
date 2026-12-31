'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import { Check, FileCode2, Info, Plus, Save, Terminal, Trash2 } from 'lucide-react';
import { Button, IconButton } from '@infinibay/harbor';
import { StudioModal } from '@/components/common/StudioModal';
import { OsIcon } from '@/components/common/OsIcon';
import { AppIcon } from '@/components/common/AppIcon';
import { createApplication, updateApplication } from '@/state/slices/applications';

export const APP_OS_SPECS = [
  {
    id: 'windows',
    iconOs: 'windows11',
    label: 'Windows',
    ext: 'install.ps1',
    shell: 'PowerShell',
    starter:
      '# Windows silent installation script (PowerShell)\n# Long scripts are automatically staged as a temp .ps1 file by the backend\nwinget install --id Vendor.AppName -e --silent --accept-package-agreements\n',
  },
  {
    id: 'ubuntu',
    iconOs: 'ubuntu',
    label: 'Ubuntu',
    ext: 'install-ubuntu.sh',
    shell: 'Bash',
    starter:
      '#!/usr/bin/env bash\nset -euo pipefail\nsudo apt-get update && sudo apt-get install -y your-package\n',
  },
  {
    id: 'fedora',
    iconOs: 'fedora',
    label: 'Fedora',
    ext: 'install-fedora.sh',
    shell: 'Bash',
    starter:
      '#!/usr/bin/env bash\nset -euo pipefail\nsudo dnf install -y your-package\n',
  },
];

export function isImageIconUrl(icon) {
  return typeof icon === 'string' && /^(https?:\/\/|\/|data:image\/)/i.test(icon.trim());
}

export function normalizeAppOsId(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return '';
  if (s === 'windows' || s.startsWith('windows') || s === 'win' || s === 'win10' || s === 'win11') {
    return 'windows';
  }
  if (s.startsWith('ubuntu')) return 'ubuntu';
  if (s.startsWith('fedora')) return 'fedora';
  return s;
}

export function parseInstallCommand(raw) {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' ? raw : {};
}

export function normalizeAppParameters(raw) {
  if (!raw || typeof raw !== 'object') return [];
  return Object.entries(raw).map(([key, val]) => ({
    id: `${key}-${Math.random().toString(36).slice(2, 8)}`,
    name: key,
    defaultValue:
      typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean'
        ? String(val)
        : val && typeof val === 'object' && 'default' in val
          ? String(val.default ?? '')
          : '',
  }));
}

export function serializeAppParameters(rows) {
  const out = {};
  for (const row of rows || []) {
    const key = (row.name || '').trim();
    if (!key) continue;
    if (!/^[A-Za-z0-9_]+$/.test(key)) {
      throw new Error(
        `Parameter "${key}" can only contain letters, numbers, and underscores.`
      );
    }
    out[key] = row.defaultValue ?? '';
  }
  return out;
}

export function inferAppCategory(app) {
  if (!app) return 'Utilities';
  if (app.category) return app.category;
  const hay = `${app.name || ''} ${app.description || ''}`.toLowerCase();
  if (/code|studio|git|docker|node|python|ide|dev|jetbrains|cursor|postman/.test(hay))
    return 'Development';
  if (/chrome|firefox|edge|brave|browser/.test(hay)) return 'Browser';
  if (/blender|davinci|obs|gimp|inkscape|figma|krita|adobe|3d|video|photo/.test(hay))
    return 'Creative & 3D';
  if (/office|libreoffice|notion|obsidian|pdf|calc|writer|docs/.test(hay))
    return 'Productivity';
  if (/slack|teams|discord|zoom|mail|thunderbird|chat/.test(hay)) return 'Communication';
  if (/steam|game|proton|lutris/.test(hay)) return 'Gaming';
  return 'Utilities';
}

export function ApplicationEditorModal({
  open,
  app,
  onClose,
  onSaved,
  onRequestDelete,
}) {
  const dispatch = useDispatch();
  const isNew = !app;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [oses, setOses] = useState(['windows', 'ubuntu']);
  const [scriptsByOs, setScriptsByOs] = useState({});
  const [activeOsTab, setActiveOsTab] = useState('windows');
  const [params, setParams] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (app) {
      const cmd = parseInstallCommand(app.installCommand);
      const normalizedCmd = {};
      for (const [k, v] of Object.entries(cmd)) {
        const canon = normalizeAppOsId(k);
        if (canon && typeof v === 'string' && !(canon in normalizedCmd)) {
          normalizedCmd[canon] = v;
        }
      }
      const supported = Array.from(
        new Set([
          ...(app.os || []).map(normalizeAppOsId),
          ...Object.keys(normalizedCmd),
        ])
      ).filter((o) => APP_OS_SPECS.some((spec) => spec.id === o));

      const nextOses = supported.length > 0 ? supported : ['windows'];
      const nextScripts = {};
      nextOses.forEach((osId) => {
        const meta = APP_OS_SPECS.find((o) => o.id === osId);
        nextScripts[osId] = typeof normalizedCmd[osId] === 'string' ? normalizedCmd[osId] : meta?.starter || '';
      });

      setName(app.name || '');
      setDescription(app.description || '');
      setOses(nextOses);
      setScriptsByOs(nextScripts);
      setActiveOsTab(nextOses[0]);
      setParams(normalizeAppParameters(app.parameters));
    } else {
      setName('');
      setDescription('');
      setOses(['windows', 'ubuntu']);
      setScriptsByOs({
        windows: APP_OS_SPECS[0].starter,
        ubuntu: APP_OS_SPECS[1].starter,
      });
      setActiveOsTab('windows');
      setParams([]);
    }
  }, [open, app]);

  const toggleOs = (osId) => {
    if (oses.includes(osId)) {
      if (oses.length === 1) return;
      const next = oses.filter((x) => x !== osId);
      setOses(next);
      if (activeOsTab === osId) setActiveOsTab(next[0]);
    } else {
      const next = [...oses, osId];
      setOses(next);
      if (!scriptsByOs[osId]) {
        const meta = APP_OS_SPECS.find((o) => o.id === osId);
        setScriptsByOs((prev) => ({ ...prev, [osId]: meta?.starter ?? '' }));
      }
      setActiveOsTab(osId);
    }
  };

  const activeOsMeta = useMemo(
    () => APP_OS_SPECS.find((o) => o.id === activeOsTab) ?? APP_OS_SPECS[0],
    [activeOsTab]
  );

  const currentCode = scriptsByOs[activeOsTab] ?? activeOsMeta.starter;
  const codeLines = currentCode.split('\n');
  const byteLen = useMemo(() => new Blob([currentCode]).size, [currentCode]);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('Application name is required');
      return;
    }

    const installCommand = {};
    for (const osId of oses) {
      const code = (scriptsByOs[osId] || '').trim();
      if (code) {
        installCommand[osId] = scriptsByOs[osId];
      }
    }

    const enabledWithCode = Object.keys(installCommand);
    if (enabledWithCode.length === 0) {
      toast.error('Provide at least one OS installation script before saving');
      return;
    }

    let parameters = {};
    try {
      parameters = serializeAppParameters(params);
    } catch (err) {
      toast.error(err.message);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim() || `${name.trim()} application package`,
        os: enabledWithCode,
        installCommand,
        parameters,
      };
      if (isNew) {
        await dispatch(createApplication(payload)).unwrap();
        toast.success(`Application "${payload.name}" created`);
      } else {
        await dispatch(updateApplication({ id: app.id, input: payload })).unwrap();
        toast.success(`Application "${payload.name}" updated`);
      }
      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(`Could not save application: ${err?.message || err}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <StudioModal
      open={open}
      onClose={() => !saving && onClose?.()}
      title={isNew ? 'New Application Package' : `Edit Application — ${app?.name}`}
      description="Configure package metadata and independent per-OS installation scripts deployed silently by Infinibay Agent."
      size="lg"
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <div>
            {!isNew && app && onRequestDelete && (
              <Button
                variant="destructive"
                size="sm"
                icon={<Trash2 size={13} />}
                disabled={saving}
                onClick={() => {
                  onClose?.();
                  onRequestDelete(app);
                }}
              >
                Delete Application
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
              {isNew ? 'Create Application' : 'Save Changes'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs pr-1">
        {/* Header with Icon & Core Metadata */}
        <div className="flex items-start gap-3.5">
          <div className="pt-5 shrink-0">
            <AppIcon
              appId={app?.id ?? 'app-custom'}
              name={name || app?.name}
              iconUrl={isImageIconUrl(app?.icon) ? app.icon : undefined}
              size="lg"
            />
          </div>
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                Application Name *
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. JetBrains Rider, Visual Studio Code"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                Description
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short summary shown in the App Catalog and New Desktop wizard"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
          </div>
        </div>

        {/* Supported Operating Systems */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold text-fg-subtle">
            Supported Operating Systems (each OS has its own independent install script below)
          </label>
          <div className="flex flex-wrap gap-2">
            {APP_OS_SPECS.map((o) => {
              const active = oses.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => toggleOs(o.id)}
                  className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-accent bg-accent/15 text-fg'
                      : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg'
                  }`}
                >
                  <OsIcon os={o.iconOs} size={15} />
                  <span>{o.label}</span>
                  <span className="font-mono text-[10px] text-fg-subtle">({o.shell})</span>
                  {active && <Check size={12} className="text-accent" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Per-OS Install Script Tabs + Always-Dark Code Editor */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-md border border-border-default bg-surface-1 p-0.5 gap-0.5">
              {oses.map((osId) => {
                const meta = APP_OS_SPECS.find((o) => o.id === osId) || APP_OS_SPECS[0];
                const active = activeOsTab === osId;
                return (
                  <button
                    key={osId}
                    type="button"
                    onClick={() => setActiveOsTab(osId)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium transition-colors ${
                      active ? 'bg-accent text-white' : 'text-fg-muted hover:text-fg'
                    }`}
                  >
                    <OsIcon os={meta.iconOs} size={14} />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>

            <span className="inline-flex items-center gap-1.5 text-[11px] text-fg-muted font-mono">
              <FileCode2 size={12} className="text-accent" />
              {activeOsMeta.shell} · {byteLen.toLocaleString()} bytes
            </span>
          </div>

          <div
            data-dark-editor="true"
            className="rounded-lg border border-[#1e2636] bg-[#0a0d13] overflow-hidden shadow-md"
          >
            <div className="h-9 px-3.5 border-b border-[#1e2636] bg-[#121621] flex items-center justify-between text-xs font-mono text-[#e2e8f0]">
              <span className="inline-flex items-center gap-2 text-[#e2e8f0]">
                <Terminal size={13} className="text-[#60a5fa]" />
                {activeOsMeta.ext} ({activeOsMeta.shell})
              </span>
              <span className="text-[11px] text-[#94a3b8]">{codeLines.length} lines</span>
            </div>
            <div className="flex font-mono text-[12.5px] leading-6 bg-[#0a0d13]">
              <div className="select-none py-3 px-2.5 text-right text-[#64748b] bg-[#070a0f] border-r border-[#1e2636] min-w-[38px]">
                {codeLines.map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <textarea
                value={currentCode}
                onChange={(e) =>
                  setScriptsByOs((prev) => ({
                    ...prev,
                    [activeOsTab]: e.target.value,
                  }))
                }
                spellCheck={false}
                rows={Math.max(8, Math.min(16, codeLines.length + 2))}
                aria-label={`${activeOsMeta.label} install script`}
                className="flex-1 bg-[#0a0d13] text-[#e2e8f0] caret-[#60a5fa] p-3 focus:outline-none resize-y leading-6"
              />
            </div>
          </div>

          <div className="rounded-md border border-border-subtle bg-surface-1/70 px-3 py-2 flex items-start gap-2 text-[11px] text-fg-muted">
            <Info size={13} className="text-accent shrink-0 mt-0.5" />
            <span>
              <strong className="text-fg">Unlimited script length:</strong> Scripts longer than
              inline command limits are automatically staged by Infinibay into a temporary{' '}
              <code className="font-mono text-fg">.ps1</code> (Windows) or{' '}
              <code className="font-mono text-fg">.sh</code> (Linux) file and executed cleanly
              inside the guest.
            </span>
          </div>
        </div>

        {/* Optional Parameters */}
        <div className="pt-2 border-t border-border-subtle space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-fg-subtle">
              Template Parameters (optional — use <code className="font-mono">{'{{key}}'}</code> in
              scripts)
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              icon={<Plus size={12} />}
              onClick={() =>
                setParams((prev) => [
                  ...prev,
                  { id: crypto.randomUUID(), name: '', defaultValue: '' },
                ])
              }
            >
              Add Parameter
            </Button>
          </div>
          {params.length > 0 && (
            <div className="space-y-2">
              {params.map((p, idx) => (
                <div key={p.id} className="flex items-center gap-2">
                  <input
                    value={p.name}
                    onChange={(e) =>
                      setParams((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row))
                      )
                    }
                    placeholder="param_key"
                    className="w-44 h-8 rounded-md border border-border-default bg-surface-1 px-2.5 font-mono text-xs text-fg focus:outline-none focus:border-accent"
                  />
                  <input
                    value={p.defaultValue}
                    onChange={(e) =>
                      setParams((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, defaultValue: e.target.value } : row
                        )
                      )
                    }
                    placeholder="Default value"
                    className="flex-1 h-8 rounded-md border border-border-default bg-surface-1 px-2.5 text-xs text-fg focus:outline-none focus:border-accent"
                  />
                  <IconButton
                    size="sm"
                    variant="ghost"
                    label="Remove parameter"
                    icon={<Trash2 size={13} />}
                    onClick={() => setParams((prev) => prev.filter((_, i) => i !== idx))}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </StudioModal>
  );
}
