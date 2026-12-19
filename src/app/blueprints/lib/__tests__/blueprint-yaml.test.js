import { describe, it, expect } from 'vitest';
import { formToBlueprintYaml, yamlToBlueprintForm } from '../blueprint-yaml';
import { DEFAULT_BLUEPRINT_FORM } from '../blueprint-model';

describe('blueprint-yaml serialization', () => {
  it('round-trips compute, InfiniGPU, display, and OS settings cleanly', () => {
    const form = {
      ...DEFAULT_BLUEPRINT_FORM,
      name: 'CAD & 3D Workstation',
      description: 'GPU workstation for Blender and AutoCAD',
      categoryId: 'cat-eng',
      osType: 'windows11',
      cores: 12,
      ram: 32,
      storage: 250,
      thinProvisioned: true,
      copyOnWrite: true,
      gpuEnabled: true,
      gpuMode: 'shared',
      gpuVramMinMb: 4096,
      gpuVramMaxMb: 8192,
      encryptDisk: true,
      applicationIds: ['app-1', 'app-2'],
      scriptIds: ['scr-1'],
      status: 'draft',
    };

    const yamlText = formToBlueprintYaml(form, {
      categories: [{ id: 'cat-eng', name: 'Engineering' }],
      apps: [{ id: 'app-1', name: 'Blender' }, { id: 'app-2', name: 'VS Code' }],
      scripts: [{ id: 'scr-1', name: 'Disable Telemetry' }],
    });

    expect(yamlText).toContain('kind: Blueprint');
    expect(yamlText).toContain('vramMinMb: 4096');
    expect(yamlText).toContain('vramMaxMb: 8192');

    const parsed = yamlToBlueprintForm(yamlText);
    expect(parsed.ok).toBe(true);
    expect(parsed.patch.name).toBe('CAD & 3D Workstation');
    expect(parsed.patch.cores).toBe(12);
    expect(parsed.patch.ram).toBe(32);
    expect(parsed.patch.storage).toBe(250);
    expect(parsed.patch.gpuEnabled).toBe(true);
    expect(parsed.patch.gpuVramMinMb).toBe(4096);
    expect(parsed.patch.gpuVramMaxMb).toBe(8192);
    expect(parsed.patch.encryptDisk).toBe(true);
    expect(parsed.patch.applicationIds).toEqual(['app-1', 'app-2']);
    expect(parsed.patch.scriptIds).toEqual(['scr-1']);
    expect(parsed.patch.status).toBe('draft');
  });

  it('rejects invalid YAML syntax and out-of-range compute values', () => {
    expect(yamlToBlueprintForm('spec: [unclosed').ok).toBe(false);
    const badCores = yamlToBlueprintForm('kind: Blueprint\nspec:\n  compute:\n    cores: 999\n');
    expect(badCores.ok).toBe(false);
    expect(badCores.error).toContain('cores');

    const badOs = yamlToBlueprintForm('kind: Blueprint\nspec:\n  os:\n    type: dos6\n');
    expect(badOs.ok).toBe(false);
    expect(badOs.error).toContain('os.type');
  });
});
