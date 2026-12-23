'use client';

import { Alert, Badge, ResponsiveStack } from '@infinibay/harbor';
import { Database, HardDrive, Network, ShieldCheck } from 'lucide-react';
import { formatStorageGB } from '@/utils/formatMetrics';

function bytesToGb(bytes) {
  if (bytes == null || !Number.isFinite(Number(bytes)) || Number(bytes) < 0) return null;
  return Number(bytes) / (1024 ** 3);
}

function formatLag(replica) {
  if (replica?.lagMs != null && Number.isFinite(Number(replica.lagMs))) {
    return `${Math.max(0, Math.round(Number(replica.lagMs)))} ms`;
  }
  if (replica?.lagBytes != null && Number.isFinite(Number(replica.lagBytes))) {
    const bytes = Math.max(0, Number(replica.lagBytes));
    if (bytes === 0) return '0 ms';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return '0 ms';
}

function getQuorumPresentation(quorum) {
  const active = quorum?.activeMembers ?? 0;
  const total = quorum?.totalMembers ?? 0;
  const status = (quorum?.status || '').toLowerCase();

  if (status === 'healthy' || (quorum?.healthy && active >= total && total > 0)) {
    return {
      tone: 'success',
      label: `${active}/${total} active nodes`,
    };
  }
  if (status === 'degraded') {
    return {
      tone: 'warning',
      label: `${active}/${total} — Degraded: no tolerance for another failure`,
    };
  }
  return {
    tone: 'danger',
    label: `${active}/${total} — No quorum: read-only`,
  };
}

/**
 * Top Cluster Health Bar (Spec Section 6.2).
 * Only rendered when clusterMode === 'ha'.
 */
export function ClusterHealthBar({ clusterStatus }) {
  if (!clusterStatus || clusterStatus.clusterMode !== 'ha') {
    return null;
  }

  const { quorum, vip, database, sharedStorage } = clusterStatus;
  const quorumChip = getQuorumPresentation(quorum);

  const replicas = database?.replicas || [];
  const replicaSummary =
    replicas.length > 0
      ? replicas.map((r) => `${r.name} (lag ${formatLag(r)})`).join(', ')
      : 'No active replicas';

  const freeGb = bytesToGb(sharedStorage?.freeBytes);
  const totalGb = bytesToGb(sharedStorage?.totalBytes);
  const storageProtocol = sharedStorage?.nfsVersion
    ? `NFSv${String(sharedStorage.nfsVersion).replace(/^v/i, '')}`
    : (sharedStorage?.provider || 'Storage');
  const storageSpace =
    freeGb != null && totalGb != null && totalGb > 0
      ? `${formatStorageGB(freeGb)} free / ${formatStorageGB(totalGb)}`
      : sharedStorage?.mountPath || 'Not reported';

  const storageDisconnected = sharedStorage && !sharedStorage.connected;
  const storageWarning = sharedStorage?.warning;

  return (
    <section
      className="flex flex-col gap-3"
      data-testid="cluster-health-bar"
      aria-label="HA cluster health"
    >
      <div className="rounded-md border border-border-subtle bg-surface-raised p-4">
        <ResponsiveStack direction="col" gap={3}>
          <ResponsiveStack direction="row" gap={2} align="center" justify="between" wrap="wrap">
            <ResponsiveStack direction="row" gap={2} align="center">
              <ShieldCheck size={16} className="text-fg-muted" />
              <span className="text-sm font-medium text-fg">HA Cluster</span>
              <Badge tone={quorumChip.tone} data-testid="quorum-chip">
                {quorumChip.label}
              </Badge>
            </ResponsiveStack>
            {quorum?.message ? (
              <span className="text-xs text-fg-muted">{quorum.message}</span>
            ) : null}
          </ResponsiveStack>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-border-subtle">
            {/* VIP */}
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-fg-subtle">
                <Network size={13} />
                <span>Floating VIP</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-sm font-medium text-fg">
                  {vip?.address || 'Not configured'}
                </span>
                <Badge tone={vip?.active ? 'success' : 'danger'}>
                  {vip?.ownerNode ? `Owner: ${vip.ownerNode}` : (vip?.active ? 'Active' : 'Inactive')}
                </Badge>
              </div>
            </div>

            {/* Database (Patroni / PostgreSQL) */}
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-fg-subtle">
                <Database size={13} />
                <span>Database</span>
                {database && !database.healthy ? (
                  <Badge tone="danger">Degraded</Badge>
                ) : null}
              </div>
              <div className="text-xs text-fg leading-relaxed">
                <span className="font-medium">
                  Primary: {database?.primaryNode || 'Unknown'}
                </span>
                <span className="text-fg-muted"> · Replica: {replicaSummary}</span>
              </div>
            </div>

            {/* Shared Storage */}
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-fg-subtle">
                <HardDrive size={13} />
                <span>Shared Storage</span>
                {sharedStorage ? (
                  <Badge tone={sharedStorage.connected ? 'success' : 'danger'}>
                    {sharedStorage.connected ? 'Connected' : 'Disconnected'}
                  </Badge>
                ) : null}
              </div>
              <div className="font-mono text-xs text-fg truncate" title={`${storageProtocol} · ${storageSpace}`}>
                {storageProtocol} · {storageSpace}
              </div>
            </div>
          </div>
        </ResponsiveStack>
      </div>

      {storageDisconnected || storageWarning ? (
        <Alert
          tone={storageDisconnected ? 'danger' : 'warning'}
          title={
            storageDisconnected
              ? 'Shared storage disconnected'
              : 'Shared storage warning'
          }
        >
          {storageWarning ||
            'Shared NFSv4.2 storage is unreachable. Automatic VM failover is paused until the mount recovers.'}
        </Alert>
      ) : null}
    </section>
  );
}

export default ClusterHealthBar;
