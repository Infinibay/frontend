import {
  Code2,
  Database,
  Globe,
  Lock,
  Monitor,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Unlock,
} from 'lucide-react';

export const POLICY_CONFIG = {
  BLOCK_ALL: {
    label: 'Block by default',
    tone: 'danger',
    icon: ShieldCheck,
    tagline:
      'Blocks every incoming and outgoing connection unless a rule explicitly allows it.',
    recommended: true,
    configs: [
      {
        id: 'allow_outbound',
        header: 'Standard Protection (allow internet)',
        description:
          'Blocks unexpected incoming connections while letting desktops reach the internet freely.',
        icon: ShieldCheck,
      },
      {
        id: 'allow_internet',
        header: 'Strict (Web & DNS only)',
        description:
          'Only allows encrypted web browsing (HTTPS/HTTP) and DNS lookups. Needed for OS updates.',
        icon: Lock,
      },
      {
        id: 'block_all',
        header: 'Locked Down (block everything)',
        description:
          'No traffic allowed at all unless you add a rule. May prevent automatic OS installation.',
        icon: Lock,
        risky: true,
      },
    ],
  },
  ALLOW_ALL: {
    label: 'Allow by default',
    tone: 'success',
    icon: ShieldOff,
    tagline: 'Allows every connection unless a rule explicitly blocks it.',
    configs: [
      {
        id: 'none',
        header: 'Open (no extra blocks)',
        description:
          'All incoming and outgoing traffic is allowed. Use only for trusted dev or lab networks.',
        icon: Unlock,
        risky: true,
      },
      {
        id: 'block_ssh',
        header: 'Block SSH & FTP (ports 22, 21)',
        description: 'Blocks incoming remote terminal and legacy file transfer.',
        icon: Lock,
      },
      {
        id: 'block_smb',
        header: 'Block Windows File Sharing (port 445)',
        description: 'Blocks incoming SMB file sharing connections.',
        icon: Lock,
      },
      {
        id: 'block_databases',
        header: 'Block database ports',
        description: 'Blocks incoming MySQL, PostgreSQL, and MongoDB connections.',
        icon: Lock,
      },
    ],
  },
};

export const QUICK_MODES = [
  {
    id: 'strict',
    policy: 'BLOCK_ALL',
    config: 'allow_internet',
    label: 'Strict',
    title: 'Strict',
    description: 'Web (80/443) & DNS only. Blocks all other traffic.',
    risky: false,
  },
  {
    id: 'standard',
    policy: 'BLOCK_ALL',
    config: 'allow_outbound',
    label: 'Standard',
    title: 'Standard Protection',
    description: 'Incoming blocked by default, outgoing allowed.',
    risky: false,
  },
  {
    id: 'open',
    policy: 'ALLOW_ALL',
    config: 'none',
    label: 'Open',
    title: 'Open',
    description: 'All incoming and outgoing traffic allowed.',
    risky: true,
  },
];

export const PROFILE_META = {
  'desktop-basic': {
    icon: Monitor,
    summary: 'Web browsing (HTTP/HTTPS), DNS, file sharing & Remote Desktop.',
  },
  'desktop-secure': {
    icon: ShieldCheck,
    summary: 'HTTPS, DNS & Remote Desktop only; blocks insecure HTTP & file sharing.',
  },
  development: {
    icon: Code2,
    summary: 'Dev ports (8000–9000), Node debug (9229), SSH & common databases.',
  },
  'web-server-secure': {
    icon: Lock,
    summary: 'Encrypted HTTPS (443) & SSH (22) only; blocks unencrypted HTTP (80).',
  },
  'web-server': {
    icon: Globe,
    summary: 'HTTP (80), HTTPS (443) & SSH (22); blocks direct database access.',
  },
  'database-server': {
    icon: Database,
    summary: 'MySQL, PostgreSQL, MongoDB, Redis & SSH; blocks web ports.',
  },
};

export const FRIENDLY_PORTS = {
  '21': '21 (FTP)',
  '22': '22 (SSH)',
  '25': '25 (SMTP)',
  '53': '53 (DNS)',
  '80': '80 (HTTP)',
  '110': '110 (POP3)',
  '123': '123 (NTP)',
  '143': '143 (IMAP)',
  '443': '443 (HTTPS)',
  '445': '445 (SMB)',
  '2049': '2049 (NFS)',
  '3306': '3306 (MySQL)',
  '3389': '3389 (RDP)',
  '5432': '5432 (PostgreSQL)',
  '6379': '6379 (Redis)',
  '27017': '27017 (MongoDB)',
};

export const SENSITIVE_INCOMING_PORTS = new Set([21, 22, 445, 3306, 3389, 5432, 6379, 27017]);

