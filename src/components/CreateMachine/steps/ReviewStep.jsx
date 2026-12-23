'use client';

import {
  Alert,
  Badge,
  Card,
  EmptyState,
  PropertyList,
  ResponsiveGrid,
  ResponsiveStack,
} from '@infinibay/harbor';
import { useWizardContext } from '../wizard/wizard';
import {
  CheckCircle2,
  Cpu,
  Monitor,
  Package,
  Settings2,
  User,
  Zap,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import { selectDepartments } from '@/state/slices/departments';

const operatingSystems = {
  ubuntu20: 'Ubuntu 20.04 LTS',
  ubuntu22: 'Ubuntu 22.04 LTS',
  UBUNTU: 'Ubuntu',
  FEDORA: 'Fedora',
  WINDOWS10: 'Windows 10 Pro',
  WINDOWS11: 'Windows 11 Pro',
};

const formatMemory = (memory, vramTotalMb) => {
  if (vramTotalMb != null && !Number.isNaN(Number(vramTotalMb)) && Number(vramTotalMb) > 0) {
    return `${formatVramMb(vramTotalMb)} VRAM`;
  }
  if (!memory) return '';
  if (memory < 1) {
    const mbValue = Math.round(memory * 1024);
    return `${mbValue} MB VRAM`;
  }
  const num = Number(memory);
  return `${Number.isInteger(num) ? num : num.toFixed(1)} GB VRAM`;
};

const formatVramMb = (mb) => {
  if (mb == null || Number.isNaN(Number(mb))) return '—';
  const val = Number(mb);
  if (val >= 1024) {
    const gb = val / 1024;
    return `${Number.isInteger(gb) ? gb : gb.toFixed(1)} GB`;
  }
  return `${Math.round(val)} MB`;
};

export function ReviewStep() {
  const { values } = useWizardContext();
  const templates = useSelector((state) => state.templates.items);
  const applications = useSelector((state) => state.applications.items);
  const departments = useSelector(selectDepartments);

  const blueprint = values.blueprint || {};
  const selectedTemplate = templates.find(
    (t) => t.id === blueprint.templateId,
  );
  const selectedApps = values.applications?.applications || [];
  const selectedAppDetails = applications.filter((app) =>
    selectedApps.includes(app.id),
  );
  const selectedDepartment = departments.find(
    (d) => String(d.id) === String(values.basicInfo?.departmentId),
  );

  const isCustom = blueprint.mode === 'custom' || blueprint.templateId === 'custom';
  const cores = isCustom
    ? blueprint.customCores || 4
    : selectedTemplate?.cores;
  const ram = isCustom
    ? blueprint.customRam || 8
    : selectedTemplate?.ram;
  const storage = isCustom
    ? blueprint.customStorage || 50
    : selectedTemplate?.storage;

  const basicInfoItems = [
    { key: 'name', label: 'Name', value: values.basicInfo?.name || '—' },
    values.basicInfo?.username && {
      key: 'username',
      label: 'Username',
      value: values.basicInfo.username,
    },
    selectedDepartment && {
      key: 'department',
      label: 'Department',
      value: selectedDepartment.name,
    },
  ].filter(Boolean);

  const resourceItems = [
    {
      key: 'config',
      label: 'Configuration',
      value: isCustom ? 'Custom hardware' : selectedTemplate?.name || '—',
    },
    cores != null && { key: 'cpu', label: 'CPU', value: `${cores} cores` },
    ram != null && { key: 'ram', label: 'Memory', value: `${ram} GB` },
    storage != null && {
      key: 'disk',
      label: 'Storage',
      value: `${storage} GB`,
    },
    {
      key: 'gpu',
      label: 'Graphics',
      value: values.gpu?.gpuInfo
        ? (() => {
            const memStr = formatMemory(values.gpu.gpuInfo.memory, values.gpu.gpuInfo.vramTotalMb);
            const modeStr = values.gpu?.gpuMode === 'shared' ? 'InfiniGPU Shared' : 'VFIO';
            return memStr
              ? `${values.gpu.gpuInfo.model} · ${memStr} (${modeStr})`
              : `${values.gpu.gpuInfo.model} (${modeStr})`;
          })()
        : values.gpu?.gpuMode === 'shared'
          ? 'InfiniGPU Shared (Auto-assigned)'
          : 'No GPU',
    },
    values.gpu?.gpuMode === 'shared' && {
      key: 'vramPolicy',
      label: 'VRAM Policy',
      value: `${formatVramMb(values.gpu?.gpuVramMinMb ?? 2048)} min / ${formatVramMb(values.gpu?.gpuVramMaxMb ?? 8192)} max (elastic)`,
    },
  ].filter(Boolean);

  const systemItems = [
    {
      key: 'os',
      label: 'Operating system',
      value: operatingSystems[blueprint.os] || blueprint.os || '—',
    },
  ];

  const featureFlags = [
    (values.gpu?.gpuInfo || values.gpu?.gpuMode === 'shared') && {
      tone: 'success',
      title: 'GPU support',
      body: 'GPU acceleration is enabled for this machine.',
    },
  ].filter(Boolean);

  return (
    <ResponsiveStack direction="col" gap={6}>
        <ResponsiveGrid columns={{ base: 1, lg: 2 }} gap={6}>
          <Card
            variant="default"
            spotlight={false}
            glow={false}
            fullHeight
            leadingIcon={<User size={18} />}
            leadingIconTone="purple"
            title="Basic information"
          >
            <PropertyList items={basicInfoItems} />
          </Card>

          <Card
            variant="default"
            spotlight={false}
            glow={false}
            fullHeight
            leadingIcon={isCustom ? <Settings2 size={18} /> : <Cpu size={18} />}
            leadingIconTone="sky"
            title="Resources"
            description={selectedTemplate?.description}
          >
            {resourceItems.length > 1 ? (
              <PropertyList items={resourceItems} />
            ) : (
              <EmptyState
                variant="inline"
                icon={<Cpu size={14} />}
                title="No resources selected"
              />
            )}
          </Card>

          <Card
            variant="default"
            spotlight={false}
            glow={false}
            fullHeight
            leadingIcon={<Monitor size={18} />}
            leadingIconTone="green"
            title="System configuration"
          >
            <PropertyList items={systemItems} />
          </Card>

          <Card
            variant="default"
            spotlight={false}
            glow={false}
            fullHeight
            leadingIcon={<Package size={18} />}
            leadingIconTone="amber"
            title="Applications"
            description={
              selectedAppDetails.length > 0
                ? `${selectedAppDetails.length} selected`
                : undefined
            }
          >
            {selectedAppDetails.length > 0 ? (
              <ResponsiveStack direction="row" gap={2} wrap>
                {selectedAppDetails.map((app) => (
                  <Badge key={app.id} tone="purple" icon={<Package size={12} />}>
                    {app.name}
                  </Badge>
                ))}
              </ResponsiveStack>
            ) : (
              <EmptyState
                variant="inline"
                icon={<Package size={14} />}
                title="No applications selected"
              />
            )}
          </Card>
        </ResponsiveGrid>

        {(values.gpu?.gpuInfo || values.gpu?.gpuMode === 'shared') && (
          <Card
            variant="default"
            spotlight={false}
            glow={false}
            leadingIcon={<Zap size={18} />}
            leadingIconTone={values.gpu?.gpuMode === 'shared' ? 'sky' : 'purple'}
            title={values.gpu?.gpuMode === 'shared' ? 'InfiniGPU Shared Acceleration' : 'GPU passthrough'}
          >
            <PropertyList
              items={[
                { key: 'mode', label: 'Mode', value: values.gpu?.gpuMode === 'shared' ? 'Shared (InfiniGPU)' : 'Dedicated (VFIO)' },
                values.gpu?.gpuInfo?.model && { key: 'model', label: 'Model', value: values.gpu.gpuInfo.model },
                values.gpu?.gpuInfo?.vendor && { key: 'vendor', label: 'Vendor', value: values.gpu.gpuInfo.vendor },
                values.gpu?.gpuInfo?.memory && {
                  key: 'memory',
                  label: 'Memory',
                  value: formatMemory(values.gpu.gpuInfo.memory),
                },
                !values.gpu?.gpuInfo && values.gpu?.gpuMode === 'shared' && {
                  key: 'allocation',
                  label: 'GPU Allocation',
                  value: 'Automatic (from blueprint)',
                },
                values.gpu?.gpuMode === 'shared' && {
                  key: 'vramPolicy',
                  label: 'VRAM Policy',
                  value: `${formatVramMb(values.gpu?.gpuVramMinMb ?? 2048)} min / ${formatVramMb(values.gpu?.gpuVramMaxMb ?? 8192)} max (elastic)`,
                },
                values.gpu?.gpuRenderNode && {
                  key: 'renderNode',
                  label: 'Render Node',
                  value: values.gpu.gpuRenderNode,
                },
              ].filter(Boolean)}
            />
          </Card>
        )}

        {featureFlags.length > 0 && (
          <ResponsiveStack direction="col" gap={3}>
            {featureFlags.map((f) => (
              <Alert
                key={f.title}
                tone={f.tone}
                icon={<CheckCircle2 size={14} />}
                title={f.title}
              >
                {f.body}
              </Alert>
            ))}
          </ResponsiveStack>
        )}
    </ResponsiveStack>
  );
}
