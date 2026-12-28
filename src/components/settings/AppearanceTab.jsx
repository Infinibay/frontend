'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Copy, Lock, Monitor, Moon, Sliders, Sun, Trash2 } from 'lucide-react';
import { Badge, Button } from '@infinibay/harbor';

import { useAppTheme } from '@/contexts/ThemeProvider';
import {
  COLOR_FIELDS,
  DENSITY_LEVELS,
  FONT_SIZE_OPTIONS,
  SHADOW_LEVELS,
} from '@/lib/themeSystem';
import {
  fetchAppSettings,
  updateAppSettings,
  selectAppSettingsInitialized,
  setThemePreference,
} from '@/state/slices/appSettings';
import BrandingSection from '@/components/settings/BrandingSection';

export default function AppearanceTab() {
  const router = useRouter();
  const dispatch = useDispatch();
  const appSettingsInitialized = useSelector(selectAppSettingsInitialized);

  const {
    theme,
    resolvedTheme,
    setTheme,
    themes,
    darkThemeId,
    lightThemeId,
    setThemeForMode,
    cloneTheme,
    updateCustomTheme,
    deleteCustomTheme,
  } = useAppTheme();

  const [editingMode, setEditingMode] = useState(resolvedTheme === 'light' ? 'light' : 'dark');

  useEffect(() => {
    if (!appSettingsInitialized) {
      dispatch(fetchAppSettings());
    }
  }, [appSettingsInitialized, dispatch]);

  useEffect(() => {
    setEditingMode(resolvedTheme === 'light' ? 'light' : 'dark');
  }, [resolvedTheme]);

  const darkThemes = themes.filter((t) => t.mode === 'dark');
  const lightThemes = themes.filter((t) => t.mode === 'light');
  const modeThemes = editingMode === 'dark' ? darkThemes : lightThemes;
  const activeIdForMode = editingMode === 'dark' ? darkThemeId : lightThemeId;
  const activeTheme = modeThemes.find((t) => t.id === activeIdForMode) || modeThemes[0];

  const persistColorMode = async (nextMode) => {
    dispatch(setThemePreference(nextMode));
    setTheme(nextMode);
    try {
      await dispatch(updateAppSettings({ theme: nextMode })).unwrap();
    } catch {
      // Local preference is already persisted via cookie/localStorage even if backend sync fails.
    }
  };

  const handleSelectModeTab = (mode) => {
    setEditingMode(mode);
    persistColorMode(mode);
  };

  const handleFollowSystem = () => {
    persistColorMode('system');
    toast.success('Color mode set to follow system preference');
  };

  const handleClone = (sourceId) => {
    const cloned = cloneTheme(sourceId);
    if (cloned) {
      toast.success(`Cloned "${cloned.name}" — all theme tokens unlocked`);
    }
  };

  const handleDelete = (t) => {
    deleteCustomTheme(t.id);
    toast.success(`Deleted custom theme "${t.name}"`);
  };

  const persistThemePresetToServer = (themeObj) => {
    if (!themeObj?.id) return;
    const payload = { themePreset: themeObj.id };
    if (themeObj.colors?.accent) payload.accentColor = themeObj.colors.accent;
    if (themeObj.colors?.accent2) payload.accent2Color = themeObj.colors.accent2;
    if (themeObj.colors?.accent3) payload.accent3Color = themeObj.colors.accent3;
    dispatch(updateAppSettings(payload)).catch(() => {});
  };

  const handleSelectThemeCard = (themeObj) => {
    setThemeForMode(editingMode, themeObj.id);
    persistThemePresetToServer(themeObj);
  };

  const patchColor = (key, val) => {
    if (!activeTheme || activeTheme.builtIn) return;
    const updated = {
      ...activeTheme,
      colors: { ...activeTheme.colors, [key]: val },
    };
    updateCustomTheme(updated);
    if (key === 'accent' || key === 'accent2' || key === 'accent3') {
      persistThemePresetToServer(updated);
    }
  };

  const patchStyle = (key, val) => {
    if (!activeTheme || activeTheme.builtIn) return;
    updateCustomTheme({
      ...activeTheme,
      style: { ...activeTheme.style, [key]: val },
    });
  };

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Independent Dark vs Light Mode Selector & IDE-Style Preset Gallery */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-fg m-0">
              Active Mode &amp; Independent Theme Slot
            </h2>
            <p className="text-xs text-fg-muted mt-0.5 mb-0">
              Configure Dark and Light themes completely independently. Built-in presets are
              locked—clone any theme to customize every color, radius, shadow, and font size.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border-default bg-surface-1 p-1 text-xs">
              <button
                type="button"
                onClick={() => handleSelectModeTab('dark')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                  editingMode === 'dark'
                    ? 'bg-accent text-white'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                <Moon size={13} />
                <span>Dark Themes ({darkThemes.length})</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectModeTab('light')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                  editingMode === 'light'
                    ? 'bg-accent text-white'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                <Sun size={13} />
                <span>Light Themes ({lightThemes.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleFollowSystem}
              className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-medium transition-colors ${
                theme === 'system'
                  ? 'border-accent bg-accent/15 text-fg'
                  : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg hover:border-border-strong'
              }`}
              title="Automatically switch between your chosen Dark and Light themes based on OS preference"
            >
              <Monitor size={13} />
              <span>Auto</span>
            </button>
          </div>
        </div>

        {/* IDE-Style Theme Gallery Cards with Real Surface Mini-Previews */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {modeThemes.map((t) => {
            const isSelected = activeIdForMode === t.id;
            return (
              <div
                key={t.id}
                role="button"
                tabIndex={0}
                onClick={() => handleSelectThemeCard(t)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectThemeCard(t);
                  }
                }}
                className={`rounded-xl border p-3.5 cursor-pointer transition-all flex flex-col justify-between gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isSelected
                    ? 'border-accent bg-accent/10 ring-1 ring-accent'
                    : 'border-border-subtle bg-surface-1/60 hover:border-border-strong'
                }`}
              >
                {/* Live Mini UI Preview Swatch showing actual Canvas / Sidebar / Card / Accents */}
                <div
                  className="h-20 rounded-lg border overflow-hidden flex"
                  style={{
                    backgroundColor: t.colors.canvasBg,
                    borderColor: t.colors.border,
                  }}
                >
                  <div
                    className="w-12 h-full p-2 flex flex-col gap-1.5 border-r"
                    style={{
                      backgroundColor: t.colors.sidebarBg,
                      borderColor: t.colors.border,
                    }}
                  >
                    <div
                      className="h-2 w-6 rounded-sm"
                      style={{ backgroundColor: t.colors.accent }}
                    />
                    <div
                      className="h-1.5 w-7 rounded-sm opacity-40"
                      style={{ backgroundColor: t.colors.textMuted }}
                    />
                    <div
                      className="h-1.5 w-5 rounded-sm opacity-30"
                      style={{ backgroundColor: t.colors.textMuted }}
                    />
                  </div>
                  <div className="flex-1 p-2.5 flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <div
                        className="h-2 w-16 rounded-sm"
                        style={{ backgroundColor: t.colors.text }}
                      />
                      <div
                        className="h-3 w-8 rounded"
                        style={{ backgroundColor: t.colors.accent }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <div
                        className="h-8 rounded border p-1.5 flex flex-col justify-between"
                        style={{
                          backgroundColor: t.colors.cardBg,
                          borderColor: t.colors.border,
                          borderRadius: `${Math.min(8, t.style.radiusPx)}px`,
                        }}
                      >
                        <div
                          className="h-1.5 w-8 rounded-sm opacity-80"
                          style={{ backgroundColor: t.colors.text }}
                        />
                        <div
                          className="h-1 w-10 rounded-sm"
                          style={{ backgroundColor: t.colors.accent2 }}
                        />
                      </div>
                      <div
                        className="h-8 rounded border p-1.5 flex flex-col justify-between"
                        style={{
                          backgroundColor: t.colors.cardBg,
                          borderColor: t.colors.border,
                          borderRadius: `${Math.min(8, t.style.radiusPx)}px`,
                        }}
                      >
                        <div
                          className="h-1.5 w-6 rounded-sm opacity-80"
                          style={{ backgroundColor: t.colors.text }}
                        />
                        <div
                          className="h-1 w-8 rounded-sm"
                          style={{ backgroundColor: t.colors.accent3 }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-fg truncate">{t.name}</span>
                    {t.builtIn ? (
                      <span className="inline-flex items-center gap-1 text-[10px] text-fg-subtle font-medium shrink-0">
                        <Lock size={10} /> Built-in
                      </span>
                    ) : (
                      <Badge tone="info">Custom</Badge>
                    )}
                  </div>
                  <p className="text-[11px] text-fg-muted line-clamp-2 m-0">{t.description}</p>
                </div>

                <div
                  className="flex items-center justify-between pt-2 border-t border-border-subtle"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[11px] font-semibold text-accent">
                    {isSelected ? 'Active' : 'Click to apply'}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Copy size={12} />}
                      onClick={() => handleClone(t.id)}
                    >
                      Clone
                    </Button>
                    {!t.builtIn && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Trash2 size={12} />}
                        onClick={() => handleDelete(t)}
                      >
                        Delete
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Deep Visual Token Customizer */}
      {activeTheme && (
        <div className="studio-card p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-subtle">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <Sliders size={16} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  {activeTheme.builtIn ? (
                    <h3 className="text-sm font-bold text-fg m-0">
                      {activeTheme.name} — Theme Tokens
                    </h3>
                  ) : (
                    <input
                      value={activeTheme.name}
                      onChange={(e) =>
                        updateCustomTheme({ ...activeTheme, name: e.target.value })
                      }
                      aria-label="Custom theme name"
                      className="text-sm font-bold text-fg bg-surface-1 border border-border-default rounded-md px-2.5 py-1 focus:outline-none focus:border-accent"
                    />
                  )}
                  {activeTheme.builtIn && <Badge tone="neutral">Read-only preset</Badge>}
                </div>
                <p className="text-xs text-fg-muted mt-0.5 mb-0">
                  {activeTheme.builtIn
                    ? 'Built-in themes are locked to keep defaults pristine. Clone this theme to unlock full editing of every color, border radius, shadow, and typography token.'
                    : 'Live editing enabled — every color, radius, shadow, and spacing change applies immediately across the entire interface.'}
                </p>
              </div>
            </div>

            {activeTheme.builtIn && (
              <Button
                variant="primary"
                size="sm"
                icon={<Copy size={13} />}
                onClick={() => handleClone(activeTheme.id)}
              >
                Clone &amp; Customize
              </Button>
            )}
          </div>

          {/* All 10 Surface, Text & Accent Color Tokens */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
              Full Color Palette ({COLOR_FIELDS.length} Tokens)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {COLOR_FIELDS.map((field) => {
                const hex = activeTheme.colors[field.key];
                return (
                  <div
                    key={field.key}
                    title={field.hint}
                    className={`rounded-lg border border-border-subtle bg-surface-1 p-2.5 flex items-center gap-2.5 ${
                      activeTheme.builtIn ? 'opacity-75' : ''
                    }`}
                  >
                    <input
                      type="color"
                      disabled={activeTheme.builtIn}
                      value={hex}
                      onChange={(e) => patchColor(field.key, e.target.value)}
                      aria-label={field.label}
                      className="h-8 w-8 rounded border border-border-default bg-transparent cursor-pointer disabled:cursor-not-allowed shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-fg truncate">{field.label}</div>
                      <div className="font-mono text-[10px] text-fg-muted uppercase">{hex}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Geometry, Shadows, Font Size & Spacing Density */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-border-subtle text-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-fg">Border Radius</span>
                <span className="font-mono text-fg-muted">{activeTheme.style.radiusPx}px</span>
              </div>
              <input
                type="range"
                min={2}
                max={16}
                disabled={activeTheme.builtIn}
                value={activeTheme.style.radiusPx}
                onChange={(e) => patchStyle('radiusPx', Number(e.target.value))}
                className="w-full studio-range disabled:opacity-50"
              />
              <div className="flex justify-between text-[10px] text-fg-subtle">
                <span>Sharp (2px)</span>
                <span>Soft (16px)</span>
              </div>
            </div>

            <div className="space-y-2">
              <span className="font-semibold text-fg block">Elevation Shadows</span>
              <div className="grid grid-cols-2 gap-1.5">
                {SHADOW_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    disabled={activeTheme.builtIn}
                    onClick={() => patchStyle('shadow', lvl)}
                    className={`px-2 py-1.5 rounded-md border text-[11px] capitalize font-medium transition-colors disabled:opacity-60 ${
                      activeTheme.style.shadow === lvl
                        ? 'border-accent bg-accent/15 text-fg'
                        : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="font-semibold text-fg block">Base Font Size</span>
              <div className="grid grid-cols-3 gap-1.5">
                {FONT_SIZE_OPTIONS.map((px) => (
                  <button
                    key={px}
                    type="button"
                    disabled={activeTheme.builtIn}
                    onClick={() => patchStyle('fontSizePx', px)}
                    className={`px-2 py-1.5 rounded-md border font-mono text-[11px] font-medium transition-colors disabled:opacity-60 ${
                      activeTheme.style.fontSizePx === px
                        ? 'border-accent bg-accent/15 text-fg'
                        : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg'
                    }`}
                  >
                    {px}px
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="font-semibold text-fg block">Interface Density</span>
              <div className="grid grid-cols-3 gap-1.5">
                {DENSITY_LEVELS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    disabled={activeTheme.builtIn}
                    onClick={() => patchStyle('density', d)}
                    className={`px-1.5 py-1.5 rounded-md border text-[11px] capitalize font-medium transition-colors disabled:opacity-60 ${
                      activeTheme.style.density === d
                        ? 'border-accent bg-accent/15 text-fg'
                        : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Organization Whitelabel Branding (Logo URL & Brand Name) */}
      <BrandingSection />

      {/* Clean Callout to Catalog */}
      <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="text-fg-muted">
          Looking for <strong className="text-fg">ISOs, Applications, or Scripts</strong>? They are
          also managed in one place under <strong className="text-fg">Catalog</strong> in the left
          sidebar.
        </span>
        <Button variant="ghost" size="sm" onClick={() => router.push('/images')}>
          Go to Images &amp; ISOs →
        </Button>
      </div>
    </div>
  );
}
