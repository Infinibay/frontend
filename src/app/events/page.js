'use client';

import { useEffect, useMemo, useState } from 'react';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import {
  Alert,
  Badge,
  Button,
  DataTable,
  EmptyState,
  Page,
  ResponsiveStack,
  Skeleton,
  StatusDot,
  TextField,
  Timeline
} from '@infinibay/harbor';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  Clock,
  Database,
  Filter,
  Radio,
  RefreshCw,
  Search,
  Trash2,
  XCircle
} from 'lucide-react';

import { PageHeader } from '@/components/common/PageHeader';
import { useRealTimeContext } from '@/components/RealTimeProvider';
import { usePageHeader } from '@/hooks/usePageHeader';
import { getSocketService } from '@/services/socketService';

const EVENT_LIMIT = 100;

const RECENT_ACTIVITY_EVENTS_QUERY = gql`
  query RecentActivityEvents($limit: Int) {
    recentActivityEvents(limit: $limit) {
      id
      resource
      action
      severity
      title
      summary
      timestamp
      source
    }
  }
`;

const WATCHED_RESOURCES = [
  {
    resource: 'vms',
    label: 'Desktops',
    actions: ['create', 'update', 'delete', 'power_on', 'power_off', 'suspend']
  },
  {
    resource: 'users',
    label: 'Users',
    actions: ['create', 'update', 'delete']
  },
  {
    resource: 'departments',
    label: 'Departments',
    actions: ['create', 'update', 'delete']
  },
  {
    resource: 'applications',
    label: 'Applications',
    actions: ['create', 'update', 'delete']
  },
  {
    resource: 'firewall',
    label: 'Firewall',
    actions: [
      'generic:assigned',
      'generic:unassigned',
      'generic:assigned:department',
      'generic:unassigned:department',
      'rule:created',
      'rule:updated',
      'rule:deleted',
      'rule:created:department',
      'rule:updated:department',
      'rule:deleted:department'
    ]
  },
  {
    resource: 'scripts',
    label: 'Scripts',
    actions: [
      'create',
      'update',
      'delete',
      'schedule_created',
      'schedule_updated',
      'schedule_cancelled',
      'execution_started',
      'execution_completed',
      'execution_cancelled'
    ]
  },
  {
    resource: 'golden_images',
    label: 'Images',
    actions: ['progress', 'update']
  },
  {
    resource: 'backups',
    label: 'Backups',
    actions: ['create', 'update', 'delete', 'started', 'completed', 'failed']
  },
  {
    resource: 'backup_schedules',
    label: 'Schedules',
    actions: ['create', 'update', 'delete']
  }
];

const RESOURCE_LABELS = {
  ...Object.fromEntries(WATCHED_RESOURCES.map((item) => [item.resource, item.label])),
  infrastructure: 'Infrastructure',
  policies: 'Policies'
};

const INFRASTRUCTURE_RESOURCES = new Set([
  'infrastructure',
  'policies',
  'users',
  'departments',
  'applications',
  'firewall',
  'golden_images'
]);

const FILTER_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'errors', label: 'Errors' },
  { id: 'vms', label: 'Desktops' },
  { id: 'scripts', label: 'Scripts' },
  { id: 'backups', label: 'Backups' },
  { id: 'infrastructure', label: 'Infrastructure' }
];

const CONNECTION_LABELS = {
  connected: 'Connected',
  connecting: 'Connecting…',
  disconnected: 'Disconnected',
  error: 'Connection error'
};

function connectionBadgeTone(realtime) {
  if (realtime.isConnected) return 'success';
  if (realtime.hasError) return 'danger';
  return 'warning';
}

function severityToTone(severity) {
  if (severity === 'error') return 'danger';
  if (severity === 'warning') return 'warning';
  if (severity === 'success') return 'success';
  return 'info';
}

function deriveSocketSeverity(action, status) {
  if (status === 'error' || action === 'failed' || action?.includes('fail')) return 'error';
  if (action?.includes('delete') || action?.includes('cancel')) return 'warning';
  if (action?.includes('complete') || action === 'create' || action === 'power_on') return 'success';
  return 'info';
}

function eventIcon(event) {
  const tone = severityToTone(event.severity);
  if (tone === 'danger') return <XCircle size={14} />;
  if (tone === 'warning') return <AlertTriangle size={14} />;
  if (tone === 'success') return <CheckCircle2 size={14} />;
  return <CircleDot size={14} />;
}

