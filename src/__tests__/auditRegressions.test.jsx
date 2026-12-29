import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { print } from 'graphql';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

import {
  SETUP_CREATE_INITIAL_ADMIN,
  SETUP_CHANGE_ADMIN_PASSWORD,
} from '@/lib/setupOps';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const SRC_ROOT = resolve(__dirname, '..');

// ── Shared mocks for rendering SetupPage in jsdom ───────────────────────────
const routerReplaceMock = vi.fn();
const useQueryMock = vi.fn();
const useMutationMock = vi.fn();
const validateTokenMock = vi.fn();
const getTokenMock = vi.fn();
const clearLocalSessionMock = vi.fn();
const setSessionCookieMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: routerReplaceMock, push: vi.fn() }),
  usePathname: () => '/setup',
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (...args) => useQueryMock(...args),
  useMutation: (...args) => useMutationMock(...args),
}));

vi.mock('@/utils/auth', () => ({
  default: {
    getToken: (...args) => getTokenMock(...args),
    validateToken: (...args) => validateTokenMock(...args),
    login: vi.fn(),
  },
  clearLocalSession: (...args) => clearLocalSessionMock(...args),
}));

vi.mock('@/utils/sessionCookie', () => ({
  setSessionCookie: (...args) => setSessionCookieMock(...args),
}));

vi.mock('@/components/setup/IsoStep', () => ({
  default: () => React.createElement('div', { 'data-testid': 'iso-step' }, 'ISO Step'),
}));

vi.mock('@infinibay/harbor', () => ({
  Wizard: ({ onComplete, steps }) => React.createElement(
    'div',
    { 'data-testid': 'setup-wizard' },
    React.createElement('span', null, `steps:${steps?.length ?? 0}`),
    React.createElement('button', { type: 'button', onClick: () => onComplete?.() }, 'Finish Setup'),
  ),
  Button: ({ children, onClick, type = 'button', disabled }) => React.createElement(
    'button',
    { type, onClick, disabled },
    children,
  ),
  Alert: ({ children }) => React.createElement('div', { role: 'alert' }, children),
  Card: ({ children }) => React.createElement('div', null, children),
  TextField: ({ label, value, onChange, type = 'text' }) => React.createElement(
    'label',
    null,
    label,
    React.createElement('input', {
      'aria-label': label,
      type,
      value: value ?? '',
      onChange,
    }),
  ),
  SecretsInput: ({ label, value, onChange }) => React.createElement(
    'label',
    null,
    label,
    React.createElement('input', {
      'aria-label': label,
      type: 'password',
      value: value ?? '',
      onChange,
    }),
  ),
  PasswordStrength: () => null,
  Select: () => null,
  Badge: ({ children }) => React.createElement('span', null, children),
}));

import SetupPage from '@/app/setup/page';

