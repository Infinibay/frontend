/**
 * Compute the effective Private DNS domain for a department, matching
 * backend `dnsHostname.ts` / `DepartmentNetworkService`.
 */
export function resolveDepartmentDnsDomain(department) {
  if (!department) return null;
  if (department.privateDnsDomain) return department.privateDnsDomain;
  if (!department.name) return null;
  const slug =
    department.name
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'dept';
  return `${slug}.local`;
}

/**
 * Format a persisted backend DNS label (e.g. `ubuntu-2`) with a department domain.
 */
export function formatDnsFqdn(label, domain) {
  if (!label || !domain) return null;
  const clean = String(label).trim().toLowerCase();
  return clean ? `${clean}.${domain}` : null;
}

/**
 * Compute a VM's Private DNS hostname (e.g. `ubuntu.default.local`), preferring
 * the authoritative persisted `dnsHostname` label when available.
 */
export function buildVmDnsHostname(name, domain, { dnsHostname = null } = {}) {
  if (!domain) return null;
  if (dnsHostname) return formatDnsFqdn(dnsHostname, domain);
  if (!name || name === '*') return null;
  const label = name
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63)
    .replace(/-+$/g, '');
  if (!label) return null;
  return `${label}.${domain}`;
}
