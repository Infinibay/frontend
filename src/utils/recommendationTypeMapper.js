/**
 * Recommendation type mapper utility
 * Converts backend RecommendationType enum values to user-friendly display information
 */

import {
  Shield,
  Zap,
  AlertTriangle,
  HardDrive,
  Download,
  Settings,
  Info,
  Clock,
  Trash2,
  Moon,
  Cpu,
} from 'lucide-react';

// Priority levels
export const PRIORITY_LEVELS = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low'
};

// Categories
export const CATEGORIES = {
  SECURITY: 'security',
  PERFORMANCE: 'performance',
  MAINTENANCE: 'maintenance',
  STORAGE: 'storage',
  UPDATES: 'updates',
  GENERAL: 'general'
};

// Urgency badge configuration.
// `tone` maps directly to a Harbor Badge tone; consumers should pass it to
// <Badge tone={...}> rather than hand-building filled backgrounds. We deliberately
// do NOT ship `bg-*`/`text-white` class strings here: --harbor-warning (amber-400)
// and --harbor-info (sky-400) are light in both themes, so white-on-warning/info
// would be ~1.6-2:1 contrast (illegible).
export const URGENCY_BADGES = {
  IMMEDIATE: {
    text: 'URGENT',
    tone: 'danger',
    icon: AlertTriangle,
    animate: true
  },
  URGENT: {
    text: 'HIGH PRIORITY',
    tone: 'warning',
    icon: AlertTriangle,
    animate: false
  },
  SOON: {
    text: 'ATTENTION REQUIRED',
    tone: 'warning',
    icon: Clock,
    animate: false
  },
  NORMAL: {
    text: 'NORMAL',
    tone: 'info',
    icon: Info,
    animate: false
  }
};

