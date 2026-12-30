import { describe, it, expect } from 'vitest';
import {
  validateAutoinstallUsername,
  isReservedUsernameForOs,
  WINDOWS_RESERVED_USERNAMES,
  UBUNTU_DEBIAN_RESERVED_USERNAMES,
  FEDORA_RHEL_RESERVED_USERNAMES,
} from '@/utils/autoinstallUsername';

describe('frontend autoinstallUsername validation', () => {
  it('blocks Windows built-in accounts, local groups, profile folders, and DOS devices (case-insensitive)', () => {
    for (const name of [
      'Administrator',
      'administrator',
      'Guest',
      'DefaultAccount',
      'WDAGUtilityAccount',
      'defaultuser0',
      'Administrators',
      'Users',
      'System',
      'LocalService',
      'NetworkService',
      'Public',
      'Default',
      'CON',
      'NUL',
      'COM1',
      'LPT1',
    ]) {
      const res = validateAutoinstallUsername(name, 'WINDOWS11');
      expect(res.valid, `expected "${name}" to be invalid on Windows`).toBe(false);
      expect(res.code).toBe('reserved');
      expect(res.reason).toContain('Windows');
    }

    expect(validateAutoinstallUsername('sofia', 'WINDOWS11').valid).toBe(true);
    expect(validateAutoinstallUsername('admin', 'WINDOWS11').valid).toBe(true);
  });

  it('blocks Ubuntu/Debian Subiquity & system reserved accounts and enforces lowercase format', () => {
    for (const name of [
      'root',
      'Root',
      'admin',
      'ADMIN',
      'daemon',
      'www-data',
      'nobody',
      'sudo',
      'gdm',
      'sshd',
      'x11',
      'X11',
      'systemd-resolve',
      'polkitd',
    ]) {
      const res = validateAutoinstallUsername(name, 'UBUNTU');
      expect(res.valid, `expected "${name}" to be invalid on Ubuntu`).toBe(false);
      expect(res.code).toBe('reserved');
      expect(res.reason).toContain('Ubuntu');
    }

    expect(validateAutoinstallUsername('Sofia', 'UBUNTU').code).toBe('invalid_format');
    expect(validateAutoinstallUsername('-alice', 'UBUNTU').code).toBe('invalid_format');
    expect(validateAutoinstallUsername('sofia', 'UBUNTU').valid).toBe(true);
    expect(validateAutoinstallUsername('ubuntu', 'UBUNTU').valid).toBe(true);
  });

  it('blocks Fedora/RHEL Anaconda & Workstation reserved accounts', () => {
    for (const name of [
      'root',
      'admin',
      'bin',
      'daemon',
      'home',
      'system',
      'etc',
      'usr',
      'wheel',
      'gdm',
      'polkitd',
      'chrony',
      'x11',
      'X11',
      'liveuser',
    ]) {
      const res = validateAutoinstallUsername(name, 'FEDORA');
      expect(res.valid, `expected "${name}" to be invalid on Fedora`).toBe(false);
      expect(res.code).toBe('reserved');
      expect(res.reason).toContain('Fedora');
    }

    expect(validateAutoinstallUsername('sofia', 'FEDORA').valid).toBe(true);
    expect(validateAutoinstallUsername('ops', 'FEDORA').valid).toBe(true);
  });

  it('handles length limits, empty values, and OS-specific differentiation', () => {
    expect(validateAutoinstallUsername('', 'WINDOWS11').code).toBe('empty');
    expect(validateAutoinstallUsername('a'.repeat(21), 'WINDOWS11').code).toBe('too_long');
    expect(validateAutoinstallUsername('a'.repeat(21), 'UBUNTU').valid).toBe(true);
    expect(validateAutoinstallUsername('a'.repeat(33), 'UBUNTU').code).toBe('too_long');

    expect(isReservedUsernameForOs('administrator', 'WINDOWS11')).toBe(true);
    expect(isReservedUsernameForOs('administrator', 'UBUNTU')).toBe(false);
    expect(isReservedUsernameForOs('admin', 'UBUNTU')).toBe(true);
    expect(isReservedUsernameForOs('admin', 'WINDOWS11')).toBe(false);

    expect(WINDOWS_RESERVED_USERNAMES.size).toBeGreaterThan(40);
    expect(UBUNTU_DEBIAN_RESERVED_USERNAMES.size).toBeGreaterThan(100);
    expect(FEDORA_RHEL_RESERVED_USERNAMES.size).toBeGreaterThan(100);
  });
});
