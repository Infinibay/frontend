'use client';

import { useCallback, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { createDebugger } from '@/utils/debug';
import {
  useRestartMachineMutation,
  useCreateSnapshotMutation,
} from '@/gql/hooks';
import {
  playVm,
  pauseVm,
  stopVm,
  deleteVm,
  deselectMachine,
} from '@/state/slices/vms';
import { extractActionError } from './desktopNormalizer';

const debug = createDebugger('frontend:hooks:useComputerActions');

export function useComputerActions() {
  const dispatch = useDispatch();
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState({
    isOpen: false,
    machine: null,
  });

  const [restartMachine] = useRestartMachineMutation();
  const [createSnapshot] = useCreateSnapshotMutation();

  const handlePcSelect = useCallback(
    (machine, queryString = '') => {
      if (!machine?.id) return;
      const departmentName = machine.department?.name;
      const suffix = queryString
        ? queryString.startsWith('?')
          ? queryString
          : `?${queryString}`
        : '';
      if (departmentName) {
        router.push(
          `/departments/${encodeURIComponent(departmentName)}/desktops/${machine.id}${suffix}`,
        );
        return;
      }
      router.push(`/desktops/${machine.id}${suffix}`);
    },
    [router],
  );

  const handleDetailsClose = useCallback(
    (open) => {
      if (!open) {
        dispatch(deselectMachine());
      }
    },
    [dispatch],
  );

  const handlePlay = useCallback(
    async (machine) => {
      if (!machine?.id) return;
      try {
        await dispatch(playVm({ id: machine.id })).unwrap();
        const isPaused = ['paused', 'suspended'].includes(
          String(machine.status || '').toLowerCase(),
        );
        toast.success(
          isPaused
            ? `Resumed ${machine.name || 'desktop'}`
            : `Started ${machine.name || 'desktop'}`,
        );
      } catch (error) {
        debug.error('play', 'Failed to start desktop', { id: machine.id, error });
        toast.error(extractActionError(error, 'Failed to start desktop'));
      }
    },
    [dispatch],
  );

  const handlePause = useCallback(
    async (machine) => {
      if (!machine?.id) return;
      try {
        await dispatch(pauseVm({ id: machine.id })).unwrap();
        toast.success(`Paused ${machine.name || 'desktop'}`);
      } catch (error) {
        debug.error('pause', 'Failed to pause desktop', { id: machine.id, error });
        toast.error(extractActionError(error, 'Failed to pause desktop'));
      }
    },
    [dispatch],
  );

  const handleStop = useCallback(
    async (machine) => {
      if (!machine?.id) return;
      try {
        debug.log('stop', 'Stopping desktop:', { id: machine.id, name: machine.name });
        await dispatch(stopVm({ id: machine.id })).unwrap();
        toast.success(`Stopped ${machine.name || 'desktop'}`);
      } catch (error) {
        debug.error('stop', 'Failed to stop desktop', { id: machine.id, error });
        toast.error(extractActionError(error, 'Failed to stop desktop'));
      }
    },
    [dispatch],
  );

  const handleReboot = useCallback(
    async (machine) => {
      if (!machine?.id) return;
      try {
        const { data, error } = await restartMachine({
          variables: { id: machine.id },
        });
        if (error) throw error;
        if (data?.restartMachine?.success === false) {
          throw new Error(
            data.restartMachine.message || `Failed to reboot ${machine.name || 'desktop'}`,
          );
        }
        toast.success(`Rebooting ${machine.name || 'desktop'}…`);
      } catch (error) {
        debug.error('reboot', 'Failed to reboot desktop', { id: machine.id, error });
        toast.error(extractActionError(error, 'Failed to reboot desktop'));
      }
    },
    [restartMachine],
  );

  const handlePowerAction = useCallback(
    async (machine, action) => {
      if (!machine?.id) return;
      if (action === 'start' || action === 'resume') return handlePlay(machine);
      if (action === 'pause') return handlePause(machine);
      if (action === 'reboot' || action === 'restart') return handleReboot(machine);
      if (action === 'stop') return handleStop(machine);
    },
    [handlePlay, handlePause, handleReboot, handleStop],
  );

  const handleSaveCheckpoint = useCallback(
    async (machine, label = 'Quick Inspector Checkpoint') => {
      if (!machine?.id) return;
      const timestamp = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const name = `${label} (${timestamp})`;
      try {
        const { data, error } = await createSnapshot({
          variables: {
            input: {
              machineId: machine.id,
              name,
              description: `Saved from Desktops Inspector at ${new Date().toISOString()}`,
            },
          },
        });
        if (error) throw error;
        if (data?.createSnapshot?.success === false) {
          throw new Error(
            data.createSnapshot.message || 'Could not save undo checkpoint.',
          );
        }
        toast.success(`Saved undo point for ${machine.name || 'desktop'}`);
      } catch (error) {
        debug.error('checkpoint', 'Failed to save undo point', { id: machine.id, error });
        toast.error(extractActionError(error, 'Failed to save undo checkpoint'));
      }
    },
    [createSnapshot],
  );

  const handleDelete = useCallback((machine) => {
    setDeleteConfirmation({
      isOpen: true,
      machine,
    });
  }, []);

  const confirmDelete = useCallback(async () => {
    const machine = deleteConfirmation.machine;
    if (!machine || isDeleting) return;

    setIsDeleting(true);
    try {
      await dispatch(deleteVm({ id: machine.id })).unwrap();
      handleDetailsClose(false);
      toast.success(`Deleted ${machine.name || 'desktop'}`);
      setDeleteConfirmation({ isOpen: false, machine: null });
    } catch (error) {
      debug.error('delete', 'Failed to delete desktop', { id: machine.id, error });
      toast.error(extractActionError(error, 'Failed to delete desktop'));
    } finally {
      setIsDeleting(false);
    }
  }, [deleteConfirmation.machine, isDeleting, dispatch, handleDetailsClose]);

  const cancelDelete = useCallback(() => {
    setDeleteConfirmation({ isOpen: false, machine: null });
  }, []);

  return {
    handlePcSelect,
    handleDetailsClose,
    handlePlay,
    handlePause,
    handleStop,
    handleReboot,
    handlePowerAction,
    handleSaveCheckpoint,
    handleDelete,
    deleteConfirmation,
    confirmDelete,
    cancelDelete,
    isDeleting,
  };
}
