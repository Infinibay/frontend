'use client';

import { useCallback, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
} from 'lucide-react';
import { Page, Button, IconButton, Alert, EmptyState, Spinner } from '@infinibay/harbor';
import { PageHeader } from '@/components/common/PageHeader';
import { StudioModal } from '@/components/common/StudioModal';
import { OsIcon } from '@/components/common/OsIcon';
import { AppIcon } from '@/components/common/AppIcon';

import { fetchApplications, deleteApplication } from '@/state/slices/applications';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { usePageHeader } from '@/hooks/usePageHeader';
import { toast } from '@/hooks/use-toast';
import {
  ApplicationEditorModal,
  inferAppCategory,
  isImageIconUrl,
  parseInstallCommand,
} from './components/ApplicationEditorModal';

function normalizeAppOsList(app) {
  const cmd = parseInstallCommand(app?.installCommand);
  const raw = Array.from(
    new Set([
      ...(app?.os || []).map((o) => String(o).toLowerCase()),
      ...Object.keys(cmd).map((o) => String(o).toLowerCase()),
    ])
  );
  return raw.map((o) => (o.startsWith('win') ? 'windows' : o)).filter((v, i, arr) => arr.indexOf(v) === i);
}

export default function ApplicationsPage() {
  const dispatch = useDispatch();

  const {
    data: applications,
    isLoading,
    error,
    refresh,
  } = useEnsureData('applications', fetchApplications, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 5 * 60 * 1000,
  });

  const [query, setQuery] = useState('');
  const [osFilter, setOsFilter] = useState('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingApp(null);
    setEditorOpen(true);
  };

  const openEdit = (app) => {
    setEditingApp(app);
    setEditorOpen(true);
  };

  const handleDelete = useCallback(async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await dispatch(deleteApplication({ id: pendingDelete.id })).unwrap();
      toast({
        variant: 'success',
        title: 'Application deleted',
        description: `"${pendingDelete.name}" was removed from the catalog.`,
      });
      setPendingDelete(null);
    } catch (err) {
      toast({
        variant: 'error',
        title: 'Could not delete application',
        description: String(err?.message || err),
      });
    } finally {
      setDeleting(false);
    }
  }, [dispatch, pendingDelete]);

  const filtered = useMemo(() => {
    const list = applications || [];
    const q = query.trim().toLowerCase();
    return list.filter((app) => {
      const osList = normalizeAppOsList(app);
      if (osFilter !== 'all' && !osList.includes(osFilter)) return false;
      if (q) {
        const cat = inferAppCategory(app).toLowerCase();
        const hay = `${app.name || ''} ${app.description || ''} ${cat}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [applications, query, osFilter]);

  const helpConfig = useMemo(
    () => ({
      title: 'Applications',
      description: 'Cross-OS software catalog with independent per-OS install scripts deployed silently by Infinibay Agent.',
      icon: <Package size={20} />,
      sections: [
        {
          id: 'creating',
          title: 'What it is',
          icon: <Package size={16} />,
          content: (
            <p>
              Reusable software packages with independent PowerShell (Windows) and Bash (Ubuntu /
              Fedora) installation scripts.
            </p>
          ),
        },
        {
          id: 'details',
          title: 'When to use it',
          icon: <Settings size={16} />,
          content: (
            <p>
              Attach applications to Blueprints or pick them in the New Desktop wizard for
              zero-touch software setup.
            </p>
          ),
        },
        {
          id: 'action',
          title: 'Recommended action',
          icon: <Search size={16} />,
          content: <p>Click any application card to inspect or edit its per-OS install scripts.</p>,
        },
      ],
    }),
    []
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Applications', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Applications help',
    },
    [helpConfig]
  );

  const total = applications?.length || 0;
  const crossOs = (applications || []).filter((a) => normalizeAppOsList(a).length > 1).length;
  const countText =
    total === 0
      ? null
      : [
          `${total} package${total !== 1 ? 's' : ''}`,
          crossOs > 0 ? `${crossOs} cross-OS` : null,
        ]
          .filter(Boolean)
          .join(' · ');

  return (
    <Page size="xl" gap="lg">
      <PageHeader
        title="Applications"
        count={countText}
        description="Cross-OS software catalog with independent per-OS install scripts deployed silently by Infinibay Agent."
        secondary={
          <IconButton
            size="sm"
            variant="ghost"
            label="Refresh"
            icon={<RefreshCw size={14} />}
            onClick={() => refresh().catch(() => {})}
            disabled={isLoading}
          />
        }
        primary={
          <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={openCreate}>
            New Application
          </Button>
        }
        filters={
          <div className="flex flex-wrap items-center gap-3 w-full">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-subtle"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search apps by name or category…"
                className="w-full h-9 rounded-md border border-border-default bg-surface-1 pl-9 pr-3 text-xs text-fg focus:outline-none focus:border-accent"
              />
            </div>
            <div className="inline-flex rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
              {[
                { id: 'all', label: 'All OS' },
                { id: 'windows', label: 'Windows' },
                { id: 'ubuntu', label: 'Ubuntu' },
                { id: 'fedora', label: 'Fedora' },
              ].map((os) => (
                <button
                  key={os.id}
                  type="button"
                  onClick={() => setOsFilter(os.id)}
                  className={`px-2.5 py-1 rounded transition-colors ${
                    osFilter === os.id
                      ? 'bg-accent text-white font-medium'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {os.label}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {error && (
        <Alert
          tone="danger"
          title="Couldn't load applications"
          actions={
            <Button size="sm" onClick={() => refresh().catch(() => {})} icon={<RefreshCw size={14} />}>
              Retry
            </Button>
          }
        >
          {String(error.message || error)}
        </Alert>
      )}

      {isLoading && total === 0 ? (
        <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
          <Spinner />
          <span>Loading applications…</span>
        </div>
      ) : total === 0 ? (
        <div className="studio-card p-10">
          <EmptyState
            icon={<Package size={24} />}
            title="No applications in catalog"
            description="Add Windows, Ubuntu, or Fedora packages for zero-touch deployment."
            actions={
              <Button size="sm" variant="primary" icon={<Plus size={14} />} onClick={openCreate}>
                New Application
              </Button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="studio-card p-10">
          <EmptyState
            icon={<Package size={22} />}
            title="No applications match your filters"
            description="Try clearing your search or switching the OS filter."
            actions={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setQuery('');
                  setOsFilter('all');
                }}
              >
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((app) => {
            const osList = normalizeAppOsList(app);
            const cat = inferAppCategory(app);
            const paramCount = Object.keys(app.parameters || {}).length;

            return (
              <div
                key={app.id}
                role="button"
                tabIndex={0}
                onClick={() => openEdit(app)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openEdit(app);
                  }
                }}
                className="studio-card studio-card-hover p-5 flex flex-col justify-between gap-4 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AppIcon
                        appId={app.id}
                        name={app.name}
                        category={cat}
                        iconUrl={isImageIconUrl(app.icon) ? app.icon : undefined}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-fg truncate m-0">{app.name}</h3>
                        <div className="text-xs text-fg-muted mt-0.5">
                          {cat} ·{' '}
                          <span className="font-mono text-[11px]">
                            {osList.length} OS {osList.length === 1 ? 'script' : 'scripts'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                      {osList.map((o) => (
                        <OsIcon key={o} os={o === 'windows' ? 'windows11' : o} size={15} />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-fg-muted leading-relaxed m-0 line-clamp-2">
                    {app.description || 'Silent deployment package managed by Infinibay Agent.'}
                  </p>
                </div>

                <div
                  className="flex items-center justify-between pt-3 border-t border-border-subtle text-xs gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-fg-subtle font-mono text-[11px]">
                    {paramCount > 0 ? `${paramCount} param${paramCount !== 1 ? 's' : ''}` : 'Zero-input install'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<Pencil size={12} />}
                      onClick={() => openEdit(app)}
                    >
                      Edit
                    </Button>
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label={`Delete ${app.name}`}
                      icon={<Trash2 size={13} />}
                      onClick={() => setPendingDelete(app)}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ApplicationEditorModal
        open={editorOpen}
        app={editingApp}
        onClose={() => setEditorOpen(false)}
        onSaved={() => refresh().catch(() => {})}
        onRequestDelete={(app) => setPendingDelete(app)}
      />

      <StudioModal
        open={!!pendingDelete}
        onClose={() => !deleting && setPendingDelete(null)}
        title={`Delete "${pendingDelete?.name || 'application'}"?`}
        description="This removes the application catalog entry and its per-OS install scripts. Desktops will no longer be able to pull it."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPendingDelete(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              icon={<Trash2 size={13} />}
              onClick={handleDelete}
              loading={deleting}
              disabled={deleting}
            >
              Delete Application
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">This action cannot be undone.</p>
      </StudioModal>
    </Page>
  );
}
