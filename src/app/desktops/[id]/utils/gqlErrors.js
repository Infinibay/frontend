'use client';

import { CombinedGraphQLErrors, ServerError } from '@apollo/client';

/**
 * Extracts a clean, user-facing error message from an Apollo Client 4 error,
 * HTTP ServerError, TimeoutError, or plain Error/string.
 * Never returns raw stack traces or "signal is aborted without reason".
 */
export function extractGqlError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  if (typeof err === 'string') return err.trim() || fallback;

  if (err?.name === 'AbortError') {
    return null; // Caller should silently ignore aborted requests
  }

  if (
    err?.name === 'TimeoutError' ||
    String(err?.message || '').toLowerCase().includes('timed out')
  ) {
    return 'This is taking longer than expected. The operation may still be running — refresh before retrying.';
  }

  if (CombinedGraphQLErrors.is(err) && err.errors?.length > 0) {
    const first = err.errors[0];
    if (first?.extensions?.code === 'FORBIDDEN') {
      return first?.message || 'You do not have permission for this action. Ask an operator for access.';
    }
    if (first?.message) return first.message;
  }

  if (Array.isArray(err.errors) && err.errors[0]?.message) {
    return err.errors[0].message;
  }

  if (ServerError.is(err)) {
    if (err.bodyText) {
      try {
        const parsed = JSON.parse(err.bodyText);
        if (Array.isArray(parsed?.errors) && parsed.errors[0]?.message) {
          return parsed.errors[0].message;
        }
        if (parsed?.error || parsed?.message) {
          return parsed.error || parsed.message;
        }
      } catch {
        // Ignore non-JSON bodies
      }
    }
    return `Server returned HTTP ${err.statusCode}. Please try again in a moment.`;
  }

  if (typeof err.message === 'string' && err.message.trim()) {
    const msg = err.message.trim();
    if (/^(failed to fetch|load failed|networkerror|network request failed)/i.test(msg)) {
      return 'Connection to the Infinibay API was interrupted (the backend may be reloading or unreachable). Wait a moment and retry.';
    }
    return msg;
  }

  return fallback;
}

export function isAbortError(err) {
  return err?.name === 'AbortError';
}
