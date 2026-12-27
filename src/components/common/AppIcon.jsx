'use client';

import React, { useState } from 'react';
import {
  Archive,
  Box,
  Code2,
  Compass,
  Container,
  Database,
  FileText,
  Film,
  Flame,
  Gamepad2,
  GitBranch,
  Globe,
  Layers,
  MessageSquare,
  Package,
  Shield,
  Terminal,
  Wrench,
} from 'lucide-react';

const APP_VISUALS = {
  'app-vscode': {
    bg: 'bg-[#007ACC]/15',
    fg: 'text-[#38bdf8]',
    ring: 'border-[#007ACC]/30',
    render: (s) => <Code2 size={s} />,
  },
  'app-chrome': {
    bg: 'bg-[#4285F4]/15',
    fg: 'text-[#60a5fa]',
    ring: 'border-[#4285F4]/30',
    render: (s) => (
      <svg
        width={s}
        height={s}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="4" />
        <line x1="21.17" y1="8" x2="12" y2="8" />
        <line x1="3.95" y1="6.06" x2="8.54" y2="14" />
        <line x1="10.88" y1="21.94" x2="15.46" y2="14" />
      </svg>
    ),
  },
  'app-blender': {
    bg: 'bg-[#EA7600]/15',
    fg: 'text-[#fb923c]',
    ring: 'border-[#EA7600]/30',
    render: (s) => <Box size={s} />,
  },
  'app-davinci': {
    bg: 'bg-[#ec4899]/15',
    fg: 'text-[#f472b6]',
    ring: 'border-[#ec4899]/30',
    render: (s) => <Film size={s} />,
  },
  'app-docker': {
    bg: 'bg-[#0db7ed]/15',
    fg: 'text-[#38bdf8]',
    ring: 'border-[#0db7ed]/30',
    render: (s) => <Container size={s} />,
  },
  'app-steam': {
    bg: 'bg-[#6366f1]/15',
    fg: 'text-[#818cf8]',
    ring: 'border-[#6366f1]/30',
    render: (s) => <Gamepad2 size={s} />,
  },
  'app-figma': {
    bg: 'bg-[#a855f7]/15',
    fg: 'text-[#c084fc]',
    ring: 'border-[#a855f7]/30',
    render: (s) => <Layers size={s} />,
  },
  'app-libreoffice': {
    bg: 'bg-[#10b981]/15',
    fg: 'text-[#34d399]',
    ring: 'border-[#10b981]/30',
    render: (s) => <FileText size={s} />,
  },
  'app-slack': {
    bg: 'bg-[#e11d48]/15',
    fg: 'text-[#fb7185]',
    ring: 'border-[#e11d48]/30',
    render: (s) => <MessageSquare size={s} />,
  },
  'app-firefox': {
    bg: 'bg-[#f97316]/15',
    fg: 'text-[#fb923c]',
    ring: 'border-[#f97316]/30',
    render: (s) => <Flame size={s} />,
  },
  'app-git': {
    bg: 'bg-[#f05032]/15',
    fg: 'text-[#f87171]',
    ring: 'border-[#f05032]/30',
    render: (s) => <GitBranch size={s} />,
  },
  'app-7zip': {
    bg: 'bg-[#eab308]/15',
    fg: 'text-[#facc15]',
    ring: 'border-[#eab308]/30',
    render: (s) => <Archive size={s} />,
  },
};