function formatAction(action) {
  return String(action || 'event').replaceAll(':', ' / ').replaceAll('_', ' ');
}

function getEntityLabel(payload) {
  const data = payload?.data || payload || {};
  return (
    data.name ||
    data.vmName ||
    data.machineName ||
    data.scriptName ||
    data.departmentName ||
    data.email ||
    data.id ||
    data.vmId ||
    data.machineId ||
    data.scriptId ||
    'resource'
  );
}

function formatTime(timestamp) {
  if (!timestamp) return 'now';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return 'now';
  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (isSameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function makeLiveEvent(resource, action, payload) {
  const timestamp = payload?.timestamp || new Date().toISOString();
  const status = payload?.status || 'success';
  const entity = getEntityLabel(payload);
  const resourceLabel = RESOURCE_LABELS[resource] || resource;
  const severity = deriveSocketSeverity(action, status);
  return {
    id: `live:${resource}:${action}:${timestamp}:${Math.random().toString(36).slice(2, 8)}`,
    resource,
    action,
    severity,
    title: `${resourceLabel} · ${formatAction(action)}`,
    summary: payload?.error ? `${entity} · ${payload.error}` : String(entity),
    timestamp,
    source: 'live'
  };
}

function matchesChip(event, chipId) {
  if (chipId === 'all') return true;
  if (chipId === 'errors') return event.severity === 'error';
  if (chipId === 'vms') return event.resource === 'vms';
  if (chipId === 'scripts') return event.resource === 'scripts';
  if (chipId === 'backups') {
    return event.resource === 'backups' || event.resource === 'backup_schedules';
  }
  if (chipId === 'infrastructure') {
    return INFRASTRUCTURE_RESOURCES.has(event.resource);
  }
  return event.resource === chipId;
}

export default function EventsPage() {
  const [liveEvents, setLiveEvents] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const realtime = useRealTimeContext();

  const {
    data: historyData,
    loading: historyLoading,
    error: historyError,
    refetch: refetchHistory
  } = useQuery(RECENT_ACTIVITY_EVENTS_QUERY, {
    variables: { limit: EVENT_LIMIT },
    fetchPolicy: 'cache-and-network'
  });

  const helpConfig = useMemo(
    () => ({
      title: 'Events & Activity Log',
      description: 'Unified live operational stream and persisted audit history across your fleet.',
      icon: <Activity size={20} />,
      sections: [
        {
          id: 'live-stream',
          title: 'Live event stream',
          icon: <Radio size={16} />,
          content: (
            <p>
              When connected to the backend socket, real-time operational events (desktop power
              changes, script runs, backups, and firewall updates) appear immediately at the top of
              the feed with a <strong>Live</strong> badge.
            </p>
          )
        },
        {
          id: 'persisted-history',
          title: 'Persisted activity history',
          icon: <Database size={16} />,
          content: (
            <p>
              Recent activity is loaded from the database on every visit — combining desktop system
              and install logs, script executions and audit trails, backups, migrations, and system
              errors — so reloading the page never wipes out recent context.
            </p>
          )
        },
        {
          id: 'filtering',
          title: 'Filter chips & search',
          icon: <Filter size={16} />,
          content: (
            <p>
              Use the category chips (<strong>Errors</strong>, <strong>Desktops</strong>,{' '}
              <strong>Scripts</strong>, <strong>Backups</strong>, <strong>Infrastructure</strong>)
              and the search box to narrow the timeline and table to specific machines, scripts, or
              failures.
            </p>
          )
        }
      ],
      quickTips: [
        'Click Errors to immediately isolate failed backups, script failures, or system errors',
        'Use Refresh to pull the latest persisted records from the database',
        'Clear live removes only in-memory socket events; persisted history remains intact'
      ]
    }),
    []
  );

  // Reset the global header slice on mount so this route does not inherit the
  // previous page's title, breadcrumbs and (now dead) action buttons. The title
  // is intentionally omitted — the in-page <PageHeader title="Events"> owns the
  // page <h1> (matches the users/desktops/pools convention).
  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Events', isCurrent: true }
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Events help'
    },
    [helpConfig]
  );

  useEffect(() => {
    if (!realtime.isConnected) return undefined;

    const socketService = getSocketService();
    const unsubscribers = WATCHED_RESOURCES.map(({ resource, actions }) =>
      socketService.subscribeToAllResourceEvents(
        resource,
        (action, payload) => {
          const next = makeLiveEvent(resource, action, payload);
          setLiveEvents((current) => [next, ...current].slice(0, EVENT_LIMIT));
        },
        actions
      )
    );

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [realtime.isConnected]);

  const historyEvents = useMemo(
    () => historyData?.recentActivityEvents || [],
    [historyData]
  );

  const mergedEvents = useMemo(() => {
    const seen = new Set();
    const combined = [];

    for (const ev of [...liveEvents, ...historyEvents]) {
      if (!ev?.id || seen.has(ev.id)) continue;
      seen.add(ev.id);
      combined.push(ev);
    }

    combined.sort((a, b) => {
      const ta = new Date(a.timestamp).getTime() || 0;
      const tb = new Date(b.timestamp).getTime() || 0;
      return tb - ta;
    });

    return combined.slice(0, EVENT_LIMIT);
  }, [liveEvents, historyEvents]);

  const errorCount = useMemo(
    () => mergedEvents.filter((event) => event.severity === 'error').length,
    [mergedEvents]
  );

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedEvents.filter((event) => {
      if (!matchesChip(event, activeFilter)) return false;
      if (!q) return true;
      const haystack = [
        event.title,
        event.summary,
        event.action,
        event.resource,
        RESOURCE_LABELS[event.resource] || ''
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [mergedEvents, activeFilter, searchQuery]);

  const timelineEvents = useMemo(
    () =>
      filteredEvents.slice(0, 8).map((event) => ({
        id: event.id,
        title: event.title || `${RESOURCE_LABELS[event.resource] || event.resource} ${formatAction(event.action)}`,
        description: event.summary,
        time: formatTime(event.timestamp),
        tone: severityToTone(event.severity),
        icon: eventIcon(event)
      })),
    [filteredEvents]
  );

  const columns = useMemo(
    () => [
      {
        id: 'event',
        header: 'Event',
        cell: ({ row }) => (
          <ResponsiveStack direction="row" gap={2} align="center">
            <span className="text-fg-muted shrink-0">{eventIcon(row)}</span>
            <ResponsiveStack direction="col" gap={0}>
              <span className="font-medium">{row.title || formatAction(row.action)}</span>
              <span className="text-xs text-fg-subtle">{row.summary}</span>
            </ResponsiveStack>
          </ResponsiveStack>
        )
      },
      {
        id: 'resource',
        header: 'Resource',
        width: 140,
        cell: ({ row }) => (
          <Badge tone="neutral">{RESOURCE_LABELS[row.resource] || row.resource}</Badge>
        )
      },
      {
        id: 'severity',
        header: 'Severity',
        width: 110,
        cell: ({ row }) => (
          <Badge tone={severityToTone(row.severity)}>
            {row.severity}
          </Badge>
        )
      },
      {
        id: 'source',
        header: 'Source',
        width: 100,
        cell: ({ row }) => (
          <Badge tone={row.source === 'live' ? 'success' : 'neutral'}>
            {row.source === 'live' ? 'Live' : 'History'}
          </Badge>
        )
      },
      {
        id: 'time',
        header: 'Time',
        width: 140,
        align: 'right',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-fg-muted">{formatTime(row.timestamp)}</span>
        )
      }
    ],
    []
  );

  const hasActiveFilters = activeFilter !== 'all' || searchQuery.trim().length > 0;
  const isInitialLoading = historyLoading && mergedEvents.length === 0;

  let timelinePanelBody;
  if (isInitialLoading) {
    timelinePanelBody = (
      <ResponsiveStack direction="col" gap={2}>
        <Skeleton height={42} />
        <Skeleton height={42} />
        <Skeleton height={42} />
      </ResponsiveStack>
    );
  } else if (timelineEvents.length > 0) {
    timelinePanelBody = <Timeline events={timelineEvents} />;
  } else if (mergedEvents.length > 0 && filteredEvents.length === 0) {
    timelinePanelBody = (
      <EmptyState
        icon={<Activity size={22} />}
        title="No events match your filters"
        description="Try clearing the search query or switching back to All events."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setActiveFilter('all');
              setSearchQuery('');
            }}
          >
            Reset filters
          </Button>
        }
      />
    );
  } else if (realtime.hasError) {
    timelinePanelBody = (
      <EmptyState
        icon={<AlertTriangle size={22} />}
        title="Realtime connection error"
        description="The live socket connection dropped and no persisted events were found. Check your network or backend status — live events resume automatically once reconnected."
      />
    );
  } else {
    timelinePanelBody = (
      <EmptyState
        icon={<Clock size={22} />}
        title="No activity recorded yet"
        description={
          realtime.isConnected
            ? 'New operational events will appear here automatically and persist across reloads.'
            : 'Connect to the backend socket or trigger an operation to see activity here.'
        }
      />
    );
  }

  return (
    <Page>
      <ResponsiveStack direction="col" gap={4}>
        <PageHeader
          title="Events"
          count={`${filteredEvents.length} visible`}
          description="Live operational stream merged with persisted activity history."
          secondary={
            <ResponsiveStack direction="row" gap={2} align="center">
              <StatusDot
                status={
                  realtime.isConnected
                    ? 'online'
                    : realtime.isConnecting
                      ? 'provisioning'
                      : realtime.hasError
                        ? 'degraded'
                        : 'offline'
                }
                size={8}
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={() => refetchHistory()}
                disabled={historyLoading}
              >
                <RefreshCw size={14} />
                Refresh
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setLiveEvents([])}
                disabled={liveEvents.length === 0}
              >
                <Trash2 size={14} />
                Clear live
              </Button>
            </ResponsiveStack>
          }
          filters={
            <ResponsiveStack direction="row" gap={2} align="center" wrap className="w-full">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Filter events by category"
              >
                {FILTER_CHIPS.map((chip) => {
                  const isActive = activeFilter === chip.id;
                  return (
                    <Button
                      key={chip.id}
                      size="sm"
                      variant={isActive ? 'primary' : 'secondary'}
                      onClick={() => setActiveFilter(chip.id)}
                    >
                      {chip.label}
                      {chip.id === 'errors' && errorCount > 0 ? ` (${errorCount})` : ''}
                    </Button>
                  );
                })}
              </div>

              <div className="w-full sm:w-72 sm:ml-auto relative">
                <TextField
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events, desktops, scripts…"
                  aria-label="Search events"
                  leading={<Search size={14} />}
                />
              </div>

              {hasActiveFilters ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setActiveFilter('all');
                    setSearchQuery('');
                  }}
                >
                  Clear
                </Button>
              ) : null}
            </ResponsiveStack>
          }
        />

        {historyError ? (
          <Alert
            tone="warning"
            title="Could not load persisted event history"
            actions={
              <Button size="sm" variant="secondary" onClick={() => refetchHistory()}>
                Retry
              </Button>
            }
          >
            Live socket events will still appear below. ({historyError.message})
          </Alert>
        ) : null}

        <ResponsiveStack
          direction={{ base: 'col', lg: 'row' }}
          gap={4}
          align="stretch"
        >
          <div className="flex-1 min-w-0 rounded-md border border-border-subtle bg-surface-raised p-4">
            <ResponsiveStack direction="col" gap={3}>
              <ResponsiveStack direction="row" gap={2} align="center" justify="between">
                <ResponsiveStack direction="row" gap={2} align="center">
                  <Activity size={16} className="text-fg-muted" />
                  <span className="text-sm font-medium">Latest events</span>
                </ResponsiveStack>
                <Badge tone={connectionBadgeTone(realtime)}>
                  {CONNECTION_LABELS[realtime.connectionStatus] || realtime.connectionStatus}
                </Badge>
              </ResponsiveStack>

              {timelinePanelBody}
            </ResponsiveStack>
          </div>

          <div className="w-full lg:w-72 rounded-md border border-border-subtle bg-surface-raised p-4">
            <ResponsiveStack direction="col" gap={3}>
              <ResponsiveStack direction="row" gap={2} align="center" justify="between">
                <ResponsiveStack direction="row" gap={2} align="center">
                  <Database size={16} className="text-fg-muted" />
                  <span className="text-sm font-medium">Activity feed</span>
                </ResponsiveStack>
                <Badge tone="info">Live + Persisted history</Badge>
              </ResponsiveStack>
              <ResponsiveStack direction="col" gap={1}>
                <span className="text-2xl font-semibold">{mergedEvents.length}</span>
                <span className="text-sm text-fg-muted">
                  {liveEvents.length} live · {historyEvents.length} persisted (capped at {EVENT_LIMIT})
                </span>
              </ResponsiveStack>
            </ResponsiveStack>
          </div>
        </ResponsiveStack>

        {filteredEvents.length > 0 ? (
          <DataTable
            rows={filteredEvents}
            columns={columns}
            rowId={(row) => row.id}
            defaultDensity="compact"
          />
        ) : null}
      </ResponsiveStack>
    </Page>
  );
}
