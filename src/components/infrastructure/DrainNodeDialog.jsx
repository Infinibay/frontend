'use client';

import { useEffect, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import {
  Alert,
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  Progress,
  ResponsiveStack,
} from '@infinibay/harbor';
import { ArrowRightLeft, CheckCircle2, Wrench, XCircle } from 'lucide-react';
import { DRAIN_NODE_MUTATION, extractHaGraphqlError } from '@/gql/ha';
import { useToast } from '@/hooks/use-toast';

/**
 * Maintenance / Drain host modal (Spec Section 6.2).
 * Supports entering maintenance only OR draining the host via `drainNode`
 * with two-step running-VM confirmation (`needsConfirmation: true`) and live progress.
 */
export function DrainNodeDialog({
  node,
  onClose,
  onMaintenanceOnly,
  maintenanceLoading = false,
  onDrained,
}) {
  const { toast } = useToast();
  const [drainResult, setDrainResult] = useState(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [runningToStop, setRunningToStop] = useState(0);
  const [errorMsg, setErrorMsg] = useState(null);

  const [drainNode, { loading: draining }] = useMutation(DRAIN_NODE_MUTATION);

  useEffect(() => {
    if (!node) return;
    setDrainResult(null);
    setNeedsConfirmation(false);
    setRunningToStop(node.runningMachineCount ?? 0);
    setErrorMsg(null);
  }, [node]);

  const busy = draining || maintenanceLoading;

  const handleClose = () => {
    if (busy) return;
    onClose?.();
  };

  const runDrain = async (stopRunningVms) => {
    if (!node || busy) return;
    setErrorMsg(null);
    try {
      const { data } = await drainNode({
        variables: { id: node.id, stopRunningVms },
      });
      const result = data?.drainNode;
      if (!result) {
        setErrorMsg('The server returned an empty response while draining the node.');
        return;
      }

      if (result.needsConfirmation && !stopRunningVms) {
        setNeedsConfirmation(true);
        setRunningToStop(result.runningCount ?? node.runningMachineCount ?? 0);
        setDrainResult(result);
        return;
      }

      setDrainResult(result);
      setNeedsConfirmation(false);

      if (result.drained) {
        toast({
          variant: 'success',
          title: 'Host drained',
          description: `Node "${node.name}" drained (${result.migrated?.length ?? 0} VM(s) migrated).`,
        });
        onDrained?.();
      } else {
        toast({
          variant: 'warning',
          title: 'Partial drain completed',
          description: `"${node.name}" has ${result.failed?.length ?? 0} VM(s) that could not be migrated.`,
        });
        onDrained?.();
      }
    } catch (err) {
      const msg = extractHaGraphqlError(err, `Failed to drain node "${node.name}".`);
      if (msg) setErrorMsg(msg);
    }
  };

  const totalCount = drainResult?.total ?? node?.machineCount ?? 0;
  const migratedCount = drainResult?.migrated?.length ?? 0;
  const failedCount = drainResult?.failed?.length ?? 0;
  const completedCount = migratedCount + failedCount;
  const progressPct =
    totalCount > 0 && drainResult
      ? Math.round((completedCount / totalCount) * 100)
      : drainResult?.drained
        ? 100
        : 0;

  return (
    <Dialog open={!!node} onClose={handleClose} size="md">
      <DialogTitle>
        <ResponsiveStack direction="row" gap={2} align="center">
          <Wrench size={16} />
          Maintenance / Drain host
        </ResponsiveStack>
      </DialogTitle>
      <DialogDescription>
        {node
          ? `Manage maintenance mode and VM migration for "${node.name}".`
          : 'Node maintenance and drain'}
      </DialogDescription>
      <DialogBody>
        <ResponsiveStack direction="col" gap={3}>
          {!drainResult && !needsConfirmation ? (
            <p className="text-sm text-fg-muted m-0">
              You can enter <strong>maintenance mode</strong> (stops new VM placement without
              touching running VMs) or <strong>drain the host</strong> to migrate all VMs (
              {node?.machineCount ?? 0} total, {node?.runningMachineCount ?? 0} running) to other
              healthy cluster nodes.
            </p>
          ) : null}

          {needsConfirmation ? (
            <Alert tone="warning" title="Confirm powering off running VMs">
              There {runningToStop === 1 ? 'is' : 'are'} <strong>{runningToStop}</strong> running
              VM{runningToStop === 1 ? '' : 's'} on <strong>{node?.name}</strong>. To complete cold
              migration, {runningToStop === 1 ? 'this VM' : 'these VMs'} will be shut down cleanly
              before moving to another node.
            </Alert>
          ) : null}

          {draining ? (
            <div className="rounded-md border border-border-subtle bg-surface-sunken p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs text-fg-muted">
                <span>Draining and migrating VMs off {node?.name}…</span>
                <span className="font-mono">In progress</span>
              </div>
              <Progress indeterminate tone="sky" />
            </div>
          ) : null}

          {drainResult && !draining && !needsConfirmation ? (
            <div className="rounded-md border border-border-subtle bg-surface-sunken p-3 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-fg">
                  Drain summary ({completedCount}/{totalCount} processed)
                </span>
                <Badge tone={drainResult.drained ? 'success' : 'warning'}>
                  {drainResult.drained ? 'Fully drained' : 'Partially drained'}
                </Badge>
              </div>
              <Progress
                value={progressPct}
                tone={drainResult.drained ? 'green' : 'amber'}
              />

              {drainResult.migrated?.length > 0 ? (
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-fg-subtle">Migrated VMs</span>
                  {drainResult.migrated.map((item) => (
                    <div
                      key={item.machineId}
                      className="flex items-center justify-between gap-2 text-xs text-fg"
                    >
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 size={13} className="text-success shrink-0" />
                        {item.name}
                      </span>
                      <span className="font-mono text-fg-muted">
                        {item.targetNodeId ? `→ ${item.targetNodeId}` : 'Migrated'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              {drainResult.failed?.length > 0 ? (
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-danger">Failed VMs</span>
                  {drainResult.failed.map((item) => (
                    <div
                      key={item.machineId}
                      className="flex flex-col gap-0.5 text-xs text-fg"
                    >
                      <span className="flex items-center gap-1.5">
                        <XCircle size={13} className="text-danger shrink-0" />
                        {item.name}
                      </span>
                      {item.reason ? (
                        <span className="text-fg-muted pl-5">{item.reason}</span>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {errorMsg ? (
            <Alert tone="danger" title="Drain failed">
              {errorMsg}
            </Alert>
          ) : null}
        </ResponsiveStack>
      </DialogBody>
      <DialogButtons align="end">
        <Button variant="secondary" onClick={handleClose} disabled={busy}>
          {drainResult && !needsConfirmation ? 'Close' : 'Cancel'}
        </Button>

        {needsConfirmation ? (
          <Button
            variant="destructive"
            loading={draining}
            onClick={() => runDrain(true)}
          >
            <ArrowRightLeft size={14} />
            Power off {runningToStop} VM{runningToStop === 1 ? '' : 's'} and drain host
          </Button>
        ) : !drainResult ? (
          <>
            {!node?.maintenanceMode ? (
              <Button
                variant="secondary"
                loading={maintenanceLoading}
                disabled={draining}
                onClick={async () => {
                  const ok = await onMaintenanceOnly?.(node);
                  if (ok) onClose?.();
                }}
              >
                Maintenance only
              </Button>
            ) : null}
            <Button
              variant="primary"
              loading={draining}
              disabled={maintenanceLoading}
              onClick={() => runDrain(false)}
            >
              <ArrowRightLeft size={14} />
              Drain host
            </Button>
          </>
        ) : null}
      </DialogButtons>
    </Dialog>
  );
}

export default DrainNodeDialog;
