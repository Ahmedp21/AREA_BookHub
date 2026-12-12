import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  BarChart3,
  BookOpen,
  Building2,
  CalendarClock,
  LayoutDashboard,
  ListChecks,
  ShoppingBag,
  Tags,
  X,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { EmptyState, Skeleton } from '../../components/admin/AdminPrimitives';
import styles from '../../components/admin/AdminTheme.module.css';
import { normalizeRole, ROLES } from '../../config/roles';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../context/RouterContext';
import { accountService } from '../../services/accountService';
import { libraryAdminService } from '../../services/libraryAdminService';
import {
  BookCatalogSection,
  BookCategoriesSection,
  LibraryOverviewSection,
  LibraryProfileSection,
  ListingsSection,
} from './LibraryAdminSections';
import {
  BorrowingRentalsSection,
  LibraryReportsSection,
  OrdersTransactionsSection,
} from './LibraryAdminOpsSections';

function sectionFromPath(pathname) {
  if (!pathname || pathname === '/library-admin' || pathname === '/library-admin/') {
    return 'overview';
  }
  return pathname.replace(/^\/library-admin\//, '').split('/')[0] || 'overview';
}

export default function LibraryAdminPortal() {
  const { user, updateProfile, changePassword } = useAuth();
  const { notify } = useArea();
  const { pathname, searchParams, navigate } = useRouter();
  const venueIdParam = searchParams.get('venueId');
  const isReadOnlyOversight = normalizeRole(user) === ROLES.SYSTEM_ADMIN;

  const [section, setSection] = useState(() => sectionFromPath(pathname));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [approvalDismissed, setApprovalDismissed] = useState(false);

  useEffect(() => {
    setSection(sectionFromPath(pathname));
  }, [pathname]);

  const handleSelectSection = useCallback(
    (id) => {
      setSection(id);
      const next = id === 'overview' ? '/library-admin' : `/library-admin/${id}`;
      const suffix = venueIdParam
        ? `?venueId=${encodeURIComponent(venueIdParam)}&oversight=readonly`
        : '';
      if (pathname !== next) navigate(`${next}${suffix}`, { scrollToTop: false });
    },
    [pathname, venueIdParam, navigate]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await libraryAdminService.loadDashboard(
        venueIdParam || user?.assignedLibraryId || 'lib-oakwood'
      );
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load Library Admin console.');
    } finally {
      setLoading(false);
    }
  }, [venueIdParam, user?.assignedLibraryId]);

  const blockIfReadOnly = () => {
    if (!isReadOnlyOversight) return false;
    notify('Read-only oversight mode: changes are disabled.', 'error');
    return true;
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading && !data) {
    return (
      <div style={{ padding: '2rem', maxWidth: '80rem', margin: '0 auto' }}>
        <Skeleton count={4} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ padding: '2rem', maxWidth: '40rem', margin: '0 auto' }}>
        <EmptyState
          icon={BookOpen}
          title="Could not load Library Console"
          description={error}
          actionLabel="Retry"
          onAction={loadData}
        />
      </div>
    );
  }

  const overdueCount = data.rents.filter((r) => r.Status === 'Overdue').length;
  const pendingCount = data.rents.filter((r) => r.Status === 'Pending').length;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Library Profile', icon: Building2 },
    { id: 'catalog', label: 'Book Catalog', icon: BookOpen },
    { id: 'listings', label: 'Listings', icon: ListChecks },
    { id: 'categories', label: 'Categories', icon: Tags },
    {
      id: 'borrowing',
      label: 'Borrowing & Rentals',
      icon: CalendarClock,
      badge: overdueCount + pendingCount,
    },
    { id: 'orders', label: 'Orders & Transactions', icon: ShoppingBag },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  const activeNav = navItems.find((n) => n.id === section) || navItems[0];
  const approvalNotif =
    !isReadOnlyOversight &&
    user?.adminApprovalNotification &&
    !user.adminApprovalNotification.read &&
    !approvalDismissed
      ? {
          id: user.adminApprovalNotification.id,
          title: user.adminApprovalNotification.title,
          detail: user.adminApprovalNotification.detail,
          time: user.adminApprovalNotification.approvedAt || 'Just now',
          read: false,
        }
      : null;

  const mergedNotifications = approvalNotif
    ? [approvalNotif, ...(data.notifications || [])]
    : data.notifications || [];

  const handleDismissApproval = () => {
    setApprovalDismissed(true);
    if (user?.email) {
      accountService.markAdminApprovalNoticeRead(user.email);
    }
  };

  return (
    <AdminLayout
      roleBadge="Library Admin"
      roleTitle="Library Administrator"
      scopeLabel={data.library.Name}
      pageTitle={activeNav.label}
      breadcrumb={`Library Admin / ${data.library.Name} / ${activeNav.label}`}
      navItems={navItems}
      activeSection={section}
      onSelectSection={handleSelectSection}
      notifications={mergedNotifications}
      onMarkAllRead={() => {
        const nextNotifs = libraryAdminService.markAllNotificationsRead(data.library.Library_ID);
        setData((prev) => ({ ...prev, notifications: nextNotifs }));
        handleDismissApproval();
        notify('Notifications marked read');
      }}
      onSelectProfile={() => handleSelectSection('profile')}
      onSelectSettings={() => handleSelectSection('profile')}
    >
      {approvalNotif && (
        <div
          role="status"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '1.15rem',
            padding: '0.85rem 1rem',
            borderRadius: '16px',
            border: '1px solid var(--area-status-confirmed-border)',
            background: 'var(--area-status-confirmed-bg)',
            color: 'var(--area-status-confirmed-text)',
            fontSize: '0.86rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
            <BadgeCheck size={17} aria-hidden="true" />
            <span>{approvalNotif.detail}</span>
          </span>
          <button
            type="button"
            onClick={handleDismissApproval}
            aria-label="Dismiss approval notification"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.32rem 0.75rem',
              borderRadius: '999px',
              border: '1px solid currentColor',
              background: 'transparent',
              color: 'inherit',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <X size={13} aria-hidden="true" />
            <span>Dismiss</span>
          </button>
        </div>
      )}

      {section === 'overview' && (
        <LibraryOverviewSection data={data} onNavigate={handleSelectSection} />
      )}

      {section === 'profile' && (
        <LibraryProfileSection
          library={data.library}
          adminUser={user}
          onSave={async (updates) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.updateLibraryProfile(data.library.Library_ID, updates);
            notify('Library profile updated');
            await loadData();
          }}
          onSaveAdmin={async (updates) => {
            if (blockIfReadOnly()) return;
            await updateProfile(updates);
            notify('Administrator details updated');
          }}
          onChangePassword={async (payload) => {
            if (blockIfReadOnly()) return;
            await changePassword(payload);
            notify('Password updated');
          }}
        />
      )}

      {section === 'catalog' && (
        <BookCatalogSection
          books={data.books}
          categories={data.categories}
          listings={data.listings}
          onSaveBook={async (payload, existingId, listingPayload) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.saveBook(
              payload,
              existingId,
              data.library.Library_ID,
              listingPayload
            );
            notify(existingId ? 'Book updated' : 'Book added to catalog');
            await loadData();
          }}
          onDeleteBook={async (bookId) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.deleteBook(bookId);
            notify('Book removed from catalog');
            await loadData();
          }}
        />
      )}

      {section === 'listings' && (
        <ListingsSection
          listings={data.listings}
          books={data.books}
          onUpdateListing={async (id, updates) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.updateListing(id, updates);
            notify(`Listing ${id} updated`);
            await loadData();
          }}
          onBulkAction={async (ids, action) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.bulkUpdateListings(ids, action);
            notify(`Updated ${ids.length} listing(s)`);
            await loadData();
          }}
        />
      )}

      {section === 'categories' && (
        <BookCategoriesSection
          categories={data.categories}
          books={data.books}
          onSaveCategory={async (payload, id) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.saveCategory(payload, id);
            notify(id ? 'Category updated' : 'Category created');
            await loadData();
          }}
          onDeleteCategory={async (id) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.deleteCategory(id);
            notify('Category deleted');
            await loadData();
          }}
        />
      )}

      {section === 'borrowing' && (
        <BorrowingRentalsSection
          rents={data.rents}
          listings={data.listings}
          books={data.books}
          onUpdateRentStatus={async (rentRecord, nextStatus) => {
            if (blockIfReadOnly()) return;
            try {
              await libraryAdminService.updateRentStatus(rentRecord, nextStatus);
              notify(`Rental for "${rentRecord.Book_Title}" marked ${nextStatus}`);
              await loadData();
            } catch (err) {
              notify(err.message, 'error');
            }
          }}
          onCreateRent={async (payload) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.createRentRecord(payload, data.library.Library_ID);
            notify('Rental created');
            await loadData();
          }}
        />
      )}

      {section === 'orders' && (
        <OrdersTransactionsSection
          orders={data.orders}
          onCancelOrder={async (orderId) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.cancelOrder(orderId);
            notify(`Order ${orderId} cancelled`);
            await loadData();
          }}
        />
      )}

      {section === 'reports' && <LibraryReportsSection data={data} />}
    </AdminLayout>
  );
}
