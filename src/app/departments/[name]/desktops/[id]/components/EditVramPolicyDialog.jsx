'use client';

import { useEffect, useState } from 'react';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import {
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
} from '@infinibay/harbor';
import { toast } from 'sonner';
import ElasticVramPolicyControl, { formatVramGb } from '@/components/gpu/ElasticVramPolicyControl';

const UPDATE_MACHINE_GPU_VRAM = gql`
  mutation UpdateMachineGpuVram($machineId: String!, $gpuVramMinMb: Int!, $gpuVramMaxMb: Int!) {
    updateMachineGpuVram(
      machineId: $machineId
      gpuVramMinMb: $gpuVramMinMb
      gpuVramMaxMb: $gpuVramMaxMb
    ) {
      id
      configuration
    }
  }
`;

export default function EditVramPolicyDialog({
  open,
  onClose,
  vmId,
  vmName,
  currentMinMb,
  currentMaxMb,
  ceilingMb = 22016,
  onSaved,
}) {
  const [minMb, setMinMb] = useState(currentMinMb || 2048);
  const [maxMb, setMaxMb] = useState(currentMaxMb || 8192);

  useEffect(() => {
    if (open) {
      const nextMin = Math.max(1024, currentMinMb || 2048);
      const nextMax = Math.max(nextMin, currentMaxMb || 8192);
      setMinMb(nextMin);
      setMaxMb(Math.min(nextMax, ceilingMb || 22016));
    }
  }, [open, currentMinMb, currentMaxMb, ceilingMb]);

  const [updateVram, { loading }] = useMutation(UPDATE_MACHINE_GPU_VRAM);

  const handleSave = async () => {
    try {
      await updateVram({
        variables: {
          machineId: vmId,
          gpuVramMinMb: Math.round(minMb),
          gpuVramMaxMb: Math.round(maxMb),
        },
      });
      toast.success(
        `VRAM policy updated (${formatVramGb(minMb)} min · ${formatVramGb(maxMb)} max)`,
      );
      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error('Could not update VRAM policy', {
        description: err?.message || 'Unexpected error updating GPU VRAM bounds.',
      });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} size="lg">
      <DialogTitle>Edit Elastic VRAM Policy</DialogTitle>
      <DialogDescription>
        Adjust guaranteed floor and dynamic burst ceiling for <strong>{vmName || 'this desktop'}</strong>.
        Changes are applied live to the InfiniGPU host without rebooting.
      </DialogDescription>
      <DialogBody>
        <ElasticVramPolicyControl
          minMb={minMb}
          maxMb={maxMb}
          ceilingMb={ceilingMb}
          disabled={loading}
          onChange={(nextMin, nextMax) => {
            setMinMb(nextMin);
            setMaxMb(nextMax);
          }}
        />
      </DialogBody>
      <DialogButtons>
        <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button type="button" variant="primary" onClick={handleSave} loading={loading}>
          Save VRAM Policy
        </Button>
      </DialogButtons>
    </Dialog>
  );
}
