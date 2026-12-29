import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client';
import { validateScriptInput } from '@/utils/validateScriptInput';
import { parseScriptError } from '@/utils/parseScriptError';
import {
  DISTRO_OPTIONS,
  TWEAK_PACKS,
  SIMPLE_MAINTENANCE_SCHEDULES,
  getScriptDistros,
  scriptMatchesVmOs,
  normalizeVmDistro,
  getTweakMeta,
} from '@/utils/tweakCatalog';

describe('utils/validateScriptInput', () => {
  it('handles missing/unknown types and boolean inputs', () => {
    expect(validateScriptInput(null, 'x')).toBeNull();
    expect(validateScriptInput({}, 'x')).toBeNull();
    expect(validateScriptInput({ type: 'unknown' }, 'x')).toBeNull();
    expect(validateScriptInput({ type: 'boolean', required: true }, false)).toBeNull();
  });

  it('validates text inputs (required, minLength, maxLength, pattern)', () => {
    expect(validateScriptInput({ type: 'text', required: true }, '')).toBe('This field is required');
    expect(validateScriptInput({ type: 'text', validation: { minLength: 3 } }, 'ab')).toBe('Minimum length is 3 characters');
    expect(validateScriptInput({ type: 'text', validation: { maxLength: 3 } }, 'abcd')).toBe('Maximum length is 3 characters');
    expect(
      validateScriptInput({ type: 'text', validation: { pattern: '^[a-z]+$', patternDescription: 'Lowercase only' } }, 'ABC'),
    ).toBe('Lowercase only');
    expect(validateScriptInput({ type: 'text', validation: { pattern: '^[a-z]+$' } }, '123')).toBe('Invalid format');
    expect(validateScriptInput({ type: 'text', required: true, validation: { minLength: 2, maxLength: 5, pattern: '^[a-z]+$' } }, 'abc')).toBeNull();
  });

  it('validates number inputs (required, NaN, min, max, step, integerOnly)', () => {
    expect(validateScriptInput({ type: 'number', required: true }, '')).toBe('This field is required');
    expect(validateScriptInput({ type: 'number', required: true }, 0)).toBeNull();
    expect(validateScriptInput({ type: 'number' }, 'abc')).toBe('Must be a valid number');
    expect(validateScriptInput({ type: 'number', validation: { min: 10 } }, 5)).toBe('Minimum value is 10');
    expect(validateScriptInput({ type: 'number', validation: { max: 10 } }, 15)).toBe('Maximum value is 10');
    expect(validateScriptInput({ type: 'number', validation: { step: 5, min: 0 } }, 7)).toBe('Value must be a multiple of 5');
    expect(validateScriptInput({ type: 'number', validation: { step: 0.1, min: 0 } }, 0.3)).toBeNull();
    expect(validateScriptInput({ type: 'number', validation: { integerOnly: true } }, 3.5)).toBe('Value must be an integer (no decimals)');
    expect(validateScriptInput({ type: 'number', validation: { min: 0, max: 100, step: 10, integerOnly: true } }, 20)).toBeNull();
  });

  it('validates email, url, password, select, multiselect, path, and textarea inputs', () => {
    expect(validateScriptInput({ type: 'email', required: true }, '')).toBe('This field is required');
    expect(validateScriptInput({ type: 'email' }, 'bad-email')).toBe('Please enter a valid email address');
    expect(validateScriptInput({ type: 'email' }, 'ops@infinibay.net')).toBeNull();

    expect(validateScriptInput({ type: 'url', required: true }, '')).toBe('This field is required');
    expect(validateScriptInput({ type: 'url' }, 'ftp://example.com')).toBe('Please enter a valid URL (http, https)');
    expect(validateScriptInput({ type: 'url', validation: { protocols: ['https:'] } }, 'https://example.com')).toBeNull();
    expect(validateScriptInput({ type: 'url' }, 'not a url')).toContain('Please enter a valid URL');

    expect(validateScriptInput({ type: 'password', required: true }, '')).toBe('This field is required');
    expect(validateScriptInput({ type: 'password', validation: { minLength: 8 } }, 'short')).toBe('Password must be at least 8 characters');
    expect(validateScriptInput({ type: 'password', validation: { minLength: 8 } }, 'StrongPass1')).toBeNull();

    expect(validateScriptInput({ type: 'select', required: true }, '')).toBe('Please select an option');
    expect(validateScriptInput({ type: 'select', options: [{ value: 'a' }, { value: 'b' }] }, 'c')).toBe('Invalid selection');
    expect(validateScriptInput({ type: 'select', options: ['a', 'b'] }, 'a')).toBeNull();

    expect(validateScriptInput({ type: 'multiselect', required: true }, [])).toBe('Please select at least one option');
    expect(validateScriptInput({ type: 'multiselect', validation: { minSelections: 2 } }, ['a'])).toBe('Please select at least 2 option(s)');
    expect(validateScriptInput({ type: 'multiselect', validation: { maxSelections: 1 } }, ['a', 'b'])).toBe('Please select at most 1 option(s)');
    expect(validateScriptInput({ type: 'multiselect', validation: { minSelections: 1, maxSelections: 2 } }, ['a', 'b'])).toBeNull();

    expect(validateScriptInput({ type: 'path', required: true }, '')).toBe('This field is required');
    expect(validateScriptInput({ type: 'path' }, 'relative/path')).toBe('Please enter a valid file path');
    expect(validateScriptInput({ type: 'path' }, '/etc/hosts')).toBeNull();
    expect(validateScriptInput({ type: 'path' }, 'C:\\Users\\admin')).toBeNull();

    expect(validateScriptInput({ type: 'textarea', required: true }, '')).toBe('This field is required');
    expect(validateScriptInput({ type: 'textarea', validation: { maxLength: 5 } }, '123456')).toBe('Maximum length is 5 characters');
    expect(validateScriptInput({ type: 'textarea', validation: { maxLength: 5 } }, '12345')).toBeNull();
  });
});

