import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const {
  replaceMock,
  useQueryMock,
  useMutationMock,
  getTokenMock,
  validateTokenMock,
  loginMock,
  clearLocalSessionMock,
  setSessionCookieMock,
} = vi.hoisted(() => ({
  replaceMock: vi.fn(),
  useQueryMock: vi.fn(),
  useMutationMock: vi.fn(),
  getTokenMock: vi.fn(),
  validateTokenMock: vi.fn(),
  loginMock: vi.fn(),
  clearLocalSessionMock: vi.fn(),
  setSessionCookieMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
}));

vi.mock('@apollo/client/react', () => ({
  useQuery: (...args) => useQueryMock(...args),
  useMutation: (...args) => useMutationMock(...args),
}));

vi.mock('@/utils/auth', () => ({
  default: {
    getToken: (...args) => getTokenMock(...args),
    validateToken: (...args) => validateTokenMock(...args),
    login: (...args) => loginMock(...args),
  },
  clearLocalSession: (...args) => clearLocalSessionMock(...args),
}));

vi.mock('@/utils/sessionCookie', () => ({
  setSessionCookie: (...args) => setSessionCookieMock(...args),
}));

vi.mock('@/components/setup/IsoStep', () => ({
  default: () => <div data-testid="iso-step">ISO Step</div>,
}));

import SetupPage from '@/app/setup/page';

describe('app/setup/page (first-run onboarding wizard)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    getTokenMock.mockReturnValue(null);
    validateTokenMock.mockResolvedValue(false);
    useMutationMock.mockReturnValue([vi.fn(), { loading: false }]);
  });

  it('shows loading state initially and redirects to / when setup is already completed', async () => {
    useQueryMock.mockReturnValue({
      data: { setupStatus: { completed: true, needsAdminSetup: false } },
      loading: false,
      refetch: vi.fn(),
    });

    render(<SetupPage />);
    expect(await screen.findByText(/Setup already completed/)).toBeInTheDocument();
    expect(replaceMock).toHaveBeenCalledWith('/');
  });

  it('renders CreateAdminPanel on fresh install, validates fields, allows weak-password override, and submits', async () => {
    const refetchMock = vi.fn().mockResolvedValue({});
    const createAdminMut = vi.fn().mockResolvedValue({
      data: {
        setupCreateInitialAdmin: {
          accessToken: 'tok-setup-1',
          refreshToken: 'ref-setup-1',
          expiresIn: 3600,
        },
      },
    });
    useQueryMock.mockReturnValue({
      data: { setupStatus: { completed: false, needsAdminSetup: true, devModeAdmin: false } },
      loading: false,
      refetch: refetchMock,
    });
    useMutationMock.mockReturnValue([createAdminMut, { loading: false }]);

    render(<SetupPage />);
    expect(await screen.findByText('Create your Super Admin account')).toBeInTheDocument();

    // Missing email validation
    fireEvent.click(screen.getByRole('button', { name: /Create Super Admin/ }));
    expect(screen.getByText('Enter an administrator email address.')).toBeInTheDocument();

    // Fill email + weak password -> triggers weak-password warning & validation
    fireEvent.change(screen.getByLabelText('Admin email'), {
      target: { value: 'admin@corp.local' },
    });
    const pwInputs = document.querySelectorAll('input[type="password"]');
    expect(pwInputs.length).toBe(2);
    fireEvent.change(pwInputs[0], {
      target: { value: 'short' },
    });
    fireEvent.change(pwInputs[1], {
      target: { value: 'short' },
    });

    expect(screen.getByText('Short or weak password')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Create Super Admin/ }));
    expect(screen.getByText(/Use at least 8 characters/)).toBeInTheDocument();

    // Enable weak password override and submit
    fireEvent.click(screen.getByRole('button', { name: "I know what I'm doing" }));
    fireEvent.click(screen.getByRole('button', { name: /Create Super Admin/ }));

    await waitFor(() => {
      expect(createAdminMut).toHaveBeenCalledWith({
        variables: {
          email: 'admin@corp.local',
          firstName: 'Admin',
          lastName: 'User',
          password: 'short',
          allowWeak: true,
        },
      });
    });
    expect(window.localStorage.getItem('token')).toBe('tok-setup-1');
    expect(setSessionCookieMock).toHaveBeenCalledWith('tok-setup-1', expect.any(Number));
    expect(refetchMock).toHaveBeenCalled();
  });

  it('renders SignInPanel when admin already exists, surfaces login errors, and advances to SetupWizard', async () => {
    const refetchMock = vi.fn().mockResolvedValue({});
    useQueryMock.mockReturnValue({
      data: { setupStatus: { completed: false, needsAdminSetup: false, devModeAdmin: true } },
      loading: false,
      refetch: refetchMock,
    });
    loginMock
      .mockRejectedValueOnce(new Error('Invalid credentials'))
      .mockResolvedValueOnce('jwt-ok');

    render(<SetupPage />);
    expect(await screen.findByText('Sign in as administrator')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'admin@example.com' } });
    const pwInput = document.querySelector('input[type="password"]');
    fireEvent.change(pwInput, { target: { value: 'wrong' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Invalid credentials')).toBeInTheDocument();

    // Second attempt succeeds -> enters SetupWizard with devModeAdmin password step
    fireEvent.change(pwInput, { target: { value: 'password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('Default administrator password in use')).toBeInTheDocument();
  });

  it('validates existing token on mount and clears stale local session if invalid', async () => {
    getTokenMock.mockReturnValue('expired-token');
    validateTokenMock.mockResolvedValue(false);
    useQueryMock.mockReturnValue({
      data: { setupStatus: { completed: false, needsAdminSetup: false } },
      loading: false,
      refetch: vi.fn(),
    });

    render(<SetupPage />);
    expect(await screen.findByText('Sign in as administrator')).toBeInTheDocument();
    expect(clearLocalSessionMock).toHaveBeenCalledTimes(1);
  });
});
