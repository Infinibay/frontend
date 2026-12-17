'use client';

import { memo, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSelector } from 'react-redux';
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
  Loader2,
  AlertCircle,
  Menu,
  Search,
} from 'lucide-react';
import {
  AppHeader,
  Breadcrumbs,
  Button,
  IconButton,
  ResponsiveStack,
  Spinner,
} from '@infinibay/harbor';

import { useHelp } from '@/hooks/useHelp';
import { HelpSheet } from '@/components/layout/HelpSheet';
import { useHeaderActions } from '@/contexts/HeaderActionContext';
import { NotificationBell } from '@/components/recommendations/NotificationBell';
import { BackgroundTasksMenu } from '@/components/layout/BackgroundTasksMenu';
import { openCommandPalette } from '@/components/layout/GlobalCommandPalette';
import { UserMenu } from '@/components/layout/UserMenu';
import { selectUser } from '@/state/slices/auth';
import { isOperator } from '@/lib/roles';
import {
  selectHeaderBreadcrumbs,
  selectHeaderTitle,
  selectHeaderSubtitle,
  selectHeaderActions,
  selectHeaderHelpTooltip,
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

/**
 * Friendly labels for path segments in auto-breadcrumbs.
 * Unknown segments get capitalized as-is.
 */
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
  workspace: 'Workspace',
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

function autoBreadcrumbsFromPath(pathname) {
  if (!pathname || pathname === '/') return [];
  const segments = pathname.split('/').filter(Boolean);
  const crumbs = [{ label: 'Home', href: '/' }];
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
  const reduxBreadcrumbs = useSelector(selectHeaderBreadcrumbs);
  const reduxTitle = useSelector(selectHeaderTitle);
  const reduxSubtitle = useSelector(selectHeaderSubtitle);
  const reduxActions = useSelector(selectHeaderActions);
  const reduxHelpTooltip = useSelector(selectHeaderHelpTooltip);
  const reduxBackButton = useSelector(selectHeaderBackButton);
  const sourcePath = useSelector(selectHeaderSourcePath);
  const user = useSelector(selectUser);

  // Only consume Redux header state if it belongs to the current route;
  // otherwise fall back to auto-generated breadcrumbs so stale headers never leak.
  const isCurrentRouteHeader = !sourcePath || sourcePath === pathname;
  const title = isCurrentRouteHeader ? reduxTitle : '';
  const subtitle = isCurrentRouteHeader ? reduxSubtitle : null;
  const actions = isCurrentRouteHeader ? reduxActions : [];
  const helpTooltip = isCurrentRouteHeader ? reduxHelpTooltip : null;
  const backButton = isCurrentRouteHeader ? reduxBackButton : null;

  const operator = isOperator(user);
  const { helpConfig } = useHelp();
  const { triggerAction } = useHeaderActions();
  const [helpSheetOpen, setHelpSheetOpen] = useState(false);

  const breadcrumbs = useMemo(() => {
    if (isCurrentRouteHeader && reduxBreadcrumbs.length > 0) return reduxBreadcrumbs;
    return autoBreadcrumbsFromPath(pathname);
  }, [isCurrentRouteHeader, reduxBreadcrumbs, pathname]);

  const lastCrumbLabel = breadcrumbs[breadcrumbs.length - 1]?.label?.trim().toLowerCase();
  const showTitle = Boolean(title) && title.trim().toLowerCase() !== lastCrumbLabel;

  const left = (
    <ResponsiveStack direction="row" gap={3} align="center">
      {/* Hamburger: opens the nav drawer below lg, where the static sidebar
          is hidden. Hidden on lg+ where the sidebar is always present. */}
      <span className="lg:hidden">
        <IconButton
          variant="ghost"
          size="sm"
          icon={<Menu size={16} />}
          onClick={() => onMenuClick?.()}
          label="Open navigation"
        />
      </span>

      {backButton ? (
        <Link href={backButton.href}>
          <Button variant="ghost" size="sm" icon={<ChevronLeft size={14} />}>
            {backButton.label || 'Back'}
          </Button>
        </Link>
      ) : null}

      {breadcrumbs.length > 0 ? (
        <Breadcrumbs
          items={breadcrumbs.map((c) => ({
            label: c.label,
            href: c.isCurrent ? undefined : c.href,
          }))}
        />
      ) : null}

      {/* The page <h1>. Avoid duplicating the leaf breadcrumb when both match. */}
      {showTitle ? (
        <h1 className="text-base font-semibold leading-tight m-0 truncate">
          {title}
        </h1>
      ) : null}

      {subtitle ? (
        <span className={subtitle.className || 'text-sm text-fg-muted truncate'}>
          {subtitle.text}
        </span>
      ) : null}
    </ResponsiveStack>
  );

  const right = (
    <ResponsiveStack direction="row" gap={2} align="center">
      <button
        type="button"
        onClick={openCommandPalette}
        aria-label="Open quick command palette (Ctrl+K)"
        title="Quick actions & search (Ctrl+K)"
        className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] hover:border-white/20 px-2.5 py-1 text-xs text-fg-muted hover:text-fg transition-colors cursor-pointer"
      >
        <Search size={13} className="shrink-0" />
        <span className="hidden md:inline">Quick search…</span>
        <kbd className="hidden sm:inline-flex items-center rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-mono text-fg-muted">
          Ctrl+K
        </kbd>
      </button>

      {/* Live background-task tracker (migrations, …). Self-hides when idle; sits to
          the LEFT of the notification bell. */}
      <BackgroundTasksMenu />

      {operator ? <NotificationBell /> : null}

      {helpConfig ? (
        <IconButton
          variant="ghost"
          size="sm"
          icon={<HelpCircle size={14} />}
          onClick={() => setHelpSheetOpen(true)}
          label={helpTooltip || 'Help'}
          title={helpTooltip || 'Help'}
        />
      ) : null}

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
    </ResponsiveStack>
  );

  return (
    <>
      <AppHeader left={left} right={right} />
      <HelpSheet
        open={helpSheetOpen}
        onOpenChange={setHelpSheetOpen}
        config={helpConfig}
      />
    </>
  );
}

export const GlobalHeader = memo(GlobalHeaderInner);
