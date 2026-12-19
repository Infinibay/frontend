'use client';

import { useMemo, useState } from 'react';
import {
  Code2,
  Database,
  Globe,
  Lock,
  Monitor,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  DataTable,
  Dialog,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  EmptyState,
  IconButton,
  LoadingOverlay,
  ResponsiveStack,
  Skeleton,
  StatusDot,
  Switch,
} from '@infinibay/harbor';
import { createDebugger } from '@/utils/debug';
import { toast } from 'sonner';

import { ENTITY_TYPES } from '@/config/firewallEntityConfig';
import { useFirewallData } from '@/hooks/useFirewallData';
import {
  FIREWALL_TEMPLATES,
  expandTemplateToRules,
  getFirewallTemplate,
} from '@/config/firewallTemplates';

import CreateFirewallRuleDialog from './CreateFirewallRuleDialog';
import VMStatusWarning from '../VMStatusWarning';

const debug = createDebugger('frontend:components:vm-security-tab');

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

const isSystemRule = (rule) =>
  Boolean(rule?.isSystemGenerated) || /\(System\)\s*$/i.test(String(rule?.name || ''));

const cleanRuleName = (name) =>
  String(name || '')
    .replace(/\s*\(System\)\s*$/i, '')
    .trim() || '—';

const formatPort = (r) => {
  if (!r.dstPortStart) return '—';
  if (r.dstPortEnd && r.dstPortEnd !== r.dstPortStart) {
    return `${r.dstPortStart}–${r.dstPortEnd}`;
  }
  return String(r.dstPortStart);
};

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

const shapeRules = (vmRules, departmentRules) => {
  const rows = [];
  (vmRules || []).forEach((r, i) => {
    rows.push({
      id: `vm-${r.id || i}`,
      ruleId: r.id,
      source: 'custom',
      isSystem: isSystemRule(r),
      name: r.name,
      displayName: cleanRuleName(r.name),
      direction: r.direction,
      protocol: r.protocol,
      port: formatPort(r),
      action: r.action,
      priority: r.priority ?? 500,
    });
  });
  (departmentRules || []).forEach((r, i) => {
    rows.push({
      id: `dept-${r.id || i}`,
      ruleId: r.id,
      source: 'department',
      isSystem: isSystemRule(r),
      name: r.name,
      displayName: cleanRuleName(r.name),
      direction: r.direction,
      protocol: r.protocol,
      port: formatPort(r),
      action: r.action,
      priority: r.priority ?? 500,
    });
  });
  return rows;
};

const directionLabel = (d) => {
  const v = (d || '').toUpperCase();
  if (v === 'IN' || v === 'INGRESS' || v === 'INBOUND') return '↓ Incoming';
  if (v === 'OUT' || v === 'EGRESS' || v === 'OUTBOUND') return '↑ Outgoing';
  if (v === 'INOUT' || v === 'BOTH') return '⇅ Both';
  return v || '—';
};

