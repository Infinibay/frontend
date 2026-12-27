'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Controller, useForm } from 'react-hook-form';
import { useMutation } from '@apollo/client/react';
import { toast } from 'sonner';
import {
  Page,
  Button,
  ButtonGroup,
  IconButton,
  TextField,
  Avatar,
  Alert,
  RoleBadge,
  PasswordStrength,
  ResponsiveStack,
  ResponsiveGrid,
  Spinner,
  Tooltip,
} from '@infinibay/harbor';
import {
  Camera,
  Download,
  Lock,
  ExternalLink,
  Eye,
  EyeOff,
  Keyboard,
  Monitor,
  User as UserIcon,
} from 'lucide-react';

import { UpdateUserDocument } from '@/gql/hooks';
import { realTimeCurrentUserUpdated, fetchCurrentUser } from '@/state/slices/auth';
import { PageHeader } from '@/components/common/PageHeader';
import { usePageHeader } from '@/hooks/usePageHeader';
import { getGravatarUrl } from '@/utils/gravatar';
import {
  detectClientOs,
  getClientDownloadLinks,
  getClientReleasesUrl,
} from '@/utils/displayProtocol';

const KEYBOARD_SHORTCUTS = [
  ['Ctrl + K', 'Open Command Palette (jump anywhere or trigger actions)'],
  ['↑ / ↓ (in Desktops)', 'Inspect workstations live without leaving Split Studio'],
  ['Enter (in Desktops)', 'Open full Workstation Studio for the selected desktop'],
  ['Tab / ↑ / ↓ (in Console)', 'Autocomplete commands & browse shell history'],
  ['Ctrl + L (in Console)', 'Clear terminal screen'],
];

function getRoleMeta(role) {
  const normalized = String(role || '').toUpperCase();
  if (normalized === 'SUPER_ADMIN') {
    return { key: 'owner', label: 'Super Admin', shellLabel: 'Super Admin · Operator Console' };
  }
  if (normalized === 'ADMIN') {
    return { key: 'admin', label: 'Operator', shellLabel: 'Operator · Operator Console' };
  }
  return { key: 'viewer', label: 'End User', shellLabel: 'End User · Workspace' };
}

