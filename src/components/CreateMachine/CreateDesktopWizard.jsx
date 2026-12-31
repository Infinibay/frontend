'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter } from 'next/navigation';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { Alert, Button, Switch } from '@infinibay/harbor';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bug,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  Eye,
  EyeOff,
  FileCode,
  HardDrive,
  KeyRound,
  MemoryStick,
  Package,
  RefreshCw,
  Rocket,
  Search,
  Settings2,
  ShieldCheck,
  Upload,
  User,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';

import { createVm, fetchVms } from '@/state/slices/vms';
import {
  fetchDepartments,
  selectDepartments,
  selectDepartmentsLoading,
  selectDepartmentError,
} from '@/state/slices/departments';
import { fetchTemplates, selectTemplatesState } from '@/state/slices/templates';
import { fetchUsers, selectUsers } from '@/state/slices/users';
import { fetchApplications } from '@/state/slices/applications';
import { fetchGraphics } from '@/state/slices/system';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { useSystemStatus } from '@/hooks/useSystemStatus';
import {
  useGetSystemResourcesQuery,
  useGetDepartmentFirewallRulesQuery,
  useDepartmentScriptsQuery,
  useScriptsQuery,
  useIdentityProvidersQuery,
  useUpdateMachineUserMutation,
  useCreateBackupScheduleMutation,
  RuleAction,
  RuleDirection,
  BackupType,
} from '@/gql/hooks';
import { StudioSelect } from '@/components/common/StudioSelect';
import { StudioModal } from '@/components/common/StudioModal';
import { OsIcon } from '@/components/common/OsIcon';
import { AppIcon } from '@/components/common/AppIcon';
import { ScriptInputRenderer } from '@/components/ScriptInput/ScriptInputRenderer';
import { getTweakMeta, scriptMatchesVmOs } from '@/utils/tweakCatalog';
import { validateAutoinstallUsername } from '@/utils/autoinstallUsername';
import { createDebugger } from '@/utils/debug';
import { extractActionError } from '@/app/desktops/hooks/desktopNormalizer';

const debug = createDebugger('frontend:components:create-desktop-wizard');

function buildDiagnosticsAuthHeaders(extra = {}) {
  const headers = { ...extra };
  if (typeof window !== 'undefined' && window.localStorage) {
    const token = window.localStorage.getItem('token');
    if (token) {
      headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
    }
  }
  return headers;
}

const STEPS = [
  { id: 0, label: 'Source & OS' },
  { id: 1, label: 'Account & License' },
  { id: 2, label: 'Hardware & GPU' },
  { id: 3, label: 'Apps & Setup' },
  { id: 4, label: 'Review & Create' },
];

const OS_CHOICES = [
  { id: 'WINDOWS11', name: 'Windows 11 Pro', subtitle: '24H2 · Desktop' },
  { id: 'WINDOWS10', name: 'Windows 10', subtitle: 'Enterprise · LTSC' },
  { id: 'UBUNTU', name: 'Ubuntu 24.04 LTS', subtitle: 'Desktop · Linux' },
  { id: 'FEDORA', name: 'Fedora Workstation', subtitle: 'Linux · Modern' },
];

