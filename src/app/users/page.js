'use client';

import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  UserPlus,
  Shield,
  Users as UsersIcon,
  Pencil,
  Trash2,
  RefreshCw,
  Search,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import {
  Page,
  Badge,
  Button,
  IconButton,
  TextField,
  Tooltip,
  FormField,
  Avatar,
  Alert,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogButtons,
  Drawer,
  EmptyState,
  Spinner,
  RoleBadge,
  PasswordStrength,
  ResponsiveStack,
  ResponsiveGrid,
} from '@infinibay/harbor';
import { PageHeader } from '@/components/common/PageHeader';
import { StudioSelect } from '@/components/common/StudioSelect';

import {
  fetchUsers,
  createUser,
  updateUser,
  deleteUser,
} from '@/state/slices/users';
import { selectUser } from '@/state/slices/auth';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { usePageHeader } from '@/hooks/usePageHeader';
import { usePermissions } from '@/hooks/usePermissions';
import { createDebugger } from '@/utils/debug';
import { toast } from 'sonner';

const debug = createDebugger('frontend:pages:users');

const ROLE_OPTIONS = [
  { value: 'USER', label: 'End User', subtitle: 'Workspace desktops only' },
  { value: 'ADMIN', label: 'Operator', subtitle: 'Manages desktops, departments & apps' },
];

const ROLE_SUMMARIES = {
  USER: 'Accesses assigned desktops only — cannot manage departments, users, or infrastructure.',
  ADMIN: 'Manages departments, desktops, blueprints, pools, and apps.',
  SUPER_ADMIN:
    'Full platform & infrastructure control, including hosts, security, and all admin settings.',
};

const ROLE_FILTER_OPTIONS = [
  { value: 'all', label: 'All roles' },
  { value: 'USER', label: 'End User' },
  { value: 'ADMIN', label: 'Operators & Admins' },
];

const USER_DELETE_ENABLED = false;
const DELETE_UNAVAILABLE_TIP = "User deletion isn't available yet";

const EMAIL_RE = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const MIN_PASSWORD_LENGTH = 8;

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  currentPassword: '',
  password: '',
  passwordConfirmation: '',
  role: 'USER',
};