const KEYWORD_MATCHERS = [
  { test: /vscode|visual\s*studio|cursor|jetbrains|intellij|pycharm|ide|code/i, visual: APP_VISUALS['app-vscode'] },
  { test: /chrome|chromium|edge|brave/i, visual: APP_VISUALS['app-chrome'] },
  { test: /firefox|zen\s*browser/i, visual: APP_VISUALS['app-firefox'] },
  { test: /blender|3d|cad|maya|unity|unreal/i, visual: APP_VISUALS['app-blender'] },
  { test: /davinci|premiere|vlc|obs|video|media|ffmpeg|audacity/i, visual: APP_VISUALS['app-davinci'] },
  { test: /docker|podman|kubernetes|container/i, visual: APP_VISUALS['app-docker'] },
  { test: /steam|game|gaming|proton/i, visual: APP_VISUALS['app-steam'] },
  { test: /figma|gimp|inkscape|photoshop|design|creative|krita/i, visual: APP_VISUALS['app-figma'] },
  { test: /libreoffice|office|word|excel|docs|productivity|notion|obsidian/i, visual: APP_VISUALS['app-libreoffice'] },
  { test: /slack|teams|discord|zoom|chat|communication|mail|thunderbird/i, visual: APP_VISUALS['app-slack'] },
  { test: /\bgit\b|github|gitlab/i, visual: APP_VISUALS['app-git'] },
  { test: /7-?zip|winrar|archive|zip|compress/i, visual: APP_VISUALS['app-7zip'] },
  {
    test: /browser|web/i,
    visual: {
      bg: 'bg-[#3b82f6]/15',
      fg: 'text-[#60a5fa]',
      ring: 'border-[#3b82f6]/30',
      render: (s) => <Globe size={s} />,
    },
  },
  {
    test: /terminal|shell|powershell|wsl|cli|ssh|dev|developer|development/i,
    visual: {
      bg: 'bg-[#0ea5e9]/15',
      fg: 'text-[#38bdf8]',
      ring: 'border-[#0ea5e9]/30',
      render: (s) => <Terminal size={s} />,
    },
  },
  {
    test: /security|vpn|wireguard|tailscale|antivirus|firewall|1password|bitwarden/i,
    visual: {
      bg: 'bg-[#10b981]/15',
      fg: 'text-[#34d399]',
      ring: 'border-[#10b981]/30',
      render: (s) => <Shield size={s} />,
    },
  },
  {
    test: /postgres|mysql|mongo|redis|sql|database|dbeaver|data/i,
    visual: {
      bg: 'bg-[#8b5cf6]/15',
      fg: 'text-[#a78bfa]',
      ring: 'border-[#8b5cf6]/30',
      render: (s) => <Database size={s} />,
    },
  },
  {
    test: /util|tool|system|driver|runtime/i,
    visual: {
      bg: 'bg-[#f59e0b]/15',
      fg: 'text-[#fbbf24]',
      ring: 'border-[#f59e0b]/30',
      render: (s) => <Wrench size={s} />,
    },
  },
];

function resolveVisual(appId, name, category) {
  if (appId && APP_VISUALS[appId]) return APP_VISUALS[appId];
  const haystack = `${appId || ''} ${name || ''} ${category || ''}`.trim();
  if (haystack) {
    const hit = KEYWORD_MATCHERS.find((m) => m.test.test(haystack));
    if (hit) return hit.visual;
  }
  return {
    bg: 'bg-accent/15',
    fg: 'text-accent',
    ring: 'border-accent/25',
    render: (s) => <Package size={s} />,
  };
}

/**
 * Colorful brand / category SVG icon for applications across App Store,
 * Blueprints, New Desktop Wizard, and Desktop Detail views.
 *
 * @param {object} props
 * @param {string} [props.appId] - App ID or slug (e.g. 'app-vscode', UUID, etc.)
 * @param {string} [props.name] - App display name used for icon matching
 * @param {string} [props.category] - App category fallback used for icon matching
 * @param {string} [props.iconUrl] - Optional custom image URL (falls back cleanly on error)
 * @param {'sm' | 'md' | 'lg'} [props.size='md']
 * @param {string} [props.className='']
 */
export function AppIcon({
  appId,
  name,
  category,
  iconUrl,
  size = 'md',
  className = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const visual = resolveVisual(appId, name, category);

  const dims =
    size === 'sm'
      ? { box: 'h-8 w-8 rounded-md', icon: 15, img: 18 }
      : size === 'lg'
        ? { box: 'h-11 w-11 rounded-lg', icon: 21, img: 26 }
        : { box: 'h-9 w-9 rounded-lg', icon: 17, img: 20 };

  if (iconUrl && !imgFailed) {
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 border border-border-subtle bg-surface-1 overflow-hidden ${dims.box} ${className}`}
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={iconUrl}
          alt=""
          width={dims.img}
          height={dims.img}
          className="object-contain"
          onError={() => setImgFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 border ${dims.box} ${visual.bg} ${visual.fg} ${visual.ring} ${className}`}
      aria-hidden="true"
    >
      {visual.render(dims.icon)}
    </span>
  );
}

export { Compass };
export default AppIcon;
