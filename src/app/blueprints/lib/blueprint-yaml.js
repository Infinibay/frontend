import yaml from 'js-yaml';

const VALID_OS = new Set(['windows10', 'windows11', 'ubuntu', 'fedora']);
const VALID_GPU_MODES = new Set(['none', 'shared', 'vfio']);
const VALID_GPU_VENDORS = new Set(['auto', 'nvidia', 'amd', 'intel']);
const VALID_GPU_SCHED = new Set(['time-sliced', 'exclusive']);
const VALID_GPU_ENCODERS = new Set(['auto', 'nvenc', 'vaapi', 'software']);
const VALID_RES = new Set(['1280x720', '1920x1080', '2560x1440', '3840x2160']);
const VALID_FPS = new Set([30, 60, 120]);
const VALID_CODECS = new Set(['h264', 'h265', 'av1']);
const VALID_POWER = new Set(['', 'balanced', 'high-performance', 'power-saver']);
const VALID_STATUS = new Set(['draft', 'active', 'archived']);

/**
 * Serializes the Studio form state into a clean, GitOps-friendly YAML document.
 */
export function formToBlueprintYaml(form, catalogs = {}) {
  const { categories = [], apps = [], scripts = [] } = catalogs;
  const categoryName = categories.find((c) => c.id === form.categoryId)?.name ?? null;

  const appEntries = (form.applicationIds ?? []).map((id) => {
    const match = apps.find((a) => a.id === id);
    return match ? { id, name: match.name } : { id };
  });

  const scriptEntries = (form.scriptIds ?? []).map((id) => {
    const match = scripts.find((s) => s.id === id);
    return match ? { id, name: match.name } : { id };
  });

  const gpuEnabled = Boolean(form.gpuEnabled);
  const gpuMode = gpuEnabled ? (form.gpuMode === 'vfio' ? 'vfio' : 'shared') : 'none';

  const doc = {
    apiVersion: 'infinibay.io/v1alpha1',
    kind: 'Blueprint',
    metadata: {
      name: form.name || '',
      status: form.status || 'active',
      categoryId: form.categoryId || null,
      ...(categoryName ? { category: categoryName } : {}),
      description: form.description || '',
    },
    spec: {
      os: {
        type: form.osType || null,
        goldenImageId: form.goldenImageId || null,
        powerPlan: form.powerPlan || null,
        wallpaperUrl: form.wallpaperUrl || null,
        encryptDisk: Boolean(form.encryptDisk),
      },
      compute: {
        cores: Number(form.cores || 4),
        ramGb: Number(form.ram || 8),
        diskGb: Number(form.storage || 60),
        thinProvisioned: form.thinProvisioned ?? true,
        copyOnWrite: form.copyOnWrite ?? true,
      },
      gpu: {
        enabled: gpuEnabled,
        mode: gpuMode,
        ...(gpuEnabled && gpuMode === 'shared'
          ? {
            vramMinMb: Number(form.gpuVramMinMb || 2048),
            vramMaxMb: Number(form.gpuVramMaxMb || form.gpuVramMinMb || 8192),
          }
          : {}),
      },
      applications: appEntries,
      scripts: scriptEntries,
    },
  };

  return yaml.dump(doc, {
    indent: 2,
    lineWidth: 100,
    noRefs: true,
    sortKeys: false,
  });
}

/**
 * Parses a Blueprint YAML string into a validated form patch.
 * Returns `{ ok: true, patch }` or `{ ok: false, error }`.
 */
