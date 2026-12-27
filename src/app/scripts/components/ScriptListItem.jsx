'use client';

import { Badge, Checkbox, Button, IconButton } from '@infinibay/harbor';
import { Edit, Trash2, FileCode } from 'lucide-react';
import { OsIcon } from '@/components/common/OsIcon';

/**
 * ScriptListItem — `.studio-card` row for the scripts library and department scripts.
 */
export function ScriptListItem({
  script,
  selected,
  onToggleSelect,
  onEdit,
  onDelete,
  compact = false,
  onClick,
  customActions,
}) {
  const isSystemTemplate = !script.createdBy;

  const handleKeyDown = (e) => {
    if (onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  const osList = Array.isArray(script.os) ? script.os : [];
  const hasTags = Array.isArray(script.tags) && script.tags.length > 0;

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? handleKeyDown : undefined}
      className={`studio-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
        onClick ? 'studio-card-hover cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent' : ''
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {!compact && (
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={!!selected}
              onChange={() => onToggleSelect?.(script.id)}
              aria-label={`Select ${script.name}`}
            />
          </div>
        )}

        <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
          <FileCode size={16} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-fg truncate">{script.name}</div>
          <div className="text-xs text-fg-muted truncate">
            {script.description || 'No description'}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {osList.map((os) => (
          <span
            key={os}
            className="inline-flex items-center gap-1 rounded border border-border-subtle bg-surface-1 px-1.5 py-0.5 text-[11px] text-fg-muted"
          >
            <OsIcon os={String(os).toLowerCase() === 'windows' ? 'windows11' : os} size={12} />
            <span className="capitalize">{String(os).toLowerCase()}</span>
          </span>
        ))}
        {script.shell ? <Badge tone="neutral">{script.shell}</Badge> : null}
        {script.hasInputs ? <Badge tone="info">{script.inputCount} inputs</Badge> : null}
        {isSystemTemplate ? <Badge tone="warning">Built-in</Badge> : null}
        {hasTags
          ? script.tags.slice(0, 2).map((tag) => (
              <Badge key={tag} tone="neutral">
                {tag}
              </Badge>
            ))
          : null}
        {hasTags && script.tags.length > 2 ? (
          <Badge tone="neutral">+{script.tags.length - 2}</Badge>
        ) : null}
      </div>

      <div className="flex items-center gap-2 justify-end shrink-0">
        {customActions ?? (
          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
            {onEdit ? (
              <Button
                variant="secondary"
                size="sm"
                icon={<Edit size={13} />}
                onClick={() => onEdit(script.id)}
              >
                Edit
              </Button>
            ) : null}
            {!isSystemTemplate && onDelete ? (
              <IconButton
                variant="ghost"
                size="sm"
                label="Delete"
                icon={<Trash2 size={14} />}
                onClick={() => onDelete(script.id)}
              />
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
