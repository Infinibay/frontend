'use client';

import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { selectBrandName } from '@/state/slices/appSettings';

/**
 * Applies instance-level whitelabel metadata (such as document title).
 * Theme colors are owned by HarborThemeBridge + ThemeProvider so Studio
 * themes (Midnight Slate / Daylight Studio / custom clones) are never
 * unexpectedly wiped back to Harbor defaults.
 */
export function BrandingApplier() {
  const brandName = useSelector(selectBrandName);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (brandName && brandName.trim()) {
      document.title = brandName.trim();
    } else if (!document.title || document.title === '') {
      document.title = 'Infinibay';
    }
  }, [brandName]);

  return null;
}