export function yamlToBlueprintForm(yamlText, catalogs = {}) {
  const { categories = [] } = catalogs;

  let parsed;
  try {
    parsed = yaml.load(yamlText);
  } catch (err) {
    return { ok: false, error: `YAML syntax error: ${err.message}` };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Root document must be a YAML mapping/object.' };
  }

  if (parsed.kind && parsed.kind !== 'Blueprint') {
    return { ok: false, error: `Unsupported kind "${parsed.kind}". Expected "Blueprint".` };
  }

  const meta = parsed.metadata ?? {};
  const spec = parsed.spec ?? {};
  const os = spec.os ?? {};
  const compute = spec.compute ?? {};
  const gpu = spec.gpu ?? {};
  const display = spec.display ?? {};

  const patch = {};

  if (typeof meta.name === 'string') patch.name = meta.name;
  if (typeof meta.description === 'string') patch.description = meta.description;
  if (meta.status !== undefined) {
    if (!VALID_STATUS.has(meta.status)) {
      return { ok: false, error: `Invalid metadata.status "${meta.status}".` };
    }
    patch.status = meta.status;
  }

  if (typeof meta.categoryId === 'string' && meta.categoryId.trim()) {
    patch.categoryId = meta.categoryId.trim();
  } else if (typeof meta.category === 'string' && categories.length > 0) {
    const byName = categories.find(
      (c) => c.name.toLowerCase() === meta.category.trim().toLowerCase()
    );
    if (byName) patch.categoryId = byName.id;
  }

  if (os.type !== undefined && os.type !== null && os.type !== '') {
    if (!VALID_OS.has(os.type)) {
      return {
        ok: false,
        error: `Invalid spec.os.type "${os.type}". Expected windows10, windows11, ubuntu, or fedora.`,
      };
    }
    patch.osType = os.type;
  }
  if (os.goldenImageId !== undefined) patch.goldenImageId = os.goldenImageId || '';
  if (os.wallpaperUrl !== undefined) patch.wallpaperUrl = os.wallpaperUrl || '';
  if (os.powerPlan !== undefined) {
    const pp = os.powerPlan || '';
    if (!VALID_POWER.has(pp)) {
      return { ok: false, error: `Invalid spec.os.powerPlan "${pp}".` };
    }
    patch.powerPlan = pp;
  }
  if (typeof os.encryptDisk === 'boolean') patch.encryptDisk = os.encryptDisk;

  if (compute.cores !== undefined) {
    const v = Number(compute.cores);
    if (!Number.isInteger(v) || v < 1 || v > 64) {
      return { ok: false, error: 'spec.compute.cores must be an integer between 1 and 64.' };
    }
    patch.cores = v;
  }
  if (compute.ramGb !== undefined) {
    const v = Number(compute.ramGb);
    if (!Number.isInteger(v) || v < 1 || v > 512) {
      return { ok: false, error: 'spec.compute.ramGb must be an integer between 1 and 512.' };
    }
    patch.ram = v;
  }
  if (compute.diskGb !== undefined) {
    const v = Number(compute.diskGb);
    if (!Number.isInteger(v) || v < 1 || v > 1024) {
      return { ok: false, error: 'spec.compute.diskGb must be an integer between 1 and 1024.' };
    }
    patch.storage = v;
  }
  if (typeof compute.thinProvisioned === 'boolean') patch.thinProvisioned = compute.thinProvisioned;
  if (typeof compute.copyOnWrite === 'boolean') patch.copyOnWrite = compute.copyOnWrite;

  if (typeof gpu.enabled === 'boolean') patch.gpuEnabled = gpu.enabled;
  if (gpu.mode !== undefined) {
    if (!VALID_GPU_MODES.has(gpu.mode)) {
      return { ok: false, error: `Invalid spec.gpu.mode "${gpu.mode}".` };
    }
    patch.gpuMode = gpu.mode;
    if (gpu.mode !== 'none' && patch.gpuEnabled === undefined) patch.gpuEnabled = true;
    if (gpu.mode === 'none' && patch.gpuEnabled === undefined) patch.gpuEnabled = false;
  }
  if (gpu.vendor !== undefined) {
    if (!VALID_GPU_VENDORS.has(gpu.vendor)) {
      return { ok: false, error: `Invalid spec.gpu.vendor "${gpu.vendor}".` };
    }
    patch.gpuVendor = gpu.vendor;
  }
  if (gpu.vramMinMb !== undefined && gpu.vramMinMb !== null) {
    const v = Number(gpu.vramMinMb);
    if (!Number.isInteger(v) || v < 512 || v > 65536) {
      return { ok: false, error: 'spec.gpu.vramMinMb must be an integer between 512 and 65536.' };
    }
    patch.gpuVramMinMb = v;
    if (gpu.vramMaxMb === undefined) patch.gpuVramMaxMb = v;
  }
  if (gpu.vramMaxMb !== undefined && gpu.vramMaxMb !== null) {
    const v = Number(gpu.vramMaxMb);
    if (!Number.isInteger(v) || v < 512 || v > 65536) {
      return { ok: false, error: 'spec.gpu.vramMaxMb must be an integer between 512 and 65536.' };
    }
    patch.gpuVramMaxMb = v;
  }
  if (gpu.scheduling !== undefined) {
    if (!VALID_GPU_SCHED.has(gpu.scheduling)) {
      return { ok: false, error: `Invalid spec.gpu.scheduling "${gpu.scheduling}".` };
    }
    patch.gpuScheduling = gpu.scheduling;
  }
  if (gpu.encoder !== undefined) {
    if (!VALID_GPU_ENCODERS.has(gpu.encoder)) {
      return { ok: false, error: `Invalid spec.gpu.encoder "${gpu.encoder}".` };
    }
    patch.gpuEncoder = gpu.encoder;
  }

  if (display.maxResolution !== undefined) {
    if (!VALID_RES.has(display.maxResolution)) {
      return { ok: false, error: `Invalid spec.display.maxResolution "${display.maxResolution}".` };
    }
    patch.displayMaxRes = display.maxResolution;
  }
  if (display.fps !== undefined) {
    const v = Number(display.fps);
    if (!VALID_FPS.has(v)) {
      return { ok: false, error: 'spec.display.fps must be 30, 60, or 120.' };
    }
    patch.displayFps = v;
  }
  if (display.monitors !== undefined) {
    const v = Number(display.monitors);
    if (!Number.isInteger(v) || v < 1 || v > 4) {
      return { ok: false, error: 'spec.display.monitors must be between 1 and 4.' };
    }
    patch.displayMonitors = v;
  }
  if (display.codec !== undefined) {
    if (!VALID_CODECS.has(display.codec)) {
      return { ok: false, error: `Invalid spec.display.codec "${display.codec}".` };
    }
    patch.displayCodec = display.codec;
  }

  if (Array.isArray(spec.applications)) {
    patch.applicationIds = spec.applications
      .map((entry) => (typeof entry === 'string' ? entry : entry?.id))
      .filter(Boolean);
  }
  if (Array.isArray(spec.scripts)) {
    patch.scriptIds = spec.scripts
      .map((entry) => (typeof entry === 'string' ? entry : entry?.id))
      .filter(Boolean);
  }

  return { ok: true, patch };
}
