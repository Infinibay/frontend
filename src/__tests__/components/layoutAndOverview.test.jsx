import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

const { pushMock, useSystemStatusMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  useSystemStatusMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('@/hooks/useSystemStatus', () => ({
  useSystemStatus: (...args) => useSystemStatusMock(...args),
}));

import backgroundTasksReducer from '@/state/slices/backgroundTasks';
import appSettingsReducer from '@/state/slices/appSettings';
import vmsReducer from '@/state/slices/vms';
import departmentsReducer from '@/state/slices/departments';
import { ThemeProvider } from '@/contexts/ThemeProvider';
import { BackgroundTasksMenu } from '@/components/layout/BackgroundTasksMenu';
import { HelpSheet } from '@/components/layout/HelpSheet';
import { BrandingApplier } from '@/components/layout/BrandingApplier';
import { OnboardingBanner } from '@/components/overview/OnboardingBanner';

describe('components/layout/BackgroundTasksMenu', () => {
  it('hides when empty, opens dropdown with tasks, dismisses finished task, and clears finished', () => {
    const emptyStore = configureStore({ reducer: { backgroundTasks: backgroundTasksReducer } });
    const { container } = render(
      <Provider store={emptyStore}>
        <BackgroundTasksMenu />
      </Provider>,
    );
    expect(container.firstChild).toBeNull();

    const store = configureStore({
      reducer: { backgroundTasks: backgroundTasksReducer },
      preloadedState: {
        backgroundTasks: {
          byId: {
            t1: { id: 't1', kind: 'migration', title: 'Moving GPU-1', detail: 'Copying…', status: 'running', progress: 50, updatedAt: Date.now() },
            t2: { id: 't2', kind: 'golden_image', title: 'Building Win11', detail: 'Image ready', status: 'success', progress: 100, updatedAt: Date.now() },
            t3: { id: 't3', kind: 'migration', title: 'Moving Broken', detail: 'Failed', error: 'No space', status: 'error', updatedAt: Date.now() },
          },
          order: ['t1', 't2', 't3'],
        },
      },
    });

    render(
      <Provider store={store}>
        <BackgroundTasksMenu />
      </Provider>,
    );

    const trigger = screen.getByRole('button', { name: '1 background task running' });
    fireEvent.click(trigger);

    expect(screen.getByRole('dialog', { name: 'Background tasks' })).toBeInTheDocument();
    expect(screen.getByText('Moving GPU-1')).toBeInTheDocument();
    expect(screen.getByText('No space')).toBeInTheDocument();

    // Dismiss one finished task
    const dismissButtons = screen.getAllByRole('button', { name: 'Dismiss task' });
    expect(dismissButtons).toHaveLength(2);
    fireEvent.click(dismissButtons[0]);
    expect(store.getState().backgroundTasks.order).toHaveLength(2);

    // Clear remaining finished tasks
    fireEvent.click(screen.getByRole('button', { name: 'Clear finished' }));
    expect(store.getState().backgroundTasks.order).toEqual(['t1']);

    // Escape closes dialog
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Background tasks' })).toBeNull();
  });
});

describe('components/layout/HelpSheet & BrandingApplier', () => {
  beforeEach(() => {
    document.title = '';
    window.localStorage.clear();
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  it('HelpSheet renders sections and quick tips when open with config', () => {
    const { container } = render(<HelpSheet open config={null} />);
    expect(container.firstChild).toBeNull();

    render(
      <HelpSheet
        open
        onOpenChange={vi.fn()}
        config={{
          title: 'Firewall Guide',
          description: 'Manage department rules',
          sections: [{ id: 's1', title: 'Getting started', content: <p>Add rules here</p> }],
          quickTips: ['Use Standard Protection by default'],
        }}
      />,
    );
    expect(screen.getByText('Firewall Guide')).toBeInTheDocument();
    expect(screen.getByText('Manage department rules')).toBeInTheDocument();
    expect(screen.getByText('Getting started')).toBeInTheDocument();
    expect(screen.getByText(/Use Standard Protection/)).toBeInTheDocument();
  });

  it('BrandingApplier syncs document.title from brandName in Redux', () => {
    const store = configureStore({
      reducer: { appSettings: appSettingsReducer },
      preloadedState: {
        appSettings: {
          settings: { brandName: 'Acme Cloud VDI', themePreset: 'dark-nordic-dusk' },
          loading: {},
          error: {},
          initialized: true,
        },
      },
    });
    render(
      <Provider store={store}>
        <ThemeProvider defaultTheme="dark">
          <BrandingApplier />
        </ThemeProvider>
      </Provider>,
    );
    expect(document.title).toBe('Acme Cloud VDI');
  });
});

describe('components/overview/OnboardingBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
    useSystemStatusMock.mockReturnValue({ isReady: true, hasAnyISO: true, loading: false });
  });

  it('tracks automatic & manual checklist steps, navigates on CTA, collapses, and dismisses', () => {
    const store = configureStore({
      reducer: { vms: vmsReducer, departments: departmentsReducer },
      preloadedState: {
        vms: { items: [{ id: 'vm-1', name: 'DevBox', department: { name: 'Eng' } }], pendingActions: {}, loading: {}, error: {}, connectionStatus: {} },
        departments: { items: [{ id: 'd1', name: 'Eng' }], loading: {}, error: {} },
      },
    });

    render(
      <Provider store={store}>
        <OnboardingBanner desktopsCount={1} />
      </Provider>,
    );

    expect(screen.getByText('Get started with Infinibay')).toBeInTheDocument();
    expect(screen.getByText('2 of 4 completed')).toBeInTheDocument();

    // Mark manual step done via toggle button
    fireEvent.click(screen.getByRole('button', { name: /Mark "Optimize with Scripts & Tweaks" as completed/ }));
    expect(screen.getByText('3 of 4 completed')).toBeInTheDocument();

    // Click CTA on protection step -> marks done and navigates to VM backups
    fireEvent.click(screen.getByRole('button', { name: /Configure Backups/ }));
    expect(pushMock).toHaveBeenCalledWith('/departments/Eng/desktops/vm-1?tab=backups');
    expect(screen.getByText('Quick-start setup complete')).toBeInTheDocument();

    // Dismiss hides banner and persists flag
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss onboarding checklist' }));
    expect(screen.queryByText('Quick-start setup complete')).toBeNull();
    expect(window.localStorage.getItem('infinibay_onboarding_dismissed')).toBe('true');
  });
});