const VMSecurityTab = ({
  vmId,
  vmName,
  vmOs,
  vmStatus,
  vmSetupComplete,
  departmentId,
  onVMStopped,
}) => {
  const [isApplyingTemplate, setIsApplyingTemplate] = useState(false);
  const [applyingId, setApplyingId] = useState(null);
  const [applyProgress, setApplyProgress] = useState({ done: 0, total: 0 });
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [showSystemRules, setShowSystemRules] = useState(true);
  const [ruleToDelete, setRuleToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleteProgress, setDeleteProgress] = useState({ done: 0, total: 0 });

  const {
    rules: vmRules,
    effectiveRules,
    departmentRules,
    initialLoading,
    hasLoaded,
    error,
    createRule,
    deleteRule,
    refetch,
  } = useFirewallData({
    entityType: ENTITY_TYPES.VM,
    entityId: vmId,
    departmentId,
  });

  const handleRefresh = async () => {
    debug.log('Refreshing VM firewall data');
    await refetch();
  };

  const applyTemplate = async (templateId) => {
    setApplyingId(templateId);
    setIsApplyingTemplate(true);
    try {
      const template = getFirewallTemplate(templateId);
      if (!template) throw new Error(`Template ${templateId} not found`);
      const rules = expandTemplateToRules(template);
      setApplyProgress({ done: 0, total: rules.length });
      for (let i = 0; i < rules.length; i++) {
        const rule = rules[i];
        await createRule({
          variables: {
            vmId,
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
        setApplyProgress({ done: i + 1, total: rules.length });
      }
      toast.success(`${template.displayName} applied (${rules.length} rules)`);
    } catch (err) {
      debug.error('Failed to apply template:', err);
      toast.error(`Failed to apply profile: ${err.message}`);
    } finally {
      setIsApplyingTemplate(false);
      setApplyingId(null);
      setApplyProgress({ done: 0, total: 0 });
      await refetch();
    }
  };

  const handleDeleteRule = async () => {
    if (!ruleToDelete) return;
    setIsDeleting(true);
    try {
      await deleteRule({ variables: { ruleId: ruleToDelete.ruleId } });
      toast.success('Firewall rule deleted');
      setRuleToDelete(null);
      await refetch();
    } catch (err) {
      debug.error('Failed to delete rule:', err);
      toast.error(`Could not delete rule: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    const targetRuleIds = allRows
      .filter((r) => selectedIds.includes(r.id) && r.source === 'custom')
      .map((r) => r.ruleId)
      .filter(Boolean);
    if (targetRuleIds.length === 0) {
      setBulkDeleteOpen(false);
      return;
    }
    setIsDeleting(true);
    setBulkDeleteOpen(false);
    setDeleteProgress({ done: 0, total: targetRuleIds.length });
    try {
      let done = 0;
      await Promise.all(
        targetRuleIds.map((ruleId) =>
          deleteRule({ variables: { ruleId } }).then(() => {
            done += 1;
            setDeleteProgress({ done, total: targetRuleIds.length });
          })
        )
      );
      toast.success(
        `${targetRuleIds.length} rule${targetRuleIds.length !== 1 ? 's' : ''} deleted`
      );
      setSelectedIds([]);
    } catch (err) {
      debug.error('Failed to bulk delete:', err);
      toast.error(`Could not delete all rules: ${err.message}`);
    } finally {
      setIsDeleting(false);
      setDeleteProgress({ done: 0, total: 0 });
      await refetch();
    }
  };

  const allRows = shapeRules(vmRules, departmentRules);
  const systemRuleCount = allRows.filter((r) => r.isSystem).length;
  const visibleRows = showSystemRules
    ? allRows
    : allRows.filter((r) => !r.isSystem);

  const allowCount = allRows.filter((r) => r.action === 'ACCEPT').length;
  const blockCount = allRows.length - allowCount;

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
        cell: ({ row }) => (
          <span className="text-xs font-medium text-fg-muted whitespace-nowrap">
            {directionLabel(row.direction)}
          </span>
        ),
      },
      {
        id: 'protocol',
        header: 'Protocol',
        width: 112,
        sortable: true,
        cell: ({ row }) => (
          <span className="font-mono text-xs uppercase">
            {(row.protocol || 'ALL').toUpperCase()}
          </span>
        ),
      },
      {
        id: 'port',
        header: 'Port',
        width: 152,
        sortable: true,
        cell: ({ row }) => (
          <span className="font-mono text-xs whitespace-nowrap">
            {formatFriendlyPort(row.port)}
          </span>
        ),
      },
      {
        id: 'action',
        header: 'Action',
        width: 108,
        sortable: true,
        cell: ({ row }) =>
          row.action === 'ACCEPT' ? (
            <Badge tone="success">Allow</Badge>
          ) : (
            <Badge tone="danger">Block</Badge>
          ),
      },
      {
        id: 'source',
        header: 'Scope',
        width: 118,
        sortable: true,
        cell: ({ row }) =>
          row.source === 'department' ? (
            <Badge tone="info">Inherited</Badge>
          ) : (
            <Badge tone="purple">Custom</Badge>
          ),
      },
      {
        id: 'priority',
        header: 'Priority',
        width: 112,
        sortable: true,
        align: 'right',
        cell: ({ row }) => (
          <span className="font-mono text-xs text-fg-muted">{row.priority}</span>
        ),
      },
      {
        id: 'actions',
        header: '',
        width: 72,
        align: 'right',
        cell: ({ row }) =>
          row.source === 'custom' ? (
            <IconButton
              size="sm"
              variant="ghost"
              reactive={false}
              label="Delete rule"
              icon={<Trash2 size={14} />}
              onClick={(e) => {
                e.stopPropagation();
                setRuleToDelete(row);
              }}
            />
          ) : null,
      },
    ],
    []
  );

  // Block the tab with skeletons ONLY on the first load. Background refetches
  // (firewall socket events) keep `initialLoading` false so the rules table
  // updates in place instead of flashing three skeletons on every event.
  if (initialLoading) {
    return (
      <ResponsiveStack direction="col" gap={6}>
        <Skeleton width="100%" height={120} />
        <Skeleton width="100%" height={160} />
        <Skeleton width="100%" height={220} />
      </ResponsiveStack>
    );
  }

  // Blank to the error screen only when nothing has loaded yet. A transient
  // background-refetch error over already-loaded rules is surfaced inline below
  // (see the banner in the main return) instead of tearing down the table.
  if (error && !hasLoaded) {
    return (
      <ResponsiveStack direction="col" gap={6}>
        <Alert
          tone="danger"
          title="Failed to load firewall configuration"
          actions={
            <Button
              size="sm"
              variant="primary"
              icon={<RefreshCw size={14} />}
              onClick={handleRefresh}
            >
              Retry
            </Button>
          }
        >
          We couldn&apos;t load the firewall rules for this desktop.
        </Alert>
      </ResponsiveStack>
    );
  }

  const hasNoRules = effectiveRules.length === 0 && !isApplyingTemplate;

  return (
    <>
      <ResponsiveStack direction="col" gap={6}>
        <VMStatusWarning
          vmStatus={vmStatus}
          vmSetupComplete={vmSetupComplete}
          vmId={vmId}
          vmName={vmName}
          onVMStopped={onVMStopped}
        />

        {error && hasLoaded ? (
          <Alert
            tone="danger"
            icon={<RefreshCw size={14} />}
            title="Couldn't refresh firewall rules"
            actions={
              <Button
                size="sm"
                variant="primary"
                icon={<RefreshCw size={14} />}
                onClick={handleRefresh}
              >
                Retry
              </Button>
            }
          >
            Showing the last-known rules. {error.message}
          </Alert>
        ) : null}

        {/* Visual Protection Posture Hero Card — mirrors DepartmentSecurityTab */}
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={
            hasNoRules ? <ShieldAlert size={22} /> : <ShieldCheck size={22} />
          }
          leadingIconTone={hasNoRules ? 'amber' : 'green'}
          title={
            <ResponsiveStack direction="row" gap={2} align="center" wrap>
              <span>Protection Posture</span>
              <Badge tone={hasNoRules ? 'warning' : 'success'}>
                {hasNoRules ? 'Needs Setup' : 'Protected'}
              </Badge>
            </ResponsiveStack>
          }
          description={
            hasNoRules
              ? 'This desktop has no firewall rules yet. Pick a Quick Security Profile below to allow safe internet and remote access.'
              : `Protected by ${departmentRules.length} inherited department baseline rule${departmentRules.length !== 1 ? 's' : ''} and ${vmRules.length} custom rule${vmRules.length !== 1 ? 's' : ''} for this desktop.`
          }
          footer={
            <ResponsiveStack
              direction="row"
              justify="between"
              align="center"
              wrap
              gap={2}
            >
              <span className="text-xs text-fg-muted">
                Custom rules apply only to{' '}
                <strong className="text-fg">{vmName || 'this desktop'}</strong>.
                Inherited rules are managed at the department level.
              </span>
              <ResponsiveStack direction="row" gap={2}>
                {hasNoRules ? (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<ShieldCheck size={14} />}
                    loading={applyingId === 'desktop-secure'}
                    disabled={isApplyingTemplate}
                    onClick={() => applyTemplate('desktop-secure')}
                  >
                    Apply Desktop (Secure)
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Plus size={14} />}
                    onClick={() => setIsCreateDialogOpen(true)}
                    disabled={isApplyingTemplate || isDeleting}
                  >
                    Add rule
                  </Button>
                )}
              </ResponsiveStack>
            </ResponsiveStack>
          }
        >
          <div className="space-y-2">
            <span className="text-xs font-medium text-fg-muted">
              Desktop protection breakdown
            </span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-xl border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 bg-sky-500/10 text-sky-400">
                      <Shield size={15} />
                    </span>
                    <span className="text-sm font-semibold text-fg truncate">
                      Department baseline
                    </span>
                  </div>
                  <Badge tone="info">{departmentRules.length} Inherited</Badge>
                </div>
                <p className="text-xs text-fg-muted m-0 leading-relaxed">
                  Shared security rules automatically inherited from this department.
                </p>
              </div>

              <div className="rounded-xl border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 bg-purple-500/10 text-purple-400">
                      <ShieldCheck size={15} />
                    </span>
                    <span className="text-sm font-semibold text-fg truncate">
                      Desktop rules
                    </span>
                  </div>
                  <Badge tone="purple">{vmRules.length} Custom</Badge>
                </div>
                <p className="text-xs text-fg-muted m-0 leading-relaxed">
                  Custom allow or block rules configured specifically for this desktop.
                </p>
              </div>

              <div className="rounded-xl border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] p-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 bg-emerald-500/10 text-emerald-400">
                      <Globe size={15} />
                    </span>
                    <span className="text-sm font-semibold text-fg truncate">
                      Active traffic rules
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Badge tone="success">{allowCount} Allow</Badge>
                    <Badge tone="danger">{blockCount} Block</Badge>
                  </div>
                </div>
                <p className="text-xs text-fg-muted m-0 leading-relaxed">
                  Total rules actively filtering incoming and outgoing connections.
                </p>
              </div>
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
          description="Pick a ready-made profile for how you use this desktop. Rules are added safely on top of your department baseline."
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
                      disabled={isApplyingTemplate}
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

        {/* Clean Rules Table */}
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Shield size={18} />}
          leadingIconTone="sky"
          title="Firewall rules"
          description={`${vmRules.length} custom · ${departmentRules.length} inherited · ${effectiveRules.length} active total`}
          footer={
            <ResponsiveStack direction="row" justify="between" align="center">
              {selectedIds.length > 0 ? (
                <Button
                  size="sm"
                  variant="destructive"
                  icon={<Trash2 size={14} />}
                  onClick={() => setBulkDeleteOpen(true)}
                  disabled={isDeleting || isApplyingTemplate}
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
                onClick={() => setIsCreateDialogOpen(true)}
                disabled={isApplyingTemplate || isDeleting}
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
                    Hiding built-in safety rules
                  </span>
                ) : null}
              </div>
            ) : null}

            {isApplyingTemplate ? (
              <LoadingOverlay
                label={`Applying ${
                  applyingId
                    ? getFirewallTemplate(applyingId)?.displayName
                    : 'profile'
                }…`}
                progress={applyProgress}
              />
            ) : isDeleting && deleteProgress.total > 0 ? (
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
                    ? 'No custom or department rules yet'
                    : 'No firewall rules configured for this desktop yet'
                }
                description={
                  systemRuleCount > 0 && !showSystemRules
                    ? `${systemRuleCount} built-in safety rule${systemRuleCount !== 1 ? 's are' : ' is'} active. Apply a quick profile above or add a custom rule.`
                    : 'Pick a quick security profile above or add a custom rule.'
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
                      onClick={() => setIsCreateDialogOpen(true)}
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
                isRowSelectable={(r) => r.source === 'custom'}
                selected={selectedIds}
                onSelectionChange={setSelectedIds}
                defaultDensity="compact"
              />
            )}
          </ResponsiveStack>
        </Card>
      </ResponsiveStack>

      <CreateFirewallRuleDialog
        vmId={vmId}
        vmOs={vmOs}
        isOpen={isCreateDialogOpen}
        onClose={() => setIsCreateDialogOpen(false)}
        onSuccess={() => {
          setIsCreateDialogOpen(false);
          // useFirewallData sets no refetchQueries (it relies on socket events);
          // refetch explicitly so a new rule shows immediately, matching the
          // delete/template-apply flows — the socket event is just an accelerator.
          refetch();
        }}
        existingRules={effectiveRules}
      />

      <Dialog
        open={!!ruleToDelete}
        onClose={() => (!isDeleting ? setRuleToDelete(null) : null)}
        size="sm"
      >
        <DialogTitle>Delete firewall rule?</DialogTitle>
        <DialogDescription>
          {ruleToDelete
            ? `This will permanently remove "${ruleToDelete.displayName}" from this desktop.`
            : undefined}
        </DialogDescription>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            onClick={() => setRuleToDelete(null)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            icon={<Trash2 size={14} />}
            onClick={handleDeleteRule}
            loading={isDeleting}
            disabled={isDeleting}
          >
            Delete rule
          </Button>
        </DialogButtons>
      </Dialog>

      <Dialog
        open={bulkDeleteOpen}
        onClose={() => (!isDeleting ? setBulkDeleteOpen(false) : null)}
        size="sm"
      >
        <DialogTitle>
          {`Delete ${selectedIds.length} firewall rule${selectedIds.length !== 1 ? 's' : ''}?`}
        </DialogTitle>
        <DialogDescription>
          This will permanently remove the selected custom rules from this
          desktop. Inherited department rules are unaffected.
        </DialogDescription>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            onClick={() => setBulkDeleteOpen(false)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            icon={<Trash2 size={14} />}
            onClick={handleBulkDelete}
            loading={isDeleting}
            disabled={isDeleting}
          >
            Delete {selectedIds.length} rule
            {selectedIds.length !== 1 ? 's' : ''}
          </Button>
        </DialogButtons>
      </Dialog>
    </>
  );
};

export default VMSecurityTab;
