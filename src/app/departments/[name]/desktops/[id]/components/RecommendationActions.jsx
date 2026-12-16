import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calendar,
  Cpu,
  ExternalLink,
  HardDrive,
  Info,
  List,
  Moon,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sliders,
  Trash2,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogButtons,
  ResponsiveStack,
  TextField,
  Tooltip,
} from '@infinibay/harbor';
import { toast } from '@/hooks/use-toast';
import {
  extractRecommendationMetadata,
  getRecommendationInfo,
  getRecommendationSubType,
} from '@/utils/recommendationTypeMapper';
import useResolveRecommendation from '@/hooks/useResolveRecommendation';
import RecommendationResolutionBadge from './RecommendationResolutionBadge';

const variantMap = {
  default: 'primary',
  destructive: 'destructive',
  secondary: 'secondary',
  ghost: 'ghost',
};

/**
 * Compact single-line row for the item-list dialog. Keeps each update/threat/port
 * to ~2 lines (primary + muted metadata) so a long list fits in a modest, scrollable
 * modal instead of a wall of large Cards. Badges carry the at-a-glance signals.
 */
function renderCompactListRow(item, index, type) {
  let primary;
  const secondary = [];
  const badges = [];

  if (type === 'DEFENDER_THREAT') {
    primary = item.name;
    badges.push(
      <Badge key="st" tone={item.status === 'Active' ? 'danger' : 'neutral'}>
        {item.status}
      </Badge>,
    );
    if (item.severity) secondary.push(`Severity: ${item.severity}`);
    if (item.detectionTime)
      secondary.push(`Detected ${new Date(item.detectionTime).toLocaleDateString()}`);
    if (item.path) secondary.push(item.path);
  } else if (type === 'PORT_BLOCKED') {
    primary = `Port ${item.port} (${item.protocol})`;
    if (item.processName)
      secondary.push(
        item.processId ? `${item.processName} (PID ${item.processId})` : item.processName,
      );
    if (item.ruleName) secondary.push(`Rule: ${item.ruleName}`);
    if (item.lastAttempt)
      secondary.push(`Last ${new Date(item.lastAttempt).toLocaleString()}`);
  } else if (type === 'APP_UPDATE_AVAILABLE') {
    primary = item.name;
    if (item.isSecurity) badges.push(<Badge key="sec" tone="danger">Security</Badge>);
    if (item.currentVersion && item.newVersion)
      secondary.push(`${item.currentVersion} → ${item.newVersion}`);
    if (item.size) secondary.push(item.size);
  } else if (type === 'UNUSED_APPLICATION') {
    primary = item.name || item.appName || String(item);
    if (item.sizeGB != null) secondary.push(`${item.sizeGB} GB`);
    else if (item.sizeMB != null) secondary.push(`${item.sizeMB} MB`);
    else if (item.size) secondary.push(item.size);
    if (item.daysUnused != null) secondary.push(`Unused ${item.daysUnused}d`);
    else if (item.lastUsed) secondary.push(`Last used ${new Date(item.lastUsed).toLocaleDateString()}`);
  } else if (type === 'HIGH_CPU_APP' || type === 'HIGH_RAM_APP') {
    primary = item.name || item.processName || 'Unknown process';
    if (item.pid != null) secondary.push(`PID ${item.pid}`);
    if (item.cpuPercent != null) badges.push(<Badge key="cpu" tone="warning">{item.cpuPercent}% CPU</Badge>);
    if (item.memoryMB != null) badges.push(<Badge key="ram" tone="info">{Math.round(item.memoryMB)} MB</Badge>);
  } else {
    primary = item.title || item.name;
    if (item.type)
      badges.push(
        <Badge key="ty" tone={item.type === 'Security' ? 'danger' : 'neutral'}>
          {item.type}
        </Badge>,
      );
    if (item.requiresReboot)
      badges.push(<Badge key="rb" tone="warning">Requires reboot</Badge>);
    if (item.kb) secondary.push(`KB ${item.kb}`);
    if (item.size) secondary.push(item.size);
  }

  return (
    <div
      key={index}
      className="flex items-start justify-between gap-3 rounded-[var(--harbor-target-radius)] border border-[color:var(--harbor-border-subtle)] px-3 py-2"
    >
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-fg">{primary}</div>
        {secondary.length > 0 ? (
          <div className="truncate text-xs text-fg-muted">{secondary.join(' · ')}</div>
        ) : null}
      </div>
      {badges.length > 0 ? (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
          {badges}
        </div>
      ) : null}
    </div>
  );
}

