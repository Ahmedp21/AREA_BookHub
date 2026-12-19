import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  Download,
  Eye,
  Plus,
  RotateCw,
  ShoppingBag,
} from 'lucide-react';
import {
  ConfirmDialog,
  DataTable,
  FilterBar,
  FormDrawer,
  StatusBadge,
} from '../../components/admin/AdminPrimitives';
import styles from '../../components/admin/AdminTheme.module.css';
import {
  DetailedReport,
  ManagerialReport,
  formatMoney,
  formatNumber,
  groupRows,
  summarize,
} from '../../components/admin/ReportsKit';
import { PAYMENT_METHOD_OPTIONS } from '../../utils/paymentMethods';
import { getTodayIso, offsetIso } from '../../utils/clock';

function downloadCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [
    headers.map(esc).join(','),
    ...rows.map((r) => r.map(esc).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* 7. Borrowing and Rentals */
function createInitialRentForm() {
  return {
    listingId: '',
    borrowerName: '',
    borrowerEmail: '',
    startDate: getTodayIso(),
    weeks: '1',
    paymentMethod: PAYMENT_METHOD_OPTIONS[0],
    totalPrice: 4,
  };
}

function getDurationValidationError(weeksValue) {
  const raw = String(weeksValue ?? '').trim();
  if (!raw) return 'Rental duration is required.';
  if (!/^\d+$/.test(raw)) return 'Rental duration must be a whole number of weeks.';
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1) {
    return 'Rental duration must be at least 1 week.';
  }
  return '';
}

export function BorrowingRentalsSection({
  rents,
  listings,
  books,
  onUpdateRentStatus,
  onCreateRent,
  onLoadListings,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [listingsLoading, setListingsLoading] = useState(false);
  const [listingsError, setListingsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [updatingRentId, setUpdatingRentId] = useState(null);
  const [statusMenu, setStatusMenu] = useState(null);
  const actionsByStatus = {
    Pending: [
      { label: 'Approve', nextStatus: 'Active' },
      { label: 'Reject', nextStatus: 'Rejected', danger: true },
    ],
  };
  const [rentalListings, setRentalListings] = useState(
    Array.isArray(listings) ? listings : []
  );

  const rentableListings = rentalListings.filter(
    (listing) =>
      listing.listingId && listing.rentCapability && listing.quantity > 0
  );
  const [form, setForm] = useState(createInitialRentForm);
  const durationError = getDurationValidationError(form.weeks);
  const computedEndDate =
    !durationError && form.startDate
      ? offsetIso(Number(form.weeks) * 7, form.startDate)
      : '';

  const filtered = useMemo(() => {
    return (Array.isArray(rents) ? rents : []).filter((r) => {
      if (
        statusFilter !== 'All' &&
        String(r.status || '').toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return [r.bookTitle, r.listingId, r.borrowerName, r.borrowerEmail].some(
          (value) => String(value || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rents, statusFilter, search]);

  const overdueCount = (Array.isArray(rents) ? rents : []).filter(
    (r) => r.status === 'Overdue'
  ).length;

  const handleUpdateStatus = async (rent, nextStatus) => {
    setStatusMenu(null);
    setUpdatingRentId(rent.rentId);
    try {
      await onUpdateRentStatus(rent, nextStatus);
      setActionError('');
    } catch (err) {
      setActionError(err.message || 'Could not update this rental.');
    } finally {
      setUpdatingRentId(null);
    }
  };

  const handleCreate = async () => {
    if (!form.listingId) {
      setFormError('Select a listing.');
      return;
    }
    if (!form.borrowerName.trim() || !form.borrowerEmail.trim()) {
      setFormError('Borrower name and email are required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.borrowerEmail.trim())) {
      setFormError('Enter a valid borrower email address.');
      return;
    }
    if (!form.startDate) {
      setFormError('Start_Date is required.');
      return;
    }
    if (durationError || !computedEndDate) {
      setFormError(durationError || 'Enter a valid rental duration.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await onCreateRent({
        ...form,
        endDate: computedEndDate,
      });
      setForm(createInitialRentForm());
      setDrawerOpen(false);
    } catch (err) {
      setFormError(err.message || 'Conflict detected.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDrawer = async () => {
    setFormError('');
    setForm((prev) => ({
      ...prev,
      weeks: '1',
      paymentMethod: PAYMENT_METHOD_OPTIONS[0],
    }));
    setDrawerOpen(true);
    setListingsLoading(true);
    setListingsError('');
    try {
      const result = await onLoadListings();
      setRentalListings(Array.isArray(result) ? result : []);
    } catch (err) {
      setListingsError(err.message || 'Could not load listings.');
    } finally {
      setListingsLoading(false);
    }
  };

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Borrowing &amp; Rentals (Rent)</h1>
          <p className={styles.pageSub}>
            Approve/reject borrow requests, track returns, and block overlapping listing conflicts.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenDrawer}
          className={styles.btnPrimary}
        >
          <Plus size={16} aria-hidden="true" />
          <span>New Walk-in Rent</span>
        </button>
      </div>

      {overdueCount > 0 && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '0.85rem 1rem',
            borderRadius: '16px',
            border: '1px solid var(--area-status-danger-border)',
            background: 'var(--danger-bg)',
            color: 'var(--danger)',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          <AlertTriangle size={17} aria-hidden="true" />
          <span>
            {overdueCount} overdue return{overdueCount > 1 ? 's' : ''} highlighted below.
          </span>
        </div>
      )}

      {actionError && <p className={styles.fieldError} role="alert">{actionError}</p>}

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search book, Listing ID, or borrower..."
        onReset={() => {
          setSearch('');
          setStatusFilter('All');
        }}
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'All', label: 'All Statuses' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Active', label: 'Active' },
              { value: 'Overdue', label: 'Overdue' },
              { value: 'Returned', label: 'Returned' },
              { value: 'Cancelled', label: 'Cancelled' },
              { value: 'Rejected', label: 'Rejected' },
            ],
          },
        ]}
      />

      <DataTable
        rowKey={(r) => r.rentId}
        rows={filtered}
        emptyIcon={CalendarClock}
        emptyTitle="No rental records match"
        columns={[
          {
            key: 'bookTitle',
            header: 'Book',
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
            key: 'borrowerName',
            header: 'Borrower',
            render: (r) => (
              <div>
                <span>{r.borrowerName}</span>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{r.borrowerEmail}</p>
              </div>
            ),
          },
          { key: 'startDate', header: 'Start_Date' },
          { key: 'endDate', header: 'End_Date' },
          {
            key: 'weeklyPrice',
            header: 'Weekly / Total',
            render: (r) => `$${r.weeklyPrice}/wk · $${r.totalPrice}`,
          },
          {
            key: 'status',
            header: 'Status',
            render: (r) => <StatusBadge label={r.status} />,
          },
        ]}
        renderActions={(r) => {
          const isBusy = updatingRentId === r.rentId;

          // Active / Overdue rentals are already approved — the only action is
          // to mark them returned, so show a single button instead of a dropdown.
          if (r.status === 'Active' || r.status === 'Overdue') {
            return (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleUpdateStatus(r, 'Returned')}
                className={`${styles.btnSecondary} ${styles.btnSm}`}
              >
                <RotateCw size={13} aria-hidden="true" />
                <span>{isBusy ? 'Updating...' : 'Mark as Return'}</span>
              </button>
            );
          }

          const menuOpen = statusMenu?.rentId === r.rentId;
          const actions = actionsByStatus[r.status] || [];
          if (actions.length === 0) {
            return <span style={{ color: 'var(--text-muted)' }}>—</span>;
          }
          return (
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              disabled={isBusy}
              onClick={(event) => {
                if (menuOpen) {
                  setStatusMenu(null);
                  return;
                }
                const rect = event.currentTarget.getBoundingClientRect();
                setStatusMenu({
                  rentId: r.rentId,
                  top: rect.bottom + 6,
                  right: Math.max(12, window.innerWidth - rect.right),
                });
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <span>{isBusy ? 'Updating...' : 'Change Status'}</span>
              <ChevronDown size={13} aria-hidden="true" />
            </button>
          );
        }}
      />

      {statusMenu &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={() => setStatusMenu(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 90 }}
          >
            <div
              role="menu"
              aria-label="Rental actions"
              onClick={(event) => event.stopPropagation()}
              style={{
                position: 'fixed',
                top: statusMenu.top,
                right: statusMenu.right,
                minWidth: '10rem',
                padding: '0.35rem',
                borderRadius: '14px',
                border: '1px solid var(--border)',
                background: 'var(--surface)',
                boxShadow: 'var(--area-shadow-card-hover)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.15rem',
              }}
            >
              {(() => {
                const openRent = (Array.isArray(rents) ? rents : []).find(
                  (rent) =>
                    String(rent.rentId) === String(statusMenu.rentId)
                );
                if (!openRent) return null;
                const actions = actionsByStatus[openRent.status] || [];
                if (actions.length === 0) {
                  return <span className={styles.menuItem}>No actions</span>;
                }
                return actions.map((action) => (
                  <button
                    key={action.nextStatus}
                    type="button"
                    role="menuitem"
                    onClick={() =>
                      handleUpdateStatus(openRent, action.nextStatus)
                    }
                    className={`${styles.menuItem} ${
                      action.danger ? styles.menuItemDanger : ''
                    }`}
                  >
                    {action.label}
                  </button>
                ));
              })()}
            </div>
          </div>,
          document.body
        )}

      <FormDrawer
        open={drawerOpen}
        title="New Walk-in Rental (Conflict Checked)"
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreate}
              disabled={submitting || Boolean(durationError)}
              className={styles.btnPrimary}
            >
              {submitting ? 'Submitting...' : 'Confirm Rent'}
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Listing (Listed_Book)</span>
          <select
            value={form.listingId}
            disabled={listingsLoading}
            onChange={(e) => {
              const l = rentableListings.find(
                (x) => String(x.listingId) === e.target.value
              );
              setForm({
                ...form,
                listingId: e.target.value,
                totalPrice: l?.rentPricePerWeek || 4,
              });
            }}
            className={styles.fieldControl}
          >
            <option value="">Select a listing</option>
            {rentableListings.map((l) => {
              const b = (Array.isArray(books) ? books : []).find(
                (bk) => String(bk.bookId) === String(l.bookId)
              );
              return (
                <option key={l.listingId} value={l.listingId}>
                  {l.bookTitle || b?.title || l.bookId} - {l.listingId} (Available qty: {l.quantity})
                </option>
              );
            })}
          </select>
          {listingsLoading && <small>Loading listings...</small>}
          {!listingsLoading && listingsError && (
            <p className={styles.fieldError} role="alert">
              {listingsError}{' '}
              <button
                type="button"
                onClick={handleOpenDrawer}
                className={styles.btnSecondary}
              >
                Retry
              </button>
            </p>
          )}
          {!listingsLoading && !listingsError && rentableListings.length === 0 && (
            <small>No rentable, available listings found.</small>
          )}
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Borrower Name *</span>
          <input
            type="text"
            value={form.borrowerName}
            onChange={(e) => setForm({ ...form, borrowerName: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Borrower Email *</span>
          <input
            type="email"
            value={form.borrowerEmail}
            onChange={(e) => setForm({ ...form, borrowerEmail: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Start_Date</span>
          <input
            type="date"
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Rental Duration (weeks) *</span>
          <input
            type="number"
            min={1}
            step={1}
            value={form.weeks}
            onChange={(e) => setForm({ ...form, weeks: e.target.value })}
            required
            className={styles.fieldControl}
          />
          {durationError ? (
            <span className={styles.fieldError} role="alert">
              {durationError}
            </span>
          ) : (
            computedEndDate && (
              <small style={{ color: 'var(--text-muted)' }}>
                Ends on {computedEndDate}
              </small>
            )
          )}
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Payment Method *</span>
          <select
            value={form.paymentMethod}
            onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
            required
            className={styles.fieldControl}
          >
            {PAYMENT_METHOD_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        {formError && <p className={styles.fieldError} role="alert">{formError}</p>}
      </FormDrawer>
    </div>
  );
}

/* 8. Orders & Transactions (Read-only financial data + cancellation management) */
export function OrdersTransactionsSection({
  orders = [],
  onGetOrder,
  onCancelOrder,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelError, setCancelError] = useState('');
  const orderStatuses = useMemo(
    () =>
      [...new Set(
        (Array.isArray(orders) ? orders : [])
          .map((order) => String(order?.status || '').trim())
          .filter(Boolean)
      )].sort((a, b) => a.localeCompare(b)),
    [orders]
  );

  const handleOpenOrder = async (order) => {
    setSelectedOrder(order);
    setDetailsError('');
    setDetailsLoading(true);
    try {
      const details = await onGetOrder(order.orderId);
      setSelectedOrder(details);
    } catch (err) {
      setDetailsError(err.message || 'Could not load order details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return (Array.isArray(orders) ? orders : []).filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (dateFilter && o.createdAt !== dateFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return [
          o.orderId,
          o.clientName,
          o.transaction?.transactionId,
        ].some((value) =>
          String(value || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, dateFilter, search]);

  return (
    <div className={styles.pageStack}>
      <div>
        <h1 className={styles.pageTitle}>Orders &amp; Transactions</h1>
        <p className={styles.pageSub}>
          Read-only financial ledger for <code>Order</code>, <code>Order_Item</code>, and{' '}
          <code>Transaction</code> records.
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
        <div style={{ flex: '1 1 280px' }}>
          <FilterBar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search Order_ID, Transaction_ID, or client..."
            onReset={() => {
              setSearch('');
              setStatusFilter('All');
              setDateFilter('');
            }}
            filters={[
              {
                key: 'status',
                label: 'Status',
                value: statusFilter,
                onChange: setStatusFilter,
                options: [
                  { value: 'All', label: 'All Statuses' },
                  ...orderStatuses.map((status) => ({
                    value: status,
                    label: status,
                  })),
                ],
              },
            ]}
          />
        </div>
        <input
          type="date"
          aria-label="Filter by order date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className={styles.filterSelect}
        />
      </div>

      <DataTable
        rowKey={(o) => o.orderId}
        rows={filtered}
        emptyIcon={ShoppingBag}
        emptyTitle="No orders found"
        columns={[
          {
            key: 'orderId',
            header: 'Order_ID',
            render: (o) => (
              <div>
                <strong><code>{o.orderId}</code></strong>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{o.clientName}</p>
              </div>
            ),
          },
          { key: 'itemCount', header: 'Item_Count' },
          {
            key: 'paymentMethod',
            header: 'Payment_Method',
            render: (o) => o.transaction?.paymentMethod || '—',
          },
          {
            key: 'datetime',
            header: 'Datetime',
            render: (o) => o.transaction?.datetime || o.createdAt,
          },
          {
            key: 'totalPrice',
            header: 'Total_Price',
            render: (o) => `$${Number(o.transaction?.totalPrice || 0).toFixed(2)}`,
          },
          {
            key: 'status',
            header: 'Status',
            render: (o) => <StatusBadge label={o.status} />,
          },
        ]}
        renderActions={(o) => (
          <>
            <button
              type="button"
              onClick={() => handleOpenOrder(o)}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Eye size={13} aria-hidden="true" />
              <span>Items</span>
            </button>
            {o.status !== 'Cancelled' && (
              <button
                type="button"
                onClick={() => {
                  setCancelError('');
                  setCancelTarget(o);
                }}
                className={`${styles.btnDanger} ${styles.btnSm}`}
              >
                Cancel Order
              </button>
            )}
          </>
        )}
      />

      <FormDrawer
        open={Boolean(selectedOrder)}
        title={`Order ${selectedOrder?.orderId}`}
        onClose={() => setSelectedOrder(null)}
      >
        {selectedOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {detailsLoading && <p role="status">Loading order details…</p>}
            {detailsError && <p className={styles.fieldError} role="alert">{detailsError}</p>}
            <div className={styles.card}>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Transaction (Read-Only)
              </p>
              <p style={{ marginTop: '0.35rem', fontSize: '0.86rem' }}>
                <strong>ID:</strong> {selectedOrder.transaction?.transactionId}
              </p>
              <p style={{ fontSize: '0.86rem' }}>
                <strong>Method:</strong> {selectedOrder.transaction?.paymentMethod}
              </p>
              <p style={{ fontSize: '0.86rem' }}>
                <strong>Datetime:</strong> {selectedOrder.transaction?.datetime}
              </p>
              <p style={{ fontSize: '0.86rem' }}>
                <strong>Total_Quantity:</strong> {selectedOrder.transaction?.totalQuantity} ·{' '}
                <strong>Total_Price:</strong> ${selectedOrder.transaction?.totalPrice}
              </p>
            </div>

            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: '0.5rem' }}>
                Order_Items ({selectedOrder.orderItems?.length || 0})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {(selectedOrder.orderItems || []).map((it) => (
                  <div
                    key={it.orderItemId}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '0.75rem',
                      borderRadius: '12px',
                      border: '1px solid var(--border)',
                      background: 'var(--bg)',
                      fontSize: '0.84rem',
                    }}
                  >
                    <div>
                      <strong>{it.title}</strong>
                      <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {it.orderItemId} · {it.listingId}
                      </p>
                    </div>
                    <span>
                      Qty {it.quantity} × ${it.unitPrice}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Order?"
        message={`Mark Order ${cancelTarget?.orderId} as Cancelled? Financial transaction records remain audited.`}
        confirmLabel="Cancel Order"
        onCancel={() => setCancelTarget(null)}
        onConfirm={async () => {
          try {
            await onCancelOrder(cancelTarget.orderId);
            setCancelTarget(null);
          } catch (err) {
            setCancelError(err.message || 'Could not cancel this order.');
          }
        }}
      />
      {cancelError && <p className={styles.fieldError} role="alert">{cancelError}</p>}
    </div>
  );
}

/* 9. Reports (CSV Exports) */
export function LibraryReportsSection({ data }) {
  const { books, listings, rents, orders } = data;

  const report = useMemo(() => {
    const listingPrice = (l) => Number(l.price ?? 0);
    const listingQty = (l) => Number(l.quantity ?? 0);
    const orderValue = (o) => Number(o.transaction?.totalPrice ?? o.totalPrice ?? 0);
    const rentValue = (r) => Number(r.totalPrice ?? 0);
    const bookById = new Map(books.map((b) => [b.bookId, b]));
    const listingType = (l) =>
      bookById.get(l.bookId)?.digitalOrPhysical || l.digitalOrPhysical || 'Physical';

    const priceStats = summarize(listings.map(listingPrice));
    const qtyStats = summarize(listings.map(listingQty));
    const salesStats = summarize(orders.map(orderValue));
    const rentStats = summarize(rents.map(rentValue));
    const totalCopies = listings.reduce((sum, l) => sum + listingQty(l), 0);
    const digitalCount = listings.filter((l) => listingType(l) === 'Digital').length;

    const listingRows = (keyFn) =>
      [...groupRows(listings, keyFn).entries()].map(([dimension, rows]) => {
        const price = summarize(rows.map(listingPrice));
        return {
          dimension,
          count: rows.length,
          copies: rows.reduce((s, l) => s + listingQty(l), 0),
          avgPrice: price.avg,
          minPrice: price.min,
          maxPrice: price.max,
        };
      });

    const amountRows = (rows, valueFn, keyFn) =>
      [...groupRows(rows, keyFn).entries()].map(([dimension, group]) => {
        const v = summarize(group.map(valueFn));
        return { dimension, count: group.length, revenue: v.sum, avgValue: v.avg };
      });

    const listingColumns = (dimensionHeader) => [
      { key: 'dimension', header: dimensionHeader, sortValue: (r) => r.dimension },
      { key: 'count', header: 'Listings', align: 'right', sortValue: (r) => r.count },
      { key: 'copies', header: 'Copies', align: 'right', sortValue: (r) => r.copies },
      {
        key: 'avgPrice',
        header: 'Avg Price',
        align: 'right',
        render: (r) => formatMoney(r.avgPrice),
        sortValue: (r) => r.avgPrice,
      },
      {
        key: 'minPrice',
        header: 'Min',
        align: 'right',
        render: (r) => formatMoney(r.minPrice),
        sortValue: (r) => r.minPrice,
      },
      {
        key: 'maxPrice',
        header: 'Max',
        align: 'right',
        render: (r) => formatMoney(r.maxPrice),
        sortValue: (r) => r.maxPrice,
      },
    ];

    const amountColumns = (dimensionHeader, unitLabel) => [
      { key: 'dimension', header: dimensionHeader, sortValue: (r) => r.dimension },
      { key: 'count', header: unitLabel, align: 'right', sortValue: (r) => r.count },
      {
        key: 'revenue',
        header: 'Revenue',
        align: 'right',
        render: (r) => formatMoney(r.revenue),
        sortValue: (r) => r.revenue,
      },
      {
        key: 'avgValue',
        header: 'Avg Value',
        align: 'right',
        render: (r) => formatMoney(r.avgValue),
        sortValue: (r) => r.avgValue,
      },
    ];

    return {
      managerial: [
        {
          title: 'Catalog Statistics',
          subtitle: 'Numeric overview of the catalog and listings (min / max / avg).',
          items: [
            { label: 'Catalog Titles', value: formatNumber(books.length) },
            { label: 'Listings', value: formatNumber(listings.length) },
            { label: 'Avg Listing Price', value: formatMoney(priceStats.avg) },
            { label: 'Min Listing Price', value: formatMoney(priceStats.min) },
            { label: 'Max Listing Price', value: formatMoney(priceStats.max) },
            { label: 'Total Copies', value: formatNumber(totalCopies) },
          ],
        },
        {
          title: 'Inventory Statistics',
          subtitle: 'Physical copies and stock distribution per listing.',
          items: [
            { label: 'Total Copies', value: formatNumber(totalCopies) },
            { label: 'Avg Copies / Listing', value: formatNumber(qtyStats.avg, 1) },
            { label: 'Min Copies', value: formatNumber(qtyStats.min) },
            { label: 'Max Copies', value: formatNumber(qtyStats.max) },
            { label: 'Digital Listings', value: formatNumber(digitalCount) },
            {
              label: 'Physical Listings',
              value: formatNumber(listings.length - digitalCount),
            },
          ],
        },
        {
          title: 'Sales Statistics',
          subtitle: 'Order value aggregates across all sales transactions.',
          items: [
            { label: 'Orders', value: formatNumber(orders.length) },
            { label: 'Revenue', value: formatMoney(salesStats.sum) },
            { label: 'Avg Order Value', value: formatMoney(salesStats.avg) },
            { label: 'Min Order Value', value: formatMoney(salesStats.min) },
            { label: 'Max Order Value', value: formatMoney(salesStats.max) },
          ],
        },
        {
          title: 'Rentals Statistics',
          subtitle: 'Rental fee aggregates and overdue count.',
          items: [
            { label: 'Rent Records', value: formatNumber(rents.length) },
            { label: 'Rental Revenue', value: formatMoney(rentStats.sum) },
            { label: 'Avg Rent Value', value: formatMoney(rentStats.avg) },
            { label: 'Min Rent Value', value: formatMoney(rentStats.min) },
            { label: 'Max Rent Value', value: formatMoney(rentStats.max) },
            {
              label: 'Overdue',
              value: formatNumber(rents.filter((r) => r.status === 'Overdue').length),
            },
          ],
        },
      ],
      detailed: [
        {
          title: 'Listings Report',
          groups: [
            {
              id: 'status',
              label: 'Status',
              caption: 'Listings grouped by status — choose “Sort by” to order rows.',
              columns: listingColumns('Status'),
              rows: listingRows((l) => l.status || 'Unknown'),
              rowKey: (r) => r.dimension,
            },
          ],
        },
        {
          title: 'Sales Report',
          groups: [
            {
              id: 'status',
              label: 'Order Status',
              caption: 'Orders grouped by status with revenue totals.',
              columns: amountColumns('Status', 'Orders'),
              rows: amountRows(orders, orderValue, (o) => o.status || 'Unknown'),
              rowKey: (r) => r.dimension,
            },
          ],
        },
        {
          title: 'Rentals Report',
          groups: [
            {
              id: 'status',
              label: 'Rental Status',
              caption: 'Rental records grouped by status with fee totals.',
              columns: amountColumns('Status', 'Rentals'),
              rows: amountRows(rents, rentValue, (r) => r.status || 'Unknown'),
              rowKey: (r) => r.dimension,
            },
          ],
        },
      ],
    };
  }, [books, listings, rents, orders]);

  return (
    <div className={styles.pageStack}>
      <div>
        <h1 className={styles.pageTitle}>Library Reports &amp; Statistics</h1>
        <p className={styles.pageSub}>
          Managerial and detailed statistical reports for inventory, rentals, and sales
          — plus CSV exports.
        </p>
      </div>

      <div className={styles.statsGrid}>
        <article className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700 }}>
            Inventory Report
          </h2>
          <p className={styles.pageSub}>
            {listings.length} listings across {books.length} catalog titles.
          </p>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'library-inventory.csv',
                ['listingId', 'bookId', 'title', 'digitalOrPhysical', 'price', 'quantity', 'status'],
                listings.map((l) => {
                  const b = books.find((x) => x.bookId === l.bookId);
                  return [
                    l.listingId,
                    l.bookId,
                    b?.title || '',
                    b?.digitalOrPhysical || '',
                    l.price,
                    l.quantity,
                    l.status,
                  ];
                })
              )
            }
            className={styles.btnPrimary}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export Inventory CSV</span>
          </button>
        </article>

        <article className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700 }}>
            Rentals Report
          </h2>
          <p className={styles.pageSub}>
            {rents.length} Rent records including active, overdue, and returned.
          </p>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'library-rentals.csv',
                ['listingId', 'bookTitle', 'borrowerName', 'startDate', 'endDate', 'weeklyPrice', 'totalPrice', 'status'],
                rents.map((r) => [
                  r.listingId,
                  r.listingId,
                  r.bookTitle,
                  r.borrowerName,
                  r.startDate,
                  r.endDate,
                  r.weeklyPrice,
                  r.totalPrice,
                  r.status,
                ])
              )
            }
            className={styles.btnPrimary}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export Rentals CSV</span>
          </button>
        </article>

        <article className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700 }}>
            Sales Report
          </h2>
          <p className={styles.pageSub}>
            {orders.length} Orders and Transaction ledger rows.
          </p>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'library-sales.csv',
                ['orderId', 'clientName', 'itemCount', 'paymentMethod', 'datetime', 'totalPrice', 'status'],
                orders.map((o) => [
                  o.orderId,
                  o.clientName,
                  o.itemCount,
                  o.transaction?.paymentMethod || '',
                  o.transaction?.datetime || o.createdAt,
                  o.transaction?.totalPrice || 0,
                  o.status,
                ])
              )
            }
            className={styles.btnPrimary}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export Sales CSV</span>
          </button>
        </article>
      </div>

      {report.managerial.map((m) => (
        <ManagerialReport
          key={m.title}
          title={m.title}
          subtitle={m.subtitle}
          items={m.items}
        />
      ))}

      {report.detailed.map((d) => (
        <DetailedReport key={d.title} title={d.title} groups={d.groups} />
      ))}
    </div>
  );
}
