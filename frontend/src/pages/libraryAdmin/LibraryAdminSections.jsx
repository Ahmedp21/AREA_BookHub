import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  DollarSign,
  Globe,
  Lock,
  Package,
  Pencil,
  Plus,
  ShoppingBag,
  Tags,
  Trash2,
} from 'lucide-react';
import {
  ChartCard,
  ConfirmDialog,
  DataTable,
  FilterBar,
  FormDrawer,
  StatCard,
  StatusBadge,
} from '../../components/admin/AdminPrimitives';
import styles from '../../components/admin/AdminTheme.module.css';

/* 1. Overview */
export function LibraryOverviewSection({ data, onNavigate }) {
  const { books, listings, rents, orders, activity, monthlyTrend } = data;
  const overview = data.overview;
  const physicalCopies = overview?.physicalCopies ?? listings.reduce(
    (s, l) => s + (l.status !== 'Paused' ? Number(l.quantity || 0) : 0),
    0
  );
  const digitalCount = overview?.digitalBooksCount ?? books.filter(
    (b) => b.digitalOrPhysical === 'Digital' || b.digitalOrPhysical === 'Both'
  ).length;
  const activeRentals = overview?.activeRentalsCount ?? rents.filter((r) => r.status === 'Active').length;
  const overdueReturns = overview?.overdueReturnsCount ?? rents.filter((r) => r.status === 'Overdue').length;
  const pendingBorrows = overview?.pendingBorrowsCount ?? rents.filter((r) => r.status === 'Pending').length;
  const completedOrders = orders.filter((o) => o.status !== 'Cancelled');
  const revenue = overview?.revenue ??
    completedOrders.reduce((s, o) => s + Number(o.transaction?.totalPrice || 0), 0) +
    rents
      .filter((r) => r.status !== 'Rejected')
      .reduce((s, r) => s + Number(r.totalPrice || 0), 0);

  const lowStock = listings
    .filter((l) => l.quantity <= 2)
    .map((l) => ({
      ...l,
      title: books.find((b) => b.bookId === l.bookId)?.title || l.bookId,
    }));

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>{data.library.name} · Overview</h1>
          <p className={styles.pageSub}>
            Inventory, lending requests, digital access, and financial ledger for your branch.
          </p>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <StatCard label="Total Titles" value={overview?.totalTitles ?? books.length} sublabel="Managed catalog" icon={<BookOpen size={16} />} />
        <StatCard label="Physical Copies" value={physicalCopies} sublabel={`${overview?.activeListingsCount ?? listings.length} active listings`} icon={<Package size={16} />} />
        <StatCard label="Digital Books" value={digitalCount} sublabel="Online reader enabled" icon={<Globe size={16} />} />
        <StatCard label="Active Rentals" value={activeRentals} sublabel={`${pendingBorrows} pending requests`} icon={<Clock size={16} />} />
        <StatCard label="Overdue Returns" value={overdueReturns} sublabel="Require follow-up" icon={<AlertTriangle size={16} />} />
        <StatCard label="Pending Borrows" value={pendingBorrows} sublabel="Awaiting approval" icon={<CheckCircle2 size={16} />} />
        <StatCard label="Orders This Month" value={overview?.ordersThisMonthCount ?? completedOrders.length} sublabel="Purchases processed" icon={<ShoppingBag size={16} />} />
        <StatCard label="Revenue" value={`$${revenue.toFixed(0)}`} sublabel="Orders + rentals" icon={<DollarSign size={16} />} />
      </div>

      <div className={styles.twoCol}>
        <ChartCard
          title="Monthly Rentals"
          subtitle="Completed & active lending checkouts"
          data={monthlyTrend}
          dataKey="rentals"
          color="var(--area-sage)"
          variant="line"
        />
        <ChartCard
          title="Monthly Orders"
          subtitle="Branch book sales volume"
          data={monthlyTrend}
          dataKey="orders"
          color="var(--area-amber)"
          variant="line"
        />
      </div>

      <div className={styles.twoCol}>
        <section className={styles.card}>
          <div className={styles.sectionTop} style={{ marginBottom: '0.75rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700 }}>
              Low-Stock &amp; Out-of-Stock Alerts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('listings')}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              Manage Listings
            </button>
          </div>
          {listings.length === 0 ? (
            <p className={styles.pageSub}>
              No branch listings published yet — open <strong>Listings</strong> or <strong>Book Catalog</strong> to add your first title.
            </p>
          ) : lowStock.length === 0 ? (
            <p className={styles.pageSub}>All listings have healthy stock levels.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {lowStock.map((item) => (
                <div
                  key={item.listingId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.75rem',
                    borderRadius: '14px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: '0.86rem' }}>{item.title}</strong>
                    <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {item.listingId} · {item.quantity} left
                    </p>
                  </div>
                  <StatusBadge label={item.quantity === 0 ? 'Out of Stock' : 'Low Stock'} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.card}>
          <div className={styles.sectionTop} style={{ marginBottom: '0.75rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700 }}>
              Recent Branch Activity
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('borrowing')}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              View Borrowing
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {activity.length === 0 ? (
              <p className={styles.pageSub}>No branch activity recorded yet.</p>
            ) : (
              activity.slice(0, 5).map((act) => (
                <div
                  key={act.id}
                  style={{
                    padding: '0.7rem',
                    borderRadius: '14px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    fontSize: '0.82rem',
                  }}
                >
                  <p style={{ fontWeight: 600 }}>{act.message}</p>
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    {act.time}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* 2. Library Profile */
export function LibraryProfileSection({
  library,
  adminUser,
  onSave,
  onSaveAdmin,
  onChangePassword,
}) {
  const [form, setForm] = useState({
    name: library.name || '',
    phone: library.phone || '',
    libraryLocation: library.libraryLocation || '',
    location2: library.locations?.[1] || '',
    openingHours: library.openingHours || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [adminForm, setAdminForm] = useState({
    name: adminUser?.name || 'Hannah Okafor',
    phone: adminUser?.phone || '(555) 284-2210',
    address: adminUser?.address || '214 Elmwood Ave, Suite 2B',
    city: adminUser?.city || 'Oakwood',
  });
  const [adminError, setAdminError] = useState('');
  const [adminSuccess, setAdminSuccess] = useState('');
  const [savingAdmin, setSavingAdmin] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.libraryLocation.trim()) {
      setError('Name, phone, and location are required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        ...form,
        locations: [form.libraryLocation, form.location2],
      });
    } catch (err) {
      setError(err.message || 'Could not save library details.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    if (!adminForm.name.trim() || !adminForm.phone.trim()) {
      setAdminError('Name and phone are required.');
      setAdminSuccess('');
      return;
    }
    setAdminError('');
    setAdminSuccess('');
    setSavingAdmin(true);
    try {
      await onSaveAdmin?.({
        name: adminForm.name.trim(),
        phone: adminForm.phone.trim(),
        address: adminForm.address.trim(),
        city: adminForm.city.trim(),
      });
      setAdminSuccess('Administrator details saved.');
    } catch (err) {
      setAdminError(err.message || 'Could not save administrator details.');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handlePasswordCancel = () => {
    setPwOpen(false);
    setPwError('');
    setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!pwForm.currentPassword || !pwForm.newPassword || !pwForm.confirmPassword) {
      setPwError('All password fields are required.');
      setPwSuccess('');
      return;
    }
    if (pwForm.newPassword.length < 8) {
      setPwError('New password must be at least 8 characters.');
      setPwSuccess('');
      return;
    }
    if (pwForm.confirmPassword !== pwForm.newPassword) {
      setPwError('New password and confirmation do not match.');
      setPwSuccess('');
      return;
    }
    setPwError('');
    setPwSuccess('');
    setSavingPw(true);
    try {
      await onChangePassword?.({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
        confirmNewPassword: pwForm.confirmPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwOpen(false);
      setPwSuccess('Password updated successfully.');
    } catch (err) {
      setPwError(err.message || 'Could not update password.');
    } finally {
      setSavingPw(false);
    }
  };

  const adminEmail = adminUser?.email || '';
  const adminUsername = adminUser?.username || adminEmail.split('@')[0] || '';
  const registrationDate = adminUser?.readerCard?.joinDate || 'January 15, 2025';
  const accountStatus = adminUser?.readerCard?.status || 'Active';

  const readOnlyInputStyle = {
    background: 'var(--surface-2)',
    color: 'var(--text-muted)',
    cursor: 'not-allowed',
  };

  return (
    <div className={styles.pageStack}>
      <style>{`
        .lib-profile-cards-stack {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 1.25rem;
          width: 100%;
        }
        .lib-profile-grid-2 {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          column-gap: 1.25rem;
          row-gap: 1.25rem;
        }
        .lib-profile-pw-collapse {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition: grid-template-rows 240ms ease, opacity 200ms ease;
        }
        .lib-profile-pw-collapse[data-open="true"] {
          grid-template-rows: 1fr;
          opacity: 1;
        }
        .lib-profile-pw-inner {
          overflow: hidden;
        }
        @media (max-width: 767px) {
          .lib-profile-grid-2 {
            grid-template-columns: minmax(0, 1fr);
          }
        }
      `}</style>

      <div>
        <h1 className={styles.pageTitle}>Library Profile</h1>
        <p className={styles.pageSub}>
          Update your library&apos;s public details and manage your administrator account.
        </p>
      </div>

      <div className="lib-profile-cards-stack">
        <form
          onSubmit={handleSubmit}
          className={styles.card}
          style={{ display: 'grid', gap: '1.25rem', width: '100%' }}
        >
          <h2 className={styles.cardTitle}>Library Details</h2>

          <div className="lib-profile-grid-2">
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Library Name *</span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={styles.fieldControl}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Phone *</span>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={styles.fieldControl}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Library_Location *</span>
              <input
                type="text"
                value={form.libraryLocation}
                onChange={(e) => setForm({ ...form, libraryLocation: e.target.value })}
                className={styles.fieldControl}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Location 2 (optional)</span>
              <input
                type="text"
                value={form.location2}
                onChange={(e) => setForm({ ...form, location2: e.target.value })}
                className={styles.fieldControl}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Opening Hours</span>
              <input
                type="text"
                value={form.openingHours}
                onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                className={styles.fieldControl}
              />
            </label>
          </div>

          {error && <p className={styles.fieldError} role="alert">{error}</p>}

          <div>
            <button type="submit" disabled={saving} className={styles.btnPrimary}>
              {saving ? 'Saving…' : 'Save Library Profile'}
            </button>
          </div>
        </form>

        <section
          className={styles.card}
          style={{ display: 'grid', gap: '1.25rem', width: '100%' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
            <h2 className={styles.cardTitle}>Administrator Details</h2>
            <StatusBadge label={accountStatus} />
          </div>

          <form
            id="lib-admin-details-form"
            onSubmit={handleAdminSubmit}
            style={{ display: 'grid', gap: '1.25rem' }}
          >
            <div className="lib-profile-grid-2">
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Name *</span>
                <input
                  type="text"
                  value={adminForm.name}
                  onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                  className={styles.fieldControl}
                  required
                />
              </label>

              <label className={styles.field}>
                <span className={styles.fieldLabel}>Phone *</span>
                <input
                  type="text"
                  value={adminForm.phone}
                  onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                  className={styles.fieldControl}
                />
              </label>

              <label className={styles.field}>
                <span className={styles.fieldLabel}>Address</span>
                <input
                  type="text"
                  value={adminForm.address}
                  onChange={(e) => setAdminForm({ ...adminForm, address: e.target.value })}
                  className={styles.fieldControl}
                />
              </label>

              <label className={styles.field}>
                <span className={styles.fieldLabel}>City</span>
                <input
                  type="text"
                  value={adminForm.city}
                  onChange={(e) => setAdminForm({ ...adminForm, city: e.target.value })}
                  className={styles.fieldControl}
                />
              </label>

              <label className={styles.field}>
                <span className={styles.fieldLabel}>Email</span>
                <input
                  type="email"
                  value={adminEmail}
                  disabled
                  className={styles.fieldControl}
                  style={readOnlyInputStyle}
                />
              </label>

              <label className={styles.field}>
                <span className={styles.fieldLabel}>Username</span>
                <input
                  type="text"
                  value={adminUsername}
                  disabled
                  className={styles.fieldControl}
                  style={readOnlyInputStyle}
                />
              </label>

              <label className={styles.field}>
                <span className={styles.fieldLabel}>Registration Date</span>
                <input
                  type="text"
                  value={registrationDate}
                  disabled
                  className={styles.fieldControl}
                  style={readOnlyInputStyle}
                />
              </label>

              <div className={styles.field}>
                <span className={styles.fieldLabel}>Account Status</span>
                <div style={{ display: 'flex', alignItems: 'center', minHeight: '44px' }}>
                  <StatusBadge label={accountStatus} />
                </div>
              </div>
            </div>

            {adminError && <p className={styles.fieldError} role="alert">{adminError}</p>}
            {adminSuccess && (
              <p role="status" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--area-sage-dark)' }}>
                {adminSuccess}
              </p>
            )}
          </form>

          <div
            className="lib-profile-pw-collapse"
            data-open={pwOpen ? 'true' : 'false'}
            aria-hidden={!pwOpen}
          >
            <div className="lib-profile-pw-inner">
              <form
                onSubmit={handlePasswordSubmit}
                noValidate
                style={{
                  display: 'grid',
                  gap: '1rem',
                  padding: '1.15rem',
                  borderRadius: '14px',
                  border: '1px solid var(--border)',
                  background: 'var(--bg)',
                }}
              >
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text)' }}>
                  Change Password
                </h3>

                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Current Password</span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    tabIndex={pwOpen ? 0 : -1}
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    className={styles.fieldControl}
                    style={{ background: 'var(--surface)' }}
                  />
                </label>

                <div className="lib-profile-grid-2">
                  <label className={styles.field}>
                    <span className={styles.fieldLabel}>New Password</span>
                    <input
                      type="password"
                      autoComplete="new-password"
                      tabIndex={pwOpen ? 0 : -1}
                      value={pwForm.newPassword}
                      onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                      className={styles.fieldControl}
                      style={{ background: 'var(--surface)' }}
                    />
                  </label>

                  <label className={styles.field}>
                    <span className={styles.fieldLabel}>Confirm New Password</span>
                    <input
                      type="password"
                      autoComplete="new-password"
                      tabIndex={pwOpen ? 0 : -1}
                      value={pwForm.confirmPassword}
                      onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                      className={styles.fieldControl}
                      style={{ background: 'var(--surface)' }}
                    />
                  </label>
                </div>

                {pwError && <p className={styles.fieldError} role="alert">{pwError}</p>}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    tabIndex={pwOpen ? 0 : -1}
                    onClick={handlePasswordCancel}
                    className={styles.btnSecondary}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    tabIndex={pwOpen ? 0 : -1}
                    disabled={savingPw}
                    className={styles.btnPrimary}
                  >
                    {savingPw ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {pwSuccess && (
            <p role="status" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--area-sage-dark)' }}>
              {pwSuccess}
            </p>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <button
              type="submit"
              form="lib-admin-details-form"
              disabled={savingAdmin}
              className={styles.btnPrimary}
            >
              {savingAdmin ? 'Saving…' : 'Save Administrator Details'}
            </button>
            <button
              type="button"
              disabled={pwOpen}
              aria-expanded={pwOpen}
              onClick={() => {
                setPwError('');
                setPwSuccess('');
                setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                setPwOpen(true);
              }}
              className={styles.btnSecondary}
            >
              <Lock size={14} aria-hidden="true" />
              <span>Change Password</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

/* 3. Book Catalog */
export function BookCatalogSection({
  books,
  publicBooks = [],
  publicBooksLoading,
  publicBooksError,
  onRetryPublicBooks,
  categories,
  listings,
  onSaveBook,
  onDeleteBook,
  onGetPublicBook,
}) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [formatFilter, setFormatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('title');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formError, setFormError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [publicBookLoading, setPublicBookLoading] = useState(false);

  const [form, setForm] = useState({
    title: '',
    author: '',
    description: '',
    digitalOrPhysical: 'Both',
    url: '',
    categoryIds: [],
  });
  const [listingForm, setListingForm] = useState({
    price: '',
    quantity: '',
    rentCapability: false,
    rentPricePerWeek: '',
  });

  const mergedBooks = useMemo(() => {
    const libraryBookIds = new Set(books.map((book) => String(book.bookId)));
    const publicOnlyBooks = publicBooks
      .filter((book) => !libraryBookIds.has(String(book.bookId)))
      .map((book) => ({
        ...book,
        bookId: String(book.bookId),
        categoryNames: book.categories,
        categoryIds: book.categories
          .map((name) =>
            categories.find(
              (category) => category.categoryName.toLowerCase() === name.toLowerCase()
            )?.categoryId
          )
          .filter(Boolean),
        coverTone: '#526B40',
        listingStatus: 'Not listed',
        isPublicOnly: true,
      }));
    return [...books, ...publicOnlyBooks];
  }, [books, publicBooks, categories]);

  const getListingStatus = (book) =>
    book.isPublicOnly
      ? book.listingStatus
      : books.find((item) => String(item.bookId) === String(book.bookId))?.listingStatus ||
        listings.find((listing) => String(listing.bookId) === String(book.bookId))?.status ||
        'Active';

  const getCategoryNames = (ids = [], names = []) =>
    names.length
      ? names.join(', ')
      : ids
          .map((id) => categories.find((category) => category.categoryId === id)?.categoryName)
          .filter(Boolean)
          .join(', ') || 'Uncategorized';

  const filtered = useMemo(() => {
    const list = mergedBooks.filter((b) => {
      if (catFilter !== 'All' && !(b.categoryIds || []).includes(catFilter)) return false;
      if (formatFilter !== 'All' && b.digitalOrPhysical !== formatFilter) return false;
      if (statusFilter !== 'All' && getListingStatus(b) !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          String(b.title).toLowerCase().includes(q) ||
          String(b.author).toLowerCase().includes(q) ||
          String(b.bookId).toLowerCase().includes(q)
        );
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortBy === 'author'
        ? String(a.author).localeCompare(String(b.author))
        : String(a.title).localeCompare(String(b.title))
    );
  }, [mergedBooks, books, listings, catFilter, formatFilter, statusFilter, search, sortBy]);

  const openAdd = () => {
    setEditingBook(null);
    setFormError('');
    setForm({
      title: '',
      author: '',
      description: '',
      digitalOrPhysical: 'Both',
      url: '',
      categoryIds: categories[0] ? [categories[0].categoryId] : [],
    });
    setListingForm({
      price: '',
      quantity: '',
      rentCapability: false,
      rentPricePerWeek: '',
    });
    setDrawerOpen(true);
  };

  const openEdit = async (book) => {
    setEditingBook(book);
    setFormError('');
    setForm({
      title: book.title,
      author: book.author,
      description: book.description || '',
      digitalOrPhysical: book.digitalOrPhysical,
      url: book.url || '',
      categoryIds: book.categoryIds || [],
    });
    setDrawerOpen(true);
    if (!book.isPublicOnly || !onGetPublicBook) return;

    setPublicBookLoading(true);
    try {
      const details = await onGetPublicBook(book.bookId);
      const categoryIds = details.categories
        .map((name) =>
          categories.find(
            (category) => category.categoryName.toLowerCase() === name.toLowerCase()
          )?.categoryId
        )
        .filter(Boolean);
      setForm({
        title: details.title,
        author: details.author,
        description: details.description || '',
        digitalOrPhysical: details.digitalOrPhysical,
        url: details.url || '',
        categoryIds,
      });
    } catch (err) {
      setFormError(err.message || 'Could not load public book details.');
    } finally {
      setPublicBookLoading(false);
    }
  };

  const toggleCat = (catId) => {
    setForm((prev) => {
      const exists = prev.categoryIds.includes(catId);
      return {
        ...prev,
        categoryIds: exists
          ? prev.categoryIds.filter((id) => id !== catId)
          : [...prev.categoryIds, catId],
      };
    });
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.author.trim()) {
      setFormError('Title and Author are required.');
      return;
    }
    if (
      (form.digitalOrPhysical === 'Digital' || form.digitalOrPhysical === 'Both') &&
      !form.url.trim()
    ) {
      setFormError('Please provide a digital reader URL for Digital/Both books.');
      return;
    }

    if (!editingBook) {
      if (
        listingForm.price === '' ||
        Number.isNaN(Number(listingForm.price)) ||
        Number(listingForm.price) < 0
      ) {
        setFormError('Please enter a valid Price (0 or greater).');
        return;
      }
      if (form.digitalOrPhysical !== 'Digital') {
        const qty = Number(listingForm.quantity);
        if (
          listingForm.quantity === '' ||
          !Number.isInteger(qty) ||
          qty < 0
        ) {
          setFormError('Please enter a valid whole number Quantity (0 or greater).');
          return;
        }
      }
      if (
        listingForm.rentCapability &&
        (listingForm.rentPricePerWeek === '' ||
          Number.isNaN(Number(listingForm.rentPricePerWeek)) ||
          Number(listingForm.rentPricePerWeek) <= 0)
      ) {
        setFormError('Please enter a valid Rent Price Per Week (greater than 0).');
        return;
      }

      const isDigitalOnly = form.digitalOrPhysical === 'Digital';
      const listingPayload = {
        price: Number(listingForm.price),
        quantity: isDigitalOnly ? null : Number(listingForm.quantity),
        rentCapability: Boolean(listingForm.rentCapability),
        rentPricePerWeek: listingForm.rentCapability
          ? Number(listingForm.rentPricePerWeek)
          : null,
      };
      try {
        await onSaveBook(form, null, listingPayload);
        setDrawerOpen(false);
      } catch (err) {
        setFormError(err.message || 'Could not add the book.');
      }
      return;
    }

    try {
      await onSaveBook(form, editingBook?.bookId || null);
      setDrawerOpen(false);
    } catch (err) {
      setFormError(err.message || 'Could not update the book.');
    }
  };

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Book Catalog</h1>
          <p className={styles.pageSub}>
            Manage <code>Book</code> records: format (Digital_or_Physical), digital URLs, and categories.
          </p>
        </div>
        <button type="button" onClick={openAdd} className={styles.btnPrimary}>
          <Plus size={16} aria-hidden="true" />
          <span>Add Book</span>
        </button>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search Book_ID, Title, or Author..."
        onReset={() => {
          setSearch('');
          setCatFilter('All');
          setFormatFilter('All');
          setStatusFilter('All');
          setSortBy('title');
        }}
        filters={[
          {
            key: 'cat',
            label: 'Category',
            value: catFilter,
            onChange: setCatFilter,
            options: [
              { value: 'All', label: 'All Categories' },
              ...categories.map((c) => ({ value: c.categoryId, label: c.categoryName })),
            ],
          },
          {
            key: 'fmt',
            label: 'Digital_or_Physical',
            value: formatFilter,
            onChange: setFormatFilter,
            options: [
              { value: 'All', label: 'All Formats' },
              { value: 'Digital', label: 'Digital' },
              { value: 'Physical', label: 'Physical' },
              { value: 'Both', label: 'Both' },
            ],
          },
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'All', label: 'All Statuses' },
              { value: 'Active', label: 'Active' },
              { value: 'Paused', label: 'Paused' },
              { value: 'Out of Stock', label: 'Out of Stock' },
              { value: 'Not listed', label: 'Not listed' },
            ],
          },
          {
            key: 'sort',
            label: 'Sort',
            value: sortBy,
            onChange: setSortBy,
            options: [
              { value: 'title', label: 'Sort: Title' },
              { value: 'author', label: 'Sort: Author' },
            ],
          },
        ]}
      />

      {publicBooksLoading && <p role="status">Loading public books…</p>}
      {publicBooksError && (
        <div className={styles.card}>
          <p className={styles.fieldError} role="alert">{publicBooksError}</p>
          <button type="button" onClick={onRetryPublicBooks} className={styles.btnSecondary}>
            Retry
          </button>
        </div>
      )}
      <DataTable
        rowKey={(b) => b.bookId}
        rows={filtered}
        emptyIcon={BookOpen}
        emptyTitle="No books found"
        emptyDescription="Try changing the search text or filters."
        columns={[
          {
            key: 'title',
            header: 'Book',
            render: (b) => (
              <div>
                <strong>{b.title}</strong>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {b.author} · <code>{b.bookId}</code>
                </p>
              </div>
            ),
          },
          {
            key: 'digitalOrPhysical',
            header: 'Format',
            render: (b) => <StatusBadge label={b.digitalOrPhysical} />,
          },
          {
            key: 'categoryIds',
            header: 'Categories',
            render: (b) => getCategoryNames(b.categoryIds, b.categoryNames),
          },
          {
            key: 'status',
            header: 'Listing Status',
            render: (b) => <StatusBadge label={getListingStatus(b)} />,
          },
        ]}
        renderActions={(b) => (
          <>
            <button
              type="button"
              onClick={() => openEdit(b)}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              disabled={b.isPublicOnly}
              title={b.isPublicOnly ? 'This book is not in your library catalog.' : undefined}
              onClick={() => {
                setDeleteError('');
                setDeleteTarget(b);
              }}
              className={`${styles.btnDanger} ${styles.btnSm}`}
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>Delete</span>
            </button>
          </>
        )}
      />
      {deleteError && <p className={styles.fieldError} role="alert">{deleteError}</p>}

      <FormDrawer
        open={drawerOpen}
        title={editingBook ? `Edit ${editingBook.title}` : 'Add New Book'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={publicBookLoading}
              className={styles.btnPrimary}
            >
              {editingBook ? 'Save Book' : 'Create Book'}
            </button>
          </>
        }
      >
        {publicBookLoading && <p role="status">Loading book details…</p>}
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Title *</span>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Author *</span>
          <input
            type="text"
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Description</span>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Digital_or_Physical</span>
          <select
            value={form.digitalOrPhysical}
            onChange={(e) => setForm({ ...form, digitalOrPhysical: e.target.value })}
            className={styles.fieldControl}
          >
            <option value="Digital">Digital</option>
            <option value="Physical">Physical</option>
            <option value="Both">Both</option>
          </select>
        </label>
        {(form.digitalOrPhysical === 'Digital' || form.digitalOrPhysical === 'Both') && (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Digital URL *</span>
            <input
              type="url"
              placeholder="https://reader.area.library/books/..."
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
        )}
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Book_Category (Multi-select)</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            {categories.map((cat) => {
              const checked = form.categoryIds.includes(cat.categoryId);
              return (
                <button
                  key={cat.categoryId}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleCat(cat.categoryId)}
                  className={checked ? `${styles.btnPrimary} ${styles.btnSm}` : `${styles.btnSecondary} ${styles.btnSm}`}
                >
                  {cat.categoryName}
                </button>
              );
            })}
          </div>
        </div>
        {!editingBook && (
          <div
            style={{
              display: 'grid',
              gap: '0.85rem',
              paddingTop: '0.85rem',
              marginTop: '0.25rem',
              borderTop: '1px solid var(--border)',
            }}
          >
            <h3 style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text)' }}>
              Listing Details
            </h3>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Price *</span>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '0.85rem',
                    color: 'var(--text-muted)',
                    fontWeight: 600,
                    pointerEvents: 'none',
                  }}
                >
                  $
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={listingForm.price}
                  onChange={(e) =>
                    setListingForm((prev) => ({ ...prev, price: e.target.value }))
                  }
                  className={styles.fieldControl}
                  style={{ paddingLeft: '1.7rem' }}
                />
              </div>
            </label>

            {form.digitalOrPhysical !== 'Digital' && (
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Quantity *</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  placeholder="0"
                  value={listingForm.quantity}
                  onChange={(e) =>
                    setListingForm((prev) => ({ ...prev, quantity: e.target.value }))
                  }
                  className={styles.fieldControl}
                />
              </label>
            )}

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.86rem',
                fontWeight: 600,
                color: 'var(--text)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={listingForm.rentCapability}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setListingForm((prev) => ({
                    ...prev,
                    rentCapability: checked,
                    rentPricePerWeek: checked ? prev.rentPricePerWeek : '',
                  }));
                }}
              />
              <span>Available for rent</span>
            </label>

            {listingForm.rentCapability && (
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Rent Price Per Week *</span>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: '0.85rem',
                      color: 'var(--text-muted)',
                      fontWeight: 600,
                      pointerEvents: 'none',
                    }}
                  >
                    $
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={listingForm.rentPricePerWeek}
                    onChange={(e) =>
                      setListingForm((prev) => ({
                        ...prev,
                        rentPricePerWeek: e.target.value,
                      }))
                    }
                    className={styles.fieldControl}
                    style={{ paddingLeft: '1.7rem' }}
                  />
                </div>
              </label>
            )}
          </div>
        )}
        {formError && <p className={styles.fieldError} role="alert">{formError}</p>}
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Book?"
        message={`Remove "${deleteTarget?.title}" and its branch listing? This cannot be undone.`}
        confirmLabel="Delete Book"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await onDeleteBook(deleteTarget.bookId);
            setDeleteTarget(null);
          } catch (err) {
            setDeleteError(err.message || 'Could not remove the book from this library.');
          }
        }}
      />

    </div>
  );
}

/* 4. Listings (Listed_Book) */
export function ListingsSection({
  listings,
  books,
  onUpdateListing,
  onDeleteListing,
  onBulkAction,
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [form, setForm] = useState({
    price: 20,
    quantity: 1,
    status: 'Active',
    rentCapability: true,
    rentPricePerWeek: 4,
  });

  const enriched = listings.map((listing) => {
    const book = books.find((item) => String(item.bookId) === String(listing.bookId));
    return {
      ...listing,
      bookTitle: book?.title || listing.bookTitle || listing.bookId,
      digitalOrPhysical: book?.digitalOrPhysical || 'Physical',
    };
  });

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const openEdit = (row) => {
    setEditing(row);
    setForm({
      price: row.price,
      quantity: row.quantity,
      status: row.status,
      rentCapability: Boolean(row.rentCapability),
      rentPricePerWeek: row.rentPricePerWeek,
    });
  };

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Listings (Listed_Book)</h1>
          <p className={styles.pageSub}>
            Set sale price, stock quantity, rental capability, and weekly lending rates.
          </p>
        </div>

        {selectedIds.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            <button
              type="button"
              onClick={async () => {
                try {
                  await onBulkAction(selectedIds, 'activate');
                  setSelectedIds([]);
                  setActionError('');
                } catch (err) {
                  setActionError(err.message || 'Could not activate the selected listings.');
                }
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              Activate ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await onBulkAction(selectedIds, 'pause');
                  setSelectedIds([]);
                  setActionError('');
                } catch (err) {
                  setActionError(err.message || 'Could not pause the selected listings.');
                }
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              Pause ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await onBulkAction(selectedIds, 'restock');
                  setSelectedIds([]);
                  setActionError('');
                } catch (err) {
                  setActionError(err.message || 'Could not restock the selected listings.');
                }
              }}
              className={`${styles.btnPrimary} ${styles.btnSm}`}
            >
              +3 Restock ({selectedIds.length})
            </button>
          </div>
        )}
      </div>

      {actionError && <p className={styles.fieldError} role="alert">{actionError}</p>}
      {deleteError && <p className={styles.fieldError} role="alert">{deleteError}</p>}

      <DataTable
        rowKey={(r) => r.listingId}
        rows={enriched}
        emptyTitle="No books found"
        emptyDescription="There are no library listings to show."
        columns={[
          {
            key: 'select',
            header: 'Pick',
            render: (r) => (
              <input
                type="checkbox"
                aria-label={`Select ${r.listingId}`}
                checked={selectedIds.includes(r.listingId)}
                onChange={() => toggleSelect(r.listingId)}
              />
            ),
          },
          {
            key: 'listingId',
            header: 'Listing_ID',
            render: (r) => (
              <div>
                <strong>{r.bookTitle}</strong>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <code>{r.listingId}</code>
                </p>
              </div>
            ),
          },
          {
            key: 'price',
            header: 'Price',
            render: (r) => `$${Number(r.price).toFixed(2)}`,
          },
          {
            key: 'quantity',
            header: 'Quantity',
            render: (r) => {
              const isDigital =
                r.digitalOrPhysical === 'Digital' ||
                r.quantity === null ||
                r.quantity === undefined ||
                r.quantity === '';
              if (isDigital) return <span>—</span>;
              return Number(r.quantity) === 0 ? (
                <StatusBadge label="Out of Stock" tone="danger" />
              ) : (
                <span>{r.quantity}</span>
              );
            },
          },
          {
            key: 'rentCapability',
            header: 'Rent',
            render: (r) =>
              r.rentCapability ? `$${r.rentPricePerWeek}/wk` : 'Sale only',
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) => (
              <StatusBadge
                label={
                  r.digitalOrPhysical === 'Digital' && r.status === 'Out of Stock'
                    ? 'Active'
                    : r.status
                }
              />
            ),
          },
        ]}
        renderActions={(r) => (
          <>
            <button
              type="button"
              onClick={() => openEdit(r)}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit Listing</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteError('');
                setDeleteTarget(r);
              }}
              className={`${styles.btnDanger} ${styles.btnSm}`}
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>Delete</span>
            </button>
          </>
        )}
      />

      <FormDrawer
        open={Boolean(editing)}
        title={`Edit ${editing?.listingId}`}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await onUpdateListing(editing.listingId, {
                    price: Number(form.price),
                    quantity: Number(form.quantity),
                    status: form.status,
                    rentCapability: form.rentCapability,
                    rentPricePerWeek: Number(form.rentPricePerWeek),
                  });
                  setEditing(null);
                  setFormError('');
                } catch (err) {
                  setFormError(err.message || 'Could not update this listing.');
                }
              }}
              className={styles.btnPrimary}
            >
              Save Listing
            </button>
          </>
        }
      >
        {formError && <p className={styles.fieldError} role="alert">{formError}</p>}
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Price ($)</span>
          <input
            type="number"
            min="0.01"
            step="0.5"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Quantity</span>
          <input
            type="number"
            min="0"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Status</span>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className={styles.fieldControl}
          >
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minHeight: '44px' }}>
          <input
            type="checkbox"
            checked={form.rentCapability}
            onChange={(e) => setForm({ ...form, rentCapability: e.target.checked })}
          />
          <span>Available for rent</span>
        </label>
        {form.rentCapability && (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Rent Price Per Week ($)</span>
            <input
              type="number"
              min="1"
              step="0.5"
              value={form.rentPricePerWeek}
              onChange={(e) => setForm({ ...form, rentPricePerWeek: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
        )}
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Listing?"
        message={`Remove "${deleteTarget?.bookTitle}" and its listing from your library? This cannot be undone.`}
        confirmLabel="Delete Listing"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await onDeleteListing(deleteTarget.bookId);
            setDeleteTarget(null);
            setDeleteError('');
          } catch (err) {
            setDeleteError(err.message || 'Could not remove this listing.');
          }
        }}
      />
    </div>
  );
}

