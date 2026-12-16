'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchVMHealthSnapshot,
  selectVMHealthLoading,
  selectVMHealthError,
} from '@/state/slices/health';
import ChangeOwnerDialog from './ChangeOwnerDialog';
import EditVramPolicyDialog from './EditVramPolicyDialog';
import { formatVramGb } from '@/components/gpu/ElasticVramPolicyControl';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Page,
  PropertyList,
  ResourceMeter,
  ResponsiveStack,
  Skeleton,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  Cpu,
  Gauge,
  HardDrive,
  Heart,
  Info,
  MemoryStick,
  Network,
  RefreshCw,
  UserCog,
} from 'lucide-react';
import useVMProblems from '@/hooks/useVMProblems';

const VMOverviewTab = ({ vmId, vm, hostNodeName = null }) => {
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);
  const isAdmin = currentUser?.role === 'ADMIN' || currentUser?.role === 'SUPER_ADMIN';
  const [ownerDialogOpen, setOwnerDialogOpen] = useState(false);
  const [vramDialogOpen, setVramDialogOpen] = useState(false);

  const isSharedGpu =
    vm?.configuration?.gpuMode === 'shared' ||
    vm?.configuration?.graphicProtocol === 'infinigpu' ||
    (typeof vm?.configuration?.graphic === 'string' &&
      vm.configuration.graphic.startsWith('infinigpu://'));
  const gpuVramMinMb = vm?.configuration?.gpuVramMinMb ?? 2048;
  const gpuVramMaxMb = vm?.configuration?.gpuVramMaxMb ?? 8192;

  // Read from the slice's real key. The health snapshot (fetchVMHealthSnapshot)
  // populates vmHealthData[vmId]; there is no `machines` map — the previous
  // selector read a key that never exists, so metrics were permanently empty.
  const healthMachine = useSelector(
    (state) => state.health?.vmHealthData?.[vmId] || null,
  );

  // Per-VM snapshot loading/error, so the Health card can distinguish
  // loading / error / empty / loaded instead of silently showing an
  // "operating normally" empty state while a fetch is in flight or failing.
  const healthLoading = useSelector((state) => selectVMHealthLoading(state, vmId));
  const healthError = useSelector((state) => selectVMHealthError(state, vmId));
  const hasSnapshot = !!healthMachine;
  // Only treat it as a blocking skeleton when there is nothing to show yet; a
  // background refresh over existing snapshot data must not blank the card.
  const snapshotLoading = healthLoading && !hasSnapshot;

  // Health checks run inside the guest via infiniservice, which only comes online
  // after the OS install finishes and the agent completes its first handshake
  // (setupComplete). Querying before then just fails ("agent not connected") and
  // surfaced a raw "Cannot read properties of undefined (reading 'getVMHealthStatus')"
  // on the card, so gate every health fetch on the VM being running AND set up.
  const setupComplete = vm?.setupComplete ?? false;
  const isInstalling = vm?.status === 'running' && !setupComplete;
  const healthCheckReady = vm?.status === 'running' && setupComplete;

  // Fetch a health snapshot on mount so the Problems panel is populated.
  // A plain useEffect (not useEnsureData) because the health slice's lastUpdated
  // is a per-vm map, which is incompatible with useEnsureData's single-TTL contract.
  // healthCheckReady is in the deps so the snapshot auto-loads the moment install
  // completes and setupComplete flips true.
  useEffect(() => {
    if (vmId && healthCheckReady) {
      dispatch(fetchVMHealthSnapshot({ vmId }));
    }
  }, [vmId, healthCheckReady, dispatch]);

  const {
    criticalProblems = [],
    importantProblems = [],
    informationalProblems = [],
    requiresImmediateAction,
    lastCheckTime,
  } = useVMProblems(vmId, vm?.name) || {};

  const metrics = healthMachine?.metrics || {};
  const hasMetrics =
    metrics.cpu?.usage != null ||
    metrics.memory?.usage != null ||
    metrics.storage?.usage != null ||
    metrics.network?.bandwidth != null;

  const healthLevel =
    requiresImmediateAction || criticalProblems.length > 0
      ? 'critical'
      : importantProblems.length > 0
        ? 'degraded'
        : 'healthy';

  const healthTone =
    healthLevel === 'critical'
      ? 'danger'
      : healthLevel === 'degraded'
        ? 'warning'
        : 'success';

  const healthLabel =
    healthLevel === 'critical'
      ? 'Needs attention'
      : healthLevel === 'degraded'
        ? 'Running with warnings'
        : 'Operating normally';

  const propertyItems = useMemo(
    () => [
      { key: 'cores', section: 'Hardware', label: 'vCPU cores', value: vm?.cpuCores ?? '—' },
      { key: 'ram', section: 'Hardware', label: 'RAM', value: vm?.ramGB ? `${vm.ramGB} GB` : '—' },
      { key: 'disk', section: 'Hardware', label: 'Disk', value: vm?.template?.storage ? `${vm.template.storage} GB` : '—' },
      // Show InfiniGPU Shared elastic VRAM policy, VFIO passthrough PCI address, or None.
      {
        key: 'gpu',
        section: 'Hardware',
        label: isSharedGpu ? 'GPU (InfiniGPU Shared)' : 'GPU passthrough',
        value: isSharedGpu
          ? `${formatVramGb(gpuVramMinMb)} min · ${formatVramGb(gpuVramMaxMb)} max`
          : vm?.gpuPciAddress || 'None',
      },
      { key: 'os', section: 'Hardware', label: 'OS', value: vm?.os || '—' },
      { key: 'template', section: 'Hardware', label: 'Blueprint', value: vm?.template?.name || '—' },
      // Local IP is populated by infiniservice telemetry once the guest agent is
      // connected; blank until then.
      { key: 'localIP', section: 'Network', label: 'Local IP', value: vm?.localIP || '—', copyable: !!vm?.localIP },
      { key: 'department', section: 'Identity', label: 'Department', value: vm?.department?.name || '—' },
      {
        key: 'owner',
        section: 'Identity',
        label: 'Owner',
        value: vm?.user
          ? `${vm.user.firstName || ''} ${vm.user.lastName || ''}`.trim() ||
            vm.user.email
          : '—',
      },
      // Only shown on multi-node clusters (page.js passes null otherwise), and
      // always a resolved name — never a raw node UUID.
      ...(hostNodeName
        ? [{ key: 'hostNode', section: 'Identity', label: 'Host node', value: hostNodeName }]
        : []),
      {
        key: 'created',
        section: 'Identity',
        label: 'Created',
        value: vm?.createdAt ? new Date(vm.createdAt).toLocaleString() : '—',
      },
      { key: 'id', section: 'Identity', label: 'VM ID', value: vm?.id || '—', copyable: !!vm?.id },
    ],
    [vm, hostNodeName, isSharedGpu, gpuVramMinMb, gpuVramMaxMb],
  );

  const totalProblems =
    criticalProblems.length + importantProblems.length + informationalProblems.length;

  // The health snapshot could not be resolved at all (fetch failed and we have
  // no prior data to fall back on) — surface this instead of a green badge.
  const healthUnresolved = !!healthError && !hasSnapshot;

  const snapshotBadgeTone = isInstalling
    ? 'neutral'
    : snapshotLoading
      ? 'neutral'
      : healthUnresolved
        ? 'warning'
        : healthTone;
  const snapshotBadgeLabel = isInstalling
    ? 'Installing…'
    : snapshotLoading
      ? 'Checking…'
      : healthUnresolved
        ? 'Health unavailable'
        : healthLabel;
  const snapshotBadgePulse =
    !isInstalling && !snapshotLoading && !healthUnresolved && healthLevel !== 'healthy';

  const snapshotDescription = isInstalling
    ? 'Health checks start once the OS install finishes and the guest agent connects.'
    : snapshotLoading
      ? 'Running health checks…'
      : healthUnresolved
        ? 'The latest health snapshot could not be loaded.'
        : totalProblems === 0
          ? 'No detected issues for this VM.'
          : `${totalProblems} detected issue${totalProblems !== 1 ? 's' : ''}.`;

  const retryHealthSnapshot = () => {
    if (vmId && healthCheckReady) dispatch(fetchVMHealthSnapshot({ vmId }));
  };

  return (
    <Page>
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Heart size={18} />}
          leadingIconTone={
            snapshotLoading || healthUnresolved
              ? 'neutral'
              : healthLevel === 'healthy' ? 'green' : healthLevel === 'degraded' ? 'amber' : 'rose'
          }
          title={
            <ResponsiveStack direction="row" gap={3} align="center" wrap>
              <span>Health</span>
              <Badge tone={snapshotBadgeTone} pulse={snapshotBadgePulse}>
                {snapshotBadgeLabel}
              </Badge>
              {lastCheckTime ? (
                <span>
                  last check {new Date(lastCheckTime).toLocaleTimeString()}
                </span>
              ) : null}
            </ResponsiveStack>
          }
          description={snapshotDescription}
        >
          {snapshotLoading ? (
            <ResponsiveStack direction="col" gap={2}>
              <Skeleton />
              <Skeleton />
            </ResponsiveStack>
          ) : healthUnresolved ? (
            <Alert
              tone="danger"
              size="sm"
              icon={<AlertTriangle size={14} />}
              title="Couldn't load the health snapshot"
              actions={
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<RefreshCw size={14} />}
                  onClick={retryHealthSnapshot}
                >
                  Retry
                </Button>
              }
            >
              {healthError}
            </Alert>
          ) : totalProblems > 0 ? (
            <ResponsiveStack direction="row" gap={2} wrap>
              {criticalProblems.length > 0 ? (
                <Badge tone="danger" icon={<AlertTriangle size={12} />} pulse>
                  {criticalProblems.length} critical
                </Badge>
              ) : null}
              {importantProblems.length > 0 ? (
                <Badge tone="warning" icon={<AlertTriangle size={12} />}>
                  {importantProblems.length} important
                </Badge>
              ) : null}
              {informationalProblems.length > 0 ? (
                <Badge tone="info" icon={<Info size={12} />}>
                  {informationalProblems.length} info
                </Badge>
              ) : null}
            </ResponsiveStack>
          ) : null}
        </Card>

        {criticalProblems.length > 0 ? (
          <Alert
            tone="danger"
            icon={<AlertTriangle size={14} />}
            title={`${criticalProblems.length} critical ${
              criticalProblems.length === 1 ? 'problem' : 'problems'
            } need attention`}
          >
            <ResponsiveStack direction="col" gap={1}>
              {criticalProblems.slice(0, 3).map((p) => (
                <span key={p.id}>• {p.description || p.title || p.type}</span>
              ))}
              {criticalProblems.length > 3 ? (
                <span>+ {criticalProblems.length - 3} more…</span>
              ) : null}
            </ResponsiveStack>
          </Alert>
        ) : null}

        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Cpu size={18} />}
          leadingIconTone="sky"
          title="Live resources"
          description={
            hasMetrics
              ? 'Instant readings from the running VM.'
              : 'The VM is not reporting live metrics right now.'
          }
        >
          {hasMetrics ? (
            <ResourceMeter
              resources={[
                {
                  label: 'CPU',
                  value: metrics.cpu?.usage ?? 0,
                  detail:
                    metrics.cpu?.usage != null
                      ? `${Math.round(metrics.cpu.usage)}% of ${vm?.cpuCores ?? '?'} cores`
                      : undefined,
                  icon: <Cpu size={14} />,
                },
                {
                  label: 'Memory',
                  value: metrics.memory?.usage ?? 0,
                  detail:
                    metrics.memory?.usage != null
                      ? `${Math.round(metrics.memory.usage)}% of ${vm?.ramGB ?? '?'} GB`
                      : undefined,
                  icon: <MemoryStick size={14} />,
                },
                {
                  label: 'Disk',
                  value: metrics.storage?.usage ?? 0,
                  detail:
                    metrics.storage?.usage != null
                      ? `${Math.round(metrics.storage.usage)}%`
                      : undefined,
                  icon: <HardDrive size={14} />,
                },
                {
                  label: 'Network',
                  value: Math.min(100, metrics.network?.bandwidth ?? 0),
                  detail:
                    metrics.network?.bandwidth != null
                      ? `${Math.round(metrics.network.bandwidth)} Mbps`
                      : undefined,
                  icon: <Network size={14} />,
                },
              ]}
            />
          ) : (
            <EmptyState
              variant="inline"
              icon={<Cpu size={14} />}
              title="No live metrics"
              description="Start the desktop and install InfiniService to see CPU, memory, disk and network usage here."
            />
          )}
        </Card>

        <Card
          variant="default"
          spotlight={false}
          glow={false}
          leadingIcon={<Info size={18} />}
          leadingIconTone="purple"
          title="Details"
          footer={
            isAdmin ? (
              <ResponsiveStack direction="row" justify="end" gap={2}>
                {isSharedGpu ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Gauge size={14} />}
                    onClick={() => setVramDialogOpen(true)}
                  >
                    Edit VRAM Policy
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<UserCog size={14} />}
                  onClick={() => setOwnerDialogOpen(true)}
                >
                  Change owner
                </Button>
              </ResponsiveStack>
            ) : undefined
          }
        >
          <PropertyList items={propertyItems} />
        </Card>

        {importantProblems.length > 0 ? (
          <Alert
            tone="warning"
            icon={<AlertTriangle size={14} />}
            title={`${importantProblems.length} important issue${importantProblems.length !== 1 ? 's' : ''}`}
          >
            <ResponsiveStack direction="col" gap={1}>
              {importantProblems.slice(0, 5).map((p) => (
                <span key={p.id}>• {p.description || p.title || p.type}</span>
              ))}
            </ResponsiveStack>
          </Alert>
        ) : null}

        {isAdmin ? (
          <>
            <ChangeOwnerDialog
              open={ownerDialogOpen}
              onClose={() => setOwnerDialogOpen(false)}
              vmId={vmId}
              currentUser={vm?.user}
            />
            {isSharedGpu ? (
              <EditVramPolicyDialog
                open={vramDialogOpen}
                onClose={() => setVramDialogOpen(false)}
                vmId={vmId}
                vmName={vm?.name}
                currentMinMb={gpuVramMinMb}
                currentMaxMb={gpuVramMaxMb}
              />
            ) : null}
          </>
        ) : null}
    </Page>
  );
};

export default VMOverviewTab;