// Recommendation type mappings - aligned with backend schema
export const RECOMMENDATION_MAPPINGS = {
  // Security recommendations
  DEFENDER_DISABLED: {
    label: 'Windows Defender Disabled',
    description: 'Windows Defender is disabled, leaving your VM vulnerable to security threats.',
    detailedDescription: 'Windows Defender is your first line of defense against malware and security threats. When disabled, your VM is exposed to viruses, ransomware, and other threats.',
    priority: PRIORITY_LEVELS.CRITICAL,
    category: CATEGORIES.SECURITY,
    icon: Shield,
    color: 'text-danger',
    bgColor: 'bg-danger/10',
    borderColor: 'border-danger/30',
    actions: ['Enable Windows Defender', 'Configure real-time protection'],
    userFriendlyExplanation: 'Your antivirus is turned off. This is dangerous because viruses can enter your computer. You should enable it immediately.',
    technicalDetails: 'Windows Defender provides real-time protection against malware, spyware, and other security threats.'
  },

  DEFENDER_THREAT: {
    label: 'Defender Threats Detected',
    description: 'Windows Defender has detected active threats or quarantined items.',
    detailedDescription: 'Security threats have been detected that require immediate attention to maintain system security.',
    priority: PRIORITY_LEVELS.CRITICAL,
    category: CATEGORIES.SECURITY,
    icon: Shield,
    color: 'text-danger',
    bgColor: 'bg-danger/10',
    borderColor: 'border-danger/30',
    actions: ['Review detected threats', 'Run full scan', 'Clean quarantined items'],
    userFriendlyExplanation: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      if (metadata?.threatCount > 0) {
        return `Your antivirus found ${metadata.threatCount} threat(s) on your computer. You should review and clean them immediately.`;
      }
      return 'Your antivirus found viruses or threats on your computer. You should review and clean them immediately.';
    },
    technicalDetails: 'Windows Defender has detected malware, spyware, or other threats that are active or quarantined.'
  },

  // Performance recommendations
  HIGH_CPU_APP: {
    label: 'High CPU Applications',
    description: 'Specific applications are consuming excessive CPU resources.',
    detailedDescription: 'Some applications are using more CPU than normal, which may slow down the system.',
    priority: PRIORITY_LEVELS.HIGH,
    category: CATEGORIES.PERFORMANCE,
    icon: Zap,
    color: 'text-warning',
    bgColor: 'bg-warning/10',
    borderColor: 'border-warning/30',
    actions: ['Identify problematic applications', 'Close unnecessary applications', 'Restart specific applications'],
    userFriendlyExplanation: 'Some programs are using too much of your computer\'s processing power. You should close the ones you don\'t need.',
    technicalDetails: 'Specific applications are consuming CPU resources above normal thresholds.'
  },

  HIGH_RAM_APP: {
    label: 'High Memory Applications',
    description: 'Specific applications are consuming excessive memory resources.',
    detailedDescription: 'Some applications are using more RAM than normal, affecting system performance.',
    priority: PRIORITY_LEVELS.HIGH,
    category: CATEGORIES.PERFORMANCE,
    icon: Zap,
    color: 'text-warning',
    bgColor: 'bg-warning/10',
    borderColor: 'border-warning/30',
    actions: ['Identify memory-consuming applications', 'Close unnecessary applications', 'Restart specific applications'],
    userFriendlyExplanation: 'Some programs are using too much of your computer\'s memory. You should close the ones you don\'t need.',
    technicalDetails: 'Specific applications are consuming memory resources above normal thresholds.'
  },

  // Storage recommendations
  DISK_SPACE_LOW: {
    label: 'Low Disk Space',
    description: 'There is little free space left on the disk, which may affect performance.',
    detailedDescription: 'When free space is less than 10%, the system may become unstable and slow.',
    priority: PRIORITY_LEVELS.CRITICAL,
    category: CATEGORIES.STORAGE,
    icon: HardDrive,
    color: 'text-danger',
    bgColor: 'bg-danger/10',
    borderColor: 'border-danger/30',
    actions: ['Delete unnecessary files', 'Clean temporary files', 'Move files to external storage'],
    userFriendlyExplanation: 'Your hard drive is almost full. This can cause problems. You should delete files you don\'t need.',
    technicalDetails: 'It is recommended to maintain at least 15% free space for optimal performance.'
  },

  // Update recommendations
  APP_UPDATE_AVAILABLE: {
    label: 'Application Updates Available',
    description: 'Updates are available for some installed applications.',
    detailedDescription: 'Application updates include security improvements, bug fixes, and new features.',
    priority: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      return metadata?.securityUpdateCount > 0 ? PRIORITY_LEVELS.HIGH : PRIORITY_LEVELS.MEDIUM;
    },
    category: CATEGORIES.UPDATES,
    icon: Download,
    color: 'text-info',
    bgColor: 'bg-info/10',
    borderColor: 'border-info/30',
    actions: ['Review available updates', 'Install security updates', 'Schedule automatic updates'],
    userFriendlyExplanation: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      if (metadata?.securityUpdateCount > 0) {
        return `You have ${metadata.securityUpdateCount} important security update(s). It\'s like updating apps on your phone - improves security and functionality.`;
      }
      return 'Some of your programs have new versions available. It\'s like updating apps on your phone - improves security and functionality.';
    },
    technicalDetails: 'Application updates include critical security patches and functionality improvements.'
  },

  OS_UPDATE_AVAILABLE: {
    label: 'System Updates Available',
    description: 'Critical or security updates are available.',
    detailedDescription: 'System updates include critical security patches and stability improvements that are essential for security.',
    priority: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      return metadata?.rebootDays >= 7 ? PRIORITY_LEVELS.CRITICAL : PRIORITY_LEVELS.HIGH;
    },
    category: CATEGORIES.UPDATES,
    icon: Download,
    color: 'text-warning',
    bgColor: 'bg-warning/10',
    borderColor: 'border-warning/30',
    actions: ['Install system updates', 'Schedule reboot', 'Review automatic updates'],
    userFriendlyExplanation: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      if (metadata?.rebootDays >= 7) {
        return `URGENT - Your system has been waiting ${metadata.rebootDays} days for a reboot. Important updates are pending. Like getting vaccinated - it protects your computer from new problems. You should install them and reboot immediately.`;
      } else if (metadata?.rebootDays >= 3) {
        return `Your system has been waiting ${metadata.rebootDays} days for a reboot. Important updates are pending. You should install them and reboot soon.`;
      }
      return 'Important system updates are pending. Like getting vaccinated - it protects your computer from new problems. You should install them.';
    },
    technicalDetails: 'System updates include critical security patches that protect against known vulnerabilities.'
  },

  // Resource optimization recommendations
  OVER_PROVISIONED: {
    label: 'Over-Provisioned VM',
    description: 'VM resources (CPU/RAM) are consistently under-utilized.',
    detailedDescription: 'Your VM has more resources assigned than it actually needs, which can be optimized.',
    priority: PRIORITY_LEVELS.MEDIUM,
    category: CATEGORIES.PERFORMANCE,
    icon: Settings,
    color: 'text-info',
    bgColor: 'bg-info/10',
    borderColor: 'border-info/30',
    actions: ['Balloon RAM live', 'Apply permanent resize', 'Review resource usage'],
    userFriendlyExplanation: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      const parts = [];
      if (metadata?.allocatedGB != null && metadata?.recommendedGB != null && metadata.allocatedGB > metadata.recommendedGB) {
        parts.push(`RAM can be reduced from ${metadata.allocatedGB} GB to ${metadata.recommendedGB} GB`);
      }
      if (metadata?.allocatedCores != null && metadata?.recommendedCores != null && metadata.allocatedCores > metadata.recommendedCores) {
        parts.push(`CPU can be reduced from ${metadata.allocatedCores} to ${metadata.recommendedCores} vCPUs`);
      }
      if (parts.length > 0) {
        return `Your virtual machine has more resources than it needs: ${parts.join(' and ')}.`;
      }
      return 'Your virtual machine has more power than it needs. You can optimize it to save resources.';
    },
    technicalDetails: 'Assigned resources consistently exceed actual usage over extended periods.'
  },

  UNDER_PROVISIONED: {
    label: 'Under-Provisioned VM',
    description: 'VM resources are consistently over-utilized, affecting performance.',
    detailedDescription: 'Your VM needs more resources to function optimally due to consistently high usage.',
    priority: PRIORITY_LEVELS.HIGH,
    category: CATEGORIES.PERFORMANCE,
    icon: Zap,
    color: 'text-warning',
    bgColor: 'bg-warning/10',
    borderColor: 'border-warning/30',
    actions: ['Balloon RAM live', 'Apply permanent resize', 'Review workload'],
    userFriendlyExplanation: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      const parts = [];
      if (metadata?.allocatedGB != null && metadata?.recommendedGB != null && metadata.recommendedGB > metadata.allocatedGB) {
        parts.push(`RAM should be increased from ${metadata.allocatedGB} GB to ${metadata.recommendedGB} GB`);
      }
      if (metadata?.allocatedCores != null && metadata?.recommendedCores != null && metadata.recommendedCores > metadata.allocatedCores) {
        parts.push(`CPU should be increased from ${metadata.allocatedCores} to ${metadata.recommendedCores} vCPUs`);
      }
      if (parts.length > 0) {
        return `Your virtual machine needs more resources for smooth performance: ${parts.join(' and ')}.`;
      }
      return 'Your virtual machine needs more power to work well. Consider adding more resources.';
    },
    technicalDetails: 'Resources are consistently over-utilized, causing performance degradation.'
  },

  // Smart optimization subTypes (carried via data.subType / metadata.subType under OTHER or OVER_PROVISIONED)
  UNUSED_APPLICATION: {
    label: 'Unused Applications',
    description: 'Installed applications have not been used recently and are occupying disk space.',
    detailedDescription: 'Removing unused applications reclaims disk space and reduces the attack surface for unpatched software.',
    priority: PRIORITY_LEVELS.LOW,
    category: CATEGORIES.STORAGE,
    icon: Trash2,
    color: 'text-info',
    bgColor: 'bg-info/10',
    borderColor: 'border-info/30',
    actions: ['Uninstall unused applications', 'Review installed software'],
    userFriendlyExplanation: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      const count = metadata?.unusedAppsCount || 0;
      const disk = metadata?.reclaimableDiskGB;
      if (count > 0 && disk != null && disk > 0) {
        return `${count} unused application${count === 1 ? '' : 's'} can be removed to reclaim ${disk} GB of disk space.`;
      }
      if (count > 0) {
        return `${count} installed application${count === 1 ? '' : 's'} have not been used recently and can be safely uninstalled.`;
      }
      return 'Some installed applications have not been used recently and can be removed to free up space.';
    },
    technicalDetails: 'Applications with no recorded launch activity within the retention window.'
  },

  IDLE_VM: {
    label: 'Idle Virtual Machine',
    description: 'This desktop has been idle with minimal activity and is holding host RAM/CPU.',
    detailedDescription: 'Suspending idle desktops immediately frees host RAM and compute capacity for active users while preserving session state.',
    priority: PRIORITY_LEVELS.MEDIUM,
    category: CATEGORIES.MAINTENANCE,
    icon: Moon,
    color: 'text-info',
    bgColor: 'bg-info/10',
    borderColor: 'border-info/30',
    actions: ['Suspend VM', 'Review idle power policy'],
    userFriendlyExplanation: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      const hours = metadata?.idleHours;
      const ram = metadata?.reclaimableRamGB;
      if (hours != null && ram != null && ram > 0) {
        return `This desktop has been idle for ${hours}h. Suspending it will reclaim ${ram} GB of host RAM.`;
      }
      if (hours != null) {
        return `This desktop has been idle for ${hours}h. Suspending it will free host resources.`;
      }
      return 'This desktop has been idle for an extended period. Suspend it to reclaim host resources.';
    },
    technicalDetails: 'Low CPU, network, and user session activity observed over the idle threshold.'
  },

  GPU_VRAM_OPTIMIZATION: {
    label: 'GPU VRAM Optimization',
    description: 'Allocated GPU VRAM exceeds peak workload usage and can be right-sized.',
    detailedDescription: 'Adjusting elastic GPU VRAM allocation returns unused VRAM to the shared InfiniGPU pool for other desktops.',
    priority: PRIORITY_LEVELS.MEDIUM,
    category: CATEGORIES.PERFORMANCE,
    icon: Cpu,
    color: 'text-info',
    bgColor: 'bg-info/10',
    borderColor: 'border-info/30',
    actions: ['Apply optimal VRAM', 'Review GPU pool usage'],
    userFriendlyExplanation: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      if (metadata?.currentVramGB != null && metadata?.recommendedVramGB != null) {
        return `GPU VRAM can be adjusted from ${metadata.currentVramGB} GB to ${metadata.recommendedVramGB} GB to free shared GPU pool capacity.`;
      }
      return 'GPU VRAM allocation can be optimized to improve shared GPU pool efficiency.';
    },
    technicalDetails: 'Observed peak GPU VRAM usage is consistently below the configured reservation.'
  },

  // Network recommendations
  PORT_BLOCKED: {
    label: 'Blocked Ports',
    description: 'Firewall rules are blocking ports that applications are trying to use.',
    detailedDescription: 'Some applications cannot function properly due to firewall rules blocking their ports.',
    priority: PRIORITY_LEVELS.MEDIUM,
    category: CATEGORIES.SECURITY,
    icon: Shield,
    color: 'text-warning',
    bgColor: 'bg-warning/10',
    borderColor: 'border-warning/30',
    actions: ['Review firewall rules', 'Configure exceptions', 'Verify affected applications'],
    userFriendlyExplanation: (recommendation) => {
      const metadata = extractRecommendationMetadata(recommendation);
      if (metadata?.blockedPorts && metadata.blockedPorts.length > 0) {
        const port = metadata.blockedPorts[0];
        return `The program '${port.processName || 'Unknown'}' cannot communicate on port ${port.port} because the firewall is blocking it. You may need to adjust the configuration.`;
      }
      return 'Some programs cannot communicate because the firewall is blocking them. You may need to adjust the configuration.';
    },
    technicalDetails: 'Firewall rules are preventing legitimate network traffic from specific applications.'
  },

  // General recommendations
  OTHER: {
    label: 'General Recommendation',
    description: 'System recommendation that does not fit in other categories.',
    detailedDescription: 'This is a general system recommendation to improve performance.',
    priority: PRIORITY_LEVELS.LOW,
    category: CATEGORIES.GENERAL,
    icon: Info,
    color: 'text-muted-foreground',
    bgColor: 'bg-muted',
    borderColor: 'border-border',
    actions: ['Review details', 'Apply recommendation'],
    userFriendlyExplanation: 'The system has a general recommendation to improve performance.',
    technicalDetails: 'Miscellaneous system recommendation.'
  }
};

