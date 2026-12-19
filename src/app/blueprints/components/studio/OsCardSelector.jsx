'use client';

import { Check } from 'lucide-react';
import { OsIcon } from '@/components/common/OsBadge';
import { OS_CARDS } from '../../lib/blueprint-model';

/**
 * Visual OS selector cards — replaces the legacy plain dropdown.
 * Fully keyboard accessible and theme-safe via Harbor CSS tokens.
 */
export function OsCardSelector({ value, onChange, error }) {
  return (
    <div className="flex flex-col gap-2">
      <div
        role="radiogroup"
        aria-label="Operating system"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
      >
        {OS_CARDS.map((card) => {
          const selected = value === card.value;
          return (
            <button
              key={card.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(card.value)}
              className={[
                'group relative flex items-center gap-3 px-3.5 py-3 text-left transition-all duration-150',
                'rounded-[var(--harbor-radius-md)] border outline-none',
                'focus-visible:ring-2 focus-visible:ring-[rgb(var(--harbor-accent))]',
                selected
                  ? 'border-[rgb(var(--harbor-accent))] bg-[rgb(var(--harbor-accent)/0.12)] shadow-[0_0_0_1px_rgb(var(--harbor-accent)/0.25)]'
                  : 'border-[color:var(--harbor-border-subtle)] bg-[var(--harbor-surface-panel-muted)] hover:border-[color:var(--harbor-border-default)] hover:bg-[var(--harbor-state-hover)]',
              ].join(' ')}
            >
              <div
                className={[
                  'shrink-0 h-8 w-8 rounded-[var(--harbor-radius-sm)] flex items-center justify-center',
                  selected
                    ? 'bg-[rgb(var(--harbor-accent)/0.18)]'
                    : 'bg-white/[0.04]',
                ].join(' ')}
              >
                <OsIcon os={card.value} size={18} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-fg truncate leading-tight">
                  {card.label}
                </div>
                <div className="text-[11px] text-fg-muted truncate mt-0.5">
                  {card.subtitle}
                </div>
              </div>

              {selected ? (
                <span
                  aria-hidden="true"
                  className="shrink-0 h-5 w-5 rounded-full bg-[rgb(var(--harbor-accent))] text-white flex items-center justify-center"
                >
                  <Check size={12} strokeWidth={2.75} />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {error ? (
        <span className="text-xs text-danger" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
