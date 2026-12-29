import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { HardDrive, Camera } from 'lucide-react';

const {
  updateVramMock,
  useUsersQueryMock,
  updateMachineUserMock,
  toastSuccess,
  toastError,
} = vi.hoisted(() => ({
  updateVramMock: vi.fn(),
  useUsersQueryMock: vi.fn(),
  updateMachineUserMock: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('@apollo/client/react', () => ({
  useMutation: () => [updateVramMock, { loading: false }],
}));

vi.mock('@/gql/hooks', () => ({
  useUsersQuery: (...args) => useUsersQueryMock(...args),
  useUpdateMachineUserMutation: () => [updateMachineUserMock, { loading: false }],
}));

vi.mock('sonner', () => ({
  toast: {
    success: (...args) => toastSuccess(...args),
    error: (...args) => toastError(...args),
  },
}));

import { BackupPresetPicker } from '@/app/departments/[name]/desktops/[id]/components/backups/BackupPresetPicker';
import EditVramPolicyDialog from '@/app/departments/[name]/desktops/[id]/components/EditVramPolicyDialog';
import ChangeOwnerDialog from '@/app/departments/[name]/desktops/[id]/components/ChangeOwnerDialog';
import NetworkHealthScore from '@/app/departments/[name]/components/NetworkHealthScore';
import { calculateNetworkHealth } from '@/app/departments/[name]/components/networkDiagnosticsHelp';

describe('Desktop dialogs, backup preset picker, and network health diagnostics', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (typeof globalThis.IntersectionObserver === 'undefined') {
      globalThis.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  describe('BackupPresetPicker', () => {
    it('renders radio options, marks recommended & disabled presets, and ignores clicks on disabled options', () => {
      const onChange = vi.fn();
      const presets = [
        {
          id: 'qcow2-live',
          title: 'Live Snapshot',
          subtitle: 'Zero downtime',
          icon: Camera,
          accent: 'info',
          recommended: true,
          pros: ['Instant', 'Space efficient'],
          cons: ['Local only'],
        },
        {
          id: 'nfs-archive',
          title: 'Offsite Archive',
          subtitle: 'Requires shared NFS',
          icon: HardDrive,
          accent: 'warning',
          disabled: true,
          disabledBadge: 'No NFS',
          disabledReason: 'Mount NFS storage first',
          pros: ['Off-host safety'],
          cons: ['Slower'],
        },
      ];

      render(<BackupPresetPicker presets={presets} value="qcow2-live" onChange={onChange} />);

      const radios = screen.getAllByRole('radio');
      expect(radios).toHaveLength(2);
      expect(radios[0]).toHaveAttribute('aria-checked', 'true');
      expect(radios[1]).toBeDisabled();
      expect(screen.getByText('Recommended')).toBeInTheDocument();
      expect(screen.getByText('No NFS')).toBeInTheDocument();
      expect(screen.getByText('Mount NFS storage first')).toBeInTheDocument();

      fireEvent.click(radios[1]);
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.click(radios[0]);
      expect(onChange).toHaveBeenCalledWith('qcow2-live');
    });
  });

  describe('EditVramPolicyDialog', () => {
    it('saves updated VRAM bounds via mutation and handles failures with error toast', async () => {
      updateVramMock
        .mockResolvedValueOnce({ data: { updateMachineGpuVram: { id: 'vm-1' } } })
        .mockRejectedValueOnce(new Error('GPU ceiling exceeded'));
      const onSaved = vi.fn();
      const onClose = vi.fn();

      render(
        <EditVramPolicyDialog
          open
          onClose={onClose}
          vmId="vm-1"
          vmName="cad-workstation-01"
          currentMinMb={2048}
          currentMaxMb={8192}
          ceilingMb={22016}
          onSaved={onSaved}
        />,
      );

      expect(screen.getByText('Edit Elastic VRAM Policy')).toBeInTheDocument();
      expect(screen.getByText('cad-workstation-01')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Save VRAM Policy' }));
      await waitFor(() => {
        expect(updateVramMock).toHaveBeenCalledWith({
          variables: { machineId: 'vm-1', gpuVramMinMb: 2048, gpuVramMaxMb: 8192 },
        });
      });
      expect(toastSuccess).toHaveBeenCalledWith(expect.stringContaining('VRAM policy updated'));
      expect(onSaved).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);

      // Failure path
      fireEvent.click(screen.getByRole('button', { name: 'Save VRAM Policy' }));
      await waitFor(() => {
        expect(toastError).toHaveBeenCalledWith(
          'Could not update VRAM policy',
          expect.objectContaining({ description: 'GPU ceiling exceeded' }),
        );
      });
    });
  });

  describe('ChangeOwnerDialog', () => {
    it('unassigns owner when no currentUser is set and saves userId: null', async () => {
      useUsersQueryMock.mockReturnValue({
        data: {
          users: [
            { id: 'u1', firstName: 'Jane', lastName: 'Doe', email: 'jane@corp.local' },
          ],
        },
        loading: false,
      });
      updateMachineUserMock.mockResolvedValue({ data: { updateMachineUser: { id: 'vm-7' } } });
      const onClose = vi.fn();

      render(<ChangeOwnerDialog open onClose={onClose} vmId="vm-7" currentUser={null} />);
      expect(screen.getByText('Change desktop owner')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => {
        expect(updateMachineUserMock).toHaveBeenCalledWith({
          variables: { input: { id: 'vm-7', userId: null } },
        });
      });
      expect(toastSuccess).toHaveBeenCalledWith('Owner removed');
      expect(onClose).toHaveBeenCalled();
    });

    it('preserves existing currentUser id and surfaces mutation error', async () => {
      useUsersQueryMock.mockReturnValue({
        data: {
          users: [{ id: 'u9', firstName: 'Alan', lastName: 'Turing', email: 'alan@corp.local' }],
        },
        loading: false,
      });
      updateMachineUserMock.mockRejectedValue(new Error('Permission denied'));

      render(
        <ChangeOwnerDialog open onClose={vi.fn()} vmId="vm-7" currentUser={{ id: 'u9' }} />,
      );

      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
      await waitFor(() => {
        expect(updateMachineUserMock).toHaveBeenCalledWith({
          variables: { input: { id: 'vm-7', userId: 'u9' } },
        });
      });
      expect(toastError).toHaveBeenCalledWith(
        'Could not change owner',
        expect.objectContaining({ description: 'Permission denied' }),
      );
    });
  });

  describe('NetworkHealthScore & calculateNetworkHealth', () => {
    it('computes healthy (100), degraded, and critical scores and renders status badges', () => {
      expect(calculateNetworkHealth(null)).toEqual({
        score: 0,
        status: 'critical',
        failedChecks: [],
        passedChecks: [],
      });

      const fullHealthy = {
        bridge: { exists: true, isUp: true },
        dnsmasq: { isRunning: true, listeningPort: true, configExists: true },
        nat: { ruleExists: true, ipForwardingEnabled: true },
      };
      expect(calculateNetworkHealth(fullHealthy)).toMatchObject({
        score: 100,
        status: 'healthy',
        failedChecks: [],
      });

      const { rerender } = render(<NetworkHealthScore diagnostics={fullHealthy} />);
      expect(screen.getByText('Network Operational')).toBeInTheDocument();
      expect(screen.getByText('7 OK')).toBeInTheDocument();
      expect(screen.getByText('Health')).toBeInTheDocument();

      const partialDegraded = {
        bridge: { exists: true, isUp: true },
        dnsmasq: { isRunning: true, listeningPort: true, configExists: true },
        nat: { ruleExists: false, ipForwardingEnabled: false },
      };
      expect(calculateNetworkHealth(partialDegraded)).toMatchObject({
        score: 70,
        status: 'degraded',
      });
      rerender(<NetworkHealthScore diagnostics={partialDegraded} />);
      expect(screen.getByText('Network Degraded')).toBeInTheDocument();
      expect(screen.getByText('5 OK')).toBeInTheDocument();
      expect(screen.getByText('2 issues')).toBeInTheDocument();
    });
  });
});