export const getDefaultConfigFor = (policy) =>
  policy === 'BLOCK_ALL' ? 'allow_outbound' : 'none';

export const normalizeDirection = (dir) => {
  const d = String(dir || '').toUpperCase();
  if (d === 'IN' || d === 'INGRESS' || d === 'INBOUND') return 'IN';
  if (d === 'OUT' || d === 'EGRESS' || d === 'OUTBOUND') return 'OUT';
  return 'INOUT';
};

export const isSystemRule = (rule) =>
  Boolean(rule?.isSystemGenerated) || /\(System\)\s*$/i.test(String(rule?.name || ''));

export const cleanRuleName = (name) =>
  String(name || '')
    .replace(/\s*\(System\)\s*$/i, '')
    .trim() || '—';

export const formatFriendlyPort = (portVal) => {
  const p = String(portVal ?? '').trim();
  if (
    !p ||
    p === '—' ||
    p === '-' ||
    p === '*' ||
    p.toLowerCase() === 'any' ||
    p.toLowerCase() === 'all'
  ) {
    return 'All ports';
  }
  return FRIENDLY_PORTS[p] || p;
};

export const parseCidr = (raw) => {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed === '0.0.0.0/0' || trimmed.toLowerCase() === 'anywhere') {
    return { ip: null, mask: null, valid: true };
  }
  const parts = trimmed.split('/');
  if (parts.length > 2) return { ip: null, mask: null, valid: false };
  const ip = parts[0].trim();
  const maskStr = parts[1]?.trim();

  const ipv4Rx = /^(\d{1,3}\.){3}\d{1,3}$/;
  const isV4 =
    ipv4Rx.test(ip) && ip.split('.').every((oct) => Number(oct) >= 0 && Number(oct) <= 255);
  const isV6 = !isV4 && ip.includes(':') && /^[0-9a-fA-F:]+$/.test(ip);
  if (!isV4 && !isV6) return { ip: null, mask: null, valid: false };

  if (maskStr !== undefined && maskStr !== '') {
    if (!/^\d{1,3}$/.test(maskStr)) return { ip: null, mask: null, valid: false };
    const m = Number(maskStr);
    const max = isV4 ? 32 : 128;
    if (m < 0 || m > max) return { ip: null, mask: null, valid: false };
    return { ip, mask: String(m), valid: true };
  }
  return { ip, mask: isV4 ? '32' : '128', valid: true };
};

export const formatCidr = (ip, mask) => {
  const addr = String(ip || '').trim();
  if (!addr || addr === '0.0.0.0' && (!mask || String(mask) === '0')) return 'Anywhere';
  if (mask !== null && mask !== undefined && String(mask).trim() !== '') {
    return `${addr}/${mask}`;
  }
  return addr;
};

export const getPostureSummary = (policyKey, policyCfgId) => {
  if (policyKey === 'ALLOW_ALL') {
    if (policyCfgId === 'none') {
      return {
        status: 'Open',
        badgeTone: 'warning',
        icon: ShieldOff,
        shortSummary: 'All incoming and outgoing traffic is allowed by default.',
        isOpenRisky: true,
      };
    }
    return {
      status: 'Open',
      badgeTone: 'warning',
      icon: ShieldAlert,
      shortSummary: 'Most traffic allowed by default, with starter blocks on high-risk ports.',
      isOpenRisky: true,
    };
  }
  if (policyCfgId === 'block_all') {
    return {
      status: 'Locked Down',
      badgeTone: 'purple',
      icon: Lock,
      shortSummary: 'All incoming and outgoing traffic is blocked unless explicitly allowed.',
      isOpenRisky: false,
    };
  }
  if (policyCfgId === 'allow_internet') {
    return {
      status: 'Protected',
      badgeTone: 'success',
      icon: ShieldCheck,
      shortSummary: 'Incoming blocked; outgoing limited to Web (80/443) & DNS.',
      isOpenRisky: false,
    };
  }
  return {
    status: 'Protected',
    badgeTone: 'success',
    icon: ShieldCheck,
    shortSummary: 'Incoming blocked by default, outgoing allowed.',
    isOpenRisky: false,
  };
};

export const getLaneDefaults = (policyKey, policyCfgId) => {
  if (policyKey === 'ALLOW_ALL') {
    return {
      incomingAllowed: true,
      outgoingAllowed: true,
      incomingLabel: 'Allowed by default',
      outgoingLabel: 'Allowed by default',
    };
  }
  if (policyCfgId === 'allow_outbound') {
    return {
      incomingAllowed: false,
      outgoingAllowed: true,
      incomingLabel: 'Blocked by default',
      outgoingLabel: 'Allowed by default',
    };
  }
  if (policyCfgId === 'allow_internet') {
    return {
      incomingAllowed: false,
      outgoingAllowed: false,
      incomingLabel: 'Blocked by default',
      outgoingLabel: 'Web & DNS only',
    };
  }
  return {
    incomingAllowed: false,
    outgoingAllowed: false,
    incomingLabel: 'Blocked by default',
    outgoingLabel: 'Blocked by default',
  };
};

