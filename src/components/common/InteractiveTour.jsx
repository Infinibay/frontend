'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@infinibay/harbor';
import { ArrowLeft, ArrowRight, Compass, X } from 'lucide-react';

export const DEFAULT_TOUR_STEPS = [
  {
    target: 'sidebar-collapse',
    title: 'Flexible Navigation Rail',
    body: 'Collapse the sidebar into a compact icon rail anytime to give your desktops and scripts maximum room on 1080p screens.',
  },
  {
    target: 'new-desktop',
    title: 'Create a Desktop with the Full Wizard',
    body: 'Launch Windows or Linux desktops step-by-step: OS or Blueprint, guest credentials, Windows license, hardware/VRAM, pre-installed apps, and startup scripts.',
  },
  {
    target: 'overview-live',
    title: 'See Who’s Online at a Glance',
    body: 'Overview focuses only on what matters first: whether the platform is healthy, which desktops are running or off, and who is connected right now.',
  },
  {
    target: 'command-search',
    title: 'Jump Anywhere with Ctrl+K',
    body: 'Press Ctrl+K from any screen to open a desktop, start or stop machines, or jump straight to Console without hunting through menus.',
  },
];

/**
 * Anchored spotlight interactive walkthrough replacing the legacy Getting Started
 * checklist and Help drawer. Targets elements annotated with `data-tour="<target>"`.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {Array<{ target: string, title: string, body: string }>} [props.steps=DEFAULT_TOUR_STEPS]
 */
export function InteractiveTour({ open, onClose, steps = DEFAULT_TOUR_STEPS }) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState(null);

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      return undefined;
    }
    const update = () => {
      const step = steps[stepIdx];
      if (!step) {
        setRect(null);
        return;
      }
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setRect(el.getBoundingClientRect());
      } else {
        setRect(null);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
      else if (e.key === 'ArrowRight') {
        setStepIdx((i) => (i < steps.length - 1 ? i + 1 : i));
      } else if (e.key === 'ArrowLeft') {
        setStepIdx((i) => (i > 0 ? i - 1 : i));
      }
    };
    update();
    const id = window.setTimeout(update, 180);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, stepIdx, steps, onClose]);

  if (!open || !steps.length) return null;

  const step = steps[stepIdx] || steps[0];
  const isLast = stepIdx === steps.length - 1;

  const cardWidth = 340;
  const winW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
  let top = 110;
  let left = Math.max(24, winW / 2 - cardWidth / 2);

  if (rect) {
    const preferBelow = rect.bottom + 190 < winH;
    top = preferBelow ? rect.bottom + 14 : Math.max(20, rect.top - 185);
    left = Math.min(winW - cardWidth - 20, Math.max(20, rect.left));
  }

  return (
    <div
      className="fixed inset-0 z-[90]"
      role="dialog"
      aria-modal="true"
      aria-label="Interactive product walkthrough"
    >
      {/* Soft Dim Scrim */}
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[1px]" onClick={onClose} />

      {/* Highlight Ring Around Real Element */}
      {rect && (
        <div
          className="fixed pointer-events-none rounded-lg border-2 border-accent shadow-[0_0_0_9999px_rgba(0,0,0,0.45),0_0_24px_rgba(59,130,246,0.45)] transition-all duration-200"
          style={{
            top: rect.top - 5,
            left: rect.left - 5,
            width: rect.width + 10,
            height: rect.height + 10,
          }}
        />
      )}

      {/* Anchored Pointer Callout Card */}
      <div
        className="fixed z-10 w-[340px] rounded-xl border border-border-strong bg-surface-raised p-4 shadow-2xl space-y-3 transition-all duration-200"
        style={{ top, left }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-accent/15 text-accent">
              <Compass size={14} />
            </span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
              Guide · Step {stepIdx + 1} of {steps.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-fg-subtle hover:text-fg hover:bg-surface-2"
            aria-label="Close guide"
          >
            <X size={14} />
          </button>
        </div>

        <div>
          <h3 className="text-sm font-bold text-fg m-0">{step.title}</h3>
          <p className="text-xs text-fg-muted mt-1 leading-relaxed mb-0">{step.body}</p>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border-subtle">
          <div className="flex items-center gap-1">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === stepIdx ? 'w-5 bg-accent' : 'w-1.5 bg-surface-3'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {stepIdx > 0 && (
              <Button
                variant="ghost"
                size="sm"
                icon={<ArrowLeft size={12} />}
                onClick={() => setStepIdx((i) => i - 1)}
              >
                Back
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              iconRight={!isLast ? <ArrowRight size={12} /> : undefined}
              onClick={() => (isLast ? onClose?.() : setStepIdx((i) => i + 1))}
            >
              {isLast ? 'Finish' : 'Next'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InteractiveTour;
