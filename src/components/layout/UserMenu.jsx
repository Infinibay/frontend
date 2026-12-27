'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import {
  User as UserIcon,
  Sun,
  Moon,
  Monitor,
  Palette,
  Check,
  LogOut,
} from 'lucide-react';
import {
  Avatar,
  Menu,
  MenuItem,
  MenuLabel,
  MenuSeparator,
} from '@infinibay/harbor';

import { useAppTheme } from '@/contexts/ThemeProvider';
import { setThemePreference } from '@/state/slices/appSettings';
import { selectUser } from '@/state/slices/auth';
import { isOperator } from '@/lib/roles';
import auth from '@/utils/auth';

const THEME_ITEMS = [
  { value: 'light', label: 'Light', icon: <Sun size={14} /> },
  { value: 'dark', label: 'Dark', icon: <Moon size={14} /> },
  { value: 'system', label: 'System', icon: <Monitor size={14} /> },
];

export function UserMenu() {
  const dispatch = useDispatch();
  const router = useRouter();
  const user = useSelector(selectUser);
  const { theme, setTheme } = useAppTheme();
  const operator = isOperator(user);

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : 'Account';

  const handleLogout = useCallback(async () => {
    await auth.logout();
    window.location.href = '/auth/sign-in';
  }, []);

  const handleSelectTheme = useCallback(
    (value) => {
      setTheme(value);
      dispatch(setThemePreference(value));
    },
    [setTheme, dispatch],
  );

  const themeSubmenu = (
    <>
      {THEME_ITEMS.map((t) => (
        <MenuItem
          key={t.value}
          icon={t.icon}
          onClick={() => handleSelectTheme(t.value)}
        >
          <span className="flex items-center justify-between gap-3 w-full">
            <span>{t.label}</span>
            {theme === t.value ? (
              <Check size={14} className="text-accent" />
            ) : null}
          </span>
        </MenuItem>
      ))}
    </>
  );

  const trigger = (
    <button
      type="button"
      aria-label="Open user menu"
      className="inline-flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span className="pointer-events-none inline-flex">
        <Avatar name={displayName} size="sm" />
      </span>
    </button>
  );

  return (
    <Menu trigger={trigger} side="bottom" align="end">
      <MenuLabel>{displayName}</MenuLabel>
      {user?.email ? (
        <div className="px-3 pb-2 text-fg-muted text-xs truncate max-w-[220px]">
          {user.email}
        </div>
      ) : null}
      <MenuSeparator />
      <MenuItem
        icon={<UserIcon size={14} />}
        onClick={() => router.push('/profile')}
      >
        Profile & Client Access
      </MenuItem>
      {operator && (
        <MenuItem
          icon={<Palette size={14} />}
          onClick={() => router.push('/settings?tab=appearance')}
        >
          Theme Studio
        </MenuItem>
      )}
      <MenuSeparator />
      <MenuItem
        icon={
          theme === 'light' ? (
            <Sun size={14} />
          ) : theme === 'dark' ? (
            <Moon size={14} />
          ) : (
            <Monitor size={14} />
          )
        }
        submenu={themeSubmenu}
      >
        Color Mode
      </MenuItem>
      <MenuSeparator />
      <MenuItem icon={<LogOut size={14} />} onClick={handleLogout} danger>
        Sign out
      </MenuItem>
    </Menu>
  );
}
