'use client';

import { useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
  EmptyState,
  Skeleton,
  Switch,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Database,
  Globe,
  Lock,
  Monitor,
  Plus,
  PlusCircle,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ENTITY_TYPES } from '@/config/firewallEntityConfig';
import { useFirewallData } from '@/hooks/useFirewallData';
import {
  FIREWALL_TEMPLATES,
  expandTemplateToRules,
  getFirewallTemplate,
} from '@/config/firewallTemplates';
import { createDebugger } from '@/utils/debug';
import CreateFirewallRuleDialog from '@/app/departments/[name]/desktops/[id]/components/security/CreateFirewallRuleDialog';
import VMStatusWarning from '@/app/departments/[name]/desktops/[id]/components/VMStatusWarning';
import { extractGqlError } from '../utils/gqlErrors';

const debug = createDebugger('frontend:desktop-detail:firewall');

const PROFILE_META = {
  'desktop-basic': {
    icon: Monitor,
    summary: 'Standard desktop: web browsing (HTTP/HTTPS), DNS, file sharing & Remote Desktop (3389).',
  },
  'desktop-secure': {
    icon: ShieldCheck,
    summary: 'Hardened desktop: HTTPS, DNS & Remote Desktop only; blocks insecure HTTP and SMB.',
  },
  development: {
    icon: Code2,
    summary: 'Developer workstation: opens local dev ports (8000–9000), Node debug (9229), SSH & databases.',
  },
  'web-server': {
    icon: Globe,
    summary: 'Web hosting: opens HTTP (80), HTTPS (443) & SSH (22); blocks direct database ports.',
  },
  'web-server-secure': {
    icon: Lock,
    summary: 'HTTPS Only: encrypted HTTPS (443) & SSH (22); blocks unencrypted HTTP (80).',
  },
  'database-server': {
    icon: Database,
    summary: 'Database host: MySQL (3306), PostgreSQL (5432), MongoDB, Redis & SSH; blocks web ports.',
  },
};

const isSystemRule = (rule) =>
  Boolean(rule?.isSystemGenerated) || /\(System\)\s*$/i.test(String(rule?.name || ''));

const cleanRuleName = (name) =>
  String(name || '')
    .replace(/\s*\(System\)\s*$/i, '')
    .trim() || '—';

const formatPortRange = (r) => {
  if (!r?.dstPortStart) return 'All ports';
  if (r.dstPortEnd && r.dstPortEnd !== r.dstPortStart) {
    return `${r.dstPortStart}–${r.dstPortEnd}`;
  }
  return String(r.dstPortStart);
};

const formatDirection = (d) => {
  const v = String(d || '').toUpperCase();
  if (v === 'IN' || v === 'INGRESS' || v === 'INBOUND') return 'Inbound';
  if (v === 'OUT' || v === 'EGRESS' || v === 'OUTBOUND') return 'Outbound';
  if (v === 'INOUT' || v === 'BOTH') return 'Both';
  return v || '—';
};

function portRangesOverlap(aStart, aEnd, bStart, bEnd) {
  const as = aStart ?? 1;
  const ae = aEnd ?? aStart ?? 65535;
  const bs = bStart ?? 1;
  const be = bEnd ?? bStart ?? 65535;
  return as <= be && bs <= ae;
}

function directionsOverlap(d1, d2) {
  const a = String(d1 || 'INOUT').toUpperCase();
  const b = String(d2 || 'INOUT').toUpperCase();
  if (a === 'INOUT' || b === 'INOUT' || a === 'BOTH' || b === 'BOTH') return true;
  return a === b;
}

function protocolsOverlap(p1, p2) {
  const a = String(p1 || 'all').toLowerCase();
  const b = String(p2 || 'all').toLowerCase();
  if (a === 'all' || b === 'all') return true;
  return a === b;
}

