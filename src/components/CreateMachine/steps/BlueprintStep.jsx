'use client';

import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  FormField,
  FormSection,
  IconTile,
  LoadingOverlay,
  Progress,
  ResourceMeter,
  ResponsiveGrid,
  ResponsiveStack,
  SliderField,
  Stat,
  TextField,
  ToggleGroup,
} from '@infinibay/harbor';
import {
  Server,
  Settings2,
  Cpu,
  MemoryStick,
  HardDrive,
  Package,
  ShieldCheck,
  AlertCircle,
  AlertTriangle,
  CloudDownload,
  KeyRound,
  Upload,
} from 'lucide-react';
import { FaUbuntu, FaWindows } from 'react-icons/fa';
import { SiFedora } from 'react-icons/si';
import { useWizardContext } from '../wizard/wizard';
import { useFormError } from '../wizard/form-error-provider';
import { fetchTemplates, selectTemplatesState } from '@/state/slices/templates';
import { fetchTemplateCategories } from '@/state/slices/templateCategories';
import { useGetSystemResourcesQuery } from '@/gql/hooks';
import { useSystemStatus } from '@/hooks/useSystemStatus';
import { useRouter } from 'next/navigation';

const osOptions = [
  {
    id: 'WINDOWS10',
    name: 'Windows 10',
    icon: FaWindows,
    tone: 'sky',
    description: 'Microsoft Windows 10 operating system',
  },
  {
    id: 'WINDOWS11',
    name: 'Windows 11',
    icon: FaWindows,
    tone: 'sky',
    description: 'Latest version of Microsoft Windows',
  },
  {
    id: 'UBUNTU',
    name: 'Ubuntu',
    icon: FaUbuntu,
    tone: 'amber',
    description: 'Popular Linux distribution known for its ease of use',
  },
  {
    id: 'FEDORA',
    name: 'Fedora',
    icon: SiFedora,
    tone: 'purple',
    description: 'Advanced Linux distribution with latest features',
  },
];

const calculatePerformanceScore = (cores, ram, storage) => {
  const cpuScore = Math.min((cores / 32) * 100, 100);
  const ramScore = Math.min((ram / 128) * 100, 100);
  const storageScore = Math.min((storage / 1000) * 100, 100);
  const total = cpuScore * 0.4 + ramScore * 0.4 + storageScore * 0.2;
  return {
    score: Math.round(total),
    level:
      total <= 20
        ? 'Basic'
        : total <= 40
          ? 'Standard'
          : total <= 60
            ? 'Advanced'
            : total <= 80
              ? 'High Performance'
              : 'Enterprise',
    percentage: Math.min(total, 100),
  };
};

function progressTone(score) {
  if (score <= 20) return 'sky';
  if (score <= 40) return 'green';
  if (score <= 60) return 'amber';
  if (score <= 80) return 'purple';
  return 'purple';
}

const DEPARTMENT_QUOTA_OVERVIEW_Q = gql`
  query DepartmentQuotaOverview($departmentId: String!) {
    departmentOverview(departmentId: $departmentId) {
      departmentId
      totalDesktops
      allocatedVcpus
      allocatedRamGB
      allocatedStorageGB
      reservedVramMaxGB
      maxDesktops
      maxVcpus
      maxRamGB
      maxStorageGB
      maxVramGB
    }
  }
`;

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

