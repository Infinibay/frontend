import yaml from 'js-yaml';

export const ALL_SCRIPT_OSES = [
  {
    id: 'windows11',
    label: 'Windows 11',
    ext: 'script-win11.ps1',
    shell: 'PowerShell',
    shellValue: 'powershell',
    backendOs: 'windows',
    starter:
      '# Windows 11 PowerShell script\nWrite-Host "Running task on Windows 11..."\n',
  },
  {
    id: 'windows10',
    label: 'Windows 10',
    ext: 'script-win10.ps1',
    shell: 'PowerShell',
    shellValue: 'powershell',
    backendOs: 'windows',
    starter:
      '# Windows 10 PowerShell script\nWrite-Host "Running task on Windows 10..."\n',
  },
  {
    id: 'ubuntu',
    label: 'Ubuntu',
    ext: 'script-ubuntu.sh',
    shell: 'Bash',
    shellValue: 'bash',
    backendOs: 'linux',
    starter:
      '#!/usr/bin/env bash\nset -euo pipefail\necho "Running task on Ubuntu..."\n',
  },
  {
    id: 'fedora',
    label: 'Fedora',
    ext: 'script-fedora.sh',
    shell: 'Bash',
    shellValue: 'bash',
    backendOs: 'linux',
    starter:
      '#!/usr/bin/env bash\nset -euo pipefail\necho "Running task on Fedora..."\n',
  },
];

export const SCRIPT_CATEGORIES = [
  'Maintenance',
  'Performance',
  'GPU & Gaming',
  'Security',
  'Configuration',
  'Diagnostics',
  'Development',
  'Privacy',
  'Monitoring',
];

export const SCRIPT_TYPE_OPTIONS = [
  { value: 'tweak', label: 'Quick Tweak' },
  { value: 'maintenance', label: 'Maintenance Script' },
];

export const INPUT_TYPE_TONES = {
  text: 'info',
  number: 'info',
  boolean: 'purple',
  select: 'success',
  multiselect: 'success',
};

export const SHELL_BY_OS = {
  windows: [
    { value: 'powershell', label: 'PowerShell' },
    { value: 'cmd', label: 'Command Prompt (CMD)' },
  ],
  linux: [
    { value: 'bash', label: 'Bash' },
    { value: 'sh', label: 'SH' },
  ],
};

export const monacoLanguage = (shell) => {
  switch (shell) {
    case 'powershell':
      return 'powershell';
    case 'bash':
    case 'sh':
      return 'shell';
    case 'cmd':
      return 'bat';
    default:
      return 'powershell';
  }
};

export const fileExtensionForShell = (shell) =>
  shell === 'powershell' ? 'ps1' : shell === 'cmd' ? 'bat' : 'sh';

/** Stable serialization of the editable form used for dirty-tracking. */
export const snapshotForm = (v) =>
  JSON.stringify({
    scriptName: v.scriptName,
    scriptDescription: v.scriptDescription,
    category: v.category,
    kind: v.kind,
    safeRisk: v.safeRisk,
    scriptTags: v.scriptTags,
    scriptInputs: v.scriptInputs,
    compatibleOses: v.compatibleOses,
    scriptsByOs: v.scriptsByOs,
  });

const VALID_COMPAT_OSES = new Set(ALL_SCRIPT_OSES.map((o) => o.id));

