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
  const physicalCopies = listings.reduce(
    (s, l) => s + (l.Status !== 'Paused' ? Number(l.Quantity || 0) : 0),
    0
  );
  const digitalCount = books.filter(
    (b) => b.Digital_or_Physical === 'Digital' || b.Digital_or_Physical === 'Both'
  ).length;
  const activeRentals = rents.filter((r) => r.Status === 'Active').length;
  const overdueReturns = rents.filter((r) => r.Status === 'Overdue').length;
  const pendingBorrows = rents.filter((r) => r.Status === 'Pending').length;
  const completedOrders = orders.filter((o) => o.Status !== 'Cancelled');
  const revenue =
    completedOrders.reduce((s, o) => s + Number(o.Transaction?.Total_Price || 0), 0) +
    rents
      .filter((r) => r.Status !== 'Rejected')
      .reduce((s, r) => s + Number(r.Total_Price || 0), 0);

  const lowStock = listings
    .filter((l) => l.Quantity <= 2)
    .map((l) => ({
      ...l,
      title: books.find((b) => b.Book_ID === l.Book_ID)?.Title || l.Book_ID,
    }));

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>{data.library.Name} · Overview</h1>
          <p className={styles.pageSub}>
            Inventory, lending requests, digital access, and financial ledger for your branch.
          </p>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <StatCard label="Total Titles" value={books.length} sublabel="Managed catalog" icon={<BookOpen size={16} />} />
        <StatCard label="Physical Copies" value={physicalCopies} sublabel={`${listings.length} active listings`} icon={<Package size={16} />} />
        <StatCard label="Digital Books" value={digitalCount} sublabel="Online reader enabled" icon={<Globe size={16} />} />
        <StatCard label="Active Rentals" value={activeRentals} sublabel={`${pendingBorrows} pending requests`} icon={<Clock size={16} />} />
        <StatCard label="Overdue Returns" value={overdueReturns} sublabel="Require follow-up" icon={<AlertTriangle size={16} />} />
        <StatCard label="Pending Borrows" value={pendingBorrows} sublabel="Awaiting approval" icon={<CheckCircle2 size={16} />} />
        <StatCard label="Orders This Month" value={completedOrders.length} sublabel="Purchases processed" icon={<ShoppingBag size={16} />} />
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
                  key={item.Listing_ID}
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
                      {item.Listing_ID} · {item.Quantity} left
                    </p>
                  </div>
                  <StatusBadge label={item.Quantity === 0 ? 'Out of Stock' : 'Low Stock'} />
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
    Name: library.Name || '',
    Phone: library.Phone || '',
    Library_Location: library.Library_Location || '',
    Location_2: library.Locations?.[1] || '',
    Opening_Hours: library.Opening_Hours || '',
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
    if (!form.Name.trim() || !form.Phone.trim() || !form.Library_Location.trim()) {
      setError('Name, phone, and location are required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        ...form,
        Locations: [form.Library_Location, form.Location_2],
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    if (!adminForm.name.trim()) {
      setAdminError('Name is required.');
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

  const adminEmail = adminUser?.email || 'library.admin@area.library';
  const adminUsername =
    adminUser?.username || adminEmail.split('@')[0] || 'hannah.okafor';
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
                value={form.Name}
                onChange={(e) => setForm({ ...form, Name: e.target.value })}
                className={styles.fieldControl}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Phone *</span>
              <input
                type="text"
                value={form.Phone}
                onChange={(e) => setForm({ ...form, Phone: e.target.value })}
                className={styles.fieldControl}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Library_Location *</span>
              <input
                type="text"
                value={form.Library_Location}
                onChange={(e) => setForm({ ...form, Library_Location: e.target.value })}
                className={styles.fieldControl}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Location 2 (optional)</span>
              <input
                type="text"
                value={form.Location_2}
                onChange={(e) => setForm({ ...form, Location_2: e.target.value })}
                className={styles.fieldControl}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Opening Hours</span>
              <input
                type="text"
                value={form.Opening_Hours}
                onChange={(e) => setForm({ ...form, Opening_Hours: e.target.value })}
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
                <span className={styles.fieldLabel}>Phone</span>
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
export function BookCatalogSection({ books, categories, listings, onSaveBook, onDeleteBook }) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [formatFilter, setFormatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('title');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formError, setFormError] = useState('');

  const [form, setForm] = useState({
    Title: '',
    Author: '',
    Description: '',
    Digital_or_Physical: 'Both',
    URL: '',
    Category_IDs: [],
  });
  const [listingForm, setListingForm] = useState({
    Price: '',
    Quantity: '',
    Rent_Capability: false,
    Rent_Price_Per_Week: '',
  });

  const getListingStatus = (bookId) =>
    listings.find((l) => l.Book_ID === bookId)?.Status || 'Active';

  const getCategoryNames = (ids = []) =>
    ids
      .map((id) => categories.find((c) => c.Category_ID === id)?.Category_Name)
      .filter(Boolean)
      .join(', ') || 'Uncategorized';

  const filtered = useMemo(() => {
    const list = books.filter((b) => {
      if (catFilter !== 'All' && !(b.Category_IDs || []).includes(catFilter)) return false;
      if (formatFilter !== 'All' && b.Digital_or_Physical !== formatFilter) return false;
      if (statusFilter !== 'All' && getListingStatus(b.Book_ID) !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          b.Title.toLowerCase().includes(q) ||
          b.Author.toLowerCase().includes(q) ||
          b.Book_ID.toLowerCase().includes(q)
        );
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortBy === 'author'
        ? a.Author.localeCompare(b.Author)
        : a.Title.localeCompare(b.Title)
    );
  }, [books, listings, catFilter, formatFilter, statusFilter, search, sortBy]);

  const openAdd = () => {
    setEditingBook(null);
    setFormError('');
    setForm({
      Title: '',
      Author: '',
      Description: '',
      Digital_or_Physical: 'Both',
      URL: '',
      Category_IDs: categories[0] ? [categories[0].Category_ID] : [],
    });
    setListingForm({
      Price: '',
      Quantity: '',
      Rent_Capability: false,
      Rent_Price_Per_Week: '',
    });
    setDrawerOpen(true);
  };

  const openEdit = (book) => {
    setEditingBook(book);
    setFormError('');
    setForm({
      Title: book.Title,
      Author: book.Author,
      Description: book.Description,
      Digital_or_Physical: book.Digital_or_Physical,
      URL: book.URL || '',
      Category_IDs: book.Category_IDs || [],
    });
    setDrawerOpen(true);
  };

  const toggleCat = (catId) => {
    setForm((prev) => {
      const exists = prev.Category_IDs.includes(catId);
      return {
        ...prev,
        Category_IDs: exists
          ? prev.Category_IDs.filter((id) => id !== catId)
          : [...prev.Category_IDs, catId],
      };
    });
  };

  const handleSave = async () => {
    if (!form.Title.trim() || !form.Author.trim()) {
      setFormError('Title and Author are required.');
      return;
    }
    if (
      (form.Digital_or_Physical === 'Digital' || form.Digital_or_Physical === 'Both') &&
      !form.URL.trim()
    ) {
      setFormError('Please provide a digital reader URL for Digital/Both books.');
      return;
    }

    if (!editingBook) {
      if (
        listingForm.Price === '' ||
        Number.isNaN(Number(listingForm.Price)) ||
        Number(listingForm.Price) < 0
      ) {
        setFormError('Please enter a valid Price (0 or greater).');
        return;
      }
      if (form.Digital_or_Physical !== 'Digital') {
        const qty = Number(listingForm.Quantity);
        if (
          listingForm.Quantity === '' ||
          !Number.isInteger(qty) ||
          qty < 0
        ) {
          setFormError('Please enter a valid whole number Quantity (0 or greater).');
          return;
        }
      }
      if (
        listingForm.Rent_Capability &&
        (listingForm.Rent_Price_Per_Week === '' ||
          Number.isNaN(Number(listingForm.Rent_Price_Per_Week)) ||
          Number(listingForm.Rent_Price_Per_Week) < 0)
      ) {
        setFormError('Please enter a valid Rent Price Per Week (0 or greater).');
        return;
      }

      const isDigitalOnly = form.Digital_or_Physical === 'Digital';
      const listingPayload = {
        Price: Number(listingForm.Price),
        Quantity: isDigitalOnly ? null : Number(listingForm.Quantity),
        Rent_Capability: Boolean(listingForm.Rent_Capability),
        Rent_Price_Per_Week: listingForm.Rent_Capability
          ? Number(listingForm.Rent_Price_Per_Week)
          : null,
      };
      await onSaveBook(form, null, listingPayload);
      setDrawerOpen(false);
      return;
    }

    await onSaveBook(form, editingBook?.Book_ID || null);
    setDrawerOpen(false);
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
              ...categories.map((c) => ({ value: c.Category_ID, label: c.Category_Name })),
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

      <DataTable
        rowKey={(b) => b.Book_ID}
        rows={filtered}
        emptyIcon={BookOpen}
        emptyTitle="No books match your filters"
        columns={[
          {
            key: 'Title',
            header: 'Book',
            render: (b) => (
              <div>
                <strong>{b.Title}</strong>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  {b.Author} · <code>{b.Book_ID}</code>
                </p>
              </div>
            ),
          },
          {
            key: 'Digital_or_Physical',
            header: 'Format',
            render: (b) => <StatusBadge label={b.Digital_or_Physical} />,
          },
          {
            key: 'Category_IDs',
            header: 'Categories',
            render: (b) => getCategoryNames(b.Category_IDs),
          },
          {
            key: 'Status',
            header: 'Listing Status',
            render: (b) => <StatusBadge label={getListingStatus(b.Book_ID)} />,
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
              onClick={() => setDeleteTarget(b)}
              className={`${styles.btnDanger} ${styles.btnSm}`}
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>Delete</span>
            </button>
          </>
        )}
      />

      <FormDrawer
        open={drawerOpen}
        title={editingBook ? `Edit ${editingBook.Title}` : 'Add New Book'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={handleSave} className={styles.btnPrimary}>
              {editingBook ? 'Save Book' : 'Create Book'}
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Title *</span>
          <input
            type="text"
            value={form.Title}
            onChange={(e) => setForm({ ...form, Title: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Author *</span>
          <input
            type="text"
            value={form.Author}
            onChange={(e) => setForm({ ...form, Author: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Description</span>
          <textarea
            rows={3}
            value={form.Description}
            onChange={(e) => setForm({ ...form, Description: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Digital_or_Physical</span>
          <select
            value={form.Digital_or_Physical}
            onChange={(e) => setForm({ ...form, Digital_or_Physical: e.target.value })}
            className={styles.fieldControl}
          >
            <option value="Digital">Digital</option>
            <option value="Physical">Physical</option>
            <option value="Both">Both</option>
          </select>
        </label>
        {(form.Digital_or_Physical === 'Digital' || form.Digital_or_Physical === 'Both') && (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Digital URL *</span>
            <input
              type="url"
              placeholder="https://reader.area.library/books/..."
              value={form.URL}
              onChange={(e) => setForm({ ...form, URL: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
        )}
        <div className={styles.field}>
          <span className={styles.fieldLabel}>Book_Category (Multi-select)</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            {categories.map((cat) => {
              const checked = form.Category_IDs.includes(cat.Category_ID);
              return (
                <button
                  key={cat.Category_ID}
                  type="button"
                  aria-pressed={checked}
                  onClick={() => toggleCat(cat.Category_ID)}
                  className={checked ? `${styles.btnPrimary} ${styles.btnSm}` : `${styles.btnSecondary} ${styles.btnSm}`}
                >
                  {cat.Category_Name}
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
                  value={listingForm.Price}
                  onChange={(e) =>
                    setListingForm((prev) => ({ ...prev, Price: e.target.value }))
                  }
                  className={styles.fieldControl}
                  style={{ paddingLeft: '1.7rem' }}
                />
              </div>
            </label>

            {form.Digital_or_Physical !== 'Digital' && (
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Quantity *</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  placeholder="0"
                  value={listingForm.Quantity}
                  onChange={(e) =>
                    setListingForm((prev) => ({ ...prev, Quantity: e.target.value }))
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
                checked={listingForm.Rent_Capability}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setListingForm((prev) => ({
                    ...prev,
                    Rent_Capability: checked,
                    Rent_Price_Per_Week: checked ? prev.Rent_Price_Per_Week : '',
                  }));
                }}
              />
              <span>Available for rent</span>
            </label>

            {listingForm.Rent_Capability && (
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
                    value={listingForm.Rent_Price_Per_Week}
                    onChange={(e) =>
                      setListingForm((prev) => ({
                        ...prev,
                        Rent_Price_Per_Week: e.target.value,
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
        message={`Remove "${deleteTarget?.Title}" and its branch listing? This cannot be undone.`}
        confirmLabel="Delete Book"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await onDeleteBook(deleteTarget.Book_ID);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* 4. Listings (Listed_Book) */
export function ListingsSection({ listings, books, onUpdateListing, onBulkAction }) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    Price: 20,
    Quantity: 1,
    Status: 'Active',
    Rent_Capability: true,
    Rent_Price_Per_Week: 4,
  });

  const enriched = listings.map((l) => {
    const book = books.find((b) => b.Book_ID === l.Book_ID);
    return {
      ...l,
      Book_Title: book?.Title || l.Book_ID,
      Digital_or_Physical: book?.Digital_or_Physical || 'Physical',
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
      Price: row.Price,
      Quantity: row.Quantity,
      Status: row.Status,
      Rent_Capability: Boolean(row.Rent_Capability),
      Rent_Price_Per_Week: row.Rent_Price_Per_Week,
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
                await onBulkAction(selectedIds, 'activate');
                setSelectedIds([]);
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              Activate ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={async () => {
                await onBulkAction(selectedIds, 'pause');
                setSelectedIds([]);
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              Pause ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={async () => {
                await onBulkAction(selectedIds, 'restock');
                setSelectedIds([]);
              }}
              className={`${styles.btnPrimary} ${styles.btnSm}`}
            >
              +3 Restock ({selectedIds.length})
            </button>
          </div>
        )}
      </div>

      <DataTable
        rowKey={(r) => r.Listing_ID}
        rows={enriched}
        columns={[
          {
            key: 'select',
            header: 'Pick',
            render: (r) => (
              <input
                type="checkbox"
                aria-label={`Select ${r.Listing_ID}`}
                checked={selectedIds.includes(r.Listing_ID)}
                onChange={() => toggleSelect(r.Listing_ID)}
              />
            ),
          },
          {
            key: 'Listing_ID',
            header: 'Listing_ID',
            render: (r) => (
              <div>
                <strong>{r.Book_Title}</strong>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <code>{r.Listing_ID}</code>
                </p>
              </div>
            ),
          },
          { key: 'Price', header: 'Price', render: (r) => `$${Number(r.Price).toFixed(2)}` },
          {
            key: 'Quantity',
            header: 'Quantity',
            render: (r) => {
              const isDigital =
                r.Digital_or_Physical === 'Digital' ||
                r.Quantity === null ||
                r.Quantity === undefined ||
                r.Quantity === '';
              if (isDigital) return <span>—</span>;
              return Number(r.Quantity) === 0 ? (
                <StatusBadge label="Out of Stock" tone="danger" />
              ) : (
                <span>{r.Quantity}</span>
              );
            },
          },
          {
            key: 'Rent_Capability',
            header: 'Rent',
            render: (r) =>
              r.Rent_Capability ? `$${r.Rent_Price_Per_Week}/wk` : 'Sale only',
          },
          {
            key: 'Status',
            header: 'Status',
            render: (r) => (
              <StatusBadge
                label={
                  r.Digital_or_Physical === 'Digital' && r.Status === 'Out of Stock'
                    ? 'Active'
                    : r.Status
                }
              />
            ),
          },
        ]}
        renderActions={(r) => (
          <button
            type="button"
            onClick={() => openEdit(r)}
            className={`${styles.btnSecondary} ${styles.btnSm}`}
          >
            <Pencil size={13} aria-hidden="true" />
            <span>Edit Listing</span>
          </button>
        )}
      />

      <FormDrawer
        open={Boolean(editing)}
        title={`Edit ${editing?.Listing_ID}`}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await onUpdateListing(editing.Listing_ID, {
                  Price: Number(form.Price),
                  Quantity: Number(form.Quantity),
                  Status: form.Status,
                  Rent_Capability: form.Rent_Capability,
                  Rent_Price_Per_Week: Number(form.Rent_Price_Per_Week),
                });
                setEditing(null);
              }}
              className={styles.btnPrimary}
            >
              Save Listing
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Price ($)</span>
          <input
            type="number"
            min="0"
            step="0.5"
            value={form.Price}
            onChange={(e) => setForm({ ...form, Price: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Quantity</span>
          <input
            type="number"
            min="0"
            value={form.Quantity}
            onChange={(e) => setForm({ ...form, Quantity: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Status</span>
          <select
            value={form.Status}
            onChange={(e) => setForm({ ...form, Status: e.target.value })}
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
            checked={form.Rent_Capability}
            onChange={(e) => setForm({ ...form, Rent_Capability: e.target.checked })}
          />
          <span>Available for rent</span>
        </label>
        {form.Rent_Capability && (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Rent Price Per Week ($)</span>
            <input
              type="number"
              min="1"
              step="0.5"
              value={form.Rent_Price_Per_Week}
              onChange={(e) => setForm({ ...form, Rent_Price_Per_Week: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
        )}
      </FormDrawer>
    </div>
  );
}

/* 5. Categories (Book_Category) */
export function BookCategoriesSection({ categories, books, onSaveCategory, onDeleteCategory }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ Category_Name: '', Description: '' });

  const withCounts = categories.map((c) => ({
    ...c,
    bookCount: books.filter((b) => (b.Category_IDs || []).includes(c.Category_ID)).length,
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
            setForm({ Category_Name: '', Description: '' });
            setDrawerOpen(true);
          }}
          className={styles.btnPrimary}
        >
          <Plus size={16} aria-hidden="true" />
          <span>New Category</span>
        </button>
      </div>

      <DataTable
        rowKey={(c) => c.Category_ID}
        rows={withCounts}
        emptyIcon={Tags}
        columns={[
          { key: 'Category_Name', header: 'Category_Name', render: (c) => <strong>{c.Category_Name}</strong> },
          { key: 'Description', header: 'Description' },
          { key: 'bookCount', header: 'Books', render: (c) => <StatusBadge label={`${c.bookCount} books`} tone="info" /> },
        ]}
        renderActions={(c) => (
          <>
            <button
              type="button"
              onClick={() => {
                setEditing(c);
                setForm({ Category_Name: c.Category_Name, Description: c.Description });
                setDrawerOpen(true);
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(c)}
              className={`${styles.btnDanger} ${styles.btnSm}`}
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>Delete</span>
            </button>
          </>
        )}
      />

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
                if (!form.Category_Name.trim()) return;
                await onSaveCategory(form, editing?.Category_ID || null);
                setDrawerOpen(false);
              }}
              className={styles.btnPrimary}
            >
              Save Category
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Category_Name *</span>
          <input
            type="text"
            value={form.Category_Name}
            onChange={(e) => setForm({ ...form, Category_Name: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Description</span>
          <textarea
            rows={3}
            value={form.Description}
            onChange={(e) => setForm({ ...form, Description: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        message={`Remove "${deleteTarget?.Category_Name}"? Books in this category will remain in the catalog.`}
        confirmLabel="Delete Category"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await onDeleteCategory(deleteTarget.Category_ID);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