// Type aliases for backend compatibility
RECOMMENDATION_MAPPINGS.SYSTEM_UPDATE_AVAILABLE = RECOMMENDATION_MAPPINGS.OS_UPDATE_AVAILABLE;

/**
 * Extract smart recommendation subType from recommendation.data or recommendation.metadata.
 * @param {Object|null} recommendation
 * @returns {string|null}
 */
export const getRecommendationSubType = (recommendation) => {
  if (!recommendation) return null;
  if (recommendation.metadata?.subType) return recommendation.metadata.subType;
  if (!recommendation.data) return null;
  let data = recommendation.data;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return null;
    }
  }
  return data?.subType || data?.subtype || null;
};

/**
 * Get recommendation display information
 * @param {string} type - Recommendation type
 * @param {Object} recommendation - Optional full recommendation object with data
 * @returns {Object} Display information object
 */
export const getRecommendationInfo = (type, recommendation = null) => {
  const subType = getRecommendationSubType(recommendation);
  const effectiveType = (subType && RECOMMENDATION_MAPPINGS[subType]) ? subType : type;
  const mapping = RECOMMENDATION_MAPPINGS[effectiveType] || RECOMMENDATION_MAPPINGS[type] || {
    label: effectiveType || type,
    description: 'System recommendation',
    priority: PRIORITY_LEVELS.LOW,
    category: CATEGORIES.GENERAL,
    icon: Info,
    color: 'text-muted-foreground',
    bgColor: 'bg-muted dark:bg-muted/50',
    borderColor: 'border-border dark:border-border',
    userFriendlyExplanation: 'The system has a recommendation to improve performance.',
    technicalDetails: 'Technical information not available.'
  };

  // Always resolve dynamic (function-typed) fields, even for type-only calls
  // (recommendation === null). The dynamic resolvers null-guard their metadata,
  // so calling them with null yields the sensible no-metadata fallback. Leaving
  // them unresolved would leak raw functions to consumers that expect plain
  // strings (e.g. `.toLowerCase()` on userFriendlyExplanation, priority compares).
  const resolved = { ...mapping, subType, effectiveType };

  // Resolve dynamic priority
  if (typeof resolved.priority === 'function') {
    try {
      resolved.priority = resolved.priority(recommendation);
    } catch (error) {
      console.error('Failed to resolve recommendation priority:', error);
      resolved.priority = PRIORITY_LEVELS.MEDIUM;
    }
  }

  // Resolve dynamic userFriendlyExplanation
  if (typeof resolved.userFriendlyExplanation === 'function') {
    try {
      resolved.userFriendlyExplanation = resolved.userFriendlyExplanation(recommendation);
    } catch (error) {
      console.error('Failed to resolve recommendation explanation:', error);
      resolved.userFriendlyExplanation = mapping.description || '';
    }
  }

  // Extract metadata and attach enhanced info when a full recommendation is provided
  if (recommendation) {
    const metadata = extractRecommendationMetadata(recommendation);
    if (metadata) {
      resolved.urgencyBadge = getUrgencyBadge(effectiveType, metadata);
      resolved.savingsSummary = getSavingsSummary(effectiveType, metadata);
      resolved.dataPreview = getDataPreview(effectiveType, metadata) || resolved.savingsSummary;
      resolved.affectedCount = getAffectedCount(effectiveType, metadata);
    }
  }

  return resolved;
};

