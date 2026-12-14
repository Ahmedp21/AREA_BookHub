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

  const rentableListings = listings.filter((l) => l.Rent_Capability);
  const [form, setForm] = useState({
    Listing_ID: rentableListings[0]?.Listing_ID || '',
    Borrower_Name: '',
    Borrower_Email: '',
    Start_Date: new Date().toISOString().slice(0, 10),
    End_Date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    Total_Price: rentableListings[0]?.Rent_Price_Per_Week || 4,
  });

  const filtered = useMemo(() => {
    return rents.filter((r) => {
      if (statusFilter !== 'All' && r.Status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          r.Book_Title.toLowerCase().includes(q) ||
          (r.Listing_ID || '').toLowerCase().includes(q) ||
          r.Borrower_Name.toLowerCase().includes(q) ||
          (r.Borrower_Email || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rents, statusFilter, search]);

  const overdueCount = rents.filter((r) => r.Status === 'Overdue').length;

  const handleCreate = async () => {
    if (!form.Borrower_Name.trim() || !form.Borrower_Email.trim()) {
      setFormError('Borrower name and email are required.');
      return;
    }
    if (form.End_Date < form.Start_Date) {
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
        rowKey={(r) => `${r.Borrower_Email || r.Borrower_Name}::${r.Listing_ID}::${r.Start_Date}`}
        rows={filtered}
        emptyIcon={CalendarClock}
        emptyTitle="No rental records match"
        columns={[
          {
            key: 'Book_Title',
            header: 'Book',
            render: (r) => (
              <div>
                <strong>{r.Book_Title}</strong>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <code>{r.Listing_ID}</code>
                </p>
              </div>
            ),
          },
          {
            key: 'Borrower_Name',
            header: 'Borrower',
            render: (r) => (
              <div>
                <span>{r.Borrower_Name}</span>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{r.Borrower_Email}</p>
              </div>
            ),
          },
          { key: 'Start_Date', header: 'Start_Date' },
          { key: 'End_Date', header: 'End_Date' },
          {
            key: 'Weekly_Price',
            header: 'Weekly / Total',
            render: (r) => `$${r.Weekly_Price}/wk · $${r.Total_Price}`,
          },
          {
            key: 'Status',
            header: 'Status',
            render: (r) => <StatusBadge label={r.Status} />,
          },
        ]}
        renderActions={(r) => (
          <>
            {r.Status === 'Pending' && (
              <>
                <button
                  type="button"
                  onClick={() => onUpdateRentStatus(r, 'Active')}
                  className={`${styles.btnPrimary} ${styles.btnSm}`}
                >
                  <Check size={13} aria-hidden="true" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateRentStatus(r, 'Rejected')}
                  className={`${styles.btnDanger} ${styles.btnSm}`}
                >
                  <X size={13} aria-hidden="true" />
                  <span>Reject</span>
                </button>
              </>
            )}
            {(r.Status === 'Active' || r.Status === 'Overdue') && (
              <button
                type="button"
                onClick={() => onUpdateRentStatus(r, 'Returned')}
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
            value={form.Listing_ID}
            onChange={(e) => {
              const l = rentableListings.find((x) => x.Listing_ID === e.target.value);
              setForm({
                ...form,
                Listing_ID: e.target.value,
                Total_Price: l?.Rent_Price_Per_Week || 4,
              });
            }}
            className={styles.fieldControl}
          >
            {rentableListings.map((l) => {
              const b = books.find((bk) => bk.Book_ID === l.Book_ID);
              return (
                <option key={l.Listing_ID} value={l.Listing_ID}>
                  {b?.Title || l.Book_ID} ({l.Listing_ID} · Qty {l.Quantity})
                </option>
              );
            })}
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Borrower Name *</span>
          <input
            type="text"
            value={form.Borrower_Name}
            onChange={(e) => setForm({ ...form, Borrower_Name: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Borrower Email *</span>
          <input
            type="email"
            value={form.Borrower_Email}
            onChange={(e) => setForm({ ...form, Borrower_Email: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Start_Date</span>
          <input
            type="date"
            value={form.Start_Date}
            onChange={(e) => setForm({ ...form, Start_Date: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>End_Date</span>
          <input
            type="date"
            value={form.End_Date}
            onChange={(e) => setForm({ ...form, End_Date: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        {formError && <p className={styles.fieldError} role="alert">{formError}</p>}
      </FormDrawer>
    </div>
  );
}

/* 8. Orders & Transactions (Read-only financial data + cancellation management) */
export function OrdersTransactionsSection({ orders, onCancelOrder }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.Status !== statusFilter) return false;
      if (dateFilter && o.Created_At !== dateFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          o.Order_ID.toLowerCase().includes(q) ||
          o.Client_Name.toLowerCase().includes(q) ||
          (o.Transaction?.Transaction_ID || '').toLowerCase().includes(q)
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
        rowKey={(o) => o.Order_ID}
        rows={filtered}
        emptyIcon={ShoppingBag}
        emptyTitle="No orders match your filter"
        columns={[
          {
            key: 'Order_ID',
            header: 'Order_ID',
            render: (o) => (
              <div>
                <strong><code>{o.Order_ID}</code></strong>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{o.Client_Name}</p>
              </div>
            ),
          },
          { key: 'Item_Count', header: 'Item_Count' },
          {
            key: 'Payment_Method',
            header: 'Payment_Method',
            render: (o) => o.Transaction?.Payment_Method || '—',
          },
          {
            key: 'Datetime',
            header: 'Datetime',
            render: (o) => o.Transaction?.Datetime || o.Created_At,
          },
          {
            key: 'Total_Price',
            header: 'Total_Price',
            render: (o) => `$${Number(o.Transaction?.Total_Price || 0).toFixed(2)}`,
          },
          {
            key: 'Status',
            header: 'Status',
            render: (o) => <StatusBadge label={o.Status} />,
          },
        ]}
        renderActions={(o) => (
          <>
            <button
              type="button"
              onClick={() => setSelectedOrder(o)}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Eye size={13} aria-hidden="true" />
              <span>Items</span>
            </button>
            {o.Status !== 'Cancelled' && (
              <button
                type="button"
                onClick={() => setCancelTarget(o)}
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
        title={`Order ${selectedOrder?.Order_ID}`}
        onClose={() => setSelectedOrder(null)}
      >
        {selectedOrder && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className={styles.card}>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Transaction (Read-Only)
              </p>
              <p style={{ marginTop: '0.35rem', fontSize: '0.86rem' }}>
                <strong>ID:</strong> {selectedOrder.Transaction?.Transaction_ID}
              </p>
              <p style={{ fontSize: '0.86rem' }}>
                <strong>Method:</strong> {selectedOrder.Transaction?.Payment_Method}
              </p>
              <p style={{ fontSize: '0.86rem' }}>
                <strong>Datetime:</strong> {selectedOrder.Transaction?.Datetime}
              </p>
              <p style={{ fontSize: '0.86rem' }}>
                <strong>Total_Quantity:</strong> {selectedOrder.Transaction?.Total_Quantity} ·{' '}
                <strong>Total_Price:</strong> ${selectedOrder.Transaction?.Total_Price}
              </p>
            </div>

            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: '0.5rem' }}>
                Order_Items ({selectedOrder.Order_Items?.length || 0})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {(selectedOrder.Order_Items || []).map((it) => (
                  <div
                    key={it.Order_Item_ID}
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
                      <strong>{it.Title}</strong>
                      <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {it.Order_Item_ID} · {it.Listing_ID}
                      </p>
                    </div>
                    <span>
                      Qty {it.Quantity} × ${it.Unit_Price}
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
        message={`Mark Order ${cancelTarget?.Order_ID} as Cancelled? Financial transaction records remain audited.`}
        confirmLabel="Cancel Order"
        onCancel={() => setCancelTarget(null)}
        onConfirm={async () => {
          await onCancelOrder(cancelTarget.Order_ID);
          setCancelTarget(null);
        }}
      />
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
                ['Listing_ID', 'Book_ID', 'Title', 'Digital_or_Physical', 'Price', 'Quantity', 'Status'],
                listings.map((l) => {
                  const b = books.find((x) => x.Book_ID === l.Book_ID);
                  return [
                    l.Listing_ID,
                    l.Book_ID,
                    b?.Title || '',
                    b?.Digital_or_Physical || '',
                    l.Price,
                    l.Quantity,
                    l.Status,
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
                ['Listing_ID', 'Book_Title', 'Borrower_Name', 'Start_Date', 'End_Date', 'Weekly_Price', 'Total_Price', 'Status'],
                rents.map((r) => [
                  r.Listing_ID,
                  r.Listing_ID,
                  r.Book_Title,
                  r.Borrower_Name,
                  r.Start_Date,
                  r.End_Date,
                  r.Weekly_Price,
                  r.Total_Price,
                  r.Status,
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
                ['Order_ID', 'Client_Name', 'Item_Count', 'Payment_Method', 'Datetime', 'Total_Price', 'Status'],
                orders.map((o) => [
                  o.Order_ID,
                  o.Client_Name,
                  o.Item_Count,
                  o.Transaction?.Payment_Method || '',
                  o.Transaction?.Datetime || o.Created_At,
                  o.Transaction?.Total_Price || 0,
                  o.Status,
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
