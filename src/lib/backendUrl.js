'use client';

function isAbsoluteHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

function isRelativePath(url) {
  return typeof url === 'string' && url.startsWith('/');
}

function isLoopbackUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '::1'
    );
  } catch {
    return true;
  }
}

function isDirectNextDevOrigin() {
  return typeof window !== 'undefined' && Boolean(window.location) && window.location.port === '3000';
}

/**
 * Resolves the backend origin dynamically at runtime so Infinibay works from
 * localhost, LAN IPs, HA VIPs (e.g. https://10.0.10.50), or corporate domains
 * behind Caddy without rebuilding the Next.js bundle.
 */
export function getBackendBaseUrl() {
  const configured =
    typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_BACKEND_HOST?.trim() : '';

  if (typeof window !== 'undefined' && window.location) {
    // Explicit non-loopback absolute override (e.g. split API domain) wins.
    if (isAbsoluteHttpUrl(configured) && !isLoopbackUrl(configured)) {
      return configured.replace(/\/+$/, '');
    }
    // Direct Next.js dev server (:3000) without Caddy proxy -> pair with :4000 on same hostname.
    if (isDirectNextDevOrigin()) {
      return `${window.location.protocol}//${window.location.hostname}:4000`;
    }
    // Behind Caddy unified proxy (:80, :443, :8080, VIP, or FQDN) -> same-origin.
    return window.location.origin.replace(/\/+$/, '');
  }

  const serverFallback =
    typeof process !== 'undefined' ? process.env.BACKEND_INTERNAL_URL?.trim() : '';
  const resolved = isAbsoluteHttpUrl(configured)
    ? configured
    : serverFallback || 'http://localhost:4000';
  return resolved.replace(/\/+$/, '');
}

/**
 * Resolves the GraphQL HTTP endpoint URL dynamically at runtime.
 * Defaults to the relative `/graphql` path when served behind Caddy so requests
 * stay same-origin across any VIP or FQDN without build-time host baking.
 */
export function getGraphqlUrl() {
  const configured =
    typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_GRAPHQL_API_URL?.trim() : '';

  if (typeof window !== 'undefined' && window.location) {
    // Relative path (e.g. "/graphql"): keep relative behind Caddy, or pair with :4000 in direct :3000 dev.
    if (isRelativePath(configured)) {
      return isDirectNextDevOrigin() ? `${getBackendBaseUrl()}${configured}` : configured;
    }
    // Explicit non-loopback absolute override wins.
    if (isAbsoluteHttpUrl(configured) && !isLoopbackUrl(configured)) {
      return configured;
    }
    // Direct Next.js dev server (:3000) without Caddy -> http(s)://<host>:4000/graphql.
    if (isDirectNextDevOrigin()) {
      return `${getBackendBaseUrl()}/graphql`;
    }
    // Behind Caddy (VIP / FQDN / :8080) -> relative `/graphql`.
    return '/graphql';
  }

  if (isAbsoluteHttpUrl(configured)) {
    return configured;
  }
  if (isRelativePath(configured)) {
    return `${getBackendBaseUrl()}${configured}`;
  }
  return `${getBackendBaseUrl()}/graphql`;
}

/**
 * Resolves the GraphQL WebSocket endpoint (`ws://` or `wss://`) for graphql-ws.
 * Handles relative `/graphql` paths by anchoring them to the current browser origin.
 */
export function getGraphqlWsUrl() {
  const graphqlUrl = getGraphqlUrl();

  if (isRelativePath(graphqlUrl)) {
    if (typeof window !== 'undefined' && window.location) {
      const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${wsProtocol}//${window.location.host}${graphqlUrl}`;
    }
    return `${getBackendBaseUrl().replace(/^http/i, 'ws')}${graphqlUrl}`;
  }

  return graphqlUrl.replace(/^http/i, 'ws');
}

/**
 * Resolves the Socket.IO server URL.
 * Returns `undefined` when served behind Caddy (same-origin relative connection)
 * so socket.io-client connects cleanly to the current VIP/FQDN over `/socket.io/`.
 */
export function getSocketIoUrl() {
  const configured =
    typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_BACKEND_HOST?.trim() : '';

  if (typeof window !== 'undefined' && window.location) {
    if (isAbsoluteHttpUrl(configured) && !isLoopbackUrl(configured)) {
      return configured.replace(/\/+$/, '');
    }
    if (isDirectNextDevOrigin()) {
      return `${window.location.protocol}//${window.location.hostname}:4000`;
    }
    // Same-origin behind Caddy — let socket.io-client default to window.location.origin.
    return undefined;
  }

  return getBackendBaseUrl();
}
