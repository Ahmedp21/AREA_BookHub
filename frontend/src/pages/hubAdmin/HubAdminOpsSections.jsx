import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Download,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  CalendarView,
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

/* 6. Booking Schedules (Listed_Booking) */
export function HubSchedulesSection({
  rooms,
  listedBookings,
  onSaveSlot,
  onBulkCreate,
  onToggleSlot,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [form, setForm] = useState({
    Room_ID: rooms[0]?.Room_ID || '',
    Type: 'Craft Table',
    Date: new Date().toISOString().slice(0, 10),
    Start_Time: '10:00',
    End_Time: '12:00',
    Available_Places: 6,
    Capacity: 6,
    Price: 14,
    Status: 'Open',
  });

  const [bulkForm, setBulkForm] = useState({
    Room_ID: rooms[0]?.Room_ID || '',
    Type: 'Art Studio Nook',
    startDate: new Date().toISOString().slice(0, 10),
    daysCount: 5,
    Start_Time: '10:00',
    End_Time: '12:00',
    Capacity: 6,
    Price: 15,
  });

  const getRoomName = (id) => rooms.find((r) => r.Room_ID === id)?.Name || 'Studio Desk';

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Booking Schedules</h1>
          <p className={styles.pageSub}>
            Create offered booking slots, open/close availability, or bulk-generate recurring daily slots.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => setBulkOpen(true)}
            className={styles.btnSecondary}
          >
            <Repeat size={15} aria-hidden="true" />
            <span>Bulk Recurring Slots</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({
                Room_ID: rooms[0]?.Room_ID || '',
                Type: 'Craft Table',
                Date: new Date().toISOString().slice(0, 10),
                Start_Time: '10:00',
                End_Time: '12:00',
                Available_Places: 6,
                Capacity: 6,
                Price: 14,
                Status: 'Open',
              });
              setDrawerOpen(true);
            }}
            className={styles.btnPrimary}
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add Slot</span>
          </button>
        </div>
      </div>

      <DataTable
        rowKey={(s) => s.Listing_ID}
        rows={listedBookings}
        emptyIcon={LayoutGrid}
        columns={[
          {
            key: 'Listing_ID',
            header: 'Listing & Type',
            render: (s) => (
              <div>
                <strong>{s.Type}</strong>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  <code>{s.Listing_ID}</code> · {getRoomName(s.Room_ID)}
                </p>
              </div>
            ),
          },
          { key: 'Date', header: 'Schedule', render: (s) => `${s.Date} · ${s.Start_Time}–${s.End_Time}` },
          {
            key: 'Available_Places',
            header: 'Places / Cap',
            render: (s) => `${s.Available_Places} / ${s.Capacity}`,
          },
          { key: 'Price', header: 'Price', render: (s) => `$${s.Price}/hr` },
          { key: 'Status', header: 'Status', render: (s) => <StatusBadge label={s.Status} /> },
        ]}
        renderActions={(s) => (
          <>
            <button
              type="button"
              onClick={() => {
                setEditing(s);
                setForm({
                  Room_ID: s.Room_ID,
                  Type: s.Type,
                  Date: s.Date,
                  Start_Time: s.Start_Time,
                  End_Time: s.End_Time,
                  Available_Places: s.Available_Places,
                  Capacity: s.Capacity,
                  Price: s.Price,
                  Status: s.Status,
                });
                setDrawerOpen(true);
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSlot(s.Listing_ID)}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              {s.Status === 'Open' ? 'Close' : 'Open'}
            </button>
          </>
        )}
      />

      {/* Single slot drawer */}
      <FormDrawer
        open={drawerOpen}
        title={editing ? `Edit ${editing.Listing_ID}` : 'Create Booking Slot'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await onSaveSlot(
                  {
                    ...form,
                    Available_Places: Number(form.Available_Places),
                    Capacity: Number(form.Capacity),
                    Price: Number(form.Price),
                  },
                  editing?.Listing_ID || null
                );
                setDrawerOpen(false);
              }}
              className={styles.btnPrimary}
            >
              Save Slot
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Room</span>
          <select
            value={form.Room_ID}
            onChange={(e) => setForm({ ...form, Room_ID: e.target.value })}
            className={styles.fieldControl}
          >
            {rooms.map((r) => (
              <option key={r.Room_ID} value={r.Room_ID}>
                {r.Name}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Type</span>
          <select
            value={form.Type}
            onChange={(e) => setForm({ ...form, Type: e.target.value })}
            className={styles.fieldControl}
          >
            <option value="Craft Table">Craft Table</option>
            <option value="Art Studio Nook">Art Studio Nook</option>
            <option value="Game Table">Game Table</option>
            <option value="Group Table">Group Table</option>
            <option value="Quiet Desk">Quiet Desk</option>
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Date</span>
          <input
            type="date"
            value={form.Date}
            onChange={(e) => setForm({ ...form, Date: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <div className={styles.twoCol}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Start_Time</span>
            <input
              type="time"
              value={form.Start_Time}
              onChange={(e) => setForm({ ...form, Start_Time: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>End_Time</span>
            <input
              type="time"
              value={form.End_Time}
              onChange={(e) => setForm({ ...form, End_Time: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
        </div>
        <div className={styles.twoCol}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Available_Places</span>
            <input
              type="number"
              min="0"
              value={form.Available_Places}
              onChange={(e) => setForm({ ...form, Available_Places: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Capacity</span>
            <input
              type="number"
              min="1"
              value={form.Capacity}
              onChange={(e) => setForm({ ...form, Capacity: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
        </div>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Price ($/hr)</span>
          <input
            type="number"
            min="1"
            value={form.Price}
            onChange={(e) => setForm({ ...form, Price: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
      </FormDrawer>

      {/* Bulk recurring slots drawer */}
      <FormDrawer
        open={bulkOpen}
        title="Bulk Create Recurring Slots"
        onClose={() => setBulkOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setBulkOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                await onBulkCreate({
                  ...bulkForm,
                  daysCount: Math.max(1, Math.min(14, Number(bulkForm.daysCount))),
                });
                setBulkOpen(false);
              }}
              className={styles.btnPrimary}
            >
              Generate {bulkForm.daysCount} Slots
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Room</span>
          <select
            value={bulkForm.Room_ID}
            onChange={(e) => setBulkForm({ ...bulkForm, Room_ID: e.target.value })}
            className={styles.fieldControl}
          >
            {rooms.map((r) => (
              <option key={r.Room_ID} value={r.Room_ID}>
                {r.Name}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Slot Type</span>
          <select
            value={bulkForm.Type}
            onChange={(e) => setBulkForm({ ...bulkForm, Type: e.target.value })}
            className={styles.fieldControl}
          >
            <option value="Art Studio Nook">Art Studio Nook</option>
            <option value="Craft Table">Craft Table</option>
            <option value="Game Table">Game Table</option>
            <option value="Group Table">Group Table</option>
          </select>
        </label>
        <div className={styles.twoCol}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Starting Date</span>
            <input
              type="date"
              value={bulkForm.startDate}
              onChange={(e) => setBulkForm({ ...bulkForm, startDate: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Consecutive Days (1–14)</span>
            <input
              type="number"
              min="1"
              max="14"
              value={bulkForm.daysCount}
              onChange={(e) => setBulkForm({ ...bulkForm, daysCount: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
        </div>
        <div className={styles.twoCol}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Start_Time</span>
            <input
              type="time"
              value={bulkForm.Start_Time}
              onChange={(e) => setBulkForm({ ...bulkForm, Start_Time: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>End_Time</span>
            <input
              type="time"
              value={bulkForm.End_Time}
              onChange={(e) => setBulkForm({ ...bulkForm, End_Time: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
        </div>
      </FormDrawer>
    </div>
  );
}

/* 7. Reservations */
export function HubReservationsSection({
  bookings,
  onUpdateStatus,
  onUndoStatus,
  isReadingSpace = false,
}) {
  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const [recentAction, setRecentAction] = useState(null);

  const handleReject = async (booking) => {
    const ok = await onUpdateStatus(booking.Booking_ID, 'Rejected');
    if (ok) {
      setRecentAction({
        bookingId: booking.Booking_ID,
        clientName: booking.Client_Name,
        nextStatus: 'Rejected',
      });
    }
    return ok;
  };

  const handleCancel = async (booking) => {
    const ok = await onUpdateStatus(booking.Booking_ID, 'Cancelled');
    if (ok) {
      setRecentAction({
        bookingId: booking.Booking_ID,
        clientName: booking.Client_Name,
        nextStatus: 'Cancelled',
      });
    }
    return ok;
  };

  const handleUndo = async (bookingId) => {
    if (!onUndoStatus) return false;
    const ok = await onUndoStatus(bookingId);
    if (ok && recentAction?.bookingId === bookingId) {
      setRecentAction(null);
    }
    return ok;
  };

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.Status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          b.Booking_ID.toLowerCase().includes(q) ||
          b.Client_Name.toLowerCase().includes(q) ||
          b.Room_Name.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookings, statusFilter, search]);

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Reservations</h1>
          <p className={styles.pageSub}>
            Approve, reject, cancel, or undo cancelled/rejected bookings. Double-bookings on the same room &amp; time are blocked automatically.
          </p>
        </div>

        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={viewMode === 'table' ? `${styles.btnPrimary} ${styles.btnSm}` : `${styles.btnSecondary} ${styles.btnSm}`}
          >
            <List size={14} aria-hidden="true" />
            <span>Table</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={viewMode === 'calendar' ? `${styles.btnPrimary} ${styles.btnSm}` : `${styles.btnSecondary} ${styles.btnSm}`}
          >
            <CalendarDays size={14} aria-hidden="true" />
            <span>Calendar</span>
          </button>
        </div>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search booking ID, client, or room..."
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
              { value: 'Confirmed', label: 'Confirmed' },
              { value: 'Rejected', label: 'Rejected' },
              { value: 'Cancelled', label: 'Cancelled' },
            ],
          },
        ]}
      />

      {recentAction && (
        <div
          role="status"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            padding: '0.75rem 1rem',
            borderRadius: '14px',
            border: '1px solid var(--area-status-pending-border)',
            background: 'var(--area-status-pending-bg)',
            color: 'var(--area-status-pending-text)',
            fontSize: '0.85rem',
          }}
        >
          <span>
            Booking <strong>{recentAction.bookingId}</strong> ({recentAction.clientName}) marked{' '}
            <strong>{recentAction.nextStatus}</strong>.
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={() => handleUndo(recentAction.bookingId)}
              className={`${styles.btnPrimary} ${styles.btnSm}`}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={() => setRecentAction(null)}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
              aria-label="Dismiss undo notice"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {viewMode === 'calendar' ? (
        <CalendarView
          events={filtered.map((b) => ({
            id: b.Booking_ID,
            date: b.Date,
            time: b.Start_Time,
            title: `${b.Room_Name} (${b.Client_Name})`,
            status: b.Status,
            raw: b,
          }))}
          onSelectEvent={(ev) => setSelected(ev.raw)}
        />
      ) : (
        <DataTable
          rowKey={(b) => b.Booking_ID}
          rows={filtered}
          emptyIcon={CalendarDays}
          columns={[
            {
              key: 'Booking_ID',
              header: 'Booking_ID',
              render: (b) => (
                <div>
                  <strong><code>{b.Booking_ID}</code></strong>
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {b.Booking_Type}
                  </p>
                </div>
              ),
            },
            {
              key: 'Client_Name',
              header: 'Client & Room',
              render: (b) => (
                <div>
                  <strong>{b.Client_Name}</strong>
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{b.Room_Name}</p>
                </div>
              ),
            },
            {
              key: 'Date',
              header: 'Date & Time',
              render: (b) => `${b.Date} · ${b.Start_Time}–${b.End_Time}`,
            },
            ...(!isReadingSpace
              ? [
                  {
                    key: 'Equipment_Items',
                    header: 'Equipment',
                    render: (b) =>
                      (b.Equipment_Items || []).length === 0
                        ? 'None'
                        : b.Equipment_Items.map((e) => `${e.Name} (×${e.Booked_Quantity})`).join(', '),
                  },
                ]
              : []),
            { key: 'Total_Price', header: 'Total_Price', render: (b) => `$${b.Total_Price}` },
            { key: 'Status', header: 'Status', render: (b) => <StatusBadge label={b.Status} /> },
          ]}
          renderActions={(b) => (
            <>
              <button
                type="button"
                onClick={() => setSelected(b)}
                className={`${styles.btnSecondary} ${styles.btnSm}`}
              >
                <Eye size={13} aria-hidden="true" />
                <span>Details</span>
              </button>
              {b.Status === 'Pending' && (
                <>
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(b.Booking_ID, 'Confirmed')}
                    className={`${styles.btnPrimary} ${styles.btnSm}`}
                  >
                    <Check size={13} aria-hidden="true" />
                    <span>Approve</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(b)}
                    className={`${styles.btnDanger} ${styles.btnSm}`}
                  >
                    <X size={13} aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                </>
              )}
              {b.Status === 'Confirmed' && (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(b)}
                  className={`${styles.btnDanger} ${styles.btnSm}`}
                >
                  Cancel
                </button>
              )}
              {(b.Status === 'Cancelled' || b.Status === 'Rejected') && (
                <button
                  type="button"
                  onClick={() => handleUndo(b.Booking_ID)}
                  className={`${styles.btnSecondary} ${styles.btnSm}`}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>Undo</span>
                </button>
              )}
            </>
          )}
        />
      )}

      {/* Details Drawer */}
      <FormDrawer
        open={Boolean(selected)}
        title={`Booking ${selected?.Booking_ID}`}
        onClose={() => setSelected(null)}
        footer={
          selected?.Status === 'Pending' ? (
            <>
              <button
                type="button"
                onClick={async () => {
                  const ok = await handleReject(selected);
                  if (ok) setSelected(null);
                }}
                className={styles.btnDanger}
              >
                Reject
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await onUpdateStatus(selected.Booking_ID, 'Confirmed');
                  if (ok) setSelected(null);
                }}
                className={styles.btnPrimary}
              >
                Approve Booking
              </button>
            </>
          ) : selected?.Status === 'Confirmed' ? (
            <button
              type="button"
              onClick={() => {
                const target = selected;
                setSelected(null);
                setConfirmCancel(target);
              }}
              className={styles.btnDanger}
            >
              Cancel Booking
            </button>
          ) : selected?.Status === 'Cancelled' || selected?.Status === 'Rejected' ? (
            <button
              type="button"
              onClick={async () => {
                const ok = await handleUndo(selected.Booking_ID);
                if (ok) setSelected(null);
              }}
              className={styles.btnPrimary}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>
                {selected.Status === 'Cancelled' ? 'Undo Cancellation' : 'Undo Rejection'}
              </span>
            </button>
          ) : null
        }
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className={styles.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <strong>{selected.Room_Name}</strong>
                <StatusBadge label={selected.Status} />
              </div>
              <p style={{ fontSize: '0.85rem' }}><strong>Client:</strong> {selected.Client_Name} ({selected.Client_Email})</p>
              <p style={{ fontSize: '0.85rem' }}><strong>Date:</strong> {selected.Date}</p>
              <p style={{ fontSize: '0.85rem' }}><strong>Start_Time:</strong> {selected.Start_Time} · <strong>End_Time:</strong> {selected.End_Time}</p>
              <p style={{ fontSize: '0.85rem' }}><strong>Total_Price:</strong> ${selected.Total_Price}</p>
            </div>

            {!isReadingSpace && (
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: '0.5rem' }}>
                  Booked Equipment
                </h3>
                {(selected.Equipment_Items || []).length === 0 ? (
                  <p className={styles.pageSub}>No equipment add-ons for this reservation.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {selected.Equipment_Items.map((eq) => (
                      <div
                        key={eq.Equipment_ID}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '0.75rem',
                          borderRadius: '12px',
                          border: '1px solid var(--border)',
                          background: 'var(--bg)',
                          fontSize: '0.85rem',
                        }}
                      >
                        <span>{eq.Name}</span>
                        <strong>Booked_Quantity: {eq.Booked_Quantity}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(confirmCancel)}
        title="Cancel Confirmed Booking?"
        message={`Cancel ${confirmCancel?.Booking_ID} for ${confirmCancel?.Client_Name} on ${confirmCancel?.Date}?`}
        confirmLabel="Cancel Booking"
        onCancel={() => setConfirmCancel(null)}
        onConfirm={async () => {
          await handleCancel(confirmCancel);
          setConfirmCancel(null);
        }}
      />
    </div>
  );
}

/* 8. Hub Reports */
export function HubReportsSection({ data }) {
  const { hub, bookings } = data;
  const isReadingSpace = hub.Hub_Type === 'Reading_Space_Hub';

  return (
    <div className={styles.pageStack}>
      <div>
        <h1 className={styles.pageTitle}>Hub Reports</h1>
        <p className={styles.pageSub}>
          Export booking schedules and revenue summaries for <strong>{hub.Hub_Name}</strong>.
        </p>
      </div>

      <div className={styles.twoCol}>
        <article className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700 }}>
            Bookings Export
          </h2>
          <p className={styles.pageSub}>
            {isReadingSpace
              ? `${bookings.length} reservations with desk/room and time window.`
              : `${bookings.length} reservations with room, time window, and equipment quantities.`}
          </p>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `${hub.Hub_ID}-bookings.csv`,
                ['Booking_ID', 'Booking_Type', 'Room_Name', 'Client_Name', 'Date', 'Start_Time', 'End_Time', 'Total_Price', 'Status'],
                bookings.map((b) => [
                  b.Booking_ID,
                  b.Booking_Type,
                  b.Room_Name,
                  b.Client_Name,
                  b.Date,
                  b.Start_Time,
                  b.End_Time,
                  b.Total_Price,
                  b.Status,
                ])
              )
            }
            className={styles.btnPrimary}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export Bookings CSV</span>
          </button>
        </article>

        <article className={styles.card} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700 }}>
            Revenue Summary Export
          </h2>
          <p className={styles.pageSub}>
            {isReadingSpace
              ? 'Confirmed bookings and hourly reading space totals.'
              : 'Confirmed bookings and hourly space + equipment totals.'}
          </p>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `${hub.Hub_ID}-revenue.csv`,
                ['Booking_ID', 'Date', 'Client_Name', 'Room_Name', 'Total_Price', 'Status'],
                bookings
                  .filter((b) => b.Status === 'Confirmed')
                  .map((b) => [
                    b.Booking_ID,
                    b.Date,
                    b.Client_Name,
                    b.Room_Name,
                    b.Total_Price,
                    b.Status,
                  ])
              )
            }
            className={styles.btnPrimary}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export Revenue CSV</span>
          </button>
        </article>
      </div>
    </div>
  );
}