/**
 * Get priority level for a recommendation type
 * @param {string} type - Recommendation type
 * @returns {string} Priority level
 */
export const getRecommendationPriority = (type) => {
  return getRecommendationInfo(type).priority;
};

/**
 * Get category for a recommendation type
 * @param {string} type - Recommendation type
 * @returns {string} Category
 */
export const getRecommendationCategory = (type) => {
  return getRecommendationInfo(type).category;
};

/**
 * Get icon component for a recommendation type
 * @param {string} type - Recommendation type
 * @returns {Component} Icon component
 */
export const getRecommendationIcon = (type) => {
  return getRecommendationInfo(type).icon;
};

/**
 * Get user-friendly explanation for a recommendation type
 * @param {string} type - Recommendation type
 * @returns {string} User-friendly explanation
 */
export const getUserFriendlyExplanation = (type) => {
  return getRecommendationInfo(type).userFriendlyExplanation;
};

/**
 * Check if recommendation requires immediate action
 * @param {string} type - Recommendation type
 * @returns {boolean} True if requires immediate action
 */
export const requiresImmediateAction = (type) => {
  const priority = getRecommendationPriority(type);
  return priority === PRIORITY_LEVELS.CRITICAL;
};

/**
 * Get priority color classes
 * @param {string} priority - Priority level
 * @returns {Object} Color classes object
 */
