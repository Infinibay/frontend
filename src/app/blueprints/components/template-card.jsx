'use client';

import { Trash2 } from 'lucide-react';
import { Badge, IconButton, Tooltip } from '@infinibay/harbor';

/**
 * TemplateCard — `.studio-card` presentational card for a blueprint.
 */
export function TemplateCard({ template, onDelete }) {
  const inUse = (template.totalMachines || 0) > 0;

  const deleteBtn = (
    <IconButton
      size="sm"
      variant="ghost"
      label="Delete blueprint"
      icon={<Trash2 size={14} />}
      disabled={inUse}
      onClick={() => !inUse && onDelete?.(template.id)}
    />
  );

  return (
    <div className="studio-card studio-card-hover p-5 flex flex-col justify-between gap-4">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-sm font-bold text-fg truncate m-0">{template.name}</h3>
          {inUse ? (
            <Badge tone="neutral">
              {template.totalMachines} desktop{template.totalMachines !== 1 ? 's' : ''} in use
            </Badge>
          ) : null}
        </div>
        {template.description ? (
          <p className="text-xs text-fg-muted leading-relaxed m-0">{template.description}</p>
        ) : null}
        <div className="flex flex-wrap gap-1.5 font-mono text-[11px] pt-1">
          <span className="rounded bg-surface-2 px-2 py-0.5 text-fg">{template.cores} vCPU</span>
          <span className="rounded bg-surface-2 px-2 py-0.5 text-fg">{template.ram} GB RAM</span>
          <span className="rounded bg-surface-2 px-2 py-0.5 text-fg">
            {template.storage} GB Disk
          </span>
        </div>
      </div>

      <div className="flex items-center justify-end pt-3 border-t border-border-subtle">
        {inUse ? (
          <Tooltip
            content={`In use by ${template.totalMachines} desktop${template.totalMachines !== 1 ? 's' : ''}`}
          >
            <span>{deleteBtn}</span>
          </Tooltip>
        ) : (
          deleteBtn
        )}
      </div>
    </div>
  );
}
