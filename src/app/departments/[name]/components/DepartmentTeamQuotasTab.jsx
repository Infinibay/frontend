'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  Activity,
  Cpu,
  HardDrive,
  MemoryStick,
  Minus,
  Monitor,
  Moon,
  Plus,
  Save,
  Sliders,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FormField,
  IconButton,
  Progress,
  ResponsiveGrid,
  ResponsiveStack,
  Select,
  Skeleton,
  Switch,
  TextField,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { useUsersQuery } from '@/gql/hooks';
import {
  MEMBERS_Q,
  REMOVE_MEMBER_M,
  SET_MEMBER_M,
} from '@/app/policies/_components/policies-gql';
import {
  DEPARTMENT_OVERVIEW_Q,
  UPDATE_DEPARTMENT_SETTINGS_M,
} from './departmentGql';

const AUTO_SLEEP_OPTIONS = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '60', label: '1 hour' },
  { value: '120', label: '2 hours' },
  { value: '240', label: '4 hours' },
];

function getQuotaPct(used, max) {
  if (!max || max <= 0) return null;
  return Math.round((Math.max(0, used) / max) * 100);
}

function getMeterTone(pct, baseTone) {
  if (pct == null) return baseTone;
  if (pct >= 100) return 'rose';
  if (pct >= 80) return 'amber';
  return baseTone;
}

function getBadgeTone(pct) {
  if (pct == null) return 'neutral';
  if (pct >= 100) return 'danger';
  if (pct >= 80) return 'warning';
  return 'neutral';
}

function QuotaLimitField({ label, value, max, step = 1, unit, onChange }) {
  const numVal = value === '' || value === null || value === undefined ? 0 : Number(value);
  const isUnlimited = !Number.isFinite(numVal) || numVal <= 0;

  const handleStep = (delta) => {
    const base = Number.isFinite(numVal) && numVal > 0 ? numVal : 0;
    const next = Math.min(max, Math.max(0, base + delta));
    onChange(next === 0 ? '0' : String(next));
  };

  return (
    <FormField
      label={
        <span className="inline-flex items-center justify-between gap-2 w-full">
          <span>{label}</span>
          {isUnlimited ? (
            <Badge tone="neutral">Unlimited</Badge>
          ) : unit ? (
            <span className="text-[11px] font-mono text-fg-muted">{unit}</span>
          ) : null}
        </span>
      }
    >
      <TextField
        type="number"
        min={0}
        max={max}
        step={step}
        placeholder="0"
        value={value}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === '') {
            onChange('');
            return;
          }
          const parsed = Number(raw);
          if (!Number.isFinite(parsed) || parsed < 0) {
            onChange('0');
            return;
          }
          onChange(String(Math.min(max, Math.floor(parsed))));
        }}
        suffix={
          <div className="flex items-center gap-0.5 pe-1">
            <IconButton
              size="sm"
              variant="ghost"
              reactive={false}
              label={`Decrease ${label}`}
              icon={<Minus size={12} />}
              disabled={isUnlimited}
              onClick={() => handleStep(-step)}
            />
            <IconButton
              size="sm"
              variant="ghost"
              reactive={false}
              label={`Increase ${label}`}
              icon={<Plus size={12} />}
              disabled={numVal >= max}
              onClick={() => handleStep(step)}
            />
          </div>
        }
      />
    </FormField>
  );
}

