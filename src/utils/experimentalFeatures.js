/**
 * Client-side toggle controlling visibility of experimental / preview surfaces
 * in the sidebar (e.g. Sessions, Identity, Policies).
 *
 * Defaults to `false` so production deployments present a focused, finished UI
 * until an administrator explicitly opts in via Settings › Preview features.
 */

export const EXPERIMENTAL_FEATURES_STORAGE_KEY = 'infinibay_experimental_features';
export const EXPERIMENTAL_FEATURES_EVENT = 'infinibay:experimental-changed';

export function getExperimentalFeaturesEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(EXPERIMENTAL_FEATURES_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setExperimentalFeaturesEnabled(enabled) {
  const next = Boolean(enabled);
  if (typeof window === 'undefined') return next;
  try {
    window.localStorage.setItem(EXPERIMENTAL_FEATURES_STORAGE_KEY, next ? 'true' : 'false');
  } catch {
    // Ignore storage quota / privacy-mode errors; still notify listeners in-memory.
  }
  window.dispatchEvent(
    new CustomEvent(EXPERIMENTAL_FEATURES_EVENT, { detail: { enabled: next } })
  );
  return next;
}

export function subscribeExperimentalFeatures(callback) {
  if (typeof window === 'undefined') return () => {};
  const onCustom = (event) => {
    const enabled =
      typeof event?.detail?.enabled === 'boolean'
        ? event.detail.enabled
        : getExperimentalFeaturesEnabled();
    callback(enabled);
  };
  const onStorage = (event) => {
    if (event.key === EXPERIMENTAL_FEATURES_STORAGE_KEY) {
      callback(event.newValue === 'true');
    }
  };
  window.addEventListener(EXPERIMENTAL_FEATURES_EVENT, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EXPERIMENTAL_FEATURES_EVENT, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}
