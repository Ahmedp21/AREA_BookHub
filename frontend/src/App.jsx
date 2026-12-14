import { lazy, Suspense, useEffect } from 'react';
import CartFeedbackDrawer from './components/CartFeedbackDrawer';
import Footer from './components/Footer';
import LibraryPage from './components/LibraryPage';
import MobileBottomNav from './components/MobileBottomNav';
import Navbar from './components/Navbar';
import ToastContainer from './components/ToastContainer';
import RoleGuard from './components/admin/RoleGuard';
import { Skeleton } from './components/admin/AdminPrimitives';
import { HUB_TYPES, ROLES } from './config/roles';
import { HobbySkeletonGrid } from './components/hobby/HobbySkeleton';
import { AreaProvider } from './context/AreaContext';
import { AuthProvider } from './context/AuthContext';
import { HobbyProvider } from './context/HobbyContext';
import { RouterProvider, useRouter } from './context/RouterContext';
import { AccountTablesPage } from './pages/AccountHobbyPages';
import {
  AccountAuthPage,
  AccountBookingsPage,
  AccountCardPage,
  AccountOrdersPage,
  AccountOverviewPage,
  AccountSettingsPage,
  ProtectedAccountRoute,
} from './pages/AccountPages';
import AccountComplaintsPage from './pages/AccountComplaintsPage';
import AccountSalesPage from './pages/AccountSalesPage';
import BooksPage from './pages/BooksPage';
import HomePage from './pages/HomePage';
import ReadingSpacesPage from './pages/ReadingSpacesPage';
import { SellLandingPage, SellWizardPage } from './pages/SellPages';
import { CartPage } from './pages/SecondaryPages';

const HobbyOverviewPage = lazy(() => import('./pages/hobby/HobbyOverviewPage'));
const TablesSuppliesPage = lazy(() => import('./pages/hobby/TablesSuppliesPage'));
const ReaderPage = lazy(() => import('./pages/ReaderPage'));
const SystemAdminPortal = lazy(() => import('./pages/systemAdmin/SystemAdminPortal'));
const LibraryAdminPortal = lazy(() => import('./pages/libraryAdmin/LibraryAdminPortal'));
const HubAdminPortal = lazy(() => import('./pages/hubAdmin/HubAdminPortal'));

function AdminRouteFallback() {
  return (
    <div style={{ padding: '2rem', maxWidth: '80rem', margin: '0 auto' }}>
      <Skeleton count={4} />
    </div>
  );
}

function NormalSignInRedirect() {
  const { navigate } = useRouter();

  useEffect(() => {
    navigate('/auth?mode=signin', { replace: true });
  }, [navigate]);

  return null;
}

function HobbyRouteFallback() {
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px clamp(16px, 4vw, 40px) 48px' }}>
      <HobbySkeletonGrid count={6} />
    </div>
  );
}

