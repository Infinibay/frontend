'use client';

import { Alert, Button } from '@infinibay/harbor';
import { AlertCircle, Trash2 } from 'lucide-react';
import { StudioModal } from '@/components/common/StudioModal';

export function DeletePoolDialog({ pool, onClose, onConfirm, loading = false }) {
  return (
    <StudioModal
      open={!!pool}
      onClose={() => !loading && onClose?.()}
      title={pool ? `Delete "${pool.name}"?` : 'Delete pool'}
      description={
        pool
          ? `This archives all ${pool.currentSize} desktop${pool.currentSize !== 1 ? 's' : ''} in "${pool.name}" and removes the pool.`
          : 'This action cannot be undone.'
      }
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            icon={<Trash2 size={13} />}
            onClick={onConfirm}
            loading={loading}
          >
            Delete Pool
          </Button>
        </>
      }
    >
      <Alert tone="danger" size="sm" icon={<AlertCircle size={14} />}>
        Active sessions on these desktops will be terminated. This cannot be undone.
      </Alert>
    </StudioModal>
  );
}
