'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Badge, Button } from '@infinibay/harbor';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';

const SEVERITY_META = {
  high: { label: 'Critical', tone: 'danger' },
  medium: { label: 'Warning', tone: 'warning' },
  low: { label: 'Info', tone: 'info' },
};

function describeFixEffect(item) {
  switch (item?.fixAction) {
    case 'CLEANUP_STALE_NODES':
      return 'Removes inactive stale worker nodes with zero assigned desktops from cluster inventory.';
    case 'MOUNT_SHARED_STORAGE':
      return 'Mounts and syncs the department shared folder on currently running desktops via Infinibay Agent.';
    case 'RESET_ERROR_VM':
      return 'Resets this desktop’s recorded power state to Off so it can be started cleanly without touching disk data.';
    case 'OPEN_NOTIFICATIONS':
      return 'Opens Notifications & Recommendations so you can inspect and approve each suggestion individually.';
    case 'OPEN_INFRASTRUCTURE':
      return 'Opens Infrastructure so you can inspect offline or stale hosts and reconnect or decommission them.';
    default:
      if (item?.autoFixable) {
        return `Runs "${item.fixLabel || 'automatic remediation'}" on the affected resource.`;
      }
      return 'Requires manual review before applying any change.';
  }
}

export function SelfHealExpandableCard({
  items = [],
  expanded = false,
  onToggleExpand,
  onApplySingle,
  onApplySelected,
  onRecheck,
  rechecking = false,
  fixingId = null,
  applyingBatch = false,
}) {
  const router = useRouter();

  const autoFixableItems = useMemo(
    () => items.filter((item) => item.autoFixable && item.fixAction),
    [items],
  );

  const [selectedIds, setSelectedIds] = useState(() =>
    autoFixableItems.map((i) => i.id),
  );

  // Keep selected IDs synced when items list updates (adding newly detected auto-fixable items)
  useEffect(() => {
    const validAutoIds = new Set(autoFixableItems.map((i) => i.id));
    setSelectedIds((prev) => {
      const kept = prev.filter((id) => validAutoIds.has(id));
      if (kept.length === 0 && autoFixableItems.length > 0 && prev.length === 0) {
        return autoFixableItems.map((i) => i.id);
      }
      return kept;
    });
  }, [autoFixableItems]);

  // Pre-select all auto-fixable items when expanding if nothing was selected yet
  useEffect(() => {
    if (expanded && autoFixableItems.length > 0) {
      setSelectedIds((prev) => (prev.length === 0 ? autoFixableItems.map((i) => i.id) : prev));
    }
  }, [expanded, autoFixableItems]);

  if (!items.length) return null;

  const selectedAutoFixItems = autoFixableItems.filter((i) =>
    selectedIds.includes(i.id),
  );
  const allSelected =
    autoFixableItems.length > 0 &&
    selectedAutoFixItems.length === autoFixableItems.length;
  const isBusy = Boolean(fixingId) || applyingBatch;

  const toggleItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(autoFixableItems.map((i) => i.id));
    }
  };

  const hasCritical = items.some((i) => i.severity === 'high');

  return (
    <section
      className={`studio-card overflow-hidden ${
        hasCritical ? 'border-danger/30 bg-danger/5' : 'border-warning/30 bg-warning/5'
      }`}
      aria-label="System health findings"
    >
      {/* Clickable Summary Header */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        onClick={() => onToggleExpand?.()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleExpand?.();
          }
        }}
        className="p-4 flex flex-wrap items-center justify-between gap-4 cursor-pointer select-none hover:bg-surface-1/30 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${
              hasCritical
                ? 'bg-danger/15 text-danger'
                : 'bg-warning/15 text-warning'
            }`}
          >
            <Wrench size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-fg truncate">
                {items[0].title}
                {items.length > 1 ? ` (+${items.length - 1} more)` : ''}
              </span>
              <Badge tone={hasCritical ? 'danger' : 'warning'}>
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </Badge>
            </div>
            <p className="text-xs text-fg-muted m-0 mt-0.5 truncate">
              {items[0].description}
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-2 shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onToggleExpand?.()}
            iconRight={
              <motion.span
                animate={{ rotate: expanded ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className="inline-flex"
              >
                <ChevronDown size={14} />
              </motion.span>
            }
          >
            {expanded ? 'Hide details' : 'Show details'}
          </Button>
        </div>
      </div>

      {/* Smoothly Animated Expandable Findings Drawer */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="self-heal-details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-3 border-t border-border-subtle bg-surface-raised space-y-3.5">
              {/* Inline Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface-1 px-3.5 py-2 text-xs">
                <div className="flex items-center gap-2 text-fg-muted">
                  <ShieldCheck size={14} className="text-accent shrink-0" />
                  <span>
                    <strong className="text-fg font-semibold">{items.length}</strong>{' '}
                    {items.length === 1 ? 'finding' : 'findings'} ·{' '}
                    <strong className="text-fg font-semibold">
                      {autoFixableItems.length}
                    </strong>{' '}
                    auto-fixable
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {autoFixableItems.length > 1 && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={toggleAll}
                      className="text-xs font-medium text-accent hover:underline disabled:opacity-50"
                    >
                      {allSelected ? 'Deselect all' : 'Select all auto-fixable'}
                    </button>
                  )}

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isBusy || rechecking}
                    icon={
                      <RefreshCw
                        size={12}
                        className={rechecking ? 'animate-spin' : undefined}
                      />
                    }
                    onClick={() => onRecheck?.()}
                  >
                    Re-check
                  </Button>

                  {autoFixableItems.length > 0 && (
                    <Button
                      variant="primary"
                      size="sm"
                      loading={applyingBatch}
                      disabled={isBusy || selectedAutoFixItems.length === 0}
                      icon={<Sparkles size={13} />}
                      onClick={() => onApplySelected?.(selectedAutoFixItems)}
                    >
                      Apply Selected Fixes ({selectedAutoFixItems.length})
                    </Button>
                  )}
                </div>
              </div>

              {/* Every Finding Listed Clearly */}
              <div className="space-y-2.5">
                {items.map((item) => {
                  const sev = SEVERITY_META[item.severity] || SEVERITY_META.low;
                  const isAuto = Boolean(item.autoFixable && item.fixAction);
                  const checked = isAuto && selectedIds.includes(item.id);
                  const isItemFixing = fixingId === item.id;
                  const fixEffect = describeFixEffect(item);

                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border p-3.5 transition-colors ${
                        checked
                          ? 'border-accent/40 bg-accent/5'
                          : 'border-border-subtle bg-surface-1'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          {isAuto ? (
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={isBusy}
                              onChange={() => toggleItem(item.id)}
                              aria-label={`Select fix: ${item.title}`}
                              className="mt-1 rounded border-border-default accent-accent shrink-0"
                            />
                          ) : (
                            <span
                              className={`mt-0.5 w-4 h-4 inline-flex items-center justify-center shrink-0 ${
                                item.severity === 'high'
                                  ? 'text-danger'
                                  : item.severity === 'medium'
                                    ? 'text-warning'
                                    : 'text-info'
                              }`}
                              title="Manual review required"
                              aria-hidden="true"
                            >
                              {item.severity === 'low' ? (
                                <Info size={15} />
                              ) : (
                                <AlertTriangle size={15} />
                              )}
                            </span>
                          )}

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge tone={sev.tone}>{sev.label}</Badge>
                              <span className="text-sm font-semibold text-fg">
                                {item.title}
                              </span>
                              {!isAuto && (
                                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-surface-2 text-fg-muted">
                                  Manual review
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-fg-muted m-0 leading-relaxed">
                              {item.description}
                            </p>

                            <div className="rounded-md border border-border-subtle bg-surface-raised px-2.5 py-1.5 text-[11px] text-fg-muted">
                              <span className="font-semibold text-fg">What this does: </span>
                              {fixEffect}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center shrink-0 sm:pt-0.5">
                          {isAuto ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isBusy}
                              icon={
                                isItemFixing ? (
                                  <Loader2 size={13} className="animate-spin" />
                                ) : (
                                  <Wrench size={13} />
                                )
                              }
                              onClick={() => onApplySingle?.(item)}
                            >
                              {isItemFixing ? 'Fixing…' : 'Fix'}
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={isBusy}
                              iconRight={<ArrowRight size={13} />}
                              onClick={() => router.push(item.href || '/notification')}
                            >
                              Review
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default SelfHealExpandableCard;
