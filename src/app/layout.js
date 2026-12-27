'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ApolloProvider, useQuery } from '@apollo/client/react';
import { Provider, useSelector } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
// Import Harbor styles FIRST so Studio globals.css overrides Harbor cleanly
import '@infinibay/harbor/index.css';
import '../styles/globals.css';
import client from '../apollo-client';
import { store, persistor } from '../state/store';
import { createDebugger } from '@/utils/debug';
import { InitialDataLoader } from '@/components/InitialDataLoader';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { AppBackground } from '@/components/AppBackground';
import auth, { clearLocalSession } from '@/utils/auth';
import { AppShell } from '@infinibay/harbor';
import { Toaster as SonnerToaster } from 'sonner';
import {
  selectInterfaceSize,
  selectAppSettingsInitialized,
  selectTheme,
} from '@/state/slices/appSettings';
import { RealTimeProvider } from '@/components/RealTimeProvider';
import { SocketNamespaceGuard } from '@/components/SocketNamespaceGuard';
import { isEndUserView } from '@/lib/roles';
import { useMyPermissionsQuery } from '@/gql/hooks';
import { firstAllowedRoute, isPathAllowed } from '@/lib/permissions';
import { SETUP_STATUS } from '@/lib/setupOps';
import { createThemeScript } from '@/utils/theme';
import { ThemeProvider, useAppTheme, useResolvedTheme } from '@/contexts/ThemeProvider';
import { HarborThemeBridge } from '@/components/layout/HarborThemeBridge';
import { HelpProvider } from '@/contexts/HelpProvider';
import { InfiniGpuConnectProvider } from '@/contexts/InfiniGpuConnectProvider';
import { HeaderActionProvider } from '@/contexts/HeaderActionContext';
import { GlobalHeader } from '@/components/layout/GlobalHeader';
import { GlobalCommandPalette } from '@/components/layout/GlobalCommandPalette';
import { BrandingApplier } from '@/components/layout/BrandingApplier';
import { NavigationProgress } from '@/components/layout/NavigationProgress';
import { RouteFade } from '@/components/layout/RouteFade';
import '@/utils/debugInit';
import '@/utils/debugPanelStatus';

const debug = createDebugger('frontend:layout:root');

function AppContent({ children, isAuthenticated, authChecked }) {
  const pathname = usePathname();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const user = useSelector((state) => state.auth.user);
  const interfaceSize = useSelector(selectInterfaceSize);
  const appSettingsInitialized = useSelector(selectAppSettingsInitialized);
  const { data: permissionsData, loading: permissionsLoading } = useMyPermissionsQuery({
    skip: !isAuthenticated || pathname?.startsWith('/auth/'),
    fetchPolicy: 'cache-and-network',
  });
  const allowedResources = permissionsData?.myPermissions?.allowedResources;

  // First-run setup gate. Public query (works pre-login).
  const { data: setupStatusData } = useQuery(SETUP_STATUS, { fetchPolicy: 'cache-and-network' });
  const setupOpen = setupStatusData?.setupStatus?.completed === false;
  React.useEffect(() => {
    const s = setupStatusData?.setupStatus;
    if (s == null) return;
    if (!s.completed) {
      if (pathname !== '/setup' && !pathname?.startsWith('/auth/')) router.replace('/setup');
    } else if (pathname === '/setup') {
      router.replace('/');
    }
  }, [setupStatusData, pathname, router]);

  const sidebarUser = React.useMemo(
    () =>
      user?.firstName
        ? {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
          }
        : null,
    [user],
  );

  React.useEffect(() => {
    debug.info('layout', 'AppContent rendered:', {
      isAuthenticated,
      pathname,
      hasUser: !!user,
      interfaceSize,
      appSettingsInitialized,
    });
  }, [isAuthenticated, pathname, user, interfaceSize, appSettingsInitialized]);

  // Permission route guard
  React.useEffect(() => {
    if (!isAuthenticated) return;
    if (setupOpen || pathname === '/setup') return;
    if (pathname?.startsWith('/auth/')) return;
    if (!allowedResources) return;
    if (isPathAllowed(pathname, allowedResources)) return;

    const fallback = firstAllowedRoute(
      allowedResources,
      isEndUserView(user, allowedResources) ? '/workspace' : '/overview',
    );
    debug.warn('routing', 'Redirecting user away from denied route', { pathname, fallback });
    router.replace(fallback);
  }, [allowedResources, isAuthenticated, pathname, router, user, setupOpen]);

  // Auth gate
  React.useEffect(() => {
    if (!authChecked) return;
    if (isAuthenticated) return;
    if (pathname === '/setup' || setupOpen) return;
    if (pathname?.startsWith('/auth/')) return;
    debug.warn('auth', 'Unauthenticated access — redirecting to sign-in', { pathname });
    router.replace('/auth/sign-in');
  }, [authChecked, isAuthenticated, pathname, router, setupOpen]);

  const handleLogout = React.useCallback(async () => {
    debug.info('auth', 'Logout initiated');
    await auth.logout();
    window.location.href = '/auth/sign-in';
  }, []);

  // Auth & first-run setup pages render chrome-free with subtle ambient background
  if (pathname?.startsWith('/auth/') || pathname === '/setup') {
    return (
      <>
        <AppBackground />
        <BrandingApplier />
        <NavigationProgress />
        <RouteFade>{children}</RouteFade>
      </>
    );
  }

  if (!authChecked || !isAuthenticated) {
    return (
      <>
        <BrandingApplier />
        <NavigationProgress />
      </>
    );
  }

  if (permissionsLoading && !allowedResources) {
    return (
      <>
        <BrandingApplier />
        <NavigationProgress />
      </>
    );
  }

  return (
    <AppShell
      className="text-fg"
      sidebar={
        <AppSidebar
          user={sidebarUser}
          onLogOut={handleLogout}
          mobileOpen={navOpen}
          onMobileClose={() => setNavOpen(false)}
        />
      }
      header={<GlobalHeader onMenuClick={() => setNavOpen(true)} />}
      contentPadding="none"
    >
      <BrandingApplier />
      <NavigationProgress />
      <RouteFade>{children}</RouteFade>
      <GlobalCommandPalette />
    </AppShell>
  );
}

