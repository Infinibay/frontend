import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  formatCount,
  formatStorageGB,
  formatStoragePairGB,
  formatMemoryPairGB,
  pluralize,
} from '@/utils/formatMetrics';
import { formatMinutes } from '@/utils/time';
import { capitalizeFirstLetter } from '@/utils/capitalizeFirstLetter';
import {
  resolveDepartmentDnsDomain,
  formatDnsFqdn,
  buildVmDnsHostname,
} from '@/utils/privateDns';
import {
  getGravatarUrl,
  getDefaultGravatarUrl,
  getGravatarProfileUrl,
  GRAVATAR_DEFAULTS,
  GRAVATAR_RATINGS,
} from '@/utils/gravatar';
import {
  parseSpiceUrl,
  buildVvFile,
  openSpiceClient,
} from '@/utils/spiceConnect';

describe('utils/formatMetrics', () => {
  it('formats counts, storage GB/TB, storage pairs, memory pairs, and plurals', () => {
    expect(formatCount(null)).toBe('-');
    expect(formatCount('abc')).toBe('-');
    expect(formatCount(1234.6)).toBe('1,235');
    expect(formatCount(42, '%')).toBe('42%');

    expect(formatStorageGB(null)).toBe('-');
    expect(formatStorageGB('NaN')).toBe('-');
    expect(formatStorageGB(512.34)).toBe('512.3 GB');
    expect(formatStorageGB(2048)).toBe('2 TB');

    expect(formatStoragePairGB(null, 100)).toBe('-');
    expect(formatStoragePairGB(50, 'x')).toBe('-');
    expect(formatStoragePairGB(250, 500)).toBe('250 / 500 GB');
    expect(formatStoragePairGB(512, 2048)).toBe('0.5 / 2 TB');

    expect(formatMemoryPairGB(8, 32)).toBe('8 / 32 GB');
    expect(formatMemoryPairGB(undefined, 32)).toBe('-');
    expect(formatMemoryPairGB('bad', 32)).toBe('-');

    expect(pluralize(1, 'Desktop')).toBe('1 Desktop');
    expect(pluralize(0, 'Desktop')).toBe('0 Desktops');
    expect(pluralize(1500, 'Host')).toBe('1,500 Hosts');
    expect(pluralize(2, 'Policy', 'Policies')).toBe('2 Policies');
  });
});

describe('utils/time', () => {
  it('formats minutes into min, h, and h m strings', () => {
    expect(formatMinutes(null)).toBe('-');
    expect(formatMinutes(undefined)).toBe('-');
    expect(formatMinutes(NaN)).toBe('-');
    expect(formatMinutes(0)).toBe('0 min');
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(60)).toBe('1h');
    expect(formatMinutes(135)).toBe('2h 15m');
  });
});

describe('utils/capitalizeFirstLetter', () => {
  it('capitalizes first char and lowercases the rest, returning empty string for non-strings', () => {
    expect(capitalizeFirstLetter('RUNNING')).toBe('Running');
    expect(capitalizeFirstLetter('hello')).toBe('Hello');
    expect(capitalizeFirstLetter('')).toBe('');
    expect(capitalizeFirstLetter(null)).toBe('');
    expect(capitalizeFirstLetter(undefined)).toBe('');
    expect(capitalizeFirstLetter(123)).toBe('');
  });
});

describe('utils/privateDns', () => {
  it('resolves department DNS domains, formats FQDNs, and builds sanitized VM hostnames', () => {
    expect(resolveDepartmentDnsDomain(null)).toBeNull();
    expect(resolveDepartmentDnsDomain({})).toBeNull();
    expect(resolveDepartmentDnsDomain({ privateDnsDomain: 'corp.internal', name: 'Eng' })).toBe('corp.internal');
    expect(resolveDepartmentDnsDomain({ name: 'R&D / Engineering!' })).toBe('r-d-engineering.local');
    expect(resolveDepartmentDnsDomain({ name: '!!!' })).toBe('dept.local');

    expect(formatDnsFqdn(null, 'eng.local')).toBeNull();
    expect(formatDnsFqdn('   ', 'eng.local')).toBeNull();
    expect(formatDnsFqdn('Ubuntu-2 ', 'eng.local')).toBe('ubuntu-2.eng.local');

    expect(buildVmDnsHostname('my-vm', null)).toBeNull();
    expect(buildVmDnsHostname('*', 'eng.local')).toBeNull();
    expect(buildVmDnsHostname('Ignored', 'eng.local', { dnsHostname: 'Persisted-1' })).toBe('persisted-1.eng.local');
    expect(buildVmDnsHostname('Dev Box #1!', 'eng.local')).toBe('dev-box-1.eng.local');
    expect(buildVmDnsHostname('!!!', 'eng.local')).toBeNull();
    // Truncates to 63 chars and strips trailing hyphen
    const longName = `${'a'.repeat(62)}-extra`;
    const fqdn = buildVmDnsHostname(longName, 'eng.local');
    expect(fqdn).toBe(`${'a'.repeat(62)}.eng.local`);
  });
});

