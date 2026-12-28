'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import {
  Alert,
  Badge,
  Button,
  CodeBlock,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  EmptyState,
  FormField,
  Skeleton,
  Spinner,
} from '@infinibay/harbor';
import {
  Eye,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useApplicationsQuery,
  useDepartmentScriptsQuery,
  useExecuteCommandMutation,
  useExecuteScriptMutation,
  useInstallPackageMutation,
  useRemovePackageMutation,
  useScheduleScriptMutation,
  useScriptExecutionsQuery,
  useScriptQuery,
  useScriptsQuery,
  useVmUsersQuery,
} from '@/gql/hooks';
import { AppIcon } from '@/components/common/AppIcon';
import { StudioSelect } from '@/components/common/StudioSelect';
import { ScriptInputRenderer } from '@/components/ScriptInput/ScriptInputRenderer';
import { getSocketService } from '@/services/socketService';
import { validateScriptInput } from '@/utils/validateScriptInput';
import { parseScriptError } from '@/utils/parseScriptError';
import { getTweakMeta, scriptMatchesVmOs } from '@/utils/tweakCatalog';
import { extractGqlError } from '../utils/gqlErrors';

const VM_APP_INVENTORY_QUERY = gql`
  query GetVmApplicationInventoryStudio($vmId: ID!) {
    getVMApplicationInventory(vmId: $vmId) {
      success
      error
      totalCount
      applications {
        name
        version
        publisher
        sizeInMB
      }
    }
  }
`;

function appMatchesVmOs(app, vmOs) {
  const osList = Array.isArray(app?.os) ? app.os : [];
  if (osList.length === 0) return true;
  const target = String(vmOs || '').toLowerCase();
  if (!target) return true;
  return osList.some((o) => {
    const val = String(o || '').toLowerCase();
    if (target.includes('win')) return val.includes('win');
    if (target.includes('ubuntu')) return val.includes('ubuntu') || val.includes('linux');
    if (target.includes('fedora')) return val.includes('fedora') || val.includes('linux');
    return val === target;
  });
}

function inferAppCategory(app) {
  const explicit = app?.parameters?.category;
  if (explicit) return explicit;
  const text = `${app?.name || ''} ${app?.description || ''}`.toLowerCase();
  if (/code|studio|git|docker|node|python|dev|ide|terminal/.test(text)) return 'Development';
  if (/chrome|firefox|brave|edge|browser/.test(text)) return 'Browser';
  if (/blender|figma|gimp|davinci|obs|inkscape|design|3d|video/.test(text)) return 'Creative';
  if (/office|slack|zoom|teams|notion|obsidian|mail/.test(text)) return 'Productivity';
  if (/steam|game|proton/.test(text)) return 'Gaming';
  return 'Utilities';
}

function interpolateAppParams(cmd, parameters) {
  if (!cmd || !Array.isArray(parameters) || parameters.length === 0) return cmd;
  let result = cmd;
  for (const param of parameters) {
    const name = param?.name;
    if (!name) continue;
    const val = param?.defaultValue ?? param?.value ?? '';
    result = result.replace(new RegExp(`\\{\\{\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\}\\}`, 'g'), String(val));
  }
  return result;
}

function pickInstallCommand(app, vmOs) {
  const cmdMap = app?.installCommand;
  if (!cmdMap || typeof cmdMap !== 'object') return null;
  const target = String(vmOs || '').toLowerCase();
  const keys = Object.keys(cmdMap);
  let raw = null;
  if (target.includes('win')) {
    const k = keys.find((x) => x.toLowerCase().includes('win'));
    if (k && cmdMap[k]) raw = cmdMap[k];
  } else if (target.includes('ubuntu')) {
    const k = keys.find((x) => x.toLowerCase().includes('ubuntu') || x.toLowerCase().includes('linux'));
    if (k && cmdMap[k]) raw = cmdMap[k];
  } else if (target.includes('fedora')) {
    const k = keys.find((x) => x.toLowerCase().includes('fedora') || x.toLowerCase().includes('linux'));
    if (k && cmdMap[k]) raw = cmdMap[k];
  }
  if (!raw) raw = cmdMap[keys[0]] || null;
  return raw ? interpolateAppParams(raw, app?.parameters) : null;
}

