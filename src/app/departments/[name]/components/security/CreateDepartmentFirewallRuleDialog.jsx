'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Check,
  Info,
  ShieldPlus,
  X,
} from 'lucide-react';
import {
  Button,
  Drawer,
  FormField,
  ResponsiveGrid,
  ResponsiveStack,
  SegmentedControl,
  TextField,
  Textarea,
} from '@infinibay/harbor';
import { StudioSelect } from '@/components/common/StudioSelect';
import { toast } from 'sonner';

import { useCreateDepartmentFirewallRuleMutation } from '@/gql/hooks';
import { createDebugger } from '@/utils/debug';
import { SERVICE_PRESETS } from '@/config/servicePresets';
import {
  SENSITIVE_INCOMING_PORTS,
  computeSmartPriority,
  findShadowingRule,
  formatFriendlyPort,
  parseCidr,
  shapeRules,
} from './firewallUiHelpers';

const debug = createDebugger(
  'frontend:components:create-dept-firewall-rule-dialog'
);

const POPULAR_CHIPS = [
  { id: 'https', label: 'HTTPS' },
  { id: 'http', label: 'HTTP' },
  { id: 'ssh', label: 'SSH' },
  { id: 'rdp', label: 'RDP' },
  { id: 'ftp', label: 'FTP' },
  { id: 'postgresql', label: 'PostgreSQL' },
  { id: 'mysql', label: 'MySQL' },
];

const PROTOCOL_OPTIONS = [
  { value: 'TCP', label: 'TCP (apps & web)' },
  { value: 'UDP', label: 'UDP (DNS, streaming, games)' },
  { value: 'ICMP', label: 'ICMP (ping)' },
  { value: 'ALL', label: 'ALL protocols' },
];

const makeInitialForm = (defaultDirection = 'IN') => ({
  name: '',
  description: '',
  action: 'ACCEPT',
  direction: defaultDirection || 'IN',
  protocol: 'TCP',
  dstPortStart: '',
  dstPortEnd: '',
  cidr: '',
  priority: '',
  priorityTouched: false,
});

