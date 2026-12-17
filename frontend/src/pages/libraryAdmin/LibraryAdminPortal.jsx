import { Component, useCallback, useEffect, useState } from 'react';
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
import { useAdminApprovalNotice } from '../../hooks/useAdminApprovalNotice';
import { getAdminSectionFromPath } from '../../utils/adminNavigation';
import { libraryAdminService } from '../../services/libraryAdminService';
import { systemAdminDirectoryService } from '../../services/systemAdminDirectoryService';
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

function catalogBookStorageKey(libraryId) {
  return `area_library_admin_created_catalog_books_v1:${encodeURIComponent(String(libraryId))}`;
}

function readCreatedCatalogBookIds(libraryId) {
  if (!libraryId || typeof window === 'undefined') return [];
  try {
    const stored = window.sessionStorage.getItem(catalogBookStorageKey(libraryId));
    const ids = JSON.parse(stored || '[]');
    return Array.isArray(ids) ? [...new Set(ids.map(String))] : [];
  } catch (err) {
    console.error('Could not restore recently added catalog books.', err);
    return [];
  }
}

function storeCreatedCatalogBookIds(libraryId, ids) {
  if (!libraryId || typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      catalogBookStorageKey(libraryId),
      JSON.stringify([...new Set(ids.map(String))])
    );
  } catch (err) {
    console.error('Could not persist recently added catalog books.', err);
  }
}

