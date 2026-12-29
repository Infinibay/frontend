import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

const { loginMock } = vi.hoisted(() => ({ loginMock: vi.fn() }));

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }) => <a href={href} {...rest}>{children}</a>,
}));

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt, src, ...rest }) => <img alt={alt} src={src} {...rest} />,
}));

vi.mock('@/utils/auth', () => ({
  default: {
    login: (...args) => loginMock(...args),
    fetchCurrentUser: vi.fn(),
  },
}));

vi.mock('@/components/common/InfinibayLogoAnimated', () => ({
  InfinibayLogoAnimated: ({ onComplete }) => (
    <button type="button" onClick={onComplete} data-testid="logo-anim">
      Infinibay Logo
    </button>
  ),
}));

import authReducer from '@/state/slices/auth';
import appSettingsReducer from '@/state/slices/appSettings';
import SignInPage from '@/app/auth/sign-in/page';
import ForgotPasswordPage from '@/app/auth/forgot-password/page';

describe('app/auth/sign-in & forgot-password', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock matchMedia and canvas context for Harbor Aurora component
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null);
  });

  it('SignInPage validates required fields, toggles password visibility, and surfaces UNAUTHENTICATED vs server errors', async () => {
    const store = configureStore({
      reducer: { auth: authReducer, appSettings: appSettingsReducer },
    });

    render(
      <Provider store={store}>
        <SignInPage />
      </Provider>,
    );

    // Finish logo intro
    fireEvent.click(screen.getByTestId('logo-anim'));

    // Empty submit triggers validation errors
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(screen.getByText('Email is required')).toBeInTheDocument();
      expect(screen.getByText('Password is required')).toBeInTheDocument();
    });

    // Toggle password visibility
    const passInput = screen.getByPlaceholderText('Enter your password');
    expect(passInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passInput).toHaveAttribute('type', 'text');

    // Fill valid email + password and simulate UNAUTHENTICATED failure
    fireEvent.change(screen.getByPlaceholderText('admin@infinibay.com'), { target: { value: 'ops@infinibay.net' } });
    fireEvent.change(passInput, { target: { value: 'wrong-pass' } });

    loginMock.mockRejectedValueOnce(new Error('Invalid credentials'));
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(screen.getByText(/Invalid email or password/)).toBeInTheDocument();
    });

    // Non-auth error surfaces generic server message
    loginMock.mockRejectedValueOnce(new Error('Database timeout'));
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => {
      expect(screen.getByText(/An error occurred\. Please try again later\./)).toBeInTheDocument();
    });
  });

  it('ForgotPasswordPage directs users to contact their administrator and links back to sign-in', () => {
    render(<ForgotPasswordPage />);
    expect(screen.getByRole('heading', { name: 'Need to reset your password?' })).toBeInTheDocument();
    expect(screen.getByText(/contact your Infinibay administrator/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to sign in/i })).toHaveAttribute('href', '/auth/sign-in');
  });
});
