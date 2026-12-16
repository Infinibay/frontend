'use client';

import {
  Alert,
  Badge,
  Button,
  Card,
  FormField,
  Page,
  PropertyList,
  ResponsiveGrid,
  ResponsiveStack,
  Skeleton,
  Tooltip,
} from '@infinibay/harbor';
import { useWizardContext } from '../wizard/wizard';
import { useFormError } from '../wizard/form-error-provider';
import { fetchGraphics } from '@/state/slices/system';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { createDebugger } from '@/utils/debug';
import { Cpu, Gauge, Lock, MonitorOff, Zap } from 'lucide-react';

const debug = createDebugger('frontend:components:gpu-selection-step');

const DEFAULT_VRAM_MIN_MB = 2048;
const DEFAULT_VRAM_MAX_MB = 8192;

const MIN_VRAM_PRESETS = [
  { label: '1 GB', mb: 1024 },
  { label: '2 GB', mb: 2048 },
  { label: '4 GB', mb: 4096 },
  { label: '8 GB', mb: 8192 },
];

const MAX_VRAM_PRESETS = [
  { label: '4 GB', mb: 4096 },
  { label: '8 GB', mb: 8192 },
  { label: '12 GB', mb: 12288 },
  { label: '16 GB', mb: 16384 },
];

const formatVramMb = (mb) => {
  if (mb == null || Number.isNaN(Number(mb))) return '—';
  const val = Number(mb);
  if (val >= 1024) {
    const gb = val / 1024;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
  }
  return `${Math.round(val)} MB`;
};

const getGpuUsableVramMb = (gpu) => {
  if (!gpu) return null;
  if (gpu.vramUsableMb != null && gpu.vramUsableMb > 0) return Number(gpu.vramUsableMb);
  if (gpu.vramTotalMb != null && gpu.vramTotalMb > 0) return Number(gpu.vramTotalMb);
  if (gpu.memory != null && gpu.memory > 0) return Math.round(Number(gpu.memory) * 1024);
  return null;
};

