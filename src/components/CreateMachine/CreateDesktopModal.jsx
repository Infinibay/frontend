'use client';

import React from 'react';
import { StudioModal } from '@/components/common/StudioModal';
import { CreateDesktopWizard } from './CreateDesktopWizard';

/**
 * Modal wrapper for the 5-step Create Desktop Wizard invoked from
 * Overview, Desktops, and Blueprints. Fits comfortably on 1920x1080.
 */
export function CreateDesktopModal({
  open,
  onClose,
  departmentId = null,
  initialBlueprintId = null,
  onCreated = null,
}) {
  return (
    <StudioModal
      open={open}
      onClose={onClose}
      title="Create New Desktop"
      size="lg"
    >
      {open ? (
        <CreateDesktopWizard
          compact
          departmentId={departmentId}
          initialBlueprintId={initialBlueprintId}
          onClose={onClose}
          onCreated={(created) => {
            onClose?.();
            onCreated?.(created);
          }}
        />
      ) : null}
    </StudioModal>
  );
}

export default CreateDesktopModal;
