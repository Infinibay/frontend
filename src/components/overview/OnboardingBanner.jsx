'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import {
  Badge,
  Button,
  Card,
  Progress,
  ResponsiveStack,
} from '@infinibay/harbor';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Disc,
  Monitor,
  Rocket,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';

import { useSystemStatus } from '@/hooks/useSystemStatus';

const DISMISS_KEY = 'infinibay_onboarding_dismissed';
const COLLAPSE_KEY = 'infinibay_onboarding_collapsed';
const MANUAL_STEPS_KEY = 'infinibay_onboarding_steps_v2';

function readStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredValue(key, value) {
  try {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  } catch {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
}

export function OnboardingBanner({
  desktopsCount = 0,
  loading = false,
}) {
  const router = useRouter();
  const { isReady, hasAnyISO, loading: isoLoading } = useSystemStatus({
    checkOnMount: true,
  });

  const machines = useSelector((s) => s.vms?.items || []);
  const departments = useSelector((s) => s.departments?.items || []);

  // Start hidden until localStorage is read to prevent hydration flicker.
  const [hydrated, setHydrated] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [manualDone, setManualDone] = useState({});

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === 'true');
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === 'true');
      setManualDone(readStoredJson(MANUAL_STEPS_KEY, {}));
    } catch {
      setDismissed(false);
      setCollapsed(false);
      setManualDone({});
    } finally {
      setHydrated(true);
    }
  }, []);

  const hasDesktops = machines.length > 0 || desktopsCount > 0;
  const isoReady = Boolean(isReady || hasAnyISO || hasDesktops);

  const firstVm = machines[0] || null;
  const firstDepartmentName =
    firstVm?.department?.name || departments[0]?.name || 'Default';

  const protectionHref = firstVm
    ? `/departments/${encodeURIComponent(firstDepartmentName)}/desktops/${firstVm.id}?tab=backups`
    : `/departments/${encodeURIComponent(firstDepartmentName)}?tab=security`;

  const toggleManualStep = useCallback((stepId) => {
    setManualDone((prev) => {
      const next = { ...prev, [stepId]: !prev[stepId] };
      writeStoredValue(MANUAL_STEPS_KEY, next);
      return next;
    });
  }, []);

  const markManualStepDone = useCallback((stepId) => {
    setManualDone((prev) => {
      if (prev[stepId]) return prev;
      const next = { ...prev, [stepId]: true };
      writeStoredValue(MANUAL_STEPS_KEY, next);
      return next;
    });
  }, []);

  const steps = useMemo(
    () => [
      {
        id: 'iso',
        title: 'Base OS ISO ready',
        description: 'Upload or auto-download an Ubuntu, Fedora, or Windows ISO.',
        done: isoReady,
        manual: false,
        href: '/images?tab=isos',
        ctaLabel: 'Manage ISOs',
        icon: Disc,
      },
      {
        id: 'desktop',
        title: 'Create your first Desktop',
        description: 'Provision and launch your first virtual desktop.',
        done: hasDesktops,
        manual: false,
        href: '/desktops/new',
        ctaLabel: 'New Desktop',
        icon: Monitor,
      },
      {
        id: 'tweaks',
        title: 'Optimize with 1-Click Starter Tweaks',
        description: 'Apply starter packs & performance tweaks in one click.',
        done: Boolean(manualDone.tweaks),
        manual: true,
        href: '/scripts',
        ctaLabel: 'Open Tweaks',
        icon: Sparkles,
      },
      {
        id: 'protection',
        title: 'Set up Automatic Backups & Protection',
        description: firstVm
          ? `Schedule backups on ${firstVm.name} or review firewall rules.`
          : `Review ${firstDepartmentName} firewall rules & backup schedules.`,
        done: Boolean(manualDone.protection),
        manual: true,
        href: protectionHref,
        ctaLabel: firstVm ? 'Configure Backups' : 'Review Firewall',
        icon: ShieldCheck,
      },
    ],
    [isoReady, hasDesktops, manualDone, firstVm, firstDepartmentName, protectionHref],
  );

  const completedCount = steps.filter((s) => s.done).length;
  const allComplete = completedCount === steps.length;
  const progressPct = Math.round((completedCount / steps.length) * 100);

  // Auto-collapse once all 4 steps are done so /overview stays uncluttered,
  // while still letting the user re-expand or dismiss permanently.
  const isCollapsed = collapsed || (allComplete && !manualDone._expandedAfterComplete);

  if (!hydrated || dismissed || (loading && isoLoading)) {
    return null;
  }

  const handleToggleCollapse = () => {
    if (allComplete) {
      const nextExpanded = !manualDone._expandedAfterComplete;
      setManualDone((prev) => ({ ...prev, _expandedAfterComplete: nextExpanded }));
      setCollapsed(!nextExpanded);
      return;
    }
    const next = !collapsed;
    setCollapsed(next);
    writeStoredValue(COLLAPSE_KEY, String(next));
  };

  const handleDismiss = () => {
    writeStoredValue(DISMISS_KEY, 'true');
    setDismissed(true);
  };

  const handleStepNavigate = (step) => {
    if (step.manual) {
      markManualStepDone(step.id);
    }
    if (step.href) {
      router.push(step.href);
    }
  };

  return (
    <Card variant="default">
      <ResponsiveStack direction="col" gap={isCollapsed ? 0 : 4}>
        <ResponsiveStack
          direction={{ base: 'col', sm: 'row' }}
          justify="between"
          align={{ base: 'start', sm: 'center' }}
          gap={2}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <Rocket
              size={16}
              className={allComplete ? 'text-success shrink-0' : 'text-accent shrink-0'}
            />
            <span className="font-semibold text-sm text-fg">
              {allComplete
                ? 'Quick-start setup complete'
                : 'Get started with Infinibay'}
            </span>
            <Badge tone={allComplete ? 'success' : 'info'} className="whitespace-nowrap">
              {completedCount} of {steps.length} completed
            </Badge>
            {isCollapsed && !allComplete ? (
              <div className="w-24 hidden sm:block">
                <Progress value={progressPct} tone="sky" />
              </div>
            ) : null}
          </div>

          <ResponsiveStack direction="row" align="center" gap={1} className="shrink-0">
            <Button
              size="sm"
              variant="ghost"
              icon={isCollapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
              onClick={handleToggleCollapse}
              aria-expanded={!isCollapsed}
              aria-label={
                isCollapsed
                  ? 'Expand setup checklist'
                  : 'Collapse setup checklist'
              }
            >
              {isCollapsed ? 'Expand' : 'Collapse'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              icon={<X size={14} />}
              onClick={handleDismiss}
              aria-label="Dismiss onboarding checklist"
            >
              Dismiss
            </Button>
          </ResponsiveStack>
        </ResponsiveStack>

        {!isCollapsed ? (
          <>
            <Progress value={progressPct} tone={allComplete ? 'emerald' : 'sky'} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {steps.map((step, index) => {
                const StepIcon = step.icon;
                return (
                  <div
                    key={step.id}
                    className={[
                      'rounded-md border px-3 py-2.5 transition-colors flex flex-col justify-between gap-2',
                      step.done
                        ? 'border-success/25 bg-success/5'
                        : 'border-white/10 bg-white/[0.02] hover:border-accent/50 hover:bg-white/[0.05]',
                    ].join(' ')}
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {step.manual ? (
                            <button
                              type="button"
                              onClick={() => toggleManualStep(step.id)}
                              className="shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                              title={
                                step.done
                                  ? 'Mark step as incomplete'
                                  : 'Mark step as completed'
                              }
                              aria-label={
                                step.done
                                  ? `Mark "${step.title}" as incomplete`
                                  : `Mark "${step.title}" as completed`
                              }
                            >
                              {step.done ? (
                                <CheckCircle2 size={15} className="text-success" />
                              ) : (
                                <Circle
                                  size={15}
                                  className="text-fg-muted hover:text-accent transition-colors"
                                />
                              )}
                            </button>
                          ) : step.done ? (
                            <CheckCircle2 size={15} className="text-success shrink-0" />
                          ) : (
                            <Circle size={15} className="text-fg-muted shrink-0" />
                          )}
                          <span
                            className={[
                              'text-xs font-medium leading-snug',
                              step.done ? 'text-fg-muted line-through' : 'text-fg',
                            ].join(' ')}
                          >
                            {index + 1}. {step.title}
                          </span>
                        </div>
                        <StepIcon size={13} className="text-fg-muted shrink-0 mt-0.5" />
                      </div>
                      <span className="text-xs text-fg-muted leading-snug pl-6">
                        {step.description}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pl-6 pt-1">
                      <button
                        type="button"
                        onClick={() => handleStepNavigate(step)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer"
                      >
                        <span>{step.ctaLabel}</span>
                        <ArrowRight size={12} />
                      </button>
                      {step.manual && !step.done ? (
                        <button
                          type="button"
                          onClick={() => toggleManualStep(step.id)}
                          className="text-[11px] text-fg-muted hover:text-fg cursor-pointer"
                        >
                          Mark done
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
      </ResponsiveStack>
    </Card>
  );
}

export default OnboardingBanner;