const CreateDepartmentFirewallRuleDialog = ({
  departmentId,
  departmentName,
  desktopCount = 0,
  defaultDirection = 'IN',
  isOpen,
  onClose,
  onSuccess,
  existingRules = [],
}) => {
  const [mode, setMode] = useState('simple');
  const [form, setForm] = useState(() => makeInitialForm(defaultDirection));
  const [errors, setErrors] = useState({});
  const [selectedPreset, setSelectedPreset] = useState('');

  const [createRule, { loading }] = useCreateDepartmentFirewallRuleMutation();

  // Sync defaultDirection whenever the drawer opens from a lane button.
  useEffect(() => {
    if (isOpen) {
      setForm(makeInitialForm(defaultDirection));
      setSelectedPreset('');
      setErrors({});
      setMode('simple');
    }
  }, [isOpen, defaultDirection]);

  const presetOptions = useMemo(
    () => [
      { value: '', label: 'Select a service…' },
      ...SERVICE_PRESETS.map((p) => ({
        value: p.id,
        label: `${p.displayName} · ${p.category}`,
      })),
    ],
    []
  );

  const smartPriority = useMemo(
    () =>
      computeSmartPriority({
        action: form.action,
        direction: form.direction,
        existingRules,
      }),
    [form.action, form.direction, existingRules]
  );

  const effectivePriority = useMemo(() => {
    if (mode === 'advanced' && form.priorityTouched && form.priority !== '') {
      const n = Number(form.priority);
      return Number.isFinite(n) ? Math.round(n) : smartPriority.priority;
    }
    return smartPriority.priority;
  }, [mode, form.priorityTouched, form.priority, smartPriority.priority]);

  const sortedExisting = useMemo(
    () => shapeRules(existingRules).sort((a, b) => a.priority - b.priority),
    [existingRules]
  );

  const parsedCidr = useMemo(() => parseCidr(form.cidr), [form.cidr]);

  const candidateShadow = useMemo(() => {
    const startPort = form.dstPortStart ? Number(form.dstPortStart) : null;
    const endPort = form.dstPortEnd ? Number(form.dstPortEnd) : startPort;
    return findShadowingRule(
      {
        id: '__new__',
        isSystem: false,
        action: form.action,
        directionNorm: form.direction,
        protocol: String(form.protocol || 'tcp').toLowerCase(),
        dstPortStart: Number.isFinite(startPort) ? startPort : null,
        dstPortEnd: Number.isFinite(endPort) ? endPort : null,
        srcIpAddr: form.direction === 'IN' ? parsedCidr.ip : null,
        dstIpAddr: form.direction === 'OUT' ? parsedCidr.ip : null,
        priority: effectivePriority,
      },
      sortedExisting
    );
  }, [
    form.action,
    form.direction,
    form.protocol,
    form.dstPortStart,
    form.dstPortEnd,
    parsedCidr.ip,
    effectivePriority,
    sortedExisting,
  ]);

  const isSensitiveOpenToAll = useMemo(() => {
    if (form.action !== 'ACCEPT') return false;
    if (form.direction === 'OUT') return false;
    if (parsedCidr.ip) return false;
    const port = Number(form.dstPortStart);
    return Number.isFinite(port) && SENSITIVE_INCOMING_PORTS.has(port);
  }, [form.action, form.direction, parsedCidr.ip, form.dstPortStart]);

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleActionChange = (nextAction) => {
    const preset = selectedPreset
      ? SERVICE_PRESETS.find((p) => p.id === selectedPreset)
      : null;
    const nextPatch = { action: nextAction };
    if (preset && (!form.name || form.name === `Allow ${preset.displayName}` || form.name === `Block ${preset.displayName}`)) {
      nextPatch.name = `${nextAction === 'ACCEPT' ? 'Allow' : 'Block'} ${preset.displayName}`;
    }
    update(nextPatch);
  };

  const handlePresetChange = (presetId) => {
    setSelectedPreset(presetId);
    if (presetId) {
      clearFieldError('preset');
      clearFieldError('name');
    }
    if (!presetId) return;
    const preset = SERVICE_PRESETS.find((p) => p.id === presetId);
    if (!preset || !preset.rules.length) return;
    const r = preset.rules[0];
    const verb = form.action === 'ACCEPT' ? 'Allow' : 'Block';
    update({
      name: `${verb} ${preset.displayName}`,
      description: preset.description || '',
      protocol: String(r.protocol || 'TCP').toUpperCase(),
      dstPortStart: r.port?.toString() || r.portRange?.start?.toString() || '',
      dstPortEnd: r.port?.toString() || r.portRange?.end?.toString() || '',
    });
  };

  const buildPresetRuleInput = (rule, shared, disambiguate) => {
    const start = rule.port ?? rule.portRange?.start ?? null;
    const rangeEnd =
      rule.portRange && rule.portRange.end !== rule.portRange.start
        ? rule.portRange.end
        : null;
    const suffix = disambiguate
      ? ` (${String(rule.protocol || 'tcp').toUpperCase()} ${start ?? 'any'})`
      : '';
    return {
      name: `${shared.name}${suffix}`,
      description: shared.description || rule.description || null,
      action: shared.action,
      direction: shared.direction,
      priority: shared.priority,
      protocol: String(rule.protocol || 'tcp').toLowerCase(),
      dstPortStart: start,
      dstPortEnd: rangeEnd,
      srcIpAddr: shared.direction === 'IN' ? shared.cidr.ip : null,
      srcIpMask: shared.direction === 'IN' ? shared.cidr.mask : null,
      dstIpAddr: shared.direction === 'OUT' ? shared.cidr.ip : null,
      dstIpMask: shared.direction === 'OUT' ? shared.cidr.mask : null,
    };
  };

  const isDuplicateRule = (input) =>
    existingRules.some(
      (ex) =>
        (ex.protocol || '').toLowerCase() === input.protocol &&
        ex.direction === input.direction &&
        (ex.dstPortStart ?? null) === (input.dstPortStart ?? null) &&
        (ex.dstPortEnd ?? null) === (input.dstPortEnd ?? null) &&
        (ex.srcIpAddr ?? null) === (input.srcIpAddr ?? null) &&
        (ex.dstIpAddr ?? null) === (input.dstIpAddr ?? null) &&
        ex.action === input.action
    );

  const validateForm = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Give this rule a short name';
    if (mode === 'simple' && !selectedPreset) {
      next.preset = 'Pick a service chip, select one from the list, or switch to Advanced';
    }
    if (!parsedCidr.valid) {
      next.cidr = 'Enter a valid IP or CIDR (e.g. 203.0.113.0/24 or 10.10.1.5)';
    }
    if (mode === 'advanced') {
      const ds = Number(form.dstPortStart);
      const de = Number(form.dstPortEnd);
      if (form.dstPortStart && (isNaN(ds) || ds < 1 || ds > 65535)) {
        next.dstPortStart = 'Port must be between 1 and 65535';
      }
      if (form.dstPortEnd && (isNaN(de) || de < 1 || de > 65535)) {
        next.dstPortEnd = 'Port must be between 1 and 65535';
      }
      if (form.dstPortStart && form.dstPortEnd && ds > de) {
        next.dstPortEnd = 'End port must be ≥ start port';
      }
      if (form.priorityTouched) {
        const p = Number(form.priority);
        if (!form.priority || isNaN(p) || p < 1 || p > 1000) {
          next.priority = 'Enter a number between 1 and 1000';
        }
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleClose = () => {
    onClose?.();
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    if (mode === 'simple') {
      const preset = SERVICE_PRESETS.find((p) => p.id === selectedPreset);
      if (!preset || !preset.rules.length) {
        setErrors((prev) => ({ ...prev, preset: 'Pick a service first' }));
        return;
      }
      const shared = {
        name: form.name.trim(),
        description: form.description || preset.description || null,
        action: form.action,
        direction: form.direction,
        priority: smartPriority.priority,
        cidr: parsedCidr,
      };
      const multi = preset.rules.length > 1;
      const intended = preset.rules.map((rule) =>
        buildPresetRuleInput(rule, shared, multi)
      );
      const toCreate = intended.filter((input) => !isDuplicateRule(input));
      const skipped = intended.length - toCreate.length;

      if (toCreate.length === 0) {
        toast.error('Those rules already exist for this department.');
        return;
      }

      try {
        for (const input of toCreate) {
          await createRule({ variables: { departmentId, input } });
        }
        const created = toCreate.length;
        toast.success(
          `${created} rule${created !== 1 ? 's' : ''} created` +
            (skipped ? ` · ${skipped} already existed` : '')
        );
        onSuccess?.();
      } catch (err) {
        debug.error('Failed to create preset rule:', err);
        toast.error(`Could not create rule: ${err.message || err}`);
      }
      return;
    }

    try {
      const input = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        action: form.action,
        direction: form.direction,
        priority: effectivePriority,
        protocol: String(form.protocol || 'tcp').toLowerCase(),
        dstPortStart: form.dstPortStart ? parseInt(form.dstPortStart, 10) : null,
        dstPortEnd: form.dstPortEnd ? parseInt(form.dstPortEnd, 10) : null,
        srcIpAddr: form.direction === 'IN' ? parsedCidr.ip : null,
        srcIpMask: form.direction === 'IN' ? parsedCidr.mask : null,
        dstIpAddr: form.direction === 'OUT' ? parsedCidr.ip : null,
        dstIpMask: form.direction === 'OUT' ? parsedCidr.mask : null,
      };
      if (isDuplicateRule(input)) {
        toast.error('A matching rule already exists for this department.');
        return;
      }
      await createRule({ variables: { departmentId, input } });
      toast.success('Department firewall rule created');
      onSuccess?.();
    } catch (err) {
      debug.error('Failed to create department firewall rule:', err);
      toast.error(`Could not create rule: ${err.message || err}`);
    }
  };

  // Live plain-English sentence preview
  const isAllow = form.action === 'ACCEPT';
  const targetScope =
    desktopCount > 0
      ? `all ${desktopCount} desktop${desktopCount !== 1 ? 's' : ''} in ${departmentName || 'this department'}`
      : `all desktops in ${departmentName || 'this department'}`;
  const serviceText = (() => {
    const preset = selectedPreset
      ? SERVICE_PRESETS.find((p) => p.id === selectedPreset)
      : null;
    if (preset && mode === 'simple') {
      const p = form.dstPortStart ? ` (${form.protocol} ${form.dstPortStart})` : '';
      return `${preset.displayName}${p}`;
    }
    if (form.protocol === 'ICMP') return 'ICMP (ping)';
    if (form.protocol === 'ALL') return 'all protocols & ports';
    if (form.dstPortStart) {
      const range =
        form.dstPortEnd && form.dstPortEnd !== form.dstPortStart
          ? `${form.dstPortStart}–${form.dstPortEnd}`
          : formatFriendlyPort(form.dstPortStart);
      return `${form.protocol} ${range}`;
    }
    return `${form.protocol} (all ports)`;
  })();
  const peerText = parsedCidr.ip ? `${parsedCidr.ip}/${parsedCidr.mask}` : 'anywhere';
  const previewSentence =
    form.direction === 'IN'
      ? `${isAllow ? 'Allow' : 'Block'} incoming ${serviceText} traffic from ${peerText} to ${targetScope}.`
      : form.direction === 'OUT'
        ? `${isAllow ? 'Allow' : 'Block'} outgoing ${serviceText} traffic from ${targetScope} to ${peerText}.`
        : `${isAllow ? 'Allow' : 'Block'} bidirectional ${serviceText} traffic for ${targetScope}.`;

  const cidrLabel =
    form.direction === 'OUT'
      ? 'Destination IP / CIDR'
      : 'Source IP / CIDR';

  const priorityPresets = useMemo(() => {
    const base = [{ value: 50, label: 'High (50)' }];
    if (smartPriority.blocker) {
      base.push({
        value: smartPriority.priority,
        label: `Before ${smartPriority.blocker.displayName.split(' ')[0]} (${smartPriority.priority})`,
      });
    }
    base.push({ value: 200, label: 'Normal (200)' });
    base.push({ value: 500, label: 'Low (500)' });
    return base;
  }, [smartPriority]);

  const ActionPills = (
    <div className="grid grid-cols-2 gap-1.5">
      <button
        type="button"
        onClick={() => handleActionChange('ACCEPT')}
        className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
          isAllow
            ? 'border-success/60 bg-success/10 text-success'
            : 'border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] text-fg-muted hover:text-fg'
        }`}
      >
        <Check size={13} />
        Allow
      </button>
      <button
        type="button"
        onClick={() => handleActionChange('DROP')}
        className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
          !isAllow
            ? 'border-danger/60 bg-danger/10 text-danger'
            : 'border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] text-fg-muted hover:text-fg'
        }`}
      >
        <X size={13} />
        Block
      </button>
    </div>
  );

  const DirectionPills = (
    <div className="grid grid-cols-3 gap-1.5">
      {[
        { value: 'IN', label: mode === 'advanced' ? 'In' : 'Incoming', icon: ArrowDown },
        { value: 'OUT', label: mode === 'advanced' ? 'Out' : 'Outgoing', icon: ArrowUp },
        { value: 'INOUT', label: 'Both', icon: ArrowLeftRight },
      ].map(({ value, label, icon: Icon }) => {
        const active = form.direction === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => update({ direction: value })}
            className={`flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
              active
                ? 'border-accent bg-accent text-white'
                : 'border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] text-fg-muted hover:text-fg'
            }`}
          >
            <Icon size={12} />
            {label}
          </button>
        );
      })}
    </div>
  );

  return (
    <Drawer
      open={!!isOpen}
      onClose={handleClose}
      side="right"
      size="min(520px, 100vw)"
      title={
        <ResponsiveStack direction="row" gap={2} align="center">
          <ShieldPlus size={15} className="text-accent" />
          <span>New department rule</span>
        </ResponsiveStack>
      }
      footer={
        <ResponsiveStack direction="row" gap={2} justify="end">
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            loading={loading}
            disabled={loading}
          >
            {loading ? 'Creating…' : 'Create rule'}
          </Button>
        </ResponsiveStack>
      }
    >
      <ResponsiveStack direction="col" gap={4}>
        <SegmentedControl
          size="sm"
          value={mode}
          onChange={setMode}
          className="w-full"
          items={[
            { value: 'simple', label: 'Simple' },
            { value: 'advanced', label: 'Advanced' },
          ]}
        />

        {/* Live plain-English preview */}
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
            isAllow
              ? 'border-success/40 bg-success/10 text-fg'
              : 'border-danger/40 bg-danger/10 text-fg'
          }`}
        >
          {mode === 'simple' ? (
            <>
              <div
                className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${
                  isAllow ? 'text-success' : 'text-danger'
                }`}
              >
                Live preview
              </div>
              <p className="m-0 text-fg">{previewSentence}</p>
            </>
          ) : (
            <div className="flex items-start justify-between gap-2">
              <span className="font-medium leading-snug">{previewSentence}</span>
              <span className="font-mono text-[11px] text-fg-muted shrink-0">
                #{effectivePriority}
              </span>
            </div>
          )}
        </div>

        {mode === 'simple' ? (
          <ResponsiveStack direction="col" gap={4}>
            <FormField label="Action">{ActionPills}</FormField>
            <FormField label="Direction">{DirectionPills}</FormField>

            <div className="space-y-2">
              <span className="text-xs font-medium text-fg-muted">
                Popular services
              </span>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_CHIPS.map((chip) => {
                  const active = selectedPreset === chip.id;
                  return (
                    <Button
                      key={chip.id}
                      type="button"
                      size="sm"
                      variant={active ? 'primary' : 'secondary'}
                      onClick={() => handlePresetChange(chip.id)}
                    >
                      {chip.label}
                    </Button>
                  );
                })}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setMode('advanced')}
                >
                  Custom port…
                </Button>
              </div>
            </div>

            <FormField label="Or choose another service" error={errors.preset}>
              <StudioSelect
                size="sm"
                searchable
                value={selectedPreset}
                onChange={handlePresetChange}
                ariaLabel="Service preset"
                options={presetOptions}
              />
            </FormField>

            <FormField label="Rule name" error={errors.name}>
              <TextField
                placeholder="e.g. Allow Office SSH"
                value={form.name}
                onChange={(e) => {
                  update({ name: e.target.value });
                  clearFieldError('name');
                }}
              />
            </FormField>

            {form.direction !== 'INOUT' ? (
              <FormField
                label={cidrLabel}
                optional
                error={errors.cidr}
                helper="Leave blank to match anywhere (0.0.0.0/0)."
              >
                <TextField
                  placeholder="Anywhere (0.0.0.0/0)"
                  value={form.cidr}
                  onChange={(e) => {
                    update({ cidr: e.target.value });
                    clearFieldError('cidr');
                  }}
                />
              </FormField>
            ) : null}

            {isSensitiveOpenToAll ? (
              <div className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-fg-muted flex items-start gap-2">
                <AlertTriangle size={13} className="text-warning mt-0.5 shrink-0" />
                <span>
                  Leaving <strong className="text-fg">Source IP</strong> blank exposes this
                  service to any IP. Consider restricting it to your office subnet (e.g.{' '}
                  <span className="font-mono">203.0.113.0/24</span>).
                </span>
              </div>
            ) : null}

            <div className="rounded-lg border border-info/30 bg-info/10 px-3 py-2 text-xs text-fg-muted flex items-start gap-2">
              <Info size={13} className="text-info mt-0.5 shrink-0" />
              <span>{smartPriority.reason}</span>
            </div>
          </ResponsiveStack>
        ) : (
          <ResponsiveStack direction="col" gap={4}>
            <ResponsiveGrid columns={{ base: 1, sm: 2 }} gap={3}>
              <FormField label="Action">{ActionPills}</FormField>
              <FormField label="Direction">{DirectionPills}</FormField>
            </ResponsiveGrid>

            <FormField label="Rule name" required error={errors.name}>
              <TextField
                placeholder="e.g. Block Staging Dev Ports"
                value={form.name}
                onChange={(e) => {
                  update({ name: e.target.value });
                  clearFieldError('name');
                }}
              />
            </FormField>

            <FormField label="Description" optional>
              <Textarea
                value={form.description}
                onChange={(e) => update({ description: e.target.value })}
                placeholder="Optional note explaining why this rule exists"
                rows={2}
              />
            </FormField>

            <ResponsiveGrid columns={{ base: 1, sm: 2 }} gap={3}>
              <FormField label="Protocol">
                <StudioSelect
                  size="sm"
                  value={form.protocol}
                  onChange={(v) => update({ protocol: v })}
                  ariaLabel="Protocol"
                  options={PROTOCOL_OPTIONS}
                />
              </FormField>
              <FormField label="Port / range">
                <div className="grid grid-cols-2 gap-1.5">
                  <TextField
                    placeholder="8000"
                    disabled={form.protocol === 'ICMP' || form.protocol === 'ALL'}
                    value={form.dstPortStart}
                    onChange={(e) => {
                      update({ dstPortStart: e.target.value });
                      clearFieldError('dstPortStart');
                    }}
                    error={errors.dstPortStart}
                  />
                  <TextField
                    aria-label="End port (optional)"
                    placeholder="End"
                    disabled={form.protocol === 'ICMP' || form.protocol === 'ALL'}
                    value={form.dstPortEnd}
                    onChange={(e) => {
                      update({ dstPortEnd: e.target.value });
                      clearFieldError('dstPortEnd');
                    }}
                    error={errors.dstPortEnd}
                  />
                </div>
              </FormField>
            </ResponsiveGrid>

            {form.direction !== 'INOUT' ? (
              <FormField
                label={cidrLabel}
                optional
                error={errors.cidr}
                helper="Leave blank to match anywhere (0.0.0.0/0)."
              >
                <TextField
                  placeholder="e.g. 10.20.0.0/16"
                  value={form.cidr}
                  onChange={(e) => {
                    update({ cidr: e.target.value });
                    clearFieldError('cidr');
                  }}
                />
              </FormField>
            ) : null}

            <FormField label="Priority" error={errors.priority}>
              <ResponsiveStack direction="col" gap={2}>
                <TextField
                  type="number"
                  min={1}
                  max={1000}
                  value={form.priorityTouched ? form.priority : String(smartPriority.priority)}
                  onChange={(e) => {
                    update({ priority: e.target.value, priorityTouched: true });
                    clearFieldError('priority');
                  }}
                />
                <div className="flex flex-wrap gap-1.5">
                  {priorityPresets.map((p) => {
                    const active = effectivePriority === p.value;
                    return (
                      <Button
                        key={p.value}
                        type="button"
                        size="sm"
                        variant={active ? 'primary' : 'secondary'}
                        onClick={() => {
                          update({ priority: String(p.value), priorityTouched: true });
                          clearFieldError('priority');
                        }}
                      >
                        {p.label}
                      </Button>
                    );
                  })}
                </div>
                {candidateShadow ? (
                  <div className="text-xs text-warning flex items-center gap-1.5">
                    <AlertTriangle size={12} className="shrink-0" />
                    <span>
                      Bypassed by {candidateShadow.byRule.displayName} (#
                      {candidateShadow.byRule.priority}). Set below #
                      {candidateShadow.byRule.priority}.
                    </span>
                  </div>
                ) : smartPriority.blocker && effectivePriority < smartPriority.blocker.priority ? (
                  <div className="text-xs text-success flex items-center gap-1.5">
                    <Check size={12} className="shrink-0" />
                    <span>
                      Checked before {smartPriority.blocker.displayName} (#
                      {smartPriority.blocker.priority}) — will not be bypassed.
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-fg-subtle">
                    Lower numbers are checked first (1 → 1000).
                  </span>
                )}
              </ResponsiveStack>
            </FormField>
          </ResponsiveStack>
        )}
      </ResponsiveStack>
    </Drawer>
  );
};

export default CreateDepartmentFirewallRuleDialog;
