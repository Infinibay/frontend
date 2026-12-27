import { useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Combobox,
  EmptyState,
  IconButton,
  ResponsiveStack,
} from '@infinibay/harbor';
import { Plus, RefreshCw, Search, ShieldCheck, Trash2, UserPlus } from 'lucide-react';

import { PermissionScope, GrantEffect } from '@/gql/graphql';
import { StudioSelect } from '@/components/common/StudioSelect';
import { SectionCard } from './section-card';
import { SCOPE_LABEL } from './policy-helpers';

// User-role assignment + per-user overrides (the "User access" tab body).
export const UsersTab = ({
  roleableUsers,
  usersLoading,
  usersError,
  refreshUsers,
  overridesError,
  refetchOverrides,
  userNameById,
  canAssignRole,
  changingRoleFor,
  handleChangeUserRole,
  roleOptions,
  systemRoleIdByKey,
  overrideUserId,
  setOverrideUserId,
  userList,
  overrideResource,
  setOverrideResource,
  overrideVerb,
  setOverrideVerb,
  overrideScope,
  setOverrideScope,
  overrideEffect,
  setOverrideEffect,
  overrideResourceOptions,
  overrideVerbOptions,
  settingOverride,
  overridePermission,
  canGrantUser,
  handleAddOverride,
  handleClearOverride,
  overridesLoading,
  overrides,
}) => {
  const [userQuery, setUserQuery] = useState('');
  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return roleableUsers;
    return roleableUsers.filter((u) => {
      const name = (userNameById.get(u.id) || '').toLowerCase();
      return name.includes(q) || (u.email || '').toLowerCase().includes(q);
    });
  }, [roleableUsers, userNameById, userQuery]);

  const overrideUserOptions = useMemo(
    () =>
      userList.map((u) => ({
        value: u.id,
        label: `${userNameById.get(u.id)} · ${u.email}`,
      })),
    [userList, userNameById],
  );

  return (
    <>
      <SectionCard icon={<UserPlus size={16} className="text-accent" />} title="User roles">
        <ResponsiveStack direction="col" gap={3}>
          <span className="text-fg-muted text-xs">
            Every user has one assigned role — change it inline. Fine-grained per-user tweaks live in “Per-user overrides” below.
          </span>
          {usersError ? (
            <Alert
              tone="danger"
              title="Couldn't load users"
              actions={
                refreshUsers ? (
                  <Button size="sm" variant="secondary" icon={<RefreshCw size={14} />} onClick={refreshUsers}>
                    Retry
                  </Button>
                ) : null
              }
            >
              {typeof usersError === 'string' ? usersError : usersError?.message || 'Please try again.'}
            </Alert>
          ) : usersLoading && !roleableUsers.length ? (
            <span className="text-fg-muted text-sm">Loading users…</span>
          ) : !roleableUsers.length ? (
            <EmptyState
              icon={<UserPlus size={18} />}
              title="No users"
              description="There are no users to manage yet."
            />
          ) : (
            <>
              <div className="relative max-w-sm">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none"
                />
                <input
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Search users by name or email…"
                  aria-label="Search users by name or email"
                  className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-9 pr-3 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                />
              </div>
              {filteredUsers.length ? (
                <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle overflow-visible">
                  {filteredUsers.map((u) => (
                    <div key={u.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-semibold text-fg">
                          {userNameById.get(u.id)}
                        </span>
                        <span className="truncate text-xs text-fg-muted">{u.email}</span>
                      </div>
                      <div className="w-56 shrink-0">
                        <StudioSelect
                          size="sm"
                          ariaLabel={`Role for ${userNameById.get(u.id)}`}
                          value={u.roleId || systemRoleIdByKey.get(u.role) || ''}
                          disabled={changingRoleFor === u.id || !canAssignRole}
                          onChange={(roleId) => handleChangeUserRole(u.id, roleId)}
                          options={roleOptions}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-fg-muted text-sm">No users match “{userQuery}”.</span>
              )}
            </>
          )}
        </ResponsiveStack>
      </SectionCard>

      <SectionCard icon={<ShieldCheck size={16} className="text-accent" />} title="Per-user overrides">
        <div className="w-full lg:w-96">
          <Combobox
            label="User"
            placeholder="Search for a user…"
            value={overrideUserId}
            onChange={setOverrideUserId}
            options={overrideUserOptions}
          />
        </div>

        {!overrideUserId ? (
          <EmptyState
            icon={<ShieldCheck size={18} />}
            title="Pick a user"
            description="Choose a user to view and manage their permission overrides."
          />
        ) : (
          <ResponsiveStack direction="col" gap={3}>
            <ResponsiveStack direction={{ base: 'col', lg: 'row' }} gap={2} align="end">
              <div className="flex-1 min-w-0 w-full">
                <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                  Resource
                </label>
                <StudioSelect
                  size="sm"
                  ariaLabel="Resource"
                  searchable
                  placeholder="Select resource…"
                  value={overrideResource}
                  onChange={(v) => {
                    setOverrideResource(v);
                    setOverrideVerb('');
                  }}
                  options={overrideResourceOptions}
                />
              </div>
              <div className="flex-1 min-w-0 w-full">
                <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                  Action
                </label>
                <StudioSelect
                  size="sm"
                  ariaLabel="Action"
                  placeholder="Select action…"
                  value={overrideVerb}
                  onChange={setOverrideVerb}
                  disabled={!overrideResource}
                  options={overrideVerbOptions}
                />
              </div>
              <div className="w-full lg:w-44">
                <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                  Scope
                </label>
                <StudioSelect
                  size="sm"
                  ariaLabel="Scope"
                  value={overrideScope}
                  onChange={setOverrideScope}
                  options={[
                    { value: PermissionScope.Own, label: 'Own' },
                    { value: PermissionScope.Department, label: 'Department' },
                    { value: PermissionScope.Any, label: 'Any' },
                  ]}
                />
              </div>
              <div className="w-full lg:w-36">
                <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
                  Effect
                </label>
                <StudioSelect
                  size="sm"
                  ariaLabel="Effect"
                  value={overrideEffect}
                  onChange={setOverrideEffect}
                  options={[
                    { value: GrantEffect.Allow, label: 'Allow' },
                    { value: GrantEffect.Deny, label: 'Deny' },
                  ]}
                />
              </div>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus size={14} />}
                loading={settingOverride}
                disabled={!overridePermission || !canGrantUser}
                onClick={handleAddOverride}
              >
                Add
              </Button>
            </ResponsiveStack>

            {overridesError ? (
              <Alert
                tone="danger"
                title="Couldn't load overrides"
                actions={
                  refetchOverrides ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<RefreshCw size={14} />}
                      onClick={() => refetchOverrides().catch(() => {})}
                    >
                      Retry
                    </Button>
                  ) : null
                }
              >
                {overridesError?.message || 'Please try again.'}
              </Alert>
            ) : overridesLoading && !overrides.length ? (
              <span className="text-fg-muted text-sm">Loading overrides…</span>
            ) : overrides.length ? (
              <div className="rounded-lg border border-border-subtle overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="clean-table">
                    <thead>
                      <tr>
                        <th>Permission</th>
                        <th>Scope</th>
                        <th>Effect</th>
                        <th className="text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overrides.map((row) => (
                        <tr key={row.id}>
                          <td className="font-mono text-xs text-fg">{row.permission}</td>
                          <td>
                            <Badge tone="neutral">{SCOPE_LABEL[row.scope] || row.scope}</Badge>
                          </td>
                          <td>
                            <Badge tone={row.effect === GrantEffect.Allow ? 'success' : 'danger'}>
                              {row.effect === GrantEffect.Allow ? 'Allow' : 'Deny'}
                            </Badge>
                          </td>
                          <td className="text-right">
                            {canGrantUser ? (
                              <IconButton
                                size="sm"
                                variant="ghost"
                                label={`Clear override ${row.permission}`}
                                icon={<Trash2 size={13} />}
                                onClick={() => handleClearOverride?.(row)}
                              />
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<ShieldCheck size={18} />}
                title="No overrides"
                description="This user inherits everything from their role. Add an override above to allow or deny a specific permission."
              />
            )}
          </ResponsiveStack>
        )}
      </SectionCard>
    </>
  );
};
