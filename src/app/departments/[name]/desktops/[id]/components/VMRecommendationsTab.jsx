import { useMemo, useState } from 'react';
import { gql } from '@apollo/client';
import { useMutation } from '@apollo/client/react';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingOverlay,
  ResponsiveStack,
  Select,
  TextField,
} from '@infinibay/harbor';
import {
  AlertTriangle,
  CheckCircle,
  Lightbulb,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

import useVMRecommendations from '@/hooks/useVMRecommendations';
import useVmAgentConnection from '@/hooks/useVmAgentConnection';
import useActiveResolutions from '@/hooks/useActiveResolutions';
import RecommendationActions from './RecommendationActions';
import RecommendationActivityPanel from './RecommendationActivityPanel';
import {
  CATEGORIES,
  PRIORITY_LEVELS,
  URGENCY_BADGES,
  extractRecommendationMetadata,
  getCategoryInfo,
  getRecommendationInfo,
  getRecommendationSubType,
  isFallbackType,
} from '@/utils/recommendationTypeMapper';

const RESOLVE_RECOMMENDATION_MUTATION = gql`
  mutation resolveRecommendationQuick(
    $id: ID!
    $actionKey: String!
    $params: ResolveRecommendationParamsInput
  ) {
    resolveRecommendation(id: $id, actionKey: $actionKey, params: $params) {
      id
      status
    }
  }
`;

const getSafeAutoFix = (rec, vmReady, agentOnline) => {
  const metadata = extractRecommendationMetadata(rec);
  const subType = getRecommendationSubType(rec);
  const effectiveType =
    subType && ['UNUSED_APPLICATION', 'IDLE_VM', 'GPU_VRAM_OPTIMIZATION'].includes(subType)
      ? subType
      : rec.type;

  switch (effectiveType) {
    case 'GPU_VRAM_OPTIMIZATION':
      return {
        actionKey: 'adjust_gpu_vram',
        zeroDowntime: true,
        params: {
          ...(metadata?.recommendedVramMB != null
            ? { targetVramMB: Number(metadata.recommendedVramMB) }
            : {}),
          confirmed: true,
        },
      };
    case 'OVER_PROVISIONED':
      if (!vmReady) return null;
      return {
        actionKey: 'balloon_ram',
        zeroDowntime: true,
        params: {
          ...(metadata?.recommendedGB != null ? { targetGB: Number(metadata.recommendedGB) } : {}),
          confirmed: true,
        },
      };
    case 'DISK_SPACE_LOW':
      if (!vmReady || !agentOnline) return null;
      return { actionKey: 'disk_cleanup', zeroDowntime: true, params: { confirmed: true } };
    case 'DEFENDER_DISABLED':
      if (!vmReady || !agentOnline) return null;
      return { actionKey: 'enable_defender', zeroDowntime: true, params: { confirmed: true } };
    default:
      return null;
  }
};

const priorityToBadgeTone = (priority) => {
  switch (priority) {
    case PRIORITY_LEVELS.CRITICAL:
      return 'danger';
    case PRIORITY_LEVELS.HIGH:
      return 'warning';
    case PRIORITY_LEVELS.MEDIUM:
      return 'info';
    case PRIORITY_LEVELS.LOW:
      return 'neutral';
    default:
      return 'neutral';
  }
};

const priorityToCardTone = (priority) => {
  switch (priority) {
    case PRIORITY_LEVELS.CRITICAL:
      return 'rose';
    case PRIORITY_LEVELS.HIGH:
      return 'amber';
    case PRIORITY_LEVELS.MEDIUM:
      return 'sky';
    case PRIORITY_LEVELS.LOW:
      return 'neutral';
    default:
      return 'purple';
  }
};

const priorityLabel = (priority) => {
  if (priority === PRIORITY_LEVELS.CRITICAL) return 'Critical';
  if (priority === PRIORITY_LEVELS.HIGH) return 'High';
  if (priority === PRIORITY_LEVELS.MEDIUM) return 'Medium';
  if (priority === PRIORITY_LEVELS.LOW) return 'Low';
  return '';
};

const VMRecommendationsTab = ({ vmId, vmStatus, vmSetupComplete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [isApplyingAll, setIsApplyingAll] = useState(false);

  const [resolveRec] = useMutation(RESOLVE_RECOMMENDATION_MUTATION);
  const vmReady = (vmStatus === 'running' && !!vmSetupComplete) || vmStatus === 'poweredOn';

  const {
    recommendations = [],
    summary,
    categoryStats,
    requiresImmediateAttention,
    lastUpdateTime,
    isInitialLoading,
    isRefreshing,
    error,
    refreshRecommendations,
    // No polling: the hook refetches on 'recommendations:completed' socket events.
  } = useVMRecommendations(vmId) || {};

  // No polling: refetches on 'agent_connections' socket events for this VM.
  const { isConnected: agentOnline } = useVmAgentConnection(vmId);

  // In-flight resolutions per recommendation — keeps action buttons disabled
  // while a resolution is running, even after a page refresh.
  const { byRecommendationId: activeByRecommendation } = useActiveResolutions(vmId);

  const filtered = useMemo(() => {
    let list = [...recommendations];
    if (searchTerm.trim()) {
      const needle = searchTerm.toLowerCase();
      list = list.filter((rec) => {
        const info = getRecommendationInfo(rec.type, rec);
        return (
          (info.label || '').toLowerCase().includes(needle) ||
          (info.description || '').toLowerCase().includes(needle) ||
          (rec.text || '').toLowerCase().includes(needle) ||
          (info.userFriendlyExplanation || '').toLowerCase().includes(needle) ||
          (info.savingsSummary || '').toLowerCase().includes(needle)
        );
      });
    }
    if (filterPriority !== 'all') {
      list = list.filter(
        (rec) => getRecommendationInfo(rec.type, rec).priority === filterPriority,
      );
    }
    if (filterCategory !== 'all') {
      list = list.filter(
        (rec) => getRecommendationInfo(rec.type, rec).category === filterCategory,
      );
    }
    return list;
  }, [recommendations, searchTerm, filterPriority, filterCategory]);

  const priorityCounts = useMemo(() => {
    const counts = {
      [PRIORITY_LEVELS.CRITICAL]: 0,
      [PRIORITY_LEVELS.HIGH]: 0,
      [PRIORITY_LEVELS.MEDIUM]: 0,
      [PRIORITY_LEVELS.LOW]: 0,
    };
    recommendations.forEach((rec) => {
      const p = getRecommendationInfo(rec.type, rec).priority;
      if (counts[p] !== undefined) counts[p] += 1;
    });
    return counts;
  }, [recommendations]);

  const priorityOptions = useMemo(
    () => [
      { value: 'all', label: `All priorities · ${recommendations.length}` },
      {
        value: PRIORITY_LEVELS.CRITICAL,
        label: `Critical · ${priorityCounts[PRIORITY_LEVELS.CRITICAL]}`,
      },
      {
        value: PRIORITY_LEVELS.HIGH,
        label: `High · ${priorityCounts[PRIORITY_LEVELS.HIGH]}`,
      },
      {
        value: PRIORITY_LEVELS.MEDIUM,
        label: `Medium · ${priorityCounts[PRIORITY_LEVELS.MEDIUM]}`,
      },
      {
        value: PRIORITY_LEVELS.LOW,
        label: `Low · ${priorityCounts[PRIORITY_LEVELS.LOW]}`,
      },
    ],
    [recommendations.length, priorityCounts],
  );

  const categoryOptions = useMemo(() => {
    const opts = [{ value: 'all', label: 'All categories' }];
    Object.values(CATEGORIES).forEach((c) => {
      const count = categoryStats?.[c] || 0;
      if (count > 0) {
        opts.push({
          value: c,
          label: `${getCategoryInfo(c).label} · ${count}`,
        });
      }
    });
    return opts;
  }, [categoryStats]);

  const safeFixable = useMemo(
    () =>
      recommendations
        .filter((rec) => !activeByRecommendation.get(rec.id))
        .map((rec) => ({ rec, fix: getSafeAutoFix(rec, vmReady, agentOnline) }))
        .filter((item) => item.fix !== null),
    [recommendations, activeByRecommendation, vmReady, agentOnline],
  );

  const handleApplyAllSafe = async () => {
    if (safeFixable.length === 0) return;
    setIsApplyingAll(true);
    let started = 0;
    let failed = 0;
    for (const { rec, fix } of safeFixable) {
      try {
        await resolveRec({
          variables: { id: rec.id, actionKey: fix.actionKey, params: fix.params },
        });
        started += 1;
      } catch {
        failed += 1;
      }
    }
    setIsApplyingAll(false);
    if (started > 0) {
      toast({
        title: `Applied ${started} safe optimization${started === 1 ? '' : 's'}`,
        description: failed > 0 ? `${failed} could not be applied automatically.` : 'Zero-downtime fixes are running.',
      });
    } else if (failed > 0) {
      toast({
        title: 'Could not apply safe fixes',
        description: 'Check individual recommendations for details.',
        variant: 'destructive',
      });
    }
  };

  const renderHeader = () => (
    <Card
      variant="default"
      spotlight={false}
      glow={false}
      leadingIcon={<Sparkles size={18} />}
      leadingIconTone="amber"
      title={
        <ResponsiveStack direction="row" gap={2} align="center" wrap>
          <span>Smart Recommendations</span>
          {requiresImmediateAttention ? (
            <Badge tone="danger" pulse icon={<AlertTriangle size={12} />}>
              Needs attention
            </Badge>
          ) : null}
        </ResponsiveStack>
      }
      description={
        <ResponsiveStack direction="row" gap={3} wrap align="center">
          <span>
            {summary?.total ?? recommendations.length} optimization
            {(summary?.total ?? recommendations.length) === 1 ? '' : 's'} ready
          </span>
          {safeFixable.length > 0 ? (
            <Badge tone="success" icon={<Zap size={11} />}>
              {safeFixable.length} safe 1-click fix{safeFixable.length === 1 ? '' : 'es'}
            </Badge>
          ) : null}
          {summary?.urgent > 0 ? (
            <Badge tone="danger" pulse>
              {summary.urgent} urgent
            </Badge>
          ) : null}
          {summary?.securityUpdates > 0 ? (
            <Badge tone="warning" icon={<Shield size={12} />}>
              {summary.securityUpdates} security
            </Badge>
          ) : null}
          {lastUpdateTime ? (
            <span style={{ opacity: 0.65, fontSize: 12 }}>
              scanned {new Date(lastUpdateTime).toLocaleTimeString('en-US')}
            </span>
          ) : null}
        </ResponsiveStack>
      }
      footer={
        <ResponsiveStack direction="row" gap={2} align="center" wrap>
          {safeFixable.length > 0 ? (
            <Button
              size="sm"
              variant="primary"
              icon={<Sparkles size={14} />}
              onClick={handleApplyAllSafe}
              loading={isApplyingAll}
              disabled={isApplyingAll || isRefreshing}
            >
              {isApplyingAll
                ? 'Applying fixes…'
                : `Apply ${safeFixable.length} safe fix${safeFixable.length === 1 ? '' : 'es'}`}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant={safeFixable.length > 0 ? 'secondary' : 'primary'}
            icon={<RefreshCw size={14} />}
            onClick={refreshRecommendations}
            disabled={isRefreshing || isApplyingAll}
            loading={isRefreshing}
          >
            {isRefreshing ? 'Scanning…' : 'Scan now'}
          </Button>
        </ResponsiveStack>
      }
    />
  );

  if (isInitialLoading) {
    return (
      <ResponsiveStack direction="col" gap={6}>
        <Card variant="default" spotlight={false} glow={false}>
          <LoadingOverlay label="Loading recommendations from last scan…" />
        </Card>
      </ResponsiveStack>
    );
  }

  if (error && recommendations.length === 0) {
    return (
      <ResponsiveStack direction="col" gap={6}>
        <Alert
          tone="danger"
          icon={<AlertTriangle size={14} />}
          title="Could not load recommendations"
          actions={
            <Button
              size="sm"
              variant="primary"
              icon={<RefreshCw size={14} />}
              onClick={refreshRecommendations}
            >
              Retry
            </Button>
          }
        >
          We couldn&apos;t load recommendations from the last health scan for this
          VM.
        </Alert>
      </ResponsiveStack>
    );
  }

  if (recommendations.length === 0) {
    return (
      <ResponsiveStack direction="col" gap={6}>
        <RecommendationActivityPanel vmId={vmId} />
        <Alert
          tone="success"
          icon={<CheckCircle size={14} />}
          title="Everything looks optimal"
          actions={
            <Button
              size="sm"
              variant="primary"
              icon={<RefreshCw size={14} />}
              onClick={refreshRecommendations}
              disabled={isRefreshing}
              loading={isRefreshing}
            >
              {isRefreshing ? 'Scanning…' : 'Run new scan'}
            </Button>
          }
        >
          No pending optimizations for this desktop. Resources and health checks look great.
        </Alert>
      </ResponsiveStack>
    );
  }

  return (
    <ResponsiveStack direction="col" gap={6}>
      {renderHeader()}

      <RecommendationActivityPanel vmId={vmId} />

      {recommendations.length > 3 ? (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
            background: 'rgb(var(--harbor-bg-elev-1))',
            border: '1px solid var(--harbor-border-subtle)',
            borderRadius: 12,
            padding: 10,
          }}
        >
          <div style={{ flex: '1 1 220px', minWidth: 200, maxWidth: 360 }}>
            <TextField
              placeholder="Search recommendations…"
              icon={<Search size={14} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div style={{ minWidth: 180 }}>
            <Select
              options={priorityOptions}
              value={filterPriority}
              onChange={setFilterPriority}
            />
          </div>
          {categoryOptions.length > 1 ? (
            <div style={{ minWidth: 180 }}>
              <Select
                options={categoryOptions}
                value={filterCategory}
                onChange={setFilterCategory}
              />
            </div>
          ) : null}
          <div style={{ marginLeft: 'auto', opacity: 0.7, fontSize: 12 }}>
            {filtered.length} of {recommendations.length}
          </div>
        </div>
      ) : null}

      <ResponsiveStack direction="col" gap={3}>
        {filtered.length === 0 ? (
          <EmptyState
            variant="dashed"
            icon={<Search size={18} />}
            title="No matching recommendations"
            description="None of the current recommendations match your filters."
          />
        ) : (
          filtered.map((rec) => {
            const info = getRecommendationInfo(rec.type, rec);
            const metadata = extractRecommendationMetadata(rec);
            const urgencyBadgeConfig = info.urgencyBadge
              ? URGENCY_BADGES[info.urgencyBadge]
              : null;
            const IconComp = info.icon;

            return (
              <Card
                key={rec.id}
                variant="default"
                spotlight={false}
                glow={false}
                leadingIcon={IconComp ? <IconComp size={16} /> : <Lightbulb size={16} />}
                leadingIconTone={priorityToCardTone(info.priority)}
                title={
                  <ResponsiveStack direction="row" gap={2} align="center" wrap>
                    <span>{info.label}</span>
                    <Badge tone={priorityToBadgeTone(info.priority)}>
                      {priorityLabel(info.priority)}
                    </Badge>
                    {urgencyBadgeConfig ? (
                      <Badge tone={priorityToBadgeTone(info.priority)}>
                        {urgencyBadgeConfig.text}
                      </Badge>
                    ) : null}
                    <Badge tone="neutral">
                      {getCategoryInfo(info.category).label}
                    </Badge>
                    {isFallbackType(rec.type) ? (
                      <Badge tone="neutral">{rec.type}</Badge>
                    ) : null}
                  </ResponsiveStack>
                }
                description={
                  <span style={{ display: 'block', lineHeight: 1.5 }}>
                    {rec.text || info.description}
                  </span>
                }
                footer={
                  <RecommendationActions
                    recommendation={rec}
                    vmId={vmId}
                    vmStatus={vmStatus}
                    vmSetupComplete={vmSetupComplete}
                    agentOnline={agentOnline}
                    activeResolution={activeByRecommendation.get(rec.id) || null}
                  />
                }
              >
                {(rec.type === 'OS_UPDATE_AVAILABLE' ||
                  rec.type === 'SYSTEM_UPDATE_AVAILABLE') &&
                metadata?.rebootDays ? (
                  <div style={{ marginTop: 8 }}>
                    <Badge tone="warning" icon={<AlertTriangle size={12} />}>
                      Waiting {metadata.rebootDays} day
                      {metadata.rebootDays !== 1 ? 's' : ''} for reboot
                    </Badge>
                  </div>
                ) : null}
                {rec.type === 'APP_UPDATE_AVAILABLE' &&
                metadata?.securityUpdateCount > 0 ? (
                  <div style={{ marginTop: 8 }}>
                    <Badge tone="warning" icon={<Shield size={12} />}>
                      {metadata.securityUpdateCount} security update
                      {metadata.securityUpdateCount !== 1 ? 's' : ''} pending
                      {metadata.totalUpdateCount > metadata.securityUpdateCount
                        ? ` · ${metadata.totalUpdateCount} total`
                        : ''}
                    </Badge>
                  </div>
                ) : null}
                {rec.type === 'PORT_BLOCKED' &&
                metadata?.blockedPorts?.length > 0 ? (
                  <div
                    style={{
                      marginTop: 8,
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 6,
                    }}
                  >
                    {metadata.blockedPorts.map((port, idx) => (
                      <Badge
                        key={idx}
                        tone="warning"
                        icon={<Shield size={12} />}
                      >
                        Port {port.port} ({port.protocol}) · {port.processName}
                      </Badge>
                    ))}
                  </div>
                ) : null}
                {rec.type === 'DEFENDER_THREAT' && metadata?.threatCount > 0 ? (
                  <div style={{ marginTop: 8 }}>
                    <Badge tone="danger" icon={<AlertTriangle size={12} />}>
                      {metadata.threatCount} threat
                      {metadata.threatCount !== 1 ? 's' : ''} detected
                      {metadata.activeThreats > 0
                        ? ` · ${metadata.activeThreats} active`
                        : ''}
                    </Badge>
                  </div>
                ) : null}
                {info.savingsSummary ? (
                  <div style={{ marginTop: 8 }}>
                    <Badge tone="info">{info.savingsSummary}</Badge>
                  </div>
                ) : null}
              </Card>
            );
          })
        )}
      </ResponsiveStack>
    </ResponsiveStack>
  );
};

export default VMRecommendationsTab;
