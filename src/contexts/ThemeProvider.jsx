'use client';

import * as React from 'react';
import {
  getThemeFromCookie,
  applyTheme,
  setThemeCookie,
  createSystemThemeListener,
  resolveTheme,
  isValidTheme,
} from '@/utils/theme';
import {
  BUILTIN_THEMES,
  DEFAULT_DARK_THEME_ID,
  DEFAULT_LIGHT_THEME_ID,
  getDefaultThemeForMode,
  loadThemeStudioState,
  saveThemeStudioState,
} from '@/lib/themeSystem';

const ThemeContext = React.createContext(null);

/**
 * Hook to access theme & Deep IDE Theme Studio context.
 */
export function useAppTheme() {
  const context = React.useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within a ThemeProvider');
  }
  return context;
}

// Keep useTheme as an alias for backward compatibility
export const useTheme = useAppTheme;

/**
 * Convenience hook for the Deep IDE-style Theme Studio.
 */
export function useThemeStudio() {
  return useAppTheme();
}

function syncHtmlThemeClasses(resolved) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (resolved === 'dark') {
    root.classList.add('dark');
    root.classList.remove('light');
    root.removeAttribute('data-theme');
  } else {
    root.classList.remove('dark');
    root.classList.add('light');
    root.setAttribute('data-theme', 'light');
  }
}

