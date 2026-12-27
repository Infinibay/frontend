'use client';

import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, EmptyState } from '@infinibay/harbor';
import { StudioModal } from '@/components/common/StudioModal';
import {
  AlertTriangle,
  Check,
  HardDrive,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';

/**
 * Interactive Smart Storage Reclaim Modal.
 * Lists concrete recoverable items for a storage pool with checkboxes, sizes,
 * safety indicators, and live total GB selection before executing cleanup.
 */
export function SmartStorageReclaimModal({
  pool,
  items = [],
  reclaiming = false,
  onClose,
  onConfirm,
}) {
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    if (pool) {
      setSelectedIds(items.filter((i) => i.recommended && !i.disabled).map((i) => i.id));
    } else {
      setSelectedIds([]);
    }
  }, [pool, items]);

  const selectableItems = useMemo(() => items.filter((i) => !i.disabled), [items]);
  const selectedItems = useMemo(
    () => selectableItems.filter((i) => selectedIds.includes(i.id)),
    [selectableItems, selectedIds],
  );
  const selectedGB = useMemo(
    () => selectedItems.reduce((sum, i) => sum + (Number(i.sizeGB) || 0), 0),
    [selectedItems],
  );
  const totalRecoverableGB = useMemo(
    () => items.reduce((sum, i) => sum + (Number(i.sizeGB) || 0), 0),
    [items],
  );

  if (!pool) return null;

  const toggleItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const allSelected =
    selectableItems.length > 0 && selectedIds.length === selectableItems.length;

  const toggleAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(selectableItems.map((i) => i.id));
    }
  };

  return (
    <StudioModal
      open={Boolean(pool)}
      onClose={() => {
        if (!reclaiming) onClose?.();
      }}
      title={`Smart Storage Reclaim — ${pool.name}`}
      description="Inspect exactly what can be freed before deleting anything. Only checked items will be purged or cleaned."
      size="md"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <div className="text-xs text-fg-muted">
            Selected:{' '}
            <strong className="font-mono text-fg">{selectedGB.toFixed(1)} GB</strong>{' '}
            ({selectedItems.length} {selectedItems.length === 1 ? 'item' : 'items'})
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={reclaiming}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              loading={reclaiming}
              disabled={selectedItems.length === 0 || reclaiming}
              icon={<Trash2 size={13} />}
              onClick={() => onConfirm?.(pool, selectedItems, selectedGB)}
            >
              {selectedGB > 0
                ? `Reclaim ${selectedGB.toFixed(1)} GB`
                : `Clean ${selectedItems.length} ${selectedItems.length === 1 ? 'item' : 'items'}`}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="rounded-lg border border-border-subtle bg-surface-1 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <HardDrive size={16} className="text-accent shrink-0" />
            <div className="min-w-0">
              <div className="font-semibold text-fg truncate">
                {pool.name} ({pool.type})
              </div>
              <div className="text-[11px] text-fg-muted font-mono">
                {Number(pool.usedGB || 0).toLocaleString()} /{' '}
                {Number(pool.totalGB || 0).toLocaleString()} GB used
                {totalRecoverableGB > 0
                  ? ` · Up to ${totalRecoverableGB.toFixed(1)} GB recoverable`
                  : ' · No pending waste detected'}
              </div>
            </div>
          </div>
          {selectableItems.length > 0 ? (
            <button
              type="button"
              disabled={reclaiming}
              onClick={toggleAll}
              className="text-xs font-semibold text-accent hover:underline shrink-0 disabled:opacity-50"
            >
              {allSelected ? 'Unselect all' : 'Select all'}
            </button>
          ) : null}
        </div>

        {items.length === 0 ? (
          <div className="rounded-lg border border-border-subtle bg-surface-1 p-6">
            <EmptyState
              icon={<Sparkles size={22} />}
              title="Pool is compacted and clean"
              description="No orphaned golden images, expired caches, or reclaimable disk items were reported on this pool."
            />
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => {
              const checked = selectedIds.includes(item.id);
              const isDisabled = Boolean(item.disabled) || reclaiming;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => toggleItem(item.id)}
                  className={`w-full rounded-lg border p-3.5 text-left flex items-start gap-3 transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                    checked
                      ? 'border-accent bg-accent/10'
                      : 'border-border-subtle bg-surface-1 hover:border-border-strong'
                  }`}
                >
                  <span
                    className={`mt-0.5 h-4 w-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? 'bg-accent border-accent text-white'
                        : 'border-border-strong bg-surface-raised'
                    }`}
                  >
                    {checked && <Check size={11} strokeWidth={3} />}
                  </span>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-fg">{item.title}</span>
                      <span className="font-mono font-bold text-fg shrink-0">
                        {item.sizeGB > 0
                          ? `${Number(item.sizeGB).toFixed(1)} GB`
                          : item.sizeLabel || 'Variable'}
                      </span>
                    </div>
                    <p className="text-[11px] text-fg-muted mt-1 leading-relaxed mb-0">
                      {item.detail}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge tone="neutral">{item.category}</Badge>
                      {item.safety === 'safe' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-success">
                          <ShieldCheck size={11} /> Safe cleanup
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-warning">
                          <AlertTriangle size={11} /> Review before removing
                        </span>
                      )}
                      {item.disabledReason ? (
                        <span className="text-[10px] text-fg-subtle">
                          · {item.disabledReason}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </StudioModal>
  );
}

export default SmartStorageReclaimModal;