export function BlueprintStep({ id }) {
  const dispatch = useDispatch();
  const router = useRouter();
  const { setValue, setStepValues, values } = useWizardContext();
  const { getError } = useFormError();
  const stepValues = values[id] || {};

  const {
    items: templates,
    loading: templatesLoading,
    error: templatesError,
  } = useSelector(selectTemplatesState);
  const {
    items: categories,
    loading: categoriesLoading,
    error: categoriesError,
  } = useSelector((state) => state.templateCategories);

  const { data: systemResources } = useGetSystemResourcesQuery();
  const cpuLimit = systemResources?.getSystemResources?.cpu?.available || 64;
  const memoryLimit = systemResources?.getSystemResources?.memory?.available || 512;
  const diskAvailable = systemResources?.getSystemResources?.disk?.available || 800;

  const selectedDepartmentId = values.basicInfo?.departmentId || null;
  const { data: deptQuotaData } = useQuery(DEPARTMENT_QUOTA_OVERVIEW_Q, {
    variables: { departmentId: selectedDepartmentId },
    skip: !selectedDepartmentId,
    fetchPolicy: 'cache-and-network',
  });
  const deptQuota = deptQuotaData?.departmentOverview || null;

  const { isOSAvailable, loading: osLoading, isReady } = useSystemStatus({ checkOnMount: true });

  const [mode, setMode] = useState(stepValues.mode || 'blueprint');
  const [selectedTemplateId, setSelectedTemplateId] = useState(stepValues.templateId || null);
  const [customOs, setCustomOs] = useState(stepValues.customOs || null);
  const [customHardware, setCustomHardware] = useState({
    cores: stepValues.customCores || 4,
    ram: stepValues.customRam || 8,
    storage: stepValues.customStorage || 50,
  });

  useEffect(() => {
    dispatch(fetchTemplates());
    dispatch(fetchTemplateCategories());
  }, [dispatch]);

  // Make sure the wizard has a mode value and default custom hardware values from the start,
  // so validation and summary cards never show 0 cores / 0 GB before user interaction.
  useEffect(() => {
    if (stepValues.mode == null) {
      setValue(`${id}.mode`, mode);
    }
    if (stepValues.customCores == null) {
      setValue(`${id}.customCores`, customHardware.cores);
    }
    if (stepValues.customRam == null) {
      setValue(`${id}.customRam`, customHardware.ram);
    }
    if (stepValues.customStorage == null) {
      setValue(`${id}.customStorage`, customHardware.storage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // System resource limits start at generous fallbacks (64 cores / 512 GB /
  // 800 GB) and shrink once useGetSystemResourcesQuery resolves with the host's
  // real capacity. Re-clamp the custom hardware whenever the limits change so we
  // never submit a request for more resources than the host actually has.
  useEffect(() => {
    const cores = clamp(customHardware.cores, 1, cpuLimit);
    const ram = clamp(customHardware.ram, 1, memoryLimit);
    const storage = clamp(customHardware.storage, 10, Math.max(diskAvailable, 10));
    if (
      cores !== customHardware.cores ||
      ram !== customHardware.ram ||
      storage !== customHardware.storage
    ) {
      setCustomHardware({ cores, ram, storage });
      // Only push into the wizard when custom hardware is the active source of
      // truth; in blueprint mode the template supplies the hardware values.
      if (mode === 'custom') {
        setValue(`${id}.customCores`, cores);
        setValue(`${id}.customRam`, ram);
        setValue(`${id}.customStorage`, storage);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cpuLimit, memoryLimit, diskAvailable]);

  const templatesByCategory = useMemo(
    () =>
      templates.reduce((acc, template) => {
        const categoryId = template.categoryId;
        if (!acc[categoryId]) acc[categoryId] = [];
        acc[categoryId].push(template);
        return acc;
      }, {}),
    [templates],
  );

  const handleModeChange = (next) => {
    setMode(next);
    setValue(`${id}.mode`, next);
    if (next === 'blueprint') {
      setCustomOs(null);
      setValue(`${id}.customOs`, null);
      setValue(`${id}.templateId`, selectedTemplateId);
    } else {
      setSelectedTemplateId(null);
      setValue(`${id}.templateId`, null);
      // Pre-fill custom OS if already selected
      if (customOs) {
        setValue(`${id}.os`, customOs);
      }
    }
  };

  const handleBlueprintSelect = (template) => {
    setSelectedTemplateId(template.id);
    setMode('blueprint');
    setCustomOs(null);
    setValue(`${id}.mode`, 'blueprint');
    setValue(`${id}.customOs`, null);
    setValue(`${id}.templateId`, template.id);
    setValue(`${id}.os`, template.osType?.toUpperCase());
    setValue(`${id}.customCores`, template.cores);
    setValue(`${id}.customRam`, template.ram);
    setValue(`${id}.customStorage`, template.storage);

    // Propagate blueprint GPU configuration so blueprints with InfiniGPU Shared
    // VRAM bounds don't lose their GPU settings or force manual card selection.
    const tplGpuMode = template.gpuMode || (template.gpuEnabled ? 'shared' : 'none');
    if (tplGpuMode === 'shared') {
      setStepValues('gpu', {
        gpuId: 'auto-shared',
        pciBus: null,
        gpuMode: 'shared',
        gpuRenderNode: null,
        gpuVramMinMb: template.gpuVramMinMb ?? 2048,
        gpuVramMaxMb: template.gpuVramMaxMb ?? 8192,
        gpuInfo: null,
        fromBlueprint: true,
      });
    } else {
      setStepValues('gpu', {
        gpuId: 'no-gpu',
        pciBus: null,
        gpuMode: tplGpuMode === 'vfio' ? 'vfio' : 'none',
        gpuRenderNode: null,
        gpuVramMinMb: null,
        gpuVramMaxMb: null,
        gpuInfo: null,
        fromBlueprint: false,
      });
    }

    // Pre-fill applications and scripts for the later step
    if (template.applications?.length) {
      setValue(
        'applications.applications',
        template.applications.map((a) => a.applicationId),
      );
    } else {
      setValue('applications.applications', []);
    }

    if (template.scripts?.length) {
      setValue(
        'applications.scripts',
        template.scripts.map((s) => ({
          scriptId: s.scriptId,
          inputValues: s.inputValues || {},
        })),
      );
    } else {
      setValue('applications.scripts', []);
    }
  };

  const handleCustomOsSelect = (osId) => {
    setCustomOs(osId);
    setMode('custom');
    setSelectedTemplateId(null);
    setValue(`${id}.mode`, 'custom');
    setValue(`${id}.customOs`, osId);
    setValue(`${id}.os`, osId);
    setValue(`${id}.templateId`, 'custom');
    setValue(`${id}.customCores`, customHardware.cores);
    setValue(`${id}.customRam`, customHardware.ram);
    setValue(`${id}.customStorage`, customHardware.storage);
    setValue('applications.applications', []);
    setValue('applications.scripts', []);
    setStepValues('gpu', {
      gpuId: 'no-gpu',
      pciBus: null,
      gpuMode: 'none',
      gpuRenderNode: null,
      gpuVramMinMb: null,
      gpuVramMaxMb: null,
      gpuInfo: null,
      fromBlueprint: false,
    });
  };

  const updateCustomHardware = (key, value) => {
    const next = { ...customHardware, [key]: value };
    setCustomHardware(next);
    setValue(`${id}.custom${key.charAt(0).toUpperCase() + key.slice(1)}`, value);
  };

  const perfCustom = calculatePerformanceScore(
    customHardware.cores,
    customHardware.ram,
    customHardware.storage,
  );

  const templateError = getError('templateId');
  const osError = getError('os');
  const selectedOs = stepValues.os;
  const isWindows = typeof selectedOs === 'string' && selectedOs.startsWith('WINDOWS');

  // Pre-flight department quota check against currently selected hardware
  const quotaWarnings = useMemo(() => {
    if (!deptQuota) return [];

    const selectedTemplate =
      mode === 'blueprint' && selectedTemplateId
        ? templates.find((t) => String(t.id) === String(selectedTemplateId))
        : null;

    const reqCores =
      mode === 'custom'
        ? Number(customHardware.cores) || 0
        : Number(selectedTemplate?.cores) || 0;
    const reqRam =
      mode === 'custom'
        ? Number(customHardware.ram) || 0
        : Number(selectedTemplate?.ram) || 0;
    const reqStorage =
      mode === 'custom'
        ? Number(customHardware.storage) || 0
        : Number(selectedTemplate?.storage) || 0;
    const reqVram =
      values.gpu?.gpuMode === 'shared'
        ? Math.ceil((Number(values.gpu?.gpuVramMaxMb) || 8192) / 1024)
        : 0;

    const warnings = [];
    if (deptQuota.maxDesktops > 0 && deptQuota.totalDesktops + 1 > deptQuota.maxDesktops) {
      warnings.push(
        `Desktops: ${deptQuota.totalDesktops} + 1 = ${deptQuota.totalDesktops + 1} (quota max ${deptQuota.maxDesktops})`,
      );
    }
    if (deptQuota.maxVcpus > 0 && reqCores > 0 && deptQuota.allocatedVcpus + reqCores > deptQuota.maxVcpus) {
      warnings.push(
        `vCPUs: ${deptQuota.allocatedVcpus} + ${reqCores} = ${deptQuota.allocatedVcpus + reqCores} (quota max ${deptQuota.maxVcpus})`,
      );
    }
    if (deptQuota.maxRamGB > 0 && reqRam > 0 && deptQuota.allocatedRamGB + reqRam > deptQuota.maxRamGB) {
      warnings.push(
        `RAM: ${deptQuota.allocatedRamGB} + ${reqRam} = ${deptQuota.allocatedRamGB + reqRam} GB (quota max ${deptQuota.maxRamGB} GB)`,
      );
    }
    if (
      deptQuota.maxStorageGB > 0 &&
      reqStorage > 0 &&
      deptQuota.allocatedStorageGB + reqStorage > deptQuota.maxStorageGB
    ) {
      warnings.push(
        `Storage: ${deptQuota.allocatedStorageGB} + ${reqStorage} = ${deptQuota.allocatedStorageGB + reqStorage} GB (quota max ${deptQuota.maxStorageGB} GB)`,
      );
    }
    if (
      deptQuota.maxVramGB > 0 &&
      reqVram > 0 &&
      (deptQuota.reservedVramMaxGB || 0) + reqVram > deptQuota.maxVramGB
    ) {
      const usedVram = Math.round((deptQuota.reservedVramMaxGB || 0) * 10) / 10;
      warnings.push(
        `GPU VRAM: ${usedVram} + ${reqVram} = ${usedVram + reqVram} GB (quota max ${deptQuota.maxVramGB} GB)`,
      );
    }

    return warnings;
  }, [deptQuota, mode, selectedTemplateId, templates, customHardware, values.gpu]);

  // Templates whose categoryId doesn't match any known category would otherwise
  // be silently dropped from the blueprint grid — surface them under "Other".
  const knownCategoryIds = useMemo(
    () => new Set(categories.map((c) => String(c.id))),
    [categories],
  );
  const uncategorizedTemplates = useMemo(
    () => templates.filter((t) => !knownCategoryIds.has(String(t.categoryId))),
    [templates, knownCategoryIds],
  );

  const renderTemplateCard = (template) => {
    const isSelected = selectedTemplateId === template.id;
    const perf = calculatePerformanceScore(
      template.cores,
      template.ram,
      template.storage,
    );
    const osOption = osOptions.find(
      (o) => o.id === template.osType?.toUpperCase(),
    );
    const OsIcon = osOption?.icon;

    return (
      <Card
        key={template.id}
        variant="default"
        spotlight={false}
        glow={false}
        interactive
        selected={isSelected}
        fullHeight
        leadingIcon={<Server size={18} />}
        leadingIconTone="purple"
        title={
          <ResponsiveStack direction="row" gap={2} align="center" wrap>
            <span>{template.name}</span>
            {perf.score > 60 && <Badge tone="purple">Recommended</Badge>}
            {OsIcon && (
              <Badge tone={osOption.tone}>
                <OsIcon size={12} />
              </Badge>
            )}
          </ResponsiveStack>
        }
        description={template.description}
        onClick={() => handleBlueprintSelect(template)}
        footer={
          <Progress
            value={perf.percentage}
            max={100}
            tone={progressTone(perf.score)}
            label="Performance"
            valueSlot={`${perf.level} · ${perf.score}%`}
          />
        }
      >
        <ResponsiveStack direction="col" gap={3}>
          {/* Specs */}
          <ResponsiveGrid columns={{ base: 3 }} gap={2}>
            <ResponsiveStack direction="row" gap={1} align="center">
              <IconTile icon={<Cpu size={12} />} tone="sky" size="sm" />
              <span className="text-xs">{template.cores} cores</span>
            </ResponsiveStack>
            <ResponsiveStack direction="row" gap={1} align="center">
              <IconTile icon={<MemoryStick size={12} />} tone="green" size="sm" />
              <span className="text-xs">{template.ram} GB</span>
            </ResponsiveStack>
            <ResponsiveStack direction="row" gap={1} align="center">
              <IconTile icon={<HardDrive size={12} />} tone="purple" size="sm" />
              <span className="text-xs">{template.storage} GB</span>
            </ResponsiveStack>
          </ResponsiveGrid>

          {/* Included apps */}
          {template.applications?.length > 0 && (
            <ResponsiveStack direction="row" gap={1} wrap>
              <Package size={12} className="text-fg-muted" />
              {template.applications.map((app) => (
                <Badge key={app.applicationId} tone="purple">
                  {app.name}
                </Badge>
              ))}
            </ResponsiveStack>
          )}

          {/* Included scripts */}
          {template.scripts?.length > 0 && (
            <ResponsiveStack direction="row" gap={1} wrap>
              <ShieldCheck size={12} className="text-fg-muted" />
              {template.scripts.map((s) => (
                <Badge key={s.scriptId} tone="neutral">
                  {s.name}
                </Badge>
              ))}
            </ResponsiveStack>
          )}

          {/* Extra features */}
          <ResponsiveStack direction="row" gap={1} wrap>
            {template.encryptDisk && <Badge tone="danger">Encryption</Badge>}
            {template.wallpaperUrl && <Badge tone="info">Wallpaper</Badge>}
            {template.powerPlan && (
              <Badge tone="warning">Power: {template.powerPlan}</Badge>
            )}
          </ResponsiveStack>
        </ResponsiveStack>
      </Card>
    );
  };

  if (templatesLoading.fetch) {
    return <LoadingOverlay label="Loading blueprints…" />;
  }

  if (templatesError.fetch) {
    return (
      <EmptyState
        icon={<Server />}
        title="Error loading blueprints"
        description="Something went wrong while fetching blueprints. Try again in a moment."
      />
    );
  }

  return (
    <ResponsiveStack direction="col" gap={6}>
      <ToggleGroup
        value={mode}
        onChange={handleModeChange}
        items={[
          { value: 'blueprint', label: 'From blueprint', icon: <Server size={14} /> },
          { value: 'custom', label: 'Custom OS & hardware', icon: <Settings2 size={14} /> },
        ]}
      />

      {quotaWarnings.length > 0 && (
        <Alert
          tone="warning"
          icon={<AlertTriangle size={14} />}
          title="Department resource quota exceeded"
        >
          <div className="space-y-1 text-xs">
            <p>
              This configuration exceeds the selected department&apos;s quota limits and will be
              blocked on submission unless you reduce hardware specs or raise the quota:
            </p>
            <ul className="list-disc pl-4 space-y-0.5 font-mono">
              {quotaWarnings.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        </Alert>
      )}

      {/* ─── Blueprint mode ─── */}
      {mode === 'blueprint' && (
        <ResponsiveStack direction="col" gap={6}>
          {categoriesError?.fetch ? (
            <EmptyState
              icon={<Server />}
              title="Couldn't load blueprints"
              description={categoriesError.fetch}
              actions={
                <Button
                  variant="secondary"
                  onClick={() => dispatch(fetchTemplateCategories())}
                >
                  Retry
                </Button>
              }
            />
          ) : categoriesLoading?.fetch && categories.length === 0 ? (
            <EmptyState variant="inline" title="Loading blueprints…" />
          ) : categories.length === 0 && uncategorizedTemplates.length === 0 ? (
            <EmptyState
              variant="dashed"
              icon={<Server />}
              title="No blueprints yet"
              description="Build a custom desktop, or create a blueprint first."
              actions={
                <Button variant="primary" onClick={() => handleModeChange('custom')}>
                  Build a custom desktop
                </Button>
              }
            />
          ) : (
            <>
              {categories.map((category) => (
                <FormSection
                  key={category.id}
                  title={category.name}
                  description={category.description}
                >
                  {!templatesByCategory[category.id] ||
                  templatesByCategory[category.id].length === 0 ? (
                    <EmptyState
                      variant="dashed"
                      icon={<Server />}
                      title="No blueprints in this category"
                    />
                  ) : (
                    <ResponsiveGrid columns={{ base: 1, lg: 2 }} gap={4}>
                      {templatesByCategory[category.id].map(renderTemplateCard)}
                    </ResponsiveGrid>
                  )}
                </FormSection>
              ))}

              {uncategorizedTemplates.length > 0 && (
                <FormSection
                  title="Other blueprints"
                  description="Blueprints not assigned to a category"
                >
                  <ResponsiveGrid columns={{ base: 1, lg: 2 }} gap={4}>
                    {uncategorizedTemplates.map(renderTemplateCard)}
                  </ResponsiveGrid>
                </FormSection>
              )}
            </>
          )}

          {templateError && (
            <EmptyState variant="inline" icon={<Server />} title={templateError} />
          )}
        </ResponsiveStack>
      )}

      {/* ─── Custom mode ─── */}
      {mode === 'custom' && (
        <ResponsiveStack direction="col" gap={6}>
          {/* OS selection */}
          <FormField label="Operating System" required error={osError}>
            <ResponsiveGrid columns={{ base: 1, md: 2, lg: 4 }} gap={4}>
              {osOptions.map((os) => {
                const Icon = os.icon;
                // While the ISO availability probe is still running we don't know
                // yet whether an OS is installable — treat it as available so we
                // don't flash a false "ISO Required" / disabled state on every card.
                const available = osLoading ? true : isOSAvailable(os.id);
                const isDisabled = !osLoading && !available;
                const isSelected = customOs === os.id && !isDisabled;

                return (
                  <Card
                    key={os.id}
                    variant="default"
                    spotlight={false}
                    glow={false}
                    interactive={!isDisabled}
                    selected={isSelected}
                    disabled={isDisabled}
                    fullHeight
                    onClick={() => !isDisabled && handleCustomOsSelect(os.id)}
                    footer={
                      <ResponsiveStack direction="col" gap={1} align="center">
                        {!available ? (
                          <Badge tone="danger" icon={<AlertCircle size={12} />}>
                            ISO Required
                          </Badge>
                        ) : null}
                        {isDisabled && (
                          <Button
                            variant="link"
                            size="sm"
                            icon={<Upload size={12} />}
                            reactive={false}
                            ripple={false}
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push('/settings?tab=iso');
                            }}
                          >
                            Upload ISO
                          </Button>
                        )}
                      </ResponsiveStack>
                    }
                  >
                    <ResponsiveStack direction="col" gap={3} align="center">
                      <IconTile icon={<Icon size={40} />} tone={os.tone} size="lg" />
                      <ResponsiveStack direction="col" gap={1} align="center">
                        <span>{os.name}</span>
                        <span>{isDisabled ? 'ISO not available' : os.description}</span>
                      </ResponsiveStack>
                    </ResponsiveStack>
                  </Card>
                );
              })}
            </ResponsiveGrid>
          </FormField>

          {!osLoading && osOptions.some((os) => !isOSAvailable(os.id)) && (
            <Alert
              tone="info"
              icon={<CloudDownload size={14} />}
              title="ISO Required means no disc image has been uploaded for that OS yet."
              actions={
                <Button
                  variant="link"
                  size="sm"
                  reactive={false}
                  ripple={false}
                  onClick={() => router.push('/settings?tab=iso')}
                >
                  Manage ISOs
                </Button>
              }
            />
          )}

          {!osLoading && !isReady && (
            <Alert
              tone="warning"
              icon={<AlertTriangle size={14} />}
              title="No ISOs Available"
              actions={
                <Button
                  variant="link"
                  size="sm"
                  reactive={false}
                  ripple={false}
                  onClick={() => router.push('/images?tab=isos')}
                >
                  Go to Images &amp; ISOs
                </Button>
              }
            >
              You need to upload at least one ISO image to create desktops.
            </Alert>
          )}

          {osLoading && <EmptyState variant="inline" title="Checking ISO availability…" />}

          {/* Hardware sliders */}
          <ResourceMeter
            layout="compact"
            resources={[
              {
                label: 'CPU',
                value: (customHardware.cores / cpuLimit) * 100,
                icon: <Cpu size={14} />,
              },
              {
                label: 'RAM',
                value: (customHardware.ram / memoryLimit) * 100,
                icon: <MemoryStick size={14} />,
              },
              {
                label: 'Disk',
                value: (customHardware.storage / diskAvailable) * 100,
                icon: <HardDrive size={14} />,
              },
            ]}
          />

          <Card
            variant="default"
            spotlight={false}
            glow={false}
            title="Custom hardware"
            description="Configure your own specifications"
            leadingIcon={<Settings2 size={18} />}
            leadingIconTone="purple"
          >
            <ResponsiveStack direction="col" gap={5}>
              <FormSection title="Compute">
                <FormField label="CPU cores" helper={`Between 1 and ${cpuLimit} cores`}>
                  <SliderField
                    value={customHardware.cores}
                    min={1}
                    max={cpuLimit}
                    step={1}
                    unit="cores"
                    tone="sky"
                    icon={<Cpu size={18} />}
                    limit={cpuLimit}
                    limitLabel="Max available"
                    onChange={(v) => updateCustomHardware('cores', clamp(v, 1, cpuLimit))}
                  />
                </FormField>
                <FormField label="RAM" helper={`Between 1 and ${memoryLimit} GB`}>
                  <SliderField
                    value={customHardware.ram}
                    min={1}
                    max={memoryLimit}
                    step={1}
                    unit="GB"
                    tone="green"
                    icon={<MemoryStick size={18} />}
                    limit={memoryLimit}
                    limitLabel="Max available"
                    onChange={(v) => updateCustomHardware('ram', clamp(v, 1, memoryLimit))}
                  />
                </FormField>
              </FormSection>

              <FormSection title="Storage">
                <FormField label="Disk" helper="Minimum 10 GB">
                  <SliderField
                    value={customHardware.storage}
                    min={10}
                    max={Math.max(diskAvailable, 10)}
                    step={10}
                    unit="GB"
                    tone="purple"
                    icon={<HardDrive size={18} />}
                    limit={diskAvailable}
                    limitLabel="Available"
                    onChange={(v) =>
                      updateCustomHardware('storage', clamp(v, 10, Math.max(diskAvailable, 10)))
                    }
                  />
                </FormField>
              </FormSection>

              <ResponsiveGrid columns={{ base: 1, md: 3 }} gap={3}>
                <Stat label="Cores" value={customHardware.cores} suffix="cores" icon={<Cpu size={12} />} />
                <Stat label="Memory" value={customHardware.ram} suffix="GB" icon={<MemoryStick size={12} />} />
                <Stat label="Storage" value={customHardware.storage} suffix="GB" icon={<HardDrive size={12} />} />
              </ResponsiveGrid>

              <Progress
                value={perfCustom.percentage}
                max={100}
                tone={progressTone(perfCustom.score)}
                label="Performance"
                valueSlot={`${perfCustom.level} · ${perfCustom.score}%`}
              />
            </ResponsiveStack>
          </Card>
        </ResponsiveStack>
      )}

      {isWindows && (
        <Card
          variant="default"
          spotlight={false}
          glow={false}
          title="Product Key (Optional)"
          description="If you have a Windows product key, enter it here"
          leadingIcon={<KeyRound size={18} />}
          leadingIconTone="amber"
        >
          <FormField error={getError('productKey')}>
            <TextField
              id="productKey"
              icon={<KeyRound size={14} />}
              placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
              value={stepValues.productKey || ''}
              onChange={(e) => setValue(`${id}.productKey`, e.target.value)}
            />
          </FormField>
        </Card>
      )}
    </ResponsiveStack>
  );
}
