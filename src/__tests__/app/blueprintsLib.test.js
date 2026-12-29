import { describe, it, expect } from 'vitest';
import {
  OS_CARDS,
  HARDWARE_PRESETS,
  DEFAULT_BLUEPRINT_FORM,
  formatVramGb,
  formatVramRange,
  osFamily,
  osLabel,
  detectHardwarePreset,
  templateToForm,
  formToMutationInput,
  validateBlueprint,
} from '@/app/blueprints/lib/blueprint-model';
import {
  formToBlueprintYaml,
  yamlToBlueprintForm,
} from '@/app/blueprints/lib/blueprint-yaml';

describe('app/blueprints/lib/blueprint-model', () => {
  it('formats VRAM values and ranges, identifies OS families/labels, and detects hardware presets', () => {
    expect(OS_CARDS).toHaveLength(4);
    expect(HARDWARE_PRESETS).toHaveLength(3);

    expect(formatVramGb(0)).toBe('0 GB');
    expect(formatVramGb(4096)).toBe('4 GB');
    expect(formatVramGb(1536)).toBe('1.5 GB');

    expect(formatVramRange(4096, 8192, 'vfio')).toBe('VFIO');
    expect(formatVramRange(4096, 4096, 'shared')).toBe('4 GB');
    expect(formatVramRange(2048, 8192, 'shared')).toBe('2–8 GB');

    expect(osFamily(null)).toBeNull();
    expect(osFamily('windows11')).toBe('windows');
    expect(osFamily('ubuntu')).toBe('linux');

    expect(osLabel('fedora')).toBe('Fedora');
    expect(osLabel('custom')).toBe('custom');
    expect(osLabel(null)).toBe('Unselected OS');

    expect(detectHardwarePreset(HARDWARE_PRESETS[0])).toBe('office');
    expect(detectHardwarePreset(HARDWARE_PRESETS[2])).toBe('gpu-3d');
    expect(detectHardwarePreset({ cores: 6, ram: 12, storage: 80, gpuEnabled: false })).toBe('custom');
  });

  it('converts between backend template, Studio form, and GraphQL mutation input', () => {
    expect(templateToForm(null)).toEqual(DEFAULT_BLUEPRINT_FORM);

    const form = templateToForm({
      name: '  CAD Station  ',
      description: ' 3D modeling ',
      cores: 12,
      ram: 32,
      storage: 250,
      categoryId: 'cat-1',
      osType: 'windows11',
      gpuEnabled: true,
      gpuMode: 'shared',
      gpuVramMinMb: 4096,
      gpuVramMaxMb: 12288,
      applications: [{ applicationId: 'a1' }],
      scripts: [{ scriptId: 's1' }, { scriptId: 's2' }],
    });
    expect(form.applicationIds).toEqual(['a1']);
    expect(form.scriptIds).toEqual(['s1', 's2']);

    const input = formToMutationInput(form);
    expect(input).toMatchObject({
      name: 'CAD Station',
      description: '3D modeling',
      cores: 12,
      ram: 32,
      storage: 250,
      gpuEnabled: true,
      gpuMode: 'shared',
      gpuVramMinMb: 4096,
      gpuVramMaxMb: 12288,
      applications: [{ applicationId: 'a1' }],
      scripts: [{ scriptId: 's1', order: 0 }, { scriptId: 's2', order: 1 }],
    });

    // Disabled GPU clears vram fields and sets mode none
    const noGpu = formToMutationInput({ ...DEFAULT_BLUEPRINT_FORM, name: 'Basic', gpuEnabled: false, gpuMode: 'shared' });
    expect(noGpu.gpuMode).toBe('none');
    expect(noGpu.gpuVramMinMb).toBeNull();
    expect(noGpu.gpuVramMaxMb).toBeNull();
  });

  it('validates required fields, compute bounds, and shared GPU VRAM ranges', () => {
    const emptyErrs = validateBlueprint({ ...DEFAULT_BLUEPRINT_FORM, cores: 0, ram: 1000, storage: 0 });
    expect(emptyErrs).toMatchObject({
      name: 'Name is required',
      osType: 'Operating system is required',
      categoryId: 'Category is required',
      cores: expect.stringContaining('1–64'),
      ram: expect.stringContaining('1–512'),
      storage: expect.stringContaining('1–1024'),
    });

    const badVramMin = validateBlueprint({
      ...DEFAULT_BLUEPRINT_FORM,
      name: 'GPU',
      osType: 'ubuntu',
      categoryId: 'c1',
      gpuEnabled: true,
      gpuMode: 'shared',
      gpuVramMinMb: 128,
      gpuVramMaxMb: 4096,
    });
    expect(badVramMin.gpuVramMinMb).toContain('512');

    const badVramMax = validateBlueprint({
      ...DEFAULT_BLUEPRINT_FORM,
      name: 'GPU',
      osType: 'ubuntu',
      categoryId: 'c1',
      gpuEnabled: true,
      gpuMode: 'shared',
      gpuVramMinMb: 8192,
      gpuVramMaxMb: 4096,
    });
    expect(badVramMax.gpuVramMinMb).toContain('>= Min VRAM');

    const valid = validateBlueprint({
      ...DEFAULT_BLUEPRINT_FORM,
      name: 'Dev',
      osType: 'fedora',
      categoryId: 'c1',
      gpuEnabled: true,
      gpuMode: 'shared',
      gpuVramMinMb: 4096,
      gpuVramMaxMb: 8192,
    });
    expect(valid).toEqual({});
  });
});

