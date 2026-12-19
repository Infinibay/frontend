import { CombinedGraphQLErrors, ServerError } from '@apollo/client';

export const PAGE_SIZE = 50;
export const DEFAULT_DATE_RANGE = '7d';

export const DATE_RANGE_OPTIONS = [
  { value: '24h', label: 'Last 24h' },
  { value: '7d', label: 'Last 7d' },
  { value: '30d', label: 'Last 30d' },
  { value: '90d', label: 'Last 90d' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom' },
];

export const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'SUCCESS', label: 'Success' },
  { value: 'FAILURE', label: 'Failure' },
  { value: 'DENIED', label: 'Denied' },
];

export const CATEGORY_LABELS = {
  auth: 'Authentication',
  desktop: 'Desktops',
  snapshot: 'Snapshots',
  blueprint: 'Blueprints',
  department: 'Departments',
  policy: 'Policies & RBAC',
  user: 'Users',
  identity: 'Identity Providers',
  infinigpu: 'InfiniGPU',
  fixit: 'Fix-It',
  script: 'Scripts',
  firewall: 'Firewall',
  backup: 'Backups',
  settings: 'Settings',
  infrastructure: 'Infrastructure',
  audit: 'Audit',
  graphql: 'GraphQL',
};

export const KNOWN_CATEGORIES = [
  'auth',
  'desktop',
  'snapshot',
  'blueprint',
  'department',
  'policy',
  'user',
  'identity',
  'infinigpu',
  'fixit',
  'script',
  'firewall',
  'backup',
  'settings',
  'infrastructure',
  'audit',
];

const RANGE_HOURS = {
  '24h': 24,
  '7d': 24 * 7,
  '30d': 24 * 30,
  '90d': 24 * 90,
};

export function computeDateBounds(dateRange, customFrom, customTo, anchorMs) {
  if (dateRange === 'all') {
    return { from: undefined, to: undefined };
  }

  if (dateRange === 'custom') {
    const fromDate = customFrom ? new Date(customFrom) : null;
    const toDate = customTo ? new Date(customTo) : null;
    return {
      from: fromDate && !Number.isNaN(fromDate.getTime()) ? fromDate.toISOString() : undefined,
      to: toDate && !Number.isNaN(toDate.getTime()) ? toDate.toISOString() : undefined,
    };
  }

  const hours = RANGE_HOURS[dateRange];
  if (!hours) {
    return { from: undefined, to: undefined };
  }

  return {
    from: new Date(anchorMs - hours * 3600 * 1000).toISOString(),
    to: undefined,
  };
}

export function formatCategoryLabel(category) {
  if (!category) return 'Unknown';
  if (CATEGORY_LABELS[category]) return CATEGORY_LABELS[category];
  return category
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function buildCategoryOptions(catalogActions) {
  const set = new Set(KNOWN_CATEGORIES);
  if (Array.isArray(catalogActions)) {
    for (const action of catalogActions) {
      if (typeof action !== 'string') continue;
      const prefix = action.split('.')[0]?.trim();
      if (prefix) set.add(prefix);
    }
  }
  const sorted = [...set].sort((a, b) =>
    formatCategoryLabel(a).localeCompare(formatCategoryLabel(b))
  );
  return [
    { value: 'all', label: 'All categories' },
    ...sorted.map((cat) => ({ value: cat, label: formatCategoryLabel(cat) })),
  ];
}

export function statusToTone(status) {
  if (status === 'SUCCESS') return 'success';
  if (status === 'FAILURE') return 'danger';
  if (status === 'DENIED') return 'warning';
  return 'neutral';
}

export function severityToTone(severity) {
  if (severity === 'ERROR') return 'danger';
  if (severity === 'WARNING') return 'warning';
  return 'info';
}

export function severityToAuditLogSeverity(severity) {
  if (severity === 'ERROR') return 'critical';
  if (severity === 'WARNING') return 'warn';
  return 'info';
}

export function wsStatusToChip(wsStatus, isLiveEligible) {
  if (!isLiveEligible) {
    return { status: 'offline', label: 'Paused (range)' };
  }
  if (wsStatus === 'connected') {
    return { status: 'online', label: 'Live' };
  }
  if (wsStatus === 'connecting') {
    return { status: 'provisioning', label: 'Connecting…' };
  }
  if (wsStatus === 'degraded') {
    return { status: 'degraded', label: 'Degraded' };
  }
  return { status: 'offline', label: 'Offline' };
}

export function getActorDisplay(event) {
  const actorType = event?.actorType || 'SYSTEM';
  const isNonUser = actorType !== 'USER';
  if (isNonUser) {
    return {
      isNonUser: true,
      badge: actorType.replaceAll('_', ' '),
      primary: event?.actorName || event?.actorEmail || actorType.replaceAll('_', ' '),
      secondary: event?.actorEmail && event?.actorName ? event.actorEmail : null,
    };
  }
  return {
    isNonUser: false,
    badge: null,
    primary: event?.actorEmail || event?.actorName || 'Unknown user',
    secondary: event?.actorName && event?.actorEmail ? event.actorName : event?.actorRole || null,
  };
}

export function formatUtcTimestamp(timestamp) {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return String(timestamp);
  return date.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

export function formatLocalTimestamp(timestamp) {
  if (!timestamp) return '—';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return String(timestamp);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  });
}

