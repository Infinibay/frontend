'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Check,
  Code2,
  Database,
  Globe,
  Lock,
  Monitor,
  Pencil,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Unlock,
  Zap,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  Drawer,
  EmptyState,
  LoadingOverlay,
  Page,
  ResponsiveStack,
  SegmentedControl,
  Skeleton,
  StatusDot,
  Switch,
} from '@infinibay/harbor';

import { createDebugger } from '@/utils/debug';
import { ENTITY_TYPES } from '@/config/firewallEntityConfig';
import { useFirewallData } from '@/hooks/useFirewallData';
import {
  FIREWALL_TEMPLATES,
  expandTemplateToRules,
  getFirewallTemplate,
} from '@/config/firewallTemplates';
import { useUpdateDepartmentFirewallPolicyMutation } from '@/gql/hooks';
import { fetchDepartmentByName } from '@/state/slices/departments';
import CreateDepartmentFirewallRuleDialog from './security/CreateDepartmentFirewallRuleDialog';

const debug = createDebugger('frontend:components:department-security-tab');

const POLICY_CONFIG = {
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

const QUICK_MODES = [
  {
    id: 'standard',
    policy: 'BLOCK_ALL',
    config: 'allow_outbound',
    title: 'Standard Protection',
    badge: 'Recommended',
    description: 'Block incoming connections, allow internet access.',
    icon: ShieldCheck,
    risky: false,
  },
  {
    id: 'strict',
    policy: 'BLOCK_ALL',
    config: 'allow_internet',
    title: 'Strict',
    badge: null,
    description: 'Web (80/443) & DNS only. Blocks all other traffic.',
    icon: Lock,
    risky: false,
  },
  {
    id: 'open',
    policy: 'ALLOW_ALL',
    config: 'none',
    title: 'Open',
    badge: 'Lab / Dev',
    description: 'Allow all incoming and outgoing traffic.',
    icon: Unlock,
    risky: true,
  },
];

const PROFILE_META = {
  'database-server': {
    icon: Database,
    tone: 'bg-sky-500/10 text-sky-400',
    summary: 'Opens MySQL (3306), PostgreSQL (5432), MongoDB, Redis & SSH; blocks web ports.',
  },
  'desktop-basic': {
    icon: Monitor,
    tone: 'bg-emerald-500/10 text-emerald-400',
    summary: 'Opens web browsing (HTTP/HTTPS), DNS, file sharing & Remote Desktop (3389).',
  },
  'desktop-secure': {
    icon: ShieldCheck,
    tone: 'bg-indigo-500/10 text-indigo-400',
    summary: 'HTTPS, DNS & Remote Desktop (3389) only; blocks insecure HTTP & file sharing.',
  },
  development: {
    icon: Code2,
    tone: 'bg-amber-500/10 text-amber-400',
    summary: 'Opens dev ports (8000–9000), Node debug (9229), SSH & common databases.',
  },
  'web-server': {
    icon: Globe,
    tone: 'bg-cyan-500/10 text-cyan-400',
    summary: 'Opens HTTP (80), HTTPS (443) & SSH (22); blocks direct database access.',
  },
  'web-server-secure': {
    icon: Lock,
    tone: 'bg-purple-500/10 text-purple-400',
    summary: 'Encrypted HTTPS (443) & SSH (22) only; blocks unencrypted HTTP (80).',
  },
};

const FRIENDLY_PORTS = {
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

const getDefaultConfigFor = (policy) =>
  policy === 'BLOCK_ALL' ? 'allow_outbound' : 'none';

const isSystemRule = (rule) =>
  Boolean(rule?.isSystemGenerated) || /\(System\)\s*$/i.test(String(rule?.name || ''));

const cleanRuleName = (name) =>
  String(name || '')
    .replace(/\s*\(System\)\s*$/i, '')
    .trim() || '—';

const formatFriendlyPort = (portVal) => {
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

const getPostureSummary = (policyKey, policyCfgId) => {
  if (policyKey === 'ALLOW_ALL') {
    if (policyCfgId === 'none') {
      return {
        status: 'Open',
        badgeTone: 'warning',
        icon: ShieldOff,
        iconTone: 'amber',
        summary:
          'All incoming and outgoing connections are allowed unless a rule below blocks them. Recommended only for trusted development or lab networks.',
      };
    }
    return {
      status: 'Open',
      badgeTone: 'warning',
      icon: ShieldAlert,
      iconTone: 'amber',
      summary:
        'Most connections are allowed by default, with starter blocks on selected high-risk services. Add rules below to restrict more ports.',
    };
  }

  if (policyCfgId === 'block_all') {
    return {
      status: 'Locked Down',
      badgeTone: 'purple',
      icon: Lock,
      iconTone: 'purple',
      summary:
        'Every incoming and outgoing connection is blocked unless explicitly allowed by a rule below. Ideal for air-gapped or strictly isolated desktops.',
    };
  }

  if (policyCfgId === 'allow_internet') {
    return {
      status: 'Protected',
      badgeTone: 'success',
      icon: ShieldCheck,
      iconTone: 'green',
      summary:
        'Incoming connections are blocked by default. Desktops can only reach websites (HTTP/HTTPS) and DNS unless you add more rules below.',
    };
  }

  return {
    status: 'Protected',
    badgeTone: 'success',
    icon: ShieldCheck,
    iconTone: 'green',
    summary:
      'Unexpected incoming connections are blocked by default, while desktops can browse the internet freely. Add rules below to open specific services.',
  };
};

const shapeRules = (rules = []) =>
  rules.map((r, i) => ({
    id: r.id || `row-${i}`,
    raw: r,
    name: r.name,
    displayName: cleanRuleName(r.name),
    isSystem: isSystemRule(r),
    direction: r.direction,
    protocol: r.protocol,
    port: r.dstPortStart
      ? r.dstPortEnd && r.dstPortEnd !== r.dstPortStart
        ? `${r.dstPortStart}–${r.dstPortEnd}`
        : String(r.dstPortStart)
      : '—',
    action: r.action,
    priority: r.priority ?? 500,
  }));

function PolicyEditor({ open, onClose, department, onSaved }) {
  const current = department?.firewallPolicy || 'BLOCK_ALL';
  const currentConfig =
    department?.firewallDefaultConfig || getDefaultConfigFor(current);

  const [policy, setPolicy] = useState(current);
  const [config, setConfig] = useState(currentConfig);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setPolicy(current);
      setConfig(currentConfig);
    }
  }, [open, current, currentConfig]);

  const [updatePolicy, { loading }] =
    useUpdateDepartmentFirewallPolicyMutation();
  const policyInfo = POLICY_CONFIG[policy];
  const configInfo = policyInfo.configs.find((c) => c.id === config);
  const risky = !!configInfo?.risky;
  const hasChanges = policy !== current || config !== currentConfig;

  const handlePolicyChange = (next) => {
    setPolicy(next);
    setConfig(getDefaultConfigFor(next));
  };

  const handleSave = async () => {
    if (!hasChanges) {
      onClose?.();
      return;
    }
    setConfirmOpen(false);
    try {
      await updatePolicy({
        variables: {
          departmentId: department.id,
          input: { firewallPolicy: policy, firewallDefaultConfig: config },
        },
      });
      toast.success('Firewall policy updated · network is applying changes');
      onSaved?.();
      onClose?.();
    } catch (err) {
      toast.error(`Could not update policy: ${err.message}`);
    }
  };

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        side="right"
        size="min(520px, 100vw)"
        title={
          <ResponsiveStack direction="row" gap={2} align="center">
            <Shield size={14} />
            <span>Fine-tune firewall policy</span>
          </ResponsiveStack>
        }
        footer={
          <ResponsiveStack direction="row" gap={2} justify="end">
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => (risky ? setConfirmOpen(true) : handleSave())}
              loading={loading}
              disabled={loading || !hasChanges}
            >
              {hasChanges ? 'Apply policy' : 'No changes'}
            </Button>
          </ResponsiveStack>
        }
      >
        <ResponsiveStack direction="col" gap={5}>
          <span className="text-sm text-fg-muted">
            Your default policy decides what happens to network traffic that does
            not match any rule in your table. Custom rules always take priority.
          </span>

          <ResponsiveStack direction="col" gap={2}>
            <span className="text-xs font-medium text-fg-muted">Base policy</span>
            <SegmentedControl
              items={[
                {
                  value: 'BLOCK_ALL',
                  label: (
                    <ResponsiveStack direction="row" gap={1} align="center">
                      <ShieldCheck size={12} />
                      <span>Block by default</span>
                    </ResponsiveStack>
                  ),
                },
                {
                  value: 'ALLOW_ALL',
                  label: (
                    <ResponsiveStack direction="row" gap={1} align="center">
                      <ShieldOff size={12} />
                      <span>Allow by default</span>
                    </ResponsiveStack>
                  ),
                },
              ]}
              value={policy}
              onChange={handlePolicyChange}
            />

            <span className="text-xs text-fg-muted">{policyInfo.tagline}</span>
            {policyInfo.recommended ? (
              <div>
                <Badge tone="info">Recommended</Badge>
              </div>
            ) : null}
          </ResponsiveStack>

          <ResponsiveStack direction="col" gap={2}>
            <span className="text-xs font-medium text-fg-muted">
              Default behaviour
            </span>
            <ResponsiveStack direction="col" gap={2}>
              {policyInfo.configs.map((c) => {
                const Icon = c.icon;
                const active = c.id === config;
                return (
                  <Card
                    key={c.id}
                    variant="default"
                    spotlight={false}
                    glow={false}
                    interactive
                    selected={active}
                    leadingIcon={<Icon size={16} />}
                    leadingIconTone={c.risky ? 'amber' : 'sky'}
                    title={
                      <ResponsiveStack direction="row" gap={2} align="center">
                        <span>{c.header}</span>
                        {c.risky ? <Badge tone="warning">Caution</Badge> : null}
                        {active ? <Check size={12} /> : null}
                      </ResponsiveStack>
                    }
                    description={c.description}
                    onClick={() => setConfig(c.id)}
                  />
                );
              })}
            </ResponsiveStack>
          </ResponsiveStack>

          {risky ? (
            <Alert
              tone="warning"
              icon={<AlertTriangle size={14} />}
              title="Double-check this setting"
            >
              {policy === 'ALLOW_ALL'
                ? 'This option leaves desktops open to incoming connections. Only use it on trusted development or lab networks.'
                : 'Blocking everything prevents desktops from reaching the internet and may interrupt OS installations.'}
            </Alert>
          ) : null}
        </ResponsiveStack>
      </Drawer>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        size="sm"
      >
        <DialogTitle>Apply this policy?</DialogTitle>
        <DialogDescription>
          {policy === 'ALLOW_ALL'
            ? 'This leaves the department network broadly open to incoming traffic. Confirm to continue.'
            : 'This blocks all traffic in and out of desktops until you add allow rules. Confirm to continue.'}
        </DialogDescription>
        <DialogBody>
          <Alert tone="warning" size="sm" icon={<AlertTriangle size={12} />}>
            The department network will restart immediately. Active connections
            may briefly disconnect.
          </Alert>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleSave}>
            Apply anyway
          </Button>
        </DialogButtons>
      </Dialog>
    </>
  );
}

