'use client';

import { useMemo, useState } from 'react';
import { Settings, Shield } from 'lucide-react';
import {
  Alert,
  Badge,
  Bento,
  BentoItem,
  Button,
  Checkbox,
  Drawer,
  FormField,
  ResponsiveStack,
  Select,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  TextField,
  Textarea,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { useCreateVmFirewallRuleMutation } from '@/gql/hooks';
import { createDebugger } from '@/utils/debug';
import { getPriorityFromLabel } from '@/utils/firewallHelpers';
import { SERVICE_PRESETS } from '@/config/servicePresets';

const debug = createDebugger('frontend:components:create-firewall-rule-dialog');

const parseValidationErrors = (errorMessage) => {
  if (!errorMessage) return [];
  const parts = errorMessage.split(
    /\. (?=Port overlap:|Destination port|Source port|Priority |Protocol )/,
  );
  return parts.map((part, i) => {
    const isOverlap = part.includes('Port overlap:');
    return {
      id: `err-${i}`,
      message: part.trim(),
      type: isOverlap ? 'overlap' : 'validation',
      canOverride: part.includes('overridesDept=true'),
      canConsolidate: part.includes('consolidating'),
    };
  });
};

const EMPTY_FORM = {
  name: '',
  description: '',
  action: 'ACCEPT',
  direction: 'IN',
  priorityLabel: 'MEDIUM',
  customPriority: '',
  protocol: 'TCP',
  dstPortStart: '',
  dstPortEnd: '',
  srcPortStart: '',
  srcPortEnd: '',
  srcIpAddr: '',
  srcIpMask: '',
  dstIpAddr: '',
  dstIpMask: '',
  overridesDept: false,
};

const POPULAR_CHIPS = [
  { id: 'https', label: 'HTTPS (443)' },
  { id: 'http', label: 'HTTP (80)' },
  { id: 'ssh', label: 'SSH (22)' },
  { id: 'rdp', label: 'RDP (3389)' },
  { id: 'postgresql', label: 'PostgreSQL (5432)' },
  { id: 'mysql', label: 'MySQL (3306)' },
];

const ACTION_OPTIONS = [
  { value: 'ACCEPT', label: '✓ Allow traffic' },
  { value: 'DROP', label: '✗ Block traffic' },
];
const DIRECTION_OPTIONS = [
  { value: 'IN', label: '↓ Incoming (to this desktop)' },
  { value: 'OUT', label: '↑ Outgoing (from this desktop)' },
  { value: 'INOUT', label: '⇅ Both directions' },
];
const PROTOCOL_OPTIONS = [
  { value: 'TCP', label: 'TCP (most apps & web)' },
  { value: 'UDP', label: 'UDP (DNS, streaming, games)' },
  { value: 'ICMP', label: 'ICMP (ping)' },
];
const PRIORITY_OPTIONS = [
  { value: 'HIGH', label: '● High (200) — checked first' },
  { value: 'MEDIUM', label: '● Medium (500) — default' },
  { value: 'LOW', label: '● Low (800) — checked later' },
  { value: 'CUSTOM', label: '⚙ Custom number' },
];

const directionSummary = (dir) => {
  if (dir === 'IN') return '↓ Incoming';
  if (dir === 'OUT') return '↑ Outgoing';
  return '⇅ Both directions';
};

const CreateFirewallRuleDialog = ({
  vmId,
  vmOs,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState('simple');
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [validationErrors, setValidationErrors] = useState([]);
  const [selectedPreset, setSelectedPreset] = useState('');

  const [createRule, { loading }] = useCreateVmFirewallRuleMutation();

  const presetOptions = useMemo(
    () => [
      { value: '', label: '— choose a service —' },
      ...SERVICE_PRESETS.map((p) => ({
        value: p.id,
        label: `${p.icon ? p.icon + ' ' : ''}${p.displayName} · ${p.category}`,
      })),
    ],
    [],
  );

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (validationErrors.length) setValidationErrors([]);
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
    update({
      name: `Allow ${preset.displayName}`,
      description: preset.description,
      action: 'ACCEPT',
      direction: r.direction,
      protocol: r.protocol.toUpperCase(),
      dstPortStart:
        r.port?.toString() || r.portRange?.start?.toString() || '',
      dstPortEnd: r.port?.toString() || r.portRange?.end?.toString() || '',
      srcPortStart: '',
      srcPortEnd: '',
      srcIpAddr: '',
      srcIpMask: '',
      dstIpAddr: '',
      dstIpMask: '',
    });
  };

  const validateForm = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Give this rule a short name';
    if (mode === 'simple' && !selectedPreset)
      next.preset = 'Pick a popular service chip or choose one from the list';
    if (mode === 'advanced') {
      const ds = Number(form.dstPortStart);
      const de = Number(form.dstPortEnd);
      if (form.dstPortStart && (isNaN(ds) || ds < 1 || ds > 65535))
        next.dstPortStart = 'Port must be between 1 and 65535';
      if (form.dstPortEnd && (isNaN(de) || de < 1 || de > 65535))
        next.dstPortEnd = 'Port must be between 1 and 65535';
      if (form.dstPortStart && form.dstPortEnd && ds > de)
        next.dstPortEnd = 'End port must be greater than or equal to start port';
      if (form.priorityLabel === 'CUSTOM') {
        const p = Number(form.customPriority);
        if (!form.customPriority || isNaN(p) || p < 1 || p > 1000)
          next.customPriority = 'Enter a number between 1 and 1000';
      }
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const reset = () => {
    setForm(EMPTY_FORM);
    setSelectedPreset('');
    setErrors({});
    setValidationErrors([]);
    setMode('simple');
  };

  const handleClose = () => {
    reset();
    onClose?.();
  };

  // Accepts an optional override patch so the "Override & retry" flow can apply
  // overridesDept synchronously — reading from setState (which is async) would
  // resubmit the OLD form and hit the same conflict.
  const handleSubmit = async (overridePatch = null) => {
    if (!validateForm()) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    const effectiveForm =
      overridePatch && typeof overridePatch === 'object' && !overridePatch.nativeEvent
        ? { ...form, ...overridePatch }
        : form;
    // Keep the visible checkbox in sync with what we actually submit.
    if (effectiveForm !== form) update(overridePatch);
    debug.log('Creating firewall rule', effectiveForm);
    try {
      const priority =
        effectiveForm.priorityLabel === 'CUSTOM'
          ? parseInt(effectiveForm.customPriority, 10)
          : getPriorityFromLabel(effectiveForm.priorityLabel);
      const input = {
        name: effectiveForm.name,
        description: effectiveForm.description || null,
        action: effectiveForm.action,
        direction: effectiveForm.direction,
        priority,
        protocol: effectiveForm.protocol.toLowerCase(),
        dstPortStart: effectiveForm.dstPortStart ? parseInt(effectiveForm.dstPortStart, 10) : null,
        dstPortEnd: effectiveForm.dstPortEnd ? parseInt(effectiveForm.dstPortEnd, 10) : null,
        srcPortStart: effectiveForm.srcPortStart ? parseInt(effectiveForm.srcPortStart, 10) : null,
        srcPortEnd: effectiveForm.srcPortEnd ? parseInt(effectiveForm.srcPortEnd, 10) : null,
        srcIpAddr: effectiveForm.srcIpAddr || null,
        srcIpMask: effectiveForm.srcIpMask || null,
        dstIpAddr: effectiveForm.dstIpAddr || null,
        dstIpMask: effectiveForm.dstIpMask || null,
        overridesDept: effectiveForm.overridesDept,
      };
      await createRule({ variables: { vmId, input } });
      toast.success('Firewall rule created');
      onSuccess?.();
      reset();
    } catch (err) {
      const msg = err.message || '';
      if (msg.includes('Port overlap:') || msg.includes('overridesDept=true')) {
        const parsed = parseValidationErrors(msg);
        setValidationErrors(parsed);
        const overlaps = parsed.filter((e) => e.type === 'overlap').length;
        toast.error(
          overlaps === 1
            ? 'Rule conflicts with an existing rule'
            : `${overlaps} rule conflicts detected`,
        );
      } else {
        toast.error(`Could not create rule: ${msg}`);
      }
    }
  };

  const handleOverrideAndRetry = () => {
    setValidationErrors([]);
    // Pass the override explicitly so it applies to THIS submission — not via a
    // deferred setState that the current closure wouldn't see.
    handleSubmit({ overridesDept: true });
  };

  const canOverride = validationErrors.some((e) => e.canOverride);

  return (
    <Drawer
      open={!!isOpen}
      onClose={handleClose}
      side="right"
      size="min(520px, 100vw)"
      title={
        <ResponsiveStack direction="row" gap={2} align="center">
          <Shield size={14} />
          <span>New desktop rule</span>
        </ResponsiveStack>
      }
      footer={
        <ResponsiveStack direction="row" gap={2} justify="end">
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => handleSubmit()}
            loading={loading}
            disabled={loading}
          >
            {loading ? 'Creating…' : 'Create rule'}
          </Button>
        </ResponsiveStack>
      }
    >
      <ResponsiveStack direction="col" gap={5}>
        <Alert tone="info" icon={<Shield size={14} />}>
          Rules created here apply only to <strong>this desktop</strong>, on top
          of your department&apos;s baseline rules.
        </Alert>

        {validationErrors.length > 0 ? (
          <Alert
            tone="warning"
            title={
              validationErrors.length === 1
                ? 'Rule conflict detected'
                : `${validationErrors.length} rule conflicts detected`
            }
            actions={
              <ResponsiveStack direction="row" gap={2}>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setValidationErrors([])}
                >
                  Cancel
                </Button>
                {canOverride ? (
                  <Button size="sm" variant="primary" onClick={handleOverrideAndRetry}>
                    Override department rules
                  </Button>
                ) : null}
              </ResponsiveStack>
            }
          >
            <ResponsiveStack direction="col" gap={1}>
              {validationErrors.map((e) => (
                <span key={e.id}>• {e.message}</span>
              ))}
            </ResponsiveStack>
          </Alert>
        ) : null}

        <Tabs value={mode} onValueChange={setMode} variant="pill">
          <TabList>
            <Tab value="simple" icon={<Shield size={12} />}>
              Simple
            </Tab>
            <Tab value="advanced" icon={<Settings size={12} />}>
              Advanced
            </Tab>
          </TabList>

          <TabPanel value="simple">
            <ResponsiveStack direction="col" gap={4}>
              <div className="space-y-2">
                <span className="text-xs font-medium text-fg-muted">
                  Popular services (click to fill)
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
                </div>
              </div>

              <FormField
                label="Or choose another service"
                error={errors.preset}
                helper={
                  selectedPreset
                    ? SERVICE_PRESETS.find((p) => p.id === selectedPreset)
                        ?.description
                    : 'Picking a service fills in the port and protocol automatically.'
                }
              >
                <Select
                  value={selectedPreset}
                  onChange={handlePresetChange}
                  options={presetOptions}
                  placeholder="Pick a common service"
                />
              </FormField>

              {selectedPreset && form.dstPortStart ? (
                <div className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] px-3 py-2 text-xs text-fg-muted flex items-center justify-between gap-2">
                  <span>
                    <strong className="text-fg">
                      {form.action === 'ACCEPT' ? 'Allow' : 'Block'}
                    </strong>{' '}
                    · {directionSummary(form.direction)} ·{' '}
                    <span className="font-mono uppercase">{form.protocol}</span>
                  </span>
                  <Badge tone="purple">
                    Port {form.dstPortStart}
                    {form.dstPortEnd && form.dstPortEnd !== form.dstPortStart
                      ? `–${form.dstPortEnd}`
                      : ''}
                  </Badge>
                </div>
              ) : null}

              <FormField
                label="Rule name"
                error={errors.name}
                helper="A clear label so you remember what this rule is for."
              >
                <TextField
                  placeholder="e.g. Allow Web Traffic"
                  value={form.name}
                  onChange={(e) => {
                    update({ name: e.target.value });
                    clearFieldError('name');
                  }}
                />
              </FormField>

              <FormField
                label="Action"
                helper="Choose whether to allow or block connections for this service."
              >
                <Select
                  value={form.action}
                  onChange={(v) => update({ action: v })}
                  options={ACTION_OPTIONS}
                />
              </FormField>

              <Checkbox
                checked={form.overridesDept}
                onChange={(e) => update({ overridesDept: e.target.checked })}
                label="Override matching department rules (admin only)"
              />
            </ResponsiveStack>
          </TabPanel>

          <TabPanel value="advanced">
            <ResponsiveStack direction="col" gap={4}>
              <Bento columns={{ base: 1, md: 2 }} gap={12}>
                <BentoItem>
                  <FormField label="Rule name" required error={errors.name}>
                    <TextField
                      placeholder="e.g. Allow Web Traffic"
                      value={form.name}
                      onChange={(e) => {
                        update({ name: e.target.value });
                        clearFieldError('name');
                      }}
                    />
                  </FormField>
                </BentoItem>
                <BentoItem>
                  <FormField label="Action">
                    <Select
                      value={form.action}
                      onChange={(v) => update({ action: v })}
                      options={ACTION_OPTIONS}
                    />
                  </FormField>
                </BentoItem>
              </Bento>

              <FormField label="Description" optional>
                <Textarea
                  value={form.description}
                  onChange={(e) => update({ description: e.target.value })}
                  placeholder="Optional note explaining why this rule exists"
                  rows={2}
                />
              </FormField>

              <Bento columns={{ base: 1, md: 2 }} gap={12}>
                <BentoItem>
                  <FormField label="Direction" helper="Which way traffic flows.">
                    <Select
                      value={form.direction}
                      onChange={(v) => update({ direction: v })}
                      options={DIRECTION_OPTIONS}
                    />
                  </FormField>
                </BentoItem>
                <BentoItem>
                  <FormField label="Protocol" helper="Use TCP if you are unsure.">
                    <Select
                      value={form.protocol}
                      onChange={(v) => update({ protocol: v })}
                      options={PROTOCOL_OPTIONS}
                    />
                  </FormField>
                </BentoItem>
              </Bento>

              <FormField
                label="Port or port range"
                helper="Leave the second box empty for a single port (for example, 443)."
              >
                <Bento columns={{ base: 1, md: 2 }} gap={8}>
                  <BentoItem>
                    <TextField
                      placeholder="Port (e.g. 443)"
                      value={form.dstPortStart}
                      onChange={(e) => {
                        update({ dstPortStart: e.target.value });
                        clearFieldError('dstPortStart');
                      }}
                      error={errors.dstPortStart}
                    />
                  </BentoItem>
                  <BentoItem>
                    <TextField
                      aria-label="End port (optional)"
                      placeholder="End port (optional)"
                      value={form.dstPortEnd}
                      onChange={(e) => {
                        update({ dstPortEnd: e.target.value });
                        clearFieldError('dstPortEnd');
                      }}
                      error={errors.dstPortEnd}
                    />
                  </BentoItem>
                </Bento>
              </FormField>

              <FormField
                label="Priority"
                helper="Lower numbers are checked first. Leave as Medium unless this rule should override others."
              >
                <Bento columns={{ base: 1, md: 2 }} gap={8}>
                  <BentoItem>
                    <Select
                      value={form.priorityLabel}
                      onChange={(v) => update({ priorityLabel: v })}
                      options={PRIORITY_OPTIONS}
                    />
                  </BentoItem>
                  {form.priorityLabel === 'CUSTOM' ? (
                    <BentoItem>
                      <TextField
                        aria-label="Custom priority (1–1000)"
                        type="number"
                        placeholder="1–1000"
                        value={form.customPriority}
                        onChange={(e) => {
                          update({ customPriority: e.target.value });
                          clearFieldError('customPriority');
                        }}
                        error={errors.customPriority}
                      />
                    </BentoItem>
                  ) : null}
                </Bento>
              </FormField>

              <Checkbox
                checked={form.overridesDept}
                onChange={(e) => update({ overridesDept: e.target.checked })}
                label="Override matching department rules (admin only)"
              />

              {form.overridesDept ? (
                <Alert tone="warning">
                  This rule will override matching department rules. Use sparingly
                  — it can weaken the department baseline.
                </Alert>
              ) : null}
            </ResponsiveStack>
          </TabPanel>
        </Tabs>

        {vmOs ? (
          <ResponsiveStack direction="row" gap={2} align="center">
            <span className="text-xs text-fg-muted">Target OS:</span>
            <Badge tone="neutral">{vmOs}</Badge>
          </ResponsiveStack>
        ) : null}
      </ResponsiveStack>
    </Drawer>
  );
};

export default CreateFirewallRuleDialog;
