import { openSpiceClient } from '@/utils/spiceConnect';

/**
 * Supported remote display protocols for VM consoles.
 * - `spice`: Classic SPICE protocol (launched via virt-viewer `.vv` download).
 * - `infinigpu`: Low-latency GPU-accelerated streaming protocol (InfiniGPU client).
 */
export const DISPLAY_PROTOCOLS = Object.freeze({
  SPICE: 'spice',
  INFINIGPU: 'infinigpu',
});

const PROTOCOL_PREFIXES = Object.freeze({
  [DISPLAY_PROTOCOLS.SPICE]: 'spice://',
  [DISPLAY_PROTOCOLS.INFINIGPU]: 'infinigpu://',
});

/**
 * Detect the display protocol from a graphic connection URL.
 * Returns one of `DISPLAY_PROTOCOLS` values or `null` if unsupported.
 */
export const getDisplayProtocol = (url) => {
  if (!url || typeof url !== 'string') return null;
  const normalized = url.trim().toLowerCase();
  for (const [protocol, prefix] of Object.entries(PROTOCOL_PREFIXES)) {
    if (normalized.startsWith(prefix)) {
      return protocol;
    }
  }
  return null;
};

/**
 * Check whether a graphic connection URL uses a supported display protocol
 * (`spice://` or `infinigpu://`).
 */
export const isSupportedGraphicUrl = (url) => getDisplayProtocol(url) !== null;

/**
 * Parse an infinigpu://[token@]host[:port][/path] URL into its parts.
 * Returns null if the URL is not a valid InfiniGPU URL.
 */
export const parseInfinigpuUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const match = url.trim().match(/^infinigpu:\/\/(?:([^@]+)@)?([^:/?#]+)(?::(\d+))?(\/[^?#]*)?/i);
  if (!match) return null;
  const [, token, host, port, path] = match;
  let portNum;
  if (port !== undefined) {
    portNum = Number(port);
    if (!portNum || portNum <= 0 || portNum > 65535) return null;
  }
  return {
    host,
    port: portNum,
    token: token ? decodeURIComponent(token) : undefined,
    path: path || undefined,
    rawUrl: url.trim(),
  };
};

/**
 * Build a standard virt-viewer `.vv` configuration file for a SPICE connection.
 * Reference: https://gitlab.com/virt-viewer/virt-viewer/-/wikis/FileFormats
 */
export const buildSpiceVvContent = ({ host, port, password, title } = {}) => {
  if (!host || typeof host !== 'string' || !host.trim()) {
    throw new Error('SPICE host is required to build a .vv file.');
  }
  const portNum = Number(port);
  if (!Number.isInteger(portNum) || portNum <= 0 || portNum > 65535) {
    throw new Error('A valid SPICE port (1-65535) is required to build a .vv file.');
  }
  const lines = [
    '[virt-viewer]',
    'type=spice',
    `host=${host.trim()}`,
    `port=${portNum}`,
  ];
  if (password) lines.push(`password=${password}`);
  if (title) lines.push(`title=${title}`);
  lines.push('fullscreen=0');
  lines.push('delete-this-file=1');
  return `${lines.join('\n')}\n`;
};

/**
 * Trigger a one-click browser download of a SPICE `.vv` connection file.
 */
export const downloadSpiceVvFile = ({ host, port, password, title, filename } = {}) => {
  const content = buildSpiceVvContent({ host, port, password, title });
  const safeBase =
    String(filename || title || host || 'desktop')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'desktop';
  const downloadName = safeBase.endsWith('.vv') ? safeBase : `${safeBase}.vv`;

  const blob = new Blob([content], { type: 'application/x-virt-viewer' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = downloadName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(href), 2000);
  return { filename: downloadName, content };
};

/**
 * Open a remote display client for the given connection.
 *
 * Accepts either a connection object `{ url, vmName, password }` or a raw URL
 * string with an optional `{ vmName, password }` second argument.
 *
 * Returns a structured result `{ protocol, launched, title, description }` so
 * callers can surface protocol-appropriate notifications without hardcoding SPICE.
 */
export const openDisplayClient = (connection, options = {}) => {
  const conn =
    typeof connection === 'string'
      ? { url: connection, ...options }
      : { ...(connection || {}), ...options };

  const rawUrl = conn.url;
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new Error('No console connection is available for this VM.');
  }

  const protocol = getDisplayProtocol(rawUrl);
  if (!protocol) {
    throw new Error(`Unsupported display protocol in URL: ${rawUrl}`);
  }

  if (protocol === DISPLAY_PROTOCOLS.SPICE) {
    const spiceUrl =
      conn.password && !rawUrl.includes('@')
        ? rawUrl.replace('://', `://${encodeURIComponent(conn.password)}@`)
        : rawUrl;
    openSpiceClient(spiceUrl, { vmName: conn.vmName });
    return {
      protocol: DISPLAY_PROTOCOLS.SPICE,
      launched: true,
      title: 'Opening SPICE client',
      description:
        'A .vv file was downloaded. Your OS should open it with virt-viewer or the default SPICE client.',
    };
  }

  if (protocol === DISPLAY_PROTOCOLS.INFINIGPU) {
    const parsed = parseInfinigpuUrl(rawUrl);
    if (!parsed) {
      throw new Error('Invalid InfiniGPU URL');
    }
    const pathTicketMatch = parsed.path?.match(/\/infinigpu\/session\/([^/?#]+)/i);
    const ticket = parsed.token || (pathTicketMatch ? decodeURIComponent(pathTicketMatch[1]) : '');
    const targetId = encodeURIComponent(conn.machineId || 'session');
    const viewerUrl = ticket
      ? `/console/${targetId}?ticket=${encodeURIComponent(ticket)}`
      : `/console/${targetId}`;

    // Launch the native `infinigpu-client` directly via the OS `infinigpu://` URI handler
    // for instant 1-click hardware-accelerated streaming.
    if (typeof window !== 'undefined') {
      window.location.href = parsed.rawUrl;
    }

    const endpoint = parsed.port ? `${parsed.host}:${parsed.port}` : parsed.host;
    return {
      protocol: DISPLAY_PROTOCOLS.INFINIGPU,
      launched: true,
      viewerUrl,
      connection: parsed,
      title: 'Launching InfiniGPU Client',
      description: `Connecting native InfiniGPU viewer to ${endpoint}…`,
    };
  }

  throw new Error(`Unsupported display protocol: ${protocol}`);
};
