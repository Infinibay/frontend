import { describe, it, expect, vi, afterEach } from 'vitest';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client';
import {
  normalizeMachine,
  formatVramRangeGb,
  extractActionError,
} from '@/app/desktops/hooks/desktopNormalizer';
import { extractGqlError, isAbortError } from '@/app/desktops/[id]/utils/gqlErrors';
import {
  computeDateBounds,
  formatCategoryLabel,
  buildCategoryOptions,
  statusToTone,
  severityToTone,
  severityToAuditLogSeverity,
  wsStatusToChip,
  getActorDisplay,
  formatUtcTimestamp,
  formatLocalTimestamp,
  parseApolloError,
  buildExportQueryString,
  parseContentDispositionFilename,
  deduplicateEvents,
  sortEventsDesc,
} from '@/app/events/_components/audit-utils';
import { timeAgo } from '@/app/identity/[id]/_components/utils';

describe('app/desktops/hooks/desktopNormalizer', () => {
  it('normalizes VM status, golden lock, installing state, RAM MB->GB, GPU modes, and owner fields', () => {
    expect(normalizeMachine(null)).toBeNull();

    const sharedGpu = normalizeMachine({
      id: 'vm-1',
      name: 'Render-01',
      status: 'running',
      setupComplete: true,
      os: 'windows11',
      configuration: { cores: 8, ram: 16384, storage: 200, graphic: 'infinigpu://10.0.0.5:7000', gpuVramMinMb: 4096, gpuVramMaxMb: 12288 },
      user: { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@co.com' },
      department: { id: 'd1', name: 'AI', ipSubnet: '10.10.0.0/24' },
      localIP: '10.10.0.5',
    });
    expect(sharedGpu).toMatchObject({
      statusGroup: 'running',
      chipStatus: 'online',
      isReady: true,
      ramGB: 16,
      gpuMode: 'shared',
      ownerName: 'Ada Lovelace',
      departmentName: 'AI',
      localIp: '10.10.0.5',
    });

    const installing = normalizeMachine({ id: 'vm-2', name: 'New', status: 'running', setupComplete: false });
    expect(installing).toMatchObject({ isInstalling: true, isReady: false, chipStatus: 'provisioning', chipLabel: 'Installing…' });

    const building = normalizeMachine({ id: 'vm-2b', name: 'BuildingWin11', status: 'building', setupComplete: false });
    expect(building).toMatchObject({
      statusGroup: 'building',
      chipStatus: 'building',
      isBuilding: true,
      isTransitioning: true,
      isRunning: false,
      isReady: false,
    });

    const locked = normalizeMachine({ id: 'vm-3', name: 'Capture', status: 'off', goldenImageBuildId: 'gi-1' });
    expect(locked).toMatchObject({ statusGroup: 'locked', chipStatus: 'locked', isLocked: true });

    const vfio = normalizeMachine({
      id: 'vm-4',
      name: 'Passthrough',
      status: 'paused',
      configuration: { gpuMode: 'vfio', assignedGpuBus: '01:00.0' },
    });
    expect(vfio).toMatchObject({ statusGroup: 'paused', chipStatus: 'degraded', gpuMode: 'vfio' });

    expect(formatVramRangeGb(2048, 8192)).toBe('2–8G');
    expect(formatVramRangeGb(1536, 4096)).toBe('1.5–4G');

    expect(extractActionError(null, 'Fallback')).toBe('Fallback');
    expect(extractActionError('Raw error')).toBe('Raw error');
    expect(extractActionError({ errors: [{ message: 'GQL fail' }] })).toBe('GQL fail');
    expect(extractActionError({ bodyText: JSON.stringify({ error: 'HTTP fail' }) })).toBe('HTTP fail');
  });
});

describe('app/desktops/[id]/utils/gqlErrors', () => {
  it('extracts user-friendly messages and ignores AbortError', () => {
    const abort = Object.assign(new Error('aborted'), { name: 'AbortError' });
    expect(isAbortError(abort)).toBe(true);
    expect(extractGqlError(abort)).toBeNull();

    const timeout = Object.assign(new Error('Request timed out'), { name: 'TimeoutError' });
    expect(extractGqlError(timeout)).toContain('longer than expected');

    const forbidden = new CombinedGraphQLErrors({ errors: [{ message: '', extensions: { code: 'FORBIDDEN' } }] });
    expect(extractGqlError(forbidden)).toContain('do not have permission');

    const serverErr = new ServerError('502', {
      response: new Response(null, { status: 502 }),
      bodyText: JSON.stringify({ message: 'Backend restarting' }),
    });
    expect(extractGqlError(serverErr)).toBe('Backend restarting');

    expect(extractGqlError(new Error('Failed to fetch'))).toContain('Connection to the Infinibay API');
    expect(extractGqlError('Custom text')).toBe('Custom text');
  });
});

describe('app/events/_components/audit-utils & identity/utils', () => {
  afterEach(() => vi.useRealTimers());

  it('computes date bounds, category options, tones, ws chips, actors, timestamps, errors, exports, and dedupe/sort', () => {
    const anchor = Date.parse('2026-06-10T12:00:00Z');
    expect(computeDateBounds('all', null, null, anchor)).toEqual({ from: undefined, to: undefined });
    expect(computeDateBounds('24h', null, null, anchor).from).toBe('2026-06-09T12:00:00.000Z');
    expect(computeDateBounds('custom', '2026-06-01', '2026-06-05', anchor)).toMatchObject({
      from: expect.stringContaining('2026-06-01'),
      to: expect.stringContaining('2026-06-05'),
    });

    expect(formatCategoryLabel('policy')).toBe('Policies & RBAC');
    expect(formatCategoryLabel('custom_domain')).toBe('Custom Domain');
    expect(formatCategoryLabel('')).toBe('Unknown');

    const opts = buildCategoryOptions(['custom_cat.create', 'auth.login']);
    expect(opts[0]).toEqual({ value: 'all', label: 'All categories' });
    expect(opts.some((o) => o.value === 'custom_cat')).toBe(true);

    expect(statusToTone('SUCCESS')).toBe('success');
    expect(statusToTone('FAILURE')).toBe('danger');
    expect(statusToTone('DENIED')).toBe('warning');
    expect(statusToTone('OTHER')).toBe('neutral');

    expect(severityToTone('ERROR')).toBe('danger');
    expect(severityToTone('WARNING')).toBe('warning');
    expect(severityToAuditLogSeverity('ERROR')).toBe('critical');
    expect(severityToAuditLogSeverity('WARNING')).toBe('warn');
    expect(severityToAuditLogSeverity('INFO')).toBe('info');

    expect(wsStatusToChip('connected', false).label).toBe('Paused (range)');
    expect(wsStatusToChip('connected', true).label).toBe('Live');
    expect(wsStatusToChip('connecting', true).status).toBe('provisioning');
    expect(wsStatusToChip('degraded', true).status).toBe('degraded');
    expect(wsStatusToChip('offline', true).status).toBe('offline');

    expect(getActorDisplay({ actorType: 'API_KEY', actorName: 'CI Bot' })).toMatchObject({
      isNonUser: true,
      badge: 'API KEY',
      primary: 'CI Bot',
    });
    expect(getActorDisplay({ actorType: 'USER', actorEmail: 'u@co.com', actorName: 'User' })).toMatchObject({
      isNonUser: false,
      primary: 'u@co.com',
      secondary: 'User',
    });

    expect(formatUtcTimestamp(null)).toBe('—');
    expect(formatUtcTimestamp('2026-06-10T12:00:00Z')).toBe('2026-06-10 12:00:00.000 UTC');
    expect(formatLocalTimestamp('invalid')).toBe('invalid');

    expect(parseApolloError(null)).toBeNull();
    expect(parseApolloError({ name: 'AbortError' }).isAbort).toBe(true);
    expect(parseApolloError({ name: 'TimeoutError' }).isTimeout).toBe(true);
    expect(
      parseApolloError(new CombinedGraphQLErrors({ errors: [{ message: 'denied', extensions: { code: 'FORBIDDEN' } }] })).isForbidden,
    ).toBe(true);
    expect(
      parseApolloError(new ServerError('403', { response: new Response(null, { status: 403 }), bodyText: '' })).isForbidden,
    ).toBe(true);

    expect(buildExportQueryString({ status: 'FAILURE', search: '  login ' }, 'csv')).toBe('format=csv&status=FAILURE&search=login');
    expect(parseContentDispositionFilename('attachment; filename="audit-2026.csv"', 'fb.csv')).toBe('audit-2026.csv');
    expect(parseContentDispositionFilename("attachment; filename*=UTF-8''audit%20log.json", 'fb.json')).toBe('audit log.json');
    expect(parseContentDispositionFilename('', 'fb.csv')).toBe('fb.csv');

    const deduped = deduplicateEvents([[{ id: '1', timestamp: '2026-06-01T00:00:00Z' }], [{ id: '1' }, { id: '2', timestamp: '2026-06-02T00:00:00Z' }]]);
    expect(deduped).toHaveLength(2);
    expect(sortEventsDesc(deduped).map((e) => e.id)).toEqual(['2', '1']);
  });

  it('timeAgo formats relative timestamps accurately', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-10T12:00:00Z'));
    expect(timeAgo(null)).toBe('-');
    expect(timeAgo('2026-06-10T11:59:50Z')).toBe('just now');
    expect(timeAgo('2026-06-10T11:45:00Z')).toBe('15m ago');
    expect(timeAgo('2026-06-10T09:00:00Z')).toBe('3h ago');
    expect(timeAgo('2026-06-07T12:00:00Z')).toBe('3d ago');
  });
});
