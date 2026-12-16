import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  Download,
  Eye,
  Plus,
  RotateCcw,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  ConfirmDialog,
  DataTable,
  FilterBar,
  FormDrawer,
  StatusBadge,
} from '../../components/admin/AdminPrimitives';
import styles from '../../components/admin/AdminTheme.module.css';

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
export function BorrowingRentalsSection({
  rents,
  listings,
  books,
  onUpdateRentStatus,
  onCreateRent,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');

  const rentableListings = listings.filter((l) => l.rentCapability);
  const [form, setForm] = useState({
    listingId: rentableListings[0]?.listingId || '',
    borrowerName: '',
    borrowerEmail: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    totalPrice: rentableListings[0]?.rentPricePerWeek || 4,
  });

  const filtered = useMemo(() => {
    return rents.filter((r) => {
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          r.bookTitle.toLowerCase().includes(q) ||
          (r.listingId || '').toLowerCase().includes(q) ||
          r.borrowerName.toLowerCase().includes(q) ||
          (r.borrowerEmail || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rents, statusFilter, search]);

  const overdueCount = rents.filter((r) => r.status === 'Overdue').length;

  const handleUpdateStatus = async (rent, nextStatus) => {
    try {
      await onUpdateRentStatus(rent, nextStatus);
      setActionError('');
    } catch (err) {
      setActionError(err.message || 'Could not update this rental.');
    }
  };

  const handleCreate = async () => {
    if (!form.borrowerName.trim() || !form.borrowerEmail.trim()) {
      setFormError('Borrower name and email are required.');
      return;
    }
    if (form.endDate < form.startDate) {
      setFormError('End_Date must be after Start_Date.');
      return;
    }
    setFormError('');
    try {
      await onCreateRent(form);
      setDrawerOpen(false);
    } catch (err) {
      setFormError(err.message || 'Conflict detected.');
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
          onClick={() => {
            setFormError('');
            setDrawerOpen(true);
          }}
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
              { value: 'Rejected', label: 'Rejected' },
            ],
          },
        ]}
      />

      <DataTable
        rowKey={(r) => `${r.borrowerEmail || r.borrowerName}::${r.listingId}::${r.startDate}`}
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
        renderActions={(r) => (
          <>
            {r.status === 'Pending' && (
              <>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(r, 'Active')}
                  className={`${styles.btnPrimary} ${styles.btnSm}`}
                >
                  <Check size={13} aria-hidden="true" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdateStatus(r, 'Rejected')}
                  className={`${styles.btnDanger} ${styles.btnSm}`}
                >
                  <X size={13} aria-hidden="true" />
                  <span>Reject</span>
                </button>
              </>
            )}
            {(r.status === 'Active' || r.status === 'Overdue') && (
              <button
                type="button"
                onClick={() => handleUpdateStatus(r, 'Returned')}
                className={`${styles.btnSecondary} ${styles.btnSm}`}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Mark Returned</span>
              </button>
            )}
          </>
        )}
      />

      <FormDrawer
        open={drawerOpen}
        title="New Walk-in Rental (Conflict Checked)"
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={handleCreate} className={styles.btnPrimary}>
              Confirm Rent
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Listing (Listed_Book)</span>
          <select
            value={form.listingId}
            onChange={(e) => {
              const l = rentableListings.find((x) => x.listingId === e.target.value);
              setForm({
                ...form,
                listingId: e.target.value,
                totalPrice: l?.rentPricePerWeek || 4,
              });
            }}
            className={styles.fieldControl}
          >
            {rentableListings.map((l) => {
              const b = books.find((bk) => bk.bookId === l.bookId);
              return (
                <option key={l.listingId} value={l.listingId}>
                  {b?.title || l.bookId} ({l.listingId} · Qty {l.quantity})
                </option>
              );
            })}
          </select>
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
          <span className={styles.fieldLabel}>End_Date</span>
          <input
            type="date"
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        {formError && <p className={styles.fieldError} role="alert">{formError}</p>}
      </FormDrawer>
    </div>
  );
}

/* 8. Orders & Transactions (Read-only financial data + cancellation management) */
export function OrdersTransactionsSection({ orders, onGetOrder, onCancelOrder }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelError, setCancelError] = useState('');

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
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (dateFilter && o.createdAt !== dateFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          o.orderId.toLowerCase().includes(q) ||
          o.clientName.toLowerCase().includes(q) ||
          (o.transaction?.transactionId || '').toLowerCase().includes(q)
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
                  { value: 'Processing', label: 'Processing' },
                  { value: 'Completed', label: 'Completed' },
                  { value: 'Cancelled', label: 'Cancelled' },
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
        emptyTitle="No orders match your filter"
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

  return (
    <div className={styles.pageStack}>
      <div>
        <h1 className={styles.pageTitle}>Library Reports (CSV)</h1>
        <p className={styles.pageSub}>
          Export live inventory, rental records, and sales transactions for your library.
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
    </div>
  );
}
