'use client';

import { PoolEditorModal } from './pool-editor-modal';

// Backwards-compatible wrapper for any callers importing NewPoolDialog directly.
export function NewPoolDialog({ onClose, onCreated }) {
  return (
    <PoolEditorModal
      open
      pool={null}
      onClose={onClose}
      onSaved={onCreated}
    />
  );
}
