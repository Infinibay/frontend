import { useCallback } from 'react';
import { toast } from 'sonner';
import { useGraphicConnectionLazyQuery } from '@/gql/hooks';
import { openDisplayClient } from '@/utils/displayProtocol';

/**
 * Hook that opens a VM's remote display console (SPICE or InfiniGPU) via the
 * master's per-session relay.
 *
 * On click it asks the backend (`graphicConnection`) for a live connection: the
 * backend provisions a relay session and returns a link pointing at the MASTER
 * ingress (host:port), not the VM's raw bind address (which is 0.0.0.0/loopback
 * and not dialable from the client). The returned link + password are handed to
 * `openDisplayClient`, which dispatches to the appropriate protocol handler.
 *
 * `fallbackUrl` (the pre-baked `configuration.graphic`) is used only if the
 * backend returns no link — e.g. the proxy is disabled and a direct route works.
 */
export function useOpenConsole() {
  const [fetchGraphicConnection] = useGraphicConnectionLazyQuery();

  return useCallback(
    async (vm, fallbackUrl = null) => {
      if (!vm?.id) return;
      try {
        const { data } = await fetchGraphicConnection({ variables: { id: vm.id } });
        const conn = data?.graphicConnection;
        const url = conn?.link || fallbackUrl;
        if (!url) throw new Error('No console connection is available for this VM.');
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
        toast.error('Could not open display client', {
          description: err?.message || 'Invalid connection info',
        });
      }
    },
    [fetchGraphicConnection]
  );
}