describe('utils/parseScriptError', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('extracts messages from strings, raw errors, CombinedGraphQLErrors, ServerError, and nullish values', () => {
    expect(parseScriptError(null)).toContain('unexpected error');
    expect(parseScriptError('Resource not found', 'save')).toContain('could not be found');
    expect(parseScriptError({ errors: [{ message: 'Access denied' }] })).toContain('do not have permission');

    const gqlErr = new CombinedGraphQLErrors({ errors: [{ message: 'Undefined input variables: FOO' }] });
    expect(parseScriptError(gqlErr)).toContain('input variables that are not defined');

    const serverErr = new ServerError('HTTP 500', {
      response: new Response(null, { status: 500 }),
      bodyText: JSON.stringify({ errors: [{ message: 'Invalid input type: foo' }] }),
    });
    expect(parseScriptError(serverErr)).toContain('invalid type');

    const plainServerErr = new ServerError('fetch failed', {
      response: new Response(null, { status: 502 }),
      bodyText: '<html>502</html>',
    });
    expect(parseScriptError(plainServerErr)).toContain('Unable to connect');
  });

  it('maps filesystem permission denied errors BEFORE generic permission errors (regression)', () => {
    expect(parseScriptError(new Error('permission denied while writing file'))).toContain('file system permissions');
    expect(parseScriptError(new Error('EACCES: cannot save script'))).toContain('file system permissions');
    expect(parseScriptError(new Error('Forbidden action'))).toContain('do not have permission');
    expect(parseScriptError(new Error('Missing required inputs'))).toContain('required fields');
    expect(parseScriptError(new Error('EEXIST: file already exists'))).toContain('already exists');
    expect(parseScriptError(new Error('unique constraint failed'))).toContain('already exists');
    expect(parseScriptError(new Error('GraphQL error occurred'))).toContain('processing your request');
  });
});

describe('utils/tweakCatalog', () => {
  it('classifies script distros and matches VM OS strings', () => {
    expect(DISTRO_OPTIONS).toHaveLength(4);
    expect(TWEAK_PACKS).toHaveLength(3);
    expect(SIMPLE_MAINTENANCE_SCHEDULES).toHaveLength(3);

    expect(getScriptDistros(null)).toEqual([]);
    expect(getScriptDistros({ os: ['windows'] })).toEqual(['windows']);
    expect(getScriptDistros({ os: ['linux'], fileName: 'ubuntu-remove-snap-bloat.sh' })).toEqual(['ubuntu']);
    expect(getScriptDistros({ os: ['linux'], fileName: 'fedora-remove-tracker.sh' })).toEqual(['fedora']);
    expect(getScriptDistros({ os: ['linux'], fileName: 'generic-linux.sh' })).toEqual(['ubuntu', 'fedora']);

    const winScript = { os: ['windows'], fileName: 'windows-disable-telemetry.ps1' };
    const ubuntuScript = { os: ['linux'], fileName: 'ubuntu-remove-snap-bloat.sh' };
    const fedoraScript = { os: ['linux'], fileName: 'fedora-remove-tracker.sh' };
    const agnScript = { os: [] };

    expect(scriptMatchesVmOs(winScript, null)).toBe(true);
    expect(scriptMatchesVmOs(agnScript, 'WINDOWS11')).toBe(true);
    expect(scriptMatchesVmOs(winScript, 'WINDOWS11')).toBe(true);
    expect(scriptMatchesVmOs(winScript, 'UBUNTU')).toBe(false);
    expect(scriptMatchesVmOs(ubuntuScript, 'DEBIAN12')).toBe(true);
    expect(scriptMatchesVmOs(fedoraScript, 'FEDORA45')).toBe(true);
    expect(scriptMatchesVmOs(fedoraScript, 'LINUX')).toBe(true);
    expect(scriptMatchesVmOs(fedoraScript, 'MACOS')).toBe(true);

    expect(normalizeVmDistro(null)).toBeNull();
    expect(normalizeVmDistro('WINDOWS10')).toBe('windows');
    expect(normalizeVmDistro('ubuntu-24.04')).toBe('ubuntu');
    expect(normalizeVmDistro('RHEL9')).toBe('fedora');
    expect(normalizeVmDistro('FreeBSD')).toBeNull();
  });

  it('returns curated metadata for built-in tweaks and sensible fallback for custom scripts', () => {
    const meta = getTweakMeta({ fileName: 'windows-remove-bloatware.ps1', name: 'Bloatware' });
    expect(meta.key).toBe('win-bloatware');
    expect(meta.friendlyName).toBe('Remove Windows Bloatware');

    const luks = getTweakMeta({ fileName: 'linux-disk-encryption-notice.sh' });
    expect(luks.comingSoon).toBe(true);

    const custom = getTweakMeta({ id: 's-1', name: 'My Custom Script', description: 'Does stuff', category: 'ops', isSystem: false });
    expect(custom).toMatchObject({
      friendlyName: 'My Custom Script',
      summary: 'Does stuff',
      kind: 'custom',
      comingSoon: false,
      key: 's-1',
    });
    expect(custom.badges).toEqual([{ label: 'ops', tone: 'neutral' }]);
  });
});
