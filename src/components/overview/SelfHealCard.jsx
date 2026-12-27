'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { gql } from '@apollo/client';
import { useMutation, useQuery } from '@apollo/client/react';
import { Badge, Button, Skeleton } from '@infinibay/harbor';
import {
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { extractActionError } from '@/app/desktops/hooks/desktopNormalizer';

const SYSTEM_DIAGNOSTICS_Q = gql`
  query SystemDiagnostics {
    systemDiagnostics {
      id
      category
      severity
      title
      description
      fixAction
      fixLabel
      targetId
      autoFixable
      href
    }
  }
`;

const RUN_SELF_HEAL_FIX_M = gql`
  mutation RunSelfHealFix($fixAction: String!, $targetId: String) {
    runSelfHealFix(fixAction: $fixAction, targetId: $targetId) {
      success
      message
      fixedCount
    }
  }
`;

const SEVERITY_TONE = {
  high: 'danger',
  medium: 'warning',
  low: 'info',
};

const SEVERITY_LABEL = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export function SelfHealCard({ hideWhenHealthy = false }) {
  const router = useRouter();
  const [fixingId, setFixingId] = useState(null);
  const [rechecking, setRechecking] = useState(false);

  const { data, loading, error, refetch } = useQuery(SYSTEM_DIAGNOSTICS_Q, {
    fetchPolicy: 'cache-and-network',
    errorPolicy: 'ignore',
  });

  const [runSelfHealFix] = useMutation(RUN_SELF_HEAL_FIX_M);

  const items = data?.systemDiagnostics ?? [];

  const handleRecheck = async () => {
    setRechecking(true);
    try {
      await refetch();
    } catch (err) {
      toast.error(extractActionError(err, 'Failed to refresh system diagnostics'));
    } finally {
      setRechecking(false);
    }
  };

  const handleFix = async (item) => {
    setFixingId(item.id);
    try {
      const { data: resData, error: mutError } = await runSelfHealFix({
        variables: {
          fixAction: item.fixAction,
          targetId: item.targetId ?? null,
        },
      });
      if (mutError) throw mutError;
      const result = resData?.runSelfHealFix;
      if (result?.success) {
        toast.success(result.message || 'Issue fixed automatically');
      } else {
        toast.error(result?.message || 'Could not apply fix');
      }
      await refetch();
    } catch (err) {
      toast.error(extractActionError(err, 'Failed to run self-heal fix'));
    } finally {
      setFixingId(null);
    }
  };

  if (loading && !data && !error) {
    return hideWhenHealthy ? null : <Skeleton height={52} />;
  }

  if (error && items.length === 0) {
    return null;
  }

  if (items.length === 0) {
    if (hideWhenHealthy) return null;
    return (
      <div
        className="flex items-center justify-between gap-3 rounded-lg border border-success/25 bg-success/5 px-3.5 py-2.5"
        data-testid="self-heal-card-healthy"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <CheckCircle2 size={16} className="text-success shrink-0" />
          <span className="text-sm font-medium text-fg truncate">
            System Health · All checks passed
          </span>
        </div>
        <Button
          size="sm"
          variant="ghost"
          icon={
            <RefreshCw
              size={13}
              className={rechecking ? 'animate-spin' : undefined}
            />
          }
          onClick={handleRecheck}
          disabled={rechecking}
          className="shrink-0"
        >
          Re-check
        </Button>
      </div>
    );
  }

  const hasHigh = items.some((i) => i.severity === 'high');
  const hasMedium = items.some((i) => i.severity === 'medium');
  const headerTone = hasHigh ? 'danger' : hasMedium ? 'warning' : 'info';

  return (
    <div className="studio-card p-4" data-testid="self-heal-card">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-subtle">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck size={16} className="text-fg-muted shrink-0" />
            <h2 className="text-sm font-semibold m-0 text-fg">
              System Health &amp; Self-Heal
            </h2>
            <Badge tone={headerTone}>
              {items.length} {items.length === 1 ? 'finding' : 'findings'}
            </Badge>
          </div>
          <Button
            size="sm"
            variant="ghost"
            icon={
              <RefreshCw
                size={13}
                className={rechecking ? 'animate-spin' : undefined}
              />
            }
            onClick={handleRecheck}
            disabled={rechecking || Boolean(fixingId)}
            className="shrink-0"
          >
            Re-check
          </Button>
        </div>

        <div className="flex flex-col divide-y divide-border-subtle">
          {items.map((item) => {
            const isFixing = fixingId === item.id;
            const tone = SEVERITY_TONE[item.severity] || 'info';
            const severityText = SEVERITY_LABEL[item.severity] || item.severity;

            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Badge tone={tone} className="mt-0.5 shrink-0">
                    {severityText}
                  </Badge>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-fg">
                      {item.title}
                    </div>
                    <div className="text-xs text-fg-muted mt-0.5">
                      {item.description}
                    </div>
                  </div>
                </div>

                <div className="flex items-center shrink-0 sm:ml-2">
                  {item.autoFixable ? (
                    <Button
                      size="sm"
                      variant={item.severity === 'high' ? 'primary' : 'secondary'}
                      icon={
                        isFixing ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Wrench size={13} />
                        )
                      }
                      onClick={() => handleFix(item)}
                      disabled={Boolean(fixingId)}
                    >
                      {isFixing ? 'Fixing…' : item.fixLabel || 'Fix automatically'}
                    </Button>
                  ) : item.href ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={<ArrowUpRight size={14} />}
                      onClick={() => router.push(item.href)}
                      disabled={Boolean(fixingId)}
                    >
                      {item.fixLabel || 'Review'}
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default SelfHealCard;
