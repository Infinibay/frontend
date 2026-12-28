'use client';

import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import {
  selectBrandName,
  selectThemePreset,
  selectAppSettingsInitialized,
} from '@/state/slices/appSettings';
import { useAppTheme } from '@/contexts/ThemeProvider';

/**
 * Applies instance-level whitelabel metadata (document title and org-wide
 * default theme preset from AppSettings DB so /workspace users inherit
 * the administrator's Theme Studio selection when they haven't customized locally).
 */
export function BrandingApplier() {
  const brandName = useSelector(selectBrandName);
  const serverPreset = useSelector(selectThemePreset);
  const initialized = useSelector(selectAppSettingsInitialized);
  const { themes, setThemeForMode } = useAppTheme();
  const appliedPresetRef = useRef(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (brandName && brandName.trim()) {
      document.title = brandName.trim();
    } else if (!document.title || document.title === '') {
      document.title = 'Infinibay';
    }
  }, [brandName]);

  useEffect(() => {
    if (!initialized || !serverPreset || serverPreset === appliedPresetRef.current) return;
    const match = themes.find((t) => t.id === serverPreset);
    if (match) {
      setThemeForMode(match.mode, match.id);
      appliedPresetRef.current = serverPreset;
    }
  }, [initialized, serverPreset, themes, setThemeForMode]);

  return null;
}
