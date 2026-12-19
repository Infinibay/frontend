'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useSubscription } from '@apollo/client/react';
import {
  Alert,
  AuditEntry,
  AuditLog,
  Badge,
  Button,
  DataTable,
  EmptyState,
  ExportMenu,
  Page,
  ResponsiveStack,
  SegmentedControl,
  Select,
  Skeleton,
  TextField,
  Timestamp,
} from '@infinibay/harbor';
import {
  Activity,
  ArrowUp,
  Clock,
  Database,
  Download,
  Filter,
  Radio,
  RefreshCw,
  Search,
  Table2,
} from 'lucide-react';

import client, { getValidAccessToken, getWsStatus, subscribeWsStatus } from '@/apollo-client';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusChip } from '@/components/common/StatusChip';
import { useDepartmentsQuery } from '@/gql/hooks';
import { useToast } from '@/hooks/use-toast';
import { usePageHeader } from '@/hooks/usePageHeader';
import { usePermissions } from '@/hooks/usePermissions';
import { getBackendBaseUrl } from '@/lib/backendUrl';
import { createDebugger } from '@/utils/debug';
import { formatCount, pluralize } from '@/utils/formatMetrics';

import { AuditDetailDrawer } from './_components/AuditDetailDrawer';
import {
  AUDIT_ACTION_CATALOG_QUERY,
  AUDIT_EVENT_CREATED_SUBSCRIPTION,
  AUDIT_EVENTS_QUERY,
} from './_components/audit-gql';
import {
  buildCategoryOptions,
  buildExportQueryString,
  computeDateBounds,
  DATE_RANGE_OPTIONS,
  deduplicateEvents,
  DEFAULT_DATE_RANGE,
  getActorDisplay,
  PAGE_SIZE,
  parseApolloError,
  parseContentDispositionFilename,
  severityToAuditLogSeverity,
  sortEventsDesc,
  STATUS_OPTIONS,
  statusToTone,
  wsStatusToChip,
} from './_components/audit-utils';

const debug = createDebugger('frontend:events');
const MAX_EXPORT_RANGE_MS = 366 * 24 * 60 * 60 * 1000;
const ACCESS_RESTRICTED_MESSAGE =
  'You do not have permission to view these audit events. Ask an administrator to grant audit:view.';

