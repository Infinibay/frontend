'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Page,
  Alert,
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogBody,
  DialogTitle,
  EmptyState,
  FieldRow,
  FormField,
  ResponsiveStack,
  Skeleton,
  Textarea,
  TextField,
} from '@infinibay/harbor';
import {
  AlertCircle,
  Fingerprint,
  PlugZap,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  UserRoundCog,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/common/PageHeader';
import { StatusChip } from '@/components/common/StatusChip';
import { StudioSelect } from '@/components/common/StudioSelect';
import { usePageHeader } from '@/hooks/usePageHeader';
import { fetchUsers } from '@/state/slices/users';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { useRealtimeRefetch } from '@/hooks/useRealtimeRefetch';
import {
  useCreateIdentityProviderMutation,
  useDeleteIdentityProviderMutation,
  useIdentityProvidersQuery,
  useSyncIdentityProviderMutation,
  useTestIdentityProviderConfigMutation,
  useTestIdentityProviderMutation,
} from '@/gql/hooks';
import { timeAgo } from './[id]/_components/utils';

const TYPE_LABEL = {
  local: 'Local directory',
  ACTIVE_DIRECTORY: 'Active Directory',
  LDAP: 'LDAP',
};

const EMPTY_CONNECTOR_FORM = {
  providerType: 'ACTIVE_DIRECTORY',
  name: 'Active Directory',
  domain: '',
  host: '',
  port: '389',
  useTls: false,
  tlsCa: '',
  tlsInsecureSkipVerify: false,
  baseDn: '',
  bindDn: '',
  bindPassword: '',
  userFilter: '(objectClass=user)',
  groupFilter: '(objectClass=group)',
};

function parsePort(value, useTls) {
  const raw = String(value ?? '').trim();
  if (raw === '') return useTls ? 636 : 389;
  if (!/^\d+$/.test(raw)) return null;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return port;
}

function statusMeta(status) {
  switch (status) {
    case 'CONNECTED':
      return { dot: 'online', label: 'Connected' };
    case 'SYNCING':
      return { dot: 'provisioning', label: 'Syncing' };
    case 'ERROR':
      return { dot: 'error', label: 'Error' };
    case 'DISCONNECTED':
    default:
      return { dot: 'offline', label: 'Disconnected' };
  }
}

function roleLabel(role) {
  if (role === 'SUPER_ADMIN') return 'Super Admin';
  if (role === 'ADMIN') return 'Operator';
  return 'End User';
}

export default function IdentityListPage() {
  const router = useRouter();

  const helpConfig = useMemo(
    () => ({
      title: 'Identity & Directories',
      description: 'Manage local accounts and external directory connectors (Active Directory / LDAP).',
      icon: <Fingerprint size={20} />,
      sections: [
        {
          id: 'what',
          title: 'What it is',
          content:
            'Identity shows where user accounts come from — the built-in local directory plus any connected external LDAP/Active Directory providers.',
        },
        {
          id: 'when',
          title: 'When to use it',
          content:
            'Connect an external directory when you want staff to sign in with existing company credentials instead of managing local passwords.',
        },
        {
          id: 'action',
          title: 'Recommended action',
          content:
            'Click Add Connector to configure LDAP/AD, or use Manage Users to add local operators and workspace users.',
        },
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Identity', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Identity help',
    },
    [helpConfig],
  );

  const [dialogOpen, setDialogOpen] = useState(false);
  const [connectorForm, setConnectorForm] = useState(EMPTY_CONNECTOR_FORM);
  const [touched, setTouched] = useState({ name: false, port: false });
  const [formErrors, setFormErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const {
    data: users,
    isLoading,
    error,
    refresh,
  } = useEnsureData('users', fetchUsers, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 3 * 60 * 1000,
  });

  const {
    data: providerData,
    loading: providersLoading,
    error: providersError,
    refetch: refetchProviders,
  } = useIdentityProvidersQuery({
    fetchPolicy: 'cache-and-network',
  });

  useRealtimeRefetch('identity', refetchProviders, {
    actions: ['create', 'update', 'delete', 'completed', 'failed'],
  });

  const [createIdentityProvider, { loading: creatingProvider }] =
    useCreateIdentityProviderMutation();
  const [testIdentityProviderConfig, { loading: testingProviderConfig }] =
    useTestIdentityProviderConfigMutation();
  const [testIdentityProvider, { loading: providerTesting }] =
    useTestIdentityProviderMutation();
  const [syncIdentityProvider, { loading: providerSyncing }] =
    useSyncIdentityProviderMutation();
  const [deleteIdentityProvider, { loading: providerDeleting }] =
    useDeleteIdentityProviderMutation();

  const updateConnectorForm = (key, value) => {
    setConnectorForm((current) => ({ ...current, [key]: value }));
  };

  const clearFieldError = (key) => {
    setFormErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setConnectorForm(EMPTY_CONNECTOR_FORM);
    setTouched({ name: false, port: false });
    setFormErrors({});
  };

  const connectorInput = () => {
    const name = connectorForm.name.trim();
    const host = connectorForm.host.trim();
    const baseDn = connectorForm.baseDn.trim();
    const port = parsePort(connectorForm.port, connectorForm.useTls);

    const nextErrors = {};
    if (!name) nextErrors.name = 'Name is required';
    if (!host) nextErrors.host = 'Host is required';
    if (!baseDn) nextErrors.baseDn = 'Base DN is required';
    if (port === null) nextErrors.port = 'Port must be an integer between 1 and 65535';
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return null;

    return {
      providerType: connectorForm.providerType,
      name,
      domain: connectorForm.domain.trim() || null,
      host,
      port,
      useTls: connectorForm.useTls,
      tlsCa: connectorForm.tlsCa.trim() || null,
      tlsInsecureSkipVerify: connectorForm.tlsInsecureSkipVerify,
      baseDn,
      bindDn: connectorForm.bindDn.trim() || null,
      bindPassword: connectorForm.bindPassword || null,
      userFilter: connectorForm.userFilter.trim() || null,
      groupFilter: connectorForm.groupFilter.trim() || null,
    };
  };

  const handleCreateConnector = async () => {
    const input = connectorInput();
    if (!input) return;
    try {
      await createIdentityProvider({ variables: { input } });
      toast.success('Identity connector created');
      toast.info('Run Test or Sync to verify the directory connection');
      closeDialog();
      await refetchProviders();
    } catch (err) {
      toast.error(err?.message || 'Could not create identity connector');
    }
  };

  const handleTestConnectorConfig = async () => {
    const input = connectorInput();
    if (!input) return;
    try {
      const result = await testIdentityProviderConfig({ variables: { input } });
      const test = result?.data?.testIdentityProviderConfig;
      toast[test?.success ? 'success' : 'error'](test?.message || 'Connection test finished');
    } catch (err) {
      toast.error(err?.message || 'Connection test failed');
    }
  };

  const handleRowTest = async (provider) => {
    if (!provider?.id) return;
    try {
      const result = await testIdentityProvider({ variables: { id: provider.id } });
      const test = result?.data?.testIdentityProvider;
      toast[test?.success ? 'success' : 'error'](test?.message || 'Connection test finished');
      await refetchProviders();
    } catch (err) {
      toast.error(err?.message || 'Connection test failed');
    }
  };

  const handleRowSync = async (provider) => {
    if (!provider?.id) return;
    try {
      const result = await syncIdentityProvider({ variables: { id: provider.id } });
      const sync = result?.data?.syncIdentityProvider;
      toast[sync?.success ? 'success' : 'error'](sync?.message || 'Directory sync finished');
      await refetchProviders();
    } catch (err) {
      toast.error(err?.message || 'Directory sync failed');
    }
  };

  const confirmDeleteProvider = async () => {
    if (!deleteTarget?.id) return;
    try {
      await deleteIdentityProvider({ variables: { id: deleteTarget.id } });
      toast.success('Directory provider deleted');
      setDeleteTarget(null);
      await refetchProviders();
    } catch (err) {
      toast.error(err?.message || 'Could not delete directory provider');
    }
  };

  const handleRefresh = async () => {
    await Promise.allSettled([refresh(), refetchProviders()]);
  };

  const stats = useMemo(() => {
    const list = users || [];
    return {
      total: list.length,
      admins: list.filter((user) => user.role === 'ADMIN' || user.role === 'SUPER_ADMIN').length,
      endUsers: list.filter((user) => user.role === 'USER').length,
      lastCreatedAt: list
        .map((user) => user.createdAt)
        .filter(Boolean)
        .sort()
        .at(-1),
    };
  }, [users]);

  const providerRows = useMemo(() => {
    const externalProviders = providerData?.identityProviders || [];

    return [
      {
        id: 'local',
        name: 'Local Infinibay Directory',
        type: 'local',
        domain: 'Built-in accounts',
        status: error ? 'ERROR' : 'CONNECTED',
        lastSyncAt: stats.lastCreatedAt,
        usersSynced: stats.total,
        groupsSynced: 0,
        _external: false,
      },
      ...externalProviders.map((provider) => ({
        id: provider.id,
        name: provider.name,
        type: provider.providerType,
        domain: provider.domain || `${provider.host}:${provider.port}`,
        status: provider.status,
        lastSyncAt: provider.lastSyncAt,
        usersSynced: null,
        groupsSynced: null,
        host: provider.host,
        port: provider.port,
        enabled: provider.enabled,
        lastError: provider.lastError,
        _external: true,
      })),
    ];
  }, [error, providerData?.identityProviders, stats]);

  const roleRows = useMemo(() => {
    const list = users || [];
    const byRole = new Map();
    for (const user of list) {
      const role = user.role || 'USER';
      byRole.set(role, (byRole.get(role) || 0) + 1);
    }
    return ['SUPER_ADMIN', 'ADMIN', 'USER'].map((role) => ({
      id: role,
      role,
      users: byRole.get(role) || 0,
      scope:
        role === 'SUPER_ADMIN'
          ? 'Full platform ownership'
          : role === 'ADMIN'
            ? 'Operator console access'
            : 'Assigned desktops (/workspace)',
    }));
  }, [users]);

  const initialLoading =
    (isLoading && !users) || (providersLoading && !providerData && !providersError);
  const fatalError = !users && Boolean(error);
  const providersFailed = Boolean(providersError && !providerData);
  const providerCount = providerData?.identityProviders?.length || 0;

  return (
    <Page size="xl" gap="lg">
      <ResponsiveStack direction="col" gap={5}>
        <PageHeader
          title="Identity & Directories"
          count={`${providerRows.filter((p) => p.status === 'CONNECTED').length} connected · ${stats.total} user${stats.total !== 1 ? 's' : ''}`}
          description="Connect Active Directory or LDAP providers for unified sign-in and manage local accounts."
          primary={
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={14} />}
              onClick={() => setDialogOpen(true)}
            >
              Add Connector
            </Button>
          }
          secondary={
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={<UserRoundCog size={14} />}
                onClick={() => router.push('/users')}
              >
                Manage Users
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={<RefreshCw size={14} />}
                onClick={handleRefresh}
                disabled={isLoading || providersLoading}
              >
                Refresh
              </Button>
            </div>
          }
        />

        {initialLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="studio-card p-5"><Skeleton height={130} /></div>
            <div className="studio-card p-5"><Skeleton height={130} /></div>
          </div>
        ) : fatalError ? (
          <div className="studio-card p-10">
            <EmptyState
              icon={<Fingerprint size={24} />}
              title="Identity data unavailable"
              description="The backend identity directory could not be loaded."
              actions={
                <Button variant="primary" size="sm" onClick={handleRefresh}>
                  Retry
                </Button>
              }
            />
          </div>
        ) : users ? (
          <>
            {/* Directory Summary Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 studio-card p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Users size={16} className="text-accent" />
                  <h2 className="text-sm font-bold text-fg m-0">Local Directory Coverage</h2>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="rounded-lg border border-border-subtle bg-surface-1 p-3">
                    <div className="text-2xl font-extrabold font-mono text-fg">{stats.total}</div>
                    <div className="text-xs text-fg-muted mt-0.5">
                      Total {stats.total === 1 ? 'account' : 'accounts'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-surface-1 p-3">
                    <div className="text-2xl font-extrabold font-mono text-fg">{stats.admins}</div>
                    <div className="text-xs text-fg-muted mt-0.5">
                      {stats.admins === 1 ? 'Operator' : 'Operators'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-surface-1 p-3">
                    <div className="text-2xl font-extrabold font-mono text-fg">{stats.endUsers}</div>
                    <div className="text-xs text-fg-muted mt-0.5">
                      Workspace {stats.endUsers === 1 ? 'user' : 'users'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="studio-card p-5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Fingerprint size={16} className="text-accent" />
                    <h2 className="text-sm font-bold text-fg m-0">External Connectors</h2>
                  </div>
                  <Badge tone={providersFailed ? 'warning' : providerCount ? 'success' : 'neutral'}>
                    {providersFailed ? 'Unavailable' : `${providerCount} configured`}
                  </Badge>
                </div>
                <p className="text-xs text-fg-muted m-0 leading-relaxed">
                  {providersFailed
                    ? 'External directory connectors could not be loaded. Retry below.'
                    : 'Active Directory and LDAP connector profiles are stored encrypted in the backend with manual sync and group-to-role mapping.'}
                </p>
              </div>
            </div>

            {providersError ? (
              <Alert
                tone="warning"
                title="Could not load external directories"
                actions={
                  <Button size="sm" variant="secondary" onClick={() => refetchProviders()}>
                    Retry
                  </Button>
                }
              >
                {providersError.message ||
                  'The local directory is shown. External connectors may be missing or out of date.'}
              </Alert>
            ) : null}

            {/* Sign-in Sources Cards */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-fg m-0">
                  Sign-in Sources{' '}
                  <span className="text-fg-muted text-xs font-normal">· {providerRows.length}</span>
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {providerRows.map((dir) => {
                  const meta = statusMeta(dir.status);
                  return (
                    <div
                      key={dir.id}
                      onClick={() => router.push(dir._external ? `/identity/${dir.id}` : '/users')}
                      className="studio-card studio-card-hover p-5 space-y-4 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-fg m-0 truncate">{dir.name}</h3>
                          <div className="text-xs text-fg-muted font-mono mt-0.5 truncate">
                            {TYPE_LABEL[dir.type] || dir.type} · {dir.domain}
                          </div>
                        </div>
                        <StatusChip status={meta.dot} label={meta.label} size="xs" />
                      </div>

                      {dir.lastError ? (
                        <div className="flex items-center gap-1.5 text-xs text-warning bg-warning/10 rounded-md px-2.5 py-1.5">
                          <AlertCircle size={13} className="shrink-0" />
                          <span className="truncate" title={dir.lastError}>{dir.lastError}</span>
                        </div>
                      ) : null}

                      <div
                        className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted pt-3 border-t border-border-subtle"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span>
                          {dir.usersSynced != null ? `${dir.usersSynced} accounts · ` : ''}
                          Last sync {timeAgo(dir.lastSyncAt)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {dir._external ? (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={<PlugZap size={12} />}
                                disabled={providerTesting}
                                onClick={() => handleRowTest(dir)}
                              >
                                Test
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={<RefreshCw size={12} />}
                                disabled={providerSyncing}
                                onClick={() => handleRowSync(dir)}
                              >
                                Sync
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={`Delete ${dir.name}`}
                                icon={<Trash2 size={12} />}
                                onClick={() => setDeleteTarget(dir)}
                              />
                            </>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => router.push('/users')}
                            >
                              Manage Users
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Role Coverage Table */}
            <section className="studio-card overflow-hidden">
              <div className="px-5 py-3.5 border-b border-border-subtle flex items-center justify-between">
                <h2 className="text-sm font-bold text-fg m-0">Role Coverage</h2>
                <span className="text-xs font-mono text-fg-muted">{roleRows.length} roles</span>
              </div>
              <div className="overflow-x-auto">
                <table className="clean-table">
                  <thead>
                    <tr>
                      <th>Role</th>
                      <th>Scope</th>
                      <th className="text-right">Users</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roleRows.map((row) => (
                      <tr key={row.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <Shield size={14} className="text-accent shrink-0" />
                            <span className="font-semibold text-fg">{roleLabel(row.role)}</span>
                          </div>
                        </td>
                        <td className="text-fg-muted">{row.scope}</td>
                        <td className="font-mono text-xs text-fg text-right">{row.users}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : null}
      </ResponsiveStack>

      {dialogOpen ? (
        <Dialog
          open
          size="lg"
          onClose={() => {
            if (!creatingProvider && !testingProviderConfig) closeDialog();
          }}
        >
          <DialogTitle>Add Directory Connector</DialogTitle>
          <DialogBody>
            <div className="flex flex-col gap-4 w-full">
              <FieldRow>
                <FormField label="Type">
                  <StudioSelect
                    size="md"
                    ariaLabel="Directory type"
                    value={connectorForm.providerType}
                    onChange={(value) => {
                      updateConnectorForm('providerType', value);
                      if (!touched.name) {
                        updateConnectorForm(
                          'name',
                          value === 'LDAP' ? 'LDAP Directory' : 'Active Directory',
                        );
                      }
                      if (!touched.port) {
                        updateConnectorForm('port', connectorForm.useTls ? '636' : '389');
                      }
                    }}
                    options={[
                      { value: 'ACTIVE_DIRECTORY', label: 'Active Directory' },
                      { value: 'LDAP', label: 'LDAP' },
                    ]}
                  />
                </FormField>
                <FormField label="Name" required error={formErrors.name}>
                  <TextField
                    value={connectorForm.name}
                    onChange={(event) => {
                      updateConnectorForm('name', event.target.value);
                      setTouched((current) => ({ ...current, name: true }));
                      clearFieldError('name');
                    }}
                    placeholder="Corporate AD"
                  />
                </FormField>
              </FieldRow>

              <FieldRow>
                <FormField label="Host" required error={formErrors.host}>
                  <TextField
                    value={connectorForm.host}
                    onChange={(event) => {
                      updateConnectorForm('host', event.target.value);
                      clearFieldError('host');
                    }}
                    placeholder="dc01.example.com"
                  />
                </FormField>
                <FormField label="Port" required error={formErrors.port}>
                  <TextField
                    value={connectorForm.port}
                    onChange={(event) => {
                      updateConnectorForm('port', event.target.value);
                      setTouched((current) => ({ ...current, port: true }));
                      clearFieldError('port');
                    }}
                    placeholder={connectorForm.useTls ? '636' : '389'}
                  />
                </FormField>
              </FieldRow>

              <Checkbox
                label="Use TLS"
                checked={connectorForm.useTls}
                onChange={(event) => {
                  updateConnectorForm('useTls', event.target.checked);
                  if (!touched.port) {
                    updateConnectorForm('port', event.target.checked ? '636' : '389');
                  }
                }}
              />

              {connectorForm.useTls ? (
                <>
                  <FormField label="TLS CA certificate (PEM)">
                    <Textarea
                      rows={4}
                      value={connectorForm.tlsCa}
                      onChange={(event) => updateConnectorForm('tlsCa', event.target.value)}
                      placeholder="-----BEGIN CERTIFICATE-----"
                    />
                  </FormField>
                  <Checkbox
                    label="Skip TLS certificate validation (insecure — disables cert validation; ignored in production)"
                    checked={connectorForm.tlsInsecureSkipVerify}
                    onChange={(event) =>
                      updateConnectorForm('tlsInsecureSkipVerify', event.target.checked)
                    }
                  />
                </>
              ) : null}

              <FormField label="Domain">
                <TextField
                  value={connectorForm.domain}
                  onChange={(event) => updateConnectorForm('domain', event.target.value)}
                  placeholder="example.com"
                />
              </FormField>
              <FormField label="Base DN" required error={formErrors.baseDn}>
                <TextField
                  value={connectorForm.baseDn}
                  onChange={(event) => {
                    updateConnectorForm('baseDn', event.target.value);
                    clearFieldError('baseDn');
                  }}
                  placeholder="DC=example,DC=com"
                />
              </FormField>
              <FormField label="Bind DN">
                <TextField
                  value={connectorForm.bindDn}
                  onChange={(event) => updateConnectorForm('bindDn', event.target.value)}
                  placeholder="CN=infinibay,OU=Service Accounts,DC=example,DC=com"
                />
              </FormField>
              <FormField label="Bind password">
                <TextField
                  type="password"
                  value={connectorForm.bindPassword}
                  onChange={(event) => updateConnectorForm('bindPassword', event.target.value)}
                  placeholder="Stored encrypted in the backend"
                />
              </FormField>

              <FieldRow>
                <FormField label="User filter">
                  <TextField
                    value={connectorForm.userFilter}
                    onChange={(event) => updateConnectorForm('userFilter', event.target.value)}
                  />
                </FormField>
                <FormField label="Group filter">
                  <TextField
                    value={connectorForm.groupFilter}
                    onChange={(event) => updateConnectorForm('groupFilter', event.target.value)}
                  />
                </FormField>
              </FieldRow>

              <div className="flex justify-end gap-2 pt-3 border-t border-border-subtle">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={closeDialog}
                  disabled={creatingProvider || testingProviderConfig}
                >
                  Cancel
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleTestConnectorConfig}
                  loading={testingProviderConfig}
                  disabled={creatingProvider}
                >
                  Test Connection
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleCreateConnector}
                  loading={creatingProvider}
                  disabled={testingProviderConfig}
                >
                  Create Connector
                </Button>
              </div>
            </div>
          </DialogBody>
        </Dialog>
      ) : null}

      {deleteTarget ? (
        <Dialog
          open
          size="sm"
          onClose={() => {
            if (!providerDeleting) setDeleteTarget(null);
          }}
        >
          <DialogTitle>Delete this directory?</DialogTitle>
          <DialogBody>
            <div className="flex flex-col gap-4">
              <p className="text-sm text-fg-muted m-0">
                Removing <span className="font-medium text-fg">{deleteTarget.name}</span> deletes
                this connector. Users already imported from it stay in Infinibay but will no longer
                be synced or able to sign in through this directory. This cannot be undone.
              </p>
              <div className="flex justify-end gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setDeleteTarget(null)}
                  disabled={providerDeleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={confirmDeleteProvider}
                  loading={providerDeleting}
                >
                  Delete directory
                </Button>
              </div>
            </div>
          </DialogBody>
        </Dialog>
      ) : null}
    </Page>
  );
}