export const getPriorityColors = (priority) => {
  const colorMap = {
    [PRIORITY_LEVELS.CRITICAL]: {
      text: 'text-danger',
      bg: 'bg-danger/10',
      border: 'border-danger/30',
      badge: 'bg-danger/15 text-danger'
    },
    [PRIORITY_LEVELS.HIGH]: {
      text: 'text-warning',
      bg: 'bg-warning/10',
      border: 'border-warning/30',
      badge: 'bg-warning/15 text-warning'
    },
    [PRIORITY_LEVELS.MEDIUM]: {
      text: 'text-warning',
      bg: 'bg-warning/10',
      border: 'border-warning/30',
      badge: 'bg-warning/15 text-warning'
    },
    [PRIORITY_LEVELS.LOW]: {
      text: 'text-info',
      bg: 'bg-info/10',
      border: 'border-info/30',
      badge: 'bg-info/15 text-info'
    }
  };

  return colorMap[priority] || colorMap[PRIORITY_LEVELS.LOW];
};

/**
 * Check if a recommendation type is using fallback mapping
 * @param {string} type - Recommendation type
 * @returns {boolean} True if using fallback mapping
 */
export const isFallbackType = (type) => {
  return !RECOMMENDATION_MAPPINGS[type];
};

/**
 * Get category display information
 * @param {string} category - Category name
 * @returns {Object} Category display information
 */
export const getCategoryInfo = (category) => {
  const categoryMap = {
    [CATEGORIES.SECURITY]: {
      label: 'Security',
      description: 'Recommendations related to system protection and security',
      icon: Shield,
      color: 'text-danger'
    },
    [CATEGORIES.PERFORMANCE]: {
      label: 'Performance',
      description: 'Recommendations to improve system speed and efficiency',
      icon: Zap,
      color: 'text-warning'
    },
    [CATEGORIES.MAINTENANCE]: {
      label: 'Maintenance',
      description: 'Preventive maintenance and optimization tasks',
      icon: Settings,
      color: 'text-info'
    },
    [CATEGORIES.STORAGE]: {
      label: 'Storage',
      description: 'Disk space management and file cleanup',
      icon: HardDrive,
      color: 'text-info'
    },
    [CATEGORIES.UPDATES]: {
      label: 'Updates',
      description: 'System, application, and driver updates',
      icon: Download,
      color: 'text-success'
    },
    [CATEGORIES.GENERAL]: {
      label: 'General',
      description: 'General system recommendations',
      icon: Info,
      color: 'text-fg-muted'
    }
  };

  return categoryMap[category] || categoryMap[CATEGORIES.GENERAL];
};

/**
 * Extract recommendation metadata from data field
 * @param {Object} recommendation - Full recommendation object
 * @returns {Object} Extracted metadata
 */
