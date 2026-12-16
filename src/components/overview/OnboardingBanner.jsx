'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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
  Circle,
  Rocket,
  X,
} from 'lucide-react';

import { useSystemStatus } from '@/hooks/useSystemStatus';

const DISMISS_KEY = 'infinibay_onboarding_dismissed';

export function OnboardingBanner({
  departmentsCount = 0,
  desktopsCount = 0,
  loading = false,
}) {
  const router = useRouter();
  const { isReady, loading: isoLoading } = useSystemStatus({ checkOnMount: true });
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(localStorage.getItem(DISMISS_KEY) === 'true');
    } catch {
      setDismissed(false);
    }
  }, []);

  const steps = [
    {
      id: 'admin',
      title: 'Admin account ready',
      description: 'You are signed in and ready to configure Infinibay.',
      done: true,
      href: null,
    },
    {
      id: 'department',
      title: 'Default department ready',
      description: 'Group desktops and policies under a department.',
      done: departmentsCount > 0,
      href: '/departments',
    },
    {
      id: 'iso',
      title: 'OS ISO uploaded',
      description: 'Add or auto-download an Ubuntu, Fedora, or Windows ISO.',
      done: Boolean(isReady),
      href: '/images?tab=isos',
    },
    {
      id: 'desktop',
      title: 'First desktop launched',
      description: 'Create and start your first virtual desktop.',
      done: desktopsCount > 0,
      href: '/desktops/new',
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const allComplete = completedCount === steps.length;

  if (dismissed || allComplete || (loading && isoLoading)) {
    return null;
  }

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, 'true');
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions)
    }
    setDismissed(true);
  };

  const progressPct = Math.round((completedCount / steps.length) * 100);

  return (
    <Card variant="default">
      <ResponsiveStack direction="col" gap={4}>
        <ResponsiveStack direction="row" justify="between" align="start" gap={3}>
          <ResponsiveStack direction="row" align="center" gap={2} wrap>
            <Rocket size={16} className="text-accent shrink-0" />
            <span className="font-semibold text-sm text-fg">
              Get ready to launch your first desktop
            </span>
            <Badge tone="info">
              {completedCount} of {steps.length} completed
            </Badge>
          </ResponsiveStack>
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

        <Progress value={progressPct} tone="sky" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {steps.map((step, index) => {
            const clickable = Boolean(step.href);
            return (
              <button
                key={step.id}
                type="button"
                disabled={!clickable}
                onClick={() => {
                  if (step.href) router.push(step.href);
                }}
                className={[
                  'text-left rounded-md border px-3 py-2.5 transition-colors flex flex-col gap-1',
                  step.done
                    ? 'border-success/25 bg-success/5'
                    : 'border-white/10 bg-white/[0.02]',
                  clickable
                    ? 'cursor-pointer hover:border-accent/50 hover:bg-white/[0.05]'
                    : 'cursor-default',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {step.done ? (
                      <CheckCircle2 size={15} className="text-success shrink-0" />
                    ) : (
                      <Circle size={15} className="text-fg-muted shrink-0" />
                    )}
                    <span
                      className={[
                        'text-xs font-medium truncate',
                        step.done ? 'text-fg-muted line-through' : 'text-fg',
                      ].join(' ')}
                    >
                      {index + 1}. {step.title}
                    </span>
                  </div>
                  {clickable && !step.done ? (
                    <ArrowRight size={13} className="text-fg-muted shrink-0" />
                  ) : null}
                </div>
                <span className="text-xs text-fg-muted leading-snug pl-6">
                  {step.description}
                </span>
              </button>
            );
          })}
        </div>
      </ResponsiveStack>
    </Card>
  );
}

export default OnboardingBanner;
