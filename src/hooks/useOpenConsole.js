'use client';

import { useCallback, useEffect, useRef } from 'react';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client';
import { toast } from 'sonner';
import { useGraphicConnectionLazyQuery } from '@/gql/hooks';
import { useInfiniGpuConnectDialog } from '@/contexts/InfiniGpuConnectProvider';
import {
  DISPLAY_PROTOCOLS,
  getDisplayProtocol,
  openDisplayClient,
  parseInfinigpuUrl,
} from '@/utils/displayProtocol';
import { createDebugger } from '@/utils/debug';

const debug = createDebugger('frontend:console:open');

export function extractConsoleErrorMessage(err) {
  if (!err) return 'Invalid connection information.';
  if (CombinedGraphQLErrors.is(err)) {
    const first = err.errors?.[0];
    if (first?.extensions?.code === 'FORBIDDEN') {
      return 'You do not have permission to open this desktop console. Ask an administrator for vm:console access.';
    }
    return first?.message || err.message || 'Unable to request a console session.';
  }
  if (ServerError.is(err)) {
    if (err.bodyText) {
      try {
        const parsed = JSON.parse(err.bodyText);
        if (parsed?.errors?.[0]?.message) return parsed.errors[0].message;
        if (parsed?.error || parsed?.message) return parsed.error || parsed.message;
      } catch {
        // Ignore non-JSON error bodies.
      }
    }
    return `Server returned HTTP ${err.statusCode}. Try again in a moment.`;
  }
  return err?.message || 'Invalid connection information.';
}

/**
 * Hook that opens a VM's remote display console (SPICE or InfiniGPU) via the
 * master's per-session relay.
 *
 * On click it asks the backend (`graphicConnection`) for a live connection
 * (`fetchPolicy: 'network-only'` so retries always receive a fresh single-use
 * ticket). For InfiniGPU, it runs the standard 2-second `blur` /
 * `visibilitychange` heuristic:
 * - If the browser loses focus or hides, it shows a subtle toast
 *   (*"Opening InfiniGPU Client…"* with a *"Didn't open?"* action).
 * - If 2 seconds elapse with no focus change, it opens `ConnectInfiniGpuDialog`
 *   (via `options.onNotInstalled` if provided, or the global
 *   `InfiniGpuConnectProvider` mounted in the root layout).
 *
 * `fallbackUrl` (the pre-baked `configuration.graphic`) is used only if the
 * backend returns no link — e.g. the proxy is disabled and a direct route works.
 */
export function useOpenConsole(options = {}) {
  const { onNotInstalled, timeoutMs } = options;
  const connectDialogCtx = useInfiniGpuConnectDialog();
  const [fetchGraphicConnection] = useGraphicConnectionLazyQuery({
    fetchPolicy: 'network-only',
  });
  const cancelLaunchRef = useRef(null);

  useEffect(() => {
    return () => {
      if (typeof cancelLaunchRef.current === 'function') {
        cancelLaunchRef.current();
        cancelLaunchRef.current = null;
      }
    };
  }, []);

  const showInstallDialog = useCallback(
    (payload) => {
      if (typeof onNotInstalled === 'function') {
        onNotInstalled(payload);
        return;
      }
      if (connectDialogCtx?.openConnectDialog) {
        connectDialogCtx.openConnectDialog(payload);
      } else {
        debug.warn('dialog', 'InfiniGPU install dialog triggered outside InfiniGpuConnectProvider', {
          machineId: payload?.machineId,
        });
      }
    },
    [onNotInstalled, connectDialogCtx]
  );

  const openConsole = useCallback(
    async (vm, fallbackUrl = null) => {
      if (!vm?.id) return;

      if (typeof cancelLaunchRef.current === 'function') {
        cancelLaunchRef.current();
        cancelLaunchRef.current = null;
      }

      try {
        const { data, error } = await fetchGraphicConnection({
          variables: { id: vm.id },
          fetchPolicy: 'network-only',
        });
        if (error) throw error;

        const conn = data?.graphicConnection;
        const url = conn?.link || fallbackUrl;
        if (!url) throw new Error('No console connection is available for this VM.');

        const protocol =
          conn?.protocol === DISPLAY_PROTOCOLS.INFINIGPU
            ? DISPLAY_PROTOCOLS.INFINIGPU
            : getDisplayProtocol(url);

        if (protocol === DISPLAY_PROTOCOLS.INFINIGPU) {
          const parsed = parseInfinigpuUrl(url);
          const endpoint = parsed
            ? parsed.port
              ? `${parsed.host}:${parsed.port}`
              : parsed.host
            : undefined;

          const dialogPayload = {
            machineId: vm.id,
            machineName: vm.name || parsed?.name || undefined,
            endpoint,
            onRetry: () => openConsole(vm, fallbackUrl),
          };

          const result = openDisplayClient({
            url,
            protocol: DISPLAY_PROTOCOLS.INFINIGPU,
            password: conn?.password,
            vmName: vm?.name,
            machineId: vm?.id,
            timeoutMs,
            onOpened: () => {
              cancelLaunchRef.current = null;
              toast('Opening InfiniGPU Client…', {
                description: endpoint
                  ? `Connecting to ${vm?.name || endpoint}.`
                  : 'Handing off session to the native viewer.',
                action: {
                  label: "Didn't open?",
                  onClick: () => showInstallDialog(dialogPayload),
                },
              });
            },
            onNotInstalled: () => {
              cancelLaunchRef.current = null;
              showInstallDialog(dialogPayload);
            },
          });

          cancelLaunchRef.current = result.cancel || null;
          return;
        }

        const result = openDisplayClient({
          url,
          password: conn?.password,
          vmName: vm?.name,
          machineId: vm?.id,
        });
        toast(result.title, {
          description: result.description,
        });
      } catch (err) {
        if (err?.name === 'AbortError') return;
        const message = extractConsoleErrorMessage(err);
        debug.error('open', 'Failed to open display client', {
          machineId: vm?.id,
          error: err?.message,
        });
        toast.error("Couldn't open display client", {
          description: message,
        });
      }
    },
    [fetchGraphicConnection, showInstallDialog, timeoutMs]
  );

  return openConsole;
}