export const extractRecommendationMetadata = (recommendation) => {
  if (!recommendation || !recommendation.data) {
    return null;
  }

  let data;
  try {
    data = typeof recommendation.data === 'string'
      ? JSON.parse(recommendation.data)
      : recommendation.data;
  } catch (error) {
    console.error('Failed to parse recommendation data:', error);
    return null;
  }

  const metadata = {};
  const subType = data.subType || data.subtype || recommendation.metadata?.subType || null;
  if (subType) {
    metadata.subType = subType;
  }

  // OS_UPDATE_AVAILABLE or SYSTEM_UPDATE_AVAILABLE metadata
  if (recommendation.type === 'OS_UPDATE_AVAILABLE' || recommendation.type === 'SYSTEM_UPDATE_AVAILABLE') {
    metadata.rebootDays = data.rebootPendingDays || null;
    metadata.rebootUrgent = data.rebootUrgent || false;
    metadata.rebootRequiredSince = data.rebootRequiredSince || null;
    metadata.totalUpdates = data.totalUpdates || 0;
    metadata.criticalCount = data.criticalCount || 0;
    metadata.securityCount = data.securityCount || 0;
    metadata.importantCount = data.importantCount || 0;
    metadata.updateTitles = data.updateTitles || [];
    metadata.updates = data.updates || [];
  }

  // APP_UPDATE_AVAILABLE metadata
  if (recommendation.type === 'APP_UPDATE_AVAILABLE') {
    metadata.securityUpdateCount = data.security_updates || data.securityCount || 0;
    metadata.totalUpdateCount = data.total_updates || data.totalUpdates || 0;
    metadata.affectedApps = data.applications || data.apps || [];
  }

  // PORT_BLOCKED metadata
  if (recommendation.type === 'PORT_BLOCKED') {
    const blockedPorts = [];

    // Handle array of ports
    if (Array.isArray(data.ports)) {
      data.ports.forEach(portData => {
        blockedPorts.push({
          port: portData.port,
          protocol: portData.protocol,
          processName: portData.processName || 'Unknown',
          processId: portData.processId || null,
          ruleName: portData.ruleName || null,
          ruleAction: portData.ruleAction || null,
          blockReason: portData.blockReason || null,
          attemptCount: portData.attemptCount || 1,
          lastAttempt: portData.lastAttempt || null
        });
      });
    }
    // Handle single port (legacy format)
    else if (data.port && data.protocol) {
      blockedPorts.push({
        port: data.port,
        protocol: data.protocol,
        processName: data.processName || 'Unknown',
        processId: data.processId || null,
        ruleName: data.ruleName || null,
        ruleAction: data.ruleAction || null,
        blockReason: data.blockReason || null,
        attemptCount: data.attemptCount || 1,
        lastAttempt: data.lastAttempt || null
      });
    }

    metadata.blockedPorts = blockedPorts;
  }

  // DEFENDER_THREAT metadata
  if (recommendation.type === 'DEFENDER_THREAT') {
    metadata.activeThreats = data.active_threats || data.activeThreats || 0;
    metadata.quarantinedThreats = data.quarantined_threats || data.quarantinedThreats || 0;
    metadata.threatCount = (metadata.activeThreats || 0) + (metadata.quarantinedThreats || 0);
    metadata.lastScanTime = data.last_scan_time || data.lastScanTime || null;
  }

  // UNDER_PROVISIONED/OVER_PROVISIONED metadata
  // Supports allocatedCores/currentCores/recommendedCores, allocatedGB/currentGB/recommendedGB,
  // and legacy currentCPU/recommendedCPU/currentRAM/recommendedRAM fields.
  if (recommendation.type === 'UNDER_PROVISIONED' || recommendation.type === 'OVER_PROVISIONED') {
    const allocatedCores = data.allocatedCores ?? data.currentCores ?? data.currentCPU ?? null;
    const currentCores = data.currentCores ?? data.allocatedCores ?? data.currentCPU ?? null;
    const recommendedCores = data.recommendedCores ?? data.recommendedCPU ?? null;

    const allocatedGB = data.allocatedGB ?? data.currentGB ?? data.currentRAM ?? null;
    const currentGB = data.currentGB ?? data.allocatedGB ?? data.currentRAM ?? null;
    const recommendedGB = data.recommendedGB ?? data.recommendedRAM ?? null;

    metadata.allocatedCores = allocatedCores;
    metadata.currentCores = currentCores;
    metadata.recommendedCores = recommendedCores;
    metadata.currentCPU = currentCores;
    metadata.recommendedCPU = recommendedCores;

    metadata.allocatedGB = allocatedGB;
    metadata.currentGB = currentGB;
    metadata.recommendedGB = recommendedGB;
    metadata.currentRAM = currentGB;
    metadata.recommendedRAM = recommendedGB;

    metadata.reclaimableRamGB =
      data.reclaimableRamGB ??
      (allocatedGB != null && recommendedGB != null && Number(allocatedGB) > Number(recommendedGB)
        ? +(Number(allocatedGB) - Number(recommendedGB)).toFixed(1)
        : null);
    metadata.reclaimableCores =
      data.reclaimableCores ??
      (allocatedCores != null && recommendedCores != null && Number(allocatedCores) > Number(recommendedCores)
        ? Number(allocatedCores) - Number(recommendedCores)
        : null);
    metadata.usagePattern = data.usagePattern || null;
    metadata.avgCpuPercent = data.avgCpuPercent ?? data.avgCPU ?? null;
    metadata.avgRamPercent = data.avgRamPercent ?? data.avgRAM ?? null;
  }

  // DISK_SPACE_LOW metadata
  if (recommendation.type === 'DISK_SPACE_LOW') {
    metadata.freeSpaceGB = data.freeSpaceGB ?? data.freeGB ?? null;
    metadata.totalSpaceGB = data.totalSpaceGB ?? data.totalGB ?? null;
    metadata.usedPercent = data.usedPercent ?? data.diskUsedPercent ?? null;
    metadata.reclaimableDiskGB = data.reclaimableDiskGB ?? data.reclaimableGB ?? data.tempSizeGB ?? null;
  }

  // HIGH_CPU_APP / HIGH_RAM_APP metadata
  if (recommendation.type === 'HIGH_CPU_APP' || recommendation.type === 'HIGH_RAM_APP') {
    const rawProcs = Array.isArray(data.processes)
      ? data.processes
      : Array.isArray(data.topProcesses)
        ? data.topProcesses
        : [];
    metadata.processes = rawProcs.map((p) => ({
      pid: p.pid ?? p.processId ?? null,
      name: p.name || p.processName || 'Unknown',
      cpuPercent: p.cpuPercent ?? p.cpu ?? null,
      memoryMB: p.memoryMB ?? p.ramMB ?? null,
    }));
    metadata.topProcess =
      data.topProcess ||
      metadata.processes[0] ||
      (data.processName || data.name || data.pid != null
        ? {
            pid: data.pid ?? data.processId ?? null,
            name: data.processName || data.name || 'Unknown',
            cpuPercent: data.cpuPercent ?? data.cpu ?? null,
            memoryMB: data.memoryMB ?? data.ramMB ?? null,
          }
        : null);
  }

  // UNUSED_APPLICATION subType metadata
  if (subType === 'UNUSED_APPLICATION' || recommendation.type === 'UNUSED_APPLICATION') {
    const rawApps = Array.isArray(data.unusedApps)
      ? data.unusedApps
      : Array.isArray(data.apps)
        ? data.apps
        : Array.isArray(data.applications)
          ? data.applications
          : [];
    metadata.unusedApps = rawApps;
    metadata.unusedAppsCount = data.unusedAppsCount ?? data.count ?? rawApps.length;
    metadata.reclaimableDiskGB =
      data.reclaimableDiskGB ??
      data.totalSizeGB ??
      (data.totalSizeMB != null ? +(Number(data.totalSizeMB) / 1024).toFixed(1) : null);
    metadata.unusedDaysThreshold = data.unusedDaysThreshold ?? data.daysUnused ?? null;
  }

  // IDLE_VM subType metadata
  if (subType === 'IDLE_VM' || recommendation.type === 'IDLE_VM') {
    metadata.idleHours =
      data.idleHours ??
      (data.idleMinutes != null ? +(Number(data.idleMinutes) / 60).toFixed(1) : null);
    metadata.reclaimableRamGB =
      data.reclaimableRamGB ?? data.allocatedGB ?? data.currentGB ?? data.currentRAM ?? null;
    metadata.reclaimableCores =
      data.reclaimableCores ?? data.allocatedCores ?? data.currentCores ?? null;
    metadata.lastActiveAt = data.lastActiveAt ?? data.lastActivityAt ?? null;
  }

  // GPU_VRAM_OPTIMIZATION subType metadata
  if (subType === 'GPU_VRAM_OPTIMIZATION' || recommendation.type === 'GPU_VRAM_OPTIMIZATION') {
    const currentVramMB = data.currentVramMB ?? data.allocatedVramMB ?? data.currentVramMb ?? null;
    const recommendedVramMB = data.recommendedVramMB ?? data.targetVramMB ?? data.recommendedVramMb ?? null;
    metadata.currentVramMB = currentVramMB;
    metadata.recommendedVramMB = recommendedVramMB;
    metadata.currentVramGB =
      data.currentVramGB ?? (currentVramMB != null ? +(Number(currentVramMB) / 1024).toFixed(1) : null);
    metadata.recommendedVramGB =
      data.recommendedVramGB ?? (recommendedVramMB != null ? +(Number(recommendedVramMB) / 1024).toFixed(1) : null);
    metadata.peakVramMB = data.peakVramMB ?? data.peakVramMb ?? null;
    metadata.reclaimableVramMB =
      data.reclaimableVramMB ??
      (currentVramMB != null && recommendedVramMB != null && Number(currentVramMB) > Number(recommendedVramMB)
        ? Number(currentVramMB) - Number(recommendedVramMB)
        : null);
    metadata.gpuModel = data.gpuModel ?? data.model ?? null;
  }

  return metadata;
};