function formatJoined(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function UserFormFields({
  form,
  setForm,
  mode,
  errors = {},
  clearError,
  canEditRole = true,
  isSelfEdit = false,
}) {
  const [hideA, setHideA] = useState(true);
  const [hideB, setHideB] = useState(true);
  const [hideCurrent, setHideCurrent] = useState(true);

  const update = (key) => (e) => {
    const value = e?.target ? e.target.value : e;
    setForm((prev) => ({ ...prev, [key]: value }));
    clearError?.(key);
  };

  const isCreate = mode === 'create';
  const isSuperAdmin = form.role === 'SUPER_ADMIN';

  const roleOptions = isSuperAdmin
    ? [...ROLE_OPTIONS, { value: 'SUPER_ADMIN', label: 'Super Admin', subtitle: 'Full control' }]
    : ROLE_OPTIONS;
  const roleSelectDisabled = !canEditRole || isSuperAdmin;
  const requiresCurrentPassword = isSelfEdit && !isCreate;

  const passwordMismatch =
    !!form.password &&
    !!form.passwordConfirmation &&
    form.password !== form.passwordConfirmation;
  const passwordsMatch =
    !!form.password &&
    !!form.passwordConfirmation &&
    form.password === form.passwordConfirmation;
  const confirmError =
    errors.passwordConfirmation ||
    (passwordMismatch ? 'Passwords do not match' : undefined);

  return (
    <ResponsiveStack direction="col" gap={4}>
      <ResponsiveGrid columns={{ base: 1, sm: 2 }} gap={3}>
        <FormField label="First name" required>
          <TextField
            value={form.firstName}
            onChange={update('firstName')}
            error={errors.firstName}
          />
        </FormField>
        <FormField label="Last name" required>
          <TextField
            value={form.lastName}
            onChange={update('lastName')}
            error={errors.lastName}
          />
        </FormField>
      </ResponsiveGrid>

      {isCreate && (
        <FormField label="Email" required>
          <TextField
            type="email"
            value={form.email}
            onChange={update('email')}
            error={errors.email}
          />
        </FormField>
      )}

      {requiresCurrentPassword && (
        <FormField
          label="Current password"
          optional={!form.password}
          required={!!form.password}
        >
          <TextField
            type={hideCurrent ? 'password' : 'text'}
            icon={<Lock size={16} />}
            suffix={
              <IconButton
                size="sm"
                variant="ghost"
                label={hideCurrent ? 'Show password' : 'Hide password'}
                icon={hideCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                onClick={() => setHideCurrent((s) => !s)}
              />
            }
            value={form.currentPassword || ''}
            onChange={update('currentPassword')}
            error={errors.currentPassword}
          />
        </FormField>
      )}

      <ResponsiveGrid columns={{ base: 1, sm: 2 }} gap={3}>
        <FormField
          label={isCreate ? 'Password' : 'New password'}
          required={isCreate}
          optional={!isCreate}
        >
          <TextField
            type={hideA ? 'password' : 'text'}
            icon={<Lock size={16} />}
            suffix={
              <IconButton
                size="sm"
                variant="ghost"
                label={hideA ? 'Show password' : 'Hide password'}
                icon={hideA ? <EyeOff size={16} /> : <Eye size={16} />}
                onClick={() => setHideA((s) => !s)}
              />
            }
            value={form.password || ''}
            onChange={update('password')}
            error={errors.password}
          />
        </FormField>
        <FormField label="Confirm password" required={isCreate}>
          <TextField
            type={hideB ? 'password' : 'text'}
            icon={<Lock size={16} />}
            suffix={
              <IconButton
                size="sm"
                variant="ghost"
                label={hideB ? 'Show password' : 'Hide password'}
                icon={hideB ? <EyeOff size={16} /> : <Eye size={16} />}
                onClick={() => setHideB((s) => !s)}
              />
            }
            value={form.passwordConfirmation || ''}
            onChange={update('passwordConfirmation')}
            valid={passwordsMatch && !confirmError ? true : undefined}
            error={confirmError}
          />
        </FormField>
      </ResponsiveGrid>

      {form.password ? <PasswordStrength value={form.password} /> : null}

      {passwordsMatch && !confirmError && (
        <Badge tone="success">Passwords match</Badge>
      )}

      <FormField label="Role" required error={errors.role}>
        <StudioSelect
          size="md"
          value={form.role}
          onChange={(v) => {
            setForm((prev) => ({ ...prev, role: v }));
            clearError?.('role');
          }}
          options={roleOptions}
          disabled={roleSelectDisabled}
          ariaLabel="Select user role"
        />
        {ROLE_SUMMARIES[form.role] ? (
          <div className="mt-2 flex items-start gap-2 rounded-md border border-border-subtle bg-surface-1 px-3 py-2 text-xs text-fg-muted">
            <Shield size={13} className="mt-0.5 shrink-0 text-fg-subtle" />
            <span>
              <strong className="text-fg">
                {form.role === 'SUPER_ADMIN'
                  ? 'Super Admin'
                  : form.role === 'ADMIN'
                    ? 'Operator'
                    : 'End User'}
                :
              </strong>{' '}
              {ROLE_SUMMARIES[form.role]}
            </span>
          </div>
        ) : null}
      </FormField>
    </ResponsiveStack>
  );
}

export default function UsersPage() {
  const dispatch = useDispatch();
  const currentUser = useSelector(selectUser);
  const { can, isLoading: permsLoading } = usePermissions();

  const canCreate = permsLoading || can('user:create');
  const canEdit = permsLoading || can('user:edit');
  const canDelete = permsLoading || can('user:delete');
  const canEditRole = permsLoading || can('role:edit');

  const {
    data: users,
    isLoading,
    error,
    refresh,
  } = useEnsureData('users', fetchUsers, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 3 * 60 * 1000,
  });

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selected, setSelected] = useState([]);

  const [drawerMode, setDrawerMode] = useState(null);
  const [drawerForm, setDrawerForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const clearFormError = (field) =>
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const openCreate = () => {
    setDrawerForm(EMPTY_FORM);
    setEditingId(null);
    setFormErrors({});
    setDrawerMode('create');
  };

  const openEdit = (user) => {
    setDrawerForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      currentPassword: '',
      password: '',
      passwordConfirmation: '',
      role: user.role || 'USER',
    });
    setEditingId(user.id);
    setFormErrors({});
    setDrawerMode('edit');
  };

  const closeDrawer = () => {
    setDrawerMode(null);
    setEditingId(null);
    setDrawerForm(EMPTY_FORM);
    setFormErrors({});
  };

  const filtered = useMemo(() => {
    const list = users || [];
    const q = search.trim().toLowerCase();
    return list.filter((u) => {
      if (roleFilter !== 'all') {
        const matchesRole =
          roleFilter === 'ADMIN'
            ? u.role === 'ADMIN' || u.role === 'SUPER_ADMIN'
            : u.role === roleFilter;
        if (!matchesRole) return false;
      }
      if (!q) return true;
      return (
        u.email?.toLowerCase().includes(q) ||
        u.firstName?.toLowerCase().includes(q) ||
        u.lastName?.toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const stats = useMemo(() => {
    const list = users || [];
    return {
      total: list.length,
      admins: list.filter((u) => u.role === 'ADMIN' || u.role === 'SUPER_ADMIN').length,
      users: list.filter((u) => u.role === 'USER').length,
    };
  }, [users]);

  const helpConfig = useMemo(
    () => ({
      title: 'Users',
      description: 'Manage operators and end users who can sign into Infinibay.',
      icon: <UsersIcon size={20} />,
      sections: [
        {
          id: 'creating',
          title: 'Creating users',
          icon: <UserPlus size={16} />,
          content: (
            <p>
              Click <strong>New User</strong> to add a team member with name, email,
              password, and role. End Users land directly in the calm <code>/workspace</code> shell.
            </p>
          ),
        },
        {
          id: 'roles',
          title: 'Roles',
          icon: <Shield size={16} />,
          content: (
            <p>
              <strong>End User</strong> accesses assigned desktops only.{' '}
              <strong>Operator</strong> manages departments, desktops, and apps.{' '}
              <strong>Super Admin</strong> has full platform &amp; infrastructure control.
            </p>
          ),
        },
      ],
      quickTips: [
        'Click any user row to edit their name, role, or password',
        'Use the search box and role filter to locate accounts quickly',
        'Fine-grained per-role permissions live in Roles & Policies',
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Users', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Users help',
    },
    [helpConfig],
  );

  const isSelfEdit =
    drawerMode === 'edit' && editingId != null && currentUser?.id === editingId;

  const validateForm = () => {
    const form = drawerForm;
    const e = {};
    if (!form.firstName) e.firstName = 'First name is required';
    if (!form.lastName) e.lastName = 'Last name is required';
    if (!form.role) e.role = 'Role is required';

    if (drawerMode === 'create') {
      if (!form.email) e.email = 'Email is required';
      else if (!EMAIL_RE.test(form.email)) e.email = 'Enter a valid email address';

      if (!form.password) e.password = 'Password is required';
      else if (form.password.length < MIN_PASSWORD_LENGTH)
        e.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;

      if (!form.passwordConfirmation)
        e.passwordConfirmation = 'Please confirm your password';
      else if (form.password !== form.passwordConfirmation)
        e.passwordConfirmation = 'Passwords do not match';
    } else if (form.password || form.passwordConfirmation) {
      if (form.password.length < MIN_PASSWORD_LENGTH)
        e.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
      if (form.password !== form.passwordConfirmation)
        e.passwordConfirmation = 'Passwords do not match';
      if (isSelfEdit && !form.currentPassword)
        e.currentPassword = 'Enter your current password to change it';
    }
    return e;
  };

  const handleSave = async () => {
    const form = drawerForm;
    const validation = validateForm();
    setFormErrors(validation);
    if (Object.keys(validation).length > 0) return;

    if (drawerMode === 'create') {
      setSaving(true);
      try {
        const createInput = {
          email: form.email,
          firstName: form.firstName,
          lastName: form.lastName,
          role: form.role,
          password: form.password,
          passwordConfirmation: form.passwordConfirmation,
        };
        await dispatch(createUser(createInput)).unwrap();
        toast.success('User created');
        closeDrawer();
      } catch (e) {
        toast.error(e.message || 'Failed to create user');
      } finally {
        setSaving(false);
      }
      return;
    }

    const input = {
      firstName: form.firstName,
      lastName: form.lastName,
      ...(isSelfEdit ? {} : { role: form.role }),
      ...(form.password && form.passwordConfirmation
        ? {
            password: form.password,
            passwordConfirmation: form.passwordConfirmation,
            ...(isSelfEdit ? { currentPassword: form.currentPassword } : {}),
          }
        : {}),
    };
    setSaving(true);
    try {
      await dispatch(updateUser({ id: editingId, input })).unwrap();
      toast.success('User updated');
      closeDrawer();
    } catch (e) {
      toast.error(e.message || 'Failed to update user');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const isBulk = deleteTarget === 'bulk';
    const labelFor = (id) => {
      const u = (users || []).find((x) => x.id === id);
      return u?.email || u?.firstName || id;
    };
    setDeleting(true);
    try {
      if (isBulk) {
        const ids = [...selected];
        const results = await Promise.allSettled(
          ids.map((id) => dispatch(deleteUser(id)).unwrap()),
        );
        const succeededIds = ids.filter((_, i) => results[i].status === 'fulfilled');
        const failed = ids
          .map((id, i) => ({ id, result: results[i] }))
          .filter(({ result }) => result.status === 'rejected');

        setSelected((prev) => prev.filter((id) => !succeededIds.includes(id)));

        if (failed.length === 0) {
          toast.success(
            `${succeededIds.length} ${succeededIds.length === 1 ? 'user' : 'users'} deleted`,
          );
          setDeleteTarget(null);
        } else if (succeededIds.length === 0) {
          const reason = failed[0].result.reason?.message || 'deletion failed';
          toast.error(`Couldn't delete users: ${reason}`);
        } else {
          const first = failed[0];
          const reason = first.result.reason?.message || 'unknown error';
          toast.warning(
            `${succeededIds.length} deleted, ${failed.length} failed (${labelFor(first.id)}: ${reason})`,
          );
        }
      } else {
        await dispatch(deleteUser(deleteTarget.id)).unwrap();
        toast.success('User deleted');
        setDeleteTarget(null);
      }
    } catch (e) {
      toast.error(e.message || 'Failed to delete user');
    } finally {
      setDeleting(false);
    }
  };

  debug.info('Users page:', {
    count: users?.length || 0,
    filteredCount: filtered.length,
    selected: selected.length,
  });

  const countText =
    stats.total === 0
      ? null
      : [
          `${stats.total} ${stats.total === 1 ? 'member' : 'members'}`,
          stats.admins > 0
            ? `${stats.admins} ${stats.admins === 1 ? 'operator' : 'operators'}`
            : null,
        ]
          .filter(Boolean)
          .join(' · ');

  return (
    <Page size="xl" gap="lg">
      <ResponsiveStack direction="col" gap={5}>
        <PageHeader
          title="Users"
          count={countText}
          description="Manage operators, department leads, and end users assigned to desktops."
          secondary={
            <Button
              size="sm"
              variant="secondary"
              icon={<RefreshCw size={14} />}
              onClick={refresh}
              disabled={isLoading}
            >
              Refresh
            </Button>
          }
          primary={
            <Tooltip
              content={
                canCreate
                  ? 'Create a new user'
                  : "You don't have permission to create users"
              }
            >
              <span>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<UserPlus size={14} />}
                  disabled={!canCreate}
                  onClick={openCreate}
                >
                  New User
                </Button>
              </span>
            </Tooltip>
          }
          filters={
            <>
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search users by name or email…"
                  aria-label="Search users"
                  className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-9 pr-3 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                />
              </div>
              <StudioSelect
                size="sm"
                value={roleFilter}
                onChange={setRoleFilter}
                ariaLabel="Filter by role"
                className="w-48"
                options={ROLE_FILTER_OPTIONS}
              />
              {selected.length > 0 && canDelete && USER_DELETE_ENABLED && (
                <Button
                  variant="destructive"
                  size="sm"
                  icon={<Trash2 size={14} />}
                  onClick={() => setDeleteTarget('bulk')}
                >
                  Delete {selected.length}
                </Button>
              )}
            </>
          }
        />

        {error && (
          <Alert
            tone="danger"
            title="Couldn't load users"
            actions={
              <Button size="sm" onClick={refresh} icon={<RefreshCw size={14} />}>
                Retry
              </Button>
            }
          >
            {String(error.message || error)}
          </Alert>
        )}

        {isLoading && !users?.length ? (
          <div className="studio-card p-10 flex items-center justify-center gap-3">
            <Spinner />
            <span className="text-sm text-fg-muted">Loading users…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="studio-card p-10">
            <EmptyState
              icon={<UsersIcon size={24} />}
              title={users?.length ? 'No matching users' : 'No users yet'}
              description={
                users?.length
                  ? 'No users match the current search or role filter.'
                  : 'Create the first teammate to get started.'
              }
              actions={
                users?.length ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      setSearch('');
                      setRoleFilter('all');
                    }}
                  >
                    Clear filters
                  </Button>
                ) : (
                  <Tooltip
                    content={
                      canCreate
                        ? 'Create a new user'
                        : "You don't have permission to create users"
                    }
                  >
                    <span>
                      <Button
                        size="sm"
                        variant="primary"
                        icon={<UserPlus size={14} />}
                        disabled={!canCreate}
                        onClick={openCreate}
                      >
                        New User
                      </Button>
                    </span>
                  </Tooltip>
                )
              }
            />
          </div>
        ) : (
          <div className="studio-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((u) => {
                    const fullName =
                      `${u.firstName || ''} ${u.lastName || ''}`.trim() || '—';
                    return (
                      <tr
                        key={u.id}
                        className={canEdit ? 'cursor-pointer' : undefined}
                        onClick={canEdit ? () => openEdit(u) : undefined}
                      >
                        <td>
                          <div className="flex items-center gap-3">
                            <Avatar name={fullName !== '—' ? fullName : u.email} size="sm" />
                            <div className="min-w-0">
                              <div className="font-semibold text-fg truncate">
                                {fullName}
                                {currentUser?.id === u.id ? (
                                  <span className="ml-1.5 text-[10px] font-medium text-accent">
                                    (you)
                                  </span>
                                ) : null}
                              </div>
                              <div className="text-[11px] text-fg-muted truncate">
                                {u.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          {u.role === 'SUPER_ADMIN' ? (
                            <RoleBadge role="owner" label="Super Admin" />
                          ) : u.role === 'ADMIN' ? (
                            <RoleBadge role="admin" label="Operator" />
                          ) : (
                            <RoleBadge role="viewer" label="End User" />
                          )}
                        </td>
                        <td className="text-xs font-mono text-fg-muted whitespace-nowrap">
                          {formatJoined(u.createdAt)}
                        </td>
                        <td
                          className="text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-1">
                            <Tooltip
                              content={
                                canEdit
                                  ? 'Edit user'
                                  : "You don't have permission to edit users"
                              }
                            >
                              <span>
                                <IconButton
                                  size="sm"
                                  variant="ghost"
                                  label="Edit user"
                                  icon={<Pencil size={14} />}
                                  disabled={!canEdit}
                                  onClick={() => openEdit(u)}
                                />
                              </span>
                            </Tooltip>
                            <Tooltip
                              content={
                                !USER_DELETE_ENABLED
                                  ? DELETE_UNAVAILABLE_TIP
                                  : canDelete
                                    ? 'Delete user'
                                    : "You don't have permission to delete users"
                              }
                            >
                              <span>
                                <IconButton
                                  size="sm"
                                  variant="ghost"
                                  label="Delete user"
                                  icon={<Trash2 size={14} />}
                                  disabled={!canDelete || !USER_DELETE_ENABLED}
                                  onClick={() => setDeleteTarget(u)}
                                />
                              </span>
                            </Tooltip>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </ResponsiveStack>

      {/* Create/Edit Drawer */}
      <Drawer
        open={drawerMode !== null}
        onClose={closeDrawer}
        side="right"
        size="min(440px, 100vw)"
        title={drawerMode === 'create' ? 'New User' : 'Edit User'}
        footer={
          <ResponsiveStack direction="row" gap={2} justify="end">
            <Button
              variant="secondary"
              size="sm"
              onClick={closeDrawer}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              loading={saving}
              disabled={saving}
            >
              {drawerMode === 'create' ? 'Create user' : 'Save changes'}
            </Button>
          </ResponsiveStack>
        }
      >
        <UserFormFields
          form={drawerForm}
          setForm={setDrawerForm}
          mode={drawerMode || 'create'}
          errors={formErrors}
          clearError={clearFormError}
          canEditRole={canEditRole}
          isSelfEdit={isSelfEdit}
        />
      </Drawer>

      {/* Delete confirmation */}
      <Dialog
        open={!!deleteTarget}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        size="sm"
      >
        <DialogTitle>
          <ResponsiveStack direction="row" gap={2} align="center">
            <Trash2 size={16} />
            <span>
              Delete {deleteTarget === 'bulk' ? `${selected.length} users` : 'user'}
            </span>
          </ResponsiveStack>
        </DialogTitle>
        <DialogDescription>
          {deleteTarget && deleteTarget !== 'bulk'
            ? `Remove ${deleteTarget.firstName || ''} ${deleteTarget.lastName || ''} (${deleteTarget.email})?`
            : 'Remove all selected users?'}
        </DialogDescription>
        <DialogBody>
          <p className="text-sm text-fg-muted m-0">
            This cannot be undone. The account will no longer be able to sign in and
            any desktops they own will be orphaned unless reassigned first.
          </p>
        </DialogBody>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setDeleteTarget(null)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            loading={deleting}
            disabled={deleting}
          >
            Delete
          </Button>
        </DialogButtons>
      </Dialog>
    </Page>
  );
}
