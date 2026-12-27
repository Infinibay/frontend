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
  Avatar,
  Badge,
  Button,
  EmptyState,
  IconButton,
  ResponsiveGrid,
  ResponsiveStack,
  Skeleton,
  Switch,
} from '@infinibay/harbor';
import { toast } from 'sonner';

import { StudioSelect } from '@/components/common/StudioSelect';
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

function barToneClass(pct) {
  if (pct == null) return 'bg-accent';
  if (pct >= 90) return 'bg-danger';
  if (pct >= 75) return 'bg-warning';
  return 'bg-accent';
}

function getBadgeTone(pct) {
  if (pct == null) return 'neutral';
  if (pct >= 90) return 'danger';
  if (pct >= 75) return 'warning';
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
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-fg-subtle">
        <span>{label}</span>
        {isUnlimited ? (
          <Badge tone="neutral">Unlimited</Badge>
        ) : unit ? (
          <span className="font-mono text-fg-muted">{unit}</span>
        ) : null}
      </div>
      <div className="flex items-center rounded-md border border-border-default bg-surface-1 focus-within:border-accent overflow-hidden">
        <input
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
          className="w-full h-9 bg-transparent px-3 font-mono text-xs text-fg focus:outline-none"
        />
        <div className="flex items-center gap-0.5 pr-1 shrink-0">
          <IconButton
            size="sm"
            variant="ghost"
            label={`Decrease ${label}`}
            icon={<Minus size={12} />}
            disabled={isUnlimited}
            onClick={() => handleStep(-step)}
          />
          <IconButton
            size="sm"
            variant="ghost"
            label={`Increase ${label}`}
            icon={<Plus size={12} />}
            disabled={numVal >= max}
            onClick={() => handleStep(step)}
          />
        </div>
      </div>
    </div>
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
      },
      {
        key: 'ram',
        label: 'RAM',
        icon: MemoryStick,
        used: ov?.allocatedRamGB ?? 0,
        max: ov?.maxRamGB && ov.maxRamGB > 0 ? ov.maxRamGB : null,
        unit: 'GB',
      },
      {
        key: 'vram',
        label: 'InfiniGPU VRAM',
        icon: Zap,
        used: vramUsed,
        max: ov?.maxVramGB && ov.maxVramGB > 0 ? ov.maxVramGB : null,
        unit: 'GB',
      },
      {
        key: 'storage',
        label: 'Storage',
        icon: HardDrive,
        used: ov?.allocatedStorageGB ?? 0,
        max: ov?.maxStorageGB && ov.maxStorageGB > 0 ? ov.maxStorageGB : null,
        unit: 'GB',
      },
      {
        key: 'desktops',
        label: 'Desktops',
        icon: Monitor,
        used: ov?.totalDesktops ?? 0,
        max: ov?.maxDesktops && ov.maxDesktops > 0 ? ov.maxDesktops : null,
        unit: 'desktops',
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
    <div className="space-y-5">
      {/* Live Quota Usage Overview */}
      <div className="studio-card p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
            <Activity size={15} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-fg">Live Quota Usage</h2>
            <p className="text-xs text-fg-muted">
              Real-time department resource allocation against configured quota limits.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {usageMeters.map((m) => {
            const Icon = m.icon;
            const pct = getQuotaPct(m.used, m.max);
            const badgeTone = getBadgeTone(pct);
            const barValue = pct != null ? Math.min(100, pct) : m.used > 0 ? 18 : 0;

            return (
              <div
                key={m.key}
                className="rounded-lg border border-border-subtle bg-surface-1/60 p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-fg min-w-0">
                    <Icon size={13} className="text-fg-muted shrink-0" />
                    <span className="truncate">{m.label}</span>
                  </span>
                  {pct != null ? (
                    <Badge tone={badgeTone} className="shrink-0">
                      {pct}%
                    </Badge>
                  ) : (
                    <Badge tone="neutral" className="shrink-0">
                      Unlimited
                    </Badge>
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
                  <div className="h-1.5 w-full rounded-full bg-surface-3 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barToneClass(pct)}`}
                      style={{ width: `${Math.max(barValue > 0 ? 4 : 0, barValue)}%` }}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        {/* Resource Quotas & Auto-Sleep */}
        <div className="studio-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-accent/15 text-accent flex items-center justify-center shrink-0">
                <Sliders size={15} />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-fg">Resource Quotas &amp; Auto-Sleep</h2>
                <p className="text-xs text-fg-muted mt-0.5">
                  Set hard ceilings for vCPU, RAM, InfiniGPU VRAM, storage, and idle suspension. Enter 0 or leave blank for unlimited.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="primary"
              icon={<Save size={13} />}
              className="shrink-0 whitespace-nowrap"
              loading={savingQuotas}
              onClick={handleSaveQuotas}
            >
              Save Quotas
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
          </div>

          <div className="pt-4 border-t border-border-subtle space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-fg">
                <Moon size={14} className="text-emerald-400" />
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
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-fg-subtle">
                  Suspend desktops after idle timeout
                </label>
                <StudioSelect
                  size="sm"
                  value={String(quotas.autoSleepIdleMinutes || 30)}
                  onChange={(v) =>
                    setQuotas((q) => ({
                      ...q,
                      autoSleepIdleMinutes: Number(v) || 30,
                    }))
                  }
                  ariaLabel="Auto-sleep idle timeout"
                  options={autoSleepOptions}
                />
                <p className="text-[11px] text-fg-muted">
                  Running desktops with sustained low activity will be suspended automatically.
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {/* Department Team Members */}
        <div className="studio-card p-5 space-y-4">
          <div className="flex items-start gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
              <Users size={15} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-fg">
                Department Team ({members.length})
              </h2>
              <p className="text-xs text-fg-muted mt-0.5">
                Managers can operate all desktops, pools, and scripts in this department.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[180px] space-y-1">
              <label className="block text-[11px] font-semibold text-fg-subtle">Add user</label>
              <StudioSelect
                size="sm"
                searchable
                value={selectedUserId}
                onChange={setSelectedUserId}
                placeholder="Select a user…"
                ariaLabel="Select user to add"
                options={availableUsers.map((u) => {
                  const full = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email;
                  return {
                    value: u.id,
                    label: full,
                    subtitle: u.email !== full ? u.email : undefined,
                    avatarName: full,
                  };
                })}
              />
            </div>
            <div className="w-32 space-y-1">
              <label className="block text-[11px] font-semibold text-fg-subtle">Role</label>
              <StudioSelect
                size="sm"
                value={selectedRole}
                onChange={setSelectedRole}
                ariaLabel="Department role"
                options={[
                  { value: 'MEMBER', label: 'Member' },
                  { value: 'MANAGER', label: 'Manager' },
                ]}
              />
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
            <div className="space-y-2">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-border-subtle bg-surface-1/60 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={m.userName || m.userEmail} size="sm" />
                    <div className="min-w-0">
                      <div className="font-semibold text-fg truncate">{m.userName}</div>
                      <div className="text-fg-muted truncate">{m.userEmail}</div>
                    </div>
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
                      <Badge tone={m.role === 'MANAGER' ? 'info' : 'neutral'}>
                        {m.role}
                      </Badge>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<Trash2 size={13} />}
                      aria-label={`Remove ${m.userName}`}
                      onClick={() => handleRemoveMember(m)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DepartmentTeamQuotasTab;
