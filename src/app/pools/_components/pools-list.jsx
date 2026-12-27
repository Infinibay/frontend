'use client';

import {
  Alert,
  Badge,
  Button,
  EmptyState,
  Skeleton,
  Tooltip,
} from '@infinibay/harbor';
import {
  ExternalLink,
  Layers,
  Plus,
  RefreshCcw,
  Settings2,
} from 'lucide-react';

import { OsIcon } from '@/components/common/OsIcon';
import { StatusChip } from '@/components/common/StatusChip';
import { computePoolSlots, isPersistentPool, typeLabel } from './pool-helpers';

export function PoolsList({
  error,
  pools,
  loading,
  filteredPools,
  vms = [],
  deptNameById = {},
  templateById = {},
  scalingPoolId = null,
  hasBlueprints = true,
  onRetry,
  onNew,
  onCreateBlueprint,
  onClearFilters,
  onEdit,
  onInspect,
  onQuickScale,
}) {
  if (error && pools.length === 0) {
    return (
      <Alert
        tone="danger"
        title="Couldn't load pools"
        actions={
          <Button size="sm" onClick={onRetry} icon={<RefreshCcw size={16} />}>
            Retry
          </Button>
        }
      >
        {String(error?.message || error)}
      </Alert>
    );
  }

  if (loading && pools.length === 0) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {Array.from({ length: 3 }).map((_, idx) => (
          <Skeleton key={idx} height={220} />
        ))}
      </div>
    );
  }

  if (pools.length === 0) {
    if (!hasBlueprints) {
      return (
        <div className="studio-card p-10">
          <EmptyState
            icon={<Layers size={22} />}
            title="Create a Blueprint first"
            description="Pools launch groups of identical ready desktops from a reusable Blueprint. Create your first Blueprint, then return here to start a pool."
            actions={
              <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={onCreateBlueprint}>
                Create your first Blueprint
              </Button>
            }
          />
        </div>
      );
    }

    return (
      <div className="studio-card p-10">
        <EmptyState
          icon={<Layers size={22} />}
          title="No desktop pools yet"
          description="Create a pool from a Blueprint so teams or classrooms log in without waiting."
          actions={
            <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={onNew}>
              New Pool
            </Button>
          }
        />
      </div>
    );
  }

  if (filteredPools.length === 0) {
    return (
      <div className="studio-card p-10">
        <EmptyState
          icon={<Layers size={22} />}
          title="No pools match the filters"
          description={`${pools.length} pool${pools.length !== 1 ? 's' : ''} don't match the current filters.`}
          actions={
            <Button size="sm" variant="secondary" onClick={onClearFilters}>
              Clear filters
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {filteredPools.map((pool) => {
        const tpl = templateById[pool.templateId];
        const deptName = deptNameById[pool.departmentId] ?? pool.departmentId?.slice(0, 8);
        const bpName = tpl?.name ?? pool.templateId?.slice(0, 8) ?? 'Blueprint';
        const { assigned, ready, totalActive } = computePoolSlots(pool, vms);
        const isBusy = scalingPoolId === pool.id;
        const canRemove = !isBusy && ready > 0 && pool.currentSize > 0;
        const canAdd = !isBusy && !pool.draining && pool.currentSize < pool.sizeMax;
        const visibleSlots = Math.min(pool.sizeMax || 0, 36);
        const extraSlots = Math.max(0, (pool.sizeMax || 0) - visibleSlots);

        return (
          <div
            key={pool.id}
            onClick={() => onEdit?.(pool)}
            className="studio-card studio-card-hover p-5 flex flex-col justify-between gap-5 cursor-pointer"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-lg border border-border-subtle bg-surface-1 flex items-center justify-center shrink-0">
                    <OsIcon os={tpl?.os || 'ubuntu'} size={24} />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-fg truncate">{pool.name}</h2>
                    <div className="text-xs text-fg-muted mt-0.5 truncate">{deptName}</div>
                  </div>
                </div>
                <span className="shrink-0 whitespace-nowrap">
                  <Badge tone={isPersistentPool(pool.type) ? 'info' : 'neutral'}>
                    {typeLabel(pool.type)}
                  </Badge>
                </span>
              </div>

              {/* Visual Slot Grid */}
              <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-3.5 space-y-2.5">
                <div className="flex justify-between text-xs">
                  <span className="text-fg-muted">
                    <strong className="text-accent">{assigned}</strong> in use ·{' '}
                    <strong className="text-success">{ready}</strong> ready
                  </span>
                  <span className="font-mono text-fg-subtle">
                    {totalActive}/{pool.sizeMax}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {Array.from({ length: visibleSlots }).map((_, idx) => {
                    const cls =
                      idx < assigned
                        ? 'bg-accent border-accent'
                        : idx < totalActive
                          ? 'bg-emerald-500 border-emerald-500'
                          : 'bg-transparent border-border-default';
                    return (
                      <span key={idx} className={`h-3 w-3 rounded-[4px] border ${cls}`} />
                    );
                  })}
                  {extraSlots > 0 ? (
                    <span className="text-[10px] font-mono text-fg-subtle ml-1">
                      +{extraSlots}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-fg-muted gap-2">
                <span className="truncate">{bpName}</span>
                <span className="shrink-0">
                  {pool.idleTimeoutMinutes
                    ? `Sleeps after ${pool.idleTimeoutMinutes}m idle`
                    : 'No idle sleep'}
                </span>
              </div>
            </div>

            <div
              className="flex items-center justify-between pt-3 border-t border-border-subtle gap-2"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-1.5">
                <StatusChip
                  status={
                    pool.draining
                      ? 'degraded'
                      : pool.currentSize < pool.sizeMin
                        ? 'provisioning'
                        : 'online'
                  }
                  label={
                    pool.draining
                      ? 'Paused'
                      : pool.currentSize < pool.sizeMin
                        ? 'Scaling'
                        : 'Healthy'
                  }
                  size="xs"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Settings2 size={13} />}
                  onClick={() => onEdit?.(pool)}
                >
                  Configure
                </Button>
                <Tooltip content="Inspect pool desktops">
                  <span>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<ExternalLink size={12} />}
                      aria-label={`Inspect ${pool.name}`}
                      onClick={() => onInspect?.(pool)}
                    />
                  </span>
                </Tooltip>
              </div>

              <div className="flex items-center gap-1.5">
                <Tooltip
                  content={
                    canRemove
                      ? 'Remove 1 unused ready desktop'
                      : 'No unused ready desktops left — assigned sessions cannot be removed'
                  }
                >
                  <span className="inline-flex">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!canRemove}
                      onClick={() => onQuickScale?.(pool, -1)}
                    >
                      −1
                    </Button>
                  </span>
                </Tooltip>
                <Tooltip
                  content={
                    canAdd
                      ? 'Add 1 ready desktop to pool'
                      : pool.draining
                        ? 'Pool is paused — resume before adding desktops'
                        : `Pool reached max capacity (${pool.sizeMax})`
                  }
                >
                  <span className="inline-flex">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={!canAdd}
                      onClick={() => onQuickScale?.(pool, 1)}
                    >
                      +1
                    </Button>
                  </span>
                </Tooltip>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