function AppRoutes() {
  const { pathname, searchParams, navigate } = useRouter();
  const routePath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  if (
    routePath === '/hobby-hub-admin/sign-in' ||
    routePath === '/reading-space-admin/sign-in'
  ) {
    return <NormalSignInRedirect />;
  }

  if (routePath === '/auth') {
    const modeParam = searchParams.get('mode');
    const initialMode = modeParam === 'signup' ? 'signup' : 'signin';
    return (
      <LibraryPage
        initialMode={initialMode}
        initialLit={false}
        onBack={() => navigate('/')}
      />
    );
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return (
      <RoleGuard allowedRole={ROLES.SYSTEM_ADMIN}>
        <Suspense fallback={<AdminRouteFallback />}>
          <SystemAdminPortal />
        </Suspense>
        <ToastContainer />
      </RoleGuard>
    );
  }

  if (pathname === '/library-admin' || pathname.startsWith('/library-admin/')) {
    return (
      <RoleGuard allowedRole={ROLES.LIBRARY_ADMIN}>
        <Suspense fallback={<AdminRouteFallback />}>
          <LibraryAdminPortal />
        </Suspense>
        <ToastContainer />
      </RoleGuard>
    );
  }

  if (
    pathname === '/hobby-hub-admin' ||
    pathname.startsWith('/hobby-hub-admin/')
  ) {
    return (
      <RoleGuard
        allowedRole={ROLES.HUB_ADMIN}
        requiredHubType={HUB_TYPES.HOBBY}
      >
        <Suspense fallback={<AdminRouteFallback />}>
          <HubAdminPortal
            hubType={HUB_TYPES.HOBBY}
            basePath="/hobby-hub-admin"
          />
        </Suspense>
        <ToastContainer />
      </RoleGuard>
    );
  }

  if (
    pathname === '/reading-space-admin' ||
    pathname.startsWith('/reading-space-admin/')
  ) {
    return (
      <RoleGuard
        allowedRole={ROLES.HUB_ADMIN}
        requiredHubType={HUB_TYPES.READING_SPACE}
      >
        <Suspense fallback={<AdminRouteFallback />}>
          <HubAdminPortal
            hubType={HUB_TYPES.READING_SPACE}
            basePath="/reading-space-admin"
          />
        </Suspense>
        <ToastContainer />
      </RoleGuard>
    );
  }

  if (pathname === '/hub-admin' || pathname.startsWith('/hub-admin/')) {
    return (
      <RoleGuard
        allowedRole={ROLES.HUB_ADMIN}
        requiredHubType={HUB_TYPES.HOBBY}
      >
        <Suspense fallback={<AdminRouteFallback />}>
          <HubAdminPortal
            hubType={HUB_TYPES.HOBBY}
            basePath="/hub-admin"
          />
        </Suspense>
        <ToastContainer />
      </RoleGuard>
    );
  }

  let content;
  if (routePath === '/books') {
    content = <BooksPage />;
  } else if (routePath === '/reading-spaces') {
    content = <ReadingSpacesPage />;
  } else if (routePath === '/hobby-hub') {
    content = (
      <Suspense fallback={<HobbyRouteFallback />}>
        <HobbyOverviewPage />
      </Suspense>
    );
  } else if (routePath === '/hobby-hub/tables' || routePath === '/hobby-hub/rooms') {
    content = (
      <Suspense fallback={<HobbyRouteFallback />}>
        <TablesSuppliesPage />
      </Suspense>
    );
  } else if (routePath.startsWith('/read/')) {
    const listingId = decodeURIComponent(routePath.replace('/read/', '').split('/')[0] || '');
    content = (
      <Suspense fallback={<HobbyRouteFallback />}>
        <ReaderPage listingId={listingId} />
      </Suspense>
    );
  } else if (routePath === '/sell' || routePath === '/sell-a-book') {
    content = <SellLandingPage />;
  } else if (routePath === '/sell/new') {
    content = (
      <ProtectedAccountRoute>
        <SellWizardPage />
      </ProtectedAccountRoute>
    );
  } else if (routePath === '/cart') {
    content = <CartPage />;
  } else if (routePath === '/account') {
    content = <AccountOverviewPage />;
  } else if (routePath === '/account/sign-in') {
    content = <AccountAuthPage initialMode="signin" />;
  } else if (routePath === '/account/sign-up') {
    content = <AccountAuthPage initialMode="signup" />;
  } else if (routePath === '/account/card') {
    content = (
      <ProtectedAccountRoute>
        <AccountCardPage />
      </ProtectedAccountRoute>
    );
  } else if (routePath === '/account/bookings') {
    content = (
      <ProtectedAccountRoute>
        <AccountBookingsPage />
      </ProtectedAccountRoute>
    );
  } else if (routePath === '/account/tables' || routePath === '/account/rooms') {
    content = (
      <ProtectedAccountRoute>
        <AccountTablesPage />
      </ProtectedAccountRoute>
    );
  } else if (routePath === '/account/orders' || routePath === '/account/order') {
    content = (
      <ProtectedAccountRoute>
        <AccountOrdersPage />
      </ProtectedAccountRoute>
    );
  } else if (routePath === '/account/sales' || routePath === '/account/listings') {
    content = (
      <ProtectedAccountRoute>
        <AccountSalesPage />
      </ProtectedAccountRoute>
    );
  } else if (routePath === '/account/complaints') {
    content = (
      <ProtectedAccountRoute>
        <AccountComplaintsPage />
      </ProtectedAccountRoute>
    );
  } else if (routePath === '/account/settings') {
    content = (
      <ProtectedAccountRoute>
        <AccountSettingsPage />
      </ProtectedAccountRoute>
    );
  } else {
    content = <HomePage />;
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main style={{ flex: 1 }}>{content}</main>
      <Footer />
      <MobileBottomNav />
      <CartFeedbackDrawer />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AreaProvider>
        <AuthProvider>
          <HobbyProvider>
            <AppRoutes />
          </HobbyProvider>
        </AuthProvider>
      </AreaProvider>
    </RouterProvider>
  );
}
