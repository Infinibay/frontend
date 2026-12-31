'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import {
  Page,
  Alert,
  Badge,
  Button,
  EmptyState,
  ResponsiveStack,
  Skeleton,
} from '@infinibay/harbor';
import {
  Activity,
  ExternalLink,
  List,
  MonitorPlay,
  PlayCircle,
  PlugZap,
  RefreshCw,
  Wifi,
} from 'lucide-react';

import { PageHeader } from '@/components/common/PageHeader';
import { StatusChip } from '@/components/common/StatusChip';
import { usePageHeader } from '@/hooks/usePageHeader';
import { fetchVms } from '@/state/slices/vms';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';

const SOCKET_CONNECTION_STATS_QUERY = gql`
  query SessionsSocketConnectionStats {
    socketConnectionStats {
      totalConnections
      activeConnections
      connections {
        vmId
        isConnected
        reconnectAttempts
        lastMessageTime
        keepAlive {
          averageRtt
          successRate
          consecutiveFailures
        }
      }
    }
  }
`;

function timeAgo(iso) {
  if (!iso) return '—';
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms)) return '—';
  const mins = Math.max(0, Math.round(ms / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function mapVmStatusChip(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'running' || s === 'active') return { status: 'online', label: 'Running' };
  if (s === 'paused' || s === 'suspended') return { status: 'degraded', label: 'Paused' };
  if (s === 'building' || s === 'creating') return { status: 'building', label: 'Building…' };
  if (s === 'rebuilding') return { status: 'rebuilding', label: 'Rebuilding…' };
  if (s === 'starting' || s === 'provisioning') return { status: 'provisioning', label: 'Starting' };
  if (s === 'moving') return { status: 'moving', label: 'Moving…' };
  if (s === 'error') return { status: 'error', label: 'Error' };
  return { status: 'offline', label: status ? status : 'Stopped' };
}

export default function SessionsListPage() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState('cards');

  const helpConfig = useMemo(
    () => ({
      title: 'Live Sessions & Agent Connections',
      description: 'Real-time overview of active desktop agent connections, heartbeat latency, and keep-alive health.',
      icon: <PlayCircle size={20} />,
      sections: [
        {
          id: 'what',
          title: 'What it is',
          content: 'Displays every running desktop connected to the Infinibay control plane over its virtio agent channel, including round-trip latency and reconnect counts.',
        },
        {
          id: 'when',
          title: 'When to use it',
          content: 'Inspect connection health when diagnosing guest responsiveness or verifying that newly started desktops have checked in.',
        },
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Sessions', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Sessions help',
    },
    [helpConfig],
  );

  const {
    data,
    loading,
    error,
    refetch,
  } = useQuery(SOCKET_CONNECTION_STATS_QUERY, {
    fetchPolicy: 'cache-and-network',
  });

  useRealtimeRefetch('agent_connections', refetch, {
    actions: ['update'],
    minIntervalMs: 2000,
  });

  const {
    data: machines,
    isLoading: vmsLoading,
  } = useEnsureData('vms', fetchVms, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 30 * 1000,
    transform: (payload) => payload.items || payload || [],
  });

  const rows = useMemo(() => {
    const byId = new Map((machines || []).map((vm) => [vm.id, vm]));
    const connections = data?.socketConnectionStats?.connections || [];
    return connections.map((connection) => {
      const vm = byId.get(connection.vmId);
      const deptName = vm?.department?.name || null;
      return {
        id: connection.vmId,
        vmId: connection.vmId,
        desktopName: vm?.name || connection.vmId,
        department: deptName || '—',
        departmentName: deptName,
        ownerName: vm?.user
          ? `${vm.user.firstName || ''} ${vm.user.lastName || ''}`.trim() || vm.user.email
          : null,
        vmStatus: vm?.status || null,
        isConnected: connection.isConnected,
        lastMessageTime: connection.lastMessageTime,
        reconnectAttempts: connection.reconnectAttempts ?? 0,
        averageRtt: connection.keepAlive?.averageRtt,
        successRate: connection.keepAlive?.successRate,
        consecutiveFailures: connection.keepAlive?.consecutiveFailures ?? 0,
      };
    });
  }, [data, machines]);

  const activeCount = data?.socketConnectionStats?.activeConnections || 0;

  const openDesktop = (row) => {
    if (row.departmentName) {
      router.push(
        `/departments/${encodeURIComponent(row.departmentName)}/desktops/${encodeURIComponent(row.vmId)}`,
      );
      return;
    }
    router.push(`/desktops/${encodeURIComponent(row.vmId)}`);
  };

  return (
    <Page size="xl" gap="lg">
      <ResponsiveStack direction="col" gap={5}>
        <PageHeader
          title="Live Sessions"
          count={`${activeCount} active connection${activeCount === 1 ? '' : 's'}`}
          description="Real-time view of connected desktop agents, heartbeat latency, and session stability."
          secondary={
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`px-2.5 py-1 rounded flex items-center gap-1 transition-colors ${
                    viewMode === 'cards' ? 'bg-accent text-white font-medium' : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  <Activity size={12} /> Cards
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`px-2.5 py-1 rounded flex items-center gap-1 transition-colors ${
                    viewMode === 'table' ? 'bg-accent text-white font-medium' : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  <List size={12} /> Table
                </button>
              </div>
              <Button
                variant="secondary"
                size="sm"
                icon={<RefreshCw size={14} />}
                onClick={() => refetch().catch(() => {})}
                disabled={loading || vmsLoading}
              >
                Refresh
              </Button>
            </div>
          }
        />

        {loading && rows.length === 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="studio-card p-5"><Skeleton height={112} /></div>
            <div className="studio-card p-5"><Skeleton height={112} /></div>
          </div>
        ) : null}

        {error && rows.length === 0 ? (
          <div className="studio-card p-10">
            <EmptyState
              icon={<PlugZap size={24} />}
              title="Connection stats unavailable"
              description={
                error.message ||
                'The backend socket watcher did not return desktop agent connection data.'
              }
              actions={
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RefreshCw size={14} />}
                  onClick={() => refetch().catch(() => {})}
                  disabled={loading}
                >
                  Retry
                </Button>
              }
            />
          </div>
        ) : null}

        {error && rows.length > 0 ? (
          <Alert
            tone="warning"
            title="Live data may be stale"
            actions={
              <Button
                size="sm"
                variant="secondary"
                icon={<RefreshCw size={14} />}
                onClick={() => refetch().catch(() => {})}
                disabled={loading}
              >
                Retry
              </Button>
            }
          >
            The latest connection-stats poll failed
            {error.message ? ` — ${error.message}` : ''}. Showing the last successful data.
          </Alert>
        ) : null}

        {!loading && !error && rows.length === 0 ? (
          <div className="studio-card p-10">
            <EmptyState
              icon={<PlayCircle size={26} />}
              title="No active sessions right now"
              description="Running desktops appear here automatically once their Infinibay Agent connects."
              actions={
                <Button variant="primary" size="sm" onClick={() => router.push('/desktops')}>
                  Open Desktops
                </Button>
              }
            />
          </div>
        ) : null}

        {rows.length > 0 && viewMode === 'cards' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {rows.map((s) => {
              const rttLabel = s.averageRtt != null ? `${Math.round(s.averageRtt)} ms RTT` : 'Connected';
              const vmChip = mapVmStatusChip(s.vmStatus);
              const successPct =
                s.successRate != null ? `${Math.round(Number(s.successRate) * (Number(s.successRate) <= 1 ? 100 : 1))}%` : null;

              return (
                <div key={s.id} className="studio-card studio-card-hover p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openDesktop(s)}
                        className="text-sm font-bold text-fg hover:text-accent transition-colors text-left truncate block"
                      >
                        {s.desktopName}
                      </button>
                      <div className="text-xs text-fg-muted mt-0.5 truncate">
                        {[s.ownerName, s.department !== '—' ? s.department : null, `Last heartbeat ${timeAgo(s.lastMessageTime)}`]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                    <StatusChip
                      status={s.isConnected ? 'online' : 'offline'}
                      label={s.isConnected ? rttLabel : 'Disconnected'}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <StatusChip status={vmChip.status} label={vmChip.label} />
                    <Badge tone="neutral">Virtio Agent</Badge>
                    {successPct ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-success font-mono">
                        <Wifi size={11} /> {successPct} keep-alive
                      </span>
                    ) : null}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border border-border-subtle bg-surface-1 px-2 py-0.5 font-mono ${
                        s.reconnectAttempts > 0 ? 'text-warning' : 'text-fg-muted'
                      }`}
                    >
                      {s.reconnectAttempts} reconnect{s.reconnectAttempts === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-border-subtle">
                    <span className="font-mono text-[11px] text-fg-subtle truncate">
                      ID: {s.vmId.slice(0, 12)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<MonitorPlay size={13} />}
                        onClick={() => openDesktop(s)}
                      >
                        Open Desktop
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<ExternalLink size={13} />}
                        onClick={() => router.push(`/sessions/${encodeURIComponent(s.id)}`)}
                      >
                        Details
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {rows.length > 0 && viewMode === 'table' ? (
          <div className="studio-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Desktop</th>
                    <th>Department</th>
                    <th>Agent Status</th>
                    <th>Desktop State</th>
                    <th>Last Message</th>
                    <th className="text-right">Reconnects</th>
                    <th className="text-right">RTT</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => {
                    const vmChip = mapVmStatusChip(row.vmStatus);
                    return (
                      <tr
                        key={row.id}
                        className="cursor-pointer"
                        onClick={() => openDesktop(row)}
                      >
                        <td>
                          <div className="font-semibold text-fg">{row.desktopName}</div>
                          <div className="font-mono text-[11px] text-fg-subtle">{row.vmId}</div>
                        </td>
                        <td className="text-fg-muted">{row.department}</td>
                        <td>
                          <StatusChip
                            status={row.isConnected ? 'online' : 'offline'}
                            label={row.isConnected ? 'Connected' : 'Disconnected'}
                          />
                        </td>
                        <td>
                          <StatusChip status={vmChip.status} label={vmChip.label} />
                        </td>
                        <td className="font-mono text-xs text-fg-muted whitespace-nowrap">
                          {timeAgo(row.lastMessageTime)}
                        </td>
                        <td className="font-mono text-xs text-right text-fg">
                          {row.reconnectAttempts}
                        </td>
                        <td
                          className={`font-mono text-xs text-right whitespace-nowrap ${
                            row.averageRtt > 60 ? 'text-warning font-semibold' : 'text-fg'
                          }`}
                        >
                          {row.averageRtt == null ? '—' : `${Math.round(row.averageRtt)} ms`}
                        </td>
                        <td className="text-right" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => router.push(`/sessions/${encodeURIComponent(row.id)}`)}
                          >
                            Details
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </ResponsiveStack>
    </Page>
  );
}