/**
 * Get urgency badge for a recommendation
 * @param {string} type - Recommendation type
 * @param {Object} metadata - Extracted metadata
 * @returns {string|null} Urgency level or null
 */
const getUrgencyBadge = (type, metadata) => {
  if ((type === 'OS_UPDATE_AVAILABLE' || type === 'SYSTEM_UPDATE_AVAILABLE') && metadata.rebootDays >= 7) {
    return 'IMMEDIATE';
  }
  if ((type === 'OS_UPDATE_AVAILABLE' || type === 'SYSTEM_UPDATE_AVAILABLE') && metadata.rebootDays >= 3) {
    return 'URGENT';
  }
  if (type === 'DEFENDER_THREAT' && metadata.activeThreats > 0) {
    return 'IMMEDIATE';
  }
  if (type === 'APP_UPDATE_AVAILABLE' && metadata.securityUpdateCount > 0) {
    return 'URGENT';
  }
  if (type === 'PORT_BLOCKED') {
    return 'SOON';
  }
  return null;
};

/**
 * Get concise resource/cost savings summary for optimization recommendations
 * @param {string} type - Effective recommendation type or subType
 * @param {Object} metadata - Extracted metadata
 * @returns {string|null} Savings summary or null
 */
const getSavingsSummary = (type, metadata) => {
  if (!metadata) return null;

  if (type === 'OVER_PROVISIONED') {
    const parts = [];
    if (metadata.reclaimableRamGB > 0) parts.push(`${metadata.reclaimableRamGB} GB RAM`);
    if (metadata.reclaimableCores > 0) parts.push(`${metadata.reclaimableCores} vCPU`);
    if (parts.length > 0) return `Reclaim ${parts.join(' · ')}`;
  }

  if (type === 'UNDER_PROVISIONED') {
    if (metadata.allocatedGB != null && metadata.recommendedGB != null && metadata.recommendedGB > metadata.allocatedGB) {
      return `Scale RAM ${metadata.allocatedGB} GB → ${metadata.recommendedGB} GB`;
    }
    if (metadata.allocatedCores != null && metadata.recommendedCores != null && metadata.recommendedCores > metadata.allocatedCores) {
      return `Scale CPU ${metadata.allocatedCores} → ${metadata.recommendedCores} vCPU`;
    }
  }

  if (type === 'UNUSED_APPLICATION') {
    const count = metadata.unusedAppsCount || 0;
    const disk = metadata.reclaimableDiskGB;
    if (count > 0 && disk != null && disk > 0) {
      return `${count} unused app${count === 1 ? '' : 's'} · ${disk} GB`;
    }
    if (count > 0) {
      return `${count} unused app${count === 1 ? '' : 's'}`;
    }
    if (disk != null && disk > 0) {
      return `Reclaim ${disk} GB`;
    }
  }

  if (type === 'IDLE_VM') {
    const parts = [];
    if (metadata.idleHours != null) parts.push(`Idle ${metadata.idleHours}h`);
    if (metadata.reclaimableRamGB != null && metadata.reclaimableRamGB > 0) {
      parts.push(`Suspend to save ${metadata.reclaimableRamGB} GB RAM`);
    } else {
      parts.push('Suspend to save resources');
    }
    return parts.join(' · ');
  }

  if (type === 'GPU_VRAM_OPTIMIZATION') {
    if (metadata.reclaimableVramMB != null && metadata.reclaimableVramMB > 0) {
      const gb = +(metadata.reclaimableVramMB / 1024).toFixed(1);
      return `Reclaim ${gb >= 1 ? `${gb} GB` : `${metadata.reclaimableVramMB} MB`} VRAM`;
    }
    if (metadata.recommendedVramGB != null) {
      return `Optimize VRAM to ${metadata.recommendedVramGB} GB`;
    }
  }

  if (type === 'DISK_SPACE_LOW') {
    if (metadata.reclaimableDiskGB != null && metadata.reclaimableDiskGB > 0) {
      return `Clean up ~${metadata.reclaimableDiskGB} GB`;
    }
    if (metadata.freeSpaceGB != null) {
      return `${metadata.freeSpaceGB} GB free`;
    }
  }

  return null;
};

