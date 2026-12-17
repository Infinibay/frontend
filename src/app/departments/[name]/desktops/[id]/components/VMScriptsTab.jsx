'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  CodeBlock,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogButtons,
  EmptyState,
  FormField,
  LoadingOverlay,
  Page,
  ResponsiveGrid,
  ResponsiveStack,
  Select,
  Spinner,
  Timeline,
} from '@infinibay/harbor';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Eye,
  FileCode,
  Play,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  useDepartmentScriptsQuery,
  useScriptsQuery,
  useExecuteScriptMutation,
  useScheduleScriptMutation,
  useScriptExecutionsQuery,
  useScriptQuery,
  useVmUsersQuery,
} from '@/gql/hooks';
import { ScriptInputRenderer } from '@/components/ScriptInput/ScriptInputRenderer';
import { getSocketService } from '@/services/socketService';
import { toast } from 'sonner';
import { validateScriptInput } from '@/utils/validateScriptInput';
import { parseScriptError } from '@/utils/parseScriptError';
import {
  getTweakMeta,
  normalizeVmDistro,
  scriptMatchesVmOs,
  TWEAK_PACKS,
} from '@/utils/tweakCatalog';

const statusToTone = (status) => {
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

const StatusIcon = ({ status }) => {
  switch (status) {
    case 'RUNNING':
    case 'PENDING':
      return <Clock size={14} />;
    case 'SUCCESS':
      return <CheckCircle size={14} />;
    case 'FAILED':
    case 'TIMEOUT':
      return <XCircle size={14} />;
    case 'CANCELLED':
      return <AlertCircle size={14} />;
    default:
      return <Clock size={14} />;
  }
};

export default function VMScriptsTab({ vmId, vmStatus, vmSetupComplete, vmOs, departmentId }) {
  const isReady = (vmStatus || '').toLowerCase() === 'running' && !!vmSetupComplete;
  const [selectedScript, setSelectedScript] = useState(null);
  const [selectedTweakIds, setSelectedTweakIds] = useState([]);
  const [batchApplying, setBatchApplying] = useState(false);
  const [inputValues, setInputValues] = useState({});
  const [showExecuteDialog, setShowExecuteDialog] = useState(false);
  const [showLogsDialog, setShowLogsDialog] = useState(false);
  const [selectedExecution, setSelectedExecution] = useState(null);
  const [runAsUser, setRunAsUser] = useState('system');
  const [validationErrors, setValidationErrors] = useState({});

  const {
    data: deptScriptsData,
    loading: deptLoading,
    error: deptError,
    refetch: refetchDeptScripts,
  } = useDepartmentScriptsQuery({
    variables: { departmentId },
    skip: !departmentId,
  });

  const {
    data: allScriptsData,
    loading: allLoading,
    error: allError,
    refetch: refetchAllScripts,
  } = useScriptsQuery();

  const scriptsLoading = deptLoading || allLoading;
  const scriptsError = deptError || allError;
  const refetchScripts = () => {
    if (departmentId) refetchDeptScripts();
    refetchAllScripts();
  };

  const {
    data: executionsData,
    loading: executionsLoading,
    error: executionsError,
    refetch: refetchExecutions,
  } = useScriptExecutionsQuery({
    variables: { machineId: vmId, limit: 50 },
  });

  const { data: scriptData, loading: scriptLoading } = useScriptQuery({
    variables: { id: selectedScript?.id },
    skip: !selectedScript?.id,
  });

  const { data: usersData } = useVmUsersQuery({
    variables: { machineId: vmId },
    skip: !vmId || !isReady,
  });

  const [executeScript, { loading: executing }] = useExecuteScriptMutation();
  const [scheduleScript] = useScheduleScriptMutation();

  useEffect(() => {
    const socketService = getSocketService();
    const unsubscribe = socketService.subscribeToAllResourceEvents(
      'scripts',
      (action, data) => {
        if (data?.data?.machineId === vmId) {
          refetchExecutions();
          switch (action) {
            case 'execution_started':
              toast.info('Tweak / script started');
              break;
            case 'execution_completed':
              if (data.data.status === 'SUCCESS') {
                toast.success('Tweak / script completed successfully');
              } else {
                toast.error('Tweak / script execution failed');
              }
              break;
            case 'execution_cancelled':
              toast.warning('Script execution cancelled');
              break;
          }
        }
      },
      ['execution_started', 'execution_completed', 'execution_cancelled']
    );
    return () => unsubscribe();
  }, [vmId, refetchExecutions]);

  // Merge built-in system tweaks + department-assigned custom scripts, filtered to this VM's OS
  const scripts = useMemo(() => {
    const map = new Map();
    (allScriptsData?.scripts || []).forEach((s) => {
      if (s.isSystem && !getTweakMeta(s).comingSoon) map.set(s.id, s);
    });
    (deptScriptsData?.departmentScripts || []).forEach((s) => {
      if (!getTweakMeta(s).comingSoon) map.set(s.id, s);
    });
    return Array.from(map.values()).filter((s) => scriptMatchesVmOs(s, vmOs));
  }, [allScriptsData, deptScriptsData, vmOs]);

  const vmDistro = normalizeVmDistro(vmOs);
  const starterPack = useMemo(() => {
    const pack = TWEAK_PACKS.find((p) => p.distro === vmDistro);
    if (!pack) return null;
    const matched = scripts.filter((s) => pack.keys.includes(getTweakMeta(s).key));
    return matched.length > 0 ? { ...pack, scripts: matched } : null;
  }, [vmDistro, scripts]);

  const validateInputs = () => {
    const errors = {};
    if (scriptData?.script?.parsedInputs) {
      scriptData.script.parsedInputs.forEach((input) => {
        const value = inputValues[input.name] ?? input.default ?? '';
        const err = validateScriptInput(input, value);
        if (err) errors[input.name] = err;
      });
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  useEffect(() => {
    if (showExecuteDialog && scriptData?.script?.parsedInputs) {
      validateInputs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputValues, showExecuteDialog, scriptData]);

  const openExecute = (script) => {
    setSelectedScript(script);
    setInputValues({});
    setValidationErrors({});
    setRunAsUser('system');
    setShowExecuteDialog(true);
  };

  const runBatchScripts = async (targetScripts) => {
    if (!targetScripts.length) return;
    setBatchApplying(true);
    let ok = 0;
    let failed = 0;
    try {
      for (const script of targetScripts) {
        try {
          if (isReady) {
            const res = await executeScript({
              variables: {
                input: {
                  scriptId: script.id,
                  machineId: vmId,
                  inputValues: {},
                },
              },
            });
            if (res.data?.executeScript?.success === false) {
              failed += 1;
            } else {
              ok += 1;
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
            if (res.data?.scheduleScript?.success === false) {
              failed += 1;
            } else {
              ok += 1;
            }
          }
        } catch {
          failed += 1;
        }
      }
      if (failed === 0) {
        toast.success(
          isReady
            ? `Applied ${ok} tweak${ok === 1 ? '' : 's'} unattended`
            : `Queued ${ok} tweak${ok === 1 ? '' : 's'} — will run automatically when this desktop starts`
        );
        setSelectedTweakIds([]);
      } else if (ok > 0) {
        toast.warning(`${ok} succeeded, ${failed} failed`);
      } else {
        toast.error('Failed to apply selected tweaks');
      }
      refetchExecutions();
    } finally {
      setBatchApplying(false);
    }
  };

  const handleExecute = async () => {
    if (!validateInputs()) {
      toast.error('Please fix validation errors before executing');
      return;
    }
    try {
      if (isReady) {
        const res = await executeScript({
          variables: {
            input: {
              scriptId: selectedScript.id,
              machineId: vmId,
              inputValues,
              runAs: runAsUser,
            },
          },
        });
        const r = res.data?.executeScript;
        if (r && r.success === false) {
          toast.error(r.error || r.message || 'Script execution failed');
          return;
        }
        toast.success('Tweak / script execution started');
      } else {
        const res = await scheduleScript({
          variables: {
            input: {
              scriptId: selectedScript.id,
              machineIds: [vmId],
              inputValues,
              scheduleType: 'IMMEDIATE',
            },
          },
        });
        const r = res.data?.scheduleScript;
        if (r && r.success === false) {
          toast.error(r.error || 'Could not queue script');
          return;
        }
        toast.success('Queued — will run automatically once this desktop is running');
      }
      setShowExecuteDialog(false);
      setInputValues({});
      refetchExecutions();
    } catch (err) {
      toast.error(parseScriptError(err, 'script execution'));
    }
  };

  const toggleSelect = (id) => {
    setSelectedTweakIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const runAsOptions = (usersData?.vmUsers || ['system', 'administrator']).map((u) => ({
    value: u,
    label: u,
  }));

  const executions = executionsData?.scriptExecutions || [];

  const timelineEvents = executions.map((exec) => {
    const who = exec.triggeredBy
      ? `${exec.triggeredBy.firstName} ${exec.triggeredBy.lastName}`
      : 'System';
    return {
      id: exec.id,
      title: (
        <ResponsiveStack direction="row" gap={2} align="center" wrap>
          <span>{getTweakMeta(exec.script).friendlyName}</span>
          <Badge tone={statusToTone(exec.status)}>{exec.status}</Badge>
        </ResponsiveStack>
      ),
      description: (
        <ResponsiveStack direction="row" gap={3} align="center" justify="between">
          <span>
            {who} · {new Date(exec.createdAt).toLocaleString()}
          </span>
          {exec.status === 'SUCCESS' || exec.status === 'FAILED' ? (
            <Button
              size="sm"
              variant="ghost"
              icon={<Eye size={12} />}
              onClick={() => {
                setSelectedExecution(exec);
                setShowLogsDialog(true);
              }}
            >
              Logs
            </Button>
          ) : null}
        </ResponsiveStack>
      ),
      time: new Date(exec.createdAt).toLocaleTimeString(),
      icon: <StatusIcon status={exec.status} />,
      tone: statusToTone(exec.status),
    };
  });

  return (
    <>
      <Page>
        <ResponsiveStack direction="col" gap={5}>
          {!isReady ? (
            <Alert tone="info" title="Desktop is not currently running">
              Any tweak you apply right now will be queued automatically and executed via InfiniService as soon as this desktop starts.
            </Alert>
          ) : null}

          {starterPack ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/35 bg-accent/[0.08] p-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Sparkles size={15} className="text-accent" />
                  <span className="text-sm font-semibold text-fg">
                    1-Click Pack: {starterPack.title}
                  </span>
                  <Badge tone="success">Recommended</Badge>
                </div>
                <p className="text-xs text-fg-muted m-0">{starterPack.description}</p>
              </div>
              <Button
                size="sm"
                variant="primary"
                icon={<Play size={13} />}
                loading={batchApplying}
                onClick={() => runBatchScripts(starterPack.scripts)}
              >
                {isReady
                  ? `Apply pack (${starterPack.scripts.length})`
                  : `Queue pack for next boot (${starterPack.scripts.length})`}
              </Button>
            </div>
          ) : null}

          <Card
            variant="default"
            spotlight={false}
            glow={false}
            leadingIcon={<Sparkles size={18} />}
            leadingIconTone="purple"
            title="Tweaks & scripts for this desktop"
            description={`${scripts.length} compatible ${scripts.length === 1 ? 'option' : 'options'} — runs unattended via InfiniService`}
            footer={
              selectedTweakIds.length > 0 ? (
                <ResponsiveStack direction="row" gap={2} align="center">
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Play size={13} />}
                    loading={batchApplying}
                    onClick={() =>
                      runBatchScripts(scripts.filter((s) => selectedTweakIds.includes(s.id)))
                    }
                  >
                    {isReady
                      ? `Apply ${selectedTweakIds.length} selected`
                      : `Queue ${selectedTweakIds.length} selected`}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedTweakIds([])}
                  >
                    Clear
                  </Button>
                </ResponsiveStack>
              ) : null
            }
          >
            {scriptsLoading && !allScriptsData ? (
              <LoadingOverlay label="Loading tweaks & scripts…" />
            ) : scriptsError && !allScriptsData ? (
              <Alert
                tone="danger"
                icon={<AlertCircle size={14} />}
                title="Could not load scripts"
                actions={
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<RefreshCw size={14} />}
                    onClick={() => refetchScripts()}
                  >
                    Retry
                  </Button>
                }
              >
                {scriptsError.message}
              </Alert>
            ) : scripts.length === 0 ? (
              <EmptyState
                variant="dashed"
                icon={<FileCode size={18} />}
                title="No compatible tweaks or scripts"
                description="Create a custom script in Tweaks & Scripts to run it on this desktop."
              />
            ) : (
              <ResponsiveGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
                {scripts.map((script) => {
                  const meta = getTweakMeta(script);
                  const checked = selectedTweakIds.includes(script.id);
                  const canMultiSelect = !script.hasInputs;
                  return (
                    <div
                      key={script.id}
                      className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition ${
                        checked
                          ? 'border-accent bg-accent/[0.08]'
                          : 'border-white/10 bg-surface-1 hover:border-white/20'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start gap-2.5">
                          {canMultiSelect ? (
                            <button
                              type="button"
                              onClick={() => toggleSelect(script.id)}
                              className="mt-0.5"
                              aria-label={`Select ${meta.friendlyName}`}
                            >
                              <Checkbox checked={checked} onChange={() => {}} />
                            </button>
                          ) : null}
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold text-fg leading-snug">
                              {meta.friendlyName}
                            </div>
                            <p className="text-xs text-fg-muted mt-1 m-0 leading-relaxed">
                              {meta.summary}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {meta.badges.map((b) => (
                            <Badge key={b.label} tone={b.tone}>
                              {b.label}
                            </Badge>
                          ))}
                          {script.hasInputs ? (
                            <Badge tone="info">{script.inputCount} input{script.inputCount === 1 ? '' : 's'}</Badge>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center justify-end pt-2 border-t border-white/5">
                        <Button
                          size="sm"
                          variant="secondary"
                          icon={<Play size={12} />}
                          onClick={() => openExecute(script)}
                        >
                          {isReady ? 'Apply' : 'Queue'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </ResponsiveGrid>
            )}
          </Card>

          <Card
            variant="default"
            spotlight={false}
            glow={false}
            leadingIcon={<Clock size={18} />}
            leadingIconTone="neutral"
            title="Execution history"
          >
            {executionsLoading && !executionsData ? (
              <LoadingOverlay label="Loading history…" />
            ) : executionsError && !executionsData ? (
              <Alert
                tone="danger"
                icon={<AlertCircle size={14} />}
                title="Could not load execution history"
                actions={
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<RefreshCw size={14} />}
                    onClick={() => refetchExecutions()}
                  >
                    Retry
                  </Button>
                }
              >
                {executionsError.message}
              </Alert>
            ) : executions.length === 0 ? (
              <EmptyState
                variant="dashed"
                icon={<Clock size={18} />}
                title="No tweaks or scripts run yet"
                description="Apply any tweak above to see its status and logs here."
              />
            ) : (
              <Timeline events={timelineEvents} />
            )}
          </Card>
        </ResponsiveStack>
      </Page>

      <Dialog
        open={showExecuteDialog}
        onClose={() => setShowExecuteDialog(false)}
        size="lg"
      >
        <DialogTitle>
          {selectedScript ? `Apply: ${getTweakMeta(selectedScript).friendlyName}` : 'Apply tweak'}
        </DialogTitle>
        <DialogDescription>
          {selectedScript ? getTweakMeta(selectedScript).summary : ''}
        </DialogDescription>
        <DialogBody>
          <ResponsiveStack direction="col" gap={4}>
            {scriptLoading ? (
              <ResponsiveStack direction="row" gap={3} align="center" justify="center">
                <Spinner />
                <span>Loading details…</span>
              </ResponsiveStack>
            ) : scriptData?.script?.parsedInputs?.length > 0 ? (
              <ResponsiveStack direction="col" gap={4}>
                {scriptData.script.parsedInputs.map((input) => (
                  <ScriptInputRenderer
                    key={input.name}
                    input={input}
                    value={inputValues[input.name] ?? input.default ?? ''}
                    onChange={(value) =>
                      setInputValues((prev) => ({ ...prev, [input.name]: value }))
                    }
                    error={validationErrors[input.name]}
                  />
                ))}
              </ResponsiveStack>
            ) : (
              <Alert tone="info">
                No extra configuration required — ready to run unattended.
              </Alert>
            )}

            {Object.keys(validationErrors).length > 0 ? (
              <Alert tone="warning">
                Please fix the errors above before applying.
              </Alert>
            ) : null}

            {isReady ? (
              <FormField
                label="Run as"
                helper="Administrator / System runs with elevated privileges automatically."
              >
                <Select
                  value={runAsUser}
                  onChange={setRunAsUser}
                  options={runAsOptions}
                  placeholder="Select user"
                />
              </FormField>
            ) : null}
          </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={() => setShowExecuteDialog(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleExecute}
            loading={executing}
            disabled={
              executing ||
              scriptLoading ||
              Object.keys(validationErrors).length > 0
            }
          >
            {executing ? 'Applying…' : isReady ? 'Apply now' : 'Queue for next boot'}
          </Button>
        </DialogButtons>
      </Dialog>

      <Dialog
        open={showLogsDialog}
        onClose={() => setShowLogsDialog(false)}
        size="lg"
      >
        <DialogTitle>Execution logs</DialogTitle>
        <DialogDescription>{selectedExecution?.script?.name}</DialogDescription>
        <DialogBody>
          <ResponsiveStack direction="col" gap={4}>
            {selectedExecution?.stdout ? (
              <Card
                variant="default"
                spotlight={false}
                glow={false}
                title="Output"
              >
                <CodeBlock lang="bash" code={selectedExecution.stdout} />
              </Card>
            ) : null}
            {selectedExecution?.stderr ? (
              <Card
                variant="default"
                spotlight={false}
                glow={false}
                leadingIcon={<XCircle size={18} />}
                leadingIconTone="rose"
                title="Errors"
              >
                <CodeBlock lang="bash" code={selectedExecution.stderr} />
              </Card>
            ) : null}
            {!selectedExecution?.stdout && !selectedExecution?.stderr ? (
              <EmptyState
                variant="inline"
                icon={<FileCode size={14} />}
                title="No output was logged for this execution."
              />
            ) : null}
          </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="primary" onClick={() => setShowLogsDialog(false)}>
            Close
          </Button>
        </DialogButtons>
      </Dialog>
    </>
  );
}