function inferCompatibleOses(parsed, fileName = '') {
  if (Array.isArray(parsed?.compatibleOses)) {
    const valid = parsed.compatibleOses.filter((o) => VALID_COMPAT_OSES.has(o));
    if (valid.length > 0) return valid;
  }
  if (parsed?.scriptsByOs && typeof parsed.scriptsByOs === 'object') {
    const keys = Object.keys(parsed.scriptsByOs).filter((k) => VALID_COMPAT_OSES.has(k));
    if (keys.length > 0) return keys;
  }

  const rawOs = Array.isArray(parsed?.os)
    ? parsed.os.map((x) => String(x).toLowerCase())
    : parsed?.os
      ? [String(parsed.os).toLowerCase()]
      : ['windows'];

  const hay = `${fileName || ''} ${parsed?.name || ''} ${(parsed?.tags || []).join(' ')}`.toLowerCase();
  const out = [];

  if (rawOs.includes('windows')) {
    if (hay.includes('win11') && !hay.includes('win10')) {
      out.push('windows11');
    } else if (hay.includes('win10') && !hay.includes('win11')) {
      out.push('windows10');
    } else {
      out.push('windows11', 'windows10');
    }
  }
  if (rawOs.includes('linux')) {
    const isUbuntu = hay.includes('ubuntu') || hay.includes('snap');
    const isFedora = hay.includes('fedora') || hay.includes('tracker');
    if (isUbuntu && !isFedora) {
      out.push('ubuntu');
    } else if (isFedora && !isUbuntu) {
      out.push('fedora');
    } else {
      out.push('ubuntu', 'fedora');
    }
  }

  return out.length > 0 ? out : ['windows11', 'ubuntu'];
}

function normalizeCategory(raw) {
  if (!raw) return 'Maintenance';
  const match = SCRIPT_CATEGORIES.find(
    (c) => c.toLowerCase() === String(raw).trim().toLowerCase()
  );
  return match || String(raw).trim();
}

/**
 * Parse raw YAML script content into normalized editor state fields,
 * supporting both legacy single-script YAML and per-OS `scriptsByOs` maps.
 */
export const parseScriptYaml = (
  rawContent,
  { isDuplicate = false, tags = [], fileName = '', category: dbCategory = null } = {}
) => {
  const parsed = yaml.load(rawContent) || {};

  const baseName = parsed?.name || 'New Script';
  const scriptName = isDuplicate ? `${baseName} (Copy)` : baseName;
  const scriptDescription = parsed?.description || '';
  const fallbackScript = parsed?.script || '';

  const scriptInputs = (parsed?.inputs || []).map((i) => ({
    ...i,
    type: i.type === 'checkbox' ? 'boolean' : i.type,
  }));

  const compatibleOses = inferCompatibleOses(parsed, fileName);
  const scriptsByOs = {};

  compatibleOses.forEach((osId) => {
    const meta = ALL_SCRIPT_OSES.find((o) => o.id === osId);
    if (parsed?.scriptsByOs && typeof parsed.scriptsByOs[osId] === 'string') {
      scriptsByOs[osId] = parsed.scriptsByOs[osId];
    } else if (fallbackScript) {
      scriptsByOs[osId] = fallbackScript;
    } else {
      scriptsByOs[osId] = meta?.starter ?? '';
    }
  });

  const rawKind = String(parsed?.kind || '').toLowerCase();
  const inferredKind =
    rawKind === 'tweak' || rawKind === 'maintenance'
      ? rawKind
      : fileName?.startsWith('golden-image/') ||
          (tags || []).some((t) => ['tweak', 'privacy', 'bloatware'].includes(String(t).toLowerCase()))
        ? 'tweak'
        : 'maintenance';

  const safeRisk = parsed?.risk ? String(parsed.risk).toLowerCase() !== 'moderate' : true;
  const category = normalizeCategory(parsed?.category || dbCategory || 'Maintenance');

  return {
    parsed,
    scriptName,
    scriptDescription,
    category,
    kind: inferredKind,
    safeRisk,
    scriptTags: tags,
    scriptInputs,
    compatibleOses,
    scriptsByOs,
  };
};

/**
 * Serialize editor state back into YAML while preserving unknown top-level keys
 * and remaining 100% valid for backend `ScriptParser` (`os: ['windows'|'linux']`,
 * `shell: 'powershell'|'bash'|...`, non-empty `script`).
 */
