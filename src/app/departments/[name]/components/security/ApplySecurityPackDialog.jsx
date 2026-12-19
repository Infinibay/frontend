'use client';

import { useMemo, useState } from 'react';
import { Check, Info, Plus, Shield } from 'lucide-react';
import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogDescription,
  DialogTitle,
} from '@infinibay/harbor';

import {
  FIREWALL_TEMPLATES,
  expandTemplateToRules,
} from '@/config/firewallTemplates';
import {
  PROFILE_META,
  computeSmartPriority,
  formatFriendlyPort,
  normalizeDirection,
} from './firewallUiHelpers';

const ApplySecurityPackDialog = ({
  open,
  onClose,
  onApply,
  applying,
  departmentName,
  desktopCount = 0,
  existingRules = [],
}) => {
  const [selectedId, setSelectedId] = useState(
    () => FIREWALL_TEMPLATES.find((t) => t.id === 'desktop-secure')?.id || FIREWALL_TEMPLATES[0]?.id || ''
  );

  const selectedTemplate = useMemo(
    () => FIREWALL_TEMPLATES.find((t) => t.id === selectedId) || FIREWALL_TEMPLATES[0] || null,
    [selectedId]
  );

  const previewRules = useMemo(() => {
    if (!selectedTemplate) return [];
    const expanded = expandTemplateToRules(selectedTemplate);
    return expanded.map((r) => {
      const smart = computeSmartPriority({
        action: r.action,
        direction: r.direction,
        existingRules,
      });
      const basePriority = r.priority ?? 200;
      const adjusted = smart.blocker && basePriority >= smart.blocker.priority;
      return {
        ...r,
        effectivePriority: adjusted ? smart.priority : basePriority,
        wasAdjusted: Boolean(adjusted),
        blockerPriority: smart.blocker?.priority ?? null,
        blockerName: smart.blocker?.displayName ?? null,
      };
    });
  }, [selectedTemplate, existingRules]);

  const anyAdjusted = previewRules.some((r) => r.wasAdjusted);
  const firstAdjusted = previewRules.find((r) => r.wasAdjusted);

  return (
    <Dialog
      open={!!open}
      onClose={() => !applying && onClose?.()}
      size="lg"
    >
      <DialogTitle>
        <span className="inline-flex items-center gap-2">
          <Shield size={16} className="text-accent" />
          <span>Apply security pack</span>
        </span>
      </DialogTitle>
      <DialogDescription>
        Preview exact rules before adding them to{' '}
        <strong className="text-fg">{departmentName || 'this department'}</strong>.
        Existing rules are kept — nothing is removed.
      </DialogDescription>

      <DialogBody>
        <div className="grid grid-cols-1 md:grid-cols-[15rem_1fr] gap-4 min-h-[300px]">
          {/* Left pack list */}
          <div className="flex flex-col gap-1.5">
            {FIREWALL_TEMPLATES.map((tpl) => {
              const meta = PROFILE_META[tpl.id] || {};
              const Icon = meta.icon || Shield;
              const count = expandTemplateToRules(tpl).length;
              const active = tpl.id === selectedTemplate?.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  disabled={applying}
                  onClick={() => setSelectedId(tpl.id)}
                  className={`text-left rounded-lg border px-3 py-2.5 transition-colors flex items-start justify-between gap-2 disabled:opacity-60 ${
                    active
                      ? 'border-accent bg-accent/10'
                      : 'border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] hover:border-accent/40'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <Icon
                      size={14}
                      className={`mt-0.5 shrink-0 ${active ? 'text-accent' : 'text-fg-muted'}`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-fg truncate">
                        {tpl.displayName}
                      </div>
                      <div className="text-[11px] text-fg-muted">
                        {count} rule{count !== 1 ? 's' : ''}
                      </div>
                    </div>
                  </div>
                  {active ? <Check size={13} className="text-accent mt-0.5 shrink-0" /> : null}
                </button>
              );
            })}
          </div>

          {/* Right preview diff */}
          <div className="rounded-xl border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] p-3.5 flex flex-col gap-3 min-w-0">
            {selectedTemplate ? (
              <>
                <div>
                  <div className="text-sm font-semibold text-fg">
                    Preview: {selectedTemplate.displayName}
                  </div>
                  <div className="text-[11px] font-medium uppercase tracking-wide text-fg-subtle mt-0.5">
                    {previewRules.length} rule{previewRules.length !== 1 ? 's' : ''} to add ·{' '}
                    {desktopCount > 0
                      ? `Applies to all ${desktopCount} desktop${desktopCount !== 1 ? 's' : ''}`
                      : 'Applies to all desktops in department'}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 max-h-[260px] overflow-y-auto pr-1">
                  {previewRules.map((rule, idx) => {
                    const dir = normalizeDirection(rule.direction);
                    const dirLabel = dir === 'IN' ? '↓ Incoming' : dir === 'OUT' ? '↑ Outgoing' : '⇄ Both';
                    const port = rule.dstPortStart
                      ? rule.dstPortEnd && rule.dstPortEnd !== rule.dstPortStart
                        ? `${rule.dstPortStart}–${rule.dstPortEnd}`
                        : formatFriendlyPort(rule.dstPortStart)
                      : 'All ports';
                    return (
                      <div
                        key={`${rule.name}-${idx}`}
                        className="rounded-md border border-[color:var(--harbor-border-subtle)] bg-surface-raised px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-wrap">
                          <Plus size={12} className="text-success shrink-0" />
                          <Badge tone={rule.action === 'ACCEPT' ? 'success' : 'danger'}>
                            {rule.action === 'ACCEPT' ? 'Allow' : 'Block'}
                          </Badge>
                          <span className="text-fg-muted whitespace-nowrap">{dirLabel}</span>
                          <span className="font-medium text-fg truncate">{rule.name}</span>
                          <span className="font-mono text-[11px] text-fg-subtle whitespace-nowrap">
                            {String(rule.protocol || 'all').toUpperCase()} {port}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-fg-muted shrink-0">
                          #{rule.effectivePriority}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {anyAdjusted && firstAdjusted ? (
                  <div className="rounded-md border border-warning/30 bg-warning/10 px-2.5 py-1.5 text-[11px] text-fg-muted flex items-center gap-2">
                    <Info size={13} className="text-warning shrink-0" />
                    <span>
                      Conflicting block rules are automatically placed at{' '}
                      <strong className="text-fg">#{firstAdjusted.effectivePriority}</strong>{' '}
                      (above {firstAdjusted.blockerName} #{firstAdjusted.blockerPriority}).
                    </span>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        </div>
      </DialogBody>

      <DialogButtons align="between">
        <span className="text-xs text-fg-subtle">
          Reversible: each added rule can be removed individually.
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={applying}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={applying}
            disabled={applying || !selectedTemplate || previewRules.length === 0}
            onClick={() => selectedTemplate && onApply?.(selectedTemplate, previewRules)}
          >
            {applying
              ? 'Applying…'
              : `Apply ${previewRules.length} rule${previewRules.length !== 1 ? 's' : ''}`}
          </Button>
        </div>
      </DialogButtons>
    </Dialog>
  );
};

export default ApplySecurityPackDialog;
