'use client';

import React, { useEffect } from 'react';
import { Dialog } from '@infinibay/harbor';

/**
 * Clean Harbor <Dialog> wrapper with Escape support, NO duplicate close button,
 * and optional clean native footer.
 *
 * @param {object} props
 * @param {boolean} props.open
 * @param {() => void} props.onClose
 * @param {React.ReactNode} props.title
 * @param {React.ReactNode} [props.description]
 * @param {'sm' | 'md' | 'lg' | 'xl'} [props.size='md']
 * @param {React.ReactNode} [props.footer] - Optional clean native footer row (rendered with subtle top divider).
 * @param {string} [props.className='']
 * @param {React.ReactNode} props.children
 */
export function StudioModal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  className = '',
  children,
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const harborSize = size === 'sm' ? 'sm' : size === 'lg' || size === 'xl' ? 'lg' : 'md';
  const maxWidthClass =
    size === 'sm'
      ? '!max-w-md'
      : size === 'xl'
        ? '!max-w-4xl'
        : size === 'lg'
          ? '!max-w-3xl'
          : '!max-w-xl';

  return (
    <Dialog
      open={!!open}
      onClose={() => onClose?.()}
      size={harborSize}
      className={`${maxWidthClass} ${className}`.trim()}
    >
      <div className="p-6 flex flex-col max-h-[88vh] min-h-0">
        {(title || description) && (
          <div className="pr-8 pb-4 shrink-0">
            {title ? <h2 className="text-base font-bold text-fg m-0">{title}</h2> : null}
            {description ? (
              <p className="text-xs text-fg-muted mt-0.5 leading-relaxed mb-0">{description}</p>
            ) : null}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto space-y-4">{children}</div>
        {footer ? (
          <div className="pt-4 mt-4 border-t border-border-subtle flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        ) : null}
      </div>
    </Dialog>
  );
}

export default StudioModal;
