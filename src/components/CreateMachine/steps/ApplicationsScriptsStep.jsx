'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Dialog,
  DialogBody,
  DialogButtons,
  DialogTitle,
  EmptyState,
  FormField,
  ResponsiveStack,
  Skeleton,
} from '@infinibay/harbor';
import { useWizardContext } from '../wizard/wizard';
import { useFormError } from '../wizard/form-error-provider';
import { fetchApplications } from '@/state/slices/applications';
import useEnsureData, { LOADING_STRATEGIES } from '@/hooks/useEnsureData';
import { createDebugger } from '@/utils/debug';
import {
  useGetDepartmentFirewallRulesQuery,
  useDepartmentScriptsQuery,
  useScriptsQuery,
  RuleAction,
  RuleDirection,
} from '@/gql/hooks';
import {
  getTweakMeta,
  scriptMatchesVmOs,
  TWEAK_PACKS,
  normalizeVmDistro,
} from '@/utils/tweakCatalog';
import {
  AlertTriangle,
  Briefcase,
  Check,
  ChevronDown,
  Code2,
  Eye,
  EyeOff,
  FileCode,
  Globe,
  MessageSquare,
  Package,
  Palette,
  Play,
  Search,
  Settings2,
  Shield,
  Wrench,
  X,
} from 'lucide-react';
import { ScriptInputRenderer } from '@/components/ScriptInput/ScriptInputRenderer';
import { createSanitizedSVGMarkup } from '@/utils/svg-sanitizer';

const debug = createDebugger('frontend:components:applications-scripts-step');

const INITIAL_VISIBLE_APPS = 18;

const CATEGORY_META = {
  Browsers: { icon: Globe, accent: 'bg-sky-500/15 text-sky-300 border-sky-400/25' },
  Communication: { icon: MessageSquare, accent: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25' },
  Development: { icon: Code2, accent: 'bg-violet-500/15 text-violet-300 border-violet-400/25' },
  Productivity: { icon: Briefcase, accent: 'bg-amber-500/15 text-amber-300 border-amber-400/25' },
  'Design & Media': { icon: Palette, accent: 'bg-pink-500/15 text-pink-300 border-pink-400/25' },
  Security: { icon: Shield, accent: 'bg-rose-500/15 text-rose-300 border-rose-400/25' },
  Utilities: { icon: Wrench, accent: 'bg-slate-500/15 text-slate-300 border-slate-400/25' },
};

const CATEGORY_RULES = [
  {
    category: 'Browsers',
    pattern: /\b(chrome|chromium|firefox|edge|brave|opera|vivaldi|tor browser|safari|arc|zen)\b/i,
  },
  {
    category: 'Communication',
    pattern: /\b(slack|zoom|teams|discord|whatsapp|telegram|signal|skype|thunderbird|element|mattermost|webex|meet)\b/i,
  },
  {
    category: 'Development',
    pattern: /\b(visual studio|vscode|vs code|git|github|gitlab|docker|podman|node|python|java|jdk|go\b|rust|jetbrains|intellij|pycharm|webstorm|datagrip|rider|postman|insomnia|dbeaver|sublime|neovim|vim|cursor|warp|putty|winscp|filezilla|cmake|terraform|kubectl|helm|wireshark|android studio|xcode)\b/i,
  },
  {
    category: 'Productivity',
    pattern: /\b(office|word|excel|powerpoint|libreoffice|onlyoffice|notion|obsidian|evernote|trello|asana|acrobat|pdf|foxit|notepad\+\+|onenote|calibre|todoist|anki)\b/i,
  },
  {
    category: 'Design & Media',
    pattern: /\b(blender|gimp|inkscape|figma|vlc|spotify|obs|audacity|krita|handbrake|davinci|photoshop|illustrator|premiere|ffmpeg|mpv|kdenlive|canva|steam|lutris)\b/i,
  },
  {
    category: 'Security',
    pattern: /\b(1password|bitwarden|keepass|lastpass|wireguard|openvpn|tailscale|nordvpn|proton|clamav|veracrypt|gpg|authy|yubico)\b/i,
  },
];

function inferAppCategory(app) {
  const raw = (app.category || '').trim();
  if (raw && raw.toLowerCase() !== 'other' && raw.toLowerCase() !== 'uncategorized') {
    return raw;
  }
  const haystack = `${app.name || ''} ${app.description || ''}`;
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(haystack)) {
      return rule.category;
    }
  }
  return 'Utilities';
}

