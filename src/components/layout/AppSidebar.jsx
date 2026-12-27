'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import {
  LayoutDashboard,
  Building2,
  Monitor,
  Blocks,
  Package,
  FileCode,
  Users,
  Activity,
  Server,
  Settings,
  LogOut,
  UserCircle,
  Layers,
  PlayCircle,
  Fingerprint,
  HardDrive,
  ShieldCheck,
  Image as ImageIcon,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { Avatar, Drawer, Tooltip } from '@infinibay/harbor';

import { selectAppSettings } from '@/state/slices/appSettings';
import { selectFeatureFlags } from '@/state/slices/featureFlags';
import { formatRoleLabel, isEndUserView } from '@/lib/roles';
import { useMyPermissionsQuery } from '@/gql/hooks';
import { resourceForNavId } from '@/lib/permissions';
import {
  getExperimentalFeaturesEnabled,
  subscribeExperimentalFeatures,
} from '@/utils/experimentalFeatures';

const SIDEBAR_COLLAPSE_KEY = 'infinibay:sidebar-collapsed';

const SECTION_ORDER = ['Compute', 'Catalog', 'Access', 'System'];

const OPERATOR_NAV_ITEMS = [
  { id: 'overview',       section: 'Compute', href: '/overview',       icon: <LayoutDashboard size={16} />, label: 'Overview' },
  { id: 'desktops',       section: 'Compute', href: '/desktops',       icon: <Monitor size={16} />,         label: 'Desktops' },
  { id: 'departments',    section: 'Compute', href: '/departments',    icon: <Building2 size={16} />,       label: 'Departments' },
  { id: 'pools',          section: 'Compute', href: '/pools',          icon: <Layers size={16} />,          label: 'Pools' },
  { id: 'sessions',       section: 'Compute', href: '/sessions',       icon: <PlayCircle size={16} />,      label: 'Sessions',    preview: true },
  { id: 'blueprints',     section: 'Catalog', href: '/blueprints',     icon: <Blocks size={16} />,          label: 'Blueprints' },
  { id: 'images',         section: 'Catalog', href: '/images',         icon: <ImageIcon size={16} />,       label: 'Images & ISOs' },
  { id: 'applications',   section: 'Catalog', href: '/applications',   icon: <Package size={16} />,         label: 'Applications' },
  { id: 'scripts',        section: 'Catalog', href: '/scripts',        icon: <FileCode size={16} />,        label: 'Scripts' },
  { id: 'users',          section: 'Access',  href: '/users',          icon: <Users size={16} />,           label: 'Users' },
  { id: 'identity',       section: 'Access',  href: '/identity',       icon: <Fingerprint size={16} />,     label: 'Identity',    preview: true },
  { id: 'policies',       section: 'Access',  href: '/policies',       icon: <ShieldCheck size={16} />,     label: 'Policies',    preview: true },
  { id: 'storage',        section: 'System',  href: '/storage',        icon: <HardDrive size={16} />,       label: 'Storage',     preview: true, featureFlag: 'storage' },
  { id: 'events',         section: 'System',  href: '/events',         icon: <Activity size={16} />,        label: 'Events' },
  { id: 'infrastructure', section: 'System',  href: '/infrastructure', icon: <Server size={16} />,          label: 'Infrastructure' },
  { id: 'settings',       section: 'System',  href: '/settings',       icon: <Settings size={16} />,        label: 'Settings' },
];

const END_USER_NAV_ITEMS = [
  { id: 'workspace', href: '/workspace', icon: <Monitor size={16} />,    label: 'My Workspace' },
  { id: 'profile',   href: '/profile',   icon: <UserCircle size={16} />, label: 'Profile & Access' },
];

function navFor(user, allowedResources) {
  return isEndUserView(user, allowedResources) ? END_USER_NAV_ITEMS : OPERATOR_NAV_ITEMS;
}

function filterAllowedNav(items, allowedResources) {
  if (!allowedResources) return items;
  const allowed = new Set(allowedResources);
  return items.filter((item) => {
    const resource = resourceForNavId(item.id);
    return allowed.has(resource);
  });
}

