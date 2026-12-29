import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';

const { useGpuPoolTelemetryMock, useMutationMock, toastMock } = vi.hoisted(() => ({
  useGpuPoolTelemetryMock: vi.fn(),
  useMutationMock: vi.fn(),
  toastMock: vi.fn(),
}));

vi.mock('@/gql/hooks', () => ({
  useGpuPoolTelemetryQuery: (...args) => useGpuPoolTelemetryMock(...args),
}));

vi.mock('@/hooks/useRealtimeRefetch', () => ({
  useRealtimeRefetch: vi.fn(),
}));

vi.mock('@apollo/client/react', () => ({
  useMutation: (...args) => useMutationMock(...args),
}));

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: toastMock }),
}));

import ElasticVramPolicyControl, { formatVramGb } from '@/components/gpu/ElasticVramPolicyControl';
import { ClusterHealthBar } from '@/components/infrastructure/ClusterHealthBar';
import { GpuPoolCard } from '@/components/infrastructure/GpuPoolCard';
import { StrandedVmsBanner } from '@/components/infrastructure/StrandedVmsBanner';

describe('components/gpu/ElasticVramPolicyControl', () => {
  it('formats VRAM GB, steps min/max by 1 GB (and 4 GB with Shift), and clamps min <= max <= ceiling', () => {
    expect(formatVramGb(0)).toBe('0 GB');
    expect(formatVramGb(2048)).toBe('2 GB');
    expect(formatVramGb(1536)).toBe('1.5 GB');

    const onChange = vi.fn();
    render(<ElasticVramPolicyControl minMb={2048} maxMb={8192} ceilingMb={16384} onChange={onChange} />);

    expect(screen.getByText(/Guaranteed:/)).toBeInTheDocument();
    expect(screen.getByText(/Burst up to:/)).toBeInTheDocument();

    // +1 GB min
    fireEvent.click(screen.getByRole('button', { name: 'Increase minimum VRAM' }));
    expect(onChange).toHaveBeenLastCalledWith(3072, 8192);

    // Shift+click +4 GB max
    fireEvent.click(screen.getByRole('button', { name: 'Increase maximum VRAM' }), { shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(2048, 12288);

    // Shift keydown toggles hint pill
    fireEvent.keyDown(window, { key: 'Shift' });
    expect(screen.getByText(/Shift active: ±4 GB step/)).toBeInTheDocument();
    fireEvent.keyUp(window, { key: 'Shift' });

    // Max shortcut button jumps maxMb to ceiling
    fireEvent.click(screen.getByRole('button', { name: 'Max (16 GB)' }));
    expect(onChange).toHaveBeenLastCalledWith(2048, 16384);
  });
});

describe('components/infrastructure/ClusterHealthBar', () => {
  it('returns null outside HA mode and renders quorum, VIP, DB replicas, and storage alert in HA mode', () => {
    const { container, rerender } = render(<ClusterHealthBar clusterStatus={{ clusterMode: 'standalone' }} />);
    expect(container.firstChild).toBeNull();

    rerender(
      <ClusterHealthBar
        clusterStatus={{
          clusterMode: 'ha',
          quorum: { activeMembers: 2, totalMembers: 3, status: 'degraded', message: 'Node 3 offline' },
          vip: { address: '10.0.0.10', active: true, ownerNode: 'node-1' },
          database: {
            healthy: true,
            primaryNode: 'node-1',
            replicas: [{ name: 'node-2', lagMs: 12 }],
          },
          sharedStorage: {
            connected: false,
            nfsVersion: '4.2',
            freeBytes: 500 * 1024 ** 3,
            totalBytes: 2048 * 1024 ** 3,
          },
        }}
      />,
    );

    expect(screen.getByText(/2\/3 — Degraded/)).toBeInTheDocument();
    expect(screen.getByText('10.0.0.10')).toBeInTheDocument();
    expect(screen.getByText(/node-2 \(lag 12 ms\)/)).toBeInTheDocument();
    expect(screen.getByText(/500 GB free \/ 2 TB/)).toBeInTheDocument();
    expect(screen.getByText('Shared storage disconnected')).toBeInTheDocument();
  });
});

describe('components/infrastructure/GpuPoolCard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders loading, disabled, empty, and multi-GPU telemetry with expandable hardware details', () => {
    useGpuPoolTelemetryMock.mockReturnValueOnce({ data: undefined, loading: true, error: null, refetch: vi.fn() });
    const { rerender } = render(<GpuPoolCard />);
    expect(screen.getByText('Reading GPU pool telemetry…')).toBeInTheDocument();

    useGpuPoolTelemetryMock.mockReturnValueOnce({
      data: { gpuPoolTelemetry: { enabled: false, gpus: [] } },
      loading: false,
      error: null,
      refetch: vi.fn(),
    });
    rerender(<GpuPoolCard />);
    expect(screen.getByText(/Shared GPU pooling is disabled/)).toBeInTheDocument();

    useGpuPoolTelemetryMock.mockReturnValue({
      data: {
        gpuPoolTelemetry: {
          enabled: true,
          totalActiveVms: 2,
          gpus: [
            {
              model: 'RTX 4090',
              vendor: 'NVIDIA Corporation',
              sharedReady: true,
              activeVmCount: 2,
              utilizationPercent: 65,
              vramTotalMb: 24576,
              vramUsableMb: 22528,
              vramUsedMb: 8192,
              vramReservedMinMb: 4096,
              renderNode: '/dev/dri/renderD128',
              pciBus: '0000:01:00.0',
            },
          ],
        },
      },
      loading: false,
      error: null,
      refetch: vi.fn(),
    });
    rerender(<GpuPoolCard />);
    expect(screen.getByText(/RTX 4090/)).toBeInTheDocument();
    expect(screen.getByText('NVIDIA')).toBeInTheDocument();
    expect(screen.getByText(/2 Active Desktops/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Hardware details/ }));
    expect(screen.getByText(/\/dev\/dri\/renderD128/)).toBeInTheDocument();
  });
});

describe('components/infrastructure/StrandedVmsBanner', () => {
  beforeEach(() => vi.clearAllMocks());

  it('requires physical-power-off checkbox confirmation before running recovery mutation', async () => {
    const confirmMut = vi.fn().mockResolvedValue({
      data: { confirmHostDownAndRecoverVms: { success: true, recoveredCount: 2, failedCount: 0 } },
    });
    useMutationMock.mockReturnValue([confirmMut, { loading: false }]);
    const onRecovered = vi.fn();

    render(
      <StrandedVmsBanner
        canEdit
        onRecovered={onRecovered}
        nodes={[
          {
            id: 'node-2',
            name: 'worker-02',
            haFencingMode: 'manual',
            strandedMachineCount: 2,
            strandedMachines: [
              { id: 'vm-1', name: 'Design-1' },
              { id: 'vm-2', name: 'Design-2' },
            ],
          },
        ]}
      />,
    );

    expect(screen.getByText(/2 VMs stranded/)).toBeInTheDocument();
    expect(screen.getByText(/Design-1, Design-2/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Confirm host is powered off/ }));

    // Confirm button in dialog is disabled until checkbox is ticked
    const dialogButtons = screen.getAllByRole('button', { name: /Confirm host is powered off/ });
    const submitBtn = dialogButtons[dialogButtons.length - 1];
    expect(submitBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('checkbox'));
    expect(submitBtn).not.toBeDisabled();

    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(confirmMut).toHaveBeenCalledWith({ variables: { nodeId: 'node-2' } });
    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ variant: 'success', title: 'Stranded VMs recovered' }));
    expect(onRecovered).toHaveBeenCalledTimes(1);
  });
});
