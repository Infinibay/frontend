import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, renderHook, act } from '@testing-library/react';

const { pathnameState } = vi.hoisted(() => ({ pathnameState: { value: '/overview' } }));

vi.mock('next/navigation', () => ({
  usePathname: () => pathnameState.value,
}));

vi.mock('@/components/workspace/ConnectInfiniGpuDialog', () => ({
  ConnectInfiniGpuDialog: ({ open, machineName, endpoint, onClose, onRetry }) =>
    open ? (
      <div data-testid="connect-dialog">
        <span>{machineName}</span>
        <span>{endpoint}</span>
        <button onClick={onClose}>Close</button>
        {onRetry && <button onClick={onRetry}>Retry</button>}
      </div>
    ) : null,
}));

import { HeaderActionProvider, useHeaderActions } from '@/contexts/HeaderActionContext';
import { HelpProvider, useHelp } from '@/contexts/HelpProvider';
import { InfiniGpuConnectProvider, useInfiniGpuConnectDialog } from '@/contexts/InfiniGpuConnectProvider';
import {
  ThemeProvider,
  useAppTheme,
  useThemeStudio,
  useResolvedTheme,
  useThemeToggle,
  withAppTheme,
} from '@/contexts/ThemeProvider';

describe('contexts/HeaderActionContext', () => {
  it('throws outside provider and registers/triggers handlers inside provider', () => {
    expect(() => renderHook(() => useHeaderActions())).toThrow('HeaderActionProvider');

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { result } = renderHook(() => useHeaderActions(), {
      wrapper: ({ children }) => <HeaderActionProvider>{children}</HeaderActionProvider>,
    });

    const fn = vi.fn();
    result.current.actionRegistry.current.set('save', fn);
    result.current.triggerAction('save');
    expect(fn).toHaveBeenCalledTimes(1);

    result.current.triggerAction('missing');
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe('contexts/HelpProvider', () => {
  it('throws outside provider, stores helpConfig, and resets on pathname change', () => {
    pathnameState.value = '/overview';
    expect(() => renderHook(() => useHelp())).toThrow('HelpProvider');

    const { result, rerender } = renderHook(() => useHelp(), {
      wrapper: ({ children }) => <HelpProvider>{children}</HelpProvider>,
    });
    expect(result.current.helpConfig).toBeNull();

    act(() => {
      result.current.setHelpConfig({ title: 'Overview Help', sections: [] });
    });
    expect(result.current.helpConfig.title).toBe('Overview Help');

    pathnameState.value = '/desktops';
    rerender();
    expect(result.current.helpConfig).toBeNull();
  });
});

describe('contexts/InfiniGpuConnectProvider', () => {
  it('returns null outside provider and manages open/close/retry dialog state inside provider', async () => {
    const outside = renderHook(() => useInfiniGpuConnectDialog());
    expect(outside.result.current).toBeNull();

    const retryFn = vi.fn().mockResolvedValue(undefined);
    function Trigger() {
      const ctx = useInfiniGpuConnectDialog();
      return (
        <button
          onClick={() =>
            ctx.openConnectDialog({
              machineId: 'vm-1',
              machineName: 'Workstation',
              endpoint: '10.0.0.2:7000',
              onRetry: retryFn,
            })
          }
        >
          Open
        </button>
      );
    }

    const { getByText, queryByTestId } = render(
      <InfiniGpuConnectProvider>
        <Trigger />
      </InfiniGpuConnectProvider>,
    );

    expect(queryByTestId('connect-dialog')).toBeNull();
    act(() => {
      getByText('Open').click();
    });
    expect(queryByTestId('connect-dialog')).toHaveTextContent('Workstation');
    expect(queryByTestId('connect-dialog')).toHaveTextContent('10.0.0.2:7000');

    await act(async () => {
      getByText('Retry').click();
    });
    expect(retryFn).toHaveBeenCalledTimes(1);
    expect(queryByTestId('connect-dialog')).toBeNull();
  });
});

describe('contexts/ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.cookie = 'infinibay-theme=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
    window.matchMedia = vi.fn().mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
  });

  it('throws outside provider, toggles themes, supports cloning/updating/deleting custom themes, and withAppTheme HOC', () => {
    expect(() => renderHook(() => useAppTheme())).toThrow('ThemeProvider');

    const onThemeChange = vi.fn();
    const wrapper = ({ children }) => (
      <ThemeProvider defaultTheme="dark" onThemeChange={onThemeChange}>
        {children}
      </ThemeProvider>
    );

    const { result } = renderHook(
      () => ({
        studio: useThemeStudio(),
        resolved: useResolvedTheme(),
        toggle: useThemeToggle(),
      }),
      { wrapper },
    );

    expect(result.current.resolved).toBe('dark');
    act(() => {
      result.current.toggle();
    });
    expect(result.current.resolved).toBe('light');
    expect(onThemeChange).toHaveBeenCalledWith('light');

    // Invalid theme ignored
    act(() => {
      result.current.studio.setTheme('sepia');
    });
    expect(result.current.studio.theme).toBe('light');

    // Clone, update, and delete custom theme
    let cloned;
    act(() => {
      cloned = result.current.studio.cloneTheme('dark-midnight-slate');
    });
    expect(cloned).toBeTruthy();
    expect(cloned.builtIn).toBe(false);
    expect(result.current.studio.darkThemeId).toBe(cloned.id);

    act(() => {
      result.current.studio.updateCustomTheme({ id: cloned.id, name: 'My Custom Dark', colors: { accent: '#123456' } });
    });
    expect(result.current.studio.customThemes[0].name).toBe('My Custom Dark');

    act(() => {
      result.current.studio.setThemeForMode('light', 'light-warm-ivory');
    });
    expect(result.current.studio.lightThemeId).toBe('light-warm-ivory');

    act(() => {
      result.current.studio.deleteCustomTheme(cloned.id);
    });
    expect(result.current.studio.customThemes).toHaveLength(0);
    expect(result.current.studio.darkThemeId).toBe('dark-midnight-slate');

    // HOC test
    const Sample = withAppTheme(({ theme }) => <div data-testid="hoc">{theme.resolvedTheme}</div>);
    const { getByTestId } = render(
      <ThemeProvider defaultTheme="light">
        <Sample />
      </ThemeProvider>,
    );
    expect(getByTestId('hoc')).toHaveTextContent('light');
  });
});