export function ThemeProvider({
  defaultTheme = 'dark',
  children,
  enableSystem = true,
  cookieString,
  onThemeChange,
  ...props
}) {
  // Deterministic SSR state; synced from cookie + localStorage after mount.
  const [theme, setThemeState] = React.useState(defaultTheme);
  const [resolvedTheme, setResolvedTheme] = React.useState(
    defaultTheme === 'light' ? 'light' : 'dark',
  );

  // Deep IDE Theme Studio state (independent Dark & Light slots + custom cloned themes)
  const [customThemes, setCustomThemes] = React.useState([]);
  const [darkThemeId, setDarkThemeId] = React.useState(DEFAULT_DARK_THEME_ID);
  const [lightThemeId, setLightThemeId] = React.useState(DEFAULT_LIGHT_THEME_ID);
  const [studioHydrated, setStudioHydrated] = React.useState(false);

  // Sync persisted color mode from cookie + Theme Studio state from localStorage after hydration
  React.useEffect(() => {
    const cookieTheme = getThemeFromCookie(cookieString);
    if (cookieTheme) {
      setThemeState(cookieTheme);
    }
    const studio = loadThemeStudioState();
    setCustomThemes(studio.customThemes);
    setDarkThemeId(studio.darkThemeId);
    setLightThemeId(studio.lightThemeId);
    setStudioHydrated(true);
  }, [cookieString]);

  // Persist Theme Studio state whenever it changes after hydration
  React.useEffect(() => {
    if (!studioHydrated) return;
    saveThemeStudioState({ customThemes, darkThemeId, lightThemeId });
  }, [studioHydrated, customThemes, darkThemeId, lightThemeId]);

  // Apply color mode to DOM and update resolvedTheme when theme changes
  React.useEffect(() => {
    const resolved = resolveTheme(theme);
    setResolvedTheme(resolved);
    applyTheme(theme);
    syncHtmlThemeClasses(resolved);
  }, [theme]);

  // Set up system theme listener
  React.useEffect(() => {
    if (!enableSystem) return undefined;

    const cleanup = createSystemThemeListener((systemTheme) => {
      if (theme === 'system') {
        setResolvedTheme(systemTheme);
        applyTheme('system');
        syncHtmlThemeClasses(systemTheme);
      }
    });

    return cleanup;
  }, [theme, enableSystem]);

  const setTheme = React.useCallback(
    (newTheme) => {
      if (!isValidTheme(newTheme)) {
        return;
      }

      setThemeState(newTheme);
      setThemeCookie(newTheme);

      if (onThemeChange && typeof onThemeChange === 'function') {
        try {
          onThemeChange(newTheme);
        } catch {
          // Ignore callback errors
        }
      }
    },
    [onThemeChange],
  );

  const toggleTheme = React.useCallback(() => {
    const currentResolved = resolveTheme(theme);
    const newTheme = currentResolved === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  }, [theme, setTheme]);

  const themes = React.useMemo(
    () => [...BUILTIN_THEMES, ...customThemes],
    [customThemes],
  );

  const activeDarkTheme = React.useMemo(
    () =>
      themes.find((t) => t.id === darkThemeId && t.mode === 'dark') ||
      getDefaultThemeForMode('dark'),
    [themes, darkThemeId],
  );

  const activeLightTheme = React.useMemo(
    () =>
      themes.find((t) => t.id === lightThemeId && t.mode === 'light') ||
      getDefaultThemeForMode('light'),
    [themes, lightThemeId],
  );

  const activeTheme = resolvedTheme === 'light' ? activeLightTheme : activeDarkTheme;

  const setThemeForMode = React.useCallback((mode, themeId) => {
    if (mode === 'light') {
      setLightThemeId(themeId);
    } else {
      setDarkThemeId(themeId);
    }
  }, []);

  const cloneTheme = React.useCallback(
    (sourceId) => {
      const source = themes.find((t) => t.id === sourceId);
      if (!source) return null;
      const existingNames = new Set(themes.map((t) => t.name.toLowerCase()));
      let candidateName = `${source.name} (Custom)`;
      let n = 2;
      while (existingNames.has(candidateName.toLowerCase())) {
        candidateName = `${source.name} (Custom ${n})`;
        n += 1;
      }
      const cloned = {
        ...source,
        id: `custom-${source.mode}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: candidateName,
        description: `Custom theme cloned from ${source.name}.`,
        builtIn: false,
        colors: { ...source.colors },
        style: { ...source.style },
      };
      setCustomThemes((prev) => [...prev, cloned]);
      if (cloned.mode === 'light') {
        setLightThemeId(cloned.id);
      } else {
        setDarkThemeId(cloned.id);
      }
      return cloned;
    },
    [themes],
  );

  const updateCustomTheme = React.useCallback((updated) => {
    if (!updated || updated.builtIn || !updated.id) return;
    setCustomThemes((prev) =>
      prev.map((t) =>
        t.id === updated.id
          ? {
              ...t,
              ...updated,
              builtIn: false,
              colors: { ...t.colors, ...updated.colors },
              style: { ...t.style, ...updated.style },
            }
          : t,
      ),
    );
  }, []);

  const deleteCustomTheme = React.useCallback((themeId) => {
    setCustomThemes((prev) => {
      const target = prev.find((t) => t.id === themeId);
      if (!target) return prev;
      if (target.mode === 'dark') {
        setDarkThemeId((curr) => (curr === themeId ? DEFAULT_DARK_THEME_ID : curr));
      } else {
        setLightThemeId((curr) => (curr === themeId ? DEFAULT_LIGHT_THEME_ID : curr));
      }
      return prev.filter((t) => t.id !== themeId);
    });
  }, []);

  const value = React.useMemo(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      // Deep Theme Studio state & actions
      themes,
      customThemes,
      darkThemeId,
      lightThemeId,
      activeDarkTheme,
      activeLightTheme,
      activeTheme,
      setThemeForMode,
      cloneTheme,
      updateCustomTheme,
      deleteCustomTheme,
    }),
    [
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      themes,
      customThemes,
      darkThemeId,
      lightThemeId,
      activeDarkTheme,
      activeLightTheme,
      activeTheme,
      setThemeForMode,
      cloneTheme,
      updateCustomTheme,
      deleteCustomTheme,
    ],
  );

  return (
    <ThemeContext.Provider value={value} {...props}>
      {children}
    </ThemeContext.Provider>
  );
}

export function withAppTheme(Component) {
  const WrappedComponent = React.forwardRef((props, ref) => {
    const theme = useAppTheme();
    return <Component {...props} ref={ref} theme={theme} />;
  });
  WrappedComponent.displayName = `withAppTheme(${Component.displayName || Component.name || 'Component'})`;
  return WrappedComponent;
}

export const withTheme = withAppTheme;

export function useResolvedTheme() {
  const { resolvedTheme } = useAppTheme();
  return resolvedTheme;
}

export function useThemeToggle() {
  const { toggleTheme } = useAppTheme();
  return toggleTheme;
}
