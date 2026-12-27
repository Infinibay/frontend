'use client';

import { useCallback, useEffect, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import {
  Alert,
  Badge,
  Button,
  CopyButton,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  ResponsiveStack,
  Skeleton,
  Switch,
} from '@infinibay/harbor';
import { StudioSelect } from '@/components/common/StudioSelect';
import { Plus, RefreshCw, ShieldCheck, Terminal } from 'lucide-react';
import {
  GENERATE_HA_JOIN_COMMAND_MUTATION,
  extractHaGraphqlError,
} from '@/gql/ha';

const ROLE_OPTIONS = [
  {
    value: 'control-plane',
    label: 'Control Plane + Compute',
    subtitle: 'Patroni replica, Keepalived backup, etcd member, and KVM compute agent',
  },
  {
    value: 'compute',
    label: 'Compute',
    subtitle: 'Dedicated KVM compute agent for running virtual desktops',
  },
  {
    value: 'witness',
    label: 'Witness',
    subtitle: 'etcd quorum tie-breaker only (1 vCPU / 512 MB RAM, no VMs)',
  },
];

function formatExpiry(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString();
}

/**
 * "+ Add node" Flow (Spec Section 6.2).
 * Generates a ready-to-copy `./infinibay-init.sh --ha --join ...` command
 * and directs operators to PendingNodesSection for real 6-digit SAS approval.
 */
export function AddNodeDialog({ open, onClose }) {
  const [role, setRole] = useState('compute');
  const [withGpu, setWithGpu] = useState(false);
  const [joinData, setJoinData] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const [generateCommand, { loading }] = useMutation(GENERATE_HA_JOIN_COMMAND_MUTATION);

  const effectiveGpu = role === 'witness' ? false : withGpu;

  const fetchCommand = useCallback(
    async (selectedRole, selectedGpu) => {
      setErrorMsg(null);
      try {
        const { data } = await generateCommand({
          variables: {
            role: selectedRole,
            withGpu: selectedRole === 'witness' ? false : selectedGpu,
          },
        });
        const result = data?.generateHaJoinCommand;
        if (!result?.command) {
          setErrorMsg('The server did not return a valid join command.');
          return;
        }
        setJoinData(result);
      } catch (err) {
        const msg = extractHaGraphqlError(
          err,
          'Could not generate the join command for the new node.'
        );
        if (msg) setErrorMsg(msg);
      }
    },
    [generateCommand]
  );

  useEffect(() => {
    if (!open) return;
    fetchCommand(role, effectiveGpu);
  }, [open, role, effectiveGpu, fetchCommand]);

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    if (nextRole === 'witness') {
      setWithGpu(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} size="md">
      <DialogTitle>
        <ResponsiveStack direction="row" gap={2} align="center">
          <Plus size={16} />
          Add node to cluster
        </ResponsiveStack>
      </DialogTitle>
      <DialogDescription>
        Choose the new server&apos;s role and run the generated join command on its terminal.
      </DialogDescription>
      <DialogBody>
        <ResponsiveStack direction="col" gap={4}>
          <div>
            <label className="block text-xs font-medium text-fg mb-1.5">Host role</label>
            <StudioSelect
              size="md"
              ariaLabel="Host role"
              value={role}
              onChange={handleRoleChange}
              options={ROLE_OPTIONS}
            />
          </div>

          {role !== 'witness' ? (
            <Switch
              label="Enable GPU support (InfiniGPU)"
              description="Adds --gpu to run infinigpu-host on port 9443 alongside the compute agent (9445)."
              checked={withGpu}
              onChange={(e) => setWithGpu(Boolean(e.target.checked))}
            />
          ) : null}

          {errorMsg ? (
            <Alert
              tone="danger"
              title="Could not generate join command"
              actions={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => fetchCommand(role, effectiveGpu)}
                >
                  Retry
                </Button>
              }
            >
              {errorMsg}
            </Alert>
          ) : null}

          {loading && !joinData ? (
            <Skeleton height={96} />
          ) : joinData ? (
            <ResponsiveStack direction="col" gap={3}>
              <div className="rounded-md border border-border-default bg-surface-sunken p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-fg-subtle">
                    <Terminal size={13} />
                    <span>Join command</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={loading}
                      onClick={() => fetchCommand(role, effectiveGpu)}
                    >
                      <RefreshCw size={12} />
                      Refresh
                    </Button>
                    <CopyButton value={joinData.command} size="sm">
                      Copy
                    </CopyButton>
                  </div>
                </div>
                <pre className="font-mono text-xs text-fg whitespace-pre-wrap break-all select-all m-0">
                  {joinData.command}
                </pre>
              </div>

              {role !== 'witness' ? (
                <Alert tone="info" title="Replace host-specific flags before running">
                  {role === 'control-plane' ? (
                    <>
                      Replace <code>&lt;iface&gt;</code> with the host&apos;s VRRP network interface
                      (for example <code>eth0</code>) and <code>&lt;path&gt;</code> with the mounted
                      NFSv4.2 shared storage path (for example <code>/mnt/infinibay-nfs</code>).
                    </>
                  ) : (
                    <>
                      Replace <code>&lt;path&gt;</code> with the mounted NFSv4.2 shared storage path
                      on this host (for example <code>/mnt/infinibay-nfs</code>).
                    </>
                  )}
                </Alert>
              ) : null}

              <div className="rounded-md border border-border-subtle bg-surface-raised p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-fg">
                    <ShieldCheck size={14} className="text-info" />
                    <span>SAS verification &amp; mTLS enrollment</span>
                  </div>
                  {joinData.vip ? (
                    <Badge tone="info">VIP: {joinData.vip}</Badge>
                  ) : null}
                </div>

                <p className="text-xs text-fg-muted m-0">
                  After running the command, the new node prints a 6-digit SAS pairing code in its
                  terminal and appears in <strong>Nodes awaiting approval</strong> on this page.
                  Compare both codes before approving to confirm the mTLS key fingerprint.
                </p>

                {formatExpiry(joinData.expiresAt) ? (
                  <span className="text-xs text-fg-subtle">
                    Join command expires at: {formatExpiry(joinData.expiresAt)}
                  </span>
                ) : null}
              </div>
            </ResponsiveStack>
          ) : null}
        </ResponsiveStack>
      </DialogBody>
      <DialogButtons align="end">
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </DialogButtons>
    </Dialog>
  );
}

export default AddNodeDialog;
