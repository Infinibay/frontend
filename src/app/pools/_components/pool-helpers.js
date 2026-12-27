// ---------------------------------------------------------------------------
// Pure presentation helpers shared by the pools list, detail, and department pages.
// ---------------------------------------------------------------------------

export const IDLE_STATUSES = ['off', 'stopped', 'paused', 'suspended'];

export const POOL_TYPE = { PERSISTENT: 'PERSISTENT', NON_PERSISTENT: 'NON_PERSISTENT' };

export function isPersistentPool(type) {
  return String(type ?? '').toUpperCase() === POOL_TYPE.PERSISTENT;
}

export function typeLabel(type) {
  return isPersistentPool(type) ? 'Persistent' : 'Non-persistent';
}

export function healthLabel(pool) {
  if (pool.draining) return 'Paused — existing sessions keep running, no new users will be assigned';
  if (pool.currentSize < pool.sizeMin) return `Scaling up (${pool.currentSize}/${pool.sizeMin} ready)`;
  return 'Healthy — ready for new connections';
}

export function healthDot(pool) {
  if (pool.draining) return 'warning';
  if (pool.currentSize < pool.sizeMin) return 'degraded';
  return 'online';
}

/**
 * Compute in-use (assigned) vs unused ready desktop counts for a pool.
 * Assigned sessions cannot be removed via quick −1 scaling.
 */
export function computePoolSlots(pool, vms = []) {
  const poolVms = (vms || []).filter(
    (m) => m.poolId === pool.id && String(m.status || '').toLowerCase() !== 'archived',
  );
  const assigned = poolVms.filter((m) =>
    Boolean(m.userId || m.user?.id || m.user?.email),
  ).length;
  const totalActive = Math.max(Number(pool.currentSize) || 0, assigned);
  const ready = Math.max(0, totalActive - assigned);
  const running = poolVms.filter(
    (m) => String(m.status || '').toLowerCase() === 'running',
  ).length;
  return { assigned, ready, totalActive, running, poolVms };
}
