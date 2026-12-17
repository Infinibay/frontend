'use client';

import { useState } from 'react';
import { Monitor } from 'lucide-react';

/**
 * OsBadge — given a free-form OS/template string, returns a branded chip:
 * tiny logo (simple-icons CDN) + short name, colored to match the OS.
 *
 * Only the icon carries the brand color. The label uses the semantic `text-fg`
 * token and the background a subtle brand-tinted wash, so the chip stays legible
 * on BOTH the light and dark themes — the previous per-OS pastel text colors
 * (e.g. text-[rgb(120_180_240)]) were tuned for dark surfaces and washed out
 * to near-invisible on the light theme.
 *
 * Icons are fetched from the simple-icons CDN. On an air-gapped / offline
 * on-prem install (or if a CSP blocks the CDN) the <img> fails; we degrade
 * to a neutral local Monitor glyph instead of a broken-image box.
 */

const OS_MAP = [
  { match: /windows|\bwin\b|win10|win11|microsoft/i, slug: 'windows11', label: 'Windows', tintBg: 'bg-[rgb(0_120_214_/_0.10)]', color: '5EB5FF', inline: 'windows' },
  { match: /ubuntu/i,          slug: 'ubuntu',        label: 'Ubuntu',      tintBg: 'bg-[rgb(233_84_32_/_0.10)]', color: 'E95420', inline: 'ubuntu' },
  { match: /debian/i,          slug: 'debian',        label: 'Debian',      tintBg: 'bg-[rgb(168_29_51_/_0.10)]', color: 'DC7B8A' },
  { match: /fedora/i,          slug: 'fedora',        label: 'Fedora',      tintBg: 'bg-[rgb(81_162_218_/_0.10)]', color: '78B4E6', inline: 'fedora' },
  { match: /centos/i,          slug: 'centos',        label: 'CentOS',      tintBg: 'bg-[rgb(62_115_167_/_0.10)]', color: '82AADB' },
  { match: /rhel|red\s?hat/i,  slug: 'redhat',        label: 'RHEL',        tintBg: 'bg-[rgb(238_0_0_/_0.10)]',   color: 'F08282' },
  { match: /arch/i,            slug: 'archlinux',     label: 'Arch',        tintBg: 'bg-[rgb(23_147_209_/_0.10)]', color: '64B4DC' },
  { match: /alpine/i,          slug: 'alpinelinux',   label: 'Alpine',      tintBg: 'bg-[rgb(13_89_127_/_0.10)]', color: '82B4DC' },
  { match: /macos|osx|darwin|apple|mac\s?os/i, slug: 'apple', label: 'macOS', tintBg: 'bg-fg-muted/10', color: '888888' },
  { match: /freebsd|bsd/i,     slug: 'freebsd',       label: 'FreeBSD',     tintBg: 'bg-[rgb(171_43_40_/_0.10)]', color: 'DC8C8C' },
  { match: /linux|gnu/i,       slug: 'linux',         label: 'Linux',       tintBg: 'bg-[rgb(252_198_36_/_0.08)]', color: 'E6C364' },
];

function matchOs(os) {
  if (!os || typeof os !== 'string') return null;
  return OS_MAP.find((m) => m.match.test(os));
}

/**
 * simple-icons CDN no longer hosts Microsoft-trademarked logos (Windows
 * returns 404). For Windows we render an inline SVG instead.
 */
function InlineOsIcon({ hit, size }) {
  const [failed, setFailed] = useState(false);

  if (hit.inline === 'windows') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={`#${hit.color}`}
        aria-hidden="true"
        style={{ display: 'block' }}
      >
        <path d="M3 5.7l8-1.1v7.4H3V5.7zm0 12.6l8 1.1v-7.4H3v6.3zm9 1.2l9 1.2v-8.5h-9v7.3zm0-15.7v7.7h9V2.5l-9 1.3z" />
      </svg>
    );
  }

  if (hit.inline === 'ubuntu') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={`#${hit.color}`}
        aria-hidden="true"
        style={{ display: 'block' }}
      >
        <circle cx="12" cy="12" r="10" fill="none" stroke={`#${hit.color}`} strokeWidth="2.2" />
        <circle cx="12" cy="5.2" r="2" />
        <circle cx="6.2" cy="15.4" r="2" />
        <circle cx="17.8" cy="15.4" r="2" />
        <circle cx="12" cy="12" r="3.4" fill="none" stroke={`#${hit.color}`} strokeWidth="1.8" />
      </svg>
    );
  }

  if (hit.inline === 'fedora') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={`#${hit.color}`}
        strokeWidth="2.2"
        strokeLinecap="round"
        aria-hidden="true"
        style={{ display: 'block' }}
      >
        <circle cx="12" cy="12" r="9.5" />
        <path d="M14.5 7.5a2.5 2.5 0 0 0-2.5 2.5v4a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1 2.5-2.5H15" />
      </svg>
    );
  }

  // CDN unreachable (offline / air-gapped on-prem / CSP) → neutral local glyph.
  if (failed) {
    return <Monitor size={size} aria-hidden="true" style={{ display: 'block' }} />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://cdn.simpleicons.org/${hit.slug}/${hit.color}`}
      alt=""
      width={size}
      height={size}
      style={{ display: 'block' }}
      onError={() => setFailed(true)}
    />
  );
}

/** Named label (uses map's default) */
export function OsBadge({ os, size = 14, className = '' }) {
  const hit = matchOs(os);
  if (!hit) {
    return (
      <span
        className={[
          'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md',
          'text-xs text-fg-muted bg-fg-muted/10 whitespace-nowrap',
          className,
        ].join(' ')}
      >
        {os || '—'}
      </span>
    );
  }
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md',
        'text-xs text-fg whitespace-nowrap',
        hit.tintBg,
        className,
      ].join(' ')}
    >
      <InlineOsIcon hit={hit} size={size} />
      <span>{hit.label}</span>
    </span>
  );
}

/** Icon only (for dense columns where text doesn't fit) */
export function OsIcon({ os, size = 14 }) {
  const hit = matchOs(os);
  if (!hit) return null;
  return <InlineOsIcon hit={hit} size={size} />;
}
