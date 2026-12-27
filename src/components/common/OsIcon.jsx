'use client';

import React from 'react';
import { Monitor } from 'lucide-react';

/**
 * Normalizes any prototype or backend OS string (e.g. 'windows11', 'WINDOWS_11',
 * 'Windows 11 Pro', 'ubuntu-24.04', 'FEDORA', etc.) into a canonical OS key.
 *
 * @param {string | null | undefined} os
 * @returns {'windows11' | 'windows10' | 'ubuntu' | 'fedora' | 'unknown'}
 */
export function normalizeOsKey(os) {
  if (!os || typeof os !== 'string') return 'unknown';
  const s = os.toLowerCase().replace(/[\s_-]+/g, '');
  if (s.includes('windows11') || s.includes('win11')) return 'windows11';
  if (s.includes('windows10') || s.includes('win10')) return 'windows10';
  if (s.includes('windows') || s === 'win') return 'windows11';
  if (s.includes('ubuntu')) return 'ubuntu';
  if (s.includes('fedora')) return 'fedora';
  return 'unknown';
}

/**
 * Crisp inline SVG OS icon supporting windows11, windows10, ubuntu, fedora
 * (and backend enum/label variants). Zero external CDN requests.
 *
 * @param {object} props
 * @param {string} props.os - OS key or display name ('windows11' | 'windows10' | 'ubuntu' | 'fedora' | backend enum)
 * @param {number} [props.size=20]
 * @param {string} [props.className='']
 */
export function OsIcon({ os, size = 20, className = '' }) {
  const key = normalizeOsKey(os);

  if (key === 'windows11' || key === 'windows10') {
    const fill = key === 'windows11' ? '#38bdf8' : '#0ea5e9';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        role="img"
        aria-label={key === 'windows11' ? 'Windows 11' : 'Windows 10'}
        className={`inline-block shrink-0 ${className}`}
      >
        <rect x="2.5" y="2.5" width="8.7" height="8.7" rx="1.6" fill={fill} />
        <rect x="12.8" y="2.5" width="8.7" height="8.7" rx="1.6" fill={fill} fillOpacity="0.9" />
        <rect x="2.5" y="12.8" width="8.7" height="8.7" rx="1.6" fill={fill} fillOpacity="0.85" />
        <rect x="12.8" y="12.8" width="8.7" height="8.7" rx="1.6" fill={fill} fillOpacity="0.72" />
      </svg>
    );
  }

  if (key === 'ubuntu') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        role="img"
        aria-label="Ubuntu Linux"
        className={`inline-block shrink-0 ${className}`}
      >
        <circle cx="12" cy="12" r="10" fill="#E95420" />
        <circle cx="12" cy="12" r="4.6" stroke="#ffffff" strokeWidth="1.9" />
        <circle cx="12" cy="5.5" r="1.5" fill="#ffffff" />
        <circle cx="6.4" cy="15.2" r="1.5" fill="#ffffff" />
        <circle cx="17.6" cy="15.2" r="1.5" fill="#ffffff" />
      </svg>
    );
  }

  if (key === 'fedora') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        role="img"
        aria-label="Fedora Linux"
        className={`inline-block shrink-0 ${className}`}
      >
        <circle cx="12" cy="12" r="10" fill="#3c6eb4" />
        <path
          d="M14.8 7.5a2.4 2.4 0 0 0-2.4 2.4v4.3a2.4 2.4 0 1 1-2.4-2.4h4.2"
          stroke="#ffffff"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="15" cy="9.9" r="1.1" fill="#ffffff" />
      </svg>
    );
  }

  return (
    <Monitor
      size={size}
      aria-label={os || 'Desktop OS'}
      className={`inline-block shrink-0 text-fg-muted ${className}`}
    />
  );
}

export default OsIcon;
