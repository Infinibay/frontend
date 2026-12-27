'use client';

import { useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Blocks,
  Layers,
  FolderTree,
  Copy,
  Plus,
  Pencil,
  Play,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import {
  Page,
  Button,
  Alert,
  EmptyState,
  Spinner,
  IconButton,
  Tooltip,
  Badge,
} from '@infinibay/harbor';
import { PageHeader } from '@/components/common/PageHeader';
import { OsIcon } from '@/components/common/OsIcon';
import { StudioModal } from '@/components/common/StudioModal';
import { formatVramRange, osLabel } from './lib/blueprint-model';

import { CreateCategoryDialog } from './components/create-category-dialog';
import { EditCategoryDialog } from './components/edit-category-dialog';
import { BlueprintEditorModal } from './components/BlueprintEditorModal';
import { destroyTemplate, fetchTemplates } from '@/state/slices/templates';
import {
  destroyTemplateCategory,
  fetchTemplateCategories,
} from '@/state/slices/templateCategories';
import { fetchApplications } from '@/state/slices/applications';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { usePageHeader } from '@/hooks/usePageHeader';
import { createDebugger } from '@/utils/debug';

const debug = createDebugger('frontend:pages:templates');

function BlueprintCard({ template, appNameById, onEdit, onDeploy }) {
  const inUseCount = template.totalMachines || 0;
  const appNames = useMemo(() => {
    const links = template.applications || [];
    return links
      .map((a) => a.name || appNameById.get(a.applicationId) || null)
      .filter(Boolean);
  }, [template.applications, appNameById]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onEdit(template)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEdit(template);
        }
      }}
      className="studio-card studio-card-hover p-5 flex flex-col justify-between gap-4 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-lg border border-border-subtle bg-surface-1 flex items-center justify-center shrink-0">
              <OsIcon os={template.osType || 'windows11'} size={22} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-fg truncate m-0">{template.name}</h3>
                {template.status === 'draft' && (
                  <Badge tone="warning" size="sm">
                    Draft
                  </Badge>
                )}
              </div>
              <div className="text-xs text-fg-muted mt-0.5">
                {template.osType ? osLabel(template.osType) : 'OS not set'}
                {template.goldenImage?.status === 'published'
                  ? ` · Baked (~${template.estimatedBootSec || 14}s)`
                  : ''}
              </div>
            </div>
          </div>
          <Badge tone="neutral">{inUseCount} in use</Badge>
        </div>

        {template.description ? (
          <p className="text-xs text-fg-muted leading-relaxed m-0 line-clamp-2">
            {template.description}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
          <span className="rounded bg-surface-2 px-2 py-0.5 text-fg">{template.cores} vCPU</span>
          <span className="rounded bg-surface-2 px-2 py-0.5 text-fg">{template.ram} GB RAM</span>
          <span className="rounded bg-surface-2 px-2 py-0.5 text-fg">
            {template.storage} GB Disk
          </span>
          {template.gpuEnabled && (
            <span className="rounded bg-accent/15 text-accent px-2 py-0.5">
              InfiniGPU{' '}
              {formatVramRange(template.gpuVramMinMb, template.gpuVramMaxMb, template.gpuMode)}
            </span>
          )}
        </div>

        <div className="text-[11px] text-fg-muted flex flex-wrap items-center gap-1.5">
          <span>Includes:</span>
          {appNames.length === 0 ? (
            <span className="text-fg">Base OS only</span>
          ) : (
            <>
              {appNames.slice(0, 3).map((appName) => (
                <span
                  key={appName}
                  className="rounded border border-border-subtle bg-surface-1 px-1.5 py-0.5 text-fg"
                >
                  {appName}
                </span>
              ))}
              {appNames.length > 3 && (
                <span className="rounded bg-accent/15 text-accent font-mono px-1.5 py-0.5 font-semibold">
                  +{appNames.length - 3} more
                </span>
              )}
            </>
          )}
        </div>
      </div>

      <div
        className="flex items-center justify-between pt-3 border-t border-border-subtle gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="sm"
          icon={<Pencil size={12} />}
          onClick={() => onEdit(template)}
        >
          View &amp; Edit
        </Button>
        <Button
          variant="primary"
          size="sm"
          icon={<Play size={13} />}
          onClick={() => onDeploy(template)}
        >
          Deploy Desktop
        </Button>
      </div>
    </div>
  );
}

