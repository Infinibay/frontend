'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  DiffViewer,
  Drawer,
  JsonViewer,
  PropertyList,
} from '@infinibay/harbor';
import { ChevronDown, ChevronRight, ShieldCheck } from 'lucide-react';

import {
  formatLocalTimestamp,
  formatUtcTimestamp,
  severityToTone,
  statusToTone,
} from './audit-utils';

function hasNonEmptyObject(value) {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.length > 0;
  return Object.keys(value).length > 0;
}

export function AuditDetailDrawer({ event, onClose }) {
  const [metadataOpen, setMetadataOpen] = useState(false);

  useEffect(() => {
    setMetadataOpen(false);
  }, [event?.id]);

  const propertyItems = useMemo(() => {
    if (!event) return [];

    const actorParts = [
      event.actorName,
      event.actorEmail && event.actorEmail !== event.actorName ? `<${event.actorEmail}>` : null,
      event.actorRole ? `(${event.actorRole})` : null,
      event.actorType ? `[${event.actorType}]` : null,
    ].filter(Boolean);

    const resourceParts = [
      event.resourceType,
      event.resourceName,
      event.resourceId ? `(${event.resourceId})` : null,
    ].filter(Boolean);

    const items = [
      {
        key: 'actor',
        label: 'Actor',
        value: actorParts.join(' ') || 'System',
        section: 'Context',
      },
      {
        key: 'resource',
        label: 'Resource',
        value: resourceParts.join(' · ') || '—',
        section: 'Context',
      },
      {
        key: 'department',
        label: 'Department',
        value: event.departmentName || event.departmentId || 'Global',
        section: 'Context',
      },
      {
        key: 'category',
        label: 'Category',
        value: event.category || '—',
        section: 'Context',
      },
    ];

    if (event.ipAddress) {
      items.push({
        key: 'ipAddress',
        label: 'IP Address',
        value: event.ipAddress,
        copyable: true,
        section: 'Origin',
      });
    }

    if (event.userAgent) {
      items.push({
        key: 'userAgent',
        label: 'User Agent',
        value: event.userAgent,
        section: 'Origin',
      });
    }

    if (event.requestId) {
      items.push({
        key: 'requestId',
        label: 'Request ID',
        value: event.requestId,
        copyable: true,
        section: 'Origin',
      });
    }

    if (event.seq) {
      items.push({
        key: 'seq',
        label: 'Sequence',
        value: String(event.seq),
        section: 'Integrity',
      });
    }

    if (event.eventHash) {
      items.push({
        key: 'eventHash',
        label: 'Event Hash',
        value: event.eventHash,
        copyable: true,
        section: 'Integrity',
      });
    }

    if (event.prevHash) {
      items.push({
        key: 'prevHash',
        label: 'Prev Hash',
        value: event.prevHash,
        copyable: true,
        section: 'Integrity',
      });
    }

    return items;
  }, [event]);

  const changes = event?.changes;
  const hasBeforeAfter =
    changes &&
    typeof changes === 'object' &&
    !Array.isArray(changes) &&
    (changes.before !== undefined || changes.after !== undefined);
  const changedFields =
    hasBeforeAfter && Array.isArray(changes.changedFields) ? changes.changedFields : [];
  const showChanges = hasNonEmptyObject(changes);
  const showMetadata = hasNonEmptyObject(event?.metadata);

  return (
    <Drawer
      open={Boolean(event)}
      onClose={onClose}
      side="right"
      size={520}
      title={
        event ? (
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck size={16} className="text-fg-muted shrink-0" />
            <span className="font-mono text-sm truncate">{event.action}</span>
          </div>
        ) : null
      }
    >
      {event ? (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral" className="font-mono text-xs">
                {event.action}
              </Badge>
              <Badge tone={statusToTone(event.status)}>{event.status}</Badge>
              <Badge tone={severityToTone(event.severity)}>{event.severity}</Badge>
            </div>
            {event.summary ? (
              <p className="text-sm text-fg leading-relaxed">{event.summary}</p>
            ) : null}
            <div className="flex flex-col gap-0.5 text-xs font-mono text-fg-muted">
              <span>{formatUtcTimestamp(event.timestamp)}</span>
              <span className="text-fg-subtle">{formatLocalTimestamp(event.timestamp)}</span>
            </div>
          </div>

          {event.status !== 'SUCCESS' && event.errorMessage ? (
            <Alert
              tone={event.status === 'DENIED' ? 'warning' : 'danger'}
              title={event.status === 'DENIED' ? 'Access denied' : 'Operation failed'}
            >
              {event.errorMessage}
            </Alert>
          ) : null}

          <div className="rounded-md border border-border-subtle bg-surface-raised p-3">
            <PropertyList items={propertyItems} />
          </div>

          {showChanges ? (
            <section className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                  Changes
                </h3>
                {changedFields.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1">
                    {changedFields.map((field) => (
                      <Badge key={field} tone="info" className="font-mono text-xs">
                        {field}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>
              {hasBeforeAfter ? (
                <DiffViewer
                  oldText={JSON.stringify(changes.before ?? {}, null, 2)}
                  newText={JSON.stringify(changes.after ?? {}, null, 2)}
                  mode="unified"
                  oldLabel="Before"
                  newLabel="After"
                />
              ) : (
                <JsonViewer data={changes} defaultExpanded={2} />
              )}
            </section>
          ) : null}

          {showMetadata ? (
            <section className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setMetadataOpen((prev) => !prev)}
                aria-expanded={metadataOpen}
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-fg-muted hover:text-fg text-left"
              >
                {metadataOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                <span>Metadata</span>
              </button>
              {metadataOpen ? <JsonViewer data={event.metadata} defaultExpanded={1} /> : null}
            </section>
          ) : null}
        </div>
      ) : null}
    </Drawer>
  );
}
