'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { CommandPalette } from '@infinibay/harbor';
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
  Bell,
  Plus,
  RefreshCw,
  LogOut,
  UserCircle,
  Disc,
  Layers,
  Shield,
  KeyRound,
  Terminal,
  Sparkles,
  Stethoscope,
  Download,
  HardDrive,
  Sun,
  Moon,
} from 'lucide-react';

import auth from '@/utils/auth';
import { useMyPermissionsQuery } from '@/gql/hooks';
import { isHrefAllowed } from '@/lib/permissions';
import { useAppTheme } from '@/contexts/ThemeProvider';
import { setThemePreference } from '@/state/slices/appSettings';

export const OPEN_COMMAND_PALETTE_EVENT = 'infinibay:open-command-palette';
export const OPEN_DESKTOP_DIAGNOSTICS_EVENT = 'infinibay:open-desktop-diagnostics';

export function openCommandPalette() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_COMMAND_PALETTE_EVENT));
  }
}

const COMMAND_PATHS = {
  'action-new-desktop': '/desktops/new',
  'action-quick-tweaks': '/scripts',
  'action-os-iso': '/images',
  'action-manage-pools': '/pools',
  'action-review-alerts': '/notification',
  'action-new-department': '/departments',
  'nav-overview': '/overview',
  'nav-departments': '/departments',
  'nav-desktops': '/desktops',
  'nav-pools': '/pools',
  'nav-sessions': '/sessions',
  'nav-images': '/images',
  'nav-blueprints': '/blueprints',
  'nav-applications': '/applications',
  'nav-scripts': '/scripts',
  'nav-users': '/users',
  'nav-identity': '/identity',
  'nav-policies': '/policies',
  'nav-storage': '/storage',
  'nav-events': '/events',
  'nav-infrastructure': '/infrastructure',
  'nav-settings': '/settings',
  'nav-notifications': '/notification',
  'nav-profile': '/profile',
};

