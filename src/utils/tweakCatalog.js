/**
 * Curated metadata & 1-click starter packs that turn built-in system scripts
 * into beginner-friendly unattended Tweaks & Maintenance recipes for
 * Windows, Ubuntu, and Fedora.
 */

export const DISTRO_OPTIONS = [
  { value: 'all', label: 'All OS' },
  { value: 'windows', label: 'Windows' },
  { value: 'ubuntu', label: 'Ubuntu' },
  { value: 'fedora', label: 'Fedora' },
];

/**
 * Determine specific distro(s) for a script based on its os[], fileName, name, and tags.
 */
export function getScriptDistros(script) {
  if (!script) return [];
  const oses = (script.os || []).map((o) => String(o).toLowerCase());
  const hay = `${script.fileName || ''} ${script.name || ''} ${(script.tags || []).join(' ')}`.toLowerCase();

  const distros = new Set();
  if (oses.includes('windows') || hay.includes('windows') || hay.includes('win11') || hay.includes('win10')) {
    distros.add('windows');
  }
  if (oses.includes('linux')) {
    const isUbuntuOnly = hay.includes('ubuntu') || hay.includes('snap');
    const isFedoraOnly = hay.includes('fedora') || hay.includes('tracker');
    if (isUbuntuOnly && !isFedoraOnly) {
      distros.add('ubuntu');
    } else if (isFedoraOnly && !isUbuntuOnly) {
      distros.add('fedora');
    } else {
      distros.add('ubuntu');
      distros.add('fedora');
    }
  }
  return Array.from(distros);
}

/**
 * Check if a script matches a VM's OS string (e.g. 'WINDOWS11', 'UBUNTU', 'FEDORA', 'ubuntu', etc.)
 */
export function scriptMatchesVmOs(script, vmOs) {
  if (!vmOs) return true;
  const target = String(vmOs).toLowerCase();
  const distros = getScriptDistros(script);
  if (distros.length === 0) return true;
  if (target.includes('win')) return distros.includes('windows');
  if (target.includes('ubuntu') || target.includes('debian')) return distros.includes('ubuntu');
  if (target.includes('fedora') || target.includes('rhel') || target.includes('centos')) return distros.includes('fedora');
  if (target.includes('linux')) return distros.includes('ubuntu') || distros.includes('fedora');
  return true;
}

/**
 * Normalize a VM OS string to one of 'windows' | 'ubuntu' | 'fedora' | null
 */
export function normalizeVmDistro(vmOs) {
  if (!vmOs) return null;
  const s = String(vmOs).toLowerCase();
  if (s.includes('win')) return 'windows';
  if (s.includes('ubuntu') || s.includes('debian')) return 'ubuntu';
  if (s.includes('fedora') || s.includes('rhel') || s.includes('centos')) return 'fedora';
  return null;
}