function getInitials(name) {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'AP';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function AppAvatar({ app }) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = CATEGORY_META[app.category] || CATEGORY_META.Utilities;
  const FallbackIcon = meta.icon;

  if (app.icon && !imgFailed) {
    if (app.iconType === 'svg') {
      return (
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${meta.accent} [&>span>svg]:h-5 [&>span>svg]:w-5`}
        >
          <span dangerouslySetInnerHTML={createSanitizedSVGMarkup(app.icon)} />
        </div>
      );
    }
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={app.icon}
          alt=""
          width={22}
          height={22}
          className="h-5 w-5 object-contain"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold tracking-tight ${meta.accent}`}
      title={app.category}
    >
      {app.name ? getInitials(app.name) : <FallbackIcon size={16} />}
    </div>
  );
}

export function ApplicationsScriptsStep({ id }) {
  const { setValue, values } = useWizardContext();
  const { getError } = useFormError();
  const stepValues = values[id] || {};

  const departmentId = values.basicInfo?.departmentId;
  const [selectedScripts, setSelectedScripts] = useState(stepValues.scripts || []);

  useEffect(() => {
    setSelectedScripts(stepValues.scripts || []);
  }, [stepValues.scripts]);

  const [configureDialogOpen, setConfigureDialogOpen] = useState(false);
  const [currentScript, setCurrentScript] = useState(null);
  const [currentInputValues, setCurrentInputValues] = useState({});
  const [appSearch, setAppSearch] = useState('');
  const [appCategory, setAppCategory] = useState('all');
  const [hideIncompatible, setHideIncompatible] = useState(true);
  const [showAllApps, setShowAllApps] = useState(false);

  const {
    data: applications,
    isLoading: loading,
    error,
    hasData,
  } = useEnsureData('applications', fetchApplications, {
    strategy: LOADING_STRATEGIES.BACKGROUND,
    ttl: 5 * 60 * 1000,
  });

  const {
    data: firewallData,
    loading: firewallLoading,
    error: firewallError,
  } = useGetDepartmentFirewallRulesQuery({
    variables: { departmentId: departmentId || '' },
    skip: !departmentId,
  });

  const {
    data: scriptsData,
    loading: deptScriptsLoading,
    error: deptScriptsError,
    refetch: refetchDeptScripts,
  } = useDepartmentScriptsQuery({
    variables: { departmentId: departmentId || '' },
    skip: !departmentId,
  });

  const {
    data: allScriptsData,
    loading: allScriptsLoading,
    error: allScriptsError,
    refetch: refetchAllScripts,
  } = useScriptsQuery();

  const scriptsLoading = deptScriptsLoading || allScriptsLoading;
  const scriptsError = deptScriptsError || allScriptsError;
  const refetchScripts = () => {
    refetchDeptScripts();
    refetchAllScripts();
  };

  const selectedAppIds = stepValues.applications || [];
  const selectedOs = values.blueprint?.os;

  const osFamily = (os) => {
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
  };

  const isOsCompatible = (osList) => {
    if (!selectedOs) return true;
    if (!Array.isArray(osList) || osList.length === 0) return true;
    const targetExact = String(selectedOs).toUpperCase();
    const targetFamily = osFamily(selectedOs);
    return osList.some((o) => {
      const ov = String(o).toUpperCase();
      return ov === targetExact || osFamily(o) === targetFamily;
    });
  };

  const checkPortEnabled = (port) => {
    if (!firewallData?.getDepartmentFirewallRules?.rules) return false;
    return firewallData.getDepartmentFirewallRules.rules.some((rule) => {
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

  const hasHttpsEnabled = checkPortEnabled(443);
  const hasHttpEnabled = checkPortEnabled(80);
  const canInstallApps = hasHttpsEnabled && hasHttpEnabled;

  debug.info('ApplicationsStep state:', {
    applicationsCount: applications?.length || 0,
    selectedCount: selectedAppIds.length,
    loading,
    hasError: !!error,
    hasData,
    departmentId,
    canInstallApps,
  });

  const allApps = useMemo(
    () =>
      (applications || []).map((app) => {
        const os = Array.isArray(app.os) ? app.os : [];
        return {
          id: app.id,
          name: app.name,
          description: app.description || `Install ${app.name} on first boot`,
          category: inferAppCategory(app),
          os,
          compatible: isOsCompatible(os),
          icon: app.icon || null,
          iconType:
            app.iconType || (app.icon && app.icon.startsWith('<svg') ? 'svg' : 'image'),
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [applications, selectedOs],
  );

  const incompatibleCount = useMemo(
    () => allApps.filter((a) => !a.compatible).length,
    [allApps],
  );

  const visiblePool = useMemo(
    () => (hideIncompatible && selectedOs ? allApps.filter((a) => a.compatible) : allApps),
    [allApps, hideIncompatible, selectedOs],
  );

  const categoryTabs = useMemo(() => {
    const counts = visiblePool.reduce((acc, app) => {
      acc[app.category] = (acc[app.category] || 0) + 1;
      return acc;
    }, {});
    const tabs = [{ value: 'all', label: 'All', count: visiblePool.length }];
    if (selectedAppIds.length > 0) {
      tabs.push({ value: '__selected__', label: 'Selected', count: selectedAppIds.length });
    }
    const order = [
      'Browsers',
      'Communication',
      'Development',
      'Productivity',
      'Design & Media',
      'Security',
      'Utilities',
    ];
    Object.entries(counts)
      .sort(([a], [b]) => {
        const ia = order.indexOf(a);
        const ib = order.indexOf(b);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.localeCompare(b);
      })
      .forEach(([cat, count]) => tabs.push({ value: cat, label: cat, count }));
    return tabs;
  }, [visiblePool, selectedAppIds.length]);

  const filteredApps = useMemo(() => {
    const term = appSearch.trim().toLowerCase();
    return visiblePool
      .filter((app) => {
        if (appCategory === '__selected__') {
          if (!selectedAppIds.includes(app.id)) return false;
        } else if (appCategory !== 'all' && app.category !== appCategory) {
          return false;
        }
        if (!term) return true;
        return (
          app.name.toLowerCase().includes(term) ||
          app.category.toLowerCase().includes(term) ||
          (app.description && app.description.toLowerCase().includes(term))
        );
      })
      .sort((a, b) => {
        // Compatible first, then alphabetical
        if (a.compatible !== b.compatible) return a.compatible ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [visiblePool, appSearch, appCategory, selectedAppIds]);

  const displayedApps =
    showAllApps || appSearch.trim().length > 0 || appCategory !== 'all'
      ? filteredApps
      : filteredApps.slice(0, INITIAL_VISIBLE_APPS);
  const remainingCount = Math.max(0, filteredApps.length - displayedApps.length);

  const handleSelectionChange = (appId, isSelected) => {
    const currentApps = stepValues.applications || [];
    if (isSelected) {
      if (!currentApps.includes(appId)) {
        setValue(`${id}.applications`, [...currentApps, appId]);
      }
    } else {
      setValue(
        `${id}.applications`,
        currentApps.filter((existingId) => existingId !== appId),
      );
    }
  };

  const toggleApp = (app) => {
    if (!app.compatible) return;
    handleSelectionChange(app.id, !selectedAppIds.includes(app.id));
  };

  const handleAddScript = (script) => {
    if (!isOsCompatible(script.os)) return;
    const newScript = { scriptId: script.id, inputValues: {} };
    const updated = [...selectedScripts, newScript];
    setSelectedScripts(updated);
    setValue(`${id}.scripts`, updated);
    if (script.hasInputs) {
      handleConfigureScript(script);
    }
  };

  const handleRemoveScript = (scriptId) => {
    const updated = selectedScripts.filter((s) => s.scriptId !== scriptId);
    setSelectedScripts(updated);
    setValue(`${id}.scripts`, updated);
  };

  const handleConfigureScript = (script) => {
    setCurrentScript(script);
    const existing = selectedScripts.find((s) => s.scriptId === script.id);
    setCurrentInputValues(existing?.inputValues || {});
    setConfigureDialogOpen(true);
  };

  const handleSaveConfiguration = () => {
    const updated = selectedScripts.map((s) =>
      s.scriptId === currentScript.id ? { ...s, inputValues: currentInputValues } : s,
    );
    setSelectedScripts(updated);
    setValue(`${id}.scripts`, updated);
    setConfigureDialogOpen(false);
    setCurrentScript(null);
    setCurrentInputValues({});
  };

  const missingPortsMessage = !hasHttpsEnabled && !hasHttpEnabled
    ? 'Missing ports: 443 (HTTPS) and 80 (HTTP)'
    : !hasHttpsEnabled
      ? 'Missing port: 443 (HTTPS)'
      : !hasHttpEnabled
        ? 'Missing port: 80 (HTTP)'
        : null;

  const selectedApps = allApps.filter((app) => selectedAppIds.includes(app.id));

  return (
    <>
      <ResponsiveStack direction="col" gap={6}>
        {!firewallLoading && firewallError && departmentId && (
          <Alert
            tone="info"
            icon={<AlertTriangle size={14} />}
            title="Couldn't verify firewall rules"
          >
            We couldn&apos;t check the department&apos;s firewall configuration, so
            application-installation availability is unknown. Applications may fail to
            download if ports 443/80 are blocked.
          </Alert>
        )}

        {!firewallLoading && !firewallError && !canInstallApps && departmentId && (
          <Alert
            tone="warning"
            icon={<AlertTriangle size={14} />}
            title="Application installation not available"
          >
            <ResponsiveStack direction="col" gap={2}>
              <span>
                The selected department blocks outbound ports 443 (HTTPS) / 80 (HTTP),
                which are required to download applications automatically.
              </span>
              {missingPortsMessage && <Badge tone="warning">{missingPortsMessage}</Badge>}
            </ResponsiveStack>
          </Alert>
        )}

        <Card
          variant="default"
          spotlight={false}
          glow={false}
          title="Applications to install"
          description="Pick software to auto-install on first boot. Click any app to toggle."
          leadingIcon={<Package size={18} />}
          leadingIconTone="purple"
        >
          {loading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[...Array(6)].map((_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-3"
                >
                  <Skeleton width={36} height={36} />
                  <div className="flex-1 space-y-2">
                    <Skeleton width="55%" height={14} />
                    <Skeleton width="85%" height={12} />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <Alert tone="danger" title="Error loading applications">
              {error?.message || 'Failed to load available applications'}
            </Alert>
          ) : allApps.length === 0 ? (
            <EmptyState
              variant="dashed"
              icon={<Package />}
              title="No apps available"
              description="There are no applications available to install."
            />
          ) : (
            <div className="space-y-4">
              {/* Search + OS compatibility filter bar */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted"
                  />
                  <input
                    type="text"
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    placeholder={`Search ${visiblePool.length} applications by name or category…`}
                    className="w-full rounded-lg border border-white/10 bg-white/[0.03] py-2 pl-9 pr-8 text-sm text-fg placeholder:text-fg-muted focus:border-purple-400/60 focus:outline-none focus:ring-1 focus:ring-purple-400/30"
                  />
                  {appSearch && (
                    <button
                      type="button"
                      onClick={() => setAppSearch('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-fg-muted hover:bg-white/10 hover:text-fg"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {selectedOs && incompatibleCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setHideIncompatible((prev) => !prev)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium whitespace-nowrap transition ${
                      hideIncompatible
                        ? 'border-purple-400/35 bg-purple-500/15 text-purple-200'
                        : 'border-white/10 bg-white/[0.03] text-fg-muted hover:text-fg'
                    }`}
                  >
                    {hideIncompatible ? <EyeOff size={13} /> : <Eye size={13} />}
                    {hideIncompatible
                      ? `${selectedOs} only (${incompatibleCount} hidden)`
                      : `Showing all OSes`}
                  </button>
                )}
              </div>

              {/* Category filter pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {categoryTabs.map((tab) => {
                  const active = appCategory === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setAppCategory(tab.value)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap transition ${
                        active
                          ? 'border-purple-400/60 bg-purple-500/20 text-white shadow-sm'
                          : 'border-white/10 bg-white/[0.03] text-fg-muted hover:border-white/20 hover:text-fg'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                          active ? 'bg-purple-400/30 text-purple-100' : 'bg-white/10 text-fg-muted'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Selected summary tray */}
              {selectedApps.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-400/25 bg-purple-500/[0.07] px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-purple-200 mr-1">
                      <Check size={13} />
                      {selectedApps.length} selected:
                    </span>
                    {selectedApps.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onClick={() => handleSelectionChange(app.id, false)}
                        className="inline-flex items-center gap-1 rounded-full border border-purple-400/30 bg-purple-500/20 px-2.5 py-0.5 text-xs text-purple-100 hover:bg-purple-500/30 transition"
                        title={`Remove ${app.name}`}
                      >
                        <span>{app.name}</span>
                        <X size={11} />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setValue(`${id}.applications`, [])}
                    className="text-xs text-fg-muted hover:text-fg underline-offset-2 hover:underline shrink-0"
                  >
                    Clear all
                  </button>
                </div>
              )}

              {/* Compact 2-column application cards */}
              {displayedApps.length === 0 ? (
                <EmptyState
                  variant="inline"
                  icon={<Package size={14} />}
                  title="No applications match your filters"
                />
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {displayedApps.map((app) => {
                      const isSelected = selectedAppIds.includes(app.id);
                      return (
                        <button
                          key={app.id}
                          type="button"
                          disabled={!app.compatible}
                          onClick={() => toggleApp(app)}
                          className={`group relative flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                            !app.compatible
                              ? 'cursor-not-allowed border-white/5 bg-white/[0.01] opacity-45'
                              : isSelected
                                ? 'border-purple-400/70 bg-purple-500/[0.12] shadow-[0_0_0_1px_rgba(192,132,252,0.25)]'
                                : 'border-white/10 bg-white/[0.025] hover:border-white/25 hover:bg-white/[0.05]'
                          }`}
                        >
                          <AppAvatar app={app} />

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-medium text-fg">
                                {app.name}
                              </span>
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${
                                  isSelected
                                    ? 'border-purple-400 bg-purple-500 text-white'
                                    : 'border-white/20 bg-white/[0.03] text-transparent group-hover:border-white/40'
                                }`}
                              >
                                <Check size={12} strokeWidth={3} />
                              </span>
                            </div>

                            <p className="m-0 line-clamp-2 text-xs leading-relaxed text-fg-muted">
                              {app.description}
                            </p>

                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-fg-muted">
                                {app.category}
                              </span>
                              {app.os.map((os) => (
                                <span
                                  key={os}
                                  className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-fg-muted"
                                >
                                  {os}
                                </span>
                              ))}
                              {!app.compatible && (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                                  <AlertTriangle size={10} />
                                  Not for {selectedOs}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {remainingCount > 0 && (
                    <div className="flex justify-center pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={<ChevronDown size={14} />}
                        onClick={() => setShowAllApps(true)}
                      >
                        Show all {filteredApps.length} applications (+{remainingCount} more)
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </Card>

        <Card
          variant="default"
          spotlight={false}
          glow={false}
          title="Tweaks & scripts on first boot"
          description="Applied automatically once the OS finishes installing and Infinibay Agent connects — no manual login required."
          leadingIcon={<FileCode size={18} />}
          leadingIconTone="sky"
        >
          {(() => {
            const mergedMap = new Map();
            (allScriptsData?.scripts || []).forEach((s) => {
              if (s.isSystem && !getTweakMeta(s).comingSoon) mergedMap.set(s.id, s);
            });
            (scriptsData?.departmentScripts || []).forEach((s) => {
              if (!getTweakMeta(s).comingSoon) mergedMap.set(s.id, s);
            });
            const availableScripts = Array.from(mergedMap.values()).filter((s) =>
              scriptMatchesVmOs(s, selectedOs)
            );
            const distro = normalizeVmDistro(selectedOs);
            const recommendedPack = TWEAK_PACKS.find((p) => p.distro === distro);
            const packScripts = recommendedPack
              ? availableScripts.filter((s) => recommendedPack.keys.includes(getTweakMeta(s).key))
              : [];

            if (scriptsLoading) {
              return <EmptyState variant="inline" title="Loading tweaks & scripts…" />;
            }
            if (scriptsError) {
              return (
                <Alert
                  tone="danger"
                  title="Error loading scripts"
                  actions={
                    <Button size="sm" variant="secondary" onClick={() => refetchScripts()}>
                      Retry
                    </Button>
                  }
                >
                  {scriptsError.message || 'Failed to load first-boot scripts.'}
                </Alert>
              );
            }
            if (!availableScripts.length) {
              return (
                <EmptyState
                  variant="dashed"
                  icon={<FileCode />}
                  title="No tweaks available for this OS"
                  description="You can add custom scripts anytime from Tweaks & Scripts."
                />
              );
            }
            return (
              <div className="space-y-3">
                {recommendedPack && packScripts.length > 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/[0.07] px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-fg">
                        Recommended Pack: {recommendedPack.title}
                      </div>
                      <div className="text-[11px] text-fg-muted mt-0.5">
                        {recommendedPack.description}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => {
                        const existingIds = new Set(selectedScripts.map((x) => x.scriptId));
                        const next = [...selectedScripts];
                        packScripts.forEach((s) => {
                          if (!existingIds.has(s.id)) {
                            next.push({ scriptId: s.id, inputValues: {}, order: next.length });
                          }
                        });
                        setSelectedScripts(next);
                        setValue(id, { ...stepValues, scripts: next });
                      }}
                    >
                      Select pack ({packScripts.length})
                    </Button>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {availableScripts.map((script) => {
                    const meta = getTweakMeta(script);
                    const isSelected = selectedScripts.some((s) => s.scriptId === script.id);
                    const scriptCompatible = isOsCompatible(script.os);
                    return (
                      <div
                        key={script.id}
                        className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition ${
                          !scriptCompatible
                            ? 'border-white/5 bg-white/[0.01] opacity-45'
                            : isSelected
                              ? 'border-emerald-400/50 bg-emerald-500/[0.07]'
                              : 'border-white/10 bg-white/[0.025]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                              isSelected
                                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                                : 'border-sky-400/25 bg-sky-500/15 text-sky-300'
                            }`}
                          >
                            <FileCode size={16} />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="truncate text-sm font-medium text-fg">
                              {meta.friendlyName}
                            </div>
                            <p className="m-0 line-clamp-2 text-xs text-fg-muted">
                              {meta.summary}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {meta.badges.map((b) => (
                                <span
                                  key={b.label}
                                  className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-fg-muted"
                                >
                                  {b.label}
                                </span>
                              ))}
                              {script.hasInputs && (
                                <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                                  {script.inputCount} inputs
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1 border-t border-white/5">
                          {isSelected ? (
                            <>
                              {script.hasInputs && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  icon={<Settings2 size={13} />}
                                  onClick={() => handleConfigureScript(script)}
                                >
                                  Configure
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRemoveScript(script.id)}
                              >
                                Remove
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              variant="primary"
                              icon={<Play size={13} />}
                              disabled={!scriptCompatible}
                              onClick={() => handleAddScript(script)}
                            >
                              Add
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </Card>

        {getError('applications') && (
          <FormField error={getError('applications')}>
            <span />
          </FormField>
        )}
      </ResponsiveStack>

      <Dialog
        open={configureDialogOpen}
        onClose={() => setConfigureDialogOpen(false)}
        size="lg"
      >
        <DialogTitle>
          {currentScript ? `Configure Script: ${currentScript.name}` : 'Configure Script'}
        </DialogTitle>
        <DialogBody>
          {currentScript && (
            <ResponsiveStack direction="col" gap={4}>
              {currentScript.parsedInputs?.map((input) => (
                <ScriptInputRenderer
                  key={input.name}
                  input={input}
                  value={currentInputValues[input.name]}
                  onChange={(value) =>
                    setCurrentInputValues((prev) => ({
                      ...prev,
                      [input.name]: value,
                    }))
                  }
                />
              ))}
            </ResponsiveStack>
          )}
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="secondary" onClick={() => setConfigureDialogOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSaveConfiguration}>
            Save Configuration
          </Button>
        </DialogButtons>
      </Dialog>
    </>
  );
}
