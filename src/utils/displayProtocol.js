import { openSpiceClient } from '@/utils/spiceConnect';
import { getBackendBaseUrl } from '@/lib/backendUrl';

/**
 * Supported remote display protocols for VM consoles.
 * - `spice`: Classic SPICE protocol (launched via virt-viewer `.vv` download).
 * - `infinigpu`: Low-latency GPU-accelerated streaming protocol (Infinibay Client).
 */
export const DISPLAY_PROTOCOLS = Object.freeze({
  SPICE: 'spice',
  INFINIGPU: 'infinigpu',
});

const PROTOCOL_PREFIXES = Object.freeze([
  ['spice://', DISPLAY_PROTOCOLS.SPICE],
  ['infinibay://', DISPLAY_PROTOCOLS.INFINIGPU],
  ['infinigpu://', DISPLAY_PROTOCOLS.INFINIGPU],
]);

/**
 * Default base URL for Infinibay Client native downloads.
 * Can be overridden at build/runtime via `NEXT_PUBLIC_CLIENT_DOWNLOAD_URL`.
 */
export const DEFAULT_CLIENT_DOWNLOAD_URL =
  'https://github.com/infinibay/infinibay/releases/latest';

export const getClientReleasesUrl = () => {
  const configured =
    typeof process !== 'undefined'
      ? process.env.NEXT_PUBLIC_CLIENT_DOWNLOAD_URL?.trim()
      : '';
  return (configured || DEFAULT_CLIENT_DOWNLOAD_URL).replace(/\/+$/, '');
};

/**
 * Return download metadata and URLs for supported desktop operating systems.
 */
export const getClientDownloadLinks = (baseUrl = getClientReleasesUrl()) => {
  const cleanBase = String(baseUrl || DEFAULT_CLIENT_DOWNLOAD_URL).replace(/\/+$/, '');
  return {
    windows: {
      os: 'windows',
      label: 'Download for Windows (.exe)',
      shortLabel: 'Windows (.exe)',
      format: '.exe',
      url: cleanBase,
      note: 'Windows 10/11 (x64 & ARM64). Registers infinibay:// automatically — no admin required.',
    },
    macos: {
      os: 'macos',
      label: 'Download for macOS (.dmg)',
      shortLabel: 'macOS (.dmg)',
      format: '.dmg',
      url: cleanBase,
      note: 'macOS 14+ (Apple Silicon & Intel). Drag Infinibay to Applications.',
    },
    linux: {
      os: 'linux',
      label: 'Download for Linux (.deb)',
      shortLabel: 'Linux (.deb)',
      format: '.deb',
      url: cleanBase,
      note: 'Ubuntu / Debian (x64 & ARM64). Includes URI handler and USB permissions.',
    },
    linuxAppImage: {
      os: 'linux',
      label: 'Download for Linux (.AppImage)',
      shortLabel: 'Linux (.AppImage)',
      format: '.AppImage',
      url: cleanBase,
      note: 'Portable AppImage for Fedora, Arch, and other distributions.',
    },
  };
};

/**
 * Detect the user's desktop operating system for download CTA selection.
 * Returns `'windows' | 'macos' | 'linux' | 'unknown'`.
 */
export const detectClientOs = () => {
  if (typeof navigator === 'undefined') return 'unknown';

  const uaDataPlatform = navigator.userAgentData?.platform;
  const platform = typeof navigator.platform === 'string' ? navigator.platform : '';
  const ua = typeof navigator.userAgent === 'string' ? navigator.userAgent : '';
  const combined = `${uaDataPlatform || ''} ${platform} ${ua}`.toLowerCase();

  if (!combined.trim()) return 'unknown';
  if (combined.includes('android') || combined.includes('iphone') || combined.includes('ipad')) {
    return 'unknown';
  }
  if (combined.includes('win')) return 'windows';
  if (combined.includes('mac') || combined.includes('darwin')) return 'macos';
  if (combined.includes('linux') || combined.includes('x11')) return 'linux';
  return 'unknown';
};

/**
 * Detect the display protocol from a graphic connection URL.
 * Returns one of `DISPLAY_PROTOCOLS` values or `null` if unsupported.
 */
export const getDisplayProtocol = (url) => {
  if (!url || typeof url !== 'string') return null;
  const normalized = url.trim().toLowerCase();
  for (const [prefix, protocol] of PROTOCOL_PREFIXES) {
    if (normalized.startsWith(prefix)) {
      return protocol;
    }
  }
  return null;
};

/**
 * Check whether a graphic connection URL uses a supported display protocol
 * (`spice://`, `infinibay://`, or `infinigpu://`).
 */
export const isSupportedGraphicUrl = (url) => getDisplayProtocol(url) !== null;

