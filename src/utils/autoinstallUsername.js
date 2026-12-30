/**
 * OS-aware username validation for unattended OS installation (autoinstall).
 *
 * Mirrors `backend/app/services/install/usernameValidation.ts` so the Create
 * Desktop wizard gives instant inline feedback before submitting the mutation.
 */

export const WINDOWS_RESERVED_USERNAMES = new Set([
  // Built-in local SAM accounts (OOBE / autounattend <LocalAccount> rejects these)
  'administrator',
  'guest',
  'defaultaccount',
  'wdagutilityaccount',
  'defaultuser0',
  'defaultuser1',
  'krbtgt',
  'homegroupuser',

  // Built-in single-word SAM local groups (share namespace with local users)
  'administrators',
  'guests',
  'users',
  'replicator',
  'iis_iusrs',
  'homeusers',

  // Built-in NT AUTHORITY / well-known security principals & service accounts
  'system',
  'localsystem',
  'localservice',
  'networkservice',
  'ntauthority',
  'everyone',
  'anonymous',
  'authenticated',
  'interactive',
  'network',
  'service',
  'batch',
  'dialup',
  'self',
  'none',
  'null',
  'world',

  // Reserved C:\Users\* profile folders and hardcoded <ComputerName> collision
  'default',
  'public',
  'allusers',
  'defaultuser',
  'computername',

  // Reserved MS-DOS device names (illegal for C:\Users\<name> directory creation)
  'con',
  'prn',
  'aux',
  'nul',
  'com0', 'com1', 'com2', 'com3', 'com4', 'com5', 'com6', 'com7', 'com8', 'com9',
  'lpt0', 'lpt1', 'lpt2', 'lpt3', 'lpt4', 'lpt5', 'lpt6', 'lpt7', 'lpt8', 'lpt9',
]);

export const UBUNTU_DEBIAN_RESERVED_USERNAMES = new Set([
  // base-passwd/passwd.master (Canonical subiquity/reserved-usernames)
  'root', 'daemon', 'bin', 'sys', 'sync', 'games', 'man', 'lp', 'mail',
  'news', 'uucp', 'proxy', 'www-data', 'backup', 'list', 'irc', 'gnats', 'nobody',

  // base-passwd/group.master (Canonical subiquity/reserved-usernames)
  'adm', 'tty', 'disk', 'kmem', 'dialout', 'fax', 'voice', 'cdrom', 'floppy',
  'tape', 'sudo', 'audio', 'dip', 'operator', 'src', 'shadow', 'utmp', 'video',
  'sasl', 'plugdev', 'staff', 'users', 'nogroup',

  // base-passwd/README (Canonical subiquity/reserved-usernames)
  'netplan', 'ftn', 'mysql', 'tac-plus', 'alias', 'qmail', 'qmaild', 'qmails',
  'qmailr', 'qmailq', 'qmaill', 'qmailp', 'asterisk', 'vpopmail', 'vchkpw',
  'slurm', 'hacluster', 'haclient', 'grsec-tpe', 'grsec-sock-all',
  'grsec-sock-clt', 'grsec-sock-srv', 'grsec-proc', 'ceph', 'opensrf',
  'libvirt-qemu',

  // Ubuntu creates the `admin` group for sudo privileges
  'admin',

  // Subiquity common package users/groups
  'debian-exim', 'bind', 'crontab', 'cupsys', 'dcc', 'dhcp', 'dictd', 'dnsmasq',
  'dovecot', 'fetchmail', 'firebird', 'ftp', 'fuse', 'gdm', 'haldaemon',
  'hplilp', 'identd', 'input', 'jwhois', 'klog', 'kvm', 'lpadmin', 'maas',
  'messagebus', 'mythtv', 'netdev', 'powerdev', 'radvd', 'render', 'saned',
  'sbuild', 'scanner', 'sgx', 'slocate', 'ssh', 'sshd', 'ssl-cert', 'sslwrap',
  'statd', 'syslog', 'telnetd', 'tftpd',

  // Ubuntu Desktop 24.04/26.04, systemd-sysusers & X11/display system accounts
  'systemd-network', 'systemd-resolve', 'systemd-timesync', 'systemd-coredump',
  'systemd-oom', 'systemd-journal', 'systemd-journal-remote',
  'polkitd', 'colord', 'avahi', 'avahi-autoipd', 'rtkit', 'geoclue', 'usbmux',
  'fwupd-refresh', 'gnome-initial-setup', 'speech-dispatcher', 'cups-pk-helper',
  'kernoops', 'whoopsie', 'sssd', 'tcpdump', 'uuidd', 'tss', 'lightdm', 'sddm',
  'x11', 'xfs', 'pipewire', 'pulse', 'pulse-access', 'bluetooth', 'chrony',
  'pollinate', 'landscape', 'flatpak', 'nm-openvpn', 'nm-openconnect',
  'libvirt', 'libvirt-dnsmasq', 'qemu', 'docker', 'lxd',
  '_apt', '_chrony', '_rpc', '_flatpak',
  'postfix', 'postdrop', 'postgres', 'nginx', 'apache', 'redis',
  'wheel', 'clock', 'lock', 'mem', 'dbus',
]);