export const shapeRules = (rules = []) =>
  rules.map((r, i) => {
    const directionNorm = normalizeDirection(r.direction);
    const port = r.dstPortStart
      ? r.dstPortEnd && r.dstPortEnd !== r.dstPortStart
        ? `${r.dstPortStart}–${r.dstPortEnd}`
        : String(r.dstPortStart)
      : '—';
    const srcCidr = formatCidr(r.srcIpAddr, r.srcIpMask);
    const dstCidr = formatCidr(r.dstIpAddr, r.dstIpMask);
    const proto = String(r.protocol || 'all').toLowerCase();
    return {
      id: r.id || `row-${i}`,
      raw: r,
      name: r.name,
      displayName: cleanRuleName(r.name),
      isSystem: isSystemRule(r),
      direction: r.direction,
      directionNorm,
      protocol: proto,
      port,
      dstPortStart: r.dstPortStart ?? null,
      dstPortEnd: r.dstPortEnd ?? null,
      srcIpAddr: r.srcIpAddr ?? null,
      srcIpMask: r.srcIpMask ?? null,
      dstIpAddr: r.dstIpAddr ?? null,
      dstIpMask: r.dstIpMask ?? null,
      srcCidr,
      dstCidr,
      action: r.action,
      priority: r.priority ?? 500,
    };
  });

const directionCovers = (broad, narrow) => broad === 'INOUT' || broad === narrow;

const protocolCovers = (broad, narrow) =>
  !broad || broad === 'all' || broad === narrow;

const portsCover = (broad, narrow) => {
  if (!broad.dstPortStart) return true;
  if (!narrow.dstPortStart) return false;
  const bStart = broad.dstPortStart;
  const bEnd = broad.dstPortEnd || bStart;
  const nStart = narrow.dstPortStart;
  const nEnd = narrow.dstPortEnd || nStart;
  return bStart <= nStart && bEnd >= nEnd;
};

const ipCovers = (broadIp, narrowIp) => !broadIp || broadIp === narrowIp;

const isEstablishedSystemRule = (r) =>
  r.isSystem && /established/i.test(String(r.name || ''));

/**
 * Returns the first higher-priority (lower number) rule that completely shadows
 * `target` with the opposite action, or `null` if none.
 */
export const findShadowingRule = (target, sortedRules) => {
  if (!target || target.isSystem) return null;
  for (const candidate of sortedRules) {
    if (candidate.id === target.id) continue;
    if (candidate.priority >= target.priority) continue;
    if (candidate.action === target.action) continue;
    if (isEstablishedSystemRule(candidate)) continue;
    if (
      directionCovers(candidate.directionNorm, target.directionNorm) &&
      protocolCovers(candidate.protocol, target.protocol) &&
      portsCover(candidate, target) &&
      ipCovers(candidate.srcIpAddr, target.srcIpAddr) &&
      ipCovers(candidate.dstIpAddr, target.dstIpAddr)
    ) {
      return {
        byRule: candidate,
        suggestedPriority: Math.max(1, candidate.priority - 10),
      };
    }
  }
  return null;
};

/**
 * Computes a smart default priority so a new rule is not immediately bypassed
 * by a broader opposite-action rule (such as Allow All Outbound #100).
 */
export const computeSmartPriority = ({ action, direction, existingRules = [] }) => {
  const dirNorm = normalizeDirection(direction);
  const shaped = shapeRules(existingRules).sort((a, b) => a.priority - b.priority);
  const probe = {
    id: '__probe__',
    isSystem: false,
    action,
    directionNorm: dirNorm,
    protocol: 'tcp',
    dstPortStart: 1,
    dstPortEnd: 1,
    srcIpAddr: null,
    dstIpAddr: null,
    priority: 1001,
  };
  const shadow = findShadowingRule(probe, shaped);
  if (shadow) {
    return {
      priority: shadow.suggestedPriority,
      blocker: shadow.byRule,
      reason: `Auto-set to priority #${shadow.suggestedPriority} so it runs above ${shadow.byRule.displayName} (#${shadow.byRule.priority}).`,
    };
  }
  return {
    priority: 200,
    blocker: null,
    reason: 'Auto-set to priority #200 (evaluated before default policy).',
  };
};
