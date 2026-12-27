'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  Columns2,
  Layers,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  ShieldOff,
  SlidersHorizontal,
  Table2,
  Trash2,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  DataTable,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  Drawer,
  EmptyState,
  IconButton,
  LoadingOverlay,
  ResponsiveGrid,
  ResponsiveStack,
  SegmentedControl,
  Skeleton,
  Switch,
  Tooltip,
} from '@infinibay/harbor';

import { createDebugger } from '@/utils/debug';
import { ENTITY_TYPES } from '@/config/firewallEntityConfig';
import { useFirewallData } from '@/hooks/useFirewallData';
import {
  useUpdateDepartmentFirewallPolicyMutation,
  useUpdateFirewallRuleMutation,
} from '@/gql/hooks';
import { fetchDepartmentByName } from '@/state/slices/departments';
import ApplySecurityPackDialog from './security/ApplySecurityPackDialog';
import CreateDepartmentFirewallRuleDialog from './security/CreateDepartmentFirewallRuleDialog';
import {
  POLICY_CONFIG,
  QUICK_MODES,
  findShadowingRule,
  formatFriendlyPort,
  getDefaultConfigFor,
  getLaneDefaults,
  getPostureSummary,
  shapeRules,
} from './security/firewallUiHelpers';

const debug = createDebugger('frontend:components:department-security-tab');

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
            not match any rule below. Rules are evaluated top-to-bottom by priority.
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
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setConfig(c.id)}
                    className={`w-full text-left rounded-lg border p-3.5 transition-colors flex items-start gap-3 ${
                      active
                        ? 'border-accent bg-accent/10'
                        : 'border-border-subtle bg-surface-1 hover:border-border-strong'
                    }`}
                  >
                    <div
                      className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                        c.risky
                          ? 'bg-warning/15 text-warning'
                          : 'bg-accent/15 text-accent'
                      }`}
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-fg">{c.header}</span>
                        {c.risky ? <Badge tone="warning">Caution</Badge> : null}
                        {active ? <Check size={12} className="text-accent" /> : null}
                      </div>
                      <p className="text-xs text-fg-muted mt-0.5 leading-relaxed">{c.description}</p>
                    </div>
                  </button>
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

function RuleLaneCard({ row, shadow, movingId, disabled, onMoveAbove, onDelete }) {
  const isAllow = row.action === 'ACCEPT';
  const protoLabel = row.protocol === 'all' ? 'All protocols' : row.protocol.toUpperCase();
  const portLabel = formatFriendlyPort(row.port);
  const protoPort =
    row.protocol === 'all' && portLabel === 'All ports'
      ? 'All protocols & ports'
      : row.protocol === 'icmp'
        ? 'ICMP'
        : `${protoLabel} · ${portLabel}`;
  const peer =
    row.directionNorm === 'IN'
      ? `from ${row.srcCidr}`
      : row.directionNorm === 'OUT'
        ? `to ${row.dstCidr}`
        : null;

  return (
    <div
      className={`group rounded-lg border bg-[rgb(var(--harbor-bg-elev-1))] px-3 py-2.5 transition-colors flex flex-wrap items-center justify-between gap-2 ${
        shadow
          ? 'border-warning/40 border-l-2 border-l-warning'
          : 'border-[color:var(--harbor-border-subtle)] hover:border-accent/45'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <Badge tone={isAllow ? 'success' : 'danger'} className="shrink-0">
          {isAllow ? 'Allow' : 'Block'}
        </Badge>
        <div className="min-w-0">
          <div className="text-sm font-medium text-fg truncate leading-tight">
            {row.displayName}
          </div>
          <div className="text-xs text-fg-muted flex items-center gap-1.5 flex-wrap mt-0.5 leading-tight">
            <span className="font-mono text-[11px]">{protoPort}</span>
            {peer ? (
              <>
                <span className="text-fg-subtle">·</span>
                <span>{peer}</span>
              </>
            ) : null}
            <span className="text-fg-subtle">·</span>
            <span className="font-mono text-[11px] text-fg-subtle">
              #{row.priority}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {shadow ? (
          <>
            <Tooltip
              content={`Superseded by "${shadow.byRule.displayName}" (#${shadow.byRule.priority}).`}
            >
              <span>
                <Badge tone="warning" icon={<AlertTriangle size={11} />}>
                  Bypassed by #{shadow.byRule.priority}
                </Badge>
              </span>
            </Tooltip>
            <Button
              size="sm"
              variant="secondary"
              loading={movingId === row.id}
              disabled={disabled || !!movingId}
              onClick={() => onMoveAbove?.(row, shadow.suggestedPriority)}
            >
              Move above
            </Button>
          </>
        ) : null}

        {row.isSystem ? (
          <Badge tone="neutral" icon={<Lock size={11} />}>
            System
          </Badge>
        ) : (
          <Tooltip content={`Delete "${row.displayName}"`}>
            <span>
              <IconButton
                size="sm"
                variant="ghost"
                label={`Delete ${row.displayName}`}
                icon={<Trash2 size={14} />}
                disabled={disabled}
                onClick={() => onDelete?.(row)}
              />
            </span>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

const DepartmentSecurityTab = ({ department, desktopCount = 0 }) => {
  const dispatch = useDispatch();
  const departmentId = department?.id;
  const resolvedDesktopCount =
    desktopCount || department?.totalMachines || department?.machines?.length || 0;

  const [viewMode, setViewMode] = useState('simple'); // 'simple' | 'table'
  const [packOpen, setPackOpen] = useState(false);
  const [applyingPack, setApplyingPack] = useState(false);
  const [applyingModeId, setApplyingModeId] = useState(null);
  const [previewModeId, setPreviewModeId] = useState(null);
  const [pendingRiskyMode, setPendingRiskyMode] = useState(null);
  const [createState, setCreateState] = useState({ open: false, direction: 'IN' });
  const [policyOpen, setPolicyOpen] = useState(false);
  const [showSystemRules, setShowSystemRules] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteProgress, setDeleteProgress] = useState({ done: 0, total: 0 });
  const [rowDelete, setRowDelete] = useState(null);
  const [isRowDeleting, setIsRowDeleting] = useState(false);
  const [movingId, setMovingId] = useState(null);

  const [updatePolicy] = useUpdateDepartmentFirewallPolicyMutation();
  const [updateFirewallRule] = useUpdateFirewallRuleMutation();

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
  const laneDefaults = getLaneDefaults(policyKey, policyCfgId);
  const PostureIcon = posture.icon;
  const activeQuickMode = QUICK_MODES.find(
    (m) => m.policy === policyKey && m.config === policyCfgId
  )?.id || '';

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

  const handleQuickModeSelect = (modeId) => {
    const mode = QUICK_MODES.find((m) => m.id === modeId);
    if (!mode || applyingModeId) return;
    const isActive = policyKey === mode.policy && policyCfgId === mode.config;
    if (isActive) {
      setPreviewModeId(null);
      return;
    }
    // Never auto-apply on click: preview mode impact & rule conflicts first
    setPreviewModeId((prev) => (prev === modeId ? null : modeId));
  };

  const handleApplyPack = async (template, previewRules) => {
    setApplyingPack(true);
    try {
      for (const rule of previewRules) {
        await createRule({
          variables: {
            departmentId,
            input: {
              action: rule.action,
              description:
                rule.description || `From pack: ${template.displayName}`,
              direction: rule.direction,
              dstIpAddr: rule.dstIpAddr || null,
              dstIpMask: rule.dstIpMask || null,
              dstPortEnd: rule.dstPortEnd || null,
              dstPortStart: rule.dstPortStart || null,
              name: rule.name,
              overridesDept: false,
              priority: rule.effectivePriority ?? rule.priority ?? 200,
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
        `${template.displayName} applied · ${previewRules.length} rule${previewRules.length !== 1 ? 's' : ''} added`
      );
      setPackOpen(false);
    } catch (err) {
      debug.error('Security pack apply failed:', err);
      toast.error(`Could not apply pack: ${err.message}`);
    } finally {
      setApplyingPack(false);
      await refetch();
    }
  };

  // Strictly sorted by ascending priority (1 -> 1000) so UI order == evaluation order.
  const allRows = useMemo(
    () => shapeRules(rules).sort((a, b) => a.priority - b.priority),
    [rules]
  );

  const shadowById = useMemo(() => {
    const map = new Map();
    for (const r of allRows) {
      const s = findShadowingRule(r, allRows);
      if (s) map.set(r.id, s);
    }
    return map;
  }, [allRows]);

  const systemRuleCount = useMemo(
    () => allRows.filter((r) => r.isSystem).length,
    [allRows]
  );

  const visibleRows = useMemo(
    () => (showSystemRules ? allRows : allRows.filter((r) => !r.isSystem)),
    [allRows, showSystemRules]
  );

  const bothRows = useMemo(
    () => visibleRows.filter((r) => r.directionNorm === 'INOUT'),
    [visibleRows]
  );
  const incomingRows = useMemo(
    () => visibleRows.filter((r) => r.directionNorm === 'IN'),
    [visibleRows]
  );
  const outgoingRows = useMemo(
    () => visibleRows.filter((r) => r.directionNorm === 'OUT'),
    [visibleRows]
  );

  const handleMoveAbove = useCallback(
    async (row, targetPriority) => {
      if (!row?.id || movingId) return;
      setMovingId(row.id);
      try {
        await updateFirewallRule({
          variables: {
            ruleId: row.id,
            input: { priority: targetPriority },
          },
        });
        toast.success(`Moved "${row.displayName}" to priority #${targetPriority}`);
        await refetch();
      } catch (err) {
        debug.error('Failed to update rule priority:', err);
        toast.error(`Could not update priority: ${err.message}`);
      } finally {
        setMovingId(null);
      }
    },
    [movingId, updateFirewallRule, refetch]
  );

  const handleRestoreRule = useCallback(
    async (rawRule) => {
      try {
        await createRule({
          variables: {
            departmentId,
            input: {
              name: rawRule.name,
              description: rawRule.description || null,
              action: rawRule.action,
              direction: rawRule.direction,
              priority: rawRule.priority ?? 200,
              protocol: rawRule.protocol || 'all',
              dstPortStart: rawRule.dstPortStart ?? null,
              dstPortEnd: rawRule.dstPortEnd ?? null,
              srcPortStart: rawRule.srcPortStart ?? null,
              srcPortEnd: rawRule.srcPortEnd ?? null,
              srcIpAddr: rawRule.srcIpAddr ?? null,
              srcIpMask: rawRule.srcIpMask ?? null,
              dstIpAddr: rawRule.dstIpAddr ?? null,
              dstIpMask: rawRule.dstIpMask ?? null,
              overridesDept: Boolean(rawRule.overridesDept),
            },
          },
        });
        toast.success(`Restored "${rawRule.name}"`);
        await refetch();
      } catch (err) {
        toast.error(`Could not restore rule: ${err.message}`);
      }
    },
    [createRule, departmentId, refetch]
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
        toast.error(
          `Deleted ${deletedIds.length} of ${ids.length} rules · ${failedCount} could not be removed`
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
      const rawBackup = rule.raw;
      toast.success(`Rule "${rule.displayName || 'rule'}" deleted`, {
        action: rawBackup
          ? {
              label: 'Undo',
              onClick: () => handleRestoreRule(rawBackup),
            }
          : undefined,
      });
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
    () => (row) => {
      const shadow = shadowById.get(row.id);
      const items = [];
      if (shadow && !row.isSystem) {
        items.push({
          label: `Move above (#${shadow.suggestedPriority})`,
          icon: <ArrowUp size={14} />,
          disabled: isDeleting || isRowDeleting || applyingPack || !!movingId,
          onClick: () => handleMoveAbove(row, shadow.suggestedPriority),
        });
      }
      if (!row.isSystem) {
        items.push({
          label: 'Delete',
          icon: <Trash2 size={14} />,
          danger: true,
          disabled: isDeleting || isRowDeleting || applyingPack,
          onClick: () => setRowDelete(row),
        });
      }
      return items;
    },
    [shadowById, isDeleting, isRowDeleting, applyingPack, movingId, handleMoveAbove]
  );

  const columns = useMemo(
    () => [
      {
        id: 'priority',
        header: '#',
        width: 72,
        sortable: true,
        cell: ({ row: r }) => (
          <span className="font-mono text-xs text-fg-muted">#{r.priority}</span>
        ),
      },
      {
        id: 'action',
        header: 'Action',
        width: 112,
        sortable: true,
        cell: ({ row: r }) => (
          <Badge tone={r.action === 'ACCEPT' ? 'success' : 'danger'}>
            {r.action === 'ACCEPT' ? 'Allow' : 'Block'}
          </Badge>
        ),
      },
      {
        id: 'name',
        header: 'Rule',
        sortable: true,
        cell: ({ row }) => (
          <ResponsiveStack direction="row" gap={2} align="center">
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
        width: 140,
        sortable: true,
        cell: ({ row: r }) => (
          <span className="text-xs font-medium text-fg-muted whitespace-nowrap">
            {r.directionNorm === 'IN'
              ? '↓ Incoming'
              : r.directionNorm === 'OUT'
                ? '↑ Outgoing'
                : '⇄ Both'}
          </span>
        ),
      },
      {
        id: 'cidr',
        header: 'Source / Dest',
        width: 135,
        cell: ({ row: r }) => (
          <span className="font-mono text-xs text-fg-muted whitespace-nowrap">
            {r.directionNorm === 'IN'
              ? r.srcCidr
              : r.directionNorm === 'OUT'
                ? r.dstCidr
                : 'Any'}
          </span>
        ),
      },
      {
        id: 'port',
        header: 'Protocol / Port',
        width: 165,
        cell: ({ row: r }) => (
          <span className="font-mono text-xs whitespace-nowrap">
            {r.protocol === 'all' && formatFriendlyPort(r.port) === 'All ports'
              ? 'ALL · All ports'
              : `${r.protocol.toUpperCase()} · ${formatFriendlyPort(r.port)}`}
          </span>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        width: 130,
        cell: ({ row: r }) => {
          const shadow = shadowById.get(r.id);
          return shadow ? (
            <Badge tone="warning" icon={<AlertTriangle size={11} />}>
              Bypassed #{shadow.byRule.priority}
            </Badge>
          ) : (
            <span className="text-xs text-fg-subtle">Active</span>
          );
        },
      },
    ],
    [shadowById]
  );

  if (loading && rules.length === 0) {
    return (
      <ResponsiveStack direction="col" gap={4}>
        <Skeleton width="100%" height={88} />
        <ResponsiveGrid columns={{ base: 1, xl: 2 }} gap={4}>
          <Skeleton width="100%" height={220} />
          <Skeleton width="100%" height={220} />
        </ResponsiveGrid>
      </ResponsiveStack>
    );
  }

  if (error) {
    return (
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
    );
  }

  const busy = isDeleting || isRowDeleting || applyingPack || !!applyingModeId;

  return (
    <>
      <ResponsiveStack direction="col" gap={4}>
        {/* 1. Compact Posture Bar with Preview & Conflict Check */}
        <div className="studio-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={posture.badgeTone} icon={<PostureIcon size={12} />}>
                {posture.status}
              </Badge>
              <SegmentedControl
                size="sm"
                value={previewModeId || activeQuickMode}
                onChange={handleQuickModeSelect}
                items={QUICK_MODES.map((m) => ({
                  value: m.id,
                  label: applyingModeId === m.id ? 'Applying…' : m.label,
                }))}
              />
              <Button
                size="sm"
                variant="ghost"
                icon={<SlidersHorizontal size={13} />}
                disabled={busy}
                onClick={() => setPolicyOpen(true)}
              >
                Fine-tune
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                icon={<Layers size={13} />}
                disabled={busy}
                onClick={() => setPackOpen(true)}
              >
                Apply pack
              </Button>
              <SegmentedControl
                size="sm"
                value={viewMode}
                onChange={setViewMode}
                items={[
                  { value: 'simple', label: 'Simple', icon: <Columns2 size={12} /> },
                  { value: 'table', label: 'Table', icon: <Table2 size={12} /> },
                ]}
              />
              <Button
                size="sm"
                variant="primary"
                icon={<Plus size={14} />}
                disabled={busy}
                onClick={() => setCreateState({ open: true, direction: 'IN' })}
              >
                Add rule
              </Button>
            </div>
          </div>

          <div className="text-xs text-fg-muted">
            Applies to{' '}
            {resolvedDesktopCount > 0 ? (
              <>
                all <strong className="text-fg">{resolvedDesktopCount}</strong>{' '}
                desktop{resolvedDesktopCount !== 1 ? 's' : ''}
              </>
            ) : (
              'every desktop'
            )}{' '}
            in <strong className="text-fg">{departmentName || 'this department'}</strong> ·{' '}
            {posture.shortSummary}
          </div>

          {(() => {
            const previewMode = previewModeId
              ? QUICK_MODES.find((m) => m.id === previewModeId)
              : null;
            if (!previewMode) return null;
            const customActiveRules = allRows.filter((r) => !r.isSystem);
            const conflictingRules =
              previewMode.policy === 'BLOCK_ALL'
                ? customActiveRules.filter((r) => r.action === 'ACCEPT')
                : customActiveRules.filter((r) => r.action !== 'ACCEPT');

            return (
              <div className="rounded-lg border border-accent/40 bg-surface-1 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-fg">
                      Previewing &ldquo;{previewMode.title}&rdquo; baseline
                    </div>
                    <p className="text-[11px] text-fg-muted mt-0.5">
                      {previewMode.description || 'Switching baseline updates default department traffic rules and restarts the bridge firewall.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() => setPreviewModeId(null)}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant={previewMode.risky ? 'destructive' : 'primary'}
                      size="sm"
                      icon={<Check size={13} />}
                      loading={applyingModeId === previewMode.id}
                      onClick={() => {
                        setPreviewModeId(null);
                        if (previewMode.risky) {
                          setPendingRiskyMode(previewMode);
                        } else {
                          applyQuickMode(previewMode);
                        }
                      }}
                    >
                      Apply Baseline
                    </Button>
                  </div>
                </div>

                {previewMode.risky || conflictingRules.length > 0 ? (
                  <div className="rounded-md border border-warning/40 bg-warning/10 p-3 flex items-start gap-2.5 text-xs">
                    <AlertTriangle size={15} className="text-warning shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <div className="font-bold text-fg">
                        {previewMode.risky
                          ? 'Warning: Open mode allows incoming traffic by default on this department subnet'
                          : `Review ${conflictingRules.length} existing custom ${conflictingRules.length === 1 ? 'rule' : 'rules'} alongside this baseline`}
                      </div>
                      {conflictingRules.length > 0 ? (
                        <ul className="space-y-0.5 text-fg-muted">
                          {conflictingRules.slice(0, 5).map((r) => (
                            <li key={r.id}>
                              • <strong className="text-fg">{r.displayName}</strong> ({r.action === 'ACCEPT' ? 'Allow' : 'Block'} {r.protocol.toUpperCase()} {formatFriendlyPort(r.port)}, #{r.priority})
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })()}
        </div>

        {posture.isOpenRisky ? (
          <Alert tone="warning" size="sm" icon={<AlertTriangle size={14} />}>
            Open mode allows incoming traffic by default. Use only for trusted
            development or lab networks.
          </Alert>
        ) : null}

        {isDeleting && deleteProgress.total > 0 ? (
          <LoadingOverlay label="Deleting rules…" progress={deleteProgress} />
        ) : viewMode === 'simple' ? (
          <ResponsiveStack direction="col" gap={3}>
            {/* 2. Bridge row(s) for INOUT (Both) rules */}
            {bothRows.map((row) => {
              const shadow = shadowById.get(row.id);
              return (
                <div
                  key={row.id}
                  className="rounded-xl border border-[color:var(--harbor-border-subtle)] bg-surface-raised px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <Badge tone="purple" icon={<ArrowLeftRight size={11} />}>
                      Both
                    </Badge>
                    <Badge tone={row.action === 'ACCEPT' ? 'success' : 'danger'}>
                      {row.action === 'ACCEPT' ? 'Allow' : 'Block'}
                    </Badge>
                    <span className="text-sm font-medium text-fg">
                      {row.displayName}
                    </span>
                    <span className="font-mono text-xs text-fg-subtle">
                      #{row.priority}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {shadow ? (
                      <>
                        <Badge tone="warning" icon={<AlertTriangle size={11} />}>
                          Bypassed by #{shadow.byRule.priority}
                        </Badge>
                        <Button
                          size="sm"
                          variant="secondary"
                          loading={movingId === row.id}
                          disabled={busy || !!movingId}
                          onClick={() => handleMoveAbove(row, shadow.suggestedPriority)}
                        >
                          Move above
                        </Button>
                      </>
                    ) : null}
                    {row.isSystem ? (
                      <Badge tone="neutral" icon={<Lock size={11} />}>
                        System
                      </Badge>
                    ) : (
                      <IconButton
                        size="sm"
                        variant="ghost"
                        label={`Delete ${row.displayName}`}
                        icon={<Trash2 size={14} />}
                        disabled={busy}
                        onClick={() => setRowDelete(row)}
                      />
                    )}
                  </div>
                </div>
              );
            })}

            {/* 3. Split Lanes: Coming In | Going Out */}
            <div className="rounded-xl border border-[color:var(--harbor-border-subtle)] bg-surface-raised p-4 relative">
              <ResponsiveGrid columns={{ base: 1, xl: 2 }} gap={6}>
                {/* Left Lane: Coming In */}
                <div className="flex flex-col gap-3 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                        <ArrowDown size={15} className="text-fg-muted" />
                        <span>Coming In</span>
                      </div>
                      <p className="text-xs text-fg-muted m-0 mt-0.5">
                        Traffic reaching your desktops
                      </p>
                    </div>
                    <Badge
                      tone={laneDefaults.incomingAllowed ? 'success' : 'danger'}
                      className="shrink-0"
                    >
                      {laneDefaults.incomingLabel}
                    </Badge>
                  </div>

                  <div className="flex flex-col gap-2">
                    {incomingRows.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[color:var(--harbor-border-subtle)] px-3 py-4 text-center text-xs text-fg-subtle">
                        No incoming exceptions — {laneDefaults.incomingLabel.toLowerCase()}.
                      </div>
                    ) : (
                      incomingRows.map((row) => (
                        <RuleLaneCard
                          key={row.id}
                          row={row}
                          shadow={shadowById.get(row.id)}
                          movingId={movingId}
                          disabled={busy}
                          onMoveAbove={handleMoveAbove}
                          onDelete={setRowDelete}
                        />
                      ))
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setCreateState({ open: true, direction: 'IN' })}
                    className="mt-auto rounded-lg border border-dashed border-[color:var(--harbor-border-default)] px-3 py-2 text-xs font-medium text-fg-muted hover:text-fg hover:border-accent/50 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Plus size={13} />
                    Add incoming rule
                  </button>
                </div>

                {/* Right Lane: Going Out */}
                <div className="flex flex-col gap-3 min-w-0 xl:border-l xl:border-[color:var(--harbor-border-subtle)] xl:pl-6">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-sm font-semibold text-fg">
                        <ArrowUp size={15} className="text-fg-muted" />
                        <span>Going Out</span>
                      </div>
                      <p className="text-xs text-fg-muted m-0 mt-0.5">
                        Traffic leaving your desktops
                      </p>
                    </div>
                    <Badge
                      tone={
                        laneDefaults.outgoingAllowed
                          ? 'success'
                          : policyCfgId === 'allow_internet'
                            ? 'info'
                            : 'danger'
                      }
                      className="shrink-0"
                    >
                      {laneDefaults.outgoingLabel}
                    </Badge>
                  </div>

                  <div className="flex flex-col gap-2">
                    {outgoingRows.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[color:var(--harbor-border-subtle)] px-3 py-4 text-center text-xs text-fg-subtle">
                        No outgoing exceptions — {laneDefaults.outgoingLabel.toLowerCase()}.
                      </div>
                    ) : (
                      outgoingRows.map((row) => (
                        <RuleLaneCard
                          key={row.id}
                          row={row}
                          shadow={shadowById.get(row.id)}
                          movingId={movingId}
                          disabled={busy}
                          onMoveAbove={handleMoveAbove}
                          onDelete={setRowDelete}
                        />
                      ))
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setCreateState({ open: true, direction: 'OUT' })}
                    className="mt-auto rounded-lg border border-dashed border-[color:var(--harbor-border-default)] px-3 py-2 text-xs font-medium text-fg-muted hover:text-fg hover:border-accent/50 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Plus size={13} />
                    Add outgoing rule
                  </button>
                </div>
              </ResponsiveGrid>
            </div>
          </ResponsiveStack>
        ) : (
          /* Technical Table View */
          <ResponsiveStack direction="col" gap={3}>
            {selectedIds.length > 0 ? (
              <div className="flex items-center justify-between rounded-lg border border-[color:var(--harbor-border-subtle)] bg-surface-raised px-3 py-2">
                <span className="text-xs text-fg-muted">
                  <strong className="text-fg">{selectedIds.length}</strong> selected
                </span>
                <Button
                  size="sm"
                  variant="destructive"
                  icon={<Trash2 size={13} />}
                  disabled={busy}
                  onClick={() => setBulkDeleteOpen(true)}
                >
                  Delete selected
                </Button>
              </div>
            ) : null}

            {visibleRows.length === 0 ? (
              <EmptyState
                variant="dashed"
                icon={<Shield size={18} />}
                title="No firewall rules"
                description="Apply a security pack or add your first custom rule."
                actions={
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<Plus size={14} />}
                    onClick={() => setCreateState({ open: true, direction: 'IN' })}
                  >
                    Add rule
                  </Button>
                }
              />
            ) : (
              <DataTable
                rows={visibleRows}
                columns={columns}
                rowId={(r) => r.id}
                selectable
                isRowSelectable={(r) => !r.isSystem}
                selected={selectedIds}
                onSelectionChange={setSelectedIds}
                rowActions={rowActions}
                defaultDensity="comfortable"
              />
            )}
          </ResponsiveStack>
        )}

        {/* 4. Subtle Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          {systemRuleCount > 0 ? (
            <Switch
              label={`Show built-in system rules (${systemRuleCount})`}
              checked={showSystemRules}
              onChange={(e) => setShowSystemRules(e.target.checked)}
            />
          ) : (
            <span />
          )}
          <span className="text-xs text-fg-subtle">
            Evaluated top-to-bottom by priority (1 → 1000)
          </span>
        </div>
      </ResponsiveStack>

      <PolicyEditor
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        department={department}
        onSaved={handlePolicySaved}
      />

      <ApplySecurityPackDialog
        open={packOpen}
        onClose={() => setPackOpen(false)}
        onApply={handleApplyPack}
        applying={applyingPack}
        departmentName={departmentName}
        desktopCount={resolvedDesktopCount}
        existingRules={rules}
      />

      <CreateDepartmentFirewallRuleDialog
        departmentId={departmentId}
        departmentName={departmentName}
        desktopCount={resolvedDesktopCount}
        defaultDirection={createState.direction}
        isOpen={createState.open}
        onClose={() => setCreateState((s) => ({ ...s, open: false }))}
        onSuccess={() => {
          setCreateState((s) => ({ ...s, open: false }));
          refetch();
        }}
        existingRules={rules}
      />

      <Dialog
        open={!!pendingRiskyMode}
        onClose={() => !applyingModeId && setPendingRiskyMode(null)}
        size="sm"
      >
        <DialogTitle>Switch to Open mode?</DialogTitle>
        <DialogDescription>
          Open mode allows all incoming and outgoing traffic to every desktop in
          this department. Only use this for trusted lab or development networks.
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
            ? `Remove "${rowDelete.displayName || 'this rule'}" from this department?`
            : 'Remove this rule?'}
        </DialogDescription>
        <DialogBody>
          <Alert tone="warning" size="sm" icon={<AlertTriangle size={14} />}>
            Desktops inheriting this rule will lose it immediately. You can undo
            from the toast notification right after deleting.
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
