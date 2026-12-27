'use client';

import { useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Check,
  FileCode2,
  Info,
  Plus,
  Save,
  Terminal,
  Trash2,
} from 'lucide-react';
import { Page, Button, IconButton } from '@infinibay/harbor';
import { OsIcon } from '@/components/common/OsIcon';
import { AppIcon } from '@/components/common/AppIcon';
import { createApplication } from '@/state/slices/applications';
import { usePageHeader } from '@/hooks/usePageHeader';
import {
  APP_OS_SPECS,
  serializeAppParameters,
} from '../components/ApplicationEditorModal';

export default function NewApplicationPage() {
  const dispatch = useDispatch();
  const router = useRouter();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [oses, setOses] = useState(['windows', 'ubuntu']);
  const [scriptsByOs, setScriptsByOs] = useState({
    windows: APP_OS_SPECS[0].starter,
    ubuntu: APP_OS_SPECS[1].starter,
  });
  const [activeOsTab, setActiveOsTab] = useState('windows');
  const [params, setParams] = useState([]);
  const [saving, setSaving] = useState(false);

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Applications', href: '/applications' },
        { label: 'New Application', isCurrent: true },
      ],
      backButton: { href: '/applications', label: 'Back' },
      actions: [],
    },
    []
  );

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Application name is required');
      return;
    }

    const installCommand = {};
    for (const osId of oses) {
      if ((scriptsByOs[osId] || '').trim()) {
        installCommand[osId] = scriptsByOs[osId];
      }
    }
    const os = Object.keys(installCommand);
    if (os.length === 0) {
      toast.error('Provide at least one OS install script');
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
      const created = await dispatch(
        createApplication({
          name: name.trim(),
          description: description.trim() || `${name.trim()} application package`,
          parameters,
          os,
          installCommand,
        })
      ).unwrap();
      toast.success(`Application "${name.trim()}" created`);
      router.push(created?.id ? `/applications/${created.id}` : '/applications');
    } catch (err) {
      toast.error(`Could not create: ${err?.message || err}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Page size="lg" gap="lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push('/applications')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg-muted hover:text-fg transition-colors"
          >
            <ArrowLeft size={14} /> Back to Applications
          </button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => router.push('/applications')}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              icon={<Save size={14} />}
              loading={saving}
              disabled={saving}
            >
              Create Application
            </Button>
          </div>
        </div>

        <div className="studio-card p-5 space-y-4 text-xs">
          <div className="flex items-start gap-3.5">
            <AppIcon appId="app-custom" name={name} size="lg" />
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                  Application Name *
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. VSCode, Blender, Postman"
                  required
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
                  placeholder="Short blurb shown in the App Catalog"
                  className="w-full h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-fg-subtle">
              Supported Operating Systems (each OS has its own install script below)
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
        </div>

        <div className="studio-card p-5 space-y-3 text-xs">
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
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded font-medium transition-colors ${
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
              <div className="select-none py-3 px-2.5 text-right text-[#64748b] bg-[#070a0f] border-r border-[#1e2636] min-w-[40px]">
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
                rows={Math.max(10, codeLines.length + 2)}
                aria-label={`${activeOsMeta.label} install script`}
                className="flex-1 bg-[#0a0d13] text-[#e2e8f0] caret-[#60a5fa] p-3 focus:outline-none resize-y leading-6"
              />
            </div>
          </div>

          <div className="rounded-md border border-border-subtle bg-surface-1/70 px-3 py-2 flex items-start gap-2 text-[11px] text-fg-muted">
            <Info size={13} className="text-accent shrink-0 mt-0.5" />
            <span>
              <strong className="text-fg">Unlimited script length:</strong> Scripts longer than
              inline command limits are automatically staged into a temporary{' '}
              <code className="font-mono text-fg">.ps1</code> (Windows) or{' '}
              <code className="font-mono text-fg">.sh</code> (Linux) file inside the guest.
            </span>
          </div>
        </div>

        <div className="studio-card p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-fg">
              Template Parameters (optional)
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={<Plus size={13} />}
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
          {params.length === 0 ? (
            <p className="text-fg-muted m-0">
              No parameters configured — installs with zero inputs. Reference parameters in scripts
              with <code className="font-mono text-fg">{'{{param_name}}'}</code>.
            </p>
          ) : (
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
                    className="w-48 h-9 rounded-md border border-border-default bg-surface-1 px-3 font-mono text-xs text-fg focus:outline-none focus:border-accent"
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
                    className="flex-1 h-9 rounded-md border border-border-default bg-surface-1 px-3 text-xs text-fg focus:outline-none focus:border-accent"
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
      </Page>
    </form>
  );
}
