'use client';

import React, { memo, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import {
  Plus,
  Download,
  RefreshCw,
  Upload,
  Save,
  X,
  Edit3,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Compass,
  Loader2,
  AlertCircle,
  Menu,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import { Button, Spinner, Tooltip } from '@infinibay/harbor';

import { useAppTheme } from '@/contexts/ThemeProvider';
import { useHeaderActions } from '@/contexts/HeaderActionContext';
import { NotificationBell } from '@/components/recommendations/NotificationBell';
import { BackgroundTasksMenu } from '@/components/layout/BackgroundTasksMenu';
import { openCommandPalette } from '@/components/layout/GlobalCommandPalette';
import { UserMenu } from '@/components/layout/UserMenu';
import { InteractiveTour } from '@/components/common/InteractiveTour';
import { selectUser } from '@/state/slices/auth';
import { setThemePreference } from '@/state/slices/appSettings';
import { isOperator } from '@/lib/roles';
import {
  selectHeaderBreadcrumbs,
  selectHeaderTitle,
  selectHeaderSubtitle,
  selectHeaderActions,
  selectHeaderBackButton,
  selectHeaderSourcePath,
} from '@/state/slices/header';

const iconMap = {
  Plus,
  Download,
  RefreshCw,
  Upload,
  Save,
  X,
  Edit3,
  HelpCircle,
  ChevronLeft,
  Loader2,
  AlertCircle,
};

const SEGMENT_LABELS = {
  overview: 'Overview',
  departments: 'Departments',
  desktops: 'Desktops',
  computers: 'Desktops',
  pools: 'Pools',
  sessions: 'Sessions',
  images: 'Images & ISOs',
  blueprints: 'Blueprints',
  templates: 'Blueprints',
  applications: 'Applications',
  scripts: 'Scripts',
  users: 'Users',
  identity: 'Identity',
  policies: 'Policies',
  storage: 'Storage',
  events: 'Events',
  infrastructure: 'Infrastructure',
  hosts: 'Hosts',
  networks: 'Networks',
  settings: 'Settings',
  profile: 'Profile',
  notification: 'Notifications',
  workspace: 'My Workspace',
  new: 'New',
  vm: 'Desktop',
};

function labelForSegment(segment) {
  if (SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
  try {
    const decoded = decodeURIComponent(segment);
    return decoded.charAt(0).toUpperCase() + decoded.slice(1);
  } catch {
    return segment;
  }
}

function autoBreadcrumbsFromPath(pathname, homeHref) {
  if (!pathname || pathname === '/') return [{ label: 'Home', href: homeHref, isCurrent: true }];
  const segments = pathname.split('/').filter(Boolean);
  const crumbs = [{ label: 'Home', href: homeHref }];
  let acc = '';
  segments.forEach((segment, idx) => {
    acc += `/${segment}`;
    const isLast = idx === segments.length - 1;
    crumbs.push({
      label: labelForSegment(segment),
      href: isLast ? undefined : acc,
      isCurrent: isLast,
    });
  });
  return crumbs;
}

function harborVariant(v) {
  switch (v) {
    case 'destructive':
      return 'destructive';
    case 'outline':
    case 'secondary':
      return 'secondary';
    case 'ghost':
    case 'link':
      return 'ghost';
    default:
      return 'primary';
  }
}

function GlobalHeaderInner({ onMenuClick }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const reduxBreadcrumbs = useSelector(selectHeaderBreadcrumbs);
  const reduxTitle = useSelector(selectHeaderTitle);
  const reduxSubtitle = useSelector(selectHeaderSubtitle);
  const reduxActions = useSelector(selectHeaderActions);
  const reduxBackButton = useSelector(selectHeaderBackButton);
  const sourcePath = useSelector(selectHeaderSourcePath);
  const user = useSelector(selectUser);

  const isCurrentRouteHeader = !sourcePath || sourcePath === pathname;
  const title = isCurrentRouteHeader ? reduxTitle : '';
  const subtitle = isCurrentRouteHeader ? reduxSubtitle : null;
  const actions = isCurrentRouteHeader ? reduxActions : [];
  const backButton = isCurrentRouteHeader ? reduxBackButton : null;

  const operator = isOperator(user);
  const homeHref = operator ? '/overview' : '/workspace';
  const { resolvedTheme, setTheme } = useAppTheme();
  const { triggerAction } = useHeaderActions();
  const [tourOpen, setTourOpen] = useState(false);

  const breadcrumbs = useMemo(() => {
    if (isCurrentRouteHeader && reduxBreadcrumbs.length > 0) return reduxBreadcrumbs;
    return autoBreadcrumbsFromPath(pathname, homeHref);
  }, [isCurrentRouteHeader, reduxBreadcrumbs, pathname, homeHref]);

  const lastCrumbLabel = breadcrumbs[breadcrumbs.length - 1]?.label?.trim().toLowerCase();
  const showTitle = Boolean(title) && title.trim().toLowerCase() !== lastCrumbLabel;

  const handleToggleColorMode = () => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    dispatch(setThemePreference(next));
  };

  const handleStartGuide = () => {
    if (operator && pathname !== '/overview') {
      router.push('/overview');
      window.setTimeout(() => setTourOpen(true), 220);
    } else {
      setTourOpen(true);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 h-14 px-5 lg:px-8 flex items-center justify-between gap-3 border-b border-border-subtle bg-surface-toolbar backdrop-blur-xl shrink-0">
        {/* Left: Mobile Drawer Trigger, Back, Breadcrumbs */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onMenuClick?.()}
            className="lg:hidden p-1.5 rounded-md text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
            aria-label="Open navigation"
          >
            <Menu size={18} />
          </button>

          {backButton ? (
            <Link href={backButton.href} className="shrink-0">
              <Button variant="ghost" size="sm" icon={<ChevronLeft size={14} />}>
                {backButton.label || 'Back'}
              </Button>
            </Link>
          ) : null}

          {breadcrumbs.length > 0 ? (
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs sm:text-[13px] min-w-0 truncate"
            >
              {breadcrumbs.map((crumb, idx) => {
                const isLast = crumb.isCurrent || idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && <ChevronRight size={13} className="text-fg-subtle shrink-0" />}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="text-fg-muted hover:text-fg transition-colors truncate no-underline"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span className="font-semibold text-fg truncate">{crumb.label}</span>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          ) : null}

          {showTitle ? (
            <h1 className="text-sm font-semibold leading-tight m-0 text-fg truncate hidden md:block">
              {title}
            </h1>
          ) : null}

          {subtitle ? (
            <span className={subtitle.className || 'text-xs text-fg-muted truncate hidden xl:inline'}>
              {subtitle.text}
            </span>
          ) : null}
        </div>

        {/* Right: Ctrl+K Search, Guide, Light/Dark Toggle, Tasks, Bell, Page Actions, User Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-tour="command-search"
            onClick={openCommandPalette}
            aria-label="Open quick command palette (Ctrl+K)"
            className="hidden sm:flex items-center gap-2 h-8 px-3 rounded-md border border-border-default bg-surface-1 text-xs text-fg-muted hover:text-fg hover:border-border-strong transition-colors cursor-pointer"
          >
            <Search size={13} className="shrink-0" />
            <span className="hidden md:inline">Search or run action…</span>
            <kbd className="ml-1 rounded border border-border-subtle bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-fg-subtle">
              Ctrl+K
            </kbd>
          </button>

          {operator && (
            <Tooltip content="Start interactive walkthrough">
              <button
                type="button"
                onClick={handleStartGuide}
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-border-subtle bg-surface-1 text-xs text-fg-muted hover:text-fg hover:border-border-strong transition-colors"
                aria-label="Start interactive guide"
              >
                <Compass size={13} className="text-accent shrink-0" />
                <span className="hidden xl:inline">Guide</span>
              </button>
            </Tooltip>
          )}

          <Tooltip
            content={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            <button
              type="button"
              onClick={handleToggleColorMode}
              className="h-8 w-8 rounded-md border border-border-subtle bg-surface-1 flex items-center justify-center text-fg-muted hover:text-fg hover:border-border-strong transition-colors"
              aria-label="Toggle color theme"
            >
              {resolvedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </Tooltip>

          {/* Live background-task tracker (migrations, image builds, …). Self-hides when idle. */}
          <BackgroundTasksMenu />

          {operator ? <NotificationBell /> : null}

          {actions.map((action) => {
            const IconComponent = action.icon ? iconMap[action.icon] : null;
            const iconEl = action.loading ? (
              <Spinner size={14} />
            ) : IconComponent ? (
              <IconComponent size={14} />
            ) : undefined;
            return (
              <Button
                key={action.id}
                variant={harborVariant(action.variant)}
                size="sm"
                loading={action.loading || undefined}
                disabled={action.disabled || false}
                icon={iconEl}
                onClick={() => triggerAction(action.id)}
                title={action.tooltip}
              >
                {action.label}
              </Button>
            );
          })}

          <UserMenu />
        </div>
      </header>

      <InteractiveTour open={tourOpen} onClose={() => setTourOpen(false)} />
    </>
  );
}

export const GlobalHeader = memo(GlobalHeaderInner);