export default function ProfilePage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const userLoading = useSelector((state) => state.auth.loading?.fetchUser);
  const userError = useSelector((state) => state.auth.error?.fetchUser);
  const [hideCurrent, setHideCurrent] = useState(true);
  const [hideNew, setHideNew] = useState(true);
  const [hideConfirm, setHideConfirm] = useState(true);
  const [clientOs, setClientOs] = useState('unknown');

  useEffect(() => {
    setClientOs(detectClientOs());
  }, []);

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    watch,
  } = useForm({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const currentPassword = watch('currentPassword');
  const newPassword = watch('newPassword');
  const confirmPassword = watch('confirmPassword');
  const isPasswordSection = Boolean(currentPassword || newPassword || confirmPassword);

  const [runUpdateUser, { loading: updateLoading }] = useMutation(UpdateUserDocument, {
    onCompleted: (data) => {
      dispatch(realTimeCurrentUserUpdated(data.updateUser));
      toast.success('Profile updated successfully');
      setValue('currentPassword', '');
      setValue('newPassword', '');
      setValue('confirmPassword', '');
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to update profile');
    },
  });

  useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    }
  }, [user, reset]);

  const helpConfig = useMemo(
    () => ({
      title: 'Profile & Client Access',
      description: 'Manage your account details, password, and 1-Click Infinibay Client downloads.',
      icon: <UserIcon size={20} />,
      sections: [
        {
          id: 'account',
          title: 'Account & password',
          content: 'Update your display name or rotate your password. Email changes are handled by an administrator.',
        },
        {
          id: 'client',
          title: '1-Click Desktop Client',
          content: 'Install the native Infinibay Client for low-latency GPU streaming, USB passthrough, audio, and drag-and-drop file sharing.',
        },
      ],
    }),
    [],
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Profile', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Profile help',
    },
    [helpConfig],
  );

  const onSubmit = async (data) => {
    try {
      const input = {};

      if (data.firstName.trim() !== (user.firstName || '')) {
        input.firstName = data.firstName.trim();
      }
      if (data.lastName.trim() !== (user.lastName || '')) {
        input.lastName = data.lastName.trim();
      }

      if (isPasswordSection && data.newPassword) {
        if (data.newPassword !== data.confirmPassword) {
          toast.error('New passwords do not match');
          return;
        }
        input.currentPassword = data.currentPassword;
        input.password = data.newPassword;
      }

      if (Object.keys(input).length === 0) {
        return toast.info('No changes to save');
      }

      await runUpdateUser({ variables: { id: user.id, input } });
    } catch {
      // Handled by mutation onError
    }
  };

  const gravatarUrl = useMemo(
    () => (user?.email ? getGravatarUrl(user.email, { size: 256 }) : undefined),
    [user?.email],
  );
  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : '';

  const { primaryDownload, allDownloads } = useMemo(() => {
    const links = getClientDownloadLinks();
    const releasesUrl = getClientReleasesUrl();
    const ordered = [links.windows, links.macos, links.linux, links.linuxAppImage];
    if (clientOs === 'windows') return { primaryDownload: links.windows, allDownloads: ordered };
    if (clientOs === 'macos') return { primaryDownload: links.macos, allDownloads: ordered };
    if (clientOs === 'linux') return { primaryDownload: links.linux, allDownloads: ordered };
    return {
      primaryDownload: {
        label: 'Download Infinibay Client',
        url: releasesUrl,
        note: 'Available for Windows (.exe), macOS (.dmg), and Linux (.deb / .AppImage).',
      },
      allDownloads: ordered,
    };
  }, [clientOs]);

  if (!user?.id) {
    return (
      <Page size="md" gap="md">
        <div className="studio-card p-6">
          {userError && !userLoading ? (
            <ResponsiveStack direction="col" gap={4}>
              <Alert tone="danger" title="Couldn't load your profile">
                {userError || 'We were unable to load your profile. Please try again.'}
              </Alert>
              <ResponsiveStack direction="row" justify="start">
                <Button
                  variant="secondary"
                  onClick={() => dispatch(fetchCurrentUser())}
                >
                  Retry
                </Button>
              </ResponsiveStack>
            </ResponsiveStack>
          ) : (
            <ResponsiveStack direction="row" gap={3} align="center" justify="center">
              <Spinner />
              <span className="text-sm text-fg-muted">Loading profile…</span>
            </ResponsiveStack>
          )}
        </div>
      </Page>
    );
  }

  const roleMeta = getRoleMeta(user.role);

  return (
    <Page size="lg" gap="lg">
      <div className="space-y-6 max-w-4xl">
        <PageHeader
          title="Profile & Client Access"
          description="Your account details, password settings, 1-Click Desktop App downloads, and keyboard shortcuts."
        />

        {/* Account Summary Strip */}
        <div className="studio-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-lg border border-border-subtle bg-surface-1 p-3.5 flex items-center gap-3.5">
            <Tooltip content="Change avatar on Gravatar">
              <a
                href="https://gravatar.com/profile/avatars"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Change avatar on Gravatar"
                className="group relative inline-flex shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-1"
              >
                <Avatar name={displayName} src={gravatarUrl} size="lg" />
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/55 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                  <Camera size={16} />
                </span>
              </a>
            </Tooltip>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-fg-subtle">
                Signed in as
              </div>
              <div className="text-sm font-bold text-fg truncate mt-0.5">{displayName}</div>
              <div className="text-xs text-fg-muted truncate">{user.email}</div>
            </div>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface-1 p-3.5 flex flex-col justify-center gap-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-fg-subtle">
              Shell Role
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <RoleBadge role={roleMeta.key} label={roleMeta.label} size="sm" />
              <span className="text-xs text-fg-muted">{roleMeta.shellLabel}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {/* Basic Information */}
          <section className="studio-card p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-fg">Basic Information</h2>
              <p className="text-xs text-fg-muted mt-0.5">
                Update your personal details. Only fill the fields you want to change.
              </p>
            </div>

            <ResponsiveGrid columns={{ base: 1, md: 2 }} gap={4}>
              <Controller
                name="firstName"
                control={control}
                rules={{ required: 'First name is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    label="First name"
                    placeholder="Your first name"
                    autoComplete="given-name"
                    error={fieldState.error?.message}
                    {...field}
                  />
                )}
              />
              <Controller
                name="lastName"
                control={control}
                rules={{ required: 'Last name is required' }}
                render={({ field, fieldState }) => (
                  <TextField
                    label="Last name"
                    placeholder="Your last name"
                    autoComplete="family-name"
                    error={fieldState.error?.message}
                    {...field}
                  />
                )}
              />
            </ResponsiveGrid>

            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <TextField
                  label="Email address"
                  type="email"
                  disabled
                  hint="Email address cannot be changed here. Ask an administrator to update it."
                  {...field}
                />
              )}
            />
          </section>

          {/* Change Password */}
          <section className="studio-card p-5 space-y-4">
            <div className="flex items-start gap-3">
              <span className="h-8 w-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center shrink-0 mt-0.5">
                <Lock size={16} />
              </span>
              <div>
                <h2 className="text-sm font-bold text-fg">Change Password</h2>
                <p className="text-xs text-fg-muted mt-0.5">
                  Leave all password fields blank to keep your current password.
                </p>
              </div>
            </div>

            <ResponsiveGrid columns={{ base: 1, md: 3 }} gap={4}>
              <Controller
                name="currentPassword"
                control={control}
                rules={{
                  required: isPasswordSection ? 'Current password is required' : false,
                }}
                render={({ field, fieldState }) => (
                  <TextField
                    label="Current password"
                    type={hideCurrent ? 'password' : 'text'}
                    autoComplete="current-password"
                    suffix={
                      <IconButton
                        size="sm"
                        variant="ghost"
                        label={hideCurrent ? 'Show password' : 'Hide password'}
                        icon={hideCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                        onClick={() => setHideCurrent((s) => !s)}
                        type="button"
                      />
                    }
                    error={fieldState.error?.message}
                    {...field}
                  />
                )}
              />

              <Controller
                name="newPassword"
                control={control}
                rules={{
                  required: isPasswordSection ? 'New password is required' : false,
                  minLength: isPasswordSection
                    ? { value: 8, message: 'At least 8 characters' }
                    : undefined,
                }}
                render={({ field, fieldState }) => (
                  <TextField
                    label="New password"
                    type={hideNew ? 'password' : 'text'}
                    autoComplete="new-password"
                    suffix={
                      <IconButton
                        size="sm"
                        variant="ghost"
                        label={hideNew ? 'Show password' : 'Hide password'}
                        icon={hideNew ? <EyeOff size={16} /> : <Eye size={16} />}
                        onClick={() => setHideNew((s) => !s)}
                        type="button"
                      />
                    }
                    error={fieldState.error?.message}
                    {...field}
                  />
                )}
              />

              <Controller
                name="confirmPassword"
                control={control}
                rules={{
                  required: isPasswordSection ? 'Please confirm your new password' : false,
                  validate: isPasswordSection
                    ? (v) => v === newPassword || 'Passwords do not match'
                    : undefined,
                }}
                render={({ field, fieldState }) => (
                  <TextField
                    label="Confirm new password"
                    type={hideConfirm ? 'password' : 'text'}
                    autoComplete="new-password"
                    suffix={
                      <IconButton
                        size="sm"
                        variant="ghost"
                        label={hideConfirm ? 'Show password' : 'Hide password'}
                        icon={hideConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                        onClick={() => setHideConfirm((s) => !s)}
                        type="button"
                      />
                    }
                    error={fieldState.error?.message}
                    {...field}
                  />
                )}
              />
            </ResponsiveGrid>

            {newPassword ? <PasswordStrength value={newPassword} /> : null}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border-subtle">
              <div>
                {isPasswordSection ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setValue('currentPassword', '');
                      setValue('newPassword', '');
                      setValue('confirmPassword', '');
                    }}
                  >
                    Cancel password change
                  </Button>
                ) : null}
              </div>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={updateLoading}
                disabled={updateLoading}
              >
                {updateLoading ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </section>
        </form>

        {/* 1-Click Desktop Client Downloads */}
        <section className="studio-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-fg inline-flex items-center gap-2">
                <Monitor size={15} className="text-accent" /> 1-Click Infinibay Client
              </h2>
              <p className="text-xs text-fg-muted mt-0.5">
                Native 60+ FPS GPU streaming with USB 3.0 peripherals, microphone, and drag-and-drop sharing.
              </p>
            </div>
            <a
              href={primaryDownload.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Download size={14} />
              <span>{primaryDownload.label}</span>
              <ExternalLink size={12} className="opacity-80" />
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {allDownloads.map((item) => (
              <a
                key={item.shortLabel}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border border-border-subtle bg-surface-1 hover:border-border-strong px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-fg">{item.shortLabel}</div>
                  <div className="text-[11px] text-fg-muted truncate">{item.note}</div>
                </div>
                <ExternalLink size={13} className="text-accent shrink-0" />
              </a>
            ))}
          </div>
        </section>

        {/* Keyboard Shortcuts */}
        <section className="studio-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-fg inline-flex items-center gap-2">
            <Keyboard size={15} className="text-accent" /> Keyboard Shortcuts
          </h2>
          <div className="divide-y divide-border-subtle text-xs">
            {KEYBOARD_SHORTCUTS.map(([keys, desc]) => (
              <div key={keys} className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-fg-muted">{desc}</span>
                <kbd className="rounded-md border border-border-default bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-fg shrink-0">
                  {keys}
                </kbd>
              </div>
            ))}
          </div>
        </section>

        {/* Gravatar Info */}
        <section className="studio-card p-5 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-fg">Profile Avatar</h2>
            <p className="text-xs text-fg-muted mt-0.5">
              Your avatar is managed through Gravatar, based on your email address.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <Avatar name={displayName} src={gravatarUrl} size="xl" />
            <div className="space-y-2.5">
              <p className="text-xs text-fg-muted m-0 leading-relaxed">
                Automatically synced from{' '}
                <code className="font-mono text-fg">{user.email}</code> via Gravatar.
                Create or update your Gravatar profile to customize your avatar.
              </p>
              <ButtonGroup>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<ExternalLink size={14} />}
                  onClick={() =>
                    window.open('https://gravatar.com', '_blank', 'noopener,noreferrer')
                  }
                >
                  Manage on Gravatar
                </Button>
              </ButtonGroup>
            </div>
          </div>
        </section>

        <Alert tone="info">
          Need to change your email address? Ask an administrator — it can&apos;t be
          self-serviced.
        </Alert>
      </div>
    </Page>
  );
}
