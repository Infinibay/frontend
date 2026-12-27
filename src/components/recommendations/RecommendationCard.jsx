'use client';

/**
 * RecommendationCard Component
 *
 * Individual recommendation card with snooze and dismiss actions.
 *
 * NOTE: one-click remediation ("run script") is intentionally not offered
 * here — the backend exposes no `executeRecommendation` mutation and the
 * global recommendation payload (GlobalRecommendationType) carries no script
 * reference. The suggested remediation is surfaced honestly as `actionText`;
 * users action it from the VM's Scripts tab.
 */

import { formatDistanceToNow } from 'date-fns';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import {
  Button,
  IconButton,
  Menu,
  MenuItem,
  ResponsiveStack,
} from '@infinibay/harbor';
import {
  useDismissRecommendationMutation,
  useSnoozeRecommendationMutation,
} from '@/gql/hooks';
import { Clock, X, ChevronDown } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Defense-in-depth sanitizer for recommendation copy (including already-stored
 * DB rows) so internal schema/variable names never leak into the operator UI.
 */
function sanitizeRecommendationText(value) {
  if (!value || typeof value !== 'string') return value || '';
  return value
    .replace(/\bgpuVramMinMb\b/gi, 'guaranteed GPU memory')
    .replace(/\bgpu_vram_min_mb\b/gi, 'guaranteed GPU memory')
    .replace(/\bgpuVramMaxMb\b/gi, 'burst GPU memory')
    .replace(/\bgpu_vram_max_mb\b/gi, 'burst GPU memory');
}

// Map recommendation severity onto Harbor semantic color tokens. Mirrors the
// CRITICAL→danger / HIGH→warning / MEDIUM→info / LOW→success mapping used by
// severityTone() in src/app/notification/page.jsx.
const SEVERITY_COLORS = {
  CRITICAL: 'rgb(var(--harbor-danger))',
  HIGH: 'rgb(var(--harbor-warning))',
  MEDIUM: 'rgb(var(--harbor-info))',
  LOW: 'rgb(var(--harbor-success))',
};

const SNOOZE_OPTIONS = [
  { value: 'PT1H', label: '1 hour' },
  { value: 'PT4H', label: '4 hours' },
  { value: 'P1D', label: '24 hours' },
  { value: 'P7D', label: '7 days' },
];

export function RecommendationCard({ recommendation, onActionComplete }) {
  const router = useRouter();
  const vms = useSelector((s) => s.vms?.items ?? []);
  const departments = useSelector((s) => s.departments?.items ?? []);

  const [dismissRec, { loading: dismissing }] = useDismissRecommendationMutation({
    refetchQueries: ['GetPendingRecommendationCount', 'GlobalPendingRecommendations'],
  });
  const [snoozeRec, { loading: snoozing }] = useSnoozeRecommendationMutation({
    refetchQueries: ['GetPendingRecommendationCount', 'GlobalPendingRecommendations'],
  });

  const busy = dismissing || snoozing;

  const vmId = recommendation?.machine?.id || recommendation?.machineId || null;
  const hasMachine = Boolean(recommendation?.machine || recommendation?.machineId);
  const matchedVm = vmId ? vms.find((m) => m.id === vmId) : null;
  const deptName =
    recommendation?.machine?.department?.name ||
    recommendation?.departmentName ||
    recommendation?.data?.departmentName ||
    matchedVm?.department?.name ||
    (matchedVm?.departmentId
      ? departments.find((d) => d.id === matchedVm.departmentId)?.name
      : null);
  const vmHref = hasMachine
    ? (deptName && vmId
        ? `/departments/${encodeURIComponent(deptName)}/desktops/${encodeURIComponent(vmId)}`
        : vmId
          ? `/desktops/${encodeURIComponent(vmId)}`
          : '/desktops')
    : null;

  const displayText = sanitizeRecommendationText(recommendation.text);
  const displayActionText = sanitizeRecommendationText(recommendation.actionText);

  const handleDismiss = async () => {
    if (busy) return;
    try {
      const res = await dismissRec({ variables: { id: recommendation.id } });
      const result = res.data?.dismissRecommendation;
      if (!result?.success) {
        toast.error(result?.error || 'Failed to dismiss recommendation');
        return;
      }
      toast.success('Recommendation dismissed');
      onActionComplete?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to dismiss recommendation');
    }
  };

  const handleSnooze = async (duration) => {
    if (busy) return;
    try {
      const res = await snoozeRec({ variables: { id: recommendation.id, duration } });
      const result = res.data?.snoozeRecommendation;
      if (!result?.success) {
        toast.error(result?.error || 'Failed to snooze recommendation');
        return;
      }
      toast.success('Recommendation snoozed');
      onActionComplete?.();
    } catch (err) {
      toast.error(err?.message || 'Failed to snooze recommendation');
    }
  };

  // Guard against an invalid/missing timestamp so the whole dropdown doesn't
  // crash on a bad row.
  let timeAgo = '';
  const created = recommendation.createdAt ? new Date(recommendation.createdAt) : null;
  if (created && !Number.isNaN(created.getTime())) {
    timeAgo = formatDistanceToNow(created, { addSuffix: true });
  }

  const dotStyle = {
    width: 8,
    height: 8,
    borderRadius: 9999,
    marginTop: 6,
    flexShrink: 0,
    background: SEVERITY_COLORS[recommendation.severity] || 'rgb(var(--harbor-text-muted))',
  };

  return (
    <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--harbor-border-subtle)' }}>
      <ResponsiveStack direction="row" gap={3} align="start">
        <span style={dotStyle} role="img" aria-label={`Severity: ${recommendation.severity}`} />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 500, fontSize: 14, color: 'rgb(var(--harbor-text))' }}>
            {displayText}
          </div>
          <div style={{ fontSize: 12, color: 'rgb(var(--harbor-text-muted))' }}>
            {[recommendation.machineName, timeAgo].filter(Boolean).join(' · ')}
          </div>
        </div>
      </ResponsiveStack>

      {displayActionText ? (
        <div
          style={{
            marginTop: 6,
            marginLeft: 20,
            fontSize: 12,
            color: 'rgb(var(--harbor-text-muted))',
          }}
        >
          {displayActionText}
        </div>
      ) : null}

      <div style={{ marginTop: 8, marginLeft: 20 }}>
        <ResponsiveStack direction="row" gap={2} align="center">
          {vmHref ? (
            <Button
              size="sm"
              variant="primary"
              disabled={busy}
              onClick={() => router.push(vmHref)}
            >
              Open Desktop →
            </Button>
          ) : null}

          <Menu
            align="start"
            trigger={
              <Button
                size="sm"
                variant="secondary"
                icon={<Clock size={12} />}
                disabled={busy}
                loading={snoozing}
              >
                <ResponsiveStack direction="row" gap={1} align="center">
                  <span>Snooze</span>
                  <ChevronDown size={12} />
                </ResponsiveStack>
              </Button>
            }
          >
            {SNOOZE_OPTIONS.map((opt) => (
              <MenuItem key={opt.value} onClick={() => handleSnooze(opt.value)} disabled={busy}>
                {opt.label}
              </MenuItem>
            ))}
          </Menu>

          <IconButton
            variant="ghost"
            size="sm"
            icon={<X size={12} />}
            onClick={handleDismiss}
            disabled={busy}
            label="Dismiss"
          />
        </ResponsiveStack>
      </div>
    </div>
  );
}

export default RecommendationCard;