export function parseApolloError(error) {
  if (!error) return null;

  if (error.name === 'AbortError') {
    return { message: '', code: 'ABORT', isAbort: true, isForbidden: false, isTimeout: false };
  }

  if (error.name === 'TimeoutError') {
    return {
      message: 'This is taking longer than expected. The request timed out — refresh before retrying.',
      code: 'TIMEOUT',
      isAbort: false,
      isForbidden: false,
      isTimeout: true,
    };
  }

  if (CombinedGraphQLErrors.is(error) && error.errors?.length > 0) {
    const first = error.errors[0];
    const code = first?.extensions?.code || '';
    const isForbidden = code === 'FORBIDDEN' || /forbidden|not authorized|missing .*permission/i.test(first?.message || '');
    return {
      message: isForbidden
        ? 'You do not have permission to view these audit events. Ask an administrator to grant audit:view.'
        : first.message || 'Could not load audit events.',
      code,
      isAbort: false,
      isForbidden,
      isTimeout: false,
    };
  }

  if (ServerError.is(error)) {
    let bodyMessage = '';
    try {
      const parsed = JSON.parse(error.bodyText || '');
      bodyMessage = parsed?.errors?.[0]?.message || parsed?.error || parsed?.message || '';
    } catch {
      // Non-JSON response body
    }
    return {
      message: bodyMessage || `Server returned HTTP ${error.statusCode || 'error'}.`,
      code: String(error.statusCode || 'SERVER_ERROR'),
      isAbort: false,
      isForbidden: error.statusCode === 403,
      isTimeout: false,
    };
  }

  return {
    message: error.message || 'An unexpected error occurred while loading audit events.',
    code: 'UNKNOWN',
    isAbort: false,
    isForbidden: false,
    isTimeout: false,
  };
}

export function buildExportQueryString(filter, format) {
  const params = new URLSearchParams();
  params.set('format', format);
  if (!filter) return params.toString();

  const keys = ['from', 'to', 'category', 'departmentId', 'status', 'search', 'action', 'actorId', 'resourceType', 'resourceId'];
  for (const key of keys) {
    const val = filter[key];
    if (val != null && String(val).trim() !== '') {
      params.set(key, String(val).trim());
    }
  }
  return params.toString();
}

export function parseContentDispositionFilename(header, fallback) {
  if (!header || typeof header !== 'string') return fallback;
  const utf8Match = header.match(/filename\*=UTF-8''([^;\s]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }
  const plainMatch = header.match(/filename="?([^";\n]+)"?/i);
  return plainMatch?.[1]?.trim() || fallback;
}

export function deduplicateEvents(lists) {
  const seen = new Set();
  const result = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item?.id || seen.has(item.id)) continue;
      seen.add(item.id);
      result.push(item);
    }
  }
  return result;
}

export function sortEventsDesc(events) {
  if (!Array.isArray(events)) return [];
  return [...events].sort((a, b) => {
    const diff = new Date(b?.timestamp).getTime() - new Date(a?.timestamp).getTime();
    if (Number.isFinite(diff) && diff !== 0) return diff;
    return String(b?.id ?? '').localeCompare(String(a?.id ?? ''));
  });
}