const hasUnsafeControlChars = (value) => /[\x00-\x1f\x7f\s]/.test(value);

/**
 * Parse either the canonical `infinibay://connect?host=<h>&port=<p>&vm=<id>&ticket=<t>[&name=<label>]`
 * URI or the legacy `infinigpu://[token@]host[:port][/path]` URI into its parts.
 * Returns `null` if the URL is not a valid InfiniGPU connection URI.
 */
export const parseInfinigpuUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || hasUnsafeControlChars(trimmed)) return null;

  // Canonical URI: infinibay://connect?host=...&port=...&vm=...&ticket=...[&name=...]
  if (/^infinibay:\/\//i.test(trimmed)) {
    const queryIdx = trimmed.indexOf('?');
    const authorityAndPath = (queryIdx === -1 ? trimmed : trimmed.slice(0, queryIdx))
      .replace(/^infinibay:\/\//i, '')
      .replace(/\/+$/, '')
      .toLowerCase();
    if (authorityAndPath !== 'connect') return null;

    const params = new URLSearchParams(queryIdx === -1 ? '' : trimmed.slice(queryIdx + 1));
    const host = params.get('host')?.trim() || '';
    if (!host || hasUnsafeControlChars(host)) return null;

    const portRaw = params.get('port')?.trim();
    let portNum;
    if (portRaw !== undefined && portRaw !== '') {
      if (!/^\d+$/.test(portRaw)) return null;
      portNum = Number(portRaw);
      if (!Number.isInteger(portNum) || portNum <= 0 || portNum > 65535) return null;
    }

    const ticket = params.get('ticket')?.trim() || undefined;
    const vmId = params.get('vm')?.trim() || undefined;
    const name = params.get('name')?.trim() || undefined;

    const parsed = {
      host,
      port: portNum,
      token: ticket,
      path: undefined,
      rawUrl: trimmed,
    };
    if (vmId) parsed.vmId = vmId;
    if (name) parsed.name = name;
    return parsed;
  }

  // Legacy URI: infinigpu://[token@]host[:port][/path]
  const match = trimmed.match(/^infinigpu:\/\/(?:([^@]+)@)?([^:/?#]+)(?::(\d+))?(\/[^?#]*)?/i);
  if (!match) return null;
  const [, token, host, port, path] = match;
  let portNum;
  if (port !== undefined) {
    portNum = Number(port);
    if (!portNum || portNum <= 0 || portNum > 65535) return null;
  }
  let decodedToken;
  if (token) {
    try {
      decodedToken = decodeURIComponent(token);
    } catch {
      return null;
    }
  }
  return {
    host,
    port: portNum,
    token: decodedToken,
    path: path || undefined,
    rawUrl: trimmed,
  };
};

/**
 * Redact embedded session tickets/tokens from an InfiniGPU URI before logging or displaying.
 */
export const redactConnectionUri = (url) => {
  if (!url || typeof url !== 'string') return '';
  return url
    .replace(/([?&](?:ticket|token)=)[^&#\s]+/gi, '$1[REDACTED]')
    .replace(/(infinigpu:\/\/)[^@\s/]+@/gi, '$1[REDACTED]@')
    .replace(/(\/infinigpu\/session\/)[^/?#\s]+/gi, '$1[REDACTED]');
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

const sanitizeDownloadFilename = (raw, extension, fallback = 'desktop') => {
  const safeBase =
    String(raw || fallback)
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || fallback;
  return safeBase.endsWith(extension) ? safeBase : `${safeBase}${extension}`;
};

const triggerBlobDownload = (blob, filename) => {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(href), 2000);
};

/**
 * Trigger a one-click browser download of a SPICE `.vv` connection file.
 */
export const downloadSpiceVvFile = ({ host, port, password, title, filename } = {}) => {
  const content = buildSpiceVvContent({ host, port, password, title });
  const downloadName = sanitizeDownloadFilename(filename || title || host, '.vv', 'desktop');
  const blob = new Blob([content], { type: 'application/x-virt-viewer' });
  triggerBlobDownload(blob, downloadName);
  return { filename: downloadName, content };
};

const parseContentDispositionFilename = (headerValue) => {
  if (!headerValue || typeof headerValue !== 'string') return null;
  const utf8Match = headerValue.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return null;
    }
  }
  const plainMatch = headerValue.match(/filename="?([^";]+)"?/i);
  return plainMatch?.[1]?.trim() || null;
};

/**
 * Download a signed, single-use `.infinibay` connection file for the given VM.
 * Uses the same JWT `Authorization` header + session cookie (`credentials: 'include'`)
 * pattern as other authenticated REST calls in the frontend.
 */
export const downloadInfiniGpuConnectionFile = async (machineId, { machineName } = {}) => {
  if (!machineId || typeof machineId !== 'string') {
    throw new Error('A desktop ID is required to download a .infinibay connection file.');
  }

  const headers = {
    Accept: 'application/x-infinibay-connection, application/json',
  };
  if (typeof window !== 'undefined' && window.localStorage) {
    const token = window.localStorage.getItem('token');
    if (token) {
      headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    }
  }

  const baseUrl = getBackendBaseUrl().replace(/\/+$/, '');
  const res = await fetch(
    `${baseUrl}/api/machines/${encodeURIComponent(machineId)}/connection-file`,
    {
      method: 'GET',
      credentials: 'include',
      headers,
    }
  );

  if (!res.ok) {
    let detail = `Could not download connection file (HTTP ${res.status}).`;
    try {
      const body = await res.json();
      if (body?.error || body?.message) {
        detail = body.error || body.message;
      }
    } catch {
      // Ignore non-JSON error bodies.
    }
    throw new Error(detail);
  }

  const rawBlob = await res.blob();
  const blob =
    rawBlob.type === 'application/x-infinibay-connection'
      ? rawBlob
      : new Blob([rawBlob], { type: 'application/x-infinibay-connection' });

  const headerName = parseContentDispositionFilename(res.headers.get('content-disposition'));
  const downloadName = sanitizeDownloadFilename(
    headerName || machineName || machineId,
    '.infinibay',
    'desktop'
  );

  triggerBlobDownload(blob, downloadName);
  return { filename: downloadName };
};

/**
 * Launch an `infinibay://` (or legacy `infinigpu://`) URI using the standard
 * `window.blur` + `document.visibilitychange` + timeout heuristic to detect
 * whether the OS handed the URI off to an installed Infinibay Client.
 *
 * Listeners and timers are registered before navigating to `uri` and cleaned up
 * on every exit path. Returns a `cancel()` function to abort detection early.
 */
export const openInfiniGpuUri = (
  uri,
  { onOpened, onNotInstalled, timeoutMs = 2000 } = {}
) => {
  if (!uri || typeof uri !== 'string') {
    throw new Error('A valid InfiniGPU URI is required.');
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  let settled = false;
  let timerId = null;

  const cleanup = () => {
    window.removeEventListener('blur', handleBlur);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  const handleOpened = () => {
    if (settled) return;
    settled = true;
    cleanup();
    if (typeof onOpened === 'function') {
      onOpened();
    }
  };

  const handleBlur = () => handleOpened();

  const handleVisibilityChange = () => {
    if (document.hidden) {
      handleOpened();
    }
  };

  window.addEventListener('blur', handleBlur);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  timerId = setTimeout(() => {
    if (settled) return;
    settled = true;
    cleanup();
    if (typeof onNotInstalled === 'function') {
      onNotInstalled();
    }
  }, timeoutMs);

  try {
    window.location.href = uri;
  } catch (err) {
    settled = true;
    cleanup();
    throw err;
  }

  return () => {
    if (settled) return;
    settled = true;
    cleanup();
  };
};

/**
 * Open a remote display client for the given connection.
 *
 * Accepts either a connection object `{ url, vmName, password, protocol, machineId, onOpened, onNotInstalled, timeoutMs }`
 * or a raw URL string with an optional options second argument.
 *
 * Returns a structured result `{ protocol, launched, title, description, cancel? }` so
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
    throw new Error(`Unsupported display protocol in URL: ${redactConnectionUri(rawUrl)}`);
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
    const resolvedMachineId = conn.machineId || parsed.vmId || 'session';
    const targetId = encodeURIComponent(resolvedMachineId);
    const viewerUrl = `/console/${targetId}`;

    let cancel = () => {};
    if (typeof window !== 'undefined') {
      if (typeof conn.onOpened === 'function' || typeof conn.onNotInstalled === 'function') {
        cancel = openInfiniGpuUri(parsed.rawUrl, {
          onOpened: conn.onOpened,
          onNotInstalled: conn.onNotInstalled,
          timeoutMs: conn.timeoutMs,
        });
      } else {
        window.location.href = parsed.rawUrl;
      }
    }

    const endpoint = parsed.port ? `${parsed.host}:${parsed.port}` : parsed.host;
    return {
      protocol: DISPLAY_PROTOCOLS.INFINIGPU,
      launched: true,
      viewerUrl,
      connection: parsed,
      endpoint,
      cancel,
      title: 'Opening Infinibay Client…',
      description: `Connecting Infinibay Client to ${endpoint}.`,
    };
  }

  throw new Error(`Unsupported display protocol: ${protocol}`);
};