const DEPARTMENT_QUOTA_OVERVIEW_Q = gql`
  query WizardDepartmentQuotaOverview($departmentId: String!) {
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

const clamp = (v, lo, hi) => Math.min(Math.max(Number(v) || lo, lo), hi);

function osFamily(os) {
  const v = String(os || '').toUpperCase();
  if (v.startsWith('WIN')) return 'WINDOWS';
  if (
    v.startsWith('LIN') ||
    ['UBUNTU', 'DEBIAN', 'FEDORA', 'CENTOS', 'RHEL', 'REDHAT', 'LINUX'].some((x) =>
      v.includes(x),
    )
  ) {
    return 'LINUX';
  }
  return v;
}

function isOsCompatible(osList, selectedOs) {
  if (!selectedOs) return true;
  if (!Array.isArray(osList) || osList.length === 0) return true;
  const targetExact = String(selectedOs).toUpperCase();
  const targetFamily = osFamily(selectedOs);
  return osList.some((o) => {
    const ov = String(o).toUpperCase();
    return ov === targetExact || osFamily(o) === targetFamily;
  });
}

function getGpuUsableVramMb(gpu) {
  if (!gpu) return null;
  if (gpu.vramUsableMb != null && gpu.vramUsableMb > 0) return Number(gpu.vramUsableMb);
  if (gpu.vramTotalMb != null && gpu.vramTotalMb > 0) return Number(gpu.vramTotalMb);
  if (gpu.memory != null && gpu.memory > 0) return Math.round(Number(gpu.memory) * 1024);
  return null;
}

function inferAppCategory(app) {
  const raw = (app?.category || '').trim();
  if (raw && raw.toLowerCase() !== 'other' && raw.toLowerCase() !== 'uncategorized') {
    return raw;
  }
  const haystack = `${app?.name || ''} ${app?.description || ''}`;
  if (/\b(chrome|chromium|firefox|edge|brave|opera|vivaldi|browser)\b/i.test(haystack)) return 'Browsers';
  if (/\b(slack|zoom|teams|discord|telegram|thunderbird|chat)\b/i.test(haystack)) return 'Communication';
  if (/\b(vscode|visual studio|git|docker|node|python|java|rust|jetbrains|postman|cursor|code)\b/i.test(haystack)) return 'Development';
  if (/\b(office|libreoffice|notion|obsidian|pdf|notepad)\b/i.test(haystack)) return 'Productivity';
  if (/\b(blender|gimp|inkscape|figma|vlc|obs|davinci|krita|steam)\b/i.test(haystack)) return 'Design & Media';
  if (/\b(1password|bitwarden|wireguard|openvpn|tailscale|vpn|security)\b/i.test(haystack)) return 'Security';
  return 'Utilities';
}

function isBlueprintGoldenImage(bp) {
  return Boolean(
    bp?.goldenImageId ||
      (bp?.goldenImage && (!bp.goldenImage.status || bp.goldenImage.status === 'published')),
  );
}

/**
 * 5-step Create Desktop Wizard wired to real GraphQL queries & mutations.
 * Works both inside <CreateDesktopModal> (compact modal mode) and standalone on /desktops/new.
 */
export function CreateDesktopWizard({
  departmentId: lockedDepartmentId = null,
  initialBlueprintId = null,
  onClose = null,
  onCreated = null,
  onHardwareChange = null,
  compact = false,
}) {
  const dispatch = useDispatch();
  const router = useRouter();

  const departments = useSelector(selectDepartments);
  const departmentsLoading = useSelector(selectDepartmentsLoading);
  const departmentsError = useSelector(selectDepartmentError);
  const { items: templates = [], loading: templatesLoading } = useSelector(selectTemplatesState);
  const users = useSelector(selectUsers);

  const { data: applications } = useEnsureData('applications', fetchApplications, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 5 * 60 * 1000,
  });

  const { data: graphics } = useEnsureData('system', fetchGraphics, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 10 * 60 * 1000,
    transform: (d) => d?.graphics || d || [],
  });

  const { data: sysData } = useGetSystemResourcesQuery({ fetchPolicy: 'cache-and-network' });
  const cpuLimit = Math.max(2, Number(sysData?.getSystemResources?.cpu?.available) || 64);
  const memoryLimit = Math.max(4, Math.floor(Number(sysData?.getSystemResources?.memory?.available) || 256));
  const diskLimit = Math.max(40, Math.floor(Number(sysData?.getSystemResources?.disk?.available) || 2000));

  const { isOSAvailable, loading: osLoading } = useSystemStatus({ checkOnMount: true });

  const { data: identityData } = useIdentityProvidersQuery({
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'ignore',
  });
  const adProviders = useMemo(
    () => (identityData?.identityProviders || []).filter((p) => p.enabled !== false),
    [identityData],
  );

  const [updateMachineUser] = useUpdateMachineUserMutation();
  const [createBackupSchedule] = useCreateBackupScheduleMutation();

  // Load Redux collections needed by the wizard
  useEffect(() => {
    dispatch(fetchDepartments());
    dispatch(fetchTemplates());
    dispatch(fetchUsers());
  }, [dispatch]);

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Step 1: Source & OS — default to Clean OS Install (ISO) unless launched from a Blueprint
  const [sourceMode, setSourceMode] = useState(initialBlueprintId ? 'blueprint' : 'iso'); // 'iso' | 'blueprint'
  const [selectedBpId, setSelectedBpId] = useState(initialBlueprintId || '');
  const [name, setName] = useState('');
  const [os, setOs] = useState('WINDOWS11');
  const [departmentId, setDepartmentId] = useState(lockedDepartmentId ? String(lockedDepartmentId) : '');

  // Step 2: Owner, Credentials & License
  const [ownerId, setOwnerId] = useState('__unassigned__');
  const [guestUsername, setGuestUsername] = useState('');
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [guestPassword, setGuestPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [licenseMode, setLicenseMode] = useState('kms'); // 'kms' | 'key' | 'skip'
  const [windowsKey, setWindowsKey] = useState('');
  const [joinDomain, setJoinDomain] = useState(false);

  // Step 3: Exact Hardware (GB only) & GPU
  const [cpuCores, setCpuCores] = useState(4);
  const [ramGB, setRamGB] = useState(8);
  const [diskGB, setDiskGB] = useState(60);
  const [gpuMode, setGpuMode] = useState('none'); // 'shared' | 'vfio' | 'none'
  const [gpuModeTouched, setGpuModeTouched] = useState(false);
  const [selectedGpuPci, setSelectedGpuPci] = useState('');
  const [selectedRenderNode, setSelectedRenderNode] = useState(null);
  const [vramMinGb, setVramMinGb] = useState(2);
  const [vramMaxGb, setVramMaxGb] = useState(8);

  // Step 4: Apps, Startup Scripts & Autopilot Backup
  const [appQuery, setAppQuery] = useState('');
  const [selectedAppIds, setSelectedAppIds] = useState([]);
  const [showStartupScripts, setShowStartupScripts] = useState(false);
  const [selectedScripts, setSelectedScripts] = useState([]); // [{ scriptId, inputValues }]
  const [autopilotBackup, setAutopilotBackup] = useState(true);
  const [enableDebugOnFirstBoot, setEnableDebugOnFirstBoot] = useState(false);

  // Script input configuration modal
  const [configuringScript, setConfiguringScript] = useState(null);
  const [scriptInputDraft, setScriptInputDraft] = useState({});

  const [didInitBlueprint, setDidInitBlueprint] = useState(false);

  // GPU capabilities from host inventory
  const gpuList = useMemo(() => (Array.isArray(graphics) ? graphics : []), [graphics]);
  const sharedReadyGpus = useMemo(
    () =>
      gpuList.filter((g) => {
        if (!g.sharedReady) return false;
        const usable = getGpuUsableVramMb(g);
        const reserved = g.vramReservedMinMb ?? 0;
        return !(usable != null && usable > 0 && reserved >= usable);
      }),
    [gpuList],
  );
  const vfioReadyGpus = useMemo(
    () => gpuList.filter((g) => g.passthroughReady === true),
    [gpuList],
  );

  // Auto-select InfiniGPU Shared (Helios) by default when a host shared GPU is ready
  // and the user has not explicitly picked another mode or applied a blueprint.
  useEffect(() => {
    if (gpuModeTouched || sourceMode === 'blueprint' || gpuMode !== 'none') return;
    if (sharedReadyGpus.length === 0) return;
    const first = sharedReadyGpus[0];
    setGpuMode('shared');
    setSelectedGpuPci(first?.pciBus || '');
    setSelectedRenderNode(first?.renderNode || null);
    const usableGb = Math.max(2, Math.floor((getGpuUsableVramMb(first) || 16384) / 1024));
    setVramMinGb((prev) => clamp(prev, 1, usableGb));
    setVramMaxGb((prev) => clamp(Math.max(prev, 2), 1, usableGb));
  }, [gpuModeTouched, sourceMode, gpuMode, sharedReadyGpus]);

  // Sync department default once departments arrive
  useEffect(() => {
    if (!departments.length) return;
    if (lockedDepartmentId && departments.some((d) => String(d.id) === String(lockedDepartmentId))) {
      setDepartmentId(String(lockedDepartmentId));
      return;
    }
    if (!departmentId) {
      setDepartmentId(String(departments[0].id));
    }
  }, [departments, lockedDepartmentId, departmentId]);

  const applyBlueprint = (bp) => {
    if (!bp) return;
    setGpuModeTouched(true);
    setSelectedBpId(String(bp.id));
    setSourceMode('blueprint');
    const bpOs = String(bp.osType || 'WINDOWS11').toUpperCase();
    setOs(bpOs);
    setCpuCores(clamp(bp.cores || 4, 1, cpuLimit));
    setRamGB(clamp(bp.ram || 8, 2, memoryLimit));
    setDiskGB(clamp(bp.storage || 60, 20, diskLimit));

    const tplGpuMode = bp.gpuMode || (bp.gpuEnabled ? 'shared' : 'none');
    if (tplGpuMode === 'shared' && sharedReadyGpus.length > 0) {
      setGpuMode('shared');
      setVramMinGb(Math.max(1, Math.round((bp.gpuVramMinMb ?? 2048) / 1024)));
      setVramMaxGb(Math.max(2, Math.round((bp.gpuVramMaxMb ?? 8192) / 1024)));
      setSelectedGpuPci(sharedReadyGpus[0].pciBus || '');
      setSelectedRenderNode(sharedReadyGpus[0].renderNode || null);
    } else if (tplGpuMode === 'vfio' && vfioReadyGpus[0]) {
      setGpuMode('vfio');
      setSelectedGpuPci(vfioReadyGpus[0].pciBus || '');
      setSelectedRenderNode(null);
    } else {
      setGpuMode('none');
      setSelectedGpuPci('');
      setSelectedRenderNode(null);
    }

    if (isBlueprintGoldenImage(bp)) {
      setSelectedAppIds([]);
    } else if (Array.isArray(bp.applications) && bp.applications.length > 0) {
      setSelectedAppIds(bp.applications.map((a) => a.applicationId));
    } else {
      setSelectedAppIds([]);
    }

    if (Array.isArray(bp.scripts) && bp.scripts.length > 0) {
      setSelectedScripts(
        bp.scripts.map((s) => ({
          scriptId: s.scriptId,
          inputValues: s.inputValues || {},
        })),
      );
    } else {
      setSelectedScripts([]);
    }
  };

  // Pre-select blueprint only if opened via Deploy Desktop (?blueprint=<id>); otherwise stay on default Clean OS Install (ISO)
  useEffect(() => {
    if (didInitBlueprint) return;
    if (templatesLoading?.fetch) return;
    if (initialBlueprintId) {
      const target = templates.find((t) => String(t.id) === String(initialBlueprintId));
      if (target) {
        applyBlueprint(target);
        setDidInitBlueprint(true);
        return;
      }
    }
    setDidInitBlueprint(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates, templatesLoading?.fetch, initialBlueprintId, didInitBlueprint]);

  // Notify parent (HostCapacityImpactPanel on full page) whenever hardware changes
  useEffect(() => {
    if (!onHardwareChange) return;
    const bp = sourceMode === 'blueprint' ? templates.find((t) => String(t.id) === String(selectedBpId)) : null;
    onHardwareChange({
      cores: cpuCores,
      ram: ramGB,
      storage: diskGB,
      label: bp ? bp.name : 'Custom hardware',
    });
  }, [cpuCores, ramGB, diskGB, sourceMode, selectedBpId, templates, onHardwareChange]);

  // Department quota query
  const { data: deptQuotaData } = useQuery(DEPARTMENT_QUOTA_OVERVIEW_Q, {
    variables: { departmentId: departmentId || '' },
    skip: !departmentId,
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'ignore',
  });
  const deptQuota = deptQuotaData?.departmentOverview || null;

  // Firewall rules & scripts queries for Step 4
  const { data: firewallData } = useGetDepartmentFirewallRulesQuery({
    variables: { departmentId: departmentId || '' },
    skip: !departmentId,
    errorPolicy: 'ignore',
  });
  const { data: deptScriptsData } = useDepartmentScriptsQuery({
    variables: { departmentId: departmentId || '' },
    skip: !departmentId,
    errorPolicy: 'ignore',
  });
  const { data: allScriptsData } = useScriptsQuery({ errorPolicy: 'ignore' });

  const checkPortEnabled = (port) => {
    const rules = firewallData?.getDepartmentFirewallRules?.rules;
    if (!rules) return true;
    return rules.some((rule) => {
      const isOutbound =
        rule.direction === RuleDirection.Out || rule.direction === RuleDirection.Inout;
      const isAccept = rule.action === RuleAction.Accept;
      const protocol = rule.protocol?.toLowerCase();
      const protocolMatches = !protocol || protocol === 'all' || protocol === 'tcp';
      let portMatches = false;
      if (rule.dstPortStart === null && rule.dstPortEnd === null) {
        portMatches = true;
      } else if (rule.dstPortStart !== null && rule.dstPortEnd !== null) {
        portMatches = rule.dstPortStart <= port && rule.dstPortEnd >= port;
      }
      return isOutbound && isAccept && protocolMatches && portMatches;
    });
  };
  const firewallBlocksApps =
    Boolean(firewallData?.getDepartmentFirewallRules?.rules) &&
    (!checkPortEnabled(443) || !checkPortEnabled(80));

  const isWindows = String(os || '').toUpperCase().startsWith('WIN');

  const compatibleApps = useMemo(() => {
    const q = appQuery.trim().toLowerCase();
    return (applications || [])
      .map((app) => ({
        id: app.id,
        name: app.name,
        category: inferAppCategory(app),
        iconUrl: app.icon && !app.icon.startsWith('<svg') ? app.icon : undefined,
        compatible: isOsCompatible(app.os, os),
      }))
      .filter((a) => a.compatible)
      .filter(
        (a) =>
          !q ||
          a.name.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [applications, os, appQuery]);

  const compatibleScripts = useMemo(() => {
    const map = new Map();
    (allScriptsData?.scripts || []).forEach((s) => {
      if (s.isSystem && !getTweakMeta(s).comingSoon) map.set(s.id, s);
    });
    (deptScriptsData?.departmentScripts || []).forEach((s) => {
      if (!getTweakMeta(s).comingSoon) map.set(s.id, s);
    });
    return Array.from(map.values()).filter((s) => scriptMatchesVmOs(s, os));
  }, [allScriptsData, deptScriptsData, os]);

  const quotaWarnings = useMemo(() => {
    if (!deptQuota) return [];
    const warnings = [];
    if (deptQuota.maxDesktops > 0 && deptQuota.totalDesktops + 1 > deptQuota.maxDesktops) {
      warnings.push(`Desktops: ${deptQuota.totalDesktops + 1} / max ${deptQuota.maxDesktops}`);
    }
    if (deptQuota.maxVcpus > 0 && deptQuota.allocatedVcpus + cpuCores > deptQuota.maxVcpus) {
      warnings.push(`vCPUs: ${deptQuota.allocatedVcpus + cpuCores} / max ${deptQuota.maxVcpus}`);
    }
    if (deptQuota.maxRamGB > 0 && deptQuota.allocatedRamGB + ramGB > deptQuota.maxRamGB) {
      warnings.push(`RAM: ${deptQuota.allocatedRamGB + ramGB} GB / max ${deptQuota.maxRamGB} GB`);
    }
    if (deptQuota.maxStorageGB > 0 && deptQuota.allocatedStorageGB + diskGB > deptQuota.maxStorageGB) {
      warnings.push(`Disk: ${deptQuota.allocatedStorageGB + diskGB} GB / max ${deptQuota.maxStorageGB} GB`);
    }
    if (
      gpuMode === 'shared' &&
      deptQuota.maxVramGB > 0 &&
      (deptQuota.reservedVramMaxGB || 0) + vramMaxGb > deptQuota.maxVramGB
    ) {
      warnings.push(
        `GPU VRAM: ${Math.round(((deptQuota.reservedVramMaxGB || 0) + vramMaxGb) * 10) / 10} GB / max ${deptQuota.maxVramGB} GB`,
      );
    }
    return warnings;
  }, [deptQuota, cpuCores, ramGB, diskGB, gpuMode, vramMaxGb]);

  // In ISO mode, automatically select the first OS whose ISO is available so
  // users are never stuck with a disabled default (e.g., WINDOWS11 when only Ubuntu is installed).
  useEffect(() => {
    if (sourceMode !== 'iso' || osLoading) return;
    if (!isOSAvailable(os)) {
      const firstAvailable = OS_CHOICES.find((choice) => isOSAvailable(choice.id));
      if (firstAvailable) {
        setOs(firstAvailable.id);
      }
    }
  }, [sourceMode, osLoading, os, isOSAvailable]);

  // Step validation
  const step0Valid =
    name.trim().length >= 3 &&
    Boolean(departmentId) &&
    (sourceMode === 'blueprint'
      ? Boolean(selectedBpId)
      : Boolean(os) && (osLoading || isOSAvailable(os)));

  const usernameValidation = useMemo(
    () => validateAutoinstallUsername(guestUsername, os),
    [guestUsername, os],
  );
  const showUsernameError = guestUsername.trim().length > 0 && !usernameValidation.valid;

  const passwordsMatch = guestPassword.length > 0 && guestPassword === confirmPassword;
  const step1Valid = usernameValidation.valid && passwordsMatch;

  const canProceedFromStep =
    step === 0 ? step0Valid : step === 1 ? step1Valid : true;

  const generatePassword = () => {
    const words = ['North', 'Cobalt', 'Atlas', 'Delta', 'Orion', 'Pulse'];
    const w = words[Math.floor(Math.random() * words.length)];
    const n = Math.floor(1000 + Math.random() * 9000);
    const generated = `${w}-${n}!`;
    setGuestPassword(generated);
    setConfirmPassword(generated);
    setShowPass(true);
  };

  const handleGpuModeChange = (nextMode) => {
    setGpuModeTouched(true);
    setGpuMode(nextMode);
    if (nextMode === 'shared') {
      const first = sharedReadyGpus[0];
      setSelectedGpuPci(first?.pciBus || '');
      setSelectedRenderNode(first?.renderNode || null);
      if (first) {
        const usableGb = Math.max(2, Math.floor((getGpuUsableVramMb(first) || 16384) / 1024));
        setVramMinGb((prev) => clamp(prev, 1, usableGb));
        setVramMaxGb((prev) => clamp(Math.max(prev, vramMinGb), 1, usableGb));
      }
    } else if (nextMode === 'vfio') {
      const first = vfioReadyGpus[0];
      setSelectedGpuPci(first?.pciBus || '');
      setSelectedRenderNode(null);
    } else {
      setSelectedGpuPci('');
      setSelectedRenderNode(null);
    }
  };

  const toggleApp = (appId) => {
    setSelectedAppIds((prev) =>
      prev.includes(appId) ? prev.filter((x) => x !== appId) : [...prev, appId],
    );
  };

  const toggleScript = (script) => {
    const exists = selectedScripts.some((s) => s.scriptId === script.id);
    if (exists) {
      setSelectedScripts((prev) => prev.filter((s) => s.scriptId !== script.id));
    } else {
      setSelectedScripts((prev) => [...prev, { scriptId: script.id, inputValues: {} }]);
      if (script.hasInputs) {
        setConfiguringScript(script);
        setScriptInputDraft({});
      }
    }
  };

  const saveScriptInputs = () => {
    if (!configuringScript) return;
    setSelectedScripts((prev) =>
      prev.map((s) =>
        s.scriptId === configuringScript.id ? { ...s, inputValues: scriptInputDraft } : s,
      ),
    );
    setConfiguringScript(null);
    setScriptInputDraft({});
  };

  const handleCreate = async () => {
    if (submitting || !step0Valid || !step1Valid) return;
    setSubmitting(true);

    try {
      const selectedBp =
        sourceMode === 'blueprint'
          ? templates.find((t) => String(t.id) === String(selectedBpId)) || null
          : null;

      // Use templateId when blueprint specs are unchanged so instant golden-image cloning is preserved.
      const hardwareMatchesBlueprint =
        selectedBp &&
        Number(selectedBp.cores) === Number(cpuCores) &&
        Number(selectedBp.ram) === Number(ramGB) &&
        Number(selectedBp.storage) === Number(diskGB);

      const effectiveGpuMode =
        gpuMode === 'vfio' && !selectedGpuPci ? 'none' : gpuMode;

      const effectiveApplications = isBlueprintGoldenImage(selectedBp)
        ? []
        : selectedAppIds.map((appId) => ({
            applicationId: appId,
            parameters: {},
          }));

      const machineData = {
        name: name.trim(),
        username: guestUsername.trim(),
        password: guestPassword,
        os: String(os || 'WINDOWS11').toUpperCase(),
        productKey: isWindows && licenseMode === 'key' ? windowsKey.trim() : '',
        pciBus: effectiveGpuMode === 'vfio' ? selectedGpuPci || null : null,
        gpuMode: effectiveGpuMode,
        gpuRenderNode: effectiveGpuMode === 'shared' ? selectedRenderNode || null : null,
        ...(effectiveGpuMode === 'shared'
          ? {
              gpuVramMinMb: Math.max(512, Math.round(vramMinGb * 1024)),
              gpuVramMaxMb: Math.max(
                Math.round(vramMinGb * 1024),
                Math.round(vramMaxGb * 1024),
              ),
            }
          : {}),
        departmentId: String(departmentId),
        applications: effectiveApplications,
        firstBootScripts: selectedScripts.map((s) => ({
          scriptId: s.scriptId,
          inputValues: s.inputValues || {},
        })),
      };

      if (hardwareMatchesBlueprint) {
        machineData.templateId = String(selectedBp.id);
      } else {
        machineData.templateId = null;
        machineData.customCores = clamp(cpuCores, 1, cpuLimit);
        machineData.customRam = clamp(ramGB, 2, memoryLimit);
        machineData.customStorage = clamp(diskGB, 20, diskLimit);
      }

      const created = await dispatch(createVm(machineData)).unwrap();

      // Assign owner if selected
      if (created?.id && ownerId && ownerId !== '__unassigned__') {
        try {
          await updateMachineUser({
            variables: {
              input: { id: created.id, userId: ownerId },
            },
          });
        } catch (ownerErr) {
          debug.warn('owner', 'Desktop created, but owner assignment failed', ownerErr);
          toast.warning('Desktop created, but owner could not be assigned automatically.');
        }
      }

      // Configure Autopilot Daily Backup schedule if enabled
      if (created?.id && autopilotBackup) {
        try {
          await createBackupSchedule({
            variables: {
              input: {
                vmId: created.id,
                type: BackupType.Full,
                cronExpression: '0 3 * * *',
                retentionCount: 7,
                enabled: true,
                label: 'Autopilot Daily Backup',
              },
            },
          });
        } catch (backupErr) {
          debug.warn('backup', 'Desktop created, but Autopilot backup schedule failed', backupErr);
        }
      }

      // Enable bounded Diagnostic Mode on first boot (non-blocking — never delays creation)
      if (created?.id && enableDebugOnFirstBoot) {
        const newMachineId = created.id;
        void fetch(
          `/api/diagnostics/vms/${encodeURIComponent(newMachineId)}/debug-mode`,
          {
            method: 'POST',
            credentials: 'include',
            headers: buildDiagnosticsAuthHeaders({
              'Content-Type': 'application/json',
              Accept: 'application/json',
            }),
            body: JSON.stringify({ enabled: true, ttlMinutes: 30 }),
          },
        )
          .then(async (res) => {
            if (!res.ok) {
              let serverMsg = '';
              try {
                const errBody = await res.json();
                serverMsg = errBody?.error || errBody?.message || '';
              } catch {
                // Ignore non-JSON body
              }
              throw new Error(serverMsg || `HTTP ${res.status}`);
            }
          })
          .catch((diagErr) => {
            debug.warn(
              'debug-mode',
              'Desktop created, but first-boot Diagnostic Mode could not be enabled',
              diagErr,
            );
            toast.warning('First-boot Diagnostic Mode not enabled', {
              description:
                diagErr?.message ||
                'Desktop was created normally. You can enable Bounded Debug Mode from its Diagnostics tab.',
            });
          });
      }

      dispatch(fetchVms());

      toast.success(`Desktop "${name.trim()}" created`, {
        description: joinDomain
          ? 'Provisioning started. Enroll into Active Directory from Logs & Domain once OS setup finishes.'
          : 'Provisioning has started in the background.',
      });

      if (onCreated) {
        onCreated(created);
      } else if (onClose) {
        onClose();
      } else if (created?.id) {
        const deptObj = departments.find((d) => String(d.id) === String(departmentId));
        if (deptObj?.name) {
          router.push(`/departments/${encodeURIComponent(deptObj.name)}/desktops/${created.id}`);
        } else {
          router.push('/desktops');
        }
      } else {
        router.push('/desktops');
      }
    } catch (error) {
      debug.error('create', 'Failed to create desktop', error);
      toast.error("Couldn't create desktop", {
        description: extractActionError(error, 'Failed to create desktop. Please check your settings and try again.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const deptObj = departments.find((d) => String(d.id) === String(departmentId));
  const deptName = deptObj?.name || 'Default';
  const ownerObj = users.find((u) => String(u.id) === String(ownerId));
  const ownerName = ownerObj
    ? `${ownerObj.firstName || ''} ${ownerObj.lastName || ''}`.trim() || ownerObj.email
    : 'Unassigned';

  const activeSharedGpu = sharedReadyGpus.find((g) => g.pciBus === selectedGpuPci) || sharedReadyGpus[0];
  const vramCeilingGb = activeSharedGpu
    ? Math.max(2, Math.floor((getGpuUsableVramMb(activeSharedGpu) || 24576) / 1024))
    : 24;

  const isLockedDepartmentValid =
    lockedDepartmentId != null &&
    departments.some((d) => String(d.id) === String(lockedDepartmentId));

  if (departmentsError && departments.length === 0) {
    return (
      <Alert
        tone="danger"
        title="Couldn't load departments"
        actions={
          <Button variant="secondary" size="sm" onClick={() => dispatch(fetchDepartments())}>
            Retry
          </Button>
        }
      >
        {String(departmentsError)}
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stepper Header */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            {!compact && (
              <h2 className="text-base font-bold text-fg m-0">Create New Desktop</h2>
            )}
            <p className="text-xs text-fg-muted mt-0.5 mb-0">
              Configure operating system, guest login credentials, exact compute resources, and pre-installed apps.
            </p>
          </div>
          <span className="font-mono text-xs text-fg-subtle shrink-0">
            Step {step + 1} / {STEPS.length}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const done = step > s.id;
            const current = step === s.id;
            const clickable =
              s.id <= step ||
              (s.id === step + 1 && canProceedFromStep) ||
              (step0Valid && step1Valid);
            return (
              <button
                key={s.id}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && setStep(s.id)}
                className="text-left group space-y-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    done ? 'bg-success' : current ? 'bg-accent' : 'bg-surface-3'
                  }`}
                />
                <div
                  className={`text-[11px] font-semibold truncate flex items-center gap-1 ${
                    current ? 'text-accent' : done ? 'text-fg' : 'text-fg-subtle'
                  }`}
                >
                  {done && <Check size={11} className="text-success shrink-0" />}
                  <span className="truncate">{s.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <div className="min-h-[340px]">
        {/* STEP 1: Source & OS */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="inline-flex rounded-md border border-border-default bg-surface-1 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setSourceMode('iso')}
                className={`px-3 py-1.5 rounded font-semibold transition-colors ${
                  sourceMode === 'iso'
                    ? 'bg-accent text-[rgb(var(--harbor-brand-fg))]'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                Clean OS Install (ISO)
              </button>
              <button
                type="button"
                onClick={() => setSourceMode('blueprint')}
                className={`px-3 py-1.5 rounded font-semibold transition-colors ${
                  sourceMode === 'blueprint'
                    ? 'bg-accent text-[rgb(var(--harbor-brand-fg))]'
                    : 'text-fg-muted hover:text-fg'
                }`}
              >
                From Blueprint (Fastest)
              </button>
            </div>

            {sourceMode === 'blueprint' ? (
              templates.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border-default bg-surface-1 p-6 text-center space-y-2">
                  <p className="text-xs font-semibold text-fg m-0">No blueprints available yet</p>
                  <p className="text-xs text-fg-muted m-0">
                    Switch to Clean OS Install (ISO) to configure your desktop from scratch.
                  </p>
                  <Button variant="secondary" size="sm" onClick={() => setSourceMode('iso')}>
                    Use Clean OS Install
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[210px] overflow-y-auto pr-1">
                  {templates.map((bp) => {
                    const active = String(selectedBpId) === String(bp.id);
                    return (
                      <button
                        key={bp.id}
                        type="button"
                        onClick={() => applyBlueprint(bp)}
                        className={`text-left rounded-lg border p-3.5 transition-all ${
                          active
                            ? 'border-accent bg-accent/10 shadow-sm'
                            : 'border-border-subtle bg-surface-1 hover:border-border-strong'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <OsIcon os={bp.osType || 'WINDOWS11'} size={22} />
                            <span className="text-sm font-bold text-fg truncate">{bp.name}</span>
                          </div>
                          {active && <CheckCircle2 size={16} className="text-accent shrink-0" />}
                        </div>
                        {bp.description ? (
                          <p className="text-xs text-fg-muted mt-1.5 line-clamp-2 mb-0">{bp.description}</p>
                        ) : null}
                        <div className="mt-2 font-mono text-[11px] text-fg-subtle">
                          {bp.cores} vCPU · {bp.ram} GB RAM · {bp.storage} GB Disk
                        </div>
                      </button>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {OS_CHOICES.map((choice) => {
                  const available = osLoading ? true : isOSAvailable(choice.id);
                  const disabled = !osLoading && !available;
                  const active = os === choice.id && !disabled;
                  if (disabled) {
                    return (
                      <div
                        key={choice.id}
                        aria-disabled="true"
                        className="text-left rounded-lg border border-border-subtle bg-surface-1 p-3.5 flex flex-col gap-2.5 opacity-75"
                      >
                        <div className="opacity-70">
                          <OsIcon os={choice.id} size={28} />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-fg">{choice.name}</div>
                          <div className="text-[11px] text-fg-muted">ISO required</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose?.();
                            router.push('/images?tab=isos');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline cursor-pointer self-start"
                        >
                          <Upload size={11} /> Upload ISO
                        </button>
                      </div>
                    );
                  }
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => setOs(choice.id)}
                      className={`text-left rounded-lg border p-3.5 flex flex-col gap-2.5 transition-all ${
                        active
                          ? 'border-accent bg-accent/10 shadow-sm'
                          : 'border-border-subtle bg-surface-1 hover:border-border-strong'
                      }`}
                    >
                      <OsIcon os={choice.id} size={28} />
                      <div>
                        <div className="text-xs font-bold text-fg">{choice.name}</div>
                        <div className="text-[11px] text-fg-muted">{choice.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label htmlFor="wizard-desktop-name" className="block text-xs font-semibold text-fg mb-1.5">
                  Desktop Name <span className="text-danger">*</span>
                </label>
                <input
                  id="wizard-desktop-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Studio-Workstation-02"
                  className="w-full h-10 rounded-md border border-border-default bg-surface-1 px-3 text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                />
                {name.length > 0 && name.trim().length < 3 && (
                  <p className="text-[11px] text-danger mt-1 mb-0">
                    Name must be at least 3 characters.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-fg mb-1.5">
                  Department <span className="text-danger">*</span>
                </label>
                <StudioSelect
                  value={departmentId}
                  onChange={setDepartmentId}
                  disabled={isLockedDepartmentValid || departmentsLoading}
                  placeholder={departmentsLoading ? 'Loading departments…' : 'Select department'}
                  ariaLabel="Select department"
                  options={departments.map((d) => ({
                    value: String(d.id),
                    label: d.name,
                    subtitle: d.ipSubnet || undefined,
                    icon: <Building2 size={14} />,
                  }))}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Owner, Credentials (Password + Confirm Validation) & License */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-fg mb-1.5">
                  <User size={13} className="text-accent" /> Infinibay Owner
                </label>
                <StudioSelect
                  value={ownerId}
                  searchable
                  ariaLabel="Select Infinibay owner"
                  onChange={(nextId) => {
                    setOwnerId(nextId);
                    if (!usernameTouched && nextId !== '__unassigned__') {
                      const u = users.find((x) => String(x.id) === String(nextId));
                      const suggested = (u?.firstName || u?.email?.split('@')[0] || '')
                        .toLowerCase()
                        .replace(/[^a-z0-9_-]/g, '');
                      if (suggested && validateAutoinstallUsername(suggested, os).valid) {
                        setGuestUsername(suggested);
                      }
                    }
                  }}
                  options={[
                    { value: '__unassigned__', label: 'Unassigned (Shared / Pool)', subtitle: 'Assign later anytime' },
                    ...users.map((u) => {
                      const label = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email;
                      return {
                        value: String(u.id),
                        label,
                        subtitle: u.email,
                        avatarName: label,
                        badge: u.role || undefined,
                      };
                    }),
                  ]}
                />
                <p className="text-[11px] text-fg-muted mt-1 mb-0">
                  Controls who sees this desktop in their /workspace.
                </p>
              </div>

              <div>
                <label htmlFor="wizard-guest-user" className="block text-xs font-semibold text-fg mb-1.5">
                  OS Login Username <span className="text-danger">*</span>
                </label>
                <input
                  id="wizard-guest-user"
                  value={guestUsername}
                  onChange={(e) => {
                    setUsernameTouched(true);
                    setGuestUsername(e.target.value);
                  }}
                  aria-invalid={showUsernameError || undefined}
                  aria-describedby={showUsernameError ? 'wizard-guest-user-error' : undefined}
                  placeholder="e.g. sofia"
                  className={`w-full h-10 rounded-md border bg-surface-1 px-3 font-mono text-sm text-fg placeholder:text-fg-subtle focus:outline-none ${
                    showUsernameError
                      ? 'border-danger focus:border-danger'
                      : 'border-border-default focus:border-accent'
                  }`}
                />
                {showUsernameError ? (
                  <div
                    id="wizard-guest-user-error"
                    role="alert"
                    className="flex items-start gap-1.5 text-[11px] text-danger font-medium mt-1"
                  >
                    <AlertCircle size={13} className="shrink-0 mt-0.5" />
                    <span>{usernameValidation.reason}</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-fg-muted mt-1 mb-0">
                    Created automatically during unattended OS setup.
                  </p>
                )}
              </div>
            </div>

            {/* Password + Confirm Password Side by Side */}
            <div className="rounded-lg border border-border-subtle bg-surface-1/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-fg">
                  Guest Login Password <span className="text-danger">*</span>
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="text-[11px] font-medium text-fg-muted hover:text-fg inline-flex items-center gap-1"
                  >
                    {showPass ? <EyeOff size={12} /> : <Eye size={12} />}
                    {showPass ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={generatePassword}
                    className="text-[11px] font-semibold text-accent hover:underline inline-flex items-center gap-1"
                  >
                    <RefreshCw size={11} /> Generate strong password
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="wizard-guest-password" className="block text-[11px] font-medium text-fg-muted mb-1">
                    Password
                  </label>
                  <input
                    id="wizard-guest-password"
                    type={showPass ? 'text' : 'password'}
                    value={guestPassword}
                    onChange={(e) => setGuestPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-sm text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label htmlFor="wizard-guest-confirm" className="block text-[11px] font-medium text-fg-muted mb-1">
                    Confirm Password
                  </label>
                  <input
                    id="wizard-guest-confirm"
                    type={showPass ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className={`w-full h-9 rounded-md border bg-surface-raised px-3 font-mono text-sm text-fg placeholder:text-fg-subtle focus:outline-none ${
                      confirmPassword.length > 0 && !passwordsMatch
                        ? 'border-danger focus:border-danger'
                        : 'border-border-default focus:border-accent'
                    }`}
                  />
                </div>
              </div>

              {confirmPassword.length > 0 && !passwordsMatch ? (
                <div role="alert" className="flex items-center gap-1.5 text-xs text-danger font-medium">
                  <AlertCircle size={13} /> Passwords do not match. Double-check to avoid getting locked out.
                </div>
              ) : passwordsMatch ? (
                <div className="flex items-center gap-1.5 text-xs text-success font-medium">
                  <CheckCircle2 size={13} /> Passwords match.
                </div>
              ) : null}
            </div>

            {/* Windows Activation & License */}
            {isWindows && (
              <div className="rounded-lg border border-border-default bg-surface-1 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-fg inline-flex items-center gap-1.5">
                    <KeyRound size={14} className="text-accent" /> Windows Activation &amp; License
                  </span>
                  <div className="inline-flex rounded border border-border-subtle bg-surface-2 p-0.5 text-[11px]">
                    {[
                      { id: 'kms', label: 'Volume / KMS' },
                      { id: 'key', label: 'Product Key' },
                      { id: 'skip', label: 'Activate Later' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setLicenseMode(m.id)}
                        className={`px-2 py-0.5 rounded font-medium transition-colors ${
                          licenseMode === m.id
                            ? 'bg-accent text-[rgb(var(--harbor-brand-fg))]'
                            : 'text-fg-muted hover:text-fg'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                {licenseMode === 'key' && (
                  <input
                    value={windowsKey}
                    onChange={(e) => setWindowsKey(e.target.value.toUpperCase())}
                    placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
                    aria-label="Windows product key"
                    className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-sm text-fg tracking-wider placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                  />
                )}
                {licenseMode === 'kms' && (
                  <p className="text-xs text-fg-muted m-0">
                    Uses your organization&apos;s configured Volume / KMS server automatically on first boot.
                  </p>
                )}
              </div>
            )}

            {/* Join Active Directory */}
            <div className="rounded-lg border border-border-subtle bg-surface-1 p-3.5 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-fg">Join Corporate Active Directory</div>
                <div className="text-[11px] text-fg-muted">
                  {adProviders[0]?.domain
                    ? `Enroll into ${adProviders[0].domain} after unattended setup completes.`
                    : 'Configure an Active Directory provider under Identity to auto-enroll desktops.'}
                </div>
              </div>
              <Switch
                checked={joinDomain}
                disabled={adProviders.length === 0}
                onChange={(v) => setJoinDomain(typeof v === 'boolean' ? v : !joinDomain)}
              />
            </div>
          </div>
        )}

        {/* STEP 3: Exact Numeric Hardware (GB only) & GPU */}
        {step === 2 && (
          <div className="space-y-4">
            {quotaWarnings.length > 0 && (
              <Alert
                tone="warning"
                icon={<AlertTriangle size={14} />}
                title="Department quota exceeded"
              >
                <span className="text-xs font-mono">{quotaWarnings.join(' · ')}</span>
              </Alert>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* vCPU */}
              <div className="rounded-lg border border-border-subtle bg-surface-1 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-fg flex items-center gap-1.5">
                    <Cpu size={14} className="text-accent" /> vCPU Cores
                  </span>
                  <span className="text-[11px] text-fg-subtle">1–{cpuLimit}</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={cpuLimit}
                    value={cpuCores}
                    onChange={(e) => setCpuCores(clamp(e.target.value, 1, cpuLimit))}
                    aria-label="Exact vCPU cores"
                    className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-sm font-bold text-fg focus:outline-none focus:border-accent"
                  />
                  <span className="text-xs font-mono text-fg-muted shrink-0">cores</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[2, 4, 8, 16].map((c) => (
                    <button
                      key={c}
                      type="button"
                      disabled={c > cpuLimit}
                      onClick={() => setCpuCores(c)}
                      className={`py-1 rounded border text-[11px] font-mono disabled:opacity-40 ${
                        cpuCores === c
                          ? 'border-accent bg-accent/15 text-accent font-bold'
                          : 'border-border-subtle text-fg-muted hover:text-fg'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              {/* RAM (GB only) */}
              <div className="rounded-lg border border-border-subtle bg-surface-1 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-fg flex items-center gap-1.5">
                    <MemoryStick size={14} className="text-accent" /> Memory (RAM)
                  </span>
                  <span className="text-[11px] text-fg-subtle">GB</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={2}
                    max={memoryLimit}
                    value={ramGB}
                    onChange={(e) => setRamGB(clamp(e.target.value, 2, memoryLimit))}
                    aria-label="Exact RAM in GB"
                    className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-sm font-bold text-fg focus:outline-none focus:border-accent"
                  />
                  <span className="text-xs font-mono text-fg-muted shrink-0">GB</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[8, 16, 32, 64].map((r) => (
                    <button
                      key={r}
                      type="button"
                      disabled={r > memoryLimit}
                      onClick={() => setRamGB(r)}
                      className={`py-1 rounded border text-[11px] font-mono disabled:opacity-40 ${
                        ramGB === r
                          ? 'border-accent bg-accent/15 text-accent font-bold'
                          : 'border-border-subtle text-fg-muted hover:text-fg'
                      }`}
                    >
                      {r}G
                    </button>
                  ))}
                </div>
              </div>

              {/* Disk (GB only) */}
              <div className="rounded-lg border border-border-subtle bg-surface-1 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-fg flex items-center gap-1.5">
                    <HardDrive size={14} className="text-accent" /> Disk Storage
                  </span>
                  <span className="text-[11px] text-fg-subtle">GB</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={20}
                    max={diskLimit}
                    value={diskGB}
                    onChange={(e) => setDiskGB(clamp(e.target.value, 20, diskLimit))}
                    aria-label="Exact Disk size in GB"
                    className="w-full h-9 rounded-md border border-border-default bg-surface-raised px-3 font-mono text-sm font-bold text-fg focus:outline-none focus:border-accent"
                  />
                  <span className="text-xs font-mono text-fg-muted shrink-0">GB</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[60, 120, 250, 500].map((d) => (
                    <button
                      key={d}
                      type="button"
                      disabled={d > diskLimit}
                      onClick={() => setDiskGB(d)}
                      className={`py-1 rounded border text-[11px] font-mono disabled:opacity-40 ${
                        diskGB === d
                          ? 'border-accent bg-accent/15 text-accent font-bold'
                          : 'border-border-subtle text-fg-muted hover:text-fg'
                      }`}
                    >
                      {d}G
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* GPU Acceleration */}
            <div className="rounded-lg border border-border-default bg-surface-1 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-fg inline-flex items-center gap-1.5">
                  <Zap size={14} className="text-accent" /> GPU Acceleration
                </span>
                <div className="inline-flex rounded border border-border-subtle bg-surface-2 p-0.5 text-xs">
                  {[
                    { id: 'shared', label: 'InfiniGPU Shared' },
                    { id: 'vfio', label: 'Dedicated GPU', disabled: vfioReadyGpus.length === 0 },
                    { id: 'none', label: 'None' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      disabled={m.disabled}
                      onClick={() => handleGpuModeChange(m.id)}
                      className={`px-2.5 py-1 rounded font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                        gpuMode === m.id
                          ? 'bg-accent text-[rgb(var(--harbor-brand-fg))]'
                          : 'text-fg-muted hover:text-fg'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {gpuMode === 'shared' && (
                <div className="space-y-3">
                  {sharedReadyGpus.length > 1 && (
                    <StudioSelect
                      size="sm"
                      ariaLabel="Select shared GPU render node"
                      value={selectedGpuPci || sharedReadyGpus[0]?.pciBus || ''}
                      onChange={(pci) => {
                        const hit = sharedReadyGpus.find((g) => g.pciBus === pci);
                        setSelectedGpuPci(pci);
                        setSelectedRenderNode(hit?.renderNode || null);
                      }}
                      options={sharedReadyGpus.map((g) => ({
                        value: g.pciBus,
                        label: g.model || g.pciBus,
                        subtitle: `${g.vendor || 'GPU'} · ${g.renderNode || g.pciBus}`,
                      }))}
                    />
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-fg-muted">Guaranteed VRAM floor</span>
                        <span className="font-mono font-bold text-fg">{vramMinGb} GB</span>
                      </div>
                      <input
                        type="range"
                        aria-label="Guaranteed VRAM floor"
                        min={1}
                        max={Math.min(16, vramCeilingGb)}
                        value={vramMinGb}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setVramMinGb(v);
                          if (vramMaxGb < v) setVramMaxGb(v);
                        }}
                        className="w-full studio-range"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-fg-muted">Elastic burst ceiling</span>
                        <span className="font-mono font-bold text-accent">{vramMaxGb} GB</span>
                      </div>
                      <input
                        type="range"
                        aria-label="Elastic VRAM burst ceiling"
                        min={1}
                        max={vramCeilingGb}
                        value={vramMaxGb}
                        onChange={(e) => setVramMaxGb(Math.max(vramMinGb, Number(e.target.value)))}
                        className="w-full studio-range"
                      />
                    </div>
                  </div>
                </div>
              )}

              {gpuMode === 'vfio' && vfioReadyGpus.length > 0 && (
                <StudioSelect
                  size="sm"
                  ariaLabel="Select dedicated VFIO GPU"
                  value={selectedGpuPci || vfioReadyGpus[0]?.pciBus || ''}
                  onChange={(pci) => setSelectedGpuPci(pci)}
                  options={vfioReadyGpus.map((g) => ({
                    value: g.pciBus,
                    label: g.model || g.pciBus,
                    subtitle: `${g.vendor || 'GPU'} · PCI ${g.pciBus}`,
                  }))}
                />
              )}

              {gpuMode === 'none' && (
                <p className="text-xs text-fg-muted m-0">
                  CPU-rendered display without hardware GPU acceleration. You can attach InfiniGPU later from Hardware &amp; GPU.
                </p>
              )}
            </div>
          </div>
        )}

        {/* STEP 4: Visual AppIcon Picker + Optional Startup Scripts + Autopilot Backup */}
        {step === 3 && (
          <div className="space-y-4">
            {firewallBlocksApps && (
              <Alert tone="warning" icon={<AlertTriangle size={14} />} title="Outbound HTTP/HTTPS blocked">
                <span className="text-xs">
                  Department firewall blocks ports 80/443 — pre-installed apps may fail to download until outbound web access is allowed.
                </span>
              </Alert>
            )}

            {/* Visual Mini App Store Grid */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-fg inline-flex items-center gap-1.5">
                  <Package size={14} className="text-accent" /> Pre-install Applications ({selectedAppIds.length} selected)
                </span>
                <div className="relative w-56">
                  <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-subtle" />
                  <input
                    value={appQuery}
                    onChange={(e) => setAppQuery(e.target.value)}
                    placeholder="Filter apps…"
                    className="w-full h-7 rounded-md border border-border-default bg-surface-1 pl-7 pr-2.5 text-xs text-fg placeholder:text-fg-subtle focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              {compatibleApps.length === 0 ? (
                <div className="rounded-lg border border-border-subtle bg-surface-1 p-5 text-center text-xs text-fg-muted">
                  No matching applications for this operating system.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[210px] overflow-y-auto pr-1">
                  {compatibleApps.map((app) => {
                    const checked = selectedAppIds.includes(app.id);
                    return (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => toggleApp(app.id)}
                        className={`text-left rounded-lg border p-2.5 flex items-center gap-2.5 transition-all ${
                          checked
                            ? 'border-accent bg-accent/10 shadow-sm'
                            : 'border-border-subtle bg-surface-1 hover:border-border-strong'
                        }`}
                      >
                        <AppIcon
                          appId={app.id}
                          name={app.name}
                          category={app.category}
                          iconUrl={app.iconUrl}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-fg truncate">{app.name}</div>
                          <div className="text-[10px] text-fg-muted truncate">{app.category}</div>
                        </div>
                        <span
                          className={`h-4 w-4 rounded-full border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'border-accent bg-accent text-[rgb(var(--harbor-brand-fg))]'
                              : 'border-border-default'
                          }`}
                        >
                          {checked && <Check size={10} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Collapsible Optional Startup Scripts */}
            <div className="rounded-lg border border-border-subtle bg-surface-1 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowStartupScripts((v) => !v)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs hover:bg-surface-2/60 transition-colors"
              >
                <span className="font-semibold text-fg inline-flex items-center gap-2">
                  <FileCode size={14} className="text-accent" />
                  Optional startup automation
                  {selectedScripts.length > 0 && (
                    <span className="rounded-full bg-accent/15 text-accent px-2 py-0.5 text-[10px] font-bold">
                      {selectedScripts.length} active
                    </span>
                  )}
                </span>
                <span className="text-fg-subtle">
                  {showStartupScripts ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                </span>
              </button>

              {showStartupScripts && (
                <div className="p-3 pt-2 border-t border-border-subtle grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[150px] overflow-y-auto">
                  {compatibleScripts.length === 0 ? (
                    <span className="text-xs text-fg-muted col-span-2">
                      No startup scripts available for this OS yet.
                    </span>
                  ) : (
                    compatibleScripts.map((sc) => {
                      const entry = selectedScripts.find((x) => x.scriptId === sc.id);
                      const checked = Boolean(entry);
                      const meta = getTweakMeta(sc);
                      return (
                        <div
                          key={sc.id}
                          className={`rounded-md border px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                            checked
                              ? 'border-accent bg-accent/10 text-fg font-semibold'
                              : 'border-border-subtle bg-surface-raised text-fg-muted hover:text-fg'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleScript(sc)}
                            className="flex-1 min-w-0 text-left truncate"
                          >
                            {meta.friendlyName || sc.name}
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {checked && sc.hasInputs && (
                              <button
                                type="button"
                                onClick={() => {
                                  setConfiguringScript(sc);
                                  setScriptInputDraft(entry?.inputValues || {});
                                }}
                                aria-label={`Configure ${sc.name}`}
                                className="p-1 rounded hover:bg-surface-2 text-fg-muted hover:text-fg"
                              >
                                <Settings2 size={12} />
                              </button>
                            )}
                            {checked && <Check size={13} className="text-accent shrink-0" />}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Autopilot Daily Backups */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-success/25 bg-success/10 p-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={16} className="text-success shrink-0" />
                <div>
                  <div className="text-xs font-bold text-fg">Enable Autopilot Daily Backups</div>
                  <div className="text-[11px] text-fg-muted">
                    Automatic nightly protection (7-day retention) with 1-click restore.
                  </div>
                </div>
              </div>
              <Switch
                checked={autopilotBackup}
                onChange={(v) => setAutopilotBackup(typeof v === 'boolean' ? v : !autopilotBackup)}
              />
            </div>
          </div>
        )}

        {/* STEP 5: Review & Create */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="rounded-lg border border-border-default bg-surface-1 p-5 space-y-4 text-xs">
              <div className="flex items-center gap-3 pb-3 border-b border-border-subtle">
                <OsIcon os={os} size={30} />
                <div>
                  <div className="text-base font-bold text-fg">{name.trim()}</div>
                  <div className="text-fg-muted">
                    {OS_CHOICES.find((o) => o.id === os)?.name || os} · {deptName}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-fg-subtle uppercase text-[10px] font-bold">Owner &amp; Guest Account</div>
                  <div className="text-fg font-medium mt-0.5">
                    {ownerName} · <span className="font-mono">{guestUsername}</span>
                  </div>
                </div>

                <div>
                  <div className="text-fg-subtle uppercase text-[10px] font-bold">Compute &amp; GPU</div>
                  <div className="font-mono text-fg mt-0.5">
                    {cpuCores} vCPU · {ramGB} GB RAM · {diskGB} GB Disk
                    {gpuMode === 'shared'
                      ? ` · ${vramMinGb}–${vramMaxGb} GB VRAM`
                      : gpuMode === 'vfio'
                        ? ' · Dedicated GPU'
                        : ''}
                  </div>
                </div>

                <div>
                  <div className="text-fg-subtle uppercase text-[10px] font-bold">Pre-installed Apps</div>
                  <div className="text-fg mt-1 flex flex-wrap items-center gap-1.5">
                    {selectedAppIds.length === 0 ? (
                      <span className="text-fg-muted">None selected</span>
                    ) : (
                      <>
                        {selectedAppIds.slice(0, 5).map((appId) => {
                          const app = (applications || []).find((a) => a.id === appId);
                          return (
                            <AppIcon
                              key={appId}
                              appId={appId}
                              name={app?.name}
                              category={app?.category}
                              size="sm"
                            />
                          );
                        })}
                        {selectedAppIds.length > 5 && (
                          <span className="inline-flex items-center text-[11px] text-fg-muted">
                            +{selectedAppIds.length - 5} more
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-fg-subtle uppercase text-[10px] font-bold">Licensing &amp; Backups</div>
                  <div className="text-fg mt-0.5">
                    {isWindows ? `Windows (${licenseMode.toUpperCase()})` : 'Open-source OS'} ·{' '}
                    {autopilotBackup ? 'Autopilot Backup On' : 'Manual backups'}
                  </div>
                </div>
              </div>
            </div>

            {/* Creation-time Bounded Diagnostic Mode */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border-default bg-surface-1 p-3.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <Bug size={16} className="text-accent shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-fg">
                    Enable Diagnostic Mode on first boot (30 min)
                  </div>
                  <div className="text-[11px] text-fg-muted mt-0.5">
                    Captures bounded Zero-PII traces across Hyperion, Helios, and InfiniGPU for 30 minutes after launch
                  </div>
                </div>
              </div>
              <Switch
                size="sm"
                checked={enableDebugOnFirstBoot}
                disabled={submitting}
                onChange={(e) =>
                  setEnableDebugOnFirstBoot(
                    typeof e === 'boolean' ? e : Boolean(e?.target?.checked),
                  )
                }
                aria-label="Enable Diagnostic Mode on first boot (30 min)"
              />
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex items-center justify-between pt-4 border-t border-border-subtle">
        <Button
          variant="secondary"
          size="sm"
          disabled={submitting}
          onClick={() => (onClose ? onClose() : router.push('/desktops'))}
        >
          Cancel
        </Button>

        <div className="flex items-center gap-2">
          {step > 0 && (
            <Button
              variant="secondary"
              size="sm"
              disabled={submitting}
              icon={<ArrowLeft size={13} />}
              onClick={() => setStep((s) => s - 1)}
            >
              Back
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button
              variant="primary"
              size="sm"
              disabled={!canProceedFromStep}
              iconRight={<ArrowRight size={13} />}
              onClick={() => setStep((s) => s + 1)}
            >
              Continue
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              loading={submitting}
              disabled={submitting || !step0Valid || !step1Valid}
              icon={<Rocket size={14} />}
              onClick={handleCreate}
            >
              Create Desktop
            </Button>
          )}
        </div>
      </div>

      {/* Script Input Parameters Modal */}
      <StudioModal
        open={Boolean(configuringScript)}
        onClose={() => setConfiguringScript(null)}
        title={configuringScript ? `Configure ${configuringScript.name}` : 'Configure Script'}
        description="Provide input parameters for this first-boot automation script."
        size="md"
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setConfiguringScript(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={saveScriptInputs}>
              Save Parameters
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {configuringScript?.parsedInputs?.map((input) => (
            <ScriptInputRenderer
              key={input.name}
              input={input}
              value={scriptInputDraft[input.name]}
              onChange={(val) =>
                setScriptInputDraft((prev) => ({
                  ...prev,
                  [input.name]: val,
                }))
              }
            />
          ))}
        </div>
      </StudioModal>
    </div>
  );
}

export default CreateDesktopWizard;
