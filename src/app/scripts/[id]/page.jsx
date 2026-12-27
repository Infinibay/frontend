'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Edit,
  Info,
  Lock,
  Play,
  Plus,
  Save,
  Terminal,
  Trash2,
  X as XIcon,
} from 'lucide-react';
import {
  Page,
  Button,
  IconButton,
  Badge,
  Alert,
  Spinner,
  Switch,
  TagInput,
} from '@infinibay/harbor';

import { StudioSelect } from '@/components/common/StudioSelect';
import { StudioModal } from '@/components/common/StudioModal';
import { OsIcon } from '@/components/common/OsIcon';
import {
  useScriptQuery,
  useCreateScriptMutation,
  useUpdateScriptMutation,
  useDeleteScriptMutation,
  useExecuteScriptMutation,
  useScheduleScriptMutation,
} from '@/gql/hooks';
import { fetchVms } from '@/state/slices/vms';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { usePageHeader } from '@/hooks/usePageHeader';
import ScriptInputModal from '@/app/scripts/components/ScriptInputModal';
import { parseScriptError } from '@/utils/parseScriptError';
import {
  ALL_SCRIPT_OSES,
  SCRIPT_CATEGORIES,
  SCRIPT_TYPE_OPTIONS,
  INPUT_TYPE_TONES,
  snapshotForm,
  parseScriptYaml,
  serializeScriptYaml,
  validateScriptForm,
  filterResolvedMetadataErrors,
} from './scriptEditorHelpers';