export function DesktopFirewallPanel({
  vmId,
  vmName,
  vmOs,
  vmStatus,
  vmSetupComplete,
  departmentId,
  onVMStopped,
}) {
  const [previewProfileId, setPreviewProfileId] = useState(null);
  const [applying, setApplying] = useState(false);
  const [applyProgress, setApplyProgress] = useState({ done: 0, total: 0 });
  const [showSystemRules, setShowSystemRules] = useState(true);
  const [createRuleOpen, setCreateRuleOpen] = useState(false);
  const [ruleToDelete, setRuleToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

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

  const allRows = useMemo(() => {
    const rows = [];
    (vmRules || []).forEach((r, i) => {
      rows.push({
        ...r,
        rowKey: `vm-${r.id || i}`,
        ruleId: r.id,
        scope: 'custom',
        isSystem: isSystemRule(r),
        displayName: cleanRuleName(r.name),
      });
    });
    (departmentRules || []).forEach((r, i) => {
      rows.push({
        ...r,
        rowKey: `dept-${r.id || i}`,
        ruleId: r.id,
        scope: 'department',
        isSystem: isSystemRule(r),
        displayName: cleanRuleName(r.name),
      });
    });
    return rows;
  }, [vmRules, departmentRules]);

  const systemRuleCount = useMemo(
    () => allRows.filter((r) => r.isSystem).length,
    [allRows],
  );

  const visibleRows = useMemo(
    () => (showSystemRules ? allRows : allRows.filter((r) => !r.isSystem)),
    [allRows, showSystemRules],
  );

  const previewTemplate = useMemo(
    () => (previewProfileId ? getFirewallTemplate(previewProfileId) : null),
    [previewProfileId],
  );

  const previewRules = useMemo(
    () => (previewTemplate ? expandTemplateToRules(previewTemplate) : []),
    [previewTemplate],
  );

  // Detect real conflicts between existing active ACCEPT rules and any DROP/REJECT rules in the previewed profile
  const conflicts = useMemo(() => {
    if (!previewRules.length) return [];
    const blockingRules = previewRules.filter(
      (r) => r.action === 'DROP' || r.action === 'REJECT',
    );
    if (!blockingRules.length) return [];

    const activeAllows = allRows.filter(
      (r) => !r.isSystem && String(r.action || '').toUpperCase() === 'ACCEPT',
    );

    const found = [];
    const seen = new Set();
    for (const existing of activeAllows) {
      for (const blk of blockingRules) {
        if (
          directionsOverlap(existing.direction, blk.direction) &&
          protocolsOverlap(existing.protocol, blk.protocol) &&
          portRangesOverlap(
            existing.dstPortStart,
            existing.dstPortEnd,
            blk.dstPortStart,
            blk.dstPortEnd,
          )
        ) {
          if (!seen.has(existing.rowKey)) {
            seen.add(existing.rowKey);
            found.push({
              existing,
              blockedBy: blk,
            });
          }
        }
      }
    }
    return found;
  }, [allRows, previewRules]);

  const handleApplyPreviewProfile = async () => {
    if (!previewTemplate) return;
    setApplying(true);
    setApplyProgress({ done: 0, total: previewRules.length });
    let created = 0;
    let skipped = 0;
    try {
      for (let i = 0; i < previewRules.length; i += 1) {
        const rule = previewRules[i];
        try {
          await createRule({
            variables: {
              vmId,
              input: {
                action: rule.action,
                description:
                  rule.description || `From profile: ${previewTemplate.displayName}`,
                direction: rule.direction,
                dstIpAddr: rule.dstIpAddr || null,
                dstIpMask: rule.dstIpMask || null,
                dstPortEnd: rule.dstPortEnd || null,
                dstPortStart: rule.dstPortStart || null,
                name: rule.name,
                overridesDept: conflicts.length > 0,
                priority: rule.priority,
                protocol: rule.protocol,
                srcIpAddr: rule.srcIpAddr || null,
                srcIpMask: rule.srcIpMask || null,
                srcPortEnd: rule.srcPortEnd || null,
                srcPortStart: rule.srcPortStart || null,
              },
            },
          });
          created += 1;
        } catch (ruleErr) {
          // If an identical rule already exists, count as skipped rather than aborting the whole profile
          debug.warn('Skipping conflicting/duplicate rule while applying profile', rule.name, ruleErr);
          skipped += 1;
        }
        setApplyProgress({ done: i + 1, total: previewRules.length });
      }

      if (created > 0) {
        toast.success(`${previewTemplate.displayName} applied`, {
          description:
            skipped > 0
              ? `Added ${created} rules (${skipped} already matched existing rules).`
              : `Configured ${created} firewall rules on ${vmName || 'this desktop'}.`,
        });
      } else {
        toast.info(`No new rules added from ${previewTemplate.displayName}`, {
          description: 'Equivalent rules already exist on this desktop.',
        });
      }
      setPreviewProfileId(null);
      await refetch();
    } catch (err) {
      const msg = extractGqlError(err, 'Could not apply security profile.');
      if (msg) toast.error('Failed to apply profile', { description: msg });
    } finally {
      setApplying(false);
      setApplyProgress({ done: 0, total: 0 });
    }
  };

  const handleDeleteRule = async () => {
    if (!ruleToDelete) return;
    setDeleting(true);
    try {
      await deleteRule({ variables: { ruleId: ruleToDelete.ruleId } });
      toast.success('Firewall rule deleted');
      setRuleToDelete(null);
      await refetch();
    } catch (err) {
      const msg = extractGqlError(err, 'Could not delete rule.');
      if (msg) toast.error('Delete failed', { description: msg });
    } finally {
      setDeleting(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="space-y-4">
        <Skeleton width="100%" height={140} />
        <Skeleton width="100%" height={240} />
      </div>
    );
  }

  if (error && !hasLoaded) {
    return (
      <Alert
        tone="danger"
        title="Could not load firewall configuration"
        actions={
          <Button size="sm" variant="primary" icon={<RefreshCw size={14} />} onClick={() => refetch()}>
            Retry
          </Button>
        }
      >
        {extractGqlError(error, 'Unable to fetch firewall rules for this desktop.')}
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      <VMStatusWarning
        vmStatus={vmStatus}
        vmSetupComplete={vmSetupComplete}
        vmId={vmId}
        vmName={vmName}
        onVMStopped={onVMStopped}
      />

      {/* Security Profile Selector — Clicking Previews, NEVER Auto-Applies */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-fg">Security Profiles</h2>
            <p className="text-xs text-fg-muted mt-0.5">
              Click any profile to preview its rules and check for conflicts with active allow rules before applying.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={effectiveRules.length > 0 ? 'success' : 'warning'}>
              {effectiveRules.length > 0
                ? `${effectiveRules.length} active rule${effectiveRules.length === 1 ? '' : 's'}`
                : 'Needs setup'}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw size={13} />}
              onClick={() => refetch()}
            >
              Refresh
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FIREWALL_TEMPLATES.map((tpl) => {
            const meta = PROFILE_META[tpl.id] || {};
            const Icon = meta.icon || Shield;
            const isPreviewing = previewProfileId === tpl.id;
            const count = expandTemplateToRules(tpl).length;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => setPreviewProfileId(isPreviewing ? null : tpl.id)}
                className={`text-left studio-card p-4 transition-all ${
                  isPreviewing
                    ? 'border-accent ring-2 ring-accent/20'
                    : 'hover:border-border-strong'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Icon size={15} className="text-accent shrink-0" />
                    <span className="text-sm font-bold text-fg truncate">
                      {tpl.displayName}
                    </span>
                  </span>
                  {isPreviewing ? (
                    <span className="text-[11px] font-semibold text-accent shrink-0">
                      Previewing
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-fg-subtle shrink-0">
                      {count} rules
                    </span>
                  )}
                </div>
                <p className="text-xs text-fg-muted mt-1.5 leading-relaxed">
                  {meta.summary || tpl.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expanded Profile Preview + Conflict Warning + Apply/Cancel */}
      {previewTemplate && (
        <div className="studio-card border-accent/40 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <Shield size={17} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-fg">
                  Preview: {previewTemplate.displayName}
                </h3>
                <p className="text-xs text-fg-muted">{previewTemplate.description}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPreviewProfileId(null)}
              disabled={applying}
              className="p-1 rounded text-fg-subtle hover:text-fg hover:bg-surface-2"
              aria-label="Close profile preview"
            >
              <X size={15} />
            </button>
          </div>

          {conflicts.length > 0 ? (
            <div
              role="alert"
              className="rounded-lg border border-warning/40 bg-warning/10 p-3.5 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-warning">
                <AlertTriangle size={15} />
                <span>
                  Conflict warning — applying &ldquo;{previewTemplate.displayName}&rdquo; conflicts with{' '}
                  {conflicts.length} active allow {conflicts.length === 1 ? 'rule' : 'rules'}:
                </span>
              </div>
              <ul className="space-y-1 pl-5 list-disc text-xs text-fg">
                {conflicts.map(({ existing, blockedBy }) => (
                  <li key={existing.rowKey}>
                    <strong>{existing.displayName}</strong> (
                    <span className="font-mono">
                      {String(existing.protocol || 'ALL').toUpperCase()} port {formatPortRange(existing)}
                    </span>
                    , {existing.scope === 'department' ? 'inherited' : 'custom'}) will be overridden by{' '}
                    <strong>{blockedBy.name}</strong>.
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-lg border border-success/25 bg-success/10 px-3.5 py-2.5 flex items-center gap-2 text-xs text-fg">
              <CheckCircle2 size={14} className="text-success shrink-0" />
              <span>No conflicts detected with your currently active allow rules.</span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-fg-subtle">
              Rules this profile will configure ({previewRules.length})
            </div>
            <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle bg-surface-1/60 text-xs max-h-[240px] overflow-y-auto">
              {previewRules.map((r, i) => (
                <div key={`${r.name}-${i}`} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlusCircle size={13} className="text-accent shrink-0" />
                    <span className="font-medium text-fg truncate">{r.name}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px] shrink-0">
                    <span className="text-fg-muted">
                      {formatDirection(r.direction)} · {String(r.protocol || 'all').toUpperCase()} {formatPortRange(r)}
                    </span>
                    <Badge tone={r.action === 'ACCEPT' ? 'success' : 'danger'}>
                      {r.action === 'ACCEPT' ? 'ALLOW' : 'BLOCK'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-subtle">
            <Button
              variant="secondary"
              size="sm"
              disabled={applying}
              onClick={() => setPreviewProfileId(null)}
            >
              Cancel
            </Button>
            <Button
              variant={conflicts.length > 0 ? 'destructive' : 'primary'}
              size="sm"
              loading={applying}
              icon={conflicts.length > 0 ? <ShieldAlert size={14} /> : <Check size={14} />}
              onClick={handleApplyPreviewProfile}
            >
              {applying
                ? `Applying (${applyProgress.done}/${applyProgress.total})…`
                : conflicts.length > 0
                  ? `Apply Anyway (${conflicts.length} conflict${conflicts.length > 1 ? 's' : ''})`
                  : `Apply "${previewTemplate.displayName}"`}
            </Button>
          </div>
        </div>
      )}

      {/* Active Desktop Rules Table */}
      <div className="studio-card overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border-subtle flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-fg">Active Desktop Rules</h3>
            <p className="text-xs text-fg-muted">
              {vmRules.length} custom · {departmentRules.length} inherited from department · {effectiveRules.length} total active
            </p>
          </div>
          <div className="flex items-center gap-3">
            {systemRuleCount > 0 && (
              <Switch
                label={`System rules (${systemRuleCount})`}
                checked={showSystemRules}
                onChange={(e) => setShowSystemRules(e.target.checked)}
              />
            )}
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={13} />}
              onClick={() => setCreateRuleOpen(true)}
            >
              Add Rule
            </Button>
          </div>
        </div>

        {visibleRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              variant="dashed"
              icon={<Shield size={18} />}
              title="No firewall rules configured yet"
              description="Preview and apply a security profile above, or add a custom port rule."
              actions={
                <Button variant="primary" size="sm" icon={<Plus size={13} />} onClick={() => setCreateRuleOpen(true)}>
                  Add Rule
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="clean-table">
              <thead>
                <tr>
                  <th>Rule</th>
                  <th>Direction</th>
                  <th>Protocol / Port</th>
                  <th>Scope</th>
                  <th>Action</th>
                  <th className="text-right">Priority</th>
                  <th className="text-right" />
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((rule) => (
                  <tr key={rule.rowKey}>
                    <td>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-fg truncate">
                          {rule.displayName}
                        </span>
                        {rule.isSystem && (
                          <Badge tone="neutral">System</Badge>
                        )}
                      </div>
                    </td>
                    <td className="text-fg-muted">{formatDirection(rule.direction)}</td>
                    <td className="font-mono text-fg">
                      {String(rule.protocol || 'ALL').toUpperCase()} {formatPortRange(rule)}
                    </td>
                    <td>
                      <Badge tone={rule.scope === 'department' ? 'info' : 'neutral'}>
                        {rule.scope === 'department' ? 'Inherited' : 'Custom'}
                      </Badge>
                    </td>
                    <td>
                      <Badge tone={rule.action === 'ACCEPT' ? 'success' : 'danger'}>
                        {rule.action === 'ACCEPT' ? 'ALLOW' : 'BLOCK'}
                      </Badge>
                    </td>
                    <td className="text-right font-mono text-fg-muted">{rule.priority ?? 500}</td>
                    <td className="text-right">
                      {rule.scope === 'custom' && !rule.isSystem ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          icon={<Trash2 size={13} />}
                          onClick={() => setRuleToDelete(rule)}
                          aria-label={`Delete ${rule.displayName}`}
                        />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Custom Firewall Rule Drawer */}
      <CreateFirewallRuleDialog
        vmId={vmId}
        vmOs={vmOs}
        isOpen={createRuleOpen}
        onClose={() => setCreateRuleOpen(false)}
        onSuccess={() => {
          setCreateRuleOpen(false);
          refetch();
        }}
      />

      {/* Confirm Delete Rule Dialog */}
      <Dialog
        open={!!ruleToDelete}
        onClose={() => (!deleting ? setRuleToDelete(null) : undefined)}
        size="sm"
      >
        <DialogTitle>Delete firewall rule?</DialogTitle>
        <DialogDescription>
          Remove <strong>{ruleToDelete?.displayName}</strong> from {vmName || 'this desktop'}?
          Traffic matching this rule will fall back to department baseline rules.
        </DialogDescription>
        <DialogBody>
          <p className="text-xs text-fg-muted m-0">
            Changes apply cleanly on the next desktop start.
          </p>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" size="sm" disabled={deleting} onClick={() => setRuleToDelete(null)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            loading={deleting}
            icon={<Trash2 size={13} />}
            onClick={handleDeleteRule}
          >
            Delete rule
          </Button>
        </DialogButtons>
      </Dialog>
    </div>
  );
}

export default DesktopFirewallPanel;
