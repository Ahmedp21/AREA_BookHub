import { lazy, Suspense } from 'react';
import CartFeedbackDrawer from './components/CartFeedbackDrawer';
import Footer from './components/Footer';
import LibraryPage from './components/LibraryPage';
import MobileBottomNav from './components/MobileBottomNav';
import Navbar from './components/Navbar';
import ToastContainer from './components/ToastContainer';
import RoleGuard from './components/admin/RoleGuard';
import { Skeleton } from './components/admin/AdminPrimitives';
import { ROLES } from './config/roles';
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

function HobbyRouteFallback() {
  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '112px 24px 48px' }}>
      <HobbySkeletonGrid count={6} />
    </div>
  );
}

function AppRoutes() {
  const { pathname, searchParams, navigate } = useRouter();

  if (pathname === '/auth') {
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

  if (pathname === '/hub-admin' || pathname.startsWith('/hub-admin/')) {
    return (
      <RoleGuard allowedRole={ROLES.HUB_ADMIN}>
        <Suspense fallback={<AdminRouteFallback />}>
          <HubAdminPortal />
        </Suspense>
        <ToastContainer />
      </RoleGuard>
    );
  }

  let content;
  if (pathname === '/books') {
    content = <BooksPage />;
  } else if (pathname === '/reading-spaces') {
    content = <ReadingSpacesPage />;
  } else if (pathname === '/hobby-hub' || pathname === '/hobby-hub/') {
    content = (
      <Suspense fallback={<HobbyRouteFallback />}>
        <HobbyOverviewPage />
      </Suspense>
    );
  } else if (pathname === '/hobby-hub/tables' || pathname === '/hobby-hub/rooms') {
    content = (
      <Suspense fallback={<HobbyRouteFallback />}>
        <TablesSuppliesPage />
      </Suspense>
    );
  } else if (pathname.startsWith('/read/')) {
    const listingId = decodeURIComponent(pathname.replace('/read/', '').split('/')[0] || '');
    content = (
      <Suspense fallback={<HobbyRouteFallback />}>
        <ReaderPage listingId={listingId} />
      </Suspense>
    );
  } else if (pathname === '/sell' || pathname === '/sell-a-book') {
    content = <SellLandingPage />;
  } else if (pathname === '/sell/new') {
    content = (
      <ProtectedAccountRoute>
        <SellWizardPage />
      </ProtectedAccountRoute>
    );
  } else if (pathname === '/cart') {
    content = <CartPage />;
  } else if (pathname === '/account') {
    content = <AccountOverviewPage />;
  } else if (pathname === '/account/sign-in') {
    content = <AccountAuthPage initialMode="signin" />;
  } else if (pathname === '/account/sign-up') {
    content = <AccountAuthPage initialMode="signup" />;
  } else if (pathname === '/account/card') {
    content = (
      <ProtectedAccountRoute>
        <AccountCardPage />
      </ProtectedAccountRoute>
    );
  } else if (pathname === '/account/bookings') {
    content = (
      <ProtectedAccountRoute>
        <AccountBookingsPage />
      </ProtectedAccountRoute>
    );
  } else if (pathname === '/account/tables' || pathname === '/account/rooms') {
    content = (
      <ProtectedAccountRoute>
        <AccountTablesPage />
      </ProtectedAccountRoute>
    );
  } else if (pathname === '/account/orders') {
    content = (
      <ProtectedAccountRoute>
        <AccountOrdersPage />
      </ProtectedAccountRoute>
    );
  } else if (pathname === '/account/sales') {
    content = (
      <ProtectedAccountRoute>
        <AccountSalesPage />
      </ProtectedAccountRoute>
    );
  } else if (pathname === '/account/complaints') {
    content = (
      <ProtectedAccountRoute>
        <AccountComplaintsPage />
      </ProtectedAccountRoute>
    );
  } else if (pathname === '/account/settings') {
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
