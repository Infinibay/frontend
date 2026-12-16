'use client';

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

/**
 * Resolves the backend origin dynamically at runtime so Infinibay works from
 * localhost, LAN IPs (e.g. http://192.168.18.5:8080), or corporate domains
 * without rebuilding the Next.js bundle.
 */
export function getBackendBaseUrl() {
  const configured =
    typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_BACKEND_HOST?.trim() : '';

  if (typeof window !== 'undefined' && window.location) {
    // Explicit non-loopback override (e.g. split API domain) wins.
    if (configured && !isLoopbackUrl(configured)) {
      return configured.replace(/\/+$/, '');
    }
    // Direct Next.js port :3000 without Caddy proxy -> pair with :4000 on same hostname.
    if (window.location.port === '3000') {
      return `${window.location.protocol}//${window.location.hostname}:4000`;
    }
    // Behind Caddy unified proxy (:8080, :80, :443, or any reverse proxy) -> same-origin.
    return window.location.origin.replace(/\/+$/, '');
  }

  return (configured || 'http://localhost:4000').replace(/\/+$/, '');
}

/**
 * Resolves the GraphQL endpoint URL dynamically at runtime.
 */
export function getGraphqlUrl() {
  const configured =
    typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_GRAPHQL_API_URL?.trim() : '';

  if (typeof window !== 'undefined' && window.location) {
    if (configured && !isLoopbackUrl(configured)) {
      return configured;
    }
    return `${getBackendBaseUrl()}/graphql`;
  }

  return configured || `${getBackendBaseUrl()}/graphql`;
}