describe('Frontend P0/P1 Audit Regressions', () => {
  let container;
  let root;

  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root.unmount();
      });
    }
    container?.remove();
  });

  describe('setupOps.js GraphQL operations', () => {
    it('queries refreshToken and expiresIn on SETUP_CREATE_INITIAL_ADMIN and SETUP_CHANGE_ADMIN_PASSWORD', () => {
      const createDoc = print(SETUP_CREATE_INITIAL_ADMIN);
      const changePwDoc = print(SETUP_CHANGE_ADMIN_PASSWORD);

      expect(createDoc).toContain('accessToken');
      expect(createDoc).toContain('refreshToken');
      expect(createDoc).toContain('expiresIn');

      expect(changePwDoc).toContain('accessToken');
      expect(changePwDoc).toContain('refreshToken');
      expect(changePwDoc).toContain('expiresIn');
    });
  });

  describe('/setup page (SetupPage)', () => {
    it('validates stale localStorage token on mount and clears local session instead of blindly setting authed=true', async () => {
      window.localStorage.setItem('token', 'stale-jwt');
      getTokenMock.mockReturnValue('stale-jwt');
      validateTokenMock.mockResolvedValue(false);
      clearLocalSessionMock.mockResolvedValue(undefined);

      useQueryMock.mockReturnValue({
        data: { setupStatus: { completed: false, needsAdminSetup: true, devModeAdmin: false, steps: [] } },
        loading: false,
        refetch: vi.fn().mockResolvedValue({}),
      });
      useMutationMock.mockReturnValue([vi.fn(), { loading: false }]);

      await act(async () => {
        root.render(React.createElement(SetupPage));
      });
      await act(async () => {
        await Promise.resolve();
      });

      expect(validateTokenMock).toHaveBeenCalledTimes(1);
      expect(clearLocalSessionMock).toHaveBeenCalledTimes(1);
      // Should NOT have jumped into the authenticated SetupWizard
      expect(container.querySelector('[data-testid="setup-wizard"]')).toBeNull();
      // Should render the CreateAdminPanel form
      expect(container.textContent).toContain('Create your Super Admin account');
    });

    it('CreateAdminPanel persists token, refreshToken, tokenExpiresAt, and sets session cookie', async () => {
      getTokenMock.mockReturnValue(null);
      const refetchMock = vi.fn().mockResolvedValue({});
      useQueryMock.mockReturnValue({
        data: { setupStatus: { completed: false, needsAdminSetup: true, devModeAdmin: false, steps: [] } },
        loading: false,
        refetch: refetchMock,
      });

      const createInitialAdminMock = vi.fn().mockResolvedValue({
        data: {
          setupCreateInitialAdmin: {
            completed: false,
            needsAdminSetup: false,
            devModeAdmin: false,
            accessToken: 'jwt-new-admin',
            refreshToken: 'rt-new-admin',
            expiresIn: 900,
          },
        },
      });
      useMutationMock.mockImplementation(() => [createInitialAdminMock, { loading: false }]);

      await act(async () => {
        root.render(React.createElement(SetupPage));
      });
      await act(async () => {
        await Promise.resolve();
      });

      const setInputValue = (label, value) => {
        const input = container.querySelector(`input[aria-label="${label}"]`);
        expect(input).not.toBeNull();
        const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        nativeSetter.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      };

      await act(async () => {
        setInputValue('Admin email', 'admin@example.com');
        setInputValue('Password (min 8 characters)', 'StrongPass123!');
        setInputValue('Confirm password', 'StrongPass123!');
      });

      const form = container.querySelector('form');
      expect(form).not.toBeNull();
      await act(async () => {
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      });
      await act(async () => {
        await Promise.resolve();
      });

      expect(createInitialAdminMock).toHaveBeenCalled();
      expect(window.localStorage.getItem('token')).toBe('jwt-new-admin');
      expect(window.localStorage.getItem('refreshToken')).toBe('rt-new-admin');
      expect(Number(window.localStorage.getItem('tokenExpiresAt'))).toBeGreaterThan(Date.now());
      expect(setSessionCookieMock).toHaveBeenCalledWith('jwt-new-admin', expect.any(Number));
    });

    it('uses window.location.href = "/" on SetupWizard completion so RootLayout remounts cleanly', async () => {
      getTokenMock.mockReturnValue('valid-jwt');
      validateTokenMock.mockResolvedValue(true);
      useQueryMock.mockReturnValue({
        data: { setupStatus: { completed: false, needsAdminSetup: false, devModeAdmin: false, steps: [] } },
        loading: false,
        refetch: vi.fn().mockResolvedValue({}),
      });
      const completeSetupMock = vi.fn().mockResolvedValue({
        data: { completeSetup: { completed: true } },
      });
      useMutationMock.mockImplementation(() => [completeSetupMock, { loading: false }]);

      const originalLocation = window.location;
      const mockLoc = { href: 'http://localhost:3000/setup' };
      Object.defineProperty(window, 'location', {
        configurable: true,
        writable: true,
        value: mockLoc,
      });

      try {
        await act(async () => {
          root.render(React.createElement(SetupPage));
        });
        await act(async () => {
          await Promise.resolve();
        });

        const finishBtn = Array.from(container.querySelectorAll('button')).find(
          (b) => b.textContent === 'Finish Setup',
        );
        expect(finishBtn).toBeDefined();

        await act(async () => {
          finishBtn.click();
        });
        await act(async () => {
          await Promise.resolve();
        });

        expect(mockLoc.href).toBe('/');
        expect(routerReplaceMock).not.toHaveBeenCalledWith('/');
      } finally {
        Object.defineProperty(window, 'location', {
          configurable: true,
          writable: true,
          value: originalLocation,
        });
      }
    });
  });

  describe('layout.js first-run setup redirect', () => {
    it('redirects to /setup whenever !s.completed && pathname !== "/setup" (including from /auth/sign-in)', () => {
      const layoutSrc = readFileSync(resolve(SRC_ROOT, 'app/layout.js'), 'utf8');
      expect(layoutSrc).toContain("if (pathname !== '/setup') router.replace('/setup');");
      // Must NOT exempt /auth/ routes from the setup gate (which trapped 0-user fresh installs on /auth/sign-in)
      expect(layoutSrc).not.toMatch(/pathname !== '\/setup' && !pathname\?\.startsWith\('\/auth\/'\)/);
    });
  });

  describe('departments/page.js firewall default policy mapping', () => {
    it('maps ALLOW_ALL to "none" (not invalid "allow_all") and BLOCK_ALL to "allow_internet"', () => {
      const deptSrc = readFileSync(resolve(SRC_ROOT, 'app/departments/page.js'), 'utf8');
      expect(deptSrc).toContain("newDeptPolicy === 'ALLOW_ALL' ? 'none' : 'allow_internet'");
      expect(deptSrc).not.toContain("newDeptPolicy === 'ALLOW_ALL' ? 'allow_all'");
    });
  });

  describe('CreateDesktopWizard.jsx golden image, ISO availability, and GPU fallback guards', () => {
    it('omits/clears applications for golden-image blueprints, auto-selects available ISO, gates step0Valid, and gates shared GPU on sharedReadyGpus', () => {
      const wizardSrc = readFileSync(
        resolve(SRC_ROOT, 'components/CreateMachine/CreateDesktopWizard.jsx'),
        'utf8',
      );
      // 1. Golden-image blueprint omits applications
      expect(wizardSrc).toContain('isBlueprintGoldenImage');
      expect(wizardSrc).toContain('const effectiveApplications = isBlueprintGoldenImage(selectedBp)');
      expect(wizardSrc).toContain('applications: effectiveApplications');
      // 2. ISO mode auto-selects first available OS and gates step0Valid on availability
      expect(wizardSrc).toContain('const firstAvailable = OS_CHOICES.find((choice) => isOSAvailable(choice.id))');
      expect(wizardSrc).toContain('Boolean(os) && (osLoading || isOSAvailable(os))');
      // 3. Blueprint shared GPU mode falls back to 'none' when no shared-ready GPUs exist
      expect(wizardSrc).toContain("if (tplGpuMode === 'shared' && sharedReadyGpus.length > 0)");
    });
  });
});
