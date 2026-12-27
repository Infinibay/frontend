'use client';

import { useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogTitle,
  EmptyState,
  FormField,
  ResponsiveStack,
  Skeleton,
  TextField,
} from '@infinibay/harbor';
import { Fingerprint } from 'lucide-react';
import { StudioSelect } from '@/components/common/StudioSelect';

const ROLE_OPTIONS = [
  { value: 'USER', label: 'End User' },
  { value: 'ADMIN', label: 'Operator' },
  { value: 'SUPER_ADMIN', label: 'Super Admin' },
];

const roleLabel = (role) =>
  ROLE_OPTIONS.find((option) => option.value === role)?.label || role;

export function GroupRoleMappingsSection({
  mappings,
  loading,
  error,
  onRetry,
  groupDn,
  setGroupDn,
  groupName,
  setGroupName,
  groupRole,
  setGroupRole,
  saving,
  onSave,
  onDeleteMapping,
  mappingDeleting,
}) {
  const [confirmTarget, setConfirmTarget] = useState(null);

  const closeConfirm = () => {
    if (!mappingDeleting) setConfirmTarget(null);
  };

  const confirmDelete = async () => {
    if (!confirmTarget) return;
    try {
      await onDeleteMapping(confirmTarget);
      setConfirmTarget(null);
    } catch {
      // Handler surfaces error toast
    }
  };

  const renderMappings = () => {
    if (loading && mappings.length === 0) {
      return (
        <div className="studio-card p-5">
          <ResponsiveStack direction="col" gap={2}>
            <Skeleton height={40} />
            <Skeleton height={40} />
            <Skeleton height={40} />
          </ResponsiveStack>
        </div>
      );
    }

    if (error && mappings.length === 0) {
      return (
        <Alert
          tone="danger"
          title="Could not load group mappings"
          actions={
            onRetry ? (
              <Button size="sm" variant="secondary" onClick={onRetry}>
                Retry
              </Button>
            ) : null
          }
        >
          {error.message || 'Something went wrong while loading group role mappings.'}
        </Alert>
      );
    }

    if (mappings.length > 0) {
      return (
        <ResponsiveStack direction="col" gap={2}>
          {error ? (
            <Alert
              tone="danger"
              title="Couldn't refresh group mappings"
              actions={
                onRetry ? (
                  <Button size="sm" variant="secondary" onClick={onRetry}>
                    Retry
                  </Button>
                ) : null
              }
            >
              Showing the last-known mappings.
            </Alert>
          ) : null}
          <div className="studio-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Group</th>
                    <th>DN</th>
                    <th>Role</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {mappings.map((r) => (
                    <tr key={r.id}>
                      <td className="font-semibold text-fg">{r.groupName || '—'}</td>
                      <td className="font-mono text-xs text-fg-muted break-all">{r.groupDn}</td>
                      <td>
                        <Badge tone={r.role === 'USER' ? 'neutral' : 'info'}>
                          {roleLabel(r.role)}
                        </Badge>
                      </td>
                      <td className="text-right">
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={mappingDeleting}
                          onClick={() => setConfirmTarget(r)}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </ResponsiveStack>
      );
    }

    return (
      <div className="studio-card p-8">
        <EmptyState
          icon={<Fingerprint size={20} />}
          title="No group mappings"
          description="Users sync as End User until a directory group is mapped to an Infinibay role."
        />
      </div>
    );
  };

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-fg m-0">
          Group Role Mappings{' '}
          <span className="text-fg-muted text-xs font-normal">· {mappings.length}</span>
        </h2>
      </div>
      <div className="studio-card p-4">
        <ResponsiveStack direction={{ base: 'col', lg: 'row' }} gap={3} align="end">
          <div className="flex-[2] min-w-0 w-full">
            <FormField label="Group DN">
              <TextField
                value={groupDn}
                onChange={(event) => setGroupDn(event.target.value)}
                placeholder="CN=VDI Admins,OU=Groups,DC=example,DC=com"
              />
            </FormField>
          </div>
          <div className="flex-1 min-w-0 w-full">
            <FormField label="Display name">
              <TextField
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                placeholder="VDI Admins"
              />
            </FormField>
          </div>
          <div className="w-full lg:w-44">
            <FormField label="Role">
              <StudioSelect
                size="md"
                ariaLabel="Role"
                value={groupRole}
                onChange={(value) => setGroupRole(value)}
                options={ROLE_OPTIONS}
              />
            </FormField>
          </div>
          <Button
            size="sm"
            variant="primary"
            loading={saving}
            disabled={!groupDn.trim()}
            onClick={onSave}
          >
            Save
          </Button>
        </ResponsiveStack>
      </div>
      {renderMappings()}

      {confirmTarget ? (
        <Dialog open size="sm" onClose={closeConfirm}>
          <DialogTitle>Remove group mapping?</DialogTitle>
          <DialogBody>
            <div className="flex flex-col gap-4">
              <p className="text-sm text-fg-muted m-0">
                Remove the mapping for{' '}
                <span className="font-medium text-fg">
                  {confirmTarget.groupName || confirmTarget.groupDn}
                </span>
                ? Members of this group will sync as End User until it is mapped again.
              </p>
              <div className="flex justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={closeConfirm}
                  disabled={mappingDeleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={confirmDelete}
                  loading={mappingDeleting}
                >
                  Remove mapping
                </Button>
              </div>
            </div>
          </DialogBody>
        </Dialog>
      ) : null}
    </section>
  );
}
