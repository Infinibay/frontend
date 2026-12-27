import {
  Alert,
  Badge,
  Button,
  Combobox,
  EmptyState,
  IconButton,
  ResponsiveStack,
} from '@infinibay/harbor';
import { Plus, RefreshCw, Trash2, Users } from 'lucide-react';

import { StudioSelect } from '@/components/common/StudioSelect';
import { SectionCard } from './section-card';
import { roleLabel } from './policy-helpers';

const DEPT_ROLE_OPTIONS = [
  { value: 'MEMBER', label: 'Member' },
  { value: 'MANAGER', label: 'Manager' },
];

// Department members management (the "Departments" tab body).
export const DepartmentsTab = ({
  selectedDept,
  setSelectedDept,
  departments,
  deptError,
  reloadDepartments,
  newUserId,
  setNewUserId,
  assignableUsers,
  userNameById,
  newDeptRole,
  setNewDeptRole,
  savingMember,
  addMember,
  membersLoading,
  membersError,
  reloadMembers,
  members,
  changeMemberRole,
  removeMember,
  changingMemberRoleFor,
  pendingMemberRole = {},
}) => {
  return (
    <SectionCard icon={<Users size={16} className="text-accent" />} title="Department members">
      {deptError ? (
        <Alert
          tone="danger"
          title="Couldn't load departments"
          actions={
            reloadDepartments ? (
              <Button size="sm" variant="secondary" icon={<RefreshCw size={14} />} onClick={reloadDepartments}>
                Retry
              </Button>
            ) : null
          }
        >
          {deptError} Department-scoped roles can&apos;t be managed until this loads.
        </Alert>
      ) : null}

      <ResponsiveStack direction={{ base: 'col', lg: 'row' }} gap={2} align="end">
        <div className="w-full lg:w-72">
          <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
            Department
          </label>
          <StudioSelect
            size="sm"
            ariaLabel="Department"
            searchable={departments.length > 8}
            placeholder="No departments"
            value={selectedDept}
            onChange={setSelectedDept}
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
            disabled={departments.length === 0}
          />
        </div>
        <div className="flex-1 min-w-0 w-full">
          <Combobox
            label="Add user"
            placeholder="Search users…"
            value={newUserId}
            onChange={setNewUserId}
            options={assignableUsers.map((u) => ({
              value: u.id,
              label: `${userNameById.get(u.id)} · ${u.email}`,
            }))}
          />
        </div>
        <div className="w-full lg:w-40">
          <label className="block text-[11px] font-semibold text-fg-subtle mb-1">
            Role
          </label>
          <StudioSelect
            size="sm"
            ariaLabel="Department role"
            value={newDeptRole}
            onChange={setNewDeptRole}
            options={DEPT_ROLE_OPTIONS}
          />
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<Plus size={14} />}
          loading={savingMember}
          disabled={!selectedDept || !newUserId}
          onClick={addMember}
        >
          Add
        </Button>
      </ResponsiveStack>

      {membersError ? (
        <Alert
          tone="danger"
          title="Couldn't load department members"
          actions={
            reloadMembers ? (
              <Button size="sm" variant="secondary" icon={<RefreshCw size={14} />} onClick={reloadMembers}>
                Retry
              </Button>
            ) : null
          }
        >
          {membersError}
        </Alert>
      ) : membersLoading && !members.length ? (
        <span className="text-fg-muted text-sm">Loading members…</span>
      ) : members.length ? (
        <div className="rounded-lg border border-border-subtle overflow-visible">
          <table className="clean-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Global role</th>
                <th>Department role</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {members.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="flex flex-col">
                      <span className="font-semibold text-fg">
                        {row.userName || row.userEmail}
                      </span>
                      <span className="text-fg-muted text-xs">{row.userEmail}</span>
                    </div>
                  </td>
                  <td>
                    <Badge tone="neutral">{roleLabel(row.userGlobalRole)}</Badge>
                  </td>
                  <td className="w-48">
                    <StudioSelect
                      size="sm"
                      ariaLabel={`Department role for ${row.userName || row.userEmail}`}
                      value={pendingMemberRole[row.userId] ?? row.role}
                      disabled={changingMemberRoleFor === row.userId}
                      onChange={(v) => changeMemberRole?.(row, v)}
                      options={DEPT_ROLE_OPTIONS}
                    />
                  </td>
                  <td className="text-right">
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={`Remove ${row.userName || row.userEmail || 'member'}`}
                      icon={<Trash2 size={13} />}
                      onClick={() => removeMember?.(row)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          icon={<Users size={18} />}
          title="No department members"
          description="Add a user above to grant them scoped access to this department (Manager can operate it; Member can view it)."
        />
      )}
    </SectionCard>
  );
};