function ThemeApplier({ desiredTheme, initialized }) {
  const { setTheme } = useAppTheme();
  const prevDesiredRef = useRef(null);

  useEffect(() => {
    if (!initialized || !desiredTheme) return;
    // Only push Redux appSettings theme into ThemeProvider when Redux actually
    // changes (e.g. initial load or Settings save), never fighting local toggles.
    if (prevDesiredRef.current !== desiredTheme) {
      prevDesiredRef.current = desiredTheme;
      setTheme(desiredTheme);
    }
  }, [desiredTheme, initialized, setTheme]);

  return null;
}

function ThemeProviderWrapper({ children }) {
  const theme = useSelector(selectTheme);
  const appSettingsInitialized = useSelector(selectAppSettingsInitialized);
  const desired = appSettingsInitialized && theme ? theme : 'dark';

  return (
    <ThemeProvider defaultTheme="dark" enableSystem>
      <ThemeApplier desiredTheme={desired} initialized={appSettingsInitialized} />
      <HarborThemeBridge>{children}</HarborThemeBridge>
    </ThemeProvider>
  );
}

function ThemedToaster() {
  const resolvedTheme = useResolvedTheme();
  return (
    <SonnerToaster
      theme={resolvedTheme}
      position="bottom-right"
      richColors
      toastOptions={{
        className: 'text-xs',
      }}
    />
  );
}

export default function RootLayout({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(null);

  useEffect(() => {
    const checkAuth = async () => {
      debug.info('auth', 'Checking authentication status in root layout');
      const isValid = await auth.validateToken();
      debug.log('auth', 'Authentication check result:', isValid);
      if (!isValid && typeof window !== 'undefined') {
        await clearLocalSession();
      }
      setIsAuthenticated(isValid);
    };
    checkAuth();
  }, []);

  React.useEffect(() => {
    debug.success('init', 'Root layout initialized:', { isAuthenticated });
  }, [isAuthenticated]);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Infinibay</title>
        <meta name="description" content="Infinibay virtualization management console" />
        <link rel="preconnect" href="https://rsms.me" />
        <link rel="stylesheet" href="https://rsms.me/inter/inter.css" />
        <script dangerouslySetInnerHTML={{ __html: createThemeScript() }} />
      </head>
      <body>
        <Provider store={store}>
          <PersistGate loading={null} persistor={persistor}>
            <ThemeProviderWrapper>
              <HelpProvider>
                <HeaderActionProvider>
                  <ApolloProvider client={client}>
                    <InfiniGpuConnectProvider>
                      <InitialDataLoader>
                        <SocketNamespaceGuard>
                          <RealTimeProvider>
                            <AppContent
                              authChecked={isAuthenticated !== null}
                              isAuthenticated={isAuthenticated === true}
                            >
                              {children}
                            </AppContent>
                          </RealTimeProvider>
                        </SocketNamespaceGuard>
                      </InitialDataLoader>
                    </InfiniGpuConnectProvider>
                    <ThemedToaster />
                  </ApolloProvider>
                </HeaderActionProvider>
              </HelpProvider>
            </ThemeProviderWrapper>
          </PersistGate>
        </Provider>
      </body>
    </html>
  );
}
