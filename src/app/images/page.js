'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { getSocketService } from '@/services/socketService';
import {
  Page,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  IconTile,
  ResponsiveStack,
  SegmentedControl,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogButtons,
  Skeleton,
  FormattedBytes,
} from '@infinibay/harbor';
import { Plus, RefreshCcw, Layers } from 'lucide-react';

import client from '@/apollo-client';
import { PageHeader } from '@/components/common/PageHeader';
import { RowContextMenu } from '@/components/common/RowContextMenu';
import { usePageHeader } from '@/hooks/usePageHeader';
import IsosTab from '@/components/settings/IsosTab';
import { createDebugger } from '@/utils/debug';
import {
  DELETE,
  DEPRECATE,
  FILTERS,
  GOLDEN_IMAGES_QUERY,
  PUBLISH,
  RETRY_BUILD,
  familyChip,
  groupIntoFamilies,
  normStatus,
  osLabel,
} from './imagesGql';
import {
  GoldenImageRow,
  NewGoldenImageDialog,
  buildRowItems,
  osVisual,
} from './GoldenImageComponents';

const debug = createDebugger('frontend:pages:images');

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function GoldenImagesPage() {
  usePageHeader({
    breadcrumbs: [
      { label: 'Home', href: '/overview' },
      { label: 'Images & ISOs', isCurrent: true },
    ],
    helpConfig: {
      title: 'Images & ISOs',
      description: 'Manage reusable Golden Images and base OS installer ISOs.',
      icon: <Layers size={20} />,
      sections: [
        {
          id: 'what',
          title: 'What it is',
          content: 'ISOs are operating system installers (Ubuntu, Fedora, Windows). Golden Images are pre-configured snapshots of a desktop you can clone in seconds.',
        },
        {
          id: 'when',
          title: 'When to use it',
          content: 'Upload or download an ISO to build your first desktop. Create a Golden Image once a desktop has your apps and updates ready.',
        },
        {
          id: 'action',
          title: 'Recommended action',
          content: 'Switch to Base OS ISOs to get an installer, or click New Golden Image to capture an existing desktop.',
        },
      ],
    },
  }, []);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [prefillMachineId, setPrefillMachineId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const progressRef = useRef({});
  // Tracks row mutations currently in flight (keyed by `${resultKey}:${id}`) so a
  // rapid double-click on a Publish/Deprecate/Retry action can't fire the same
  // mutation twice.
  const inFlightRef = useRef(new Set());

  const searchParams = useSearchParams();
  const router = useRouter();

  // Support `/images?capture=<vmId>` — opened from the desktops context
  // menu. Clear the query once the dialog is visible so a refresh
  // doesn't reopen it.
  useEffect(() => {
    const capture = searchParams?.get('capture');
    if (capture) {
      setPrefillMachineId(capture);
      setDialogOpen(true);
      router.replace('/images');
    }
  }, [searchParams, router]);

  const fetchImages = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await client.query({
        query: GOLDEN_IMAGES_QUERY,
        fetchPolicy: 'network-only',
      });
      const next = (data?.goldenImages ?? []).map((img) => ({
        ...img,
        status: normStatus(img.status),
      }));
      // Prune stale progress entries for images that are no longer building
      // so a finished build doesn't leave a dangling progress bar behind.
      const building = new Set(
        next.filter((img) => img.status === 'building').map((img) => img.id)
      );
      for (const id of Object.keys(progressRef.current)) {
        if (!building.has(id)) delete progressRef.current[id];
      }
      setImages(next);
      setError(null);
    } catch (err) {
      debug.error('fetch', err);
      const message = err.message || 'Failed to load golden images';
      setError(message);
      // The empty-state branch renders a persistent ErrorState; when a refresh
      // fails while a list is already on screen that branch never shows, so
      // surface a toast too rather than failing silently.
      toast.error(`Failed to load golden images: ${message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchImages();
  }, [fetchImages]);

  // Subscribe to real-time build progress events via WebSocket.
  // Progress updates ({ id, progressPercent, step }) are stored in a ref
  // so rows can render them without triggering full list re-renders.
  useEffect(() => {
    let unsubProgress;
    let unsubUpdate;
    try {
      const socketService = getSocketService();

      unsubProgress = socketService.subscribeToResource('golden_images', 'progress', (event) => {
        const d = event?.data;
        if (!d?.id) return;
        progressRef.current[d.id] = { progressPercent: d.progressPercent ?? 0, step: d.step ?? '' };
        // Trigger a shallow re-render to pick up the new progress data.
        setImages((prev) => prev.map((img) => img.id === d.id ? { ...img } : img));
      });

      // Also listen for 'update' events (publish / deprecate / status changes)
      // so the list stays fresh without manual polling.
      unsubUpdate = socketService.subscribeToResource('golden_images', 'update', (event) => {
        const d = event?.data;
        if (!d?.id) return;
        // Match the fetch path: the wire status may be an uppercase enum key,
        // so normalise before comparing / merging.
        const patch = { ...d };
        if (patch.status != null) patch.status = normStatus(patch.status);
        // A build that has moved past 'building' no longer needs its transient
        // progress entry; drop it so the row stops rendering a progress bar.
        if (patch.status && patch.status !== 'building') delete progressRef.current[d.id];
        let known = false;
        setImages((prev) => {
          known = prev.some((img) => img.id === d.id);
          if (!known) return prev;
          return prev.map((img) =>
            img.id === d.id ? { ...img, ...patch, updatedAt: patch.updatedAt ?? img.updatedAt } : img
          );
        });
        // The event references an image we don't have yet (created elsewhere,
        // or a family member we never fetched) — reconcile with a full refetch.
        if (!known) fetchImages();
      });
    } catch (err) {
      debug.warn('WebSocket subscription for golden_images failed', err);
    }

    return () => {
      unsubProgress?.();
      unsubUpdate?.();
    };
  }, [fetchImages]);

  // Per-status tallies feed both the filter labels and the header count line.
  const statusCounts = useMemo(() => {
    const c = { all: images.length, building: 0, published: 0, draft: 0, failed: 0, deprecated: 0 };
    for (const img of images) {
      if (c[img.status] !== undefined) c[img.status] += 1;
    }
    return c;
  }, [images]);

  // The active bucket can empty out from under us (e.g. the last build finishes
  // while "Building" is selected). Fall back to "All" so the control never
  // points at a segment that no longer exists.
  useEffect(() => {
    if (statusFilter !== 'all' && !statusCounts[statusFilter]) {
      setStatusFilter('all');
    }
  }, [statusFilter, statusCounts]);

  const allFamilies = useMemo(() => groupIntoFamilies(images), [images]);

  const visibleFamilies = useMemo(() => {
    if (statusFilter === 'all') return allFamilies;
    return groupIntoFamilies(images.filter((img) => img.status === statusFilter));
  }, [images, statusFilter, allFamilies]);

  const filterItems = useMemo(
    () =>
      FILTERS.filter((f) => f.value === 'all' || statusCounts[f.value] > 0).map((f) => ({
        value: f.value,
        label: (
          <span className="inline-flex items-center gap-1.5">
            {f.label}
            <span className="tabular-nums text-fg-subtle">
              {f.value === 'all' ? images.length : statusCounts[f.value]}
            </span>
          </span>
        ),
      })),
    [statusCounts, images.length]
  );

  const totalBytes = useMemo(
    () => images.reduce((sum, img) => sum + Number(img.sizeBytes || 0), 0),
    [images]
  );

  const countNode = (
    <>
      {images.length} image{images.length !== 1 ? 's' : ''} · {allFamilies.length}{' '}
      famil{allFamilies.length !== 1 ? 'ies' : 'y'}
      {statusCounts.published > 0 ? ` · ${statusCounts.published} published` : ''}
      {totalBytes > 0 ? (
        <>
          {' '}· <FormattedBytes value={totalBytes} binary decimals={0} /> on disk
        </>
      ) : null}
    </>
  );

  // resultKey is the mutation's top-level field. The publish/deprecate/retry
  // mutations return a { success, error } envelope (HTTP 200 even on failure),
  // so we must inspect it rather than relying on a thrown error.
  const onAction = useCallback(
    async (mutation, id, successMsg, resultKey) => {
      const key = `${resultKey}:${id}`;
      if (inFlightRef.current.has(key)) return;
      inFlightRef.current.add(key);
      try {
        const { data } = await client.mutate({ mutation, variables: { id } });
        const payload = data?.[resultKey];
        if (!payload?.success) {
          throw new Error(payload?.error || 'Operation failed');
        }
        toast.success(successMsg);
        fetchImages();
      } catch (err) {
        toast.error(err.message || 'Operation failed');
      } finally {
        inFlightRef.current.delete(key);
      }
    },
    [fetchImages]
  );

  // Delete returns a bare Boolean, so its success check differs from the
  // envelope mutations above. The confirm dialog stays open on failure.
  const confirmDelete = useCallback(async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { data } = await client.mutate({
        mutation: DELETE,
        variables: { id: deleteTarget.id },
      });
      if (data?.deleteGoldenImage !== true) {
        throw new Error('Delete failed');
      }
      toast.success(`Deleted ${deleteTarget.name} v${deleteTarget.version}`);
      setDeleteTarget(null);
      fetchImages();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setDeleting(false);
    }
  }, [deleteTarget, fetchImages]);

  const initialTab = searchParams?.get('tab') === 'isos' ? 'isos' : 'golden';
  const [activeHubTab, setActiveHubTab] = useState(initialTab);

  useEffect(() => {
    const t = searchParams?.get('tab') === 'isos' ? 'isos' : 'golden';
    setActiveHubTab(t);
  }, [searchParams]);

  return (
    <Page>
      <ResponsiveStack direction="col" gap={4}>
        <PageHeader
          title="Images & ISOs"
          count={activeHubTab === 'golden' ? countNode : undefined}
          secondary={
            <ResponsiveStack direction="row" gap={2} align="center">
              <SegmentedControl
                size="sm"
                value={activeHubTab}
                onChange={(v) => {
                  setActiveHubTab(v);
                  router.replace(v === 'isos' ? '/images?tab=isos' : '/images');
                }}
                items={[
                  { value: 'golden', label: 'Golden Images' },
                  { value: 'isos', label: 'Base OS ISOs' },
                ]}
              />
              {activeHubTab === 'golden' ? (
                <IconButton
                  size="sm"
                  variant="ghost"
                  label="Refresh"
                  icon={<RefreshCcw size={14} />}
                  onClick={fetchImages}
                  disabled={loading}
                />
              ) : null}
            </ResponsiveStack>
          }
          primary={
            activeHubTab === 'golden' ? (
              <Button
                size="sm"
                variant="primary"
                icon={<Plus size={14} />}
                onClick={() => setDialogOpen(true)}
              >
                New Golden Image
              </Button>
            ) : null
          }
          filters={
            activeHubTab === 'golden' && images.length > 0 && filterItems.length > 1 ? (
              <SegmentedControl
                size="sm"
                value={statusFilter}
                onChange={setStatusFilter}
                items={filterItems}
              />
            ) : null
          }
        />

        {activeHubTab === 'isos' ? (
          <IsosTab />
        ) : loading && images.length === 0 ? (
          <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading golden images">
            {[0, 1].map((f) => (
              <section key={f} className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <Skeleton height={40} width={40} />
                  <div className="flex flex-col gap-1.5">
                    <Skeleton height={16} width={200} />
                    <Skeleton height={12} width={140} />
                  </div>
                </div>
                <div className="ml-5 flex flex-col gap-2 border-l border-border-subtle pl-4">
                  {[0, 1].map((r) => (
                    <div key={r} className="flex items-center gap-3 py-1">
                      <Skeleton height={16} width={32} />
                      <Skeleton height={20} width={80} />
                      <div className="flex-1">
                        <Skeleton height={14} />
                      </div>
                      <Skeleton height={14} width={64} />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : error && images.length === 0 ? (
          <ErrorState
            title="Couldn’t load golden images"
            description={error}
            onRetry={fetchImages}
          />
        ) : images.length === 0 ? (
          <EmptyState
            icon={<Layers size={20} />}
            title="No golden images yet"
            description="Save a configured desktop as a reusable image to launch new ones in seconds."
            actions={
              <Button variant="primary" icon={<Plus size={14} />} onClick={() => setDialogOpen(true)}>
                New Golden Image
              </Button>
            }
          />
        ) : visibleFamilies.length === 0 ? (
          <EmptyState
            icon={<Layers size={20} />}
            title={`No ${statusFilter} images`}
            description="Nothing matches this filter right now."
            actions={
              <Button variant="secondary" onClick={() => setStatusFilter('all')}>
                Show all images
              </Button>
            }
          />
        ) : (
          <RowContextMenu
            rows={images}
            buildItems={(img) => buildRowItems(img, { onAction, onRequestDelete: setDeleteTarget })}
            labelFor={(img) => `${img.name} · v${img.version}`}
          >
            <div className="flex flex-col gap-6">
              {visibleFamilies.map(({ root, versions }) => {
                const os = osVisual(root.osType);
                const chip = familyChip(versions);
                const published = versions.filter((v) => v.status === 'published');
                const current = published.length
                  ? published.reduce((a, b) => (a.version > b.version ? a : b))
                  : null;
                return (
                  <section key={root.id} className="flex flex-col gap-3">
                    <header className="flex items-center gap-3">
                      <IconTile icon={os.icon} tone={os.tone} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-semibold m-0 text-fg truncate">{root.name}</h2>
                          <Badge tone={chip.tone} pulse={chip.pulse}>{chip.label}</Badge>
                        </div>
                        <p className="text-xs text-fg-muted m-0 mt-0.5">
                          {osLabel(root.osType)}
                          {root.osVersion ? ` ${root.osVersion}` : ''} · {versions.length}{' '}
                          version{versions.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                    </header>

                    <div className="ml-5 flex flex-col gap-1 border-l border-border-subtle pl-4">
                      {versions
                        .slice()
                        .reverse()
                        .map((v) => (
                          <GoldenImageRow
                            key={v.id}
                            image={v}
                            progress={progressRef.current[v.id]}
                            isCurrent={!!current && v.id === current.id}
                            onPublish={() =>
                              onAction(PUBLISH, v.id, `Published ${v.name} v${v.version}`, 'publishGoldenImage')
                            }
                            onDeprecate={() =>
                              onAction(DEPRECATE, v.id, `Deprecated ${v.name} v${v.version}`, 'deprecateGoldenImage')
                            }
                            onRetry={() =>
                              onAction(RETRY_BUILD, v.id, `Retrying build for ${v.name} v${v.version}`, 'retryBuildGoldenImage')
                            }
                            onDelete={() => setDeleteTarget(v)}
                          />
                        ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </RowContextMenu>
        )}
      </ResponsiveStack>

      {dialogOpen && (
        <NewGoldenImageDialog
          prefillMachineId={prefillMachineId}
          onClose={() => {
            setDialogOpen(false);
            setPrefillMachineId(null);
          }}
          onCreated={() => {
            setDialogOpen(false);
            setPrefillMachineId(null);
            fetchImages();
          }}
        />
      )}

      <Dialog open={!!deleteTarget} onClose={() => !deleting && setDeleteTarget(null)} size="sm">
        <DialogTitle>
          {deleteTarget ? `Delete ${deleteTarget.name} v${deleteTarget.version}?` : 'Delete golden image'}
        </DialogTitle>
        <DialogDescription>
          This permanently removes the sealed qcow2. Existing clones are unaffected, but you
          won’t be able to create new desktops from this version.
        </DialogDescription>
        <DialogButtons>
          <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirmDelete} loading={deleting}>
            Delete
          </Button>
        </DialogButtons>
      </Dialog>
    </Page>
  );
}
