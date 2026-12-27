'use client';

import { useEffect, useMemo } from 'react';
import { HarborProvider, defineTheme } from '@infinibay/harbor/theme';
import { useAppTheme } from '@/contexts/ThemeProvider';
import { applyThemeTokensToDom } from '@/lib/themeSystem';

/**
 * Bridges the Deep IDE-style Theme Studio (independent Dark & Light presets
 * + cloned custom themes) into @infinibay/harbor's HarborProvider and the
 * document root CSS variables.
 */
export function HarborThemeBridge({ children }) {
  const { resolvedTheme, activeDarkTheme, activeLightTheme, activeTheme } = useAppTheme();

  // Apply all Studio CSS custom properties + class/data-theme attributes to <html>
  useEffect(() => {
    if (typeof document === 'undefined' || !activeTheme) return;
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
      root.removeAttribute('data-theme');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
      root.setAttribute('data-theme', 'light');
    }
    applyThemeTokensToDom(activeTheme);
  }, [resolvedTheme, activeTheme]);

  const harborThemes = useMemo(
    () => [
      defineTheme({
        name: 'infinibay-dark',
        label: activeDarkTheme.name,
        colorScheme: 'dark',
        extends: 'harbor-dark',
        tokens: {
          color: {
            accent: activeDarkTheme.colors.accent,
            accent2: activeDarkTheme.colors.accent2,
            accent3: activeDarkTheme.colors.accent3,
            bg: activeDarkTheme.colors.canvasBg,
            bgElev1: activeDarkTheme.colors.inputBg,
            bgElev2: activeDarkTheme.colors.cardBg,
            bgElev3: activeDarkTheme.colors.border,
          },
        },
      }),
      defineTheme({
        name: 'infinibay-light',
        label: activeLightTheme.name,
        colorScheme: 'light',
        extends: 'harbor-light',
        tokens: {
          color: {
            accent: activeLightTheme.colors.accent,
            accent2: activeLightTheme.colors.accent2,
            accent3: activeLightTheme.colors.accent3,
            bg: activeLightTheme.colors.canvasBg,
            bgElev1: activeLightTheme.colors.inputBg,
            bgElev2: activeLightTheme.colors.cardBg,
            bgElev3: activeLightTheme.colors.border,
          },
        },
      }),
    ],
    [activeDarkTheme, activeLightTheme],
  );

  const themeName = resolvedTheme === 'light' ? 'infinibay-light' : 'infinibay-dark';

  return (
    <HarborProvider
      themes={harborThemes}
      theme={themeName}
      motionPreset="enterprise"
      onThemeChange={() => {}}
    >
      {children}
    </HarborProvider>
  );
}