export const FEDORA_RHEL_RESERVED_USERNAMES = new Set([
  // Anaconda pyanaconda/core/users.py reserved_names
  'root', 'bin', 'daemon', 'adm', 'lp', 'sync', 'shutdown', 'halt', 'mail',
  'operator', 'games', 'ftp', 'nobody', 'home', 'system',

  // Anaconda check_username also blocks root directory entries (os.listdir("/"))
  'afs', 'boot', 'dev', 'etc', 'lib', 'lib64', 'media', 'mnt', 'opt', 'proc',
  'run', 'sbin', 'srv', 'sys', 'tmp', 'usr', 'var',

  // Fedora setup.sysusers.conf static groups & users
  'tty', 'disk', 'mem', 'kmem', 'wheel', 'cdrom', 'man', 'dialout', 'floppy',
  'utmp', 'tape', 'kvm', 'video', 'lock', 'audio', 'users', 'clock', 'input',
  'render', 'sgx',

  // Fedora Workstation default RPM / systemd-sysusers / setup uidgid / X11 accounts
  'gdm', 'polkitd', 'chrony', 'colord', 'avahi', 'avahi-autoipd', 'tss',
  'geoclue', 'rtkit', 'flatpak', 'pipewire', 'pulse', 'abrt', 'dbus', 'sshd',
  'ssh_keys', 'systemd-coredump', 'systemd-network', 'systemd-oom',
  'systemd-resolve', 'systemd-timesync', 'systemd-journal',
  'systemd-journal-remote', 'sssd', 'rpc', 'rpcuser', 'usbmuxd', 'saned',
  'qemu', 'unbound', 'openvpn', 'nm-openvpn', 'nm-openconnect', 'dnsmasq',
  'tcpdump', 'cockpit-ws', 'cockpit-wsinstance', 'gnome-initial-setup',
  'passim', 'pesign', 'setroubleshoot', 'wsdd', 'clevis', 'brlapi', 'gluster',
  'kernoops', 'lightdm', 'sddm', 'x11', 'xfs', 'admin', 'sudo', 'utempter',
  'printadmin', 'pkg-build', 'mock', 'rpm', 'apache', 'nginx', 'postgres',
  'mysql', 'named', 'ntp', 'ldap', 'mailnull', 'smmsp', 'dovecot', 'exim',
  'squid', 'tomcat', 'haproxy', 'puppet', 'radvd', 'nut', 'condor', 'nslcd',
  'amandabackup', 'ident', 'ovirt', 'ceph', 'nscd', 'liveuser', 'news', 'uucp',
  'dip', 'mailman', 'vdsm', 'jetty', 'vhostmd', 'bacula', 'cimsrvr', 'activemq',
  'stap-server', 'stapusr', 'stapsys', 'stapdev', 'swift', 'glance', 'nova',
  'keystone', 'quantum', 'cinder', 'ceilometer', 'retrace', 'ovirtagent', 'ats',
  'dhcpd', 'myproxy', 'sanlock', 'elasticsearch', 'mongodb', 'wildfly',
  'jbosson', 'jbosson-agent', 'heat', 'haclient', 'hacluster', 'xrootd',
  'www-data', 'nogroup', 'shadow',
]);