export function GpuSelectionStep({ id }) {
  const { setValue, values } = useWizardContext();
  const { getError } = useFormError();
  const stepValues = values[id] || {};

  const {
    data: graphics,
    isLoading: loading,
    error,
    hasData,
  } = useEnsureData('system', fetchGraphics, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 10 * 60 * 1000,
    transform: (data) => data?.graphics || data || [],
  });

  debug.info('GpuSelectionStep state:', {
    graphicsCount: graphics?.length || 0,
    selectedGpu: stepValues.gpuId,
    selectedMode: stepValues.gpuMode,
    loading,
    hasError: !!error,
    hasData,
  });

  const allOptions = [
    { pciBus: 'no-gpu', vendor: '', model: 'No GPU', memory: 0 },
    ...(graphics || []),
  ];

  const formatMemory = (gpu) => {
    const vramMb = gpu?.vramTotalMb;
    if (vramMb && vramMb > 0) {
      if (vramMb >= 1024) {
        const gb = vramMb / 1024;
        return `${Number.isInteger(gb) ? gb : gb.toFixed(1)}GB VRAM`;
      }
      return `${Math.round(vramMb)}MB VRAM`;
    }
    const memory = gpu?.memory;
    if (!memory) return '';
    if (memory < 1) {
      const mbValue = Math.round(memory * 1024);
      return `${mbValue}MB VRAM`;
    }
    return `${Math.round(memory)}GB VRAM`;
  };

  const getGpuCapabilities = (gpu) => {
    const isNoGpu = gpu.pciBus === 'no-gpu';
    if (isNoGpu) {
      return { isNoGpu: true, canShared: false, canVfio: false, sharedFull: false, blocked: false };
    }
    const sharedReady = gpu.sharedReady === true;
    const usableMb = getGpuUsableVramMb(gpu);
    const reservedMinMb = gpu.vramReservedMinMb ?? 0;
    const sharedFull = sharedReady && usableMb != null && usableMb > 0 && reservedMinMb >= usableMb;
    const canShared = sharedReady && !sharedFull;
    const canVfio = gpu.passthroughReady === true;
    const blocked = !canShared && !canVfio;
    return { isNoGpu: false, sharedReady, canShared, canVfio, sharedFull, blocked };
  };

  const clampVramPolicy = (gpu, nextMinMb, nextMaxMb) => {
    const ceilingMb = getGpuUsableVramMb(gpu) || DEFAULT_VRAM_MAX_MB;
    const minMb = Math.max(512, Math.min(Math.round(nextMinMb), ceilingMb));
    const maxMb = Math.max(minMb, Math.min(Math.round(nextMaxMb), ceilingMb));
    return { minMb, maxMb, ceilingMb };
  };

  const updateVramMin = (gpu, nextMinMb) => {
    const currentMax = stepValues.gpuVramMaxMb ?? DEFAULT_VRAM_MAX_MB;
    const { minMb, maxMb } = clampVramPolicy(gpu, nextMinMb, Math.max(currentMax, nextMinMb));
    setValue(`${id}.gpuVramMinMb`, minMb);
    setValue(`${id}.gpuVramMaxMb`, maxMb);
  };

  const updateVramMax = (gpu, nextMaxMb) => {
    const currentMin = stepValues.gpuVramMinMb ?? DEFAULT_VRAM_MIN_MB;
    const { minMb, maxMb } = clampVramPolicy(gpu, currentMin, nextMaxMb);
    setValue(`${id}.gpuVramMinMb`, minMb);
    setValue(`${id}.gpuVramMaxMb`, maxMb);
  };

  const pickGpu = (pciBus, requestedMode = null) => {
    debug.info('GPU selection changed:', { pciBus, requestedMode });
    const selectedGpu = allOptions.find((gpu) => gpu.pciBus === pciBus);
    if (!selectedGpu) return;

    if (pciBus === 'no-gpu') {
      setValue(`${id}.gpuId`, 'no-gpu');
      setValue(`${id}.pciBus`, null);
      setValue(`${id}.gpuMode`, 'none');
      setValue(`${id}.gpuRenderNode`, null);
      setValue(`${id}.gpuVramMinMb`, null);
      setValue(`${id}.gpuVramMaxMb`, null);
      setValue(`${id}.gpuInfo`, null);
      return;
    }

    const { canShared, canVfio, blocked } = getGpuCapabilities(selectedGpu);
    if (blocked) return;

    let mode = requestedMode;
    if (mode === 'shared' && !canShared) mode = null;
    if (mode === 'vfio' && !canVfio) mode = null;
    if (!mode) {
      mode = canShared ? 'shared' : 'vfio';
    }

    setValue(`${id}.gpuId`, pciBus);
    setValue(`${id}.pciBus`, mode === 'vfio' ? pciBus : null);
    setValue(`${id}.gpuMode`, mode);
    setValue(`${id}.gpuRenderNode`, mode === 'shared' ? (selectedGpu.renderNode || null) : null);

    if (mode === 'shared') {
      const { minMb, maxMb } = clampVramPolicy(
        selectedGpu,
        stepValues.gpuVramMinMb ?? DEFAULT_VRAM_MIN_MB,
        stepValues.gpuVramMaxMb ?? DEFAULT_VRAM_MAX_MB,
      );
      setValue(`${id}.gpuVramMinMb`, minMb);
      setValue(`${id}.gpuVramMaxMb`, maxMb);
    } else {
      setValue(`${id}.gpuVramMinMb`, null);
      setValue(`${id}.gpuVramMaxMb`, null);
    }

    setValue(`${id}.gpuInfo`, {
      model: selectedGpu.model,
      vendor: selectedGpu.vendor,
      memory: selectedGpu.memory,
      vramTotalMb: selectedGpu.vramTotalMb ?? null,
      vramUsableMb: selectedGpu.vramUsableMb ?? null,
      renderNode: selectedGpu.renderNode ?? null,
      gpuMode: mode,
    });
  };

  if (loading) {
    return (
      <Page size="lg">
        <FormField label="Select a Graphics Card">
          <ResponsiveGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
            {[...Array(4)].map((_, index) => (
              <Card key={index} variant="default" spotlight={false} glow={false}>
                <ResponsiveStack direction="col" gap={3}>
                  <Skeleton />
                  <Skeleton />
                  <Skeleton />
                </ResponsiveStack>
              </Card>
            ))}
          </ResponsiveGrid>
        </FormField>
      </Page>
    );
  }

  if (error) {
    return (
      <Page size="lg">
        <FormField label="Select a Graphics Card">
          <Alert tone="danger" title="Error loading graphics cards">
            {error?.message || 'Failed to load available graphics cards'}
          </Alert>
        </FormField>
      </Page>
    );
  }

  const selectedSharedGpu =
    stepValues.gpuMode === 'shared' && stepValues.gpuId && stepValues.gpuId !== 'no-gpu'
      ? allOptions.find((gpu) => gpu.pciBus === stepValues.gpuId) || null
      : null;

  const selectedCeilingMb = selectedSharedGpu
    ? (getGpuUsableVramMb(selectedSharedGpu) || DEFAULT_VRAM_MAX_MB)
    : DEFAULT_VRAM_MAX_MB;
  const currentVramMinMb = Math.min(
    stepValues.gpuVramMinMb ?? DEFAULT_VRAM_MIN_MB,
    selectedCeilingMb,
  );
  const currentVramMaxMb = Math.max(
    currentVramMinMb,
    Math.min(stepValues.gpuVramMaxMb ?? DEFAULT_VRAM_MAX_MB, selectedCeilingMb),
  );

  return (
    <Page size="lg">
      <ResponsiveStack direction="col" gap={6}>
        <FormField
          label="Select a Graphics Card"
          helper="Choose InfiniGPU Shared acceleration (elastic VRAM multi-VM) or Dedicated VFIO passthrough when available."
          error={getError('gpuId')}
        >
          <ResponsiveGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
            {allOptions.map((gpu) => {
              const isSelected = stepValues.gpuId === gpu.pciBus;
              const { isNoGpu, sharedReady, canShared, canVfio, sharedFull, blocked } =
                getGpuCapabilities(gpu);
              const activeMode = isSelected
                ? stepValues.gpuMode || (canShared ? 'shared' : 'vfio')
                : (canShared ? 'shared' : 'vfio');

              const usableMb = getGpuUsableVramMb(gpu);
              const reservedMinMb = gpu.vramReservedMinMb ?? 0;
              const allocatedMb = gpu.vramAllocatedCurrentMb ?? gpu.vramUsedMb ?? reservedMinMb;
              const burstFreeMb = gpu.vramBurstFreeMb != null
                ? gpu.vramBurstFreeMb
                : (usableMb != null ? Math.max(0, usableMb - allocatedMb) : null);
              const activeVms = gpu.activeVmCount ?? 0;

              const blockedReason = sharedFull
                ? `All usable VRAM (${formatVramMb(reservedMinMb)} / ${formatVramMb(usableMb)}) is reserved by active VMs, and VFIO passthrough is unavailable.`
                : (gpu.passthroughBlockedReason || 'Not ready for InfiniGPU shared mode or VFIO passthrough on this host.');

              const vramLabel = formatMemory(gpu);
              const propItems = [
                { key: 'vendor', label: 'Vendor', value: gpu.vendor || '—' },
                { key: 'pci', label: 'PCI Bus', value: gpu.pciBus || '—' },
              ];
              if (gpu.renderNode) {
                propItems.push({
                  key: 'renderNode',
                  label: 'Render Node',
                  value: gpu.renderNode,
                });
              }
              if (sharedReady) {
                const capacityParts = [
                  usableMb != null
                    ? `Reserved: ${formatVramMb(reservedMinMb)} / ${formatVramMb(usableMb)}`
                    : `Reserved: ${formatVramMb(reservedMinMb)}`,
                  burstFreeMb != null ? `Burst free: ${formatVramMb(burstFreeMb)}` : null,
                  `${activeVms} active ${activeVms === 1 ? 'VM' : 'VMs'}`,
                ].filter(Boolean);
                propItems.push({
                  key: 'elasticVram',
                  label: 'Elastic VRAM',
                  value: capacityParts.join(' · '),
                });
              }

              const card = (
                <Card
                  key={gpu.pciBus || gpu.renderNode}
                  variant="default"
                  spotlight={false}
                  glow={false}
                  interactive={!blocked}
                  selected={isSelected}
                  fullHeight
                  leadingIcon={
                    isNoGpu
                      ? <MonitorOff size={18} />
                      : blocked
                        ? <Lock size={18} />
                        : sharedReady
                          ? <Cpu size={18} />
                          : <Zap size={18} />
                  }
                  leadingIconTone={
                    isNoGpu ? 'neutral' : blocked ? 'neutral' : sharedReady ? 'sky' : 'purple'
                  }
                  title={isNoGpu ? 'No GPU' : gpu.model}
                  description={
                    isNoGpu
                      ? 'Continue without graphics acceleration'
                      : blocked
                        ? 'GPU acceleration unavailable'
                        : undefined
                  }
                  onClick={blocked ? undefined : () => pickGpu(gpu.pciBus)}
                  style={blocked ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
                >
                  {!isNoGpu && (
                    <ResponsiveStack direction="col" gap={3}>
                      <ResponsiveStack direction="row" gap={2} wrap>
                        {sharedReady && (
                          <Badge tone={sharedFull ? 'warning' : 'success'}>
                            {sharedFull ? 'VRAM Reserved Full' : 'InfiniGPU Shared'}
                          </Badge>
                        )}
                        {canVfio && (
                          <Badge tone="purple">Dedicated VFIO</Badge>
                        )}
                        {vramLabel && (
                          <Badge tone={blocked ? 'neutral' : 'sky'}>
                            {vramLabel}
                          </Badge>
                        )}
                        {blocked && !sharedFull && (
                          <Badge tone="warning">Passthrough not ready</Badge>
                        )}
                      </ResponsiveStack>

                      <PropertyList items={propItems} />

                      {canShared && canVfio && (
                        <div
                          className="flex items-center gap-2 pt-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            type="button"
                            size="sm"
                            variant={isSelected && activeMode === 'shared' ? 'primary' : 'secondary'}
                            onClick={() => pickGpu(gpu.pciBus, 'shared')}
                          >
                            Shared (InfiniGPU)
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={isSelected && activeMode === 'vfio' ? 'primary' : 'secondary'}
                            onClick={() => pickGpu(gpu.pciBus, 'vfio')}
                          >
                            Dedicated (VFIO)
                          </Button>
                        </div>
                      )}
                    </ResponsiveStack>
                  )}
                </Card>
              );
              return blocked
                ? (
                  <Tooltip key={gpu.pciBus || gpu.renderNode} content={blockedReason}>
                    <span style={{ display: 'block' }}>{card}</span>
                  </Tooltip>
                )
                : card;
            })}
          </ResponsiveGrid>
        </FormField>

        {selectedSharedGpu && (
          <Card
            variant="default"
            spotlight={false}
            glow={false}
            leadingIcon={<Gauge size={18} />}
            leadingIconTone="sky"
            title="Elastic VRAM Policy"
            description={`Configure guaranteed floor and dynamic burst ceiling for ${selectedSharedGpu.model} (up to ${formatVramMb(selectedCeilingMb)} usable).`}
          >
            <ResponsiveStack direction="col" gap={4}>
              <ResponsiveGrid columns={{ base: 1, md: 2 }} gap={4}>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">Minimum VRAM (guaranteed floor)</span>
                    <Badge tone="sky">{formatVramMb(currentVramMinMb)}</Badge>
                  </div>
                  <p className="text-xs text-fg-muted m-0">
                    Guaranteed reservation — never reclaimed by the host.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {MIN_VRAM_PRESETS.map((preset) => {
                      const disabled = preset.mb > selectedCeilingMb;
                      const active = currentVramMinMb === preset.mb;
                      return (
                        <Button
                          key={preset.mb}
                          type="button"
                          size="sm"
                          variant={active ? 'primary' : 'secondary'}
                          disabled={disabled}
                          onClick={() => updateVramMin(selectedSharedGpu, preset.mb)}
                        >
                          {preset.label}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">Maximum VRAM (dynamic burst ceiling)</span>
                    <Badge tone="purple">{formatVramMb(currentVramMaxMb)}</Badge>
                  </div>
                  <p className="text-xs text-fg-muted m-0">
                    Upper burst limit (kept between Min VRAM and {formatVramMb(selectedCeilingMb)}).
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {MAX_VRAM_PRESETS.map((preset) => {
                      const disabled = preset.mb > selectedCeilingMb || preset.mb < currentVramMinMb;
                      const active = currentVramMaxMb === preset.mb;
                      return (
                        <Button
                          key={preset.mb}
                          type="button"
                          size="sm"
                          variant={active ? 'primary' : 'secondary'}
                          disabled={disabled}
                          onClick={() => updateVramMax(selectedSharedGpu, preset.mb)}
                        >
                          {preset.label}
                        </Button>
                      );
                    })}
                    <Button
                      type="button"
                      size="sm"
                      variant={currentVramMaxMb === selectedCeilingMb ? 'primary' : 'secondary'}
                      onClick={() => updateVramMax(selectedSharedGpu, selectedCeilingMb)}
                    >
                      Max ({formatVramMb(selectedCeilingMb)})
                    </Button>
                  </div>
                </div>
              </ResponsiveGrid>

              <p className="text-xs text-fg-muted m-0 pt-2 border-t border-white/10">
                The host dynamically grants up to Max VRAM on demand and cooperatively reclaims excess memory above Min VRAM when other VMs need GPU memory.
              </p>
            </ResponsiveStack>
          </Card>
        )}
      </ResponsiveStack>
    </Page>
  );
}
