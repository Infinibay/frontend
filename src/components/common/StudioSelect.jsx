'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Avatar } from '@infinibay/harbor';
import { Check, ChevronDown, Search } from 'lucide-react';

/**
 * Custom Harbor-styled dropdown replacing native <select>.
 * Supports avatars, icons, subtitles, badges, search, and Escape dismissal.
 *
 * @param {object} props
 * @param {string} props.value - Currently selected option value.
 * @param {(value: string) => void} props.onChange - Fired with newly selected value.
 * @param {Array<{ value: string, label: string, subtitle?: string, avatarName?: string, icon?: React.ReactNode, badge?: string, disabled?: boolean }>} props.options
 * @param {string} [props.placeholder='Select…']
 * @param {boolean} [props.searchable=false]
 * @param {boolean} [props.disabled=false]
 * @param {string} [props.ariaLabel]
 * @param {string} [props.className='']
 * @param {'sm' | 'md'} [props.size='md']
 */
export function StudioSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Select…',
  searchable = false,
  disabled = false,
  ariaLabel,
  className = '',
  size = 'md',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  const filtered = query.trim()
    ? options.filter(
        (o) =>
          o.label?.toLowerCase().includes(query.toLowerCase()) ||
          (o.subtitle && o.subtitle.toLowerCase().includes(query.toLowerCase())) ||
          (o.badge && o.badge.toLowerCase().includes(query.toLowerCase())),
      )
    : options;

  const findNextEnabled = (startIdx, step) => {
    const len = filtered.length;
    if (len === 0) return -1;
    let idx = startIdx;
    for (let i = 0; i < len; i += 1) {
      idx = (idx + step + len) % len;
      if (!filtered[idx]?.disabled) return idx;
    }
    return -1;
  };

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(-1);
      return;
    }
    const selIdx = filtered.findIndex((o) => o.value === value && !o.disabled);
    const firstEnabled = filtered.findIndex((o) => !o.disabled);
    setActiveIndex(selIdx >= 0 ? selIdx : firstEnabled);
  }, [open, query, value]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return;
    if (searchable) {
      window.setTimeout(() => searchRef.current?.focus(), 20);
    }
    const onDocClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => findNextEnabled(prev < 0 ? -1 : prev, 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => findNextEnabled(prev < 0 ? 0 : prev, -1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setActiveIndex(findNextEnabled(-1, 1));
      } else if (e.key === 'End') {
        e.preventDefault();
        setActiveIndex(findNextEnabled(0, -1));
      } else if (e.key === 'Enter' && activeIndex >= 0) {
        const target = filtered[activeIndex];
        if (target && !target.disabled) {
          e.preventDefault();
          onChange?.(target.value);
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, searchable, activeIndex, filtered, onChange]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeDescendantId =
    open && activeIndex >= 0 && filtered[activeIndex]
      ? `${listId}-opt-${activeIndex}`
      : undefined;

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        onClick={() => {
          if (!disabled) setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (!open && !disabled && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className={`w-full ${
          size === 'sm' ? 'h-9 px-3 text-xs' : 'h-10 px-3 text-sm'
        } rounded-md border bg-surface-1 text-left flex items-center justify-between gap-2.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
          open
            ? 'border-accent ring-2 ring-accent/20 shadow-sm'
            : 'border-border-default hover:border-border-strong'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {selected?.avatarName && <Avatar name={selected.avatarName} size="sm" />}
          {selected?.icon && <span className="shrink-0 text-fg-muted">{selected.icon}</span>}
          <span className="min-w-0 truncate">
            {selected ? (
              <span className="flex items-baseline gap-1.5 min-w-0">
                <span className="font-medium text-fg truncate">{selected.label}</span>
                {selected.subtitle && size === 'md' && (
                  <span className="text-xs text-fg-muted truncate hidden sm:inline">
                    {selected.subtitle}
                  </span>
                )}
              </span>
            ) : (
              <span className="text-fg-subtle">{placeholder}</span>
            )}
          </span>
        </span>
        <ChevronDown
          size={14}
          className={`text-fg-subtle shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-accent' : ''
          }`}
        />
      </button>

      {open && !disabled && (
        <div
          id={listId}
          role="listbox"
          aria-activedescendant={activeDescendantId}
          className="absolute left-0 right-0 mt-1.5 min-w-[220px] rounded-lg border border-border-default bg-surface-raised shadow-[0_14px_34px_-8px_rgba(0,0,0,0.45)] z-[70] overflow-hidden"
        >
          {searchable && (
            <div className="p-2 border-b border-border-subtle">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-subtle" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search…"
                  className="w-full h-8 rounded-md border border-border-subtle bg-surface-1 pl-8 pr-2.5 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                />
              </div>
            </div>
          )}

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-fg-muted">No matches found</div>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === activeIndex;
                return (
                  <button
                    key={opt.value}
                    id={`${listId}-opt-${idx}`}
                    type="button"
                    role="option"
                    disabled={opt.disabled}
                    aria-selected={isSelected}
                    data-highlighted={isHighlighted ? 'true' : undefined}
                    onMouseEnter={() => {
                      if (!opt.disabled) setActiveIndex(idx);
                    }}
                    onClick={() => {
                      if (opt.disabled) return;
                      onChange?.(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full rounded-md px-2.5 py-2 text-left flex items-center justify-between gap-2.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      isSelected
                        ? 'bg-accent/15 text-fg'
                        : isHighlighted
                          ? 'bg-surface-2 text-fg'
                          : 'text-fg hover:bg-surface-2'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {opt.avatarName && <Avatar name={opt.avatarName} size="sm" />}
                      {opt.icon && <span className="shrink-0 text-fg-muted">{opt.icon}</span>}
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-fg truncate">{opt.label}</span>
                        {opt.subtitle && (
                          <span className="block text-[11px] text-fg-muted truncate">{opt.subtitle}</span>
                        )}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {opt.badge && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-surface-3 text-fg-muted">
                          {opt.badge}
                        </span>
                      )}
                      {isSelected && <Check size={14} className="text-accent" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default StudioSelect;