/* 5. Categories (Book_Category) */
export function BookCategoriesSection({ categories, books, onSaveCategory, onDeleteCategory }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formError, setFormError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [form, setForm] = useState({ categoryName: '', description: '' });

  const withCounts = categories.map((c) => ({
    ...c,
    bookCount:
      c.booksCount ??
      books.filter((b) => (b.categoryIds || []).includes(c.categoryId)).length,
  }));

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Book Categories (Book_Category)</h1>
          <p className={styles.pageSub}>Organize catalog genres and view linked title counts.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormError('');
            setForm({ categoryName: '', description: '' });
            setDrawerOpen(true);
          }}
          className={styles.btnPrimary}
        >
          <Plus size={16} aria-hidden="true" />
          <span>New Category</span>
        </button>
      </div>

      <DataTable
        rowKey={(c) => c.categoryId}
        rows={withCounts}
        emptyIcon={Tags}
        columns={[
          { key: 'categoryName', header: 'Category_Name', render: (c) => <strong>{c.categoryName}</strong> },
          { key: 'description', header: 'Description' },
          { key: 'bookCount', header: 'Books', render: (c) => <StatusBadge label={`${c.bookCount} books`} tone="info" /> },
        ]}
        renderActions={(c) => (
          <>
            <button
              type="button"
              onClick={() => {
                setEditing(c);
                setFormError('');
                setForm({ categoryName: c.categoryName, description: c.description });
                setDrawerOpen(true);
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteError('');
                setDeleteTarget(c);
              }}
              className={`${styles.btnDanger} ${styles.btnSm}`}
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>Delete</span>
            </button>
          </>
        )}
      />

      {deleteError && <p className={styles.fieldError} role="alert">{deleteError}</p>}

      <FormDrawer
        open={drawerOpen}
        title={editing ? 'Edit Book Category' : 'Create Book Category'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!form.categoryName.trim()) return;
                try {
                  await onSaveCategory(form, editing?.categoryId || null);
                  setDrawerOpen(false);
                  setFormError('');
                } catch (err) {
                  setFormError(err.message || 'Could not save this category.');
                }
              }}
              className={styles.btnPrimary}
            >
              Save Category
            </button>
          </>
        }
      >
        {formError && <p className={styles.fieldError} role="alert">{formError}</p>}
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Category_Name *</span>
          <input
            type="text"
            value={form.categoryName}
            onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Description</span>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        message={`Remove "${deleteTarget?.categoryName}"? Books in this category will remain in the catalog.`}
        confirmLabel="Delete Category"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await onDeleteCategory(deleteTarget.categoryId);
            setDeleteTarget(null);
          } catch (err) {
            setDeleteError(err.message || 'Could not delete this category.');
          }
        }}
      />
    </div>
  );
}