export default function EventsPage() {
  const { toast } = useToast();
  const { can, grants, isLoading: permsLoading } = usePermissions();

  const [wsStatus, setWsStatus] = useState(() => getWsStatus());
  const [subError, setSubError] = useState(false);
  const [dateRange, setDateRange] = useState(DEFAULT_DATE_RANGE);
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [category, setCategory] = useState('all');
  const [departmentId, setDepartmentId] = useState('all');
  const [status, setStatus] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [rangeAnchorMs, setRangeAnchorMs] = useState(() => Date.now());

  const [extraItems, setExtraItems] = useState([]);
  const [cursorOverride, setCursorOverride] = useState(undefined);
  const [hasMoreOverride, setHasMoreOverride] = useState(undefined);
  const [loadingMore, setLoadingMore] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [liveEvents, setLiveEvents] = useState([]);
  const [pendingLiveEvents, setPendingLiveEvents] = useState([]);

  const extraItemsCountRef = useRef(0);
  extraItemsCountRef.current = extraItems.length;

  const pendingLiveCountRef = useRef(0);
  pendingLiveCountRef.current = pendingLiveEvents.length;

  const loadMoreReqRef = useRef(0);
  const exportingRef = useRef(false);

  useEffect(() => subscribeWsStatus(setWsStatus), []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const canViewAudit = !permsLoading && can('audit:view');
  const canExportAudit = !permsLoading && can('audit:export');
  const isViewDenied = !permsLoading && !canViewAudit;
  const canFilterAnyDepartment = useMemo(
    () =>
      grants.some(
        (g) => g.permission === '*' || (g.permission === 'audit:view' && g.scope === 'ANY')
      ),
    [grants]
  );

  const { data: departmentsData } = useDepartmentsQuery({
    skip: !canFilterAnyDepartment,
    fetchPolicy: 'cache-first',
  });

  const departmentOptions = useMemo(() => {
    const list = departmentsData?.departments || [];
    return [
      { value: 'all', label: 'All departments' },
      ...list.map((dept) => ({ value: dept.id, label: dept.name })),
    ];
  }, [departmentsData]);

  const customRangeError = useMemo(() => {
    if (dateRange !== 'custom' || !customFrom || !customTo) return null;
    const fromDate = new Date(customFrom);
    const toDate = new Date(customTo);
    if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) return null;
    if (fromDate > toDate) {
      return 'Start date must be on or before the end date.';
    }
    return null;
  }, [dateRange, customFrom, customTo]);

  const filter = useMemo(() => {
    const next = {};
    const { from, to } = computeDateBounds(dateRange, customFrom, customTo, rangeAnchorMs);
    if (from) next.from = from;
    if (to) next.to = to;
    if (category !== 'all') next.category = category;
    if (canFilterAnyDepartment && departmentId !== 'all') next.departmentId = departmentId;
    if (status !== 'all') next.status = status;
    if (debouncedSearch) next.search = debouncedSearch;
    return next;
  }, [
    dateRange,
    customFrom,
    customTo,
    rangeAnchorMs,
    category,
    canFilterAnyDepartment,
    departmentId,
    status,
    debouncedSearch,
  ]);

  const liveFilter = useMemo(() => {
    const next = {};
    if (category !== 'all') next.category = category;
    if (canFilterAnyDepartment && departmentId !== 'all') next.departmentId = departmentId;
    if (status !== 'all') next.status = status;
    if (debouncedSearch) next.search = debouncedSearch;
    return Object.keys(next).length > 0 ? next : undefined;
  }, [category, canFilterAnyDepartment, departmentId, status, debouncedSearch]);

  const queryVariables = useMemo(
    () => ({
      filter: Object.keys(filter).length > 0 ? filter : undefined,
      limit: PAGE_SIZE,
    }),
    [filter]
  );

  const subscriptionVariables = useMemo(
    () => ({ filter: liveFilter }),
    [liveFilter]
  );

  const resetPaginationAndLive = useCallback(() => {
    loadMoreReqRef.current += 1;
    setLoadingMore(false);
    setExtraItems([]);
    setCursorOverride(undefined);
    setHasMoreOverride(undefined);
    setLiveEvents([]);
    setPendingLiveEvents([]);
    setSubError(false);
  }, []);

  useEffect(() => {
    resetPaginationAndLive();
  }, [filter, resetPaginationAndLive]);

  const { data, loading, error, refetch } = useQuery(AUDIT_EVENTS_QUERY, {
    variables: queryVariables,
    skip: permsLoading || isViewDenied || Boolean(customRangeError),
    fetchPolicy: 'cache-and-network',
  });

  const parsedError = useMemo(() => parseApolloError(error), [error]);
  const visibleError = parsedError && !parsedError.isAbort ? parsedError : null;
  const displayError = isViewDenied
    ? { isForbidden: true, message: ACCESS_RESTRICTED_MESSAGE }
    : visibleError;

  const { data: catalogData } = useQuery(AUDIT_ACTION_CATALOG_QUERY, {
    skip: permsLoading || isViewDenied || Boolean(parsedError?.isForbidden),
    fetchPolicy: 'cache-first',
  });

  const categoryOptions = useMemo(
    () => buildCategoryOptions(catalogData?.auditActionCatalog),
    [catalogData]
  );

  const isLiveEligible =
    !permsLoading &&
    !isViewDenied &&
    (dateRange !== 'custom' || !customTo) &&
    !parsedError?.isForbidden &&
    !customRangeError;

  const pageOneItems = useMemo(() => data?.auditEvents?.items || [], [data]);

  const items = useMemo(
    () => deduplicateEvents([liveEvents, pageOneItems, extraItems]),
    [liveEvents, pageOneItems, extraItems]
  );

  const itemsIdSetRef = useRef(new Set());
  itemsIdSetRef.current = new Set(items.map((ev) => ev.id));

  useSubscription(AUDIT_EVENT_CREATED_SUBSCRIPTION, {
    variables: subscriptionVariables,
    skip: !isLiveEligible,
    onData: ({ data: subResult }) => {
      setSubError(false);
      const created = subResult?.data?.auditEventCreated;
      if (!created?.id) return;
      if (itemsIdSetRef.current.has(created.id)) return;

      const shouldBuffer =
        (typeof window !== 'undefined' && window.scrollY >= 120) ||
        extraItemsCountRef.current > 0 ||
        pendingLiveCountRef.current > 0;

      if (!shouldBuffer) {
        setLiveEvents((prev) => {
          if (prev.some((ev) => ev.id === created.id)) return prev;
          return [created, ...prev];
        });
      } else {
        setPendingLiveEvents((prev) => {
          if (prev.some((ev) => ev.id === created.id)) return prev;
          return [created, ...prev];
        });
      }
    },
    onError: (subErr) => {
      setSubError(true);
      debug.warn('subscription', 'Audit event subscription error', subErr);
    },
  });

  const rawTotalCount = data?.auditEvents?.totalCount;
  const liveOnlyCount = useMemo(() => {
    if (liveEvents.length === 0) return 0;
    const known = new Set(pageOneItems.map((ev) => ev.id));
    return liveEvents.filter((ev) => ev?.id && !known.has(ev.id)).length;
  }, [liveEvents, pageOneItems]);
  const totalCount =
    rawTotalCount != null ? rawTotalCount + liveOnlyCount : null;
  const nextCursor =
    cursorOverride !== undefined ? cursorOverride : data?.auditEvents?.nextCursor;
  const hasMore =
    hasMoreOverride !== undefined ? hasMoreOverride : Boolean(data?.auditEvents?.hasMore);

  const hasActiveFilters =
    dateRange !== DEFAULT_DATE_RANGE ||
    category !== 'all' ||
    (canFilterAnyDepartment && departmentId !== 'all') ||
    status !== 'all' ||
    searchInput.trim().length > 0;

  const handleClearFilters = useCallback(() => {
    setDateRange(DEFAULT_DATE_RANGE);
    setCustomFrom('');
    setCustomTo('');
    setCategory('all');
    setDepartmentId('all');
    setStatus('all');
    setSearchInput('');
    setDebouncedSearch('');
    setRangeAnchorMs(Date.now());
  }, []);

  const handleRefresh = useCallback(async () => {
    resetPaginationAndLive();
    if (dateRange === 'all' || dateRange === 'custom') {
      if (isViewDenied || customRangeError) return;
      try {
        await refetch();
      } catch (err) {
        const parsed = parseApolloError(err);
        if (!parsed?.isAbort) {
          debug.warn('refresh', 'Failed to refresh audit events', err);
        }
      }
    } else {
      setRangeAnchorMs(Date.now());
    }
  }, [customRangeError, dateRange, isViewDenied, refetch, resetPaginationAndLive]);

  const handleRevealPendingLive = useCallback(() => {
    if (pendingLiveEvents.length === 0) return;
    setLiveEvents((prev) => sortEventsDesc(deduplicateEvents([pendingLiveEvents, prev])));
    setPendingLiveEvents([]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [pendingLiveEvents]);

  const handleLoadMore = useCallback(async () => {
    if (!hasMore || !nextCursor || loadingMore || isViewDenied || customRangeError) return;
    const reqId = ++loadMoreReqRef.current;
    setLoadingMore(true);
    try {
      const res = await client.query({
        query: AUDIT_EVENTS_QUERY,
        variables: {
          filter: Object.keys(filter).length > 0 ? filter : undefined,
          cursor: { timestamp: nextCursor.timestamp, id: nextCursor.id },
          limit: PAGE_SIZE,
        },
        fetchPolicy: 'network-only',
        errorPolicy: 'none',
      });
      if (reqId !== loadMoreReqRef.current) return;
      if (res.error) throw res.error;
      const connection = res?.data?.auditEvents;
      const incoming = connection?.items || [];
      setExtraItems((prev) => deduplicateEvents([prev, incoming]));
      setCursorOverride(connection?.nextCursor ?? null);
      setHasMoreOverride(Boolean(connection?.hasMore));
    } catch (err) {
      if (reqId !== loadMoreReqRef.current) return;
      const parsed = parseApolloError(err);
      if (!parsed?.isAbort) {
        debug.warn('pagination', 'Failed to load more audit events', err);
        toast({
          title: 'Could not load more events',
          description: parsed?.message || 'Try clicking Load more again.',
          variant: 'error',
        });
      }
    } finally {
      if (reqId === loadMoreReqRef.current) {
        setLoadingMore(false);
      }
    }
  }, [customRangeError, filter, hasMore, isViewDenied, loadingMore, nextCursor, toast]);

  const handleExport = useCallback(
    async (opts) => {
      if (exportingRef.current) return;
      const useCurrentFilter = opts?.currentFilterOnly !== false;
      if (useCurrentFilter && customRangeError) {
        toast({
          title: 'Invalid date range',
          description: customRangeError,
          variant: 'error',
        });
        return;
      }

      const format = opts?.format || 'csv';
      const activeFilter = useCurrentFilter ? filter : {};
      if (activeFilter.from && activeFilter.to) {
        const spanMs = new Date(activeFilter.to).getTime() - new Date(activeFilter.from).getTime();
        if (Number.isFinite(spanMs) && spanMs > MAX_EXPORT_RANGE_MS) {
          toast({
            title: 'Date range too large',
            description: 'Exports are limited to a maximum of 366 days. Narrow your date range and try again.',
            variant: 'error',
          });
          return;
        }
      }

      exportingRef.current = true;
      setExporting(true);
      const qs = buildExportQueryString(activeFilter, format);
      const url = `${getBackendBaseUrl()}/api/audit/export?${qs}`;

      try {
        const token = await getValidAccessToken();
        const res = await fetch(url, {
          method: 'GET',
          credentials: 'include',
          headers: token ? { Authorization: token } : {},
        });

        if (!res.ok) {
          let message = `Export failed (HTTP ${res.status}).`;
          try {
            const payload = await res.json();
            if (payload?.message || payload?.error) {
              message = payload.message || payload.error;
            }
          } catch {
            // Non-JSON error body
          }
          toast({
            title: 'Audit export failed',
            description: message,
            variant: 'error',
          });
          return;
        }

        const blob = await res.blob();
        const fallbackName = `infinibay-audit.${format}`;
        const filename = parseContentDispositionFilename(
          res.headers.get('Content-Disposition'),
          fallbackName
        );
        const objectUrl = window.URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);

        toast({
          title: 'Export downloaded',
          description: `Saved ${filename}.`,
          variant: 'success',
        });
      } catch (err) {
        debug.warn('export', 'Audit export request failed', err);
        toast({
          title: 'Audit export failed',
          description: 'Could not reach the export endpoint. Check your connection and try again.',
          variant: 'error',
        });
      } finally {
        exportingRef.current = false;
        setExporting(false);
      }
    },
    [customRangeError, filter, toast]
  );

  const helpConfig = useMemo(
    () => ({
      title: 'Events & Audit Log',
      description: 'Unified, immutable audit log and live operational stream across your fleet.',
      icon: <Activity size={20} />,
      sections: [
        {
          id: 'live-and-persisted',
          title: 'Live & persisted stream',
          icon: <Radio size={16} />,
          content: (
            <p>
              Every audited action is stored permanently in PostgreSQL and streamed over GraphQL
              WebSockets. New events appear at the top when you are viewing the top of the feed, or
              buffer into a notification pill while you browse older pages.
            </p>
          ),
        },
        {
          id: 'filtering-and-scoping',
          title: 'Filtering & scoping',
          icon: <Filter size={16} />,
          content: (
            <p>
              Filters run on the server across the full history using date range, category,
              department (for operators with global <strong>audit:view</strong> scope), status, and
              free-text search. Use <strong>Load more</strong> to page beyond the initial 50 rows.
            </p>
          ),
        },
        {
          id: 'export-and-integrity',
          title: 'Export & integrity',
          icon: <Download size={16} />,
          content: (
            <p>
              Operators with <strong>audit:export</strong> can stream matching records to CSV or
              NDJSON. Click any row to inspect the actor, origin IP, request ID, before/after diff,
              and optional SHA-256 hash-chain digest.
            </p>
          ),
        },
      ],
      quickTips: [
        'Click any table row or timeline entry to open the full detail drawer with diffs and metadata',
        'Use the Status filter to quickly isolate DENIED or FAILURE events',
        'Exports respect your active filters and record an audit.exported event for compliance',
      ],
    }),
    []
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/' },
        { label: 'Events', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Events help',
    },
    [helpConfig]
  );

  const columns = useMemo(
    () => [
      {
        id: 'time',
        header: 'Time',
        width: 130,
        cell: ({ row }) => (
          <Timestamp value={row.timestamp} className="font-mono text-xs text-fg-muted" />
        ),
      },
      {
        id: 'actor',
        header: 'Actor',
        width: 210,
        cell: ({ row }) => {
          const actor = getActorDisplay(row);
          return (
            <div className="flex flex-col gap-0.5 min-w-0">
              {actor.isNonUser ? (
                <div className="flex items-center gap-1.5 min-w-0">
                  <Badge tone="neutral">{actor.badge}</Badge>
                  {actor.primary !== actor.badge ? (
                    <span className="text-xs text-fg truncate">{actor.primary}</span>
                  ) : null}
                </div>
              ) : (
                <span className="text-sm text-fg truncate">{actor.primary}</span>
              )}
              {actor.secondary ? (
                <span className="text-xs text-fg-subtle truncate">{actor.secondary}</span>
              ) : null}
            </div>
          );
        },
      },
      {
        id: 'action',
        header: 'Action',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <Badge tone="neutral" className="font-mono text-xs">
                {row.action}
              </Badge>
            </div>
            {row.summary ? (
              <span className="text-xs text-fg-muted truncate">{row.summary}</span>
            ) : null}
          </div>
        ),
      },
      {
        id: 'resource',
        header: 'Resource',
        width: 180,
        cell: ({ row }) =>
          row.resourceName || row.resourceType ? (
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-sm text-fg truncate">
                {row.resourceName || row.resourceId || '—'}
              </span>
              {row.resourceType ? (
                <span className="text-xs text-fg-subtle truncate">{row.resourceType}</span>
              ) : null}
            </div>
          ) : (
            <span className="text-xs text-fg-subtle">—</span>
          ),
      },
      {
        id: 'department',
        header: 'Department',
        width: 150,
        cell: ({ row }) =>
          row.departmentName ? (
            <span className="text-sm text-fg truncate">{row.departmentName}</span>
          ) : (
            <span className="text-xs text-fg-subtle">Global</span>
          ),
      },
      {
        id: 'status',
        header: 'Status',
        width: 140,
        minWidth: 130,
        align: 'end',
        cell: ({ row }) => (
          <Badge tone={statusToTone(row.status)} className="shrink-0 whitespace-nowrap">
            {row.status}
          </Badge>
        ),
      },
    ],
    []
  );

  const chip = wsStatusToChip(subError ? 'degraded' : wsStatus, isLiveEligible);
  const isInitialLoading =
    (permsLoading || loading) && items.length === 0 && !displayError && !customRangeError;

  let bodyContent;
  if (isInitialLoading) {
    bodyContent = (
      <div className="rounded-md border border-border-subtle bg-surface-raised p-4">
        <ResponsiveStack direction="col" gap={2}>
          <Skeleton height={44} />
          <Skeleton height={44} />
          <Skeleton height={44} />
          <Skeleton height={44} />
          <Skeleton height={44} />
          <Skeleton height={44} />
        </ResponsiveStack>
      </div>
    );
  } else if (items.length === 0 && !displayError && !customRangeError) {
    bodyContent = (
      <div className="rounded-md border border-border-subtle bg-surface-raised p-8">
        {hasActiveFilters ? (
          <EmptyState
            icon={<Search size={22} />}
            title="No events match your filters"
            description="Try widening the date range, clearing the search query, or resetting your active filters."
            actions={
              <Button variant="secondary" size="sm" onClick={handleClearFilters}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<Clock size={22} />}
            title="No audit events recorded yet"
            description="Actions performed by operators and background services will be recorded here automatically."
          />
        )}
      </div>
    );
  } else if (items.length === 0 && (displayError || customRangeError)) {
    bodyContent = null;
  } else if (viewMode === 'timeline') {
    bodyContent = (
      <div className="rounded-md border border-border-subtle bg-surface-raised p-3">
        <AuditLog>
          {items.map((ev) => {
            const actor = getActorDisplay(ev);
            return (
              <AuditEntry
                key={ev.id}
                actor={{ name: actor.primary }}
                verb={ev.action}
                target={
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span className="truncate">{ev.summary || ev.resourceName || '—'}</span>
                    <Badge tone={statusToTone(ev.status)} className="shrink-0">
                      {ev.status}
                    </Badge>
                  </span>
                }
                at={ev.timestamp}
                severity={severityToAuditLogSeverity(ev.severity)}
                kind={ev.category}
                expandable={false}
                onClick={() => setSelectedEvent(ev)}
              />
            );
          })}
        </AuditLog>
      </div>
    );
  } else {
    bodyContent = (
      <DataTable
        rows={items}
        columns={columns}
        rowId={(r) => r.id}
        onRowClick={setSelectedEvent}
        mode="server"
        totalCount={totalCount ?? items.length}
        hidePagination
        defaultDensity="comfortable"
      />
    );
  }

  return (
    <Page>
      <ResponsiveStack direction="col" gap={4}>
        <PageHeader
          title="Events"
          count={totalCount != null ? pluralize(totalCount, 'event') : undefined}
          description="Unified, immutable audit log and live operational stream."
          secondary={
            <ResponsiveStack direction="row" gap={2} align="center">
              <StatusChip status={chip.status} label={chip.label} />
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRefresh}
                disabled={loading || isViewDenied || Boolean(customRangeError)}
              >
                <RefreshCw size={14} />
                Refresh
              </Button>
              {canExportAudit ? (
                <ExportMenu
                  formats={['csv', 'ndjson']}
                  onExport={handleExport}
                  label={exporting ? 'Exporting…' : 'Export'}
                  disabled={exporting}
                  defaults={{ includeHeaders: true, allColumns: true }}
                  disable={{ includeHeaders: true, allColumns: true }}
                />
              ) : null}
            </ResponsiveStack>
          }
          filters={
            <div className="flex flex-wrap items-center gap-2 w-full">
              <div className="w-36">
                <Select
                  size="sm"
                  aria-label="Date range"
                  value={dateRange}
                  onChange={(val) => {
                    setDateRange(val);
                    setRangeAnchorMs(Date.now());
                  }}
                  options={DATE_RANGE_OPTIONS}
                  menuWidth="auto"
                />
              </div>

              {dateRange === 'custom' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="datetime-local"
                    aria-label="From date and time"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="h-8 rounded-md border border-border-default bg-surface-panel px-2 text-xs text-fg outline-none focus:border-accent"
                  />
                  <span className="text-xs text-fg-subtle">to</span>
                  <input
                    type="datetime-local"
                    aria-label="To date and time"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="h-8 rounded-md border border-border-default bg-surface-panel px-2 text-xs text-fg outline-none focus:border-accent"
                  />
                </div>
              ) : null}

              <div className="w-40">
                <Select
                  size="sm"
                  aria-label="Category"
                  value={category}
                  onChange={setCategory}
                  options={categoryOptions}
                  menuWidth="auto"
                />
              </div>

              {canFilterAnyDepartment ? (
                <div className="w-44">
                  <Select
                    size="sm"
                    aria-label="Department"
                    value={departmentId}
                    onChange={setDepartmentId}
                    options={departmentOptions}
                    menuWidth="auto"
                  />
                </div>
              ) : null}

              <div className="w-36">
                <Select
                  size="sm"
                  aria-label="Status"
                  value={status}
                  onChange={setStatus}
                  options={STATUS_OPTIONS}
                  menuWidth="auto"
                />
              </div>

              <div className="w-full sm:w-64 sm:ml-auto">
                <TextField
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search actor, resource, action…"
                  aria-label="Search audit events"
                  icon={<Search size={14} />}
                />
              </div>

              {hasActiveFilters ? (
                <Button size="sm" variant="ghost" onClick={handleClearFilters}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          }
        />

        {displayError ? (
          <Alert
            tone={displayError.isForbidden ? 'warning' : 'danger'}
            title={
              displayError.isForbidden
                ? 'Access restricted'
                : 'Could not load audit events'
            }
            actions={
              !displayError.isForbidden ? (
                <Button size="sm" variant="secondary" onClick={handleRefresh}>
                  Retry
                </Button>
              ) : null
            }
          >
            {displayError.message}
          </Alert>
        ) : customRangeError ? (
          <Alert tone="warning" title="Invalid date range">
            {customRangeError}
          </Alert>
        ) : null}

        <div className="sticky top-14 z-10 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border-subtle bg-surface-raised px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <Database size={15} className="text-fg-muted shrink-0" />
            <span className="text-fg-muted">
              Showing{' '}
              <span className="font-semibold text-fg font-mono">
                {formatCount(items.length)}
              </span>
              {totalCount != null ? (
                <>
                  {' '}
                  of{' '}
                  <span className="font-semibold text-fg font-mono">
                    {formatCount(totalCount)}
                  </span>{' '}
                  {totalCount === 1 ? 'event' : 'events'}
                </>
              ) : (
                <>{items.length === 1 ? ' event' : ' events'}</>
              )}
            </span>
            <Badge tone="info" className="whitespace-nowrap">
              Live + Persisted
            </Badge>
            {pendingLiveEvents.length > 0 ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={handleRevealPendingLive}
              >
                <ArrowUp size={13} />
                {formatCount(pendingLiveEvents.length)} new{' '}
                {pendingLiveEvents.length === 1 ? 'event' : 'events'}
              </Button>
            ) : null}
          </div>

          <SegmentedControl
            size="sm"
            value={viewMode}
            onChange={setViewMode}
            items={[
              { value: 'table', label: 'Table', icon: <Table2 size={13} /> },
              { value: 'timeline', label: 'Timeline', icon: <Activity size={13} /> },
            ]}
          />
        </div>

        {bodyContent}

        {hasMore && !isInitialLoading && !displayError && !customRangeError ? (
          <div className="flex justify-center pt-1">
            <Button
              variant="secondary"
              size="sm"
              loading={loadingMore}
              onClick={handleLoadMore}
            >
              Load more
            </Button>
          </div>
        ) : null}
      </ResponsiveStack>

      <AuditDetailDrawer
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
      />
    </Page>
  );
}
