const enNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const enInteger = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/**
 * Format a numeric value cleanly using en-US grouping so thousands separators
 * never get confused with decimal points (e.g. "1,235" instead of "1.235").
 */
export function formatCount(value, suffix = '') {
  if (value == null || Number.isNaN(Number(value))) return '-';
  return `${enInteger.format(Math.round(Number(value)))}${suffix}`;
}

/**
 * Format a GB amount, automatically scaling values >= 1024 GB to TB.
 */
export function formatStorageGB(gb) {
  if (gb == null || Number.isNaN(Number(gb))) return '-';
  const num = Number(gb);
  if (num >= 1024) {
    return `${enNumber.format(num / 1024)} TB`;
  }
  return `${enNumber.format(num)} GB`;
}

/**
 * Format a used/total storage pair in GB with consistent units (both TB if total >= 1024 GB).
 */
export function formatStoragePairGB(usedGb, totalGb) {
  if (usedGb == null || totalGb == null) return '-';
  const u = Number(usedGb);
  const t = Number(totalGb);
  if (Number.isNaN(u) || Number.isNaN(t)) return '-';
  if (t >= 1024) {
    return `${enNumber.format(u / 1024)} / ${enNumber.format(t / 1024)} TB`;
  }
  return `${enNumber.format(u)} / ${enNumber.format(t)} GB`;
}

/**
 * Format a memory pair in GB cleanly.
 */
export function formatMemoryPairGB(usedGb, totalGb) {
  if (usedGb == null || totalGb == null) return '-';
  const u = Number(usedGb);
  const t = Number(totalGb);
  if (Number.isNaN(u) || Number.isNaN(t)) return '-';
  return `${enNumber.format(u)} / ${enNumber.format(t)} GB`;
}

/**
 * Simple singular/plural helper.
 */
export function pluralize(count, singular, plural = `${singular}s`) {
  const n = Number(count) || 0;
  return `${enInteger.format(n)} ${n === 1 ? singular : plural}`;
}