const GENERIC_RESERVED_USERNAMES = new Set([
  'root', 'admin', 'administrator', 'administrators', 'guest', 'guests',
  'system', 'nobody', 'daemon', 'bin', 'sys', 'default', 'defaultaccount',
  'public', 'users', 'x11', 'con', 'prn', 'aux', 'nul',
]);

function resolveFamilyAndLabel(os) {
  const n = String(os || '').toLowerCase().trim();
  if (!n) return { family: 'unknown', label: 'this OS' };
  if (n.startsWith('win')) return { family: 'windows', label: 'Windows' };
  if (n.startsWith('ubuntu')) return { family: 'ubuntu', label: 'Ubuntu' };
  if (n.startsWith('debian')) return { family: 'debian', label: 'Debian' };
  if (n.startsWith('fedora')) return { family: 'fedora', label: 'Fedora' };
  if (
    ['rhel', 'redhat', 'rocky', 'alma', 'centos', 'oracle'].some((p) => n.startsWith(p))
  ) {
    return { family: 'rhel', label: 'RHEL / Enterprise Linux' };
  }
  return { family: 'unknown', label: 'this OS' };
}

export function getReservedUsernamesForOs(os) {
  const { family } = resolveFamilyAndLabel(os);
  switch (family) {
    case 'windows':
      return WINDOWS_RESERVED_USERNAMES;
    case 'ubuntu':
    case 'debian':
      return UBUNTU_DEBIAN_RESERVED_USERNAMES;
    case 'fedora':
    case 'rhel':
      return FEDORA_RHEL_RESERVED_USERNAMES;
    default:
      return GENERIC_RESERVED_USERNAMES;
  }
}

export function isReservedUsernameForOs(username, os) {
  const normalized = String(username || '').trim().toLowerCase();
  if (!normalized) return false;
  return getReservedUsernamesForOs(os).has(normalized);
}

/**
 * Validates a username for unattended OS installation against OS-specific
 * reserved system accounts and syntax rules.
 *
 * @param {string} username
 * @param {string} os
 * @returns {{ valid: boolean, normalized: string, osFamily: string, osLabel: string, code?: string, reason?: string }}
 */
export function validateAutoinstallUsername(username, os) {
  const normalized = String(username || '').trim();
  const { family, label } = resolveFamilyAndLabel(os);

  if (normalized.length === 0) {
    return {
      valid: false,
      normalized,
      osFamily: family,
      osLabel: label,
      code: 'empty',
      reason: 'Username is required for unattended installation.',
    };
  }

  const reserved = getReservedUsernamesForOs(os);
  if (reserved.has(normalized.toLowerCase())) {
    return {
      valid: false,
      normalized,
      osFamily: family,
      osLabel: label,
      code: 'reserved',
      reason: `Username "${normalized}" is reserved by ${label} and cannot be used for unattended installation. Choose a different username.`,
    };
  }

  const maxLen = family === 'windows' || family === 'unknown' ? 20 : 32;
  if (normalized.length > maxLen) {
    return {
      valid: false,
      normalized,
      osFamily: family,
      osLabel: label,
      code: 'too_long',
      reason: `Username must be ${maxLen} characters or fewer for ${label}.`,
    };
  }

  if (family === 'ubuntu' || family === 'debian') {
    if (!/^[a-z_][a-z0-9_-]*$/.test(normalized)) {
      return {
        valid: false,
        normalized,
        osFamily: family,
        osLabel: label,
        code: 'invalid_format',
        reason: `${label} usernames must be lowercase, start with a letter or "_", and contain only letters, digits, "_" or "-".`,
      };
    }
  } else if (family === 'fedora' || family === 'rhel') {
    if (!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(normalized)) {
      return {
        valid: false,
        normalized,
        osFamily: family,
        osLabel: label,
        code: 'invalid_format',
        reason: `${label} usernames must start with a letter or "_" and contain only letters, digits, "_" or "-".`,
      };
    }
  } else {
    if (!/^[A-Za-z0-9_-]+$/.test(normalized)) {
      return {
        valid: false,
        normalized,
        osFamily: family,
        osLabel: label,
        code: 'invalid_format',
        reason: `${label} usernames may only contain letters, digits, "_" or "-".`,
      };
    }
  }

  return {
    valid: true,
    normalized,
    osFamily: family,
    osLabel: label,
  };
}
