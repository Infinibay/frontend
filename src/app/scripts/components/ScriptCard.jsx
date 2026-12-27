'use client';

import { useRouter } from 'next/navigation';
import { Badge, IconButton } from '@infinibay/harbor';
import { FileCode, Trash2 } from 'lucide-react';
import { OsIcon } from '@/components/common/OsIcon';

/**
 * ScriptCard — `.studio-card` grid card for the scripts library.
 */
export function ScriptCard({ script, onEdit, onDelete }) {
  const router = useRouter();

  const osList = Array.isArray(script.os) ? script.os : [];
  const tags = Array.isArray(script.tags) ? script.tags : [];

  const handleClick = onEdit
    ? () => onEdit(script.id)
    : () => router.push(`/scripts/${script.id}`);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      className="studio-card studio-card-hover p-5 flex flex-col justify-between gap-4 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
              <FileCode size={16} />
            </div>
            <h3 className="text-sm font-bold text-fg truncate m-0">{script.name}</h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {osList.map((os) => (
              <OsIcon
                key={os}
                os={String(os).toLowerCase() === 'windows' ? 'windows11' : os}
                size={15}
              />
            ))}
          </div>
        </div>
        <p className="text-xs text-fg-muted leading-relaxed m-0 line-clamp-2">
          {script.description || 'No description'}
        </p>
      </div>

      <div
        className="flex items-center justify-between pt-3 border-t border-border-subtle gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center gap-1">
          {script.category ? <Badge tone="neutral">{script.category}</Badge> : null}
          {tags.slice(0, 2).map((t) => (
            <Badge key={t} tone="neutral">
              {t}
            </Badge>
          ))}
          {tags.length > 2 ? <Badge tone="neutral">+{tags.length - 2}</Badge> : null}
        </div>

        {onDelete && (
          <IconButton
            size="sm"
            variant="ghost"
            label="Delete"
            icon={<Trash2 size={13} />}
            onClick={() => onDelete?.(script.id)}
          />
        )}
      </div>
    </div>
  );
}
