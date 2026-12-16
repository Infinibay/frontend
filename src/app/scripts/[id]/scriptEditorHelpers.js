import yaml from 'js-yaml';
import { Monitor, Server } from 'lucide-react';
import { ResponsiveStack } from '@infinibay/harbor';

/** Stable serialization of the editable form used for dirty-tracking. */
export const snapshotForm = (v) =>
  JSON.stringify({
    scriptName: v.scriptName,
    scriptDescription: v.scriptDescription,
    scriptTags: v.scriptTags,
    scriptInputs: v.scriptInputs,
    scriptContent: v.scriptContent,
    selectedOS: v.selectedOS,
    selectedShell: v.selectedShell
  });

export const OS_OPTIONS = [
  {
    value: 'windows',
    label: (
      <ResponsiveStack direction="row" gap={1} align="center">
        <Monitor size={14} />
        <span>Windows</span>
      </ResponsiveStack>
    )
  },
  {
    value: 'linux',
    label: (
      <ResponsiveStack direction="row" gap={1} align="center">
        <Server size={14} />
        <span>Linux</span>
      </ResponsiveStack>
    )
  }
];

export const SHELL_BY_OS = {
  windows: [
    { value: 'powershell', label: 'PowerShell' },
    { value: 'cmd', label: 'Command Prompt (CMD)' }
  ],
  linux: [
    { value: 'bash', label: 'Bash' },
    { value: 'sh', label: 'SH' }
  ]
};

export const INPUT_TYPE_TONES = {
  text: 'info',
  number: 'info',
  boolean: 'purple',
  select: 'success',
  multiselect: 'success'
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

/**
 * Parse raw YAML script content into normalized editor state fields.
 * Throws if `yaml.load` fails so the caller can show an error toast & fallback.
 */
export const parseScriptYaml = (rawContent, { isDuplicate = false, tags = [] } = {}) => {
  const parsed = yaml.load(rawContent);

  // When duplicating, suffix the name so the user knows which one they're on
  // and avoids fileName collision on the server side.
  const baseName = parsed?.name || 'New Script';
  const scriptName = isDuplicate ? `${baseName} (Copy)` : baseName;
  const scriptDescription = parsed?.description || '';
  const scriptContent = parsed?.script || '# Write your script here\n';

  const scriptInputs = (parsed?.inputs || []).map((i) => ({
    ...i,
    type: i.type === 'checkbox' ? 'boolean' : i.type
  }));

  const selectedOS = Array.isArray(parsed?.os)
    ? parsed.os[0] || 'windows'
    : parsed?.os || 'windows';
  const selectedShell =
    parsed?.shell || (selectedOS === 'linux' ? 'bash' : 'powershell');

  return {
    parsed,
    scriptName,
    scriptDescription,
    scriptTags: tags,
    scriptContent,
    scriptInputs,
    selectedOS,
    selectedShell
  };
};

/**
 * Serialize editor state back into YAML while preserving unknown top-level keys
 * from `originalYamlData`.
 */
export const serializeScriptYaml = ({
  originalYamlData,
  scriptName,
  scriptDescription,
  selectedOS,
  selectedShell,
  scriptInputs,
  scriptContent
}) => {
  const yamlData = originalYamlData ? { ...originalYamlData } : {};
  yamlData.name = scriptName;
  yamlData.description = scriptDescription;
  yamlData.os = [selectedOS];
  yamlData.shell = selectedShell;
  if (scriptInputs.length > 0) {
    yamlData.inputs = scriptInputs;
  } else {
    delete yamlData.inputs;
  }
  yamlData.script = scriptContent;
  return yaml.dump(yamlData);
};

/** Validate script metadata and inputs, returning an array of `{ message }` errors. */
export const validateScriptForm = ({
  scriptName,
  selectedOS,
  selectedShell,
  scriptContent,
  scriptInputs
}) => {
  const errs = [];
  if (!scriptName.trim()) errs.push({ message: 'Script name is required' });
  if (!selectedOS) errs.push({ message: 'Operating system is required' });
  if (!selectedShell) errs.push({ message: 'Shell type is required' });
  if (!scriptContent.trim()) {
    errs.push({ message: 'Script content cannot be empty' });
  }

  scriptInputs.forEach((input, idx) => {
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

/**
 * Auto-clear only the metadata errors that can be verified from top-level fields.
 * Input-level errors remain visible until explicitly re-validated.
 */
export const filterResolvedMetadataErrors = (
  prevErrors,
  { scriptName, selectedOS, selectedShell, scriptContent }
) => {
  const next = prevErrors.filter((e) => {
    if (e.message === 'Script name is required' && scriptName.trim()) return false;
    if (e.message === 'Operating system is required' && selectedOS) return false;
    if (e.message === 'Shell type is required' && selectedShell) return false;
    if (e.message === 'Script content cannot be empty' && scriptContent.trim()) {
      return false;
    }
    return true;
  });
  return next.length === prevErrors.length ? prevErrors : next;
};
