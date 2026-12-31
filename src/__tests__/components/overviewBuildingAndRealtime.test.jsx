import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { configureStore } from '@reduxjs/toolkit';

import { DesktopMonitorPreview } from '@/components/common/DesktopMonitorPreview';
import { StatusChip } from '@/components/common/StatusChip';
import { normalizeMachine } from '@/app/desktops/hooks/desktopNormalizer';
import vmsReducer, { realTimeVmCreated, realTimeVmUpdated } from '@/state/slices/vms';

describe('DesktopMonitorPreview & StatusChip — building and installing consistency', () => {
  it('renders Building… chip and never renders a Start button for building or installing VMs', () => {
    const onPower = vi.fn();
    const onConnect = vi.fn();

    const { rerender } = render(
      <DesktopMonitorPreview
        desktop={{
          id: 'vm-1',
          name: 'Win11',
          status: 'building',
          setupComplete: false,
          os: 'windows11',
        }}
        livePreview={false}
        onPower={onPower}
      />,
    );

    expect(screen.getAllByText('Building…').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /^Start$/ })).toBeNull();

    // Installing (running + setupComplete=false) WITHOUT onConnect still must NOT show Start
    rerender(
      <DesktopMonitorPreview
        desktop={{
          id: 'vm-1',
          name: 'Win11',
          status: 'running',
          setupComplete: false,
          os: 'windows11',
        }}
        livePreview={false}
        onPower={onPower}
      />,
    );

    expect(screen.getByText('Installing…')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Start$/ })).toBeNull();

    // Installing WITH onConnect shows "View Install", never "Start"
    rerender(
      <DesktopMonitorPreview
        desktop={{
          id: 'vm-1',
          name: 'Win11',
          status: 'running',
          setupComplete: false,
          os: 'windows11',
        }}
        livePreview={false}
        onConnect={onConnect}
        onPower={onPower}
      />,
    );

    expect(screen.getByRole('button', { name: /View Install/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Start$/ })).toBeNull();

    // Stopped VM shows Start
    rerender(
      <DesktopMonitorPreview
        desktop={{
          id: 'vm-1',
          name: 'Win11',
          status: 'off',
          setupComplete: true,
          os: 'windows11',
        }}
        livePreview={false}
        onPower={onPower}
      />,
    );

    expect(screen.getByRole('button', { name: /^Start$/ })).toBeInTheDocument();
  });

  it('renders StatusChip building and transitions cleanly via Redux realtime events without clobbering GPU config', () => {
    render(<StatusChip status="building" />);
    expect(screen.getByText('Building…')).toBeInTheDocument();

    const store = configureStore({
      reducer: { vms: vmsReducer },
    });

    // 1. Created as 'building'
    store.dispatch(
      realTimeVmCreated({
        id: 'vm-win11',
        name: 'Win11',
        status: 'building',
        setupComplete: false,
        os: 'windows11',
        configuration: {
          gpuMode: 'shared',
          gpuVramMinMb: 2048,
          gpuVramMaxMb: 10240,
        },
      }),
    );

    let norm = normalizeMachine(store.getState().vms.items[0]);
    expect(norm).toMatchObject({
      statusGroup: 'building',
      chipStatus: 'building',
      isBuilding: true,
      isTransitioning: true,
      isRunning: false,
      gpuMode: 'shared',
    });

    // 2. Second vms:create when VMLifecycle boots merges instead of dropping
    store.dispatch(
      realTimeVmCreated({
        id: 'vm-win11',
        name: 'Win11',
        status: 'running',
        setupComplete: false,
        configuration: { setupComplete: false },
      }),
    );

    norm = normalizeMachine(store.getState().vms.items[0]);
    expect(norm).toMatchObject({
      statusGroup: 'running',
      isRunning: true,
      isInstalling: true,
      chipStatus: 'provisioning',
      chipLabel: 'Installing…',
      gpuMode: 'shared',
      gpuVramMaxMb: 10240,
    });

    // 3. Partial vms:update when setupComplete flips true preserves GPU config
    store.dispatch(
      realTimeVmUpdated({
        id: 'vm-win11',
        setupComplete: true,
        configuration: { setupComplete: true },
      }),
    );

    norm = normalizeMachine(store.getState().vms.items[0]);
    expect(norm).toMatchObject({
      statusGroup: 'running',
      isRunning: true,
      isInstalling: false,
      isReady: true,
      chipStatus: 'online',
      gpuMode: 'shared',
      gpuVramMinMb: 2048,
      gpuVramMaxMb: 10240,
    });
  });
});
