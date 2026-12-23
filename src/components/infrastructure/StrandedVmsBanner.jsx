'use client';

import { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  ResponsiveStack,
} from '@infinibay/harbor';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import {
  CONFIRM_HOST_DOWN_AND_RECOVER_VMS_MUTATION,
  extractHaGraphqlError,
} from '@/gql/ha';
import { useToast } from '@/hooks/use-toast';

/**
 * Stranded VMs / Degraded Mode Banner (Spec Section 6.2).
 * Shown when an unfenced node goes offline and leaves VMs stranded to prevent
 * QCOW2 split-brain corruption. Requires explicit destructive confirmation.
 */
export function StrandedVmsBanner({ nodes = [], totalStranded = 0, canEdit = false, onRecovered }) {
  const { toast } = useToast();
  const strandedNodes = nodes.filter(
    (n) => (n.strandedMachineCount ?? 0) > 0 || (n.strandedMachines?.length ?? 0) > 0
  );

  const [confirmNode, setConfirmNode] = useState(null);
  const [hostConfirmedOff, setHostConfirmedOff] = useState(false);

  const [confirmHostDown, { loading: recovering }] = useMutation(
    CONFIRM_HOST_DOWN_AND_RECOVER_VMS_MUTATION
  );

  if (strandedNodes.length === 0 && totalStranded <= 0) {
    return null;
  }

  const totalCount =
    totalStranded > 0
      ? totalStranded
      : strandedNodes.reduce(
          (acc, n) => acc + (n.strandedMachineCount || n.strandedMachines?.length || 0),
          0
        );

  const closeDialog = () => {
    if (recovering) return;
    setConfirmNode(null);
    setHostConfirmedOff(false);
  };

  const handleConfirmRecovery = async () => {
    if (!confirmNode || !hostConfirmedOff || recovering) return;

    try {
      const { data } = await confirmHostDown({
        variables: { nodeId: confirmNode.id },
      });
      const result = data?.confirmHostDownAndRecoverVms;
      if (!result) {
        toast({
          variant: 'error',
          title: 'Recovery failed',
          description: 'The server returned an empty response while recovering stranded VMs.',
        });
        return;
      }

      if (!result.success && (result.recoveredCount ?? 0) === 0) {
        const firstErr = result.errors?.[0] || 'Could not recover VMs from this node.';
        toast({ variant: 'error', title: 'Recovery failed', description: firstErr });
        return;
      }

      if ((result.failedCount ?? 0) > 0) {
        toast({
          variant: 'warning',
          title: 'Partial recovery completed',
          description: `Started ${result.recoveredCount} VM(s) on another node, but ${result.failedCount} failed: ${result.errors?.join('; ') || 'check audit events'}`,
        });
      } else {
        toast({
          variant: 'success',
          title: 'Stranded VMs recovered',
          description: `Confirmed "${confirmNode.name}" is powered off and started ${result.recoveredCount} VM(s) on another node.`,
        });
      }

      setConfirmNode(null);
      setHostConfirmedOff(false);
      onRecovered?.();
    } catch (err) {
      const msg = extractHaGraphqlError(
        err,
        `Could not recover stranded VMs from "${confirmNode.name}".`
      );
      if (msg) toast({ variant: 'error', title: 'Recovery failed', description: msg });
    }
  };

  return (
    <>
      <Alert
        tone="danger"
        title={
          totalCount === 1
            ? '1 VM stranded on an unfenced offline node (degraded mode)'
            : `${totalCount} VMs stranded on unfenced offline nodes (degraded mode)`
        }
        data-testid="stranded-vms-banner"
      >
        <ResponsiveStack direction="col" gap={3}>
          <p className="text-sm m-0">
            One or more nodes went offline without verified automatic fencing. To prevent{' '}
            <strong>irreversible QCOW2 disk corruption (split-brain)</strong>, Infinibay did not
            automatically start these VMs on another host.
          </p>

          {strandedNodes.length > 0 ? (
            <ResponsiveStack direction="col" gap={2}>
              {strandedNodes.map((node) => {
                const vms = node.strandedMachines || [];
                const vmCount = node.strandedMachineCount || vms.length;
                return (
                  <div
                    key={node.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-danger/20 bg-surface-raised p-3"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-fg">{node.name}</span>
                        <Badge tone="danger">
                          {vmCount} stranded VM{vmCount === 1 ? '' : 's'}
                        </Badge>
                        <Badge tone="neutral">Fencing: {node.haFencingMode || 'manual'}</Badge>
                      </div>
                      {vms.length > 0 ? (
                        <span className="text-xs text-fg-muted truncate">
                          Affected VMs: {vms.map((m) => m.name).join(', ')}
                        </span>
                      ) : null}
                    </div>

                    {canEdit ? (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setHostConfirmedOff(false);
                          setConfirmNode(node);
                        }}
                      >
                        <AlertTriangle size={14} />
                        Confirm host is powered off and start VMs on another node
                      </Button>
                    ) : null}
                  </div>
                );
              })}
            </ResponsiveStack>
          ) : (
            <div className="rounded-md border border-danger/20 bg-surface-raised p-3 text-xs text-fg-muted">
              {totalCount} stranded VM{totalCount === 1 ? '' : 's'} could not be matched to a
              registered offline node (for example, after a node record was removed). Refresh
              infrastructure inventory or inspect <strong>Events</strong> and{' '}
              <strong>Desktops</strong> to verify the previous host is powered off before restarting
              affected desktops.
            </div>
          )}
        </ResponsiveStack>
      </Alert>

      <Dialog open={!!confirmNode} onClose={closeDialog} size="md">
        <DialogTitle>
          <ResponsiveStack direction="row" gap={2} align="center">
            <ShieldAlert size={18} className="text-danger" />
            Confirm host is powered off and start VMs on another node
          </ResponsiveStack>
        </DialogTitle>
        <DialogDescription>
          {confirmNode
            ? `Manual VM recovery from "${confirmNode.name}"`
            : 'Manual VM recovery'}
        </DialogDescription>
        <DialogBody>
          <ResponsiveStack direction="col" gap={3}>
            <Alert tone="danger" title="Critical QCOW2 disk corruption risk">
              If the physical host <strong>{confirmNode?.name}</strong> is still powered on and only
              lost network connectivity, starting these VMs on another node will cause two QEMU
              processes to write to the same shared <code>.qcow2</code> disk simultaneously,{' '}
              <strong>corrupting the virtual disks irreparably</strong>.
            </Alert>

            {confirmNode?.strandedMachines?.length > 0 ? (
              <div className="rounded-md border border-border-subtle bg-surface-sunken p-3">
                <p className="text-xs font-medium text-fg-subtle uppercase tracking-wide mb-1.5">
                  VMs to start on a healthy node ({confirmNode.strandedMachines.length})
                </p>
                <ul className="text-xs text-fg space-y-1 font-mono">
                  {confirmNode.strandedMachines.map((vm) => (
                    <li key={vm.id}>• {vm.name}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <Checkbox
              checked={hostConfirmedOff}
              onChange={(e) => setHostConfirmedOff(Boolean(e.target.checked))}
              label={`I physically confirm that host "${confirmNode?.name || ''}" is powered off (or isolated from shared storage) and it is safe to start its VMs on another node.`}
            />
          </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={closeDialog} disabled={recovering}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={recovering}
            disabled={!hostConfirmedOff || recovering}
            onClick={handleConfirmRecovery}
          >
            Confirm host is powered off and start VMs on another node
          </Button>
        </DialogButtons>
      </Dialog>
    </>
  );
}

export default StrandedVmsBanner;