export default function ScriptEditorPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const scriptId = params.id;
  const isNew = scriptId === 'new';
  const sourceId = isNew ? searchParams.get('from') : null;
  const queryId = sourceId || scriptId;

  const seededRef = useRef(false);
  const pristineRef = useRef(null);
  const dirtyRef = useRef(false);

  const [scriptName, setScriptName] = useState(isNew ? 'Untitled Maintenance Script' : '');
  const [scriptDescription, setScriptDescription] = useState(
    isNew ? 'Describe what this script automates inside the desktop.' : ''
  );
  const [category, setCategory] = useState('Maintenance');
  const [kind, setKind] = useState('maintenance');
  const [safeRisk, setSafeRisk] = useState(true);
  const [scriptTags, setScriptTags] = useState([]);
  const [scriptInputs, setScriptInputs] = useState([]);
  const [compatibleOses, setCompatibleOses] = useState(['windows11', 'ubuntu']);
  const [scriptsByOs, setScriptsByOs] = useState({
    windows11: ALL_SCRIPT_OSES[0].starter,
    ubuntu: ALL_SCRIPT_OSES[2].starter,
  });
  const [activeOsTab, setActiveOsTab] = useState('windows11');
  const [originalYamlData, setOriginalYamlData] = useState(null);

  const [errors, setErrors] = useState([]);
  const [inputModalOpen, setInputModalOpen] = useState(false);
  const [editingInputIndex, setEditingInputIndex] = useState(null);
  const [hydrated, setHydrated] = useState(isNew && !sourceId);
  const [draftToRestore, setDraftToRestore] = useState(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [targetDesktopId, setTargetDesktopId] = useState('');
  const [runningScript, setRunningScript] = useState(false);

  const { data, loading, error, refetch } = useScriptQuery({
    variables: { id: queryId },
    skip: isNew && !sourceId,
  });

  const { data: machines = [] } = useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 2 * 60 * 1000,
    transform: (d) => d?.items || d || [],
  });

  const isSystem = !isNew && !!data?.script?.isSystem;
  const readOnly = isSystem;

  const [createScript, { loading: creating }] = useCreateScriptMutation();
  const [updateScript, { loading: updating }] = useUpdateScriptMutation();
  const [deleteScript, { loading: deleting }] = useDeleteScriptMutation();
  const [executeScript] = useExecuteScriptMutation();
  const [scheduleScript] = useScheduleScriptMutation();

  // Default target desktop for right-side Run panel
  useEffect(() => {
    if (targetDesktopId || !machines.length) return;
    const running = machines.find(
      (m) => String(m.status || '').toLowerCase() === 'running'
    );
    setTargetDesktopId((running || machines[0]).id);
  }, [machines, targetDesktopId]);

  // Seed once from fetched script
  useEffect(() => {
    if (seededRef.current) return;
    if (data?.script?.content) {
      try {
        const loaded = parseScriptYaml(data.script.content, {
          isDuplicate: Boolean(sourceId),
          tags: data.script.tags || [],
          fileName: data.script.fileName || '',
          category: data.script.category || null,
        });

        setOriginalYamlData(loaded.parsed);
        setScriptName(loaded.scriptName);
        setScriptDescription(loaded.scriptDescription);
        setCategory(loaded.category);
        setKind(loaded.kind);
        setSafeRisk(loaded.safeRisk);
        setScriptTags(loaded.scriptTags);
        setScriptInputs(loaded.scriptInputs);
        setCompatibleOses(loaded.compatibleOses);
        setScriptsByOs(loaded.scriptsByOs);
        setActiveOsTab(loaded.compatibleOses[0] || 'windows11');

        seededRef.current = true;
        pristineRef.current = snapshotForm(loaded);
        setHydrated(true);
      } catch (err) {
        toast.error(`Failed to parse script YAML: ${err.message || err}`);
        setScriptName(data.script.name || 'Untitled script');
        setScriptsByOs({ windows11: data.script.content || '' });
        setCompatibleOses(['windows11']);
        setActiveOsTab('windows11');
        seededRef.current = true;
        setHydrated(true);
      }
    } else if (data?.script) {
      const tags = data.script.tags || [];
      setScriptName(data.script.name || 'Untitled script');
      setScriptDescription(data.script.description || '');
      setScriptTags(tags);
      seededRef.current = true;
      pristineRef.current = snapshotForm({
        scriptName: data.script.name || 'Untitled script',
        scriptDescription: data.script.description || '',
        category,
        kind,
        safeRisk,
        scriptTags: tags,
        scriptInputs,
        compatibleOses,
        scriptsByOs,
      });
      setHydrated(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, sourceId]);

  useEffect(() => {
    if (isNew && !sourceId && pristineRef.current === null) {
      pristineRef.current = snapshotForm({
        scriptName,
        scriptDescription,
        category,
        kind,
        safeRisk,
        scriptTags,
        scriptInputs,
        compatibleOses,
        scriptsByOs,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Offer to restore auto-saved draft
  useEffect(() => {
    if (readOnly) return;
    try {
      const raw = localStorage.getItem(`script-draft-v2-${scriptId}`);
      if (raw) setDraftToRestore(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, [scriptId, readOnly]);

  useEffect(() => {
    if (readOnly) return;
    const t = setInterval(() => {
      try {
        localStorage.setItem(
          `script-draft-v2-${scriptId}`,
          JSON.stringify({
            scriptName,
            scriptDescription,
            category,
            kind,
            safeRisk,
            scriptTags,
            scriptInputs,
            compatibleOses,
            scriptsByOs,
          })
        );
      } catch {
        /* ignore */
      }
    }, 30_000);
    return () => clearInterval(t);
  }, [
    readOnly,
    scriptId,
    scriptName,
    scriptDescription,
    category,
    kind,
    safeRisk,
    scriptTags,
    scriptInputs,
    compatibleOses,
    scriptsByOs,
  ]);

  useEffect(() => {
    if (errors.length === 0) return;
    setErrors((prev) =>
      filterResolvedMetadataErrors(prev, { scriptName, compatibleOses, scriptsByOs })
    );
  }, [scriptName, compatibleOses, scriptsByOs, errors.length]);

  const isDirty = useCallback(
    () =>
      pristineRef.current !== null &&
      snapshotForm({
        scriptName,
        scriptDescription,
        category,
        kind,
        safeRisk,
        scriptTags,
        scriptInputs,
        compatibleOses,
        scriptsByOs,
      }) !== pristineRef.current,
    [
      scriptName,
      scriptDescription,
      category,
      kind,
      safeRisk,
      scriptTags,
      scriptInputs,
      compatibleOses,
      scriptsByOs,
    ]
  );

  useEffect(() => {
    dirtyRef.current = !readOnly && isDirty();
  });

  useEffect(() => {
    const beforeUnload = (e) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, []);

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Scripts & Tweaks', href: '/scripts' },
        { label: isNew ? 'New Script' : scriptName || 'Script', isCurrent: true },
      ],
      backButton: { href: '/scripts', label: 'Back to Scripts' },
      actions: [],
    },
    [isNew, scriptName]
  );

  const toggleOs = (osId) => {
    if (readOnly) return;
    if (compatibleOses.includes(osId)) {
      if (compatibleOses.length === 1) return;
      const next = compatibleOses.filter((x) => x !== osId);
      setCompatibleOses(next);
      if (activeOsTab === osId) setActiveOsTab(next[0]);
    } else {
      const next = [...compatibleOses, osId];
      setCompatibleOses(next);
      if (!scriptsByOs[osId]) {
        const meta = ALL_SCRIPT_OSES.find((o) => o.id === osId);
        setScriptsByOs((prev) => ({ ...prev, [osId]: meta?.starter ?? '' }));
      }
      setActiveOsTab(osId);
    }
  };

  const activeOsMeta = useMemo(
    () => ALL_SCRIPT_OSES.find((o) => o.id === activeOsTab) ?? ALL_SCRIPT_OSES[0],
    [activeOsTab]
  );
  const currentCode = scriptsByOs[activeOsTab] ?? activeOsMeta.starter;
  const codeLines = currentCode.split('\n');

  const handleSave = async () => {
    const errs = validateScriptForm({
      scriptName,
      compatibleOses,
      scriptsByOs,
      scriptInputs,
    });
    setErrors(errs);
    if (errs.length > 0) {
      toast.error(errs[0].message);
      return;
    }

    try {
      const yamlContent = serializeScriptYaml({
        originalYamlData,
        scriptName,
        scriptDescription,
        category,
        kind,
        safeRisk,
        scriptInputs,
        compatibleOses,
        scriptsByOs,
        activeOsTab,
      });

      const savedSnapshot = snapshotForm({
        scriptName,
        scriptDescription,
        category,
        kind,
        safeRisk,
        scriptTags,
        scriptInputs,
        compatibleOses,
        scriptsByOs,
      });

      if (isNew) {
        const res = await createScript({
          variables: {
            input: {
              content: yamlContent,
              format: 'YAML',
              name: scriptName.trim(),
              description: scriptDescription.trim(),
              category,
              tags: scriptTags,
            },
          },
        });
        const payload = res?.data?.createScript;
        if (!payload?.success) {
          toast.error(payload?.error || payload?.message || 'Failed to create script');
          return;
        }
        localStorage.removeItem(`script-draft-v2-${scriptId}`);
        pristineRef.current = savedSnapshot;
        dirtyRef.current = false;
        toast.success(`Script "${scriptName.trim()}" created`);
        router.push(payload.script?.id ? `/scripts/${payload.script.id}` : '/scripts');
      } else {
        const res = await updateScript({
          variables: {
            input: {
              id: scriptId,
              name: scriptName.trim(),
              description: scriptDescription.trim(),
              category,
              content: yamlContent,
              tags: scriptTags,
            },
          },
        });
        const payload = res?.data?.updateScript;
        if (!payload?.success) {
          toast.error(payload?.error || payload?.message || 'Failed to update script');
          return;
        }
        localStorage.removeItem(`script-draft-v2-${scriptId}`);
        pristineRef.current = savedSnapshot;
        dirtyRef.current = false;
        toast.success('Script changes saved');
      }
    } catch (err) {
      toast.error(parseScriptError(err, isNew ? 'create' : 'update'));
    }
  };

  const handleDelete = async () => {
    try {
      const res = await deleteScript({
        variables: { id: scriptId, force: true },
      });
      const payload = res?.data?.deleteScript;
      if (payload && payload.success === false) {
        toast.error(payload.error || 'Could not delete script');
        return;
      }
      toast.success(`Deleted "${scriptName}"`);
      dirtyRef.current = false;
      router.push('/scripts');
    } catch (err) {
      toast.error(err?.message || 'Could not delete script');
    }
  };

  const handleRunNow = async () => {
    if (isNew) {
      toast.info('Save this script first before running it on a desktop');
      return;
    }
    if (!targetDesktopId) {
      toast.warning('Select a target desktop first');
      return;
    }
    const vm = machines.find((m) => m.id === targetDesktopId);
    const isRunningReady =
      String(vm?.status || '').toLowerCase() === 'running' &&
      !!vm?.configuration?.setupComplete;

    setRunningScript(true);
    try {
      if (isRunningReady) {
        const res = await executeScript({
          variables: {
            input: {
              scriptId,
              machineId: targetDesktopId,
              inputValues: {},
            },
          },
        });
        const r = res?.data?.executeScript;
        if (r?.success === false) {
          toast.error(r.error || r.message || 'Execution failed');
        } else {
          toast.success(`Executed "${scriptName}" on ${vm?.name || 'desktop'}`);
        }
      } else {
        const res = await scheduleScript({
          variables: {
            input: {
              scriptId,
              machineIds: [targetDesktopId],
              inputValues: {},
              scheduleType: 'IMMEDIATE',
            },
          },
        });
        const r = res?.data?.scheduleScript;
        if (r?.success === false) {
          toast.error(r.error || 'Could not queue script');
        } else {
          toast.success(`Queued "${scriptName}" for ${vm?.name || 'desktop'} (runs on next boot)`);
        }
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to run script');
    } finally {
      setRunningScript(false);
    }
  };

  const handleBack = () => {
    if (!readOnly && isDirty()) {
      setConfirmLeave(true);
      return;
    }
    router.push('/scripts');
  };

  const restoreDraft = () => {
    const d = draftToRestore;
    if (!d) return;
    setScriptName(d.scriptName ?? 'Untitled Script');
    setScriptDescription(d.scriptDescription ?? '');
    setCategory(d.category ?? 'Maintenance');
    setKind(d.kind ?? 'maintenance');
    setSafeRisk(d.safeRisk ?? true);
    setScriptTags(d.scriptTags ?? []);
    setScriptInputs(d.scriptInputs ?? []);
    const osList = d.compatibleOses?.length ? d.compatibleOses : ['windows11'];
    setCompatibleOses(osList);
    setScriptsByOs(d.scriptsByOs ?? {});
    setActiveOsTab(osList[0]);
    setDraftToRestore(null);
    toast.success('Draft restored');
  };

  const discardDraft = () => {
    try {
      localStorage.removeItem(`script-draft-v2-${scriptId}`);
    } catch {
      /* ignore */
    }
    setDraftToRestore(null);
  };

  const handleInputSave = (inputData) => {
    if (editingInputIndex !== null) {
      setScriptInputs((prev) => prev.map((row, idx) => (idx === editingInputIndex ? inputData : row)));
      toast.success('Input updated');
    } else {
      setScriptInputs((prev) => [...prev, inputData]);
      toast.success('Input added');
    }
  };

  if ((!isNew || sourceId) && !seededRef.current && !error && (loading || !data)) {
    return (
      <Page size="xl" gap="lg">
        <div className="studio-card p-10 flex items-center justify-center gap-3 text-sm text-fg-muted">
          <Spinner />
          <span>Loading script…</span>
        </div>
      </Page>
    );
  }

  if ((!isNew || sourceId) && !loading && !seededRef.current && (error || !data?.script)) {
    return (
      <Page size="xl" gap="lg">
        <Alert
          tone="danger"
          title="Couldn't load this script"
          icon={<XIcon size={14} />}
          actions={
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => router.push('/scripts')}>
                Back to Scripts
              </Button>
              <Button size="sm" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          }
        >
          {error
            ? String(error.message || error)
            : 'This script no longer exists or you do not have access to it.'}
        </Alert>
      </Page>
    );
  }

  const desktopOptions = machines.map((m) => {
    const os = m.configuration?.os || m.os || 'windows11';
    const ip = m.networkInfo?.ip || m.ipAddress || '';
    return {
      value: m.id,
      label: m.name,
      subtitle: [os, ip].filter(Boolean).join(' · ') || 'Desktop',
      badge: String(m.status || 'off').toLowerCase(),
      icon: <OsIcon os={os} size={15} />,
    };
  });

  return (
    <Page size="xl" gap="lg">
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-fg-muted hover:text-fg transition-colors"
          >
            <ArrowLeft size={14} /> Back to Scripts
          </button>

          <div className="flex items-center gap-2">
            {readOnly ? (
              <Button
                variant="primary"
                size="sm"
                icon={<Copy size={13} />}
                onClick={() => router.push(`/scripts/new?from=${encodeURIComponent(scriptId)}`)}
              >
                Duplicate to Edit
              </Button>
            ) : (
              <>
                {!isNew && (
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 size={13} />}
                    onClick={() => setConfirmDelete(true)}
                  >
                    Delete
                  </Button>
                )}
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Save size={14} />}
                  onClick={handleSave}
                  loading={creating || updating}
                  disabled={creating || updating || !hydrated}
                >
                  Save Changes
                </Button>
              </>
            )}
          </div>
        </div>

        {readOnly && (
          <Alert tone="warning" title="Built-in system script (read-only)" icon={<Lock size={14} />}>
            This script ships with Infinibay and stays in sync with updates. Click{' '}
            <strong>Duplicate to Edit</strong> to customize your own copy.
          </Alert>
        )}

        {draftToRestore && !readOnly && (
          <Alert
            tone="info"
            title="Unsaved draft found"
            actions={
              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={discardDraft}>
                  Discard
                </Button>
                <Button size="sm" onClick={restoreDraft}>
                  Restore draft
                </Button>
              </div>
            }
          >
            A locally auto-saved draft from a previous session is available.
          </Alert>
        )}

        {errors.length > 0 && (
          <Alert
            tone="danger"
            title={`${errors.length} validation error${errors.length === 1 ? '' : 's'}`}
          >
            <div className="flex flex-col gap-1 text-xs">
              {errors.map((e, i) => (
                <span key={i}>{e.message}</span>
              ))}
            </div>
          </Alert>
        )}

        {/* Main 2-Column Studio: Left Code & Metadata, Right Run Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            {/* Metadata Card */}
            <div className="studio-card p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                  <Code2 size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <input
                    value={scriptName}
                    onChange={(e) => setScriptName(e.target.value)}
                    disabled={readOnly}
                    aria-label="Script name"
                    placeholder="Script name"
                    className="w-full bg-transparent text-xl font-bold text-fg focus:outline-none border-b border-transparent focus:border-accent pb-0.5 disabled:opacity-75"
                  />
                </div>
              </div>

              <textarea
                rows={2}
                value={scriptDescription}
                onChange={(e) => setScriptDescription(e.target.value)}
                disabled={readOnly}
                aria-label="Script description"
                placeholder="Describe what this script automates inside the desktop."
                className="w-full rounded-md border border-border-default bg-surface-1 px-3 py-2 text-xs text-fg focus:outline-none focus:border-accent resize-none disabled:opacity-75"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                    Category
                  </label>
                  <StudioSelect
                    size="sm"
                    value={category}
                    onChange={setCategory}
                    disabled={readOnly}
                    ariaLabel="Script category"
                    options={SCRIPT_CATEGORIES.map((c) => ({ value: c, label: c }))}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                    Type
                  </label>
                  <StudioSelect
                    size="sm"
                    value={kind}
                    onChange={setKind}
                    disabled={readOnly}
                    ariaLabel="Script type"
                    options={SCRIPT_TYPE_OPTIONS}
                  />
                </div>

                <div className="flex items-center justify-between rounded-md border border-border-subtle bg-surface-1 px-3 py-2">
                  <div>
                    <div className="font-semibold text-fg">Safe 1-click</div>
                    <div className="text-[10px] text-fg-subtle">Reversible</div>
                  </div>
                  <Switch
                    checked={safeRisk}
                    disabled={readOnly}
                    onChange={(v) =>
                      setSafeRisk(typeof v === 'boolean' ? v : !!v?.target?.checked)
                    }
                  />
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-fg-subtle">
                  Tags
                </label>
                {readOnly ? (
                  <div className="flex flex-wrap gap-1.5">
                    {scriptTags.length > 0 ? (
                      scriptTags.map((t) => (
                        <Badge key={t} tone="neutral">
                          {t}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-fg-subtle">No tags</span>
                    )}
                  </div>
                ) : (
                  <TagInput
                    value={scriptTags}
                    onChange={(next) => setScriptTags(next.slice(0, 10))}
                    placeholder="Type a tag, press Enter…"
                  />
                )}
              </div>

              {/* Compatible Operating Systems */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-fg-subtle">
                  Compatible Operating Systems (each OS has its own independent script below)
                </div>
                <div className="flex flex-wrap gap-2">
                  {ALL_SCRIPT_OSES.map((o) => {
                    const active = compatibleOses.includes(o.id);
                    return (
                      <button
                        key={o.id}
                        type="button"
                        disabled={readOnly}
                        onClick={() => toggleOs(o.id)}
                        className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                          active
                            ? 'border-accent bg-accent/15 text-fg'
                            : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg'
                        }`}
                      >
                        <OsIcon os={o.id} size={15} />
                        <span>{o.label}</span>
                        {active && <Check size={12} className="text-accent" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Per-OS Script Tabs + Always-Dark Code Editor */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap rounded-md border border-border-default bg-surface-1 p-0.5 gap-0.5 text-xs">
                  {compatibleOses.map((osId) => {
                    const meta = ALL_SCRIPT_OSES.find((o) => o.id === osId) || ALL_SCRIPT_OSES[0];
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
                        <OsIcon os={osId} size={14} />
                        <span>{meta.label}</span>
                        <span
                          className={`font-mono text-[10px] ${
                            active ? 'text-white/80' : 'text-fg-subtle'
                          }`}
                        >
                          ({meta.shell})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                data-dark-editor="true"
                className="rounded-lg border border-[#1e2636] bg-[#0a0d13] overflow-hidden shadow-lg"
              >
                <div className="h-10 px-4 border-b border-[#1e2636] bg-[#121621] flex items-center justify-between text-xs font-mono text-[#e2e8f0]">
                  <span className="inline-flex items-center gap-2 text-[#e2e8f0]">
                    <Terminal size={13} className="text-[#60a5fa]" />
                    {activeOsMeta.ext} ({activeOsMeta.shell})
                  </span>
                  <span className="text-[11px] text-[#94a3b8]">{codeLines.length} lines</span>
                </div>

                <div className="flex font-mono text-[13px] leading-6 bg-[#0a0d13]">
                  <div className="select-none py-4 px-3 text-right text-[#64748b] bg-[#070a0f] border-r border-[#1e2636] min-w-[44px]">
                    {codeLines.map((_, i) => (
                      <div key={i}>{i + 1}</div>
                    ))}
                  </div>
                  <textarea
                    value={currentCode}
                    readOnly={readOnly}
                    onChange={(e) =>
                      setScriptsByOs((prev) => ({
                        ...prev,
                        [activeOsTab]: e.target.value,
                      }))
                    }
                    spellCheck={false}
                    rows={Math.max(12, codeLines.length + 2)}
                    aria-label={`${activeOsMeta.label} script source code`}
                    className="flex-1 bg-[#0a0d13] text-[#e2e8f0] caret-[#60a5fa] p-4 focus:outline-none resize-y leading-6"
                  />
                </div>
              </div>

              <div className="rounded-md border border-border-subtle bg-surface-1/70 px-3.5 py-2.5 flex items-start gap-2 text-[11px] text-fg-muted">
                <Info size={13} className="text-accent shrink-0 mt-0.5" />
                <span>
                  Infinibay automatically runs the matching OS implementation when deploying to a
                  desktop. Long scripts are staged to a temporary{' '}
                  <code className="font-mono text-fg">.ps1</code> or{' '}
                  <code className="font-mono text-fg">.sh</code> file so there is no command-line
                  length cap.
                </span>
              </div>
            </div>

            {/* Runtime Inputs Card */}
            <div className="studio-card p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-fg m-0">Runtime Inputs</h2>
                  <p className="text-xs text-fg-muted mt-0.5 mb-0">
                    Parameters prompted when running this script. Reference with{' '}
                    <code className="font-mono text-fg">{'${{ inputs.name }}'}</code>.
                  </p>
                </div>
                {!readOnly && (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Plus size={13} />}
                    onClick={() => {
                      setEditingInputIndex(null);
                      setInputModalOpen(true);
                    }}
                  >
                    Add Input
                  </Button>
                )}
              </div>

              {scriptInputs.length === 0 ? (
                <div className="rounded-md border border-dashed border-border-subtle bg-surface-1/40 px-4 py-4 text-center text-fg-muted">
                  No runtime inputs defined — this script runs unattended with zero prompts.
                </div>
              ) : (
                <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface-1/40">
                  {scriptInputs.map((inp, idx) => (
                    <div
                      key={`${inp.name}-${idx}`}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-fg">{inp.label || inp.name}</span>
                          <Badge tone="neutral">{inp.name}</Badge>
                          <Badge tone={INPUT_TYPE_TONES[inp.type] || 'neutral'}>{inp.type}</Badge>
                          {inp.required && <Badge tone="danger">Required</Badge>}
                        </div>
                        {inp.description && (
                          <div className="text-[11px] text-fg-muted mt-0.5">{inp.description}</div>
                        )}
                      </div>
                      {!readOnly && (
                        <div className="flex items-center gap-1 shrink-0">
                          <IconButton
                            size="sm"
                            variant="ghost"
                            label="Edit input"
                            icon={<Edit size={13} />}
                            onClick={() => {
                              setEditingInputIndex(idx);
                              setInputModalOpen(true);
                            }}
                          />
                          <IconButton
                            size="sm"
                            variant="ghost"
                            label="Remove input"
                            icon={<Trash2 size={13} />}
                            onClick={() =>
                              setScriptInputs((prev) => prev.filter((_, i) => i !== idx))
                            }
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Side: Run on Desktop Panel */}
          <div className="lg:col-span-4 space-y-4">
            <div className="studio-card p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-fg m-0">Run on Desktop</h2>
                <p className="text-xs text-fg-muted mt-0.5 mb-0">
                  Execute the matching OS script live via Infinibay Agent on any desktop.
                </p>
              </div>

              <StudioSelect
                size="sm"
                value={targetDesktopId}
                onChange={setTargetDesktopId}
                searchable
                ariaLabel="Target desktop"
                placeholder={machines.length ? 'Choose a desktop' : 'No desktops available'}
                options={desktopOptions}
              />

              <Button
                variant="primary"
                size="sm"
                fullWidth
                icon={<Play size={13} />}
                loading={runningScript}
                disabled={runningScript || !targetDesktopId || isNew}
                onClick={handleRunNow}
              >
                {isNew ? 'Save Script First to Run' : 'Run Script Now'}
              </Button>

              <div className="pt-3 border-t border-border-subtle space-y-2 text-xs">
                <div className="flex justify-between items-center gap-2">
                  <span className="text-fg-muted">Active OS Tab</span>
                  <Badge tone="neutral">
                    {activeOsMeta.label} · {activeOsMeta.shell}
                  </Badge>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-fg-muted">Configured OS Scripts</span>
                  <span className="font-mono text-fg font-semibold">{compatibleOses.length}</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-fg-muted">Runtime Inputs</span>
                  <span className="font-mono text-fg font-semibold">{scriptInputs.length}</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span className="text-fg-muted">Audit Logging</span>
                  <span className="text-success font-medium">Enabled</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ScriptInputModal
        open={inputModalOpen}
        onOpenChange={setInputModalOpen}
        input={editingInputIndex !== null ? scriptInputs[editingInputIndex] : null}
        onSave={handleInputSave}
        mode={editingInputIndex !== null ? 'edit' : 'create'}
      />

      <StudioModal
        open={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        title="Discard unsaved changes?"
        description="You have unsaved edits to this script. Leaving now will discard them."
        size="sm"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setConfirmLeave(false)}>
              Keep Editing
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                setConfirmLeave(false);
                dirtyRef.current = false;
                router.push('/scripts');
              }}
            >
              Discard Changes
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">
          Your per-OS script edits have not been saved yet.
        </p>
      </StudioModal>

      <StudioModal
        open={confirmDelete}
        onClose={() => !deleting && setConfirmDelete(false)}
        title={`Delete "${scriptName}"?`}
        description="This permanently removes this script and cancels any active schedules referencing it."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmDelete(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              loading={deleting}
              disabled={deleting}
              onClick={handleDelete}
            >
              Delete Script
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">This action cannot be undone.</p>
      </StudioModal>
    </Page>
  );
}