function filterEnabledFlags(items, flags) {
  return items.filter((item) => {
    if (!item.featureFlag) return true;
    return !!flags?.[item.featureFlag];
  });
}

function filterPreviewItems(items, experimentalEnabled) {
  if (experimentalEnabled) return items;
  return items.filter((item) => !item.preview);
}

function activeId(items, pathname) {
  if (!pathname) return null;
  for (const item of items) {
    if (pathname === item.href) return item.id;
    if (item.id === 'settings') {
      if (pathname.startsWith('/settings/')) return item.id;
      continue;
    }
    if (pathname.startsWith(item.href + '/')) return item.id;
  }
  return null;
}

function buildGroups(items) {
  const bySection = new Map();
  for (const it of items) {
    const key = it.section || '';
    if (!bySection.has(key)) bySection.set(key, []);
    bySection.get(key).push(it);
  }
  const groups = [];
  for (const key of ['', ...SECTION_ORDER]) {
    const list = bySection.get(key);
    if (!list?.length) continue;
    groups.push({ label: key || undefined, items: list });
  }
  return groups;
}

const AppSidebarInner = React.forwardRef(function AppSidebar(
  { user, onLogOut, mobileOpen = false, onMobileClose },
  _ref,
) {
  const pathname = usePathname();
  const router = useRouter();
  const appSettings = useSelector(selectAppSettings);
  const featureFlags = useSelector(selectFeatureFlags);
  const [experimentalEnabled, setExperimentalEnabled] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setExperimentalEnabled(getExperimentalFeaturesEnabled());
    return subscribeExperimentalFeatures(setExperimentalEnabled);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_COLLAPSE_KEY);
      if (saved === 'true') setCollapsed(true);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSE_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  const { data: permissionsData } = useMyPermissionsQuery({
    skip: !user,
    fetchPolicy: 'cache-and-network',
  });
  const allowedResources = permissionsData?.myPermissions?.allowedResources;

  useEffect(() => {
    if (mobileOpen) onMobileClose?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mql = window.matchMedia('(min-width: 1024px)');
    const handleChange = (e) => {
      if (e.matches) onMobileClose?.();
    };
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, [onMobileClose]);

  const logoSrc = appSettings?.logoUrl || '/images/logo.svg';
  const isExternalLogo =
    !!appSettings?.logoUrl && /^(https?:)?\/\//.test(appSettings.logoUrl);
  const isUnoptimizedLogo = isExternalLogo || logoSrc.toLowerCase().endsWith('.svg');

  const navItems = useMemo(
    () =>
      filterPreviewItems(
        filterEnabledFlags(
          filterAllowedNav(navFor(user, allowedResources), allowedResources),
          featureFlags,
        ),
        experimentalEnabled,
      ),
    [allowedResources, user, featureFlags, experimentalEnabled],
  );

  const groups = useMemo(() => buildGroups(navItems), [navItems]);
  const selected = activeId(navItems, pathname);
  const homeHref = isEndUserView(user, allowedResources) ? '/workspace' : '/overview';

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : '';

  const renderSidebarContent = (isCollapsed, isMobileDrawer = false) => (
    <div className="flex flex-col h-full select-none">
      {/* Header: Official Infinibay Logo + Collapse Toggle */}
      <div
        className={`h-[64px] pt-2 pb-1 flex items-center justify-between transition-[padding] duration-200 ease-out shrink-0 ${
          isCollapsed ? 'px-4' : 'px-3'
        }`}
      >
        <div
          aria-hidden={isCollapsed || undefined}
          className={`overflow-hidden transition-[max-width,opacity,transform] duration-200 ease-out ${
            isCollapsed
              ? 'max-w-0 opacity-0 -translate-x-2 scale-95 pointer-events-none'
              : 'max-w-[116px] opacity-100 translate-x-0 scale-100'
          }`}
        >
          <Link
            href={homeHref}
            tabIndex={isCollapsed ? -1 : 0}
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded p-0.5 inline-flex items-center whitespace-nowrap"
            aria-label={appSettings?.brandName || 'Infinibay Home'}
          >
            <Image
              src={logoSrc}
              alt={appSettings?.brandName || 'Infinibay'}
              width={106}
              height={44}
              className={appSettings?.logoUrl ? '' : 'infinibay-logo'}
              style={{ width: '106px', height: 'auto', minWidth: '106px' }}
              unoptimized={isUnoptimizedLogo}
              priority
            />
          </Link>
        </div>

        {!isMobileDrawer && (
          <Tooltip content={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            <button
              type="button"
              data-tour="sidebar-collapse"
              onClick={toggleCollapsed}
              className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
            </button>
          </Tooltip>
        )}
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-2.5 py-2 space-y-5">
        {groups.map((group, gi) => (
          <div key={group.label || `group-${gi}`} className="space-y-1">
            {group.label && !isCollapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-fg-subtle">
                {group.label}
              </div>
            )}
            {group.label && isCollapsed && gi > 0 && (
              <div className="mx-2 my-2 border-t border-border-subtle" />
            )}
            {group.items.map((item) => {
              const active = selected === item.id;
              const linkEl = (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => {
                    if (isMobileDrawer) onMobileClose?.();
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full flex items-center ${
                    isCollapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-2.5 py-2'
                  } rounded-md text-[13px] font-medium transition-colors no-underline ${
                    active
                      ? 'bg-accent/15 text-accent font-semibold'
                      : 'text-fg-muted hover:text-fg hover:bg-surface-2/80'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={active ? 'text-accent shrink-0' : 'text-fg-subtle shrink-0'}>
                      {item.icon}
                    </span>
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCollapsed && item.preview && (
                    <span className="text-[9px] uppercase tracking-wider font-semibold text-fg-subtle bg-surface-3/70 rounded px-1.5 py-px">
                      Beta
                    </span>
                  )}
                </Link>
              );

              return isCollapsed ? (
                <Tooltip key={item.id} content={item.label}>
                  <div>{linkEl}</div>
                </Tooltip>
              ) : (
                linkEl
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer: User Profile + Sign Out */}
      <div className="p-2.5 border-t border-border-subtle space-y-1 shrink-0">
        {user ? (
          <button
            type="button"
            onClick={() => {
              router.push('/profile');
              if (isMobileDrawer) onMobileClose?.();
            }}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center p-1.5' : 'gap-2.5 px-2 py-2'
            } rounded-md hover:bg-surface-2 transition-colors text-left`}
            title={isCollapsed ? displayName : undefined}
          >
            <Avatar name={displayName} size="sm" />
            {!isCollapsed && (
              <div className="min-w-0">
                <div className="text-xs font-semibold text-fg truncate">{displayName}</div>
                {user.role ? (
                  <div className="text-[11px] text-fg-muted truncate">
                    {formatRoleLabel(user.role)}
                  </div>
                ) : null}
              </div>
            )}
          </button>
        ) : null}

        {isCollapsed ? (
          <Tooltip content="Sign out">
            <button
              type="button"
              onClick={() => onLogOut?.()}
              className="w-full flex items-center justify-center p-2 rounded-md text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
              aria-label="Sign out"
            >
              <LogOut size={15} />
            </button>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={() => onLogOut?.()}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-fg-muted hover:text-fg hover:bg-surface-2 transition-colors"
          >
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Collapsible Desktop Sidebar (236px <-> 64px) */}
      <aside
        className={`hidden lg:flex flex-col sticky top-0 h-screen shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[64px]' : 'w-[236px]'
        }`}
      >
        {renderSidebarContent(collapsed, false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <Drawer
        open={!!mobileOpen}
        onClose={() => onMobileClose?.()}
        side="left"
        size={260}
      >
        <div className="h-full bg-surface-panel text-fg">
          {renderSidebarContent(false, true)}
        </div>
      </Drawer>
    </>
  );
});

const AppSidebar = React.memo(AppSidebarInner);
export { AppSidebar };