/**
 * Get data preview text for a recommendation
 * @param {string} type - Recommendation type
 * @param {Object} metadata - Extracted metadata
 * @returns {string|null} Preview text or null
 */
const getDataPreview = (type, metadata) => {
  if ((type === 'OS_UPDATE_AVAILABLE' || type === 'SYSTEM_UPDATE_AVAILABLE') && metadata.rebootDays) {
    return `Reboot pending ${metadata.rebootDays} days`;
  }
  if (type === 'APP_UPDATE_AVAILABLE' && metadata.securityUpdateCount > 0) {
    return `${metadata.securityUpdateCount} security updates`;
  }
  if (type === 'DEFENDER_THREAT' && metadata.threatCount > 0) {
    return `${metadata.threatCount} threat(s) detected`;
  }
  if (type === 'PORT_BLOCKED' && metadata.blockedPorts?.length > 0) {
    return `Port ${metadata.blockedPorts[0].port} blocked`;
  }
  return getSavingsSummary(type, metadata);
};

/**
 * Get affected count for a recommendation
 * @param {string} type - Recommendation type
 * @param {Object} metadata - Extracted metadata
 * @returns {number|null} Count or null
 */
const getAffectedCount = (type, metadata) => {
  if (type === 'OS_UPDATE_AVAILABLE' || type === 'SYSTEM_UPDATE_AVAILABLE') {
    return metadata.totalUpdates || null;
  }
  if (type === 'APP_UPDATE_AVAILABLE') {
    return metadata.totalUpdateCount || null;
  }
  if (type === 'DEFENDER_THREAT') {
    return metadata.threatCount || null;
  }
  if (type === 'PORT_BLOCKED') {
    return metadata.blockedPorts?.length || null;
  }
  if (type === 'UNUSED_APPLICATION') {
    return metadata.unusedAppsCount || null;
  }
  return null;
};

/**
 * Get reboot urgency text helper
 * @param {number} days - Days since reboot required
 * @returns {string} Urgency text
 */
export const getRebootUrgencyText = (days) => {
  if (days >= 7) {
    return `urgent - pending ${days} days`;
  } else if (days >= 3) {
    return `attention required - pending ${days} days`;
  } else if (days > 0) {
    return `pending ${days} day(s)`;
  }
  return '';
};