export function GlobalCommandPalette() {
  const router = useRouter();
  const pathname = usePathname() || '';
  const dispatch = useDispatch();
  const { resolvedTheme, setTheme } = useAppTheme();
  const [open, setOpen] = useState(false);
  const { data: permissionsData } = useMyPermissionsQuery({
    fetchPolicy: 'cache-and-network',
  });
  const allowedResources = permissionsData?.myPermissions?.allowedResources;

  const desktops = useSelector((s) => s.vms?.items || []);
  const departments = useSelector((s) => s.departments?.items || []);
  const templates = useSelector((s) => s.templates?.items || []);
  const users = useSelector((s) => s.users?.items || []);

  useEffect(() => {
    const onKey = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setOpen((s) => !s);
      }
    };
    const onOpenEvent = () => setOpen(true);

    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    };
  }, []);

  const go = useCallback(
    (href) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  const handleToggleTheme = useCallback(() => {
    const next = resolvedTheme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    dispatch(setThemePreference(next));
    setOpen(false);
  }, [resolvedTheme, setTheme, dispatch]);

  const handleLogout = useCallback(async () => {
    setOpen(false);
    await auth.logout();
    router.replace('/auth/sign-in');
  }, [router]);

  const handleReload = useCallback(() => {
    setOpen(false);
    if (typeof window !== 'undefined') window.location.reload();
  }, []);

  const desktopDetailBasePath = useMemo(() => {
    const direct = pathname.match(/^\/desktops\/([^/]+)\/?$/);
    if (direct && direct[1] !== 'new') {
      return `/desktops/${direct[1]}`;
    }
    const scoped = pathname.match(/^\/departments\/([^/]+)\/desktops\/([^/]+)\/?$/);
    if (scoped && scoped[2] !== 'new') {
      return `/departments/${scoped[1]}/desktops/${scoped[2]}`;
    }
    return null;
  }, [pathname]);

  const quickActionCommands = useMemo(() => {
    const actions = [];
    if (desktopDetailBasePath) {
      actions.push({
        id: 'action-open-desktop-diagnostics',
        label: 'Open Desktop Diagnostics',
        description: 'Inspect all 6 layers, toggle Debug Mode, or export a Zero-PII support bundle',
        section: 'Quick Actions',
        icon: <Stethoscope size={14} />,
        keywords: [
          'diagnostics',
          'debug',
          'bundle',
          'troubleshoot',
          'health',
          'logs',
          'zero-pii',
          'support',
        ],
        path: desktopDetailBasePath,
        action: () => {
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent(OPEN_DESKTOP_DIAGNOSTICS_EVENT));
          }
          go(`${desktopDetailBasePath}?tab=diagnostics`);
        },
      });
    }
    actions.push(
      {
        id: 'action-new-desktop',
        label: 'New Desktop',
        description: 'Provision and launch a new virtual desktop',
        section: 'Quick Actions',
        icon: <Plus size={14} />,
        keywords: ['create', 'new', 'vm', 'desktop', 'provision', 'computer', 'launch'],
        action: () => go('/desktops/new'),
      },
      {
        id: 'action-quick-tweaks',
        label: 'Quick Tweaks & Scripts',
        description: 'Run OS optimizations, maintenance scripts, and tweaks',
        section: 'Quick Actions',
        icon: <Sparkles size={14} />,
        keywords: ['tweaks', 'optimize', 'scripts', 'automation', 'quick', 'maintenance'],
        action: () => go('/scripts'),
      },
      {
        id: 'action-os-iso',
        label: 'Upload / Download OS ISO',
        description: 'Add or auto-download Ubuntu, Fedora, or Windows ISOs',
        section: 'Quick Actions',
        icon: <Download size={14} />,
        keywords: ['iso', 'upload', 'download', 'os', 'ubuntu', 'fedora', 'windows', 'image'],
        action: () => go('/images?tab=isos'),
      },
      {
        id: 'action-manage-pools',
        label: 'Manage Pools',
        description: 'Create and scale pooled virtual desktops',
        section: 'Quick Actions',
        icon: <Layers size={14} />,
        keywords: ['pools', 'manage', 'vdi', 'group', 'autoscaling', 'desktop pool', 'ready'],
        action: () => go('/pools'),
      },
      {
        id: 'action-review-alerts',
        label: 'Review Alerts & Recommendations',
        description: 'Check system alerts, warnings, and optimization tips',
        section: 'Quick Actions',
        icon: <Bell size={14} />,
        keywords: ['alerts', 'recommendations', 'notifications', 'warnings', 'health', 'issues'],
        action: () => go('/notification'),
      },
    );
    return actions;
  }, [desktopDetailBasePath, go]);

  const resourceCommands = useMemo(() => {
    const out = [];
    for (const d of desktops) {
      const deptName = d.department?.name || d.departmentName;
      const dest = deptName
        ? `/departments/${encodeURIComponent(deptName)}/desktops/${d.id}`
        : `/desktops/${d.id}`;
      const meta = [deptName, d.status, d.configuration?.os || d.os]
        .filter(Boolean)
        .join(' · ');
      out.push({
        id: `desktop-${d.id}`,
        label: d.name,
        description: meta ? `Desktop · ${meta}` : 'Desktop',
        section: 'Desktops',
        icon: <Monitor size={14} />,
        keywords: [
          'vm',
          'desktop',
          deptName,
          d.status,
          d.configuration?.os,
          d.os,
          d.localIP,
          d.publicIP,
        ].filter(Boolean),
        path: dest,
        action: () => go(dest),
      });
    }
    for (const d of departments) {
      const count = d.vmCount ?? d.vms?.length;
      out.push({
        id: `department-${d.id}`,
        label: d.name,
        description:
          typeof count === 'number'
            ? `Department · ${count} desktop${count === 1 ? '' : 's'}`
            : 'Department',
        section: 'Departments',
        icon: <Building2 size={14} />,
        keywords: ['department', 'dept', 'team', 'firewall', d.name].filter(Boolean),
        path: `/departments/${encodeURIComponent(d.name)}`,
        action: () => go(`/departments/${encodeURIComponent(d.name)}`),
      });
    }
    for (const t of templates) {
      out.push({
        id: `blueprint-${t.id}`,
        label: t.name,
        description: `Blueprint · ${t.cores}c · ${t.ram} GB`,
        section: 'Blueprints',
        icon: <Blocks size={14} />,
        path: '/blueprints',
        action: () => go('/blueprints'),
      });
    }
    for (const u of users) {
      const name = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email;
      if (!name) continue;
      out.push({
        id: `user-${u.id}`,
        label: name,
        description: u.email ? `User · ${u.email}` : 'User',
        section: 'Users',
        icon: <Users size={14} />,
        keywords: [u.email, u.role].filter(Boolean),
        path: '/users',
        action: () => go('/users'),
      });
    }
    return out;
  }, [desktops, departments, templates, users, go]);

  const allCommands = useMemo(
    () => [
      ...quickActionCommands,
      ...resourceCommands,
      {
        id: 'nav-overview',
        label: 'Go to Overview',
        section: 'Navigate',
        icon: <LayoutDashboard size={14} />,
        keywords: ['home', 'dashboard', 'start'],
        action: () => go('/overview'),
      },
      {
        id: 'nav-desktops',
        label: 'Go to Desktops',
        section: 'Navigate',
        icon: <Monitor size={14} />,
        keywords: ['vm', 'virtual', 'machines', 'computers', 'hosts'],
        action: () => go('/desktops'),
      },
      {
        id: 'nav-departments',
        label: 'Go to Departments',
        section: 'Navigate',
        icon: <Building2 size={14} />,
        keywords: ['dept', 'teams', 'org', 'unit'],
        action: () => go('/departments'),
      },
      {
        id: 'nav-pools',
        label: 'Go to Pools',
        section: 'Navigate',
        icon: <Layers size={14} />,
        keywords: ['pool', 'desktop pool', 'group', 'vdi'],
        action: () => go('/pools'),
      },
      {
        id: 'nav-sessions',
        label: 'Go to Sessions',
        section: 'Navigate',
        icon: <Terminal size={14} />,
        keywords: ['agent', 'connections', 'live', 'infinibay agent'],
        action: () => go('/sessions'),
      },
      {
        id: 'nav-blueprints',
        label: 'Go to Blueprints',
        section: 'Navigate',
        icon: <Blocks size={14} />,
        keywords: ['template', 'config', 'preset', 'recipe', 'os'],
        action: () => go('/blueprints'),
      },
      {
        id: 'nav-images',
        label: 'Go to Images & ISOs',
        section: 'Navigate',
        icon: <Disc size={14} />,
        keywords: ['golden', 'images', 'iso', 'ubuntu', 'fedora', 'windows'],
        action: () => go('/images'),
      },
      {
        id: 'nav-applications',
        label: 'Go to Applications',
        section: 'Navigate',
        icon: <Package size={14} />,
        keywords: ['apps', 'catalog', 'software', 'install'],
        action: () => go('/applications'),
      },
      {
        id: 'nav-scripts',
        label: 'Go to Scripts',
        section: 'Navigate',
        icon: <FileCode size={14} />,
        keywords: ['automation', 'run', 'powershell', 'bash'],
        action: () => go('/scripts'),
      },
      {
        id: 'nav-users',
        label: 'Go to Users',
        section: 'Navigate',
        icon: <Users size={14} />,
        keywords: ['members', 'accounts', 'operators', 'admins'],
        action: () => go('/users'),
      },
      {
        id: 'nav-identity',
        label: 'Go to Identity',
        section: 'Navigate',
        icon: <KeyRound size={14} />,
        keywords: ['ldap', 'ad', 'sso', 'directory', 'auth'],
        action: () => go('/identity'),
      },
      {
        id: 'nav-policies',
        label: 'Go to Policies',
        section: 'Navigate',
        icon: <Shield size={14} />,
        keywords: ['rbac', 'roles', 'permissions', 'access', 'audit'],
        action: () => go('/policies'),
      },
      {
        id: 'nav-storage',
        label: 'Go to Storage',
        section: 'Navigate',
        icon: <HardDrive size={14} />,
        keywords: ['disks', 'pools', 'reclaim', 'qcow2', 'space'],
        action: () => go('/storage'),
      },
      {
        id: 'nav-events',
        label: 'Go to Events',
        section: 'Navigate',
        icon: <Activity size={14} />,
        keywords: ['audit', 'log', 'history', 'alerts'],
        action: () => go('/events'),
      },
      {
        id: 'nav-infrastructure',
        label: 'Go to Infrastructure',
        section: 'Navigate',
        icon: <Server size={14} />,
        keywords: ['hosts', 'nodes', 'networks', 'physical'],
        action: () => go('/infrastructure'),
      },
      {
        id: 'nav-settings',
        label: 'Go to Settings & Themes',
        section: 'Navigate',
        icon: <Settings size={14} />,
        keywords: ['config', 'preferences', 'branding', 'theme', 'appearance', 'dark', 'light'],
        action: () => go('/settings'),
      },
      {
        id: 'nav-notifications',
        label: 'Go to Notifications',
        section: 'Navigate',
        icon: <Bell size={14} />,
        keywords: ['alerts', 'recommendations', 'inbox'],
        action: () => go('/notification'),
      },
      {
        id: 'nav-profile',
        label: 'Go to Profile',
        section: 'Navigate',
        icon: <UserCircle size={14} />,
        keywords: ['me', 'account', 'my profile'],
        action: () => go('/profile'),
      },
      {
        id: 'action-new-department',
        label: 'New Department',
        section: 'Create',
        icon: <Plus size={14} />,
        keywords: ['create', 'dept', 'team', 'unit'],
        action: () => go('/departments'),
      },
      {
        id: 'system-toggle-theme',
        label: resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        section: 'System',
        icon: resolvedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />,
        keywords: ['theme', 'dark', 'light', 'appearance', 'color'],
        action: handleToggleTheme,
      },
      {
        id: 'system-reload',
        label: 'Reload the page',
        section: 'System',
        icon: <RefreshCw size={14} />,
        shortcut: 'Ctrl+R',
        keywords: ['refresh', 'reset'],
        action: handleReload,
      },
      {
        id: 'system-logout',
        label: 'Sign out',
        section: 'System',
        icon: <LogOut size={14} />,
        keywords: ['logout', 'exit', 'session'],
        action: handleLogout,
      },
    ],
    [quickActionCommands, resourceCommands, go, resolvedTheme, handleToggleTheme, handleLogout, handleReload],
  );

  const commands = useMemo(() => {
    if (!allowedResources) return allCommands;
    return allCommands.filter((c) => {
      const path = COMMAND_PATHS[c.id] ?? c.path;
      return !path || isHrefAllowed(path, allowedResources);
    });
  }, [allCommands, allowedResources]);

  return (
    <CommandPalette
      open={open}
      onOpenChange={setOpen}
      commands={commands}
      placeholder="Search quick actions, desktops, departments…"
    />
  );
}