function LibraryAdminPortalContent() {
  const { user, updateProfile, changePassword } = useAuth();
  const { notify } = useArea();
  const { pathname, searchParams, navigate, state } = useRouter();
  const venueIdParam = searchParams.get('venueId');
  const isReadOnlyOversight = normalizeRole(user) === ROLES.SYSTEM_ADMIN;
  const viewAsAdminId = searchParams.get('adminId');
  const isViewingAsAdmin = isReadOnlyOversight && Boolean(viewAsAdminId);

  const [section, setSection] = useState(() =>
    getAdminSectionFromPath(pathname, '/library-admin')
  );
  const [data, setData] = useState(null);
  const [viewAsAdmin, setViewAsAdmin] = useState(() =>
    state?.viewAsAdmin &&
    String(state.viewAsAdmin.id) === String(viewAsAdminId)
      ? state.viewAsAdmin
      : null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createdCatalogBookIds, setCreatedCatalogBookIds] = useState([]);
  const catalogLibraryId = data?.library?.libraryId;
  const { approvalNotice, dismissApprovalNotice } = useAdminApprovalNotice(
    user,
    isReadOnlyOversight
  );

  useEffect(() => {
    setSection(getAdminSectionFromPath(pathname, '/library-admin'));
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
      if (isViewingAsAdmin) {
        setData(null);
        const admins = await systemAdminDirectoryService.getLibraryAdmins();
        const selectedAdmin = admins.find(
          (admin) => String(admin.id) === String(viewAsAdminId)
        );
        setViewAsAdmin(selectedAdmin || null);
        setError(
          selectedAdmin
            ? 'The backend does not provide a dashboard endpoint for this admin ID yet.'
            : 'The selected Library Admin was not found.'
        );
        return;
      }

      setViewAsAdmin(null);
      const res = await libraryAdminService.loadDashboard(
        venueIdParam || user?.assignedLibraryId || 'lib-oakwood',
        { section, account: user }
      );
      const asList = (value) => (Array.isArray(value) ? value : []);
      setData({
        ...res,
        books: asList(res?.books),
        catalogBooks: asList(res?.catalogBooks),
        categories: asList(res?.categories),
        listings: asList(res?.listings),
        rents: asList(res?.rents),
        orders: asList(res?.orders),
        activity: asList(res?.activity),
        monthlyTrend: asList(res?.monthlyTrend),
        notifications: asList(res?.notifications),
      });
    } catch (err) {
      setError(err.message || 'Unable to load Library Admin console.');
    } finally {
      setLoading(false);
    }
  }, [
    isViewingAsAdmin,
    section,
    state,
    user,
    venueIdParam,
    viewAsAdminId,
  ]);

  const blockIfReadOnly = () => {
    if (!isReadOnlyOversight) return false;
    notify('Oversight mode: changes are disabled.', 'error');
    return true;
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!catalogLibraryId) return;
    setCreatedCatalogBookIds(readCreatedCatalogBookIds(catalogLibraryId));
  }, [catalogLibraryId]);

  useEffect(() => {
    if (section !== 'catalog' || !catalogLibraryId) return;
    const listingIds = new Set(
      (Array.isArray(data?.listings) ? data.listings : []).map((listing) =>
        String(listing.bookId)
      )
    );
    setCreatedCatalogBookIds((currentIds) => {
      const pendingIds = currentIds.filter((id) => !listingIds.has(String(id)));
      if (pendingIds.length !== currentIds.length) {
        storeCreatedCatalogBookIds(catalogLibraryId, pendingIds);
      }
      return pendingIds;
    });
  }, [section, catalogLibraryId, data?.listings]);

  if (loading) {
    return (
      <div style={{ padding: '2rem', maxWidth: '80rem', margin: '0 auto' }}>
        <Skeleton count={4} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ padding: '2rem', maxWidth: '40rem', margin: '0 auto' }}>
        {isViewingAsAdmin && viewAsAdmin && (
          <div className={styles.card} role="status" style={{ marginBottom: '1rem' }}>
            Viewing as <strong>{viewAsAdmin.name}</strong>
          </div>
        )}
        <EmptyState
          icon={BookOpen}
          title={
            isViewingAsAdmin
              ? viewAsAdmin
                ? 'Admin dashboard unavailable'
                : 'Admin not found'
              : 'Could not load Library Console'
          }
          description={error}
          actionLabel={isViewingAsAdmin ? 'Return to System Admin' : 'Retry'}
          onAction={
            isViewingAsAdmin
              ? () => navigate('/admin/library-admins')
              : loadData
          }
        />
      </div>
    );
  }

  const overdueCount = data.rents.filter((r) => r.status === 'Overdue').length;
  const pendingCount = data.rents.filter((r) => r.status === 'Pending').length;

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
  const mergedNotifications = approvalNotice
    ? [approvalNotice, ...(data.notifications || [])]
    : data.notifications || [];

  return (
    <AdminLayout
      roleBadge="Library Admin"
      roleTitle="Library Administrator"
      oversightSubject={isViewingAsAdmin ? viewAsAdmin?.name : undefined}
      scopeLabel={data.library.name}
      pageTitle={activeNav.label}
      breadcrumb={`Library Admin / ${data.library.name} / ${activeNav.label}`}
      navItems={navItems}
      activeSection={section}
      onSelectSection={handleSelectSection}
      notifications={mergedNotifications}
      onMarkAllRead={() => {
        if (libraryAdminService.isBackendMode(user)) {
          setData((prev) => ({
            ...prev,
            notifications: (prev.notifications || []).map((notification) => ({
              ...notification,
              read: true,
            })),
          }));
          dismissApprovalNotice();
          notify('Notifications marked read for this view; the API has no read-status endpoint.');
          return;
        }
        const nextNotifs = libraryAdminService.markAllNotificationsRead(data.library.libraryId);
        setData((prev) => ({ ...prev, notifications: nextNotifs }));
        dismissApprovalNotice();
        notify('Notifications marked read');
      }}
      onSelectProfile={() => handleSelectSection('profile')}
      onSelectSettings={() => handleSelectSection('profile')}
    >
      {approvalNotice && (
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
            <span>{approvalNotice.detail}</span>
          </span>
          <button
            type="button"
            onClick={dismissApprovalNotice}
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
          adminUser={data.adminUser || user}
          onSave={async (updates) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.updateLibraryProfile(
              data.library.libraryId,
              updates,
              user
            );
            notify('Library profile updated');
            await loadData();
          }}
          onSaveAdmin={async (updates) => {
            if (blockIfReadOnly()) return;
            if (libraryAdminService.isBackendMode(user)) {
              await libraryAdminService.updateAdminDetails(updates, user);
              await loadData();
            } else {
              await updateProfile(updates);
            }
            notify('Administrator details updated');
          }}
          onChangePassword={async (payload) => {
            if (blockIfReadOnly()) return;
            if (libraryAdminService.isBackendMode(user)) {
              await libraryAdminService.changeAdminPassword(payload, user);
            } else {
              await changePassword(payload);
            }
            notify('Password updated');
          }}
        />
      )}

      {section === 'catalog' && (
        <BookCatalogSection
          books={data.catalogBooks}
          categories={data.categories}
          listings={data.listings}
          createdBookIds={createdCatalogBookIds}
          onSaveBook={async (payload, existingId, listingPayload) => {
            if (blockIfReadOnly()) return;
            const result = await libraryAdminService.saveBook(
              payload,
              existingId,
              data.library.libraryId,
              listingPayload,
              user
            );
            if (!existingId) {
              const bookId = result?.bookId ?? result?.BookId;
              if (bookId != null) {
                const nextIds = [...createdCatalogBookIds, String(bookId)];
                setCreatedCatalogBookIds([...new Set(nextIds)]);
                storeCreatedCatalogBookIds(data.library.libraryId, nextIds);
              }
            }
            notify(existingId ? 'Book updated' : 'Book added to catalog');
            await loadData();
          }}
          onDeleteBook={async (bookId) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.deleteBook(bookId, user);
            const nextIds = createdCatalogBookIds.filter(
              (id) => String(id) !== String(bookId)
            );
            setCreatedCatalogBookIds(nextIds);
            storeCreatedCatalogBookIds(data.library.libraryId, nextIds);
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
            await libraryAdminService.updateListing(id, updates, user);
            notify(`Listing ${id} updated`);
            await loadData();
          }}
          onDeleteListing={async (bookId) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.deleteBook(bookId, user);
            notify('Book listing removed from your library');
            await loadData();
          }}
          onBulkAction={async (ids, action) => {
            if (blockIfReadOnly()) return;
            try {
              await libraryAdminService.bulkUpdateListings(ids, action, data.listings, user);
            } catch (err) {
              await loadData();
              throw err;
            }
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
            await libraryAdminService.saveCategory(payload, id, user);
            notify(id ? 'Category updated' : 'Category created');
            await loadData();
          }}
          onDeleteCategory={async (id) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.deleteCategory(id, user);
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
              await libraryAdminService.updateRentStatus(rentRecord, nextStatus, user);
              notify(`Rental for "${rentRecord.bookTitle}" marked ${nextStatus}`);
              await loadData();
            } catch (err) {
              notify(err.message, 'error');
              throw err;
            }
          }}
          onCreateRent={async (payload) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.createRentRecord(
              payload,
              data.library.libraryId,
              user
            );
            notify('Rental created');
            await loadData();
          }}
          onLoadListings={() => libraryAdminService.loadRentalListings(user)}
        />
      )}

      {section === 'orders' && (
        <OrdersTransactionsSection
          orders={data.orders}
          onGetOrder={(orderId) => libraryAdminService.getOrderById(orderId, user)}
          onCancelOrder={async (orderId) => {
            if (blockIfReadOnly()) return;
            await libraryAdminService.cancelOrder(orderId, user);
            notify(`Order ${orderId} cancelled`);
            await loadData();
          }}
        />
      )}

      {section === 'reports' && <LibraryReportsSection data={data} />}
    </AdminLayout>
  );
}

class LibraryAdminErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" style={{ padding: '2rem', maxWidth: '40rem', margin: '0 auto' }}>
          <h1>Library Admin content could not be displayed</h1>
          <p>Please reload the page and try again.</p>
        </div>
      );
    }

    return this.props.children;
  }
}

export default function LibraryAdminPortal() {
  return (
    <LibraryAdminErrorBoundary>
      <LibraryAdminPortalContent />
    </LibraryAdminErrorBoundary>
  );
}