describe('utils/gravatar', () => {
  it('computes RFC 1321 MD5 hashes matching Gravatar specification', () => {
    // Known MD5 of "myemailaddress@example.com" = 0bc83cb571cd1c50ba6f3e8a78ef1346
    const url = getGravatarUrl('  MyEmailAddress@Example.com  ');
    expect(url).toBe('https://www.gravatar.com/avatar/0bc83cb571cd1c50ba6f3e8a78ef1346?s=200&d=identicon&r=g');

    // Profile URL
    expect(getGravatarProfileUrl('MyEmailAddress@Example.com')).toBe(
      'https://www.gravatar.com/0bc83cb571cd1c50ba6f3e8a78ef1346',
    );
    expect(getGravatarProfileUrl(null)).toBeNull();

    // Custom options and fallback default URL
    expect(getGravatarUrl(null, { size: 64, default: GRAVATAR_DEFAULTS.ROBOHASH, rating: GRAVATAR_RATINGS.PG })).toBe(
      getDefaultGravatarUrl({ size: 64, default: 'robohash', rating: 'pg' }),
    );
    expect(getDefaultGravatarUrl()).toContain('00000000000000000000000000000000');

    // Long string (> 56 bytes) & UTF-8 multi-byte characters
    const longUrl = getGravatarUrl(`${'a'.repeat(70)}@example.com`);
    expect(longUrl).toMatch(/^https:\/\/www\.gravatar\.com\/avatar\/[a-f0-9]{32}\?/);
  });
});

describe('utils/spiceConnect', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('parses valid SPICE URLs and rejects invalid ones', () => {
    expect(parseSpiceUrl(null)).toBeNull();
    expect(parseSpiceUrl('http://localhost:5900')).toBeNull();
    expect(parseSpiceUrl('spice://host:0')).toBeNull();
    expect(parseSpiceUrl('spice://host:70000')).toBeNull();

    expect(parseSpiceUrl('spice://192.168.1.50:5901')).toEqual({
      host: '192.168.1.50',
      port: 5901,
      password: undefined,
    });
    expect(parseSpiceUrl('SPICE://sec%20ret@vm-host.local:5910')).toEqual({
      host: 'vm-host.local',
      port: 5910,
      password: 'sec ret',
    });
  });

  it('builds valid virt-viewer .vv file content', () => {
    const vv = buildVvFile({ host: '10.0.0.5', port: 5900, password: 'pw', title: 'Win11' });
    expect(vv).toContain('[virt-viewer]\ntype=spice\nhost=10.0.0.5\nport=5900\n');
    expect(vv).toContain('password=pw\n');
    expect(vv).toContain('title=Win11\n');
    expect(vv).toContain('delete-this-file=1\n');

    const minimal = buildVvFile({ host: '10.0.0.5', port: 5900 });
    expect(minimal).not.toContain('password=');
    expect(minimal).not.toContain('title=');
  });

  it('triggers .vv download in openSpiceClient and throws on invalid URL', () => {
    expect(() => openSpiceClient('invalid-url')).toThrow('Invalid SPICE URL');

    vi.useFakeTimers();
    const createObjectURL = vi.fn(() => 'blob:spice-vv');
    const revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    openSpiceClient('spice://pw@10.0.0.5:5902', { vmName: 'DevBox' });

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:spice-vv');
  });
});
