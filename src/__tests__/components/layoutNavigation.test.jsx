import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

const {
  pushMock,
  pathnameRef,
  setThemeMock,
  resolvedThemeRef,
  themeRef,
  triggerActionMock,
  logoutMock,
  openCommandPaletteMock,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  pathnameRef: { current: '/departments/engineering/desktops' },
  setThemeMock: vi.fn(),
  resolvedThemeRef: { current: 'dark' },
  themeRef: { current: 'dark' },
  triggerActionMock: vi.fn(),
  logoutMock: vi.fn().mockResolvedValue(undefined),
  openCommandPaletteMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameRef.current,
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock('@/contexts/ThemeProvider', () => ({
  useAppTheme: () => ({
    theme: themeRef.current,
    resolvedTheme: resolvedThemeRef.current,
    setTheme: setThemeMock,
  }),
}));

vi.mock('@/contexts/HeaderActionContext', () => ({
  useHeaderActions: () => ({ triggerAction: triggerActionMock }),
}));

vi.mock('@/utils/auth', () => ({
  default: { logout: (...args) => logoutMock(...args) },
}));

vi.mock('@/components/recommendations/NotificationBell', () => ({
  NotificationBell: () => <div data-testid="notification-bell" />,
}));

vi.mock('@/components/layout/BackgroundTasksMenu', () => ({
  BackgroundTasksMenu: () => <div data-testid="bg-tasks-menu" />,
}));

vi.mock('@/components/layout/GlobalCommandPalette', () => ({
  openCommandPalette: (...args) => openCommandPaletteMock(...args),
}));

vi.mock('@/components/common/InteractiveTour', () => ({
  InteractiveTour: ({ open }) => (open ? <div data-testid="tour-open">Tour</div> : null),
}));

import authReducer from '@/state/slices/auth';
import headerReducer from '@/state/slices/header';
import appSettingsReducer from '@/state/slices/appSettings';
import { GlobalHeader } from '@/components/layout/GlobalHeader';
import { UserMenu } from '@/components/layout/UserMenu';
import { RouteFade } from '@/components/layout/RouteFade';

function makeStore({ user, header } = {}) {
  return configureStore({
    reducer: {
      auth: authReducer,
      header: headerReducer,
      appSettings: appSettingsReducer,
    },
    preloadedState: {
      auth: {
        user: user ?? {
          id: 'u1',
          firstName: 'Ada',
          lastName: 'Lovelace',
          email: 'ada@infinibay.local',
          role: 'SUPER_ADMIN',
        },
        isAuthenticated: true,
        loading: false,
        error: null,
      },
      header: {
        breadcrumbs: [],
        title: '',
        subtitle: null,
        actions: [],
        backButton: null,
        sourcePath: null,
        ...header,
      },
    },
  });
}

describe('Layout & navigation components', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pathnameRef.current = '/departments/engineering/desktops';
    resolvedThemeRef.current = 'dark';
    themeRef.current = 'dark';
  });

  it('GlobalHeader derives breadcrumbs from pathname, ignores stale Redux header from another route, and triggers actions', () => {
    const store = makeStore({
      header: {
        title: 'Stale Title',
        sourcePath: '/other-route',
        breadcrumbs: [{ label: 'Stale', isCurrent: true }],
        actions: [{ id: 'stale-act', label: 'Stale Action' }],
      },
    });
    const onMenuClick = vi.fn();

    const { rerender } = render(
      <Provider store={store}>
        <GlobalHeader onMenuClick={onMenuClick} />
      </Provider>,
    );

    // Auto breadcrumbs from /departments/engineering/desktops (stale Redux header ignored)
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Departments')).toBeInTheDocument();
    expect(screen.getByText('Engineering')).toBeInTheDocument();
    expect(screen.getByText('Desktops')).toBeInTheDocument();
    expect(screen.queryByText('Stale Action')).not.toBeInTheDocument();

    // Matching route header shows Redux title & actions and triggers action handler
    const matchingStore = makeStore({
      header: {
        title: 'Fleet Overview',
        sourcePath: '/departments/engineering/desktops',
        breadcrumbs: [{ label: 'Custom Root', isCurrent: true }],
        actions: [{ id: 'create-vm', label: 'New Desktop', icon: 'Plus', variant: 'primary' }],
      },
    });

    rerender(
      <Provider store={matchingStore}>
        <GlobalHeader onMenuClick={onMenuClick} />
      </Provider>,
    );

    expect(screen.getByText('Custom Root')).toBeInTheDocument();
    expect(screen.getByText('Fleet Overview')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /New Desktop/ }));
    expect(triggerActionMock).toHaveBeenCalledWith('create-vm');
  });

  it('UserMenu displays user info, hides Theme Studio for end users, navigates to profile, and signs out', async () => {
    const endUserStore = makeStore({
      user: {
        id: 'u2',
        firstName: 'Grace',
        lastName: 'Hopper',
        email: 'grace@corp.local',
        role: 'USER',
      },
    });

    render(
      <Provider store={endUserStore}>
        <UserMenu />
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open user menu' }));
    expect(screen.getByText('Grace Hopper')).toBeInTheDocument();
    expect(screen.getByText('grace@corp.local')).toBeInTheDocument();
    expect(screen.queryByText('Theme Studio')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('Profile & Client Access'));
    expect(pushMock).toHaveBeenCalledWith('/profile');

    // Re-open and click Sign out
    fireEvent.click(screen.getByRole('button', { name: 'Open user menu' }));
    fireEvent.click(screen.getByText('Sign out'));
    await waitFor(() => expect(logoutMock).toHaveBeenCalledTimes(1));
  });

  it('UserMenu exposes Theme Studio for operators', () => {
    const adminStore = makeStore();
    render(
      <Provider store={adminStore}>
        <UserMenu />
      </Provider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open user menu' }));
    fireEvent.click(screen.getByText('Theme Studio'));
    expect(pushMock).toHaveBeenCalledWith('/settings?tab=appearance');
  });

  it('RouteFade renders children keyed by pathname', () => {
    render(
      <RouteFade>
        <div>Page Content</div>
      </RouteFade>,
    );
    expect(screen.getByText('Page Content')).toBeInTheDocument();
  });
});