export default function TemplatesPage() {
  const dispatch = useDispatch();
  const router = useRouter();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingBlueprint, setEditingBlueprint] = useState(null);
  const [defaultCategoryId, setDefaultCategoryId] = useState('');
  const [deleteTemplateTarget, setDeleteTemplateTarget] = useState(null);
  const [deleteCategoryTarget, setDeleteCategoryTarget] = useState(null);
  const [editingCategory, setEditingCategory] = useState(null);
  const [isDeletingTemplate, setIsDeletingTemplate] = useState(false);
  const [isDeletingCategory, setIsDeletingCategory] = useState(false);

  const {
    data: templates,
    isLoading: templatesLoading,
    error: templatesError,
    refresh: refreshTemplates,
  } = useEnsureData('templates', fetchTemplates, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 5 * 60 * 1000,
    transform: (data) => data.items || data || [],
  });

  const {
    data: categories,
    isLoading: categoriesLoading,
    error: categoriesError,
    refresh: refreshCategories,
  } = useEnsureData('templateCategories', fetchTemplateCategories, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 10 * 60 * 1000,
    transform: (data) => data.items || data || [],
  });

  const { data: apps = [] } = useEnsureData('applications', fetchApplications, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 5 * 60 * 1000,
  });

  const appNameById = useMemo(
    () => new Map((apps || []).map((a) => [a.id, a.name])),
    [apps]
  );

  const loading = templatesLoading || categoriesLoading;
  const error = templatesError || categoriesError;

  const handleRefresh = () => {
    refreshTemplates().catch(() => {});
    refreshCategories().catch(() => {});
  };

  const openCreate = (catId = '') => {
    setEditingBlueprint(null);
    setDefaultCategoryId(catId || categories?.[0]?.id || '');
    setEditorOpen(true);
  };

  const openEdit = (bp) => {
    setEditingBlueprint(bp);
    setDefaultCategoryId(bp.categoryId || '');
    setEditorOpen(true);
  };

  const handleDeployDesktop = (bp) => {
    router.push(`/desktops/new?blueprint=${encodeURIComponent(bp.id)}`);
  };

  const handleDeleteTemplate = async () => {
    if (!deleteTemplateTarget) return;
    setIsDeletingTemplate(true);
    try {
      await dispatch(destroyTemplate(deleteTemplateTarget.id)).unwrap();
      toast.success(`Blueprint "${deleteTemplateTarget.name}" deleted`);
      refreshTemplates().catch(() => {});
      setDeleteTemplateTarget(null);
    } catch (err) {
      debug.error('delete template', err);
      toast.error(`Could not delete blueprint: ${err.message}`);
    } finally {
      setIsDeletingTemplate(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!deleteCategoryTarget) return;
    setIsDeletingCategory(true);
    try {
      await dispatch(destroyTemplateCategory(deleteCategoryTarget.id)).unwrap();
      toast.success(`Category "${deleteCategoryTarget.name}" deleted`);
      refreshCategories().catch(() => {});
      setDeleteCategoryTarget(null);
    } catch (err) {
      debug.error('delete category', err);
      toast.error(`Could not delete category: ${err.message}`);
    } finally {
      setIsDeletingCategory(false);
    }
  };

  const templatesByCategory = useMemo(() => {
    const map = {};
    (templates || []).forEach((t) => {
      const cid = t.categoryId;
      if (!map[cid]) map[cid] = [];
      map[cid].push(t);
    });
    return map;
  }, [templates]);

  const uncategorized = useMemo(() => {
    const known = new Set((categories || []).map((c) => c.id));
    return (templates || []).filter((t) => !t.categoryId || !known.has(t.categoryId));
  }, [templates, categories]);

  const stats = useMemo(
    () => ({
      categories: categories?.length || 0,
      templates: templates?.length || 0,
      inUse: (templates || []).filter((t) => (t.totalMachines || 0) > 0).length,
    }),
    [templates, categories]
  );

  const helpConfig = useMemo(
    () => ({
      title: 'Blueprints',
      description: 'Reusable desktop recipes combining OS, compute specs, elastic GPU VRAM, apps, and startup scripts.',
      icon: <Layers size={20} />,
      sections: [
        {
          id: 'what',
          title: 'What it is',
          icon: <Layers size={16} />,
          content: (
            <p>
              Reusable workstation configurations combining operating system, exact CPU/RAM/Disk
              specs, InfiniGPU VRAM, pre-installed apps, and startup scripts.
            </p>
          ),
        },
        {
          id: 'when',
          title: 'When to use it',
          icon: <FolderTree size={16} />,
          content: (
            <p>
              Define a Blueprint once per team or workload so new desktops deploy in one click with
              consistent tooling.
            </p>
          ),
        },
        {
          id: 'action',
          title: 'Recommended action',
          icon: <Copy size={16} />,
          content: (
            <p>
              Click Deploy Desktop on any Blueprint card to open the New Desktop wizard pre-filled
              with that recipe.
            </p>
          ),
        },
      ],
    }),
    []
  );

  usePageHeader(
    {
      breadcrumbs: [
        { label: 'Home', href: '/overview' },
        { label: 'Blueprints', isCurrent: true },
      ],
      actions: [],
      helpConfig,
      helpTooltip: 'Blueprints help',
    },
    []
  );

  const countText =
    stats.templates === 0
      ? null
      : [
          `${stats.templates} blueprint${stats.templates !== 1 ? 's' : ''}`,
          `${stats.categories} categor${stats.categories !== 1 ? 'ies' : 'y'}`,
          stats.inUse > 0 ? `${stats.inUse} in use` : null,
        ]
          .filter(Boolean)
          .join(' · ');

  let body;
  if ((templatesLoading || categoriesLoading) && (categories || []).length === 0 && (templates || []).length === 0) {
    body = (
      <div className="flex items-center justify-center gap-3 py-16 text-sm text-fg-muted">
        <Spinner />
        <span>Loading blueprints…</span>
      </div>
    );
  } else if (
    !categoriesLoading &&
    !categoriesError &&
    (categories || []).length === 0 &&
    uncategorized.length === 0
  ) {
    body = (
      <div className="studio-card p-10">
        <EmptyState
          icon={<Blocks size={24} />}
          title="No blueprints yet"
          description="Create a category and your first Blueprint so every new team member gets a ready-to-work desktop in one click."
          actions={
            <CreateCategoryDialog>
              <Button size="sm" variant="primary" icon={<Plus size={14} />}>
                New Category
              </Button>
            </CreateCategoryDialog>
          }
        />
      </div>
    );
  } else {
    body = (
      <div className="space-y-6">
        {(categories || []).map((category) => {
          const list = templatesByCategory[category.id] || [];
          const canDelete = list.length === 0;

          return (
            <section key={category.id} className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-fg-subtle m-0 truncate">
                    {category.name}
                  </h2>
                  <span className="text-xs text-fg-muted font-mono">({list.length})</span>
                  {category.description ? (
                    <span className="hidden md:inline text-xs text-fg-muted truncate">
                      — {category.description.replace(/machine templates/gi, 'blueprints')}
                    </span>
                  ) : null}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <IconButton
                    size="sm"
                    variant="ghost"
                    label="Edit category"
                    icon={<Pencil size={13} />}
                    onClick={() => setEditingCategory(category)}
                  />
                  {canDelete ? (
                    <IconButton
                      size="sm"
                      variant="ghost"
                      label="Delete category"
                      icon={<Trash2 size={13} />}
                      onClick={() => setDeleteCategoryTarget(category)}
                    />
                  ) : (
                    <Tooltip
                      content={`Contains ${list.length} blueprint${list.length !== 1 ? 's' : ''}`}
                    >
                      <span>
                        <IconButton
                          size="sm"
                          variant="ghost"
                          label="Delete category"
                          icon={<Trash2 size={13} />}
                          disabled
                        />
                      </span>
                    </Tooltip>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<Plus size={13} />}
                    onClick={() => openCreate(category.id)}
                  >
                    Add
                  </Button>
                </div>
              </div>

              {list.length === 0 ? (
                <div className="studio-card p-5 text-xs text-fg-muted flex items-center justify-between">
                  <span>No blueprints in this category yet.</span>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Plus size={13} />}
                    onClick={() => openCreate(category.id)}
                  >
                    New Blueprint
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {list.map((template) => (
                    <BlueprintCard
                      key={template.id}
                      template={template}
                      appNameById={appNameById}
                      onEdit={openEdit}
                      onDeploy={handleDeployDesktop}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}

        {uncategorized.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-fg-subtle m-0">
                Uncategorized
              </h2>
              <span className="text-xs text-fg-muted font-mono">({uncategorized.length})</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {uncategorized.map((template) => (
                <BlueprintCard
                  key={template.id}
                  template={template}
                  appNameById={appNameById}
                  onEdit={openEdit}
                  onDeploy={handleDeployDesktop}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <Page size="xl" gap="lg">
      <PageHeader
        title="Blueprints"
        count={countText}
        description="Reusable desktop recipes combining OS, compute specs, elastic GPU VRAM, apps, and startup scripts."
        secondary={
          <div className="flex items-center gap-2">
            <IconButton
              size="sm"
              variant="ghost"
              label="Refresh"
              icon={<RefreshCw size={14} />}
              onClick={handleRefresh}
              disabled={loading}
            />
            <CreateCategoryDialog>
              <Button size="sm" variant="secondary" icon={<Plus size={14} />}>
                New Category
              </Button>
            </CreateCategoryDialog>
          </div>
        }
        primary={
          <Button
            size="sm"
            variant="primary"
            icon={<Plus size={14} />}
            onClick={() => openCreate()}
          >
            New Blueprint
          </Button>
        }
      />

      {error ? (
        <Alert
          tone="danger"
          title="Couldn't load blueprints"
          actions={
            <Button size="sm" onClick={handleRefresh} icon={<RefreshCw size={14} />}>
              Retry
            </Button>
          }
        >
          {String(error.message || error)}
        </Alert>
      ) : null}

      {body}

      <BlueprintEditorModal
        open={editorOpen}
        blueprint={editingBlueprint}
        categories={categories || []}
        defaultCategoryId={defaultCategoryId}
        onClose={() => setEditorOpen(false)}
        onSaved={() => refreshTemplates().catch(() => {})}
        onRequestDelete={(bp) => setDeleteTemplateTarget(bp)}
      />

      {editingCategory ? (
        <EditCategoryDialog
          category={editingCategory}
          open
          onOpenChange={(o) => !o && setEditingCategory(null)}
        />
      ) : null}

      <StudioModal
        open={!!deleteTemplateTarget}
        onClose={() => !isDeletingTemplate && setDeleteTemplateTarget(null)}
        title={`Delete "${deleteTemplateTarget?.name || 'blueprint'}"?`}
        description="Only the blueprint is removed; existing desktops created from it keep running."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeleteTemplateTarget(null)}
              disabled={isDeletingTemplate}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDeleteTemplate}
              loading={isDeletingTemplate}
              disabled={isDeletingTemplate}
            >
              Delete Blueprint
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">
          This action cannot be undone. You can recreate the recipe later if needed.
        </p>
      </StudioModal>

      <StudioModal
        open={!!deleteCategoryTarget}
        onClose={() => !isDeletingCategory && setDeleteCategoryTarget(null)}
        title={`Delete category "${deleteCategoryTarget?.name || ''}"?`}
        description="The category must be empty before it can be removed."
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeleteCategoryTarget(null)}
              disabled={isDeletingCategory}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDeleteCategory}
              loading={isDeletingCategory}
              disabled={isDeletingCategory}
            >
              Delete Category
            </Button>
          </>
        }
      >
        <p className="text-xs text-fg-muted m-0">
          This permanently removes the empty category from the Blueprints catalog.
        </p>
      </StudioModal>
    </Page>
  );
}