const RecommendationActions = ({ recommendation, vmStatus, vmSetupComplete, agentOnline, activeResolution = null }) => {
  const [showInfoDialog, setShowInfoDialog] = useState(false);
  const [showListDialog, setShowListDialog] = useState(false);
  const [listFilter, setListFilter] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [dialogContent, setDialogContent] = useState({
    title: '',
    description: '',
    items: [],
  });
  const [confirmAction, setConfirmAction] = useState(null);

  // Recommendations need a fully-ready VM (process running AND OS finished setup);
  // running an action against a still-installing VM would queue indefinitely.
  const vmReady = (vmStatus === 'running' && !!vmSetupComplete) || vmStatus === 'poweredOn';

  const info = getRecommendationInfo(recommendation.type, recommendation);
  const metadata = extractRecommendationMetadata(recommendation);
  const subType = getRecommendationSubType(recommendation);
  const effectiveType =
    subType && ['UNUSED_APPLICATION', 'IDLE_VM', 'GPU_VRAM_OPTIMIZATION'].includes(subType)
      ? subType
      : recommendation.type;
  // The hook exposes `isRunning` = a resolution is in progress (non-terminal).
  // Alias it to `isResolving` so it is never confused with the VM-readiness flag
  // above — mixing the two previously disabled every button whenever the VM was up.
  const { resolve, cancel, resolution, isStarting, isCancelling, isRunning: isResolving } =
    useResolveRecommendation(recommendation.id);

  // The click-time hook only knows about a resolution it started; after a refresh
  // its state is empty. `activeResolution` (from the server, via the parent) fills
  // that gap so a running action still disables its buttons and shows a badge.
  const effectiveResolution = resolution || activeResolution;
  const hasActiveResolution = Boolean(
    activeResolution || (resolution && isResolving),
  );

  const getActionConfig = (type, canRunAgentActions) => {
    const actions = [];
    switch (type) {
      case 'OS_UPDATE_AVAILABLE':
      case 'SYSTEM_UPDATE_AVAILABLE':
        if (metadata?.rebootDays >= 7) {
          actions.push({
            action: 'reboot',
            label: 'Reboot Now',
            variant: 'destructive',
            icon: AlertTriangle,
            disabled: !vmReady,
            disabledReason: 'Start the desktop to reboot.',
          });
        }
        actions.push({
          action: 'schedule_reboot',
          label: 'Schedule Reboot',
          variant: metadata?.rebootDays >= 7 ? 'secondary' : 'default',
          icon: Calendar,
          disabled: !vmReady,
          disabledReason: 'Start the desktop to schedule a reboot.',
        });
        actions.push({
          action: 'install_updates',
          label: 'Install Updates',
          variant: 'default',
          icon: RefreshCw,
          disabled: !canRunAgentActions,
        });
        actions.push({
          action: 'list',
          label: 'View Updates',
          variant: 'secondary',
          icon: List,
        });
        break;
      case 'APP_UPDATE_AVAILABLE':
        if (metadata?.securityUpdateCount > 0) {
          actions.push({
            action: 'install_security_updates',
            label: `Install Security Updates (${metadata.securityUpdateCount})`,
            variant: 'destructive',
            icon: Shield,
            disabled: !canRunAgentActions,
          });
        }
        actions.push({
          action: 'install_updates',
          label: 'Install All Updates',
          variant: 'default',
          icon: RefreshCw,
          disabled: !canRunAgentActions,
        });
        actions.push({
          action: 'list',
          label: `View All (${metadata?.totalUpdateCount || 0})`,
          variant: 'secondary',
          icon: List,
        });
        break;
      case 'DEFENDER_THREAT':
        actions.push({
          action: 'run_quick_scan',
          label: 'Run Quick Scan',
          variant: metadata?.activeThreats > 0 ? 'destructive' : 'default',
          icon: Shield,
          disabled: !canRunAgentActions,
        });
        actions.push({
          action: 'view_threats',
          label: 'View Threats',
          variant: 'secondary',
          icon: AlertTriangle,
        });
        break;
      case 'PORT_BLOCKED': {
        const firstPort = metadata?.blockedPorts?.[0];
        if (firstPort) {
          actions.push({
            action: 'firewall',
            label: `Configure Port ${firstPort.port}`,
            variant: 'default',
            icon: Settings,
          });
        }
        actions.push({
          action: 'firewall',
          label: 'View Firewall Rules',
          variant: 'secondary',
          icon: ExternalLink,
        });
        break;
      }
      case 'DEFENDER_DISABLED':
        actions.push({
          action: 'enable_defender',
          label: 'Enable Defender',
          variant: 'default',
          icon: Shield,
          disabled: !canRunAgentActions,
        });
        actions.push({
          label: 'View Details',
          icon: Info,
          variant: 'secondary',
          action: 'info',
        });
        break;
      case 'HIGH_CPU_APP':
      case 'HIGH_RAM_APP':
        actions.push({
          action: 'terminate_process',
          label: 'Terminate Process',
          variant: 'destructive',
          icon: XCircle,
          disabled: !canRunAgentActions,
        });
        actions.push({
          label: 'View Processes',
          icon: Activity,
          variant: 'secondary',
          action: 'processes',
        });
        break;
      case 'DISK_SPACE_LOW':
        actions.push({
          action: 'disk_cleanup',
          label: 'Run Disk Cleanup',
          variant: 'default',
          icon: HardDrive,
          disabled: !canRunAgentActions,
        });
        actions.push({
          label: 'View Details',
          icon: Info,
          variant: 'secondary',
          action: 'info',
        });
        break;
      case 'OVER_PROVISIONED':
      case 'UNDER_PROVISIONED':
        actions.push({
          action: 'balloon_ram',
          label: 'Balloon RAM (Live)',
          variant: 'default',
          icon: Zap,
          disabled: !vmReady,
          disabledReason: 'Start the desktop to balloon RAM live.',
        });
        actions.push({
          action: 'balloon_ram_permanent',
          label: 'Apply Permanent Resize',
          variant: 'secondary',
          icon: Sliders,
        });
        actions.push({
          label: 'View Details',
          icon: Info,
          variant: 'ghost',
          action: 'info',
        });
        break;
      case 'UNUSED_APPLICATION':
        actions.push({
          action: 'uninstall_unused_apps',
          label: 'Uninstall Unused Apps',
          variant: 'default',
          icon: Trash2,
          disabled: !canRunAgentActions,
        });
        actions.push(
          metadata?.unusedApps?.length > 0
            ? {
                action: 'list',
                label: `View Unused (${metadata.unusedApps.length})`,
                variant: 'secondary',
                icon: List,
              }
            : {
                action: 'info',
                label: 'View Details',
                variant: 'secondary',
                icon: Info,
              },
        );
        break;
      case 'IDLE_VM':
        actions.push({
          action: 'suspend_vm',
          label: 'Suspend VM',
          variant: 'default',
          icon: Moon,
          disabled: !vmReady,
          disabledReason: 'Desktop is not currently running.',
        });
        actions.push({
          label: 'View Details',
          icon: Info,
          variant: 'secondary',
          action: 'info',
        });
        break;
      case 'GPU_VRAM_OPTIMIZATION':
        actions.push({
          action: 'adjust_gpu_vram',
          label: 'Apply Optimal VRAM',
          variant: 'default',
          icon: Cpu,
        });
        actions.push({
          label: 'View Details',
          icon: Info,
          variant: 'secondary',
          action: 'info',
        });
        break;
      case 'FIREWALL_DISABLED':
      case 'ANTIVIRUS_OUTDATED':
      case 'TEMP_FILES_CLEANUP':
      case 'LOG_FILES_LARGE':
      case 'SLOW_DISK_PERFORMANCE':
      case 'SCHEDULED_RESTART':
      case 'BACKUP_RECOMMENDED':
      case 'MAINTENANCE_WINDOW':
      case 'DRIVER_UPDATE_AVAILABLE':
        actions.push({
          label: 'View Details',
          icon: Info,
          variant: 'default',
          action: 'info',
        });
        break;
      default:
        actions.push({
          label: 'More Information',
          icon: Info,
          variant: 'default',
          action: 'info',
        });
    }
    return { actions };
  };

  const getRecommendationItems = (type) => {
    if (!recommendation.data) return null;
    let data;
    try {
      data =
        typeof recommendation.data === 'string'
          ? JSON.parse(recommendation.data)
          : recommendation.data;
    } catch (error) {
      console.error('Failed to parse recommendation data:', error);
      return null;
    }
    switch (type) {
      case 'OS_UPDATE_AVAILABLE':
      case 'SYSTEM_UPDATE_AVAILABLE':
        if (Array.isArray(data.updates)) {
          return data.updates.map((update) => ({
            title: update.title || update.name,
            kb: update.kb || update.kbNumber,
            type:
              update.type ||
              (update.isSecurity
                ? 'Security'
                : update.isQuality
                  ? 'Quality'
                  : 'Update'),
            size: update.size || update.downloadSize,
            requiresReboot:
              update.requiresReboot !== undefined ? update.requiresReboot : true,
          }));
        }
        return null;
      case 'APP_UPDATE_AVAILABLE': {
        const apps = data.applications || data.apps || data.updates;
        if (Array.isArray(apps)) {
          return apps.map((app) => ({
            name: app.name || app.appName,
            currentVersion: app.currentVersion || app.version,
            newVersion: app.newVersion || app.availableVersion,
            size: app.size || app.downloadSize,
            isSecurity: app.isSecurity || app.securityUpdate || false,
          }));
        }
        return null;
      }
      case 'DEFENDER_THREAT':
        if (Array.isArray(data.threats)) {
          return data.threats.map((threat) => ({
            name: threat.name || threat.threatName,
            severity: threat.severity || threat.severityLevel || 'Unknown',
            status:
              threat.status || (threat.quarantined ? 'Quarantined' : 'Active'),
            detectionTime: threat.detectionTime || threat.detected || null,
            path: threat.path || threat.filePath,
          }));
        }
        return null;
      case 'PORT_BLOCKED':
        return metadata?.blockedPorts || null;
      case 'UNUSED_APPLICATION':
        return metadata?.unusedApps || null;
      case 'HIGH_CPU_APP':
      case 'HIGH_RAM_APP':
        return metadata?.processes?.length > 0 ? metadata.processes : null;
      default:
        return null;
    }
  };

  const handleAction = (actionType) => {
    switch (actionType) {
      case 'reboot':
        setConfirmAction({
          actionKey: 'reboot',
          params: { confirmed: true },
          title: 'Reboot desktop',
          description: `This desktop urgently requires a reboot (${metadata?.rebootDays} days pending). The reboot will apply ${metadata?.totalUpdates || 0} pending updates and may take 5–10 minutes. Do you want to continue?`,
          confirmLabel: 'Reboot Now',
          variant: 'destructive',
        });
        setShowConfirmDialog(true);
        break;
      case 'schedule_reboot': {
        // Default maintenance window: next occurrence of 02:00 local time.
        const nextWindow = new Date();
        nextWindow.setHours(2, 0, 0, 0);
        if (nextWindow <= new Date()) {
          nextWindow.setDate(nextWindow.getDate() + 1);
        }
        const scheduledAt = nextWindow.toISOString();
        setConfirmAction({
          actionKey: 'schedule_reboot',
          params: { scheduledAt, confirmed: true },
          title: 'Schedule Reboot',
          description: `Schedule a reboot for ${nextWindow.toLocaleString()} to apply ${metadata?.totalUpdates || 0} pending update(s). The desktop will be offline for approximately 5–10 minutes.`,
          confirmLabel: 'Schedule Reboot',
          variant: 'default',
        });
        setShowConfirmDialog(true);
        break;
      }
      case 'install_updates':
        setConfirmAction({
          actionKey: 'install_updates',
          params: { confirmed: true },
          title: 'Install System Updates',
          description: `${metadata?.totalUpdates || 0} updates will be installed (${metadata?.criticalCount || 0} critical, ${metadata?.securityCount || 0} security). This may require a reboot.`,
          confirmLabel: 'Install',
          variant: 'default',
        });
        setShowConfirmDialog(true);
        break;
      case 'install_security_updates':
        setConfirmAction({
          actionKey: 'install_security_updates',
          params: { confirmed: true, securityOnly: true },
          title: 'Install Security Updates',
          description: `${metadata?.securityUpdateCount} critical security updates will be installed. This will protect the desktop against known vulnerabilities.`,
          confirmLabel: 'Install Now',
          variant: 'destructive',
        });
        setShowConfirmDialog(true);
        break;
      case 'view_threats': {
        const items = getRecommendationItems('DEFENDER_THREAT');
        setDialogContent({
          title: 'Detected Threats',
          description:
            items && items.length > 0
              ? `${metadata?.threatCount || 0} threats detected (${metadata?.activeThreats || 0} active, ${metadata?.quarantinedThreats || 0} quarantined)`
              : `${metadata?.activeThreats || 0} active threats, ${metadata?.quarantinedThreats || 0} quarantined`,
          items: items || [],
          type: 'DEFENDER_THREAT',
        });
        setShowListDialog(true);
        break;
      }
      case 'run_quick_scan':
        setConfirmAction({
          actionKey: 'run_quick_scan',
          params: { confirmed: true },
          title: 'Run Windows Defender Quick Scan',
          description:
            'Windows Defender will run a quick scan to check for active threats and quarantine any detected malware.',
          confirmLabel: 'Run Quick Scan',
          variant: metadata?.activeThreats > 0 ? 'destructive' : 'default',
        });
        setShowConfirmDialog(true);
        break;
      case 'enable_defender':
        resolve('enable_defender').catch(() => {});
        break;
      case 'disk_cleanup':
        setConfirmAction({
          actionKey: 'disk_cleanup',
          params: { confirmed: true },
          title: 'Run Disk Cleanup',
          description: metadata?.reclaimableDiskGB
            ? `Clean up temporary files, caches, and recycle bin items to reclaim approximately ${metadata.reclaimableDiskGB} GB of disk space.`
            : 'Clean up temporary files, system caches, and recycle bin items to free disk space.',
          confirmLabel: 'Run Disk Cleanup',
          variant: 'default',
        });
        setShowConfirmDialog(true);
        break;
      case 'balloon_ram':
      case 'balloon_ram_permanent': {
        const applyPermanent = actionType === 'balloon_ram_permanent';
        const recommendedGB = metadata?.recommendedGB ?? metadata?.recommendedRAM ?? null;
        const currentGB = metadata?.currentGB ?? metadata?.allocatedGB ?? metadata?.currentRAM ?? null;
        const params = {
          ...(recommendedGB != null ? { targetGB: Number(recommendedGB) } : {}),
          ...(applyPermanent ? { applyPermanent: true } : {}),
          confirmed: true,
        };
        const rangeText =
          currentGB != null && recommendedGB != null
            ? `from ${currentGB} GB to ${recommendedGB} GB`
            : recommendedGB != null
              ? `to ${recommendedGB} GB`
              : 'to the recommended allocation';
        setConfirmAction({
          actionKey: 'balloon_ram',
          params,
          title: applyPermanent ? 'Apply Permanent RAM Resize' : 'Balloon RAM (Live)',
          description: applyPermanent
            ? `Adjust RAM ${rangeText} and persist the new allocation in the VM configuration.`
            : `Live-adjust RAM ${rangeText} via virtio-balloon without rebooting the desktop.`,
          confirmLabel: applyPermanent ? 'Apply Permanent Resize' : 'Balloon RAM',
          variant: 'default',
        });
        setShowConfirmDialog(true);
        break;
      }
      case 'terminate_process': {
        const topProcess = metadata?.topProcess;
        const procDesc = topProcess?.name
          ? `${topProcess.name}${topProcess.pid != null ? ` (PID ${topProcess.pid})` : ''}`
          : 'the top resource-consuming process';
        const params = {
          ...(topProcess?.pid != null ? { pid: Number(topProcess.pid) } : {}),
          ...(topProcess?.name ? { name: topProcess.name } : {}),
          confirmed: true,
        };
        setConfirmAction({
          actionKey: 'terminate_process',
          params,
          title: 'Terminate Process',
          description: `Force-stop ${procDesc} inside the desktop. Any unsaved work in that application will be lost.`,
          confirmLabel: 'Terminate Process',
          variant: 'destructive',
        });
        setShowConfirmDialog(true);
        break;
      }
      case 'uninstall_unused_apps': {
        const count = metadata?.unusedAppsCount || metadata?.unusedApps?.length || 0;
        const disk = metadata?.reclaimableDiskGB;
        setConfirmAction({
          actionKey: 'uninstall_unused_apps',
          params: { confirmed: true },
          title: 'Uninstall Unused Applications',
          description:
            count > 0
              ? `Uninstall ${count} unused application${count === 1 ? '' : 's'}${disk ? ` to reclaim approximately ${disk} GB` : ''}.`
              : 'Uninstall applications flagged as unused to reclaim disk space.',
          confirmLabel: 'Uninstall Unused Apps',
          variant: 'default',
        });
        setShowConfirmDialog(true);
        break;
      }
      case 'suspend_vm':
        setConfirmAction({
          actionKey: 'suspend_vm',
          params: { confirmed: true },
          title: 'Suspend Idle Desktop',
          description: metadata?.reclaimableRamGB
            ? `Suspend this idle desktop to immediately reclaim ${metadata.reclaimableRamGB} GB of host RAM while preserving the active session.`
            : 'Suspend this idle desktop to reclaim host RAM and CPU while preserving the active session.',
          confirmLabel: 'Suspend VM',
          variant: 'default',
        });
        setShowConfirmDialog(true);
        break;
      case 'adjust_gpu_vram': {
        const currentVram = metadata?.currentVramGB;
        const recVram = metadata?.recommendedVramGB;
        const params = {
          ...(metadata?.recommendedVramMB != null
            ? { targetVramMB: Number(metadata.recommendedVramMB) }
            : {}),
          confirmed: true,
        };
        setConfirmAction({
          actionKey: 'adjust_gpu_vram',
          params,
          title: 'Apply Optimal GPU VRAM',
          description:
            currentVram != null && recVram != null
              ? `Adjust elastic GPU VRAM reservation from ${currentVram} GB to ${recVram} GB to return unused VRAM to the shared GPU pool.`
              : 'Apply the recommended elastic GPU VRAM allocation for this desktop.',
          confirmLabel: 'Apply Optimal VRAM',
          variant: 'default',
        });
        setShowConfirmDialog(true);
        break;
      }
      case 'firewall':
        setDialogContent({
          title: 'Firewall Configuration',
          description:
            metadata?.blockedPorts?.length > 0
              ? `${metadata.blockedPorts.length} blocked port(s) detected`
              : 'View and configure firewall rules',
          guidanceSteps: [
            'Navigate to the "Firewall" tab of this desktop',
            'Review the rules that are blocking ports',
            metadata?.blockedPorts?.[0]
              ? `Configure an exception for port ${metadata.blockedPorts[0].port} (${metadata.blockedPorts[0].protocol})`
              : 'Configure the necessary exceptions',
            'Restart the desktop if necessary to apply changes',
          ],
          type: 'firewall',
        });
        setShowInfoDialog(true);
        break;
      case 'info': {
        const explanation =
          typeof info.userFriendlyExplanation === 'function'
            ? info.userFriendlyExplanation(recommendation)
            : info.userFriendlyExplanation;
        setDialogContent({
          title: `Information: ${info.label}`,
          description: explanation,
          technicalDetails: info.technicalDetails,
          actions: info.actions,
        });
        setShowInfoDialog(true);
        break;
      }
      case 'list': {
        const listItems = getRecommendationItems(effectiveType);
        setDialogContent({
          title: `Item List: ${info.label}`,
          description:
            listItems && listItems.length > 0
              ? `${listItems.length} items found`
              : 'No structured data available',
          items: listItems || [],
          type: effectiveType,
        });
        setListFilter('');
        setShowListDialog(true);
        break;
      }
      case 'processes': {
        const procItems = getRecommendationItems(effectiveType);
        if (procItems && procItems.length > 0) {
          setDialogContent({
            title: 'Top Processes',
            description: `${procItems.length} resource-intensive process${procItems.length === 1 ? '' : 'es'} detected`,
            items: procItems,
            type: effectiveType,
          });
          setListFilter('');
          setShowListDialog(true);
          break;
        }
        // Live per-process data isn't streamed to the console yet, so guide the
        // operator to inspect it inside the VM instead of showing fabricated rows.
        setDialogContent({
          title: 'Check running processes',
          description:
            'Live process data is not available from here yet — inspect it inside the desktop.',
          guidanceSteps: [
            'Connect to the desktop using the Connect button in the header.',
            'Open Task Manager (Ctrl+Shift+Esc) on Windows, or run top/htop on Linux.',
            'Sort by CPU or Memory to find the heaviest process.',
            'Close or restart the offending application if it is not needed.',
          ],
        });
        setShowInfoDialog(true);
        break;
      }
      default:
        toast({
          title: 'Not automated yet',
          description:
            "This action can't be run automatically yet. Use the recommendation details to complete it inside the desktop.",
          variant: 'info',
        });
    }
  };

  const handleConfirm = async () => {
    if (!confirmAction) return;
    setShowConfirmDialog(false);
    const { actionKey, params } = confirmAction;
    setConfirmAction(null);

    if (actionKey) {
      try {
        await resolve(actionKey, params || { confirmed: true });
      } catch {
        // toast already shown by the hook
      }
      return;
    }

    toast({
      title: 'Not automated yet',
      description:
        "This action can't be run automatically yet. Complete it inside the desktop.",
      variant: 'info',
    });
  };

  // Client-side filter for the item-list dialog so a long update list stays
  // navigable inside the (now height-capped, scrollable) modal.
  const filteredListItems = useMemo(() => {
    const items = dialogContent.items || [];
    const q = listFilter.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const haystack = [
        item.title, item.name, item.kb, item.type, item.size,
        item.currentVersion, item.newVersion, item.severity, item.status,
        item.path, item.processName, item.ruleName, item.port, item.protocol,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [dialogContent.items, listFilter]);

  const actionConfig = getActionConfig(effectiveType, vmReady && agentOnline);

  return (
    <>
      <ResponsiveStack direction="col" gap={2}>
        <ResponsiveStack direction="row" gap={2} align="center" wrap>
          {actionConfig.actions.map((action, index) => {
            const IconComp = action.icon;
            const busy = isStarting || isResolving || hasActiveResolution;
            const isDisabled = action.comingSoon || action.disabled || busy;
            // Distinguish WHY a plainly-disabled action is unavailable.
            const disabledReason =
              action.disabledReason ||
              (!vmReady
                ? 'Start the desktop to run this action.'
                : 'Agent offline — waiting for connection.');
            const btn = (
              <Button
                key={index}
                size="sm"
                variant={variantMap[action.variant] || 'primary'}
                disabled={isDisabled}
                icon={IconComp ? <IconComp size={12} /> : undefined}
                onClick={
                  isDisabled ? undefined : () => handleAction(action.action)
                }
              >
                {action.label}
              </Button>
            );
            return action.comingSoon ? (
              <Tooltip key={index} content="Coming soon">
                <span>{btn}</span>
              </Tooltip>
            ) : action.disabled ? (
              <Tooltip key={index} content={disabledReason}>
                <span>{btn}</span>
              </Tooltip>
            ) : (
              btn
            );
          })}
        </ResponsiveStack>
        {effectiveResolution ? (
          <ResponsiveStack direction="row" gap={2} align="center" wrap>
            <RecommendationResolutionBadge resolution={effectiveResolution} />
            {hasActiveResolution ? (
              <Button
                size="sm"
                variant="ghost"
                icon={<XCircle size={12} />}
                disabled={isCancelling}
                loading={isCancelling}
                onClick={() => cancel(effectiveResolution.id)}
              >
                Cancel
              </Button>
            ) : null}
          </ResponsiveStack>
        ) : null}
      </ResponsiveStack>

      <Dialog
        open={showConfirmDialog}
        onClose={() => {
          setShowConfirmDialog(false);
          setConfirmAction(null);
        }}
        size="md"
      >
        <DialogTitle>{confirmAction?.title}</DialogTitle>
        <DialogDescription>{confirmAction?.description}</DialogDescription>
        <DialogButtons align="end">
          <Button
            variant="secondary"
            onClick={() => {
              setShowConfirmDialog(false);
              setConfirmAction(null);
            }}
          >
            Cancel
          </Button>
          <Button
            variant={
              confirmAction?.variant === 'destructive' ? 'destructive' : 'primary'
            }
            onClick={handleConfirm}
          >
            {confirmAction?.confirmLabel || 'Confirm'}
          </Button>
        </DialogButtons>
      </Dialog>

      <Dialog
        open={showInfoDialog}
        onClose={() => setShowInfoDialog(false)}
        size="lg"
      >
        <DialogTitle>{dialogContent.title}</DialogTitle>
        <DialogDescription>{dialogContent.description}</DialogDescription>
        <DialogBody>
        <ResponsiveStack direction="col" gap={4}>
          {dialogContent.guidanceSteps ? (
            <Alert tone="info" icon={<Info size={14} />} title="Steps to follow">
              <ResponsiveStack direction="col" gap={1}>
                {dialogContent.guidanceSteps.map((step, index) => (
                  <span key={index}>{index + 1}. {step}</span>
                ))}
              </ResponsiveStack>
            </Alert>
          ) : null}
          {dialogContent.technicalDetails ? (
            <Card
              variant="default"
              spotlight={false}
              glow={false}
              title="Technical information"
            >
              <span>{dialogContent.technicalDetails}</span>
            </Card>
          ) : null}
          {dialogContent.actions && dialogContent.actions.length > 0 ? (
            <Alert
              tone="info"
              icon={<Info size={14} />}
              title="Recommended actions"
            >
              <ResponsiveStack direction="col" gap={1}>
                {dialogContent.actions.map((action, index) => (
                  <span key={index}>• {action}</span>
                ))}
              </ResponsiveStack>
            </Alert>
          ) : null}
        </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="primary" onClick={() => setShowInfoDialog(false)}>
            Close
          </Button>
        </DialogButtons>
      </Dialog>

      <Dialog
        open={showListDialog}
        onClose={() => setShowListDialog(false)}
        size="md"
      >
        <DialogTitle>{dialogContent.title}</DialogTitle>
        <DialogDescription>{dialogContent.description}</DialogDescription>
        {/* Filter row lives OUTSIDE DialogBody so it stays pinned while the list
            scrolls. Only shown once the list is long enough to warrant it. */}
        {(dialogContent.items?.length || 0) > 8 ? (
          <div className="px-[calc(var(--harbor-target-panel-padding)+4px)] pt-2">
            <TextField
              value={listFilter}
              onChange={(e) => setListFilter(e.target.value)}
              placeholder="Filter…"
              icon={<Search size={14} />}
            />
            <p className="mt-1 text-xs text-fg-muted">
              Showing {filteredListItems.length} of {dialogContent.items.length}
            </p>
          </div>
        ) : null}
        <DialogBody>
        <ResponsiveStack direction="col" gap={2}>
          {dialogContent.items && dialogContent.items.length > 0 ? (
            filteredListItems.length > 0 ? (
              filteredListItems.map((item, index) =>
                renderCompactListRow(item, index, dialogContent.type),
              )
            ) : (
              <Alert tone="info" title="No matches">
                No items match “{listFilter}”.
              </Alert>
            )
          ) : (
            <Alert tone="info" title="No structured data available">
              Detailed data will appear when available.
            </Alert>
          )}
        </ResponsiveStack>
        </DialogBody>
        <DialogButtons align="end">
          <Button variant="primary" onClick={() => setShowListDialog(false)}>
            Close
          </Button>
        </DialogButtons>
      </Dialog>
    </>
  );
};

export default RecommendationActions;