const execStatusTone = (status) => {
  switch (status) {
    case 'SUCCESS':
      return 'success';
    case 'FAILED':
    case 'TIMEOUT':
      return 'danger';
    case 'RUNNING':
    case 'PENDING':
      return 'info';
    case 'CANCELLED':
      return 'warning';
    default:
      return 'neutral';
  }
};

export function DesktopAppsTweaksSection({
  vmId,
  vmName,
  vmOs,
  vmStatus,
  vmSetupComplete,
  departmentId,
  onInstalledCountChange,
}) {
  const router = useRouter();
  const isRunning = String(vmStatus || '').toLowerCase() === 'running';
  const isReady = isRunning && Boolean(vmSetupComplete);

  const [installedAppQuery, setInstalledAppQuery] = useState('');
  const [installedAppCategory, setInstalledAppCategory] = useState('all');
  const [catalogAppQuery, setCatalogAppQuery] = useState('');
  const [catalogAppCategory, setCatalogAppCategory] = useState('all');
  const [tweakQuery, setTweakQuery] = useState('');
  const [tweakCategory, setTweakCategory] = useState('all');

  const [busyAppKey, setBusyAppKey] = useState(null);
  const [selectedScript, setSelectedScript] = useState(null);
  const [executeOpen, setExecuteOpen] = useState(false);
  const [inputValues, setInputValues] = useState({});
  const [validationErrors, setValidationErrors] = useState({});
  const [runAsUser, setRunAsUser] = useState('system');
  const [selectedExecution, setSelectedExecution] = useState(null);

  // Real Queries: Installed Apps, Catalog Apps, Scripts, Execution History
  const inventoryQ = useQuery(VM_APP_INVENTORY_QUERY, {
    variables: { vmId },
    skip: !vmId || !isReady,
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'all',
  });

  const catalogQ = useApplicationsQuery({
    fetchPolicy: 'cache-and-network',
  });

  const deptScriptsQ = useDepartmentScriptsQuery({
    variables: { departmentId },
    skip: !departmentId,
  });

  const allScriptsQ = useScriptsQuery();

  const executionsQ = useScriptExecutionsQuery({
    variables: { machineId: vmId, limit: 20 },
    skip: !vmId,
  });

  const scriptDetailQ = useScriptQuery({
    variables: { id: selectedScript?.id },
    skip: !selectedScript?.id || !executeOpen,
  });

  const vmUsersQ = useVmUsersQuery({
    variables: { machineId: vmId },
    skip: !vmId || !isReady,
  });

  const [installPackage] = useInstallPackageMutation();
  const [removePackage] = useRemovePackageMutation();
  const [executeCommand] = useExecuteCommandMutation();
  const [executeScript, { loading: executingScript }] = useExecuteScriptMutation();
  const [scheduleScript, { loading: schedulingScript }] = useScheduleScriptMutation();

  // Live script execution updates via Socket.IO
  useEffect(() => {
    if (!vmId) return undefined;
    const socketService = getSocketService();
    const unsub = socketService.subscribeToAllResourceEvents(
      'scripts',
      (action, evt) => {
        if (evt?.data?.machineId !== vmId) return;
        executionsQ.refetch().catch(() => {});
        if (action === 'execution_completed') {
          if (evt.data.status === 'SUCCESS') {
            toast.success('Script completed successfully');
          } else {
            toast.error('Script execution failed');
          }
        }
      },
      ['execution_started', 'execution_completed', 'execution_cancelled'],
    );
    return () => unsub?.();
  }, [vmId]); // eslint-disable-line react-hooks/exhaustive-deps

  const rawInstalled = useMemo(
    () => inventoryQ.data?.getVMApplicationInventory?.applications || [],
    [inventoryQ.data],
  );

  useEffect(() => {
    if (inventoryQ.data?.getVMApplicationInventory?.success) {
      onInstalledCountChange?.(rawInstalled.length);
    }
  }, [inventoryQ.data, rawInstalled.length, onInstalledCountChange]);

  const installedNamesLower = useMemo(
    () => new Set(rawInstalled.map((a) => String(a.name || '').toLowerCase())),
    [rawInstalled],
  );

  const installedWithMeta = useMemo(
    () =>
      rawInstalled.map((a) => ({
        ...a,
        category: inferAppCategory({ name: a.name, description: a.publisher }),
      })),
    [rawInstalled],
  );

  const installedCategories = useMemo(
    () => Array.from(new Set(installedWithMeta.map((a) => a.category))).sort(),
    [installedWithMeta],
  );

  const filteredInstalled = useMemo(() => {
    const q = installedAppQuery.trim().toLowerCase();
    return installedWithMeta.filter((a) => {
      if (installedAppCategory !== 'all' && a.category !== installedAppCategory) return false;
      if (
        q &&
        !String(a.name || '').toLowerCase().includes(q) &&
        !String(a.publisher || '').toLowerCase().includes(q) &&
        !a.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [installedWithMeta, installedAppQuery, installedAppCategory]);

  const compatibleCatalog = useMemo(() => {
    const list = catalogQ.data?.applications || [];
    return list
      .filter((a) => appMatchesVmOs(a, vmOs))
      .filter((a) => !installedNamesLower.has(String(a.name || '').toLowerCase()))
      .map((a) => ({
        ...a,
        category: inferAppCategory(a),
      }));
  }, [catalogQ.data, vmOs, installedNamesLower]);

  const catalogCategories = useMemo(
    () => Array.from(new Set(compatibleCatalog.map((a) => a.category))).sort(),
    [compatibleCatalog],
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogAppQuery.trim().toLowerCase();
    return compatibleCatalog.filter((a) => {
      if (catalogAppCategory !== 'all' && a.category !== catalogAppCategory) return false;
      if (
        q &&
        !String(a.name || '').toLowerCase().includes(q) &&
        !String(a.description || '').toLowerCase().includes(q) &&
        !a.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [compatibleCatalog, catalogAppQuery, catalogAppCategory]);

  // Compatible scripts/tweaks
  const compatibleScripts = useMemo(() => {
    const map = new Map();
    (allScriptsQ.data?.scripts || []).forEach((s) => {
      if (s.isSystem && !getTweakMeta(s).comingSoon) map.set(s.id, s);
    });
    (deptScriptsQ.data?.departmentScripts || []).forEach((s) => {
      if (!getTweakMeta(s).comingSoon) map.set(s.id, s);
    });
    return Array.from(map.values())
      .filter((s) => scriptMatchesVmOs(s, vmOs))
      .map((s) => {
        const meta = getTweakMeta(s);
        return {
          ...s,
          friendlyName: meta.friendlyName || s.name,
          summary: meta.summary || s.description || '',
          displayCategory: s.category || meta.category || 'Maintenance',
        };
      });
  }, [allScriptsQ.data, deptScriptsQ.data, vmOs]);

  const tweakCategories = useMemo(
    () => Array.from(new Set(compatibleScripts.map((t) => t.displayCategory))).sort(),
    [compatibleScripts],
  );

  const filteredTweaks = useMemo(() => {
    const q = tweakQuery.trim().toLowerCase();
    return compatibleScripts.filter((t) => {
      if (tweakCategory !== 'all' && t.displayCategory !== tweakCategory) return false;
      if (
        q &&
        !t.friendlyName.toLowerCase().includes(q) &&
        !t.summary.toLowerCase().includes(q) &&
        !t.displayCategory.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [compatibleScripts, tweakCategory, tweakQuery]);

  const handleInstallCatalogApp = async (app) => {
    if (!isReady) {
      toast.warning(`Start ${vmName || 'this desktop'} first to install applications.`);
      return;
    }
    setBusyAppKey(`install-${app.id}`);
    try {
      const cmd = pickInstallCommand(app, vmOs);
      if (cmd && typeof cmd === 'string' && cmd.trim()) {
        const { data } = await executeCommand({
          variables: { id: vmId, command: cmd },
        });
        const res = data?.executeCommand;
        if (res && res.success === false) {
          throw new Error(res.message || `Failed to install ${app.name}`);
        }
      } else {
        const { data } = await installPackage({
          variables: { machineId: vmId, packageName: app.name },
        });
        const res = data?.installPackage;
        if (res && res.success === false) {
          throw new Error(res.error || res.stderr || `Failed to install ${app.name}`);
        }
      }
      toast.success(`Installed ${app.name} on ${vmName || 'desktop'}`);
      inventoryQ.refetch().catch(() => {});
    } catch (err) {
      const msg = extractGqlError(err, `Could not install ${app.name}.`);
      if (msg) toast.error('Install failed', { description: msg });
    } finally {
      setBusyAppKey(null);
    }
  };

  const handleRemoveInstalledApp = async (app) => {
    if (!isReady) return;
    setBusyAppKey(`remove-${app.name}`);
    try {
      const { data } = await removePackage({
        variables: { machineId: vmId, packageName: app.name },
      });
      const res = data?.removePackage;
      if (res && res.success === false) {
        throw new Error(res.error || res.stderr || `Could not remove ${app.name}`);
      }
      toast.success(`Removed ${app.name}`);
      inventoryQ.refetch().catch(() => {});
    } catch (err) {
      const msg = extractGqlError(err, `Could not remove ${app.name}.`);
      if (msg) toast.error('Removal failed', { description: msg });
    } finally {
      setBusyAppKey(null);
    }
  };

  const openRunScript = (script) => {
    setSelectedScript(script);
    setInputValues({});
    setValidationErrors({});
    setRunAsUser('system');
    setExecuteOpen(true);
  };

  const handleConfirmRunScript = async () => {
    if (!selectedScript) return;
    const parsedInputs = scriptDetailQ.data?.script?.parsedInputs || [];
    const errs = {};
    parsedInputs.forEach((inp) => {
      const val = inputValues[inp.name] ?? inp.default ?? '';
      const err = validateScriptInput(inp, val);
      if (err) errs[inp.name] = err;
    });
    setValidationErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error('Please fix the highlighted script parameters.');
      return;
    }

    try {
      if (isReady) {
        const { data } = await executeScript({
          variables: {
            input: {
              scriptId: selectedScript.id,
              machineId: vmId,
              inputValues,
              runAs: runAsUser,
            },
          },
        });
        const r = data?.executeScript;
        if (r && r.success === false) {
          toast.error(r.error || r.message || 'Script execution failed');
          return;
        }
        toast.success(`Running "${selectedScript.friendlyName}" on ${vmName || 'desktop'}`);
      } else {
        const { data } = await scheduleScript({
          variables: {
            input: {
              scriptId: selectedScript.id,
              machineIds: [vmId],
              inputValues,
              scheduleType: 'IMMEDIATE',
            },
          },
        });
        const r = data?.scheduleScript;
        if (r && r.success === false) {
          toast.error(r.error || 'Could not queue script');
          return;
        }
        toast.success('Queued — will run automatically on next desktop start');
      }
      setExecuteOpen(false);
      executionsQ.refetch().catch(() => {});
    } catch (err) {
      toast.error(parseScriptError(err, 'script execution'));
    }
  };

  const runAsOptions = useMemo(
    () =>
      (vmUsersQ.data?.vmUsers || ['system', 'administrator']).map((u) => ({
        value: u,
        label: u,
      })),
    [vmUsersQ.data],
  );

  const executions = executionsQ.data?.scriptExecutions || [];

  return (
    <div className="space-y-5">
      {/* Side-by-Side Installed Apps & App Catalog */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Installed Apps */}
        <div className="studio-card p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-fg">
              Installed Apps {isReady ? `(${rawInstalled.length})` : ''}
            </h2>
            <div className="flex items-center gap-2">
              {installedCategories.length > 1 && (
                <StudioSelect
                  size="sm"
                  value={installedAppCategory}
                  onChange={setInstalledAppCategory}
                  ariaLabel="Filter installed apps by category"
                  className="w-36"
                  options={[
                    { value: 'all', label: 'All categories' },
                    ...installedCategories.map((c) => ({ value: c, label: c })),
                  ]}
                />
              )}
              {isReady && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<RefreshCw size={12} />}
                  loading={inventoryQ.loading}
                  onClick={() => inventoryQ.refetch()}
                  aria-label="Refresh installed apps"
                />
              )}
            </div>
          </div>

          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <input
              value={installedAppQuery}
              onChange={(e) => setInstalledAppQuery(e.target.value)}
              placeholder="Search installed apps…"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-8 pr-3 text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>

          <div className="divide-y divide-border-subtle max-h-[320px] overflow-y-auto pr-1">
            {!isReady ? (
              <div className="py-10 text-center text-xs text-fg-muted">
                Start {vmName || 'this desktop'} to inspect live installed applications.
              </div>
            ) : inventoryQ.loading && !inventoryQ.data ? (
              <div className="space-y-2 py-2">
                <Skeleton width="100%" height={44} />
                <Skeleton width="100%" height={44} />
                <Skeleton width="100%" height={44} />
              </div>
            ) : filteredInstalled.length === 0 ? (
              <div className="py-10 text-center text-xs text-fg-muted">
                {rawInstalled.length === 0
                  ? 'No installed applications reported by Infinibay Agent yet.'
                  : 'No installed apps match your search.'}
              </div>
            ) : (
              filteredInstalled.map((a, idx) => {
                const isRemoving = busyAppKey === `remove-${a.name}`;
                return (
                  <div
                    key={`${a.name}-${a.version || idx}`}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AppIcon name={a.name} category={a.category} size="md" />
                      <div className="min-w-0">
                        <div className="font-semibold text-fg truncate">{a.name}</div>
                        <div className="text-fg-muted truncate">
                          {a.version ? `v${a.version}` : 'Installed'}
                          {a.publisher ? ` · ${a.publisher}` : ` · ${a.category}`}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={isRemoving}
                      disabled={Boolean(busyAppKey)}
                      icon={<Trash2 size={12} />}
                      onClick={() => handleRemoveInstalledApp(a)}
                    >
                      Remove
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Install from Catalog */}
        <div className="studio-card p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-fg">
              Install from Catalog ({compatibleCatalog.length})
            </h2>
            <StudioSelect
              size="sm"
              value={catalogAppCategory}
              onChange={setCatalogAppCategory}
              ariaLabel="Filter catalog apps by category"
              className="w-36"
              options={[
                { value: 'all', label: 'All categories' },
                ...catalogCategories.map((c) => ({ value: c, label: c })),
              ]}
            />
          </div>

          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <input
              value={catalogAppQuery}
              onChange={(e) => setCatalogAppQuery(e.target.value)}
              placeholder="Search catalog to install…"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-8 pr-3 text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>

          <div className="divide-y divide-border-subtle max-h-[320px] overflow-y-auto pr-1">
            {catalogQ.loading && !catalogQ.data ? (
              <div className="space-y-2 py-2">
                <Skeleton width="100%" height={44} />
                <Skeleton width="100%" height={44} />
                <Skeleton width="100%" height={44} />
              </div>
            ) : filteredCatalog.length === 0 ? (
              <div className="py-10 text-center text-xs text-fg-muted">
                No catalog apps match your filter.
              </div>
            ) : (
              filteredCatalog.map((a) => {
                const isInstallingApp = busyAppKey === `install-${a.id}`;
                return (
                  <div
                    key={a.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AppIcon
                        appId={a.id}
                        name={a.name}
                        category={a.category}
                        iconUrl={a.icon}
                        size="md"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-fg truncate">{a.name}</div>
                        <div className="text-fg-muted truncate">
                          {a.category}
                          {a.description ? ` · ${a.description}` : ''}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={isInstallingApp}
                      disabled={!isReady || Boolean(busyAppKey)}
                      icon={<Plus size={12} />}
                      onClick={() => handleInstallCatalogApp(a)}
                    >
                      Install
                    </Button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Scalable Scripts & Tweaks Runner */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-fg">
              Run Scripts &amp; Tweaks ({compatibleScripts.length} compatible)
            </h2>
            <p className="text-xs text-fg-muted mt-0.5">
              Search built-in optimizations and custom scripts created in your Scripts library.
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => router.push('/scripts')}>
            Manage Scripts Library →
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle" />
            <input
              value={tweakQuery}
              onChange={(e) => setTweakQuery(e.target.value)}
              placeholder="Search scripts or tweaks…"
              className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-8 pr-3 text-xs text-fg focus:outline-none focus:border-accent"
            />
          </div>
          <StudioSelect
            size="sm"
            value={tweakCategory}
            onChange={setTweakCategory}
            ariaLabel="Filter scripts by category"
            className="w-44"
            options={[
              { value: 'all', label: 'All categories' },
              ...tweakCategories.map((c) => ({ value: c, label: c })),
            ]}
          />
        </div>

        <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface-1/40 max-h-[300px] overflow-y-auto">
          {allScriptsQ.loading && !allScriptsQ.data ? (
            <div className="p-4 space-y-2">
              <Skeleton width="100%" height={40} />
              <Skeleton width="100%" height={40} />
            </div>
          ) : filteredTweaks.length === 0 ? (
            <div className="py-8 text-center text-xs text-fg-muted">
              No scripts match your search.
            </div>
          ) : (
            filteredTweaks.map((tw) => (
              <div
                key={tw.id}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-accent/5 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => router.push(`/scripts/${tw.id}`)}
                      className="text-xs font-bold text-fg hover:text-accent text-left truncate"
                    >
                      {tw.friendlyName}
                    </button>
                    <Badge tone="neutral">{tw.displayCategory}</Badge>
                    {tw.hasInputs && (
                      <Badge tone="info">
                        {tw.inputCount} input{tw.inputCount === 1 ? '' : 's'}
                      </Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-fg-muted mt-0.5 truncate m-0">
                    {tw.summary}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push(`/scripts/${tw.id}`)}
                  >
                    Inspect
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Play size={12} />}
                    onClick={() => openRunScript(tw)}
                  >
                    {isReady ? 'Run' : 'Queue'}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Recent Script Executions */}
        {executions.length > 0 && (
          <div className="pt-3 border-t border-border-subtle space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
              Recent Executions ({executions.length})
            </div>
            <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface-1/40 max-h-[200px] overflow-y-auto text-xs">
              {executions.slice(0, 10).map((exec) => (
                <div key={exec.id} className="px-3.5 py-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge tone={execStatusTone(exec.status)}>{exec.status}</Badge>
                    <span className="font-medium text-fg truncate">
                      {getTweakMeta(exec.script).friendlyName}
                    </span>
                    <span className="text-[11px] text-fg-subtle shrink-0">
                      {new Date(exec.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {(exec.stdout || exec.stderr) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Eye size={12} />}
                      onClick={() => setSelectedExecution(exec)}
                    >
                      Logs
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Execute Script Dialog */}
      <Dialog open={executeOpen} onClose={() => setExecuteOpen(false)} size="md">
        <DialogTitle>
          {selectedScript ? `Run: ${selectedScript.friendlyName}` : 'Run script'}
        </DialogTitle>
        <DialogDescription>{selectedScript?.summary || ''}</DialogDescription>
        <DialogBody>
          <div className="space-y-4">
            {scriptDetailQ.loading ? (
              <div className="flex items-center justify-center gap-2 py-6 text-xs text-fg-muted">
                <Spinner size="sm" /> Loading parameters…
              </div>
            ) : scriptDetailQ.data?.script?.parsedInputs?.length > 0 ? (
              <div className="space-y-3">
                {scriptDetailQ.data.script.parsedInputs.map((inp) => (
                  <ScriptInputRenderer
                    key={inp.name}
                    input={inp}
                    value={inputValues[inp.name] ?? inp.default ?? ''}
                    onChange={(val) =>
                      setInputValues((prev) => ({ ...prev, [inp.name]: val }))
                    }
                    error={validationErrors[inp.name]}
                  />
                ))}
              </div>
            ) : (
              <Alert tone="info">
                No extra parameters required — ready to {isReady ? 'execute now' : 'queue for next boot'}.
              </Alert>
            )}

            {isReady && (
              <FormField label="Run as" helper="System runs with elevated privileges automatically.">
                <StudioSelect
                  value={runAsUser}
                  onChange={setRunAsUser}
                  options={runAsOptions}
                  ariaLabel="Run script as user"
                />
              </FormField>
            )}
          </div>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" size="sm" onClick={() => setExecuteOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={executingScript || schedulingScript}
            disabled={scriptDetailQ.loading}
            icon={<Play size={13} />}
            onClick={handleConfirmRunScript}
          >
            {isReady ? 'Run now' : 'Queue for next boot'}
          </Button>
        </DialogButtons>
      </Dialog>

      {/* Script Execution Output Dialog */}
      <Dialog open={!!selectedExecution} onClose={() => setSelectedExecution(null)} size="lg">
        <DialogTitle>Execution Output</DialogTitle>
        <DialogDescription>{selectedExecution?.script?.name}</DialogDescription>
        <DialogBody>
          <div className="space-y-3">
            {selectedExecution?.stdout && (
              <div>
                <div className="text-xs font-semibold text-fg mb-1.5">Standard Output</div>
                <CodeBlock lang="bash" code={selectedExecution.stdout} />
              </div>
            )}
            {selectedExecution?.stderr && (
              <div>
                <div className="text-xs font-semibold text-danger mb-1.5">Errors</div>
                <CodeBlock lang="bash" code={selectedExecution.stderr} />
              </div>
            )}
            {!selectedExecution?.stdout && !selectedExecution?.stderr && (
              <EmptyState title="No output recorded" />
            )}
          </div>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="primary" size="sm" onClick={() => setSelectedExecution(null)}>
            Close
          </Button>
        </DialogButtons>
      </Dialog>
    </div>
  );
}

export default DesktopAppsTweaksSection;
