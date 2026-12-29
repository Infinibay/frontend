import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const {
  mutateMock,
  queryMock,
  clearStoreMock,
  clearApolloCacheMock,
  socketDisconnectMock,
  storeDispatchMock,
  persistorPurgeMock,
  persistorFlushMock,
  setSessionCookieMock,
  clearSessionCookieMock,
} = vi.hoisted(() => ({
  mutateMock: vi.fn(),
  queryMock: vi.fn(),
  clearStoreMock: vi.fn().mockResolvedValue(undefined),
  clearApolloCacheMock: vi.fn().mockResolvedValue(undefined),
  socketDisconnectMock: vi.fn(),
  storeDispatchMock: vi.fn(),
  persistorPurgeMock: vi.fn().mockResolvedValue(undefined),
  persistorFlushMock: vi.fn().mockResolvedValue(undefined),
  setSessionCookieMock: vi.fn(),
  clearSessionCookieMock: vi.fn(),
}));

vi.mock('@apollo/client', async () => {
  const actual = await vi.importActual('@apollo/client');
  return {
    ...actual,
    ApolloClient: vi.fn(function () {
      return {
        mutate: mutateMock,
        query: queryMock,
        clearStore: clearStoreMock,
      };
    }),
  };
});

vi.mock('@/apollo-client', () => ({
  clearApolloCache: (...args) => clearApolloCacheMock(...args),
}));

vi.mock('@/services/socketService', () => ({
  getSocketService: () => ({ disconnect: socketDisconnectMock }),
}));

vi.mock('@/state/store', () => ({
  store: { dispatch: (...args) => storeDispatchMock(...args) },
  persistor: {
    purge: (...args) => persistorPurgeMock(...args),
    flush: (...args) => persistorFlushMock(...args),
  },
}));

vi.mock('@/utils/sessionCookie', () => ({
  setSessionCookie: (...args) => setSessionCookieMock(...args),
  clearSessionCookie: (...args) => clearSessionCookieMock(...args),
}));

import auth, { refreshAccessToken, clearLocalSession } from '@/utils/auth';