const CURATED_BY_KEY = [
  {
    match: /windows-remove-bloatware|remove windows bloatware/i,
    friendlyName: 'Remove Windows Bloatware',
    summary: 'Uninstalls pre-installed consumer apps (Xbox, Clipchamp, Bing News, Solitaire) to free disk space and RAM.',
    badges: [
      { label: 'Saves RAM & Disk', tone: 'success' },
      { label: 'Clean Desktop', tone: 'info' },
    ],
    kind: 'tweak',
    key: 'win-bloatware',
  },
  {
    match: /windows-disable-telemetry|disable windows telemetry/i,
    friendlyName: 'Disable Windows Telemetry',
    summary: 'Turns off Microsoft diagnostic data collection and background telemetry services.',
    badges: [
      { label: 'Privacy', tone: 'purple' },
      { label: 'Reversible', tone: 'neutral' },
    ],
    kind: 'tweak',
    key: 'win-telemetry',
  },
  {
    match: /windows-disable-ads|disable ads and suggestions/i,
    friendlyName: 'Remove Start Menu & Lock Screen Ads',
    summary: 'Stops Windows tips, promoted apps, and suggestions in the Start menu, File Explorer, and lock screen.',
    badges: [
      { label: 'Clean Desktop', tone: 'info' },
      { label: 'Reversible', tone: 'neutral' },
    ],
    kind: 'tweak',
    key: 'win-ads',
  },
  {
    match: /windows-disable-cortana|disable cortana/i,
    friendlyName: 'Disable Cortana',
    summary: 'Disables Cortana background search and voice assistant overhead.',
    badges: [
      { label: 'Saves RAM & CPU', tone: 'success' },
      { label: 'Privacy', tone: 'purple' },
    ],
    kind: 'tweak',
    key: 'win-cortana',
  },
  {
    match: /windows-enable-bitlocker|enable bitlocker/i,
    friendlyName: 'Enable BitLocker Disk Encryption',
    summary: 'Encrypts the Windows system drive for stronger data protection.',
    badges: [
      { label: 'Security', tone: 'warning' },
    ],
    kind: 'tweak',
    key: 'win-bitlocker',
  },
  {
    match: /ubuntu-remove-snap-bloat|remove snap bloat/i,
    friendlyName: 'Remove Ubuntu Snap Bloat',
    summary: 'Cleans heavy Snap packages to speed up boot times and reduce background memory usage.',
    badges: [
      { label: 'Saves RAM & Disk', tone: 'success' },
      { label: 'Faster Boot', tone: 'info' },
    ],
    kind: 'tweak',
    key: 'ubuntu-snap',
  },
  {
    match: /ubuntu-disable-telemetry|disable ubuntu telemetry/i,
    friendlyName: 'Disable Ubuntu Telemetry & Crash Popups',
    summary: 'Disables Ubuntu usage reporting, Apport crash dialogs, and Whoopsie background service.',
    badges: [
      { label: 'Privacy', tone: 'purple' },
      { label: 'Clean Desktop', tone: 'info' },
    ],
    kind: 'tweak',
    key: 'ubuntu-telemetry',
  },
  {
    match: /fedora-remove-tracker|disable fedora tracker/i,
    friendlyName: 'Disable Fedora File Indexer (Tracker)',
    summary: 'Stops heavy background file indexing (tracker3) that spikes CPU and disk I/O in VMs.',
    badges: [
      { label: 'Saves RAM & CPU', tone: 'success' },
      { label: 'Reversible', tone: 'neutral' },
    ],
    kind: 'tweak',
    key: 'fedora-tracker',
  },
  {
    match: /fedora-disable-telemetry|disable fedora telemetry/i,
    friendlyName: 'Disable Fedora Telemetry',
    summary: 'Turns off automatic problem reporting (ABRT) and location telemetry services.',
    badges: [
      { label: 'Privacy', tone: 'purple' },
      { label: 'Reversible', tone: 'neutral' },
    ],
    kind: 'tweak',
    key: 'fedora-telemetry',
  },
  {
    match: /set-wallpaper-and-power|apply wallpaper and power plan/i,
    friendlyName: 'Wallpaper & Power Plan',
    summary: 'Sets a custom desktop wallpaper and switches the OS to a performance power plan.',
    badges: [
      { label: 'Customization', tone: 'info' },
      { label: 'Performance', tone: 'success' },
    ],
    kind: 'tweak',
    key: 'wallpaper-power',
  },
  {
    match: /system-info-report|system information report/i,
    friendlyName: 'System Health & Info Report',
    summary: 'Collects OS version, uptime, disk space, and top running processes without logging into the VM.',
    badges: [
      { label: 'Diagnostics', tone: 'info' },
      { label: 'Read-only', tone: 'neutral' },
    ],
    kind: 'maintenance',
    key: 'sys-info',
  },
  {
    match: /create-local-user|create local user/i,
    friendlyName: 'Create Local User Account',
    summary: 'Provisions a new local user account on the desktop unattended.',
    badges: [
      { label: 'Administration', tone: 'purple' },
    ],
    kind: 'maintenance',
    key: 'create-user',
  },
  {
    match: /linux-disk-encryption-notice|disk encryption notice/i,
    friendlyName: 'Linux Disk Encryption',
    summary: 'Unattended LUKS encryption is planned for an upcoming release.',
    badges: [
      { label: 'Coming soon', tone: 'neutral' },
    ],
    kind: 'placeholder',
    comingSoon: true,
    key: 'linux-luks',
  },
];

export function getTweakMeta(script) {
  const hay = `${script?.fileName || ''} ${script?.name || ''}`;
  const hit = CURATED_BY_KEY.find((entry) => entry.match.test(hay));
  if (hit) return hit;

  return {
    friendlyName: script?.name || 'Untitled Script',
    summary: script?.description || 'Custom automation script.',
    badges: script?.category
      ? [{ label: script.category, tone: 'neutral' }]
      : [],
    kind: script?.isSystem ? 'tweak' : 'custom',
    comingSoon: false,
    key: script?.id || 'custom',
  };
}

/**
 * 1-Click Starter Packs: select & apply a curated set of tweaks for an OS.
 */
export const TWEAK_PACKS = [
  {
    id: 'win-fast-clean',
    distro: 'windows',
    title: 'Clean & Fast Windows',
    description: 'Removes bloatware, disables telemetry, turns off Start menu ads and Cortana.',
    keys: ['win-bloatware', 'win-telemetry', 'win-ads', 'win-cortana'],
    badge: 'Recommended',
  },
  {
    id: 'ubuntu-light-vdi',
    distro: 'ubuntu',
    title: 'Lightweight Ubuntu Desktop',
    description: 'Removes heavy Snap bloat and disables telemetry & crash popups for snappy VDI performance.',
    keys: ['ubuntu-snap', 'ubuntu-telemetry'],
    badge: 'Recommended',
  },
  {
    id: 'fedora-quiet-fast',
    distro: 'fedora',
    title: 'Quiet & Fast Fedora',
    description: 'Disables background file indexing (Tracker) and telemetry to lower CPU & disk usage.',
    keys: ['fedora-tracker', 'fedora-telemetry'],
    badge: 'Recommended',
  },
];

export const SIMPLE_MAINTENANCE_SCHEDULES = [
  { id: 'now', label: 'Run now (unattended)', description: 'Executes immediately via Infinibay Agent on running desktops.' },
  { id: 'daily', label: 'Daily maintenance', repeatIntervalMinutes: 1440, description: 'Runs automatically once every 24 hours.' },
  { id: 'weekly', label: 'Weekly maintenance', repeatIntervalMinutes: 10080, description: 'Runs automatically once every 7 days.' },
];