const DepartmentTeamQuotasTab = ({ department }) => {
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState('MEMBER');

  const [quotas, setQuotas] = useState({
    maxVcpus: '',
    maxRamGB: '',
    maxVramGB: '',
    maxStorageGB: '',
    maxDesktops: '',
    autoSleepEnabled: false,
    autoSleepIdleMinutes: 30,
  });

  const ovQ = useQuery(DEPARTMENT_OVERVIEW_Q, {
    variables: { departmentId: department?.id },
    skip: !department?.id,
    fetchPolicy: 'cache-and-network',
  });

  const membersQ = useQuery(MEMBERS_Q, {
    variables: { departmentId: department?.id },
    skip: !department?.id,
    fetchPolicy: 'cache-and-network',
  });

  const usersQ = useUsersQuery();

  const [updateSettings, { loading: savingQuotas }] = useMutation(
    UPDATE_DEPARTMENT_SETTINGS_M,
  );
  const [setMember, { loading: addingMember }] = useMutation(SET_MEMBER_M);
  const [removeMember] = useMutation(REMOVE_MEMBER_M);

  const ov = ovQ.data?.departmentOverview;

  useEffect(() => {
    if (!ov) return;
    setQuotas({
      maxVcpus: ov.maxVcpus != null && ov.maxVcpus > 0 ? String(ov.maxVcpus) : '',
      maxRamGB: ov.maxRamGB != null && ov.maxRamGB > 0 ? String(ov.maxRamGB) : '',
      maxVramGB: ov.maxVramGB != null && ov.maxVramGB > 0 ? String(ov.maxVramGB) : '',
      maxStorageGB:
        ov.maxStorageGB != null && ov.maxStorageGB > 0 ? String(ov.maxStorageGB) : '',
      maxDesktops:
        ov.maxDesktops != null && ov.maxDesktops > 0 ? String(ov.maxDesktops) : '',
      autoSleepEnabled: Boolean(ov.autoSleepEnabled),
      autoSleepIdleMinutes: ov.autoSleepIdleMinutes ?? 30,
    });
  }, [ov]);

  const members = useMemo(
    () => membersQ.data?.departmentMembers || [],
    [membersQ.data?.departmentMembers],
  );
  const allUsers = useMemo(
    () => usersQ.data?.users || [],
    [usersQ.data?.users],
  );
  const memberUserIds = useMemo(() => new Set(members.map((m) => m.userId)), [members]);
  const availableUsers = useMemo(
    () => allUsers.filter((u) => !memberUserIds.has(u.id)),
    [allUsers, memberUserIds],
  );

  const autoSleepOptions = useMemo(() => {
    const currentStr = String(quotas.autoSleepIdleMinutes || 30);
    if (AUTO_SLEEP_OPTIONS.some((o) => o.value === currentStr)) {
      return AUTO_SLEEP_OPTIONS;
    }
    return [
      ...AUTO_SLEEP_OPTIONS,
      { value: currentStr, label: `${currentStr} minutes` },
    ].sort((a, b) => Number(a.value) - Number(b.value));
  }, [quotas.autoSleepIdleMinutes]);

  const usageMeters = useMemo(() => {
    const vramUsed = Math.round((ov?.reservedVramMaxGB ?? 0) * 10) / 10;
    return [
      {
        key: 'vcpus',
        label: 'vCPUs',
        icon: Cpu,
        used: ov?.allocatedVcpus ?? 0,
        max: ov?.maxVcpus && ov.maxVcpus > 0 ? ov.maxVcpus : null,
        unit: 'vCPUs',
        baseTone: 'sky',
      },
      {
        key: 'ram',
        label: 'RAM',
        icon: MemoryStick,
        used: ov?.allocatedRamGB ?? 0,
        max: ov?.maxRamGB && ov.maxRamGB > 0 ? ov.maxRamGB : null,
        unit: 'GB',
        baseTone: 'purple',
      },
      {
        key: 'vram',
        label: 'InfiniGPU VRAM',
        icon: Zap,
        used: vramUsed,
        max: ov?.maxVramGB && ov.maxVramGB > 0 ? ov.maxVramGB : null,
        unit: 'GB',
        baseTone: 'green',
      },
      {
        key: 'storage',
        label: 'Storage',
        icon: HardDrive,
        used: ov?.allocatedStorageGB ?? 0,
        max: ov?.maxStorageGB && ov.maxStorageGB > 0 ? ov.maxStorageGB : null,
        unit: 'GB',
        baseTone: 'sky',
      },
      {
        key: 'desktops',
        label: 'Desktops',
        icon: Monitor,
        used: ov?.totalDesktops ?? 0,
        max: ov?.maxDesktops && ov.maxDesktops > 0 ? ov.maxDesktops : null,
        unit: 'desktops',
        baseTone: 'purple',
      },
    ];
  }, [ov]);

  const handleSaveQuotas = async () => {
    const toIntOrNull = (val) => {
      if (val === '' || val === null || val === undefined) return null;
      const n = Number(val);
      return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
    };
    try {
      await updateSettings({
        variables: {
          input: {
            departmentId: department.id,
            maxVcpus: toIntOrNull(quotas.maxVcpus),
            maxRamGB: toIntOrNull(quotas.maxRamGB),
            maxVramGB: toIntOrNull(quotas.maxVramGB),
            maxStorageGB: toIntOrNull(quotas.maxStorageGB),
            maxDesktops: toIntOrNull(quotas.maxDesktops),
            autoSleepEnabled: quotas.autoSleepEnabled,
            autoSleepIdleMinutes: Number(quotas.autoSleepIdleMinutes) || 30,
          },
        },
      });
      toast.success('Department quotas & auto-sleep policy saved');
      ovQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not save department settings');
    }
  };

  const handleAddMember = async () => {
    if (!selectedUserId) {
      toast.error('Select a user first');
      return;
    }
    try {
      await setMember({
        variables: {
          input: {
            departmentId: department.id,
            userId: selectedUserId,
            role: selectedRole,
          },
        },
      });
      toast.success('Member added to department');
      setSelectedUserId('');
      membersQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not add member');
    }
  };

  const handleChangeRole = async (member, role) => {
    try {
      await setMember({
        variables: {
          input: {
            departmentId: department.id,
            userId: member.userId,
            role,
          },
        },
      });
      toast.success(`Updated ${member.userName} to ${role}`);
      membersQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not update role');
    }
  };

  const handleRemoveMember = async (member) => {
    try {
      await removeMember({
        variables: { departmentId: department.id, userId: member.userId },
      });
      toast.success(`Removed ${member.userName}`);
      membersQ.refetch();
    } catch (err) {
      toast.error(err?.message || 'Could not remove member');
    }
  };

  if (ovQ.loading && !ov && membersQ.loading) {
    return (
      <ResponsiveStack direction="col" gap={4}>
        <Skeleton height={130} />
        <ResponsiveGrid columns={{ base: 1, lg: 2 }} gap={4}>
          <Skeleton height={280} />
          <Skeleton height={280} />
        </ResponsiveGrid>
      </ResponsiveStack>
    );
  }

  return (
    <ResponsiveStack direction="col" gap={4}>
      {/* Live Quota Usage Overview */}
      <Card
        variant="default"
        spotlight={false}
        glow={false}
        leadingIcon={<Activity size={18} />}
        leadingIconTone="sky"
        title="Live Quota Usage"
        description="Real-time department resource allocation against configured quota limits."
      >
        <ResponsiveGrid columns={{ base: 1, sm: 2, lg: 5 }} gap={3}>
          {usageMeters.map((m) => {
            const Icon = m.icon;
            const pct = getQuotaPct(m.used, m.max);
            const barTone = getMeterTone(pct, m.baseTone);
            const badgeTone = getBadgeTone(pct);
            const barValue = pct != null ? Math.min(100, pct) : m.used > 0 ? 18 : 0;

            return (
              <div
                key={m.key}
                className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-fg min-w-0">
                    <Icon size={13} className="text-fg-muted shrink-0" />
                    <span className="truncate">{m.label}</span>
                  </span>
                  {pct != null ? (
                    <Badge tone={badgeTone} className="shrink-0">{pct}%</Badge>
                  ) : (
                    <Badge tone="neutral" className="shrink-0">Unlimited</Badge>
                  )}
                </div>

                <div className="text-xs font-mono tabular-nums text-fg-muted">
                  {m.max != null ? (
                    <span>
                      <strong className="text-fg">{m.used}</strong> / {m.max} {m.unit}
                    </span>
                  ) : (
                    <span>
                      <strong className="text-fg">{m.used}</strong> {m.unit} allocated
                    </span>
                  )}
                </div>

                {m.max != null ? (
                  <Progress value={barValue} max={100} tone={barTone} />
                ) : null}
              </div>
            );
          })}
        </ResponsiveGrid>
      </Card>

      <ResponsiveGrid columns={{ base: 1, lg: 2 }} gap={4}>
        {/* Resource Quotas & Auto-Sleep */}
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Sliders size={18} />}
          leadingIconTone="purple"
          title="Resource Quotas & Auto-Sleep"
          description="Set guardrails for vCPU, RAM, InfiniGPU VRAM, storage, and automatic idle suspension. Enter 0 or leave blank for unlimited."
          footer={
            <Button
              size="sm"
              variant="primary"
              icon={<Save size={14} />}
              loading={savingQuotas}
              onClick={handleSaveQuotas}
            >
              Save Quotas &amp; Policy
            </Button>
          }
        >
          <ResponsiveStack direction="col" gap={4}>
            <ResponsiveGrid columns={{ base: 1, sm: 2 }} gap={3}>
              <QuotaLimitField
                label="Max vCPUs"
                unit="vCPUs"
                value={quotas.maxVcpus}
                max={1024}
                step={1}
                onChange={(v) => setQuotas((q) => ({ ...q, maxVcpus: v }))}
              />
              <QuotaLimitField
                label="Max RAM (GB)"
                unit="GB"
                value={quotas.maxRamGB}
                max={4096}
                step={1}
                onChange={(v) => setQuotas((q) => ({ ...q, maxRamGB: v }))}
              />
              <QuotaLimitField
                label="Max InfiniGPU VRAM (GB)"
                unit="GB"
                value={quotas.maxVramGB}
                max={1024}
                step={1}
                onChange={(v) => setQuotas((q) => ({ ...q, maxVramGB: v }))}
              />
              <QuotaLimitField
                label="Max Storage (GB)"
                unit="GB"
                value={quotas.maxStorageGB}
                max={100000}
                step={10}
                onChange={(v) => setQuotas((q) => ({ ...q, maxStorageGB: v }))}
              />
              <QuotaLimitField
                label="Max Desktops"
                unit="desktops"
                value={quotas.maxDesktops}
                max={500}
                step={1}
                onChange={(v) => setQuotas((q) => ({ ...q, maxDesktops: v }))}
              />
            </ResponsiveGrid>

            <div className="pt-3 border-t border-[color:var(--harbor-border-subtle)] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-medium text-fg">
                  <Moon size={15} className="text-emerald-400" />
                  <span>Auto-Sleep Idle Desktops</span>
                </div>
                <Switch
                  checked={quotas.autoSleepEnabled}
                  onChange={(e) =>
                    setQuotas((q) => ({ ...q, autoSleepEnabled: e.target.checked }))
                  }
                />
              </div>
              {quotas.autoSleepEnabled ? (
                <FormField
                  label="Suspend desktops after idle timeout"
                  helper="Running desktops with sustained low activity will be suspended automatically."
                >
                  <Select
                    value={String(quotas.autoSleepIdleMinutes || 30)}
                    onChange={(v) =>
                      setQuotas((q) => ({
                        ...q,
                        autoSleepIdleMinutes: Number(v) || 30,
                      }))
                    }
                    options={autoSleepOptions}
                  />
                </FormField>
              ) : null}
            </div>
          </ResponsiveStack>
        </Card>

        {/* Department Team Members */}
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Users size={18} />}
          leadingIconTone="sky"
          title={`Department Team (${members.length})`}
          description="Managers can operate all desktops, pools, and scripts in this department."
        >
          <ResponsiveStack direction="col" gap={4}>
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[180px]">
                <FormField label="Add user">
                  <Select
                    value={selectedUserId}
                    onChange={setSelectedUserId}
                    options={[
                      { value: '', label: 'Select a user…' },
                      ...availableUsers.map((u) => ({
                        value: u.id,
                        label: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email,
                      })),
                    ]}
                  />
                </FormField>
              </div>
              <div className="w-32">
                <FormField label="Role">
                  <Select
                    value={selectedRole}
                    onChange={setSelectedRole}
                    options={[
                      { value: 'MEMBER', label: 'Member' },
                      { value: 'MANAGER', label: 'Manager' },
                    ]}
                  />
                </FormField>
              </div>
              <Button
                size="sm"
                variant="primary"
                icon={<Plus size={14} />}
                loading={addingMember}
                disabled={!selectedUserId}
                onClick={handleAddMember}
              >
                Add
              </Button>
            </div>

            {members.length === 0 ? (
              <EmptyState
                variant="dashed"
                icon={<Users size={16} />}
                title="No explicit department members"
                description="Global administrators always have access. Add team members or managers above."
              />
            ) : (
              <div className="flex flex-col gap-2">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-[color:var(--harbor-border-subtle)] bg-[rgb(var(--harbor-bg-elev-1))] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-fg truncate">{m.userName}</div>
                      <div className="text-fg-muted truncate">{m.userEmail}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          handleChangeRole(
                            m,
                            m.role === 'MANAGER' ? 'MEMBER' : 'MANAGER',
                          )
                        }
                      >
                        <Badge tone={m.role === 'MANAGER' ? 'purple' : 'neutral'}>
                          {m.role}
                        </Badge>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Trash2 size={13} />}
                        onClick={() => handleRemoveMember(m)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ResponsiveStack>
        </Card>
      </ResponsiveGrid>
    </ResponsiveStack>
  );
};

export default DepartmentTeamQuotasTab;