describe('app/blueprints/lib/blueprint-yaml (full roundtrip & validation)', () => {
  const catalogs = {
    categories: [{ id: 'cat-eng', name: 'Engineering' }],
    apps: [{ id: 'app-1', name: 'VS Code' }],
    scripts: [{ id: 'scr-1', name: 'Setup Dev' }],
  };

  it('roundtrips full Blueprint form through YAML and resolves category by name', () => {
    const yamlStr = formToBlueprintYaml(
      {
        ...DEFAULT_BLUEPRINT_FORM,
        name: 'Eng GPU',
        description: 'GPU workstation',
        status: 'draft',
        categoryId: 'cat-eng',
        osType: 'ubuntu',
        cores: 8,
        ram: 32,
        storage: 120,
        gpuEnabled: true,
        gpuMode: 'shared',
        gpuVramMinMb: 4096,
        gpuVramMaxMb: 8192,
        applicationIds: ['app-1'],
        scriptIds: ['scr-1'],
      },
      catalogs,
    );
    expect(yamlStr).toContain('category: Engineering');
    expect(yamlStr).toContain('VS Code');

    const res = yamlToBlueprintForm(yamlStr, catalogs);
    expect(res.ok).toBe(true);
    expect(res.patch).toMatchObject({
      name: 'Eng GPU',
      status: 'draft',
      categoryId: 'cat-eng',
      osType: 'ubuntu',
      cores: 8,
      ram: 32,
      storage: 120,
      gpuEnabled: true,
      gpuMode: 'shared',
      gpuVramMinMb: 4096,
      gpuVramMaxMb: 8192,
      applicationIds: ['app-1'],
      scriptIds: ['scr-1'],
    });

    // Category lookup by name when categoryId omitted
    const byName = yamlToBlueprintForm('kind: Blueprint\nmetadata:\n  category: engineering\n', catalogs);
    expect(byName.ok).toBe(true);
    expect(byName.patch.categoryId).toBe('cat-eng');
  });

  it('rejects malformed YAML, non-object roots, wrong kind, and invalid enum/numeric fields', () => {
    expect(yamlToBlueprintForm(':::\n\t[bad').ok).toBe(false);
    expect(yamlToBlueprintForm('- item1\n- item2').ok).toBe(false);
    expect(yamlToBlueprintForm('kind: Pod').error).toContain('Unsupported kind');
    expect(yamlToBlueprintForm('metadata:\n  status: invalid').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  os:\n    type: macos').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  os:\n    powerPlan: turbo').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  compute:\n    cores: 99').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  compute:\n    ramGb: 0').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  compute:\n    diskGb: 9999').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  gpu:\n    mode: magic').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  gpu:\n    vendor: matrox').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  gpu:\n    vramMinMb: 100').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  gpu:\n    scheduling: fifo').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  gpu:\n    encoder: divx').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  display:\n    maxResolution: 800x600').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  display:\n    fps: 144').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  display:\n    monitors: 8').ok).toBe(false);
    expect(yamlToBlueprintForm('spec:\n  display:\n    codec: vp9').ok).toBe(false);
  });
});