const DepartmentSecurityTab = ({ department }) => {
  const dispatch = useDispatch();
  const departmentId = department?.id;
  const [applyingId, setApplyingId] = useState(null);
  const [applyingModeId, setApplyingModeId] = useState(null);
  const [pendingRiskyMode, setPendingRiskyMode] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [showSystemRules, setShowSystemRules] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteProgress, setDeleteProgress] = useState({ done: 0, total: 0 });
  const [rowDelete, setRowDelete] = useState(null);
  const [isRowDeleting, setIsRowDeleting] = useState(false);

  const [updatePolicy] = useUpdateDepartmentFirewallPolicyMutation();

  const {
    rules = [],
    loading,
    error,
    createRule,
    deleteRule,
    refetch,
  } = useFirewallData({
    entityType: ENTITY_TYPES.DEPARTMENT,
    entityId: departmentId,
  });

  const policyKey = department?.firewallPolicy || 'BLOCK_ALL';
  const policyCfgId =
    department?.firewallDefaultConfig || getDefaultConfigFor(policyKey);
  const posture = getPostureSummary(policyKey, policyCfgId);
  const PostureIcon = posture.icon;

  // After a policy change the mutation returns the updated department, but the
  // header card reads it from the Redux store, so refetch both the firewall
  // rules and the department itself to keep the displayed policy in sync.
  const departmentName = department?.name;
  const handlePolicySaved = useCallback(() => {
    refetch();
    if (departmentName) {
      dispatch(fetchDepartmentByName(departmentName));
    }
  }, [dispatch, departmentName, refetch]);

  const applyQuickMode = async (mode) => {
    if (!departmentId || applyingModeId) return;
    setPendingRiskyMode(null);
    setApplyingModeId(mode.id);
    try {
      await updatePolicy({
        variables: {
          departmentId,
          input: {
            firewallPolicy: mode.policy,
            firewallDefaultConfig: mode.config,
          },
        },
      });
      toast.success(`Switched to ${mode.title} mode`);
      handlePolicySaved();
    } catch (err) {
      toast.error(`Could not switch protection mode: ${err.message}`);
    } finally {
      setApplyingModeId(null);
    }
  };

  const handleQuickModeClick = (mode) => {
    const isActive = policyKey === mode.policy && policyCfgId === mode.config;
    if (isActive || applyingModeId) return;
    if (mode.risky) {
      setPendingRiskyMode(mode);
      return;
    }
    applyQuickMode(mode);
  };

  const applyTemplate = async (templateId) => {
    setApplyingId(templateId);
    try {
      const template = getFirewallTemplate(templateId);
      if (!template) throw new Error(`Template ${templateId} not found`);
      const templateRules = expandTemplateToRules(template);
      for (const rule of templateRules) {
        await createRule({
          variables: {
            departmentId,
            input: {
              action: rule.action,
              description:
                rule.description || `From template: ${template.displayName}`,
              direction: rule.direction,
              dstIpAddr: rule.dstIpAddr || null,
              dstIpMask: rule.dstIpMask || null,
              dstPortEnd: rule.dstPortEnd || null,
              dstPortStart: rule.dstPortStart || null,
              name: rule.name,
              overridesDept: false,
              priority: rule.priority,
              protocol: rule.protocol,
              srcIpAddr: rule.srcIpAddr || null,
              srcIpMask: rule.srcIpMask || null,
              srcPortEnd: rule.srcPortEnd || null,
              srcPortStart: rule.srcPortStart || null,
            },
          },
        });
      }
      toast.success(
        `${template.displayName} applied · ${templateRules.length} rules added`
      );
    } catch (err) {
      debug.error('Template apply failed:', err);
      toast.error(`Could not apply profile: ${err.message}`);
    } finally {
      setApplyingId(null);
      // Reflect whatever rules were actually created — even on a partial
      // failure — instead of waiting on a websocket event that may not arrive.
      await refetch();
    }
  };

  const allRows = useMemo(() => {
    const shaped = shapeRules(rules);
    // Keep custom rules at the top so users immediately see their own rules
    return [...shaped].sort((a, b) => {
      if (a.isSystem !== b.isSystem) return a.isSystem ? 1 : -1;
      return (a.priority ?? 500) - (b.priority ?? 500);
    });
  }, [rules]);

  const systemRuleCount = useMemo(
    () => allRows.filter((r) => r.isSystem).length,
    [allRows]
  );
  const customRuleCount = allRows.length - systemRuleCount;

  const visibleRows = useMemo(
    () => (showSystemRules ? allRows : allRows.filter((r) => !r.isSystem)),
    [allRows, showSystemRules]
  );

  const handleBulkDelete = async () => {
    const ids = selectedIds.filter(Boolean);
    if (ids.length === 0) {
      setBulkDeleteOpen(false);
      return;
    }
    setIsDeleting(true);
    setBulkDeleteOpen(false);
    setDeleteProgress({ done: 0, total: ids.length });
    try {
      let done = 0;
      // deleteFirewallRule resolves to a plain boolean — a `false` result is a
      // silent server-side failure, so treat it as a rejection for this id.
      const results = await Promise.allSettled(
        ids.map((ruleId) =>
          deleteRule({ variables: { ruleId } }).then((res) => {
            done += 1;
            setDeleteProgress({ done, total: ids.length });
            if (res?.data?.deleteFirewallRule === false) {
              throw new Error(`Rule ${ruleId} was not deleted`);
            }
            return ruleId;
          })
        )
      );
      const deletedIds = results
        .filter((r) => r.status === 'fulfilled')
        .map((r) => r.value);
      const failedCount = ids.length - deletedIds.length;

      if (deletedIds.length > 0) {
        setSelectedIds((prev) => prev.filter((id) => !deletedIds.includes(id)));
      }

      if (failedCount > 0) {
        const firstReason = results.find((r) => r.status === 'rejected')?.reason;
        debug.error('Bulk delete partial failure:', firstReason);
        toast.error(
          `Deleted ${deletedIds.length} of ${ids.length} rule` +
            `${ids.length !== 1 ? 's' : ''} · ${failedCount} could not be removed`
        );
      } else {
        toast.success(
          `${deletedIds.length} rule${deletedIds.length !== 1 ? 's' : ''} deleted`
        );
      }
    } catch (err) {
      debug.error('Failed to bulk delete:', err);
      toast.error(`Could not delete rules: ${err.message}`);
    } finally {
      setIsDeleting(false);
      setDeleteProgress({ done: 0, total: 0 });
      await refetch();
    }
  };

  const handleRowDelete = async () => {
    const rule = rowDelete;
    if (!rule) return;
    setIsRowDeleting(true);
    try {
      const res = await deleteRule({ variables: { ruleId: rule.id } });
      if (res?.data?.deleteFirewallRule === false) {
        throw new Error('The server did not delete this rule.');
      }
      toast.success(`Rule "${rule.displayName || 'rule'}" deleted`);
      setSelectedIds((prev) => prev.filter((id) => id !== rule.id));
      setRowDelete(null);
      await refetch();
    } catch (err) {
      debug.error('Failed to delete rule:', err);
      toast.error(`Could not delete rule: ${err.message}`);
    } finally {
      setIsRowDeleting(false);
    }
  };

  const rowActions = useMemo(
    () => (row) => [
      {
        label: 'Delete',
        icon: <Trash2 size={14} />,
        danger: true,
        disabled: isDeleting || isRowDeleting || !!applyingId,
        onClick: () => setRowDelete(row),
      },
    ],
    [isDeleting, isRowDeleting, applyingId]
  );

  const columns = useMemo(
    () => [
      {
        id: 'name',
        header: 'Rule',
        sortable: true,
        cell: ({ row }) => (
          <ResponsiveStack direction="row" gap={2} align="center">
            <StatusDot
              status={row.action === 'ACCEPT' ? 'online' : 'offline'}
              label={null}
            />
            <span className="truncate font-medium text-fg">
              {row.displayName}
            </span>
            {row.isSystem ? (
              <Badge tone="neutral" icon={<Lock size={11} />}>
                System
              </Badge>
            ) : null}
          </ResponsiveStack>
        ),
      },
      {
        id: 'direction',
        header: 'Direction',
        width: 132,
        sortable: true,
        cell: ({ row: r }) => {
          const d = String(r.direction || '').toUpperCase();
          const label =
            d === 'IN' || d === 'INGRESS' || d === 'INBOUND'
              ? '↓ Incoming'
              : d === 'OUT' || d === 'EGRESS' || d === 'OUTBOUND'
                ? '↑ Outgoing'
                : '⇅ Both';
          return (
            <span className="text-xs font-medium text-fg-muted whitespace-nowrap">
              {label}
            </span>
          );
        },
      },
      {
        id: 'protocol',
        header: 'Protocol',
        width: 112,
        sortable: true,
        cell: ({ row: r }) => (
          <span className="font-mono text-xs uppercase">
            {(r.protocol || 'ALL').toUpperCase()}
          </span>
        ),
      },
      {
        id: 'port',
        header: 'Port',
        width: 152,
        sortable: true,
        cell: ({ row: r }) => (
          <span className="font-mono text-xs whitespace-nowrap">
            {formatFriendlyPort(r.port)}
          </span>
        ),
      },
      {
        id: 'action',
        header: 'Action',
        width: 108,
        sortable: true,
        cell: ({ row: r }) =>
          r.action === 'ACCEPT' ? (
            <Badge tone="success">Allow</Badge>
          ) : (
            <Badge tone="danger">Block</Badge>
          ),
      },
      {
        id: 'priority',
        header: 'Priority',
        width: 112,
        sortable: true,
        align: 'right',
        cell: ({ row: r }) => (
          <span className="font-mono text-xs text-fg-muted">{r.priority}</span>
        ),
      },
    ],
    []
  );

  if (loading && rules.length === 0) {
    return (
      <Page>
        <Skeleton width="100%" height={180} />
        <Skeleton width="100%" height={160} />
        <Skeleton width="100%" height={240} />
      </Page>
    );
  }

  if (error) {
    return (
      <Page>
        <Alert
          tone="danger"
          title="Firewall unavailable"
          actions={
            <Button
              variant="primary"
              size="sm"
              icon={<RefreshCw size={14} />}
              onClick={refetch}
            >
              Retry
            </Button>
          }
        >
          We couldn&apos;t load the firewall rules for this department.
        </Alert>
      </Page>
    );
  }

  return (
    <>
      <Page>
        {/* Visual Protection Posture Hero Card */}
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<PostureIcon size={22} />}
          leadingIconTone={posture.iconTone}
          title={
            <ResponsiveStack direction="row" gap={2} align="center" wrap>
              <span>Protection Posture</span>
              <Badge tone={posture.badgeTone}>{posture.status}</Badge>
            </ResponsiveStack>
          }
          description={posture.summary}
          footer={
            <ResponsiveStack direction="row" justify="between" align="center" wrap gap={2}>
              <span className="text-xs text-fg-muted">
                Applies automatically to every desktop in{' '}
                <strong className="text-fg">
                  {department?.name || 'this department'}
                </strong>
                .
              </span>
              <Button
                variant="secondary"
                size="sm"
                icon={<Pencil size={14} />}
                disabled={!!applyingModeId}
                onClick={() => setPolicyOpen(true)}
              >
                Edit policy
              </Button>
            </ResponsiveStack>
          }
        >
          <div className="space-y-2">
            <span className="text-xs font-medium text-fg-muted">
              1-click protection mode
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {QUICK_MODES.map((mode) => {
                const ModeIcon = mode.icon;
                const isActive =
                  policyKey === mode.policy && policyCfgId === mode.config;
                const isBusy = applyingModeId === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    disabled={!!applyingModeId}
                    onClick={() => handleQuickModeClick(mode)}
                    className={`text-left rounded-xl border p-3.5 transition-colors flex flex-col gap-2 disabled:opacity-60 ${
                      isActive
                        ? 'border-[rgb(var(--harbor-accent))] bg-[rgb(var(--harbor-accent)/0.10)]'
                        : 'border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] hover:border-[rgb(var(--harbor-accent)/0.55)] hover:bg-[rgb(var(--harbor-accent)/0.05)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 ${
                            isActive
                              ? 'bg-[rgb(var(--harbor-accent)/0.2)] text-[rgb(var(--harbor-accent))]'
                              : mode.risky
                                ? 'bg-amber-500/10 text-amber-400'
                                : 'bg-sky-500/10 text-sky-400'
                          }`}
                        >
                          <ModeIcon size={15} />
                        </span>
                        <span className="text-sm font-semibold text-fg truncate">
                          {mode.title}
                        </span>
                      </div>
                      {isBusy ? (
                        <Badge tone="purple">Applying…</Badge>
                      ) : isActive ? (
                        <Badge tone="success" icon={<Check size={11} />}>
                          Active
                        </Badge>
                      ) : mode.badge ? (
                        <Badge tone={mode.risky ? 'warning' : 'info'}>
                          {mode.badge}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-fg-muted m-0 leading-relaxed">
                      {mode.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        {/* Visual Quick Security Profile Cards */}
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Zap size={18} />}
          leadingIconTone="amber"
          title="Quick security profiles"
          description="Apply a ready-made set of rules in one click. Existing rules are kept — nothing is removed."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {FIREWALL_TEMPLATES.map((tpl) => {
              const meta = PROFILE_META[tpl.id] || {};
              const Icon = meta.icon || Shield;
              const ruleCount = expandTemplateToRules(tpl).length;
              const isBusy = applyingId === tpl.id;
              return (
                <div
                  key={tpl.id}
                  className="rounded-xl border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-lg shrink-0 ${
                            meta.tone || 'bg-sky-500/10 text-sky-400'
                          }`}
                        >
                          <Icon size={16} />
                        </span>
                        <span className="text-sm font-semibold text-fg leading-tight">
                          {tpl.displayName}
                        </span>
                      </div>
                      <Badge tone="neutral">{ruleCount} rules</Badge>
                    </div>
                    <p className="text-xs text-fg-muted m-0 leading-relaxed">
                      {meta.summary || tpl.description}
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      variant={isBusy ? 'primary' : 'secondary'}
                      loading={isBusy}
                      disabled={!!applyingId}
                      onClick={() => applyTemplate(tpl.id)}
                    >
                      {isBusy ? 'Applying…' : 'Apply'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Clean, Beginner-Friendly Rules Table */}
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Shield size={18} />}
          leadingIconTone="sky"
          title="Department rules"
          description={`${customRuleCount} custom rule${customRuleCount !== 1 ? 's' : ''} · ${systemRuleCount} built-in safety rule${systemRuleCount !== 1 ? 's' : ''} · inherited by every desktop in ${department?.name || 'this department'}`}
          footer={
            <ResponsiveStack direction="row" justify="between" align="center">
              {selectedIds.length > 0 ? (
                <Button
                  size="sm"
                  variant="destructive"
                  icon={<Trash2 size={14} />}
                  onClick={() => setBulkDeleteOpen(true)}
                  disabled={isDeleting || !!applyingId}
                >
                  Delete {selectedIds.length} selected
                </Button>
              ) : (
                <span />
              )}
              <Button
                size="sm"
                variant="primary"
                icon={<Plus size={14} />}
                onClick={() => setCreateOpen(true)}
                disabled={isDeleting || !!applyingId}
              >
                Add rule
              </Button>
            </ResponsiveStack>
          }
        >
          <ResponsiveStack direction="col" gap={3}>
            {systemRuleCount > 0 ? (
              <div className="flex items-center justify-between flex-wrap gap-2">
                <Switch
                  label={`Show built-in safety rules (${systemRuleCount})`}
                  checked={showSystemRules}
                  onChange={(e) => setShowSystemRules(e.target.checked)}
                />
                {!showSystemRules ? (
                  <span className="text-xs text-fg-muted">
                    Showing only your custom rules
                  </span>
                ) : null}
              </div>
            ) : null}

            {isDeleting && deleteProgress.total > 0 ? (
              <LoadingOverlay
                label="Deleting rules…"
                progress={deleteProgress}
              />
            ) : visibleRows.length === 0 ? (
              <EmptyState
                variant="dashed"
                icon={<Shield size={18} />}
                title={
                  systemRuleCount > 0 && !showSystemRules
                    ? 'No custom rules yet'
                    : 'No rules yet'
                }
                description={
                  systemRuleCount > 0 && !showSystemRules
                    ? `${systemRuleCount} built-in safety rule${systemRuleCount !== 1 ? 's are' : ' is'} active. Apply a Quick Security Profile above or add your own custom rule.`
                    : 'Pick a Quick Security Profile above, or add your first rule manually.'
                }
                actions={
                  <ResponsiveStack direction="row" gap={2}>
                    {systemRuleCount > 0 && !showSystemRules ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setShowSystemRules(true)}
                      >
                        Show built-in rules
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Plus size={14} />}
                      onClick={() => setCreateOpen(true)}
                    >
                      Add rule
                    </Button>
                  </ResponsiveStack>
                }
              />
            ) : (
              <DataTable
                rows={visibleRows}
                columns={columns}
                rowId={(r) => r.id}
                selectable
                selected={selectedIds}
                onSelectionChange={setSelectedIds}
                rowActions={rowActions}
                defaultDensity="compact"
              />
            )}
          </ResponsiveStack>
        </Card>
      </Page>

      <PolicyEditor
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        department={department}
        onSaved={handlePolicySaved}
      />

      <CreateDepartmentFirewallRuleDialog
        departmentId={departmentId}
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSuccess={() => {
          setCreateOpen(false);
          refetch();
        }}
        existingRules={rules}
      />

      {/* Confirmation dialog when switching to Open mode via 1-click card */}
      <Dialog
        open={!!pendingRiskyMode}
        onClose={() => !applyingModeId && setPendingRiskyMode(null)}
        size="sm"
      >
        <DialogTitle>Switch to Open mode?</DialogTitle>
        <DialogDescription>
          Open mode allows all incoming and outgoing traffic to every desktop in
          this department. Only use this for trusted lab or development
          networks.
        </DialogDescription>
        <DialogBody>
          <Alert tone="warning" size="sm" icon={<AlertTriangle size={14} />}>
            The department network will restart immediately. Active connections
            may briefly disconnect.
          </Alert>
        </DialogBody>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            disabled={!!applyingModeId}
            onClick={() => setPendingRiskyMode(null)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={!!applyingModeId}
            onClick={() => pendingRiskyMode && applyQuickMode(pendingRiskyMode)}
          >
            Switch to Open
          </Button>
        </DialogButtons>
      </Dialog>

      <Dialog
        open={bulkDeleteOpen}
        onClose={() => !isDeleting && setBulkDeleteOpen(false)}
        size="md"
      >
        <DialogTitle>Delete selected rules?</DialogTitle>
        <DialogBody>
          <Alert tone="warning" size="sm" icon={<AlertTriangle size={14} />}>
            This will permanently remove {selectedIds.length} rule
            {selectedIds.length !== 1 ? 's' : ''} from this department. Desktops
            inheriting these rules will lose them immediately.
          </Alert>
        </DialogBody>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            disabled={isDeleting}
            onClick={() => setBulkDeleteOpen(false)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={isDeleting}
            disabled={isDeleting}
            icon={<Trash2 size={14} />}
            onClick={handleBulkDelete}
          >
            Delete {selectedIds.length} rule
            {selectedIds.length !== 1 ? 's' : ''}
          </Button>
        </DialogButtons>
      </Dialog>

      <Dialog
        open={!!rowDelete}
        onClose={() => !isRowDeleting && setRowDelete(null)}
        size="sm"
      >
        <DialogTitle>Delete rule?</DialogTitle>
        <DialogDescription>
          {rowDelete
            ? `Remove "${rowDelete.displayName || 'this rule'}" from this department? This cannot be undone.`
            : 'This action cannot be undone.'}
        </DialogDescription>
        <DialogBody>
          <Alert tone="warning" size="sm" icon={<AlertTriangle size={14} />}>
            Desktops inheriting this rule will lose it immediately.
          </Alert>
        </DialogBody>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            disabled={isRowDeleting}
            onClick={() => setRowDelete(null)}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={isRowDeleting}
            disabled={isRowDeleting}
            icon={<Trash2 size={14} />}
            onClick={handleRowDelete}
          >
            Delete rule
          </Button>
        </DialogButtons>
      </Dialog>
    </>
  );
};

export default DepartmentSecurityTab;