describe('utils/auth', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('login stores tokens, sets session cookie, and returns token', async () => {
    mutateMock.mockResolvedValueOnce({
      data: {
        login: {
          token: 'access-1',
          refreshToken: 'refresh-1',
          expiresIn: 900,
          user: { id: 'u1', email: 'a@b.com' },
        },
      },
    });

    const token = await auth.login('a@b.com', 'secret');
    expect(token).toBe('access-1');
    expect(window.localStorage.getItem('token')).toBe('access-1');
    expect(window.localStorage.getItem('refreshToken')).toBe('refresh-1');
    expect(setSessionCookieMock).toHaveBeenCalledWith('access-1', expect.any(Number));
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.getToken()).toBe('access-1');
  });

  it('login rethrows UNAUTHENTICATED errors untouched and masks unexpected errors', async () => {
    const badCreds = Object.assign(new Error('Invalid credentials'), {
      errors: [{ extensions: { code: 'UNAUTHENTICATED' } }],
    });
    mutateMock.mockRejectedValueOnce(badCreds);
    await expect(auth.login('a@b.com', 'wrong')).rejects.toBe(badCreds);

    mutateMock.mockRejectedValueOnce(new Error('ECONNRESET'));
    await expect(auth.login('a@b.com', 'secret')).rejects.toThrow('An unexpected error occurred');

    mutateMock.mockResolvedValueOnce({ data: { login: null } });
    await expect(auth.login('a@b.com', 'secret')).rejects.toThrow('401');
  });

  it('refreshAccessToken deduplicates concurrent calls (single-flight) and updates storage + Redux', async () => {
    expect(await refreshAccessToken()).toBeNull();

    window.localStorage.setItem('refreshToken', 'rt-old');
    let resolveMutate;
    mutateMock.mockImplementationOnce(
      () => new Promise((resolve) => { resolveMutate = resolve; }),
    );

    const p1 = refreshAccessToken();
    const p2 = refreshAccessToken();
    expect(mutateMock).toHaveBeenCalledTimes(1);

    resolveMutate({
      data: { refreshToken: { token: 'at-new', refreshToken: 'rt-new', expiresIn: 1800 } },
    });

    const [t1, t2] = await Promise.all([p1, p2]);
    expect(t1).toBe('at-new');
    expect(t2).toBe('at-new');
    expect(window.localStorage.getItem('token')).toBe('at-new');
    expect(window.localStorage.getItem('refreshToken')).toBe('rt-new');
    expect(setSessionCookieMock).toHaveBeenCalledWith('at-new', expect.any(Number));
    expect(storeDispatchMock).toHaveBeenCalled();
  });

  it('refreshAccessToken clears credentials on failure or empty response', async () => {
    window.localStorage.setItem('token', 'old');
    window.localStorage.setItem('refreshToken', 'rt-bad');
    mutateMock.mockRejectedValueOnce(new Error('Token revoked'));

    expect(await refreshAccessToken()).toBeNull();
    expect(window.localStorage.getItem('token')).toBeNull();
    expect(window.localStorage.getItem('refreshToken')).toBeNull();
    expect(clearSessionCookieMock).toHaveBeenCalled();
  });

  it('validateToken returns false without token, true when valid, and silently refreshes on UNAUTHENTICATED', async () => {
    expect(await auth.validateToken()).toBe(false);

    window.localStorage.setItem('token', 'expired-tok');
    window.localStorage.setItem('refreshToken', 'valid-rt');

    const unauthErr = Object.assign(new Error('Token expired'), {
      errors: [{ extensions: { code: 'UNAUTHENTICATED' } }],
    });
    queryMock
      .mockRejectedValueOnce(unauthErr)
      .mockResolvedValueOnce({ data: { currentUser: { id: 'u1' } } });
    mutateMock.mockResolvedValueOnce({
      data: { refreshToken: { token: 'fresh-tok', refreshToken: 'fresh-rt', expiresIn: 600 } },
    });

    expect(await auth.validateToken()).toBe(true);
    expect(window.localStorage.getItem('token')).toBe('fresh-tok');
  });

  it('clearLocalSession and logout tear down localStorage, cookies, socket, redux, persistor, and Apollo caches', async () => {
    window.localStorage.setItem('token', 't');
    window.localStorage.setItem('socketNamespace', 'ns');
    mutateMock.mockResolvedValueOnce({ data: { logout: true } });

    await auth.logout();

    expect(window.localStorage.getItem('token')).toBeNull();
    expect(window.localStorage.getItem('socketNamespace')).toBeNull();
    expect(clearSessionCookieMock).toHaveBeenCalled();
    expect(socketDisconnectMock).toHaveBeenCalled();
    expect(storeDispatchMock).toHaveBeenCalled();
    expect(persistorPurgeMock).toHaveBeenCalled();
    expect(persistorFlushMock).toHaveBeenCalled();
    expect(clearApolloCacheMock).toHaveBeenCalled();
    expect(clearStoreMock).toHaveBeenCalled();

    // Also test clearLocalSession resilience when sub-operations fail
    clearApolloCacheMock.mockRejectedValueOnce(new Error('boom'));
    await expect(clearLocalSession()).resolves.toBeUndefined();
  });

  it('fetches and updates appSettings and featureFlags cleanly', async () => {
    queryMock.mockResolvedValueOnce({ data: { currentUser: { id: 'u1', email: 'a@b.com' } } });
    expect(await auth.fetchCurrentUser()).toEqual({ id: 'u1', email: 'a@b.com' });

    queryMock.mockResolvedValueOnce({ data: { getAppSettings: { theme: 'dark' } } });
    expect(await auth.fetchAppSettings()).toEqual({ theme: 'dark' });

    queryMock.mockRejectedValueOnce(new Error('net'));
    expect(await auth.fetchAppSettings()).toEqual({});

    mutateMock.mockResolvedValueOnce({ data: { updateAppSettings: { theme: 'light' } } });
    expect(await auth.updateAppSettings({ theme: 'light' })).toEqual({ theme: 'light' });

    queryMock.mockResolvedValueOnce({ data: { featureFlags: [{ key: 'storage', enabled: true }] } });
    expect(await auth.fetchFeatureFlags()).toEqual([{ key: 'storage', enabled: true }]);

    queryMock.mockRejectedValueOnce(new Error('net'));
    expect(await auth.fetchFeatureFlags()).toEqual([]);

    mutateMock.mockResolvedValueOnce({ data: { setFeatureFlag: { key: 'storage', enabled: true } } });
    expect(await auth.setFeatureFlag('storage', true)).toEqual({ key: 'storage', enabled: true });
  });
});