export const serializeScriptYaml = ({
  originalYamlData,
  scriptName,
  scriptDescription,
  category,
  kind,
  safeRisk,
  scriptInputs,
  compatibleOses,
  scriptsByOs,
  activeOsTab,
}) => {
  const yamlData = originalYamlData ? { ...originalYamlData } : {};
  const enabledOses =
    Array.isArray(compatibleOses) && compatibleOses.length > 0
      ? compatibleOses
      : ['windows11'];

  // Backend Prisma OS enum only permits 'windows' | 'linux'
  const backendOses = Array.from(
    new Set(
      enabledOses.map((osId) =>
        osId.startsWith('windows') ? 'windows' : 'linux'
      )
    )
  );

  // Choose primary OS for top-level `script` and `shell`
  const primaryOsId = enabledOses.includes(activeOsTab)
    ? activeOsTab
    : enabledOses[0];
  const primaryMeta =
    ALL_SCRIPT_OSES.find((o) => o.id === primaryOsId) || ALL_SCRIPT_OSES[0];

  // Filter scriptsByOs to enabled OSes
  const cleanScriptsByOs = {};
  enabledOses.forEach((osId) => {
    const meta = ALL_SCRIPT_OSES.find((o) => o.id === osId);
    cleanScriptsByOs[osId] =
      typeof scriptsByOs?.[osId] === 'string'
        ? scriptsByOs[osId]
        : meta?.starter ?? '';
  });

  const primaryScript =
    (cleanScriptsByOs[primaryOsId] || '').trim()
      ? cleanScriptsByOs[primaryOsId]
      : Object.values(cleanScriptsByOs).find((s) => s.trim()) ||
        primaryMeta.starter;

  yamlData.name = scriptName.trim();
  yamlData.description = (scriptDescription || '').trim();
  yamlData.category = category || 'Maintenance';
  yamlData.kind = kind || 'maintenance';
  yamlData.risk = safeRisk ? 'safe' : 'moderate';
  yamlData.os = backendOses;
  yamlData.compatibleOses = enabledOses;
  yamlData.shell = primaryMeta.shellValue;

  if (scriptInputs.length > 0) {
    yamlData.inputs = scriptInputs;
  } else {
    delete yamlData.inputs;
  }

  yamlData.script = primaryScript;
  yamlData.scriptsByOs = cleanScriptsByOs;

  return yaml.dump(yamlData, { lineWidth: -1, noRefs: true });
};

/** Validate script metadata, per-OS scripts, and inputs. */
export const validateScriptForm = ({
  scriptName,
  compatibleOses,
  scriptsByOs,
  scriptInputs,
}) => {
  const errs = [];
  if (!scriptName.trim()) errs.push({ message: 'Script name is required' });
  if (!Array.isArray(compatibleOses) || compatibleOses.length === 0) {
    errs.push({ message: 'Select at least one compatible operating system' });
  } else {
    const emptyOses = compatibleOses.filter(
      (osId) => !(scriptsByOs?.[osId] || '').trim()
    );
    if (emptyOses.length === compatibleOses.length) {
      errs.push({ message: 'Script content cannot be empty' });
    }
  }

  (scriptInputs || []).forEach((input, idx) => {
    if (!input.name?.trim()) {
      errs.push({ message: `Input #${idx + 1}: name is required` });
    }
    if (!input.label?.trim()) {
      errs.push({ message: `Input #${idx + 1}: label is required` });
    }
    if (scriptInputs.filter((i) => i.name && i.name === input.name).length > 1) {
      errs.push({ message: `Duplicate input name: "${input.name}"` });
    }
  });

  return errs;
};

export const filterResolvedMetadataErrors = (
  prevErrors,
  { scriptName, compatibleOses, scriptsByOs }
) => {
  const hasAnyCode = (compatibleOses || []).some(
    (osId) => (scriptsByOs?.[osId] || '').trim().length > 0
  );
  const next = prevErrors.filter((e) => {
    if (e.message === 'Script name is required' && scriptName.trim()) return false;
    if (
      e.message === 'Select at least one compatible operating system' &&
      compatibleOses?.length > 0
    ) {
      return false;
    }
    if (e.message === 'Script content cannot be empty' && hasAnyCode) {
      return false;
    }
    return true;
  });
  return next.length === prevErrors.length ? prevErrors : next;
};
