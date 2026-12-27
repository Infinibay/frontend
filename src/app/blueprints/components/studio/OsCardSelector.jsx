'use client';

import { Check } from 'lucide-react';
import { OsIcon } from '@/components/common/OsIcon';
import { OS_CARDS } from '../../lib/blueprint-model';

/**
 * Visual OS selector cards using shared OsIcon and semantic tokens.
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
              className={`group relative flex items-center gap-3 px-3.5 py-3 text-left transition-colors rounded-lg border outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                selected
                  ? 'border-accent bg-accent/15 text-fg'
                  : 'border-border-subtle bg-surface-1 text-fg-muted hover:text-fg hover:border-border-strong'
              }`}
            >
              <div
                className={`shrink-0 h-8 w-8 rounded-md flex items-center justify-center ${
                  selected ? 'bg-accent/15' : 'bg-surface-2'
                }`}
              >
                <OsIcon os={card.value} size={18} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-fg truncate leading-tight">
                  {card.label}
                </div>
                <div className="text-[11px] text-fg-muted truncate mt-0.5">
                  {card.subtitle}
                </div>
              </div>

              {selected ? (
                <span
                  aria-hidden="true"
                  className="shrink-0 h-4 w-4 rounded-full bg-accent text-white flex items-center justify-center"
                >
                  <Check size={10} strokeWidth={3} />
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
