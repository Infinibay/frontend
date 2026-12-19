'use client';

import * as React from 'react';
import { ConnectInfiniGpuDialog } from '@/components/workspace/ConnectInfiniGpuDialog';

const InfiniGpuConnectContext = React.createContext(null);

/**
 * Optional hook for opening/closing the shared InfiniGPU install dialog.
 * Returns `null` when rendered outside `InfiniGpuConnectProvider` (e.g. unit tests)
 * so callers like `useOpenConsole` degrade gracefully.
 */
export function useInfiniGpuConnectDialog() {
  return React.useContext(InfiniGpuConnectContext);
}

export function InfiniGpuConnectProvider({ children }) {
  const [dialogState, setDialogState] = React.useState({
    open: false,
    machineId: null,
    machineName: null,
    endpoint: null,
    onRetry: null,
  });

  const openConnectDialog = React.useCallback((payload = {}) => {
    setDialogState({
      open: true,
      machineId: payload.machineId || null,
      machineName: payload.machineName || null,
      endpoint: payload.endpoint || null,
      onRetry: typeof payload.onRetry === 'function' ? payload.onRetry : null,
    });
  }, []);

  const closeConnectDialog = React.useCallback(() => {
    setDialogState((prev) => (prev.open ? { ...prev, open: false } : prev));
  }, []);

  const handleRetry = React.useCallback(async () => {
    const retryFn = dialogState.onRetry;
    if (!retryFn) return;
    closeConnectDialog();
    await retryFn();
  }, [dialogState.onRetry, closeConnectDialog]);

  const value = React.useMemo(
    () => ({ openConnectDialog, closeConnectDialog }),
    [openConnectDialog, closeConnectDialog]
  );

  return (
    <InfiniGpuConnectContext.Provider value={value}>
      {children}
      <ConnectInfiniGpuDialog
        open={dialogState.open}
        onClose={closeConnectDialog}
        machineId={dialogState.machineId}
        machineName={dialogState.machineName}
        endpoint={dialogState.endpoint}
        onRetry={dialogState.onRetry ? handleRetry : undefined}
      />
    </InfiniGpuConnectContext.Provider>
  );
}
