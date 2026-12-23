'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@apollo/client/react';
import {
  Alert,
  Button,
  DataTable,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  EmptyState,
  ResponsiveStack,
  Skeleton,
} from '@infinibay/harbor';
import { ExternalLink, Monitor } from 'lucide-react';
import { StatusChip } from '@/components/common/StatusChip';
import { GET_NODE_MACHINES } from '@/gql/ha';

function mapVmStatusToChip(status) {
  const s = (status || '').toLowerCase();
  if (s === 'running' || s === 'online') return { status: 'online', label: 'Running' };
  if (s === 'paused' || s === 'suspended') return { status: 'degraded', label: 'Paused' };
  if (s === 'starting' || s === 'creating') return { status: 'provisioning', label: 'Starting' };
  if (s === 'stopping') return { status: 'maintenance', label: 'Stopping' };
  if (s === 'moving' || s === 'migrating') return { status: 'moving', label: 'Moving…' };
  if (s === 'error' || s === 'stranded') return { status: 'error', label: s === 'stranded' ? 'Stranded' : 'Error' };
  return { status: 'offline', label: 'Stopped' };
}

/**
 * View VMs modal for a cluster node.
 */
export function NodeVmsDialog({ node, onClose }) {
  const { data, loading, error, refetch } = useQuery(GET_NODE_MACHINES, {
    skip: !node,
    fetchPolicy: 'cache-and-network',
  });

  const nodeMachines = useMemo(() => {
    const machines = data?.machines;
    if (!node || !machines) return [];
    return machines.filter((m) => m.nodeId === node.id);
  }, [data, node]);

  const columns = useMemo(
    () => [
      {
        id: 'name',
        header: 'Desktop / VM',
        cell: ({ row }) => {
          const deptName = row.department?.name;
          const href = deptName
            ? `/departments/${encodeURIComponent(deptName)}/desktops/${encodeURIComponent(row.id)}`
            : null;
          return (
            <ResponsiveStack direction="col" gap={0}>
              {href ? (
                <Link
                  href={href}
                  className="font-medium text-fg hover:underline inline-flex items-center gap-1"
                >
                  {row.name}
                  <ExternalLink size={11} className="text-fg-subtle" />
                </Link>
              ) : (
                <span className="font-medium text-fg">{row.name}</span>
              )}
              {deptName ? (
                <span className="text-xs text-fg-subtle">{deptName}</span>
              ) : null}
            </ResponsiveStack>
          );
        },
      },
      {
        id: 'status',
        header: 'Status',
        width: 140,
        align: 'end',
        cell: ({ row }) => {
          const chip = mapVmStatusToChip(row.status);
          return <StatusChip status={chip.status} label={chip.label} />;
        },
      },
    ],
    []
  );

  return (
    <Dialog open={!!node} onClose={onClose} size="md">
      <DialogTitle>
        <ResponsiveStack direction="row" gap={2} align="center">
          <Monitor size={16} />
          VMs on {node?.name || 'node'}
        </ResponsiveStack>
      </DialogTitle>
      <DialogDescription>
        Desktops currently assigned to this node ({nodeMachines.length}).
      </DialogDescription>
      <DialogBody>
        {loading && !data ? (
          <ResponsiveStack direction="col" gap={2}>
            <Skeleton height={36} />
            <Skeleton height={36} />
            <Skeleton height={36} />
          </ResponsiveStack>
        ) : error && !data ? (
          <Alert
            tone="danger"
            title="Could not load VMs"
            actions={
              <Button size="sm" variant="secondary" onClick={() => refetch().catch(() => {})}>
                Retry
              </Button>
            }
          >
            Failed to load the list of desktops running on this node.
          </Alert>
        ) : nodeMachines.length === 0 ? (
          <EmptyState
            icon={<Monitor size={20} />}
            title="No VMs on this node"
            description="This host has no desktops assigned and is ready for maintenance or removal."
          />
        ) : (
          <div className="max-h-80 overflow-y-auto">
            <DataTable
              rows={nodeMachines}
              columns={columns}
              rowId={(row) => row.id}
              defaultDensity="compact"
            />
          </div>
        )}
      </DialogBody>
      <DialogButtons align="end">
        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      </DialogButtons>
    </Dialog>
  );
}

export default NodeVmsDialog;
