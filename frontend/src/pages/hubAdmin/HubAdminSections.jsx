import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CalendarClock,
  Check,
  Clock,
  DollarSign,
  DoorOpen,
  Layers,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  ChartCard,
  ConfirmDialog,
  DataTable,
  FormDrawer,
  StatCard,
  StatusBadge,
} from '../../components/admin/AdminPrimitives';
import styles from '../../components/admin/AdminTheme.module.css';

/* 1. Overview */
export function HubOverviewSection({ data, onNavigate }) {
  const { hub, bookings, availableEquipment, occupancyTrend } = data;
  const isReadingSpace = hub.Hub_Type === 'Reading_Space_Hub';
  const todayStr = new Date().toISOString().slice(0, 10);

  const todaysBookings = bookings.filter((b) => b.Date === todayStr && b.Status !== 'Cancelled');
  const upcomingBookings = bookings.filter((b) => b.Date >= todayStr && b.Status === 'Confirmed');
  const pendingCount = bookings.filter((b) => b.Status === 'Pending').length;
  const revenue = bookings
    .filter((b) => b.Status === 'Confirmed')
    .reduce((s, b) => s + Number(b.Total_Price || 0), 0);

  const equipInUse = isReadingSpace
    ? 0
    : bookings
        .filter((b) => b.Status === 'Confirmed')
        .flatMap((b) => b.Equipment_Items || [])
        .reduce((s, e) => s + Number(e.Booked_Quantity || 0), 0);

  const totalSlots = Math.max(1, data.listedBookings.length);
  const occupancyRate = Math.min(100, Math.round((upcomingBookings.length / totalSlots) * 100));

  const lowEquip = isReadingSpace ? [] : availableEquipment.filter((e) => e.Quantity <= 4);

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>{hub.Hub_Name} · Overview</h1>
          <p className={styles.pageSub}>
            {hub.Location} · {hub.Opening_Hours}
          </p>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <StatCard label="Today's Bookings" value={todaysBookings.length} sublabel="Scheduled today" icon={<CalendarClock size={16} />} />
        <StatCard label="Upcoming Bookings" value={upcomingBookings.length} sublabel="Confirmed sessions" icon={<Check size={16} />} />
        <StatCard label="Occupancy Rate" value={`${occupancyRate}%`} sublabel="Across offered slots" icon={<Users size={16} />} />
        <StatCard label="Revenue" value={`$${revenue.toFixed(0)}`} sublabel="Confirmed bookings" icon={<DollarSign size={16} />} />
        {!isReadingSpace && (
          <StatCard label="Equipment in Use" value={equipInUse} sublabel="Booked_Quantity total" icon={<Boxes size={16} />} />
        )}
        <StatCard label="Pending Requests" value={pendingCount} sublabel="Awaiting approval" icon={<Clock size={16} />} />
      </div>

      <div className={styles.twoCol}>
        <ChartCard
          title="Weekly Hub Bookings"
          subtitle="Reservations across rooms & desks"
          data={occupancyTrend}
          dataKey="bookings"
          color="var(--area-sage)"
        />
        <ChartCard
          title="Weekly Hub Revenue ($)"
          subtitle={isReadingSpace ? 'Hourly reading space rentals' : 'Hourly space + equipment rentals'}
          data={occupancyTrend}
          dataKey="revenue"
          color="var(--area-amber)"
          prefix="$"
        />
      </div>

      <div className={styles.twoCol}>
        <section className={styles.card}>
          <div className={styles.sectionTop} style={{ marginBottom: '0.75rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700 }}>
              Bookings Calendar Strip
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('reservations')}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              Open Reservations
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {bookings.length === 0 ? (
              <p className={styles.pageSub}>
                No reservations yet — your hub profile, rooms, and booking schedule are ready for neighborhood visitors.
              </p>
            ) : (
              bookings.slice(0, 4).map((b) => (
                <div
                  key={b.Booking_ID}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.7rem',
                    borderRadius: '14px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: '0.86rem' }}>
                      {b.Room_Name} · {b.Client_Name}
                    </strong>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {b.Date} · {b.Start_Time} – {b.End_Time}
                    </p>
                  </div>
                  <StatusBadge label={b.Status} />
                </div>
              ))
            )}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.sectionTop} style={{ marginBottom: '0.75rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 700 }}>
              {isReadingSpace ? 'Reservation Alerts' : 'Alerts & Low Equipment'}
            </h2>
            {!isReadingSpace ? (
              <button
                type="button"
                onClick={() => onNavigate('equipment')}
                className={`${styles.btnSecondary} ${styles.btnSm}`}
              >
                Equipment Inventory
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('reservations')}
                className={`${styles.btnSecondary} ${styles.btnSm}`}
              >
                Review Requests
              </button>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {pendingCount > 0 ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  padding: '0.7rem',
                  borderRadius: '14px',
                  background: 'var(--area-status-pending-bg)',
                  color: 'var(--area-status-pending-text)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                <AlertTriangle size={16} aria-hidden="true" />
                <span>{pendingCount} pending reservation(s) — check for overlap conflicts before approving.</span>
              </div>
            ) : (
              isReadingSpace && (
                <p className={styles.pageSub}>No pending reservation alerts right now.</p>
              )
            )}
            {!isReadingSpace &&
              lowEquip.map((eq) => (
                <div
                  key={eq.Available_Equipment_ID}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.7rem',
                    borderRadius: '14px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg)',
                    fontSize: '0.82rem',
                  }}
                >
                  <strong>{eq.Name}</strong>
                  <StatusBadge label={`${eq.Quantity} units`} tone="amber" />
                </div>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* 2. Hub Profile & Reading Space Settings */
export function HubProfileSection({ hub, onSave }) {
  const [form, setForm] = useState({
    Hub_Name: hub.Hub_Name || '',
    Phone: hub.Phone || '',
    Opening_Hours: hub.Opening_Hours || '',
    Location: hub.Location || '',
    Price_per_Hour: hub.Price_per_Hour ?? 12,
    Capacity: hub.Capacity ?? 16,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      Hub_Name: hub.Hub_Name || '',
      Phone: hub.Phone || '',
      Opening_Hours: hub.Opening_Hours || '',
      Location: hub.Location || '',
      Price_per_Hour: hub.Price_per_Hour ?? 12,
      Capacity: hub.Capacity ?? 16,
    });
  }, [hub]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.Hub_Name.trim() || !form.Phone.trim() || !form.Location.trim()) return;
    setSaving(true);
    try {
      await onSave(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.pageStack}>
      <div>
        <h1 className={styles.pageTitle}>Hub Profile</h1>
        <p className={styles.pageSub}>
          Manage public contact details, opening hours, pricing, and capacity for your hub.
        </p>
      </div>

      <form onSubmit={handleSubmit} className={styles.card} style={{ maxWidth: '42rem', display: 'grid', gap: '1rem' }}>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Hub_Name *</span>
          <input
            type="text"
            value={form.Hub_Name}
            onChange={(e) => setForm({ ...form, Hub_Name: e.target.value })}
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
          <span className={styles.fieldLabel}>Opening_Hours</span>
          <input
            type="text"
            value={form.Opening_Hours}
            onChange={(e) => setForm({ ...form, Opening_Hours: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Location *</span>
          <input
            type="text"
            value={form.Location}
            onChange={(e) => setForm({ ...form, Location: e.target.value })}
            className={styles.fieldControl}
            required
          />
        </label>

        {hub.Hub_Type === 'Reading_Space_Hub' && (
          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Reading Space Price_per_Hour ($)</span>
              <input
                type="number"
                min="1"
                value={form.Price_per_Hour}
                onChange={(e) => setForm({ ...form, Price_per_Hour: e.target.value })}
                className={styles.fieldControl}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Reading Space Capacity</span>
              <input
                type="number"
                min="1"
                value={form.Capacity}
                onChange={(e) => setForm({ ...form, Capacity: e.target.value })}
                className={styles.fieldControl}
              />
            </label>
          </div>
        )}

        <div>
          <button type="submit" disabled={saving} className={styles.btnPrimary}>
            {saving ? 'Saving…' : 'Save Hub Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* 3. Rooms & Reading Space Settings */
export function HubRoomsSection({ hub, rooms, onSaveRoom, onDeleteRoom, onSaveReadingSettings }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ Name: '', Capacity: 6, Price_per_hour: 12 });
  const [rsForm, setRsForm] = useState({
    Price_per_Hour: hub.Price_per_Hour ?? 9,
    Capacity: hub.Capacity ?? 24,
  });

  if (hub.Hub_Type === 'Reading_Space_Hub') {
    return (
      <div className={styles.pageStack}>
        <div>
          <h1 className={styles.pageTitle}>Reading Space Settings</h1>
          <p className={styles.pageSub}>
            Manage the hub-wide hourly rate and seating capacity for this reading space.
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSaveReadingSettings(rsForm);
          }}
          className={styles.card}
          style={{ maxWidth: '36rem', display: 'grid', gap: '1rem' }}
        >
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Price_per_Hour ($)</span>
            <input
              type="number"
              min="1"
              value={rsForm.Price_per_Hour}
              onChange={(e) => setRsForm({ ...rsForm, Price_per_Hour: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Capacity (total readers)</span>
            <input
              type="number"
              min="1"
              value={rsForm.Capacity}
              onChange={(e) => setRsForm({ ...rsForm, Capacity: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
          <div>
            <button type="submit" className={styles.btnPrimary}>
              Update Reading Space Settings
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Studio Rooms</h1>
          <p className={styles.pageSub}>
            Manage rooms inside <strong>{hub.Hub_Name}</strong>: name, capacity, and hourly price.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm({ Name: '', Capacity: 6, Price_per_hour: 14 });
            setDrawerOpen(true);
          }}
          className={styles.btnPrimary}
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Room</span>
        </button>
      </div>

      <DataTable
        rowKey={(r) => r.Room_ID}
        rows={rooms}
        emptyIcon={DoorOpen}
        columns={[
          { key: 'Name', header: 'Room Name', render: (r) => <strong>{r.Name}</strong> },
          { key: 'Capacity', header: 'Capacity', render: (r) => `${r.Capacity} seats` },
          { key: 'Price_per_hour', header: 'Price_per_hour', render: (r) => `$${r.Price_per_hour}/hr` },
        ]}
        renderActions={(r) => (
          <>
            <button
              type="button"
              onClick={() => {
                setEditing(r);
                setForm({ Name: r.Name, Capacity: r.Capacity, Price_per_hour: r.Price_per_hour });
                setDrawerOpen(true);
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(r)}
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
        title={editing ? `Edit ${editing.Name}` : 'Add Studio Room'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!form.Name.trim()) return;
                await onSaveRoom(form, editing?.Room_ID || null);
                setDrawerOpen(false);
              }}
              className={styles.btnPrimary}
            >
              Save Room
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Room Name *</span>
          <input
            type="text"
            value={form.Name}
            onChange={(e) => setForm({ ...form, Name: e.target.value })}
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
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Price_per_hour ($)</span>
          <input
            type="number"
            min="1"
            value={form.Price_per_hour}
            onChange={(e) => setForm({ ...form, Price_per_hour: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Room?"
        message={`Remove "${deleteTarget?.Name}" from ${hub.Hub_Name}?`}
        confirmLabel="Delete Room"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await onDeleteRoom(deleteTarget.Room_ID);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* 4. Hobby Categories */
export function HubCategoriesSection({ hub, categories, onToggleAttach, onCreateCategory }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ Name: '', Description: '' });

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Hobby Categories</h1>
          <p className={styles.pageSub}>
            Attach or detach supported crafts for <strong>{hub.Hub_Name}</strong>, or create new categories.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({ Name: '', Description: '' });
            setDrawerOpen(true);
          }}
          className={styles.btnPrimary}
        >
          <Plus size={16} aria-hidden="true" />
          <span>Create Category</span>
        </button>
      </div>

      <div className={styles.cardGrid}>
        {categories.map((cat) => {
          const attached = (cat.attachedHubIds || []).includes(hub.Hub_ID);
          return (
            <article
              key={cat.Category_ID}
              className={styles.card}
              style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', height: '100%' }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '0.6rem',
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.45rem',
                    minWidth: 0,
                    flex: 1,
                  }}
                >
                  <Layers
                    size={16}
                    style={{ color: 'var(--area-amber-dark)', flexShrink: 0, marginTop: '0.2rem' }}
                    aria-hidden="true"
                  />
                  <strong
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.1rem',
                      lineHeight: 1.25,
                      overflowWrap: 'break-word',
                      minWidth: 0,
                    }}
                  >
                    {cat.Name}
                  </strong>
                </div>
                <div style={{ flexShrink: 0 }}>
                  <StatusBadge label={attached ? 'Attached' : 'Detached'} tone={attached ? 'sage' : 'muted'} />
                </div>
              </div>
              <p className={styles.pageSub} style={{ marginTop: 0, flex: 1 }}>
                {cat.Description}
              </p>
              <button
                type="button"
                onClick={() => onToggleAttach(cat.Category_ID)}
                style={{ marginTop: 'auto', width: '100%' }}
                className={attached ? `${styles.btnSecondary} ${styles.btnSm}` : `${styles.btnPrimary} ${styles.btnSm}`}
              >
                {attached ? 'Detach from Hub' : 'Attach to Hub'}
              </button>
            </article>
          );
        })}
      </div>

      <FormDrawer
        open={drawerOpen}
        title="New Hobby Category"
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!form.Name.trim()) return;
                await onCreateCategory(form);
                setDrawerOpen(false);
              }}
              className={styles.btnPrimary}
            >
              Create &amp; Attach
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Name *</span>
          <input
            type="text"
            placeholder="e.g., Botanical Sketching"
            value={form.Name}
            onChange={(e) => setForm({ ...form, Name: e.target.value })}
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
    </div>
  );
}

/* 5. Equipment Inventory */
export function HubEquipmentSection({
  hub,
  equipmentCatalog,
  availableEquipment,
  bookings,
  onSaveEquipment,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    Equipment_ID: equipmentCatalog[0]?.Equipment_ID || '',
    Quantity: 4,
    Price_per_hour: 3,
  });

  const getBookedQty = (eqId) =>
    bookings
      .filter((b) => b.Status === 'Confirmed')
      .flatMap((b) => b.Equipment_Items || [])
      .filter((i) => i.Equipment_ID === eqId)
      .reduce((s, i) => s + Number(i.Booked_Quantity || 0), 0);

  const enriched = availableEquipment.map((ae) => {
    const booked = getBookedQty(ae.Equipment_ID);
    return {
      ...ae,
      booked,
      free: Math.max(0, ae.Quantity - booked),
    };
  });

  const handleSave = async () => {
    setFormError('');
    try {
      await onSaveEquipment(form, editing?.Available_Equipment_ID || null);
      setDrawerOpen(false);
    } catch (err) {
      setFormError(err.message);
    }
  };

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Equipment Inventory</h1>
          <p className={styles.pageSub}>
            Assign studio tools for <strong>{hub.Hub_Name}</strong>. Quantity cannot drop below booked counts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setFormError('');
            setForm({
              Equipment_ID: equipmentCatalog[0]?.Equipment_ID || '',
              Quantity: 4,
              Price_per_hour: 3,
            });
            setDrawerOpen(true);
          }}
          className={styles.btnPrimary}
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Equipment</span>
        </button>
      </div>

      <DataTable
        rowKey={(e) => e.Available_Equipment_ID}
        rows={enriched}
        emptyIcon={Boxes}
        columns={[
          {
            key: 'Name',
            header: 'Equipment',
            render: (e) => (
              <div>
                <strong>{e.Name}</strong>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  <code>{e.Available_Equipment_ID}</code> · {e.Equipment_ID}
                </p>
              </div>
            ),
          },
          { key: 'Quantity', header: 'Total Quantity' },
          { key: 'booked', header: 'Booked_Quantity', render: (e) => <StatusBadge label={`${e.booked} in use`} tone={e.booked > 0 ? 'amber' : 'muted'} /> },
          { key: 'free', header: 'Free Now', render: (e) => <StatusBadge label={`${e.free} free`} tone={e.free > 0 ? 'sage' : 'danger'} /> },
          { key: 'Price_per_hour', header: 'Price_per_hour', render: (e) => `$${e.Price_per_hour}/hr` },
        ]}
        renderActions={(e) => (
          <button
            type="button"
            onClick={() => {
              setEditing(e);
              setFormError('');
              setForm({
                Equipment_ID: e.Equipment_ID,
                Quantity: e.Quantity,
                Price_per_hour: e.Price_per_hour,
              });
              setDrawerOpen(true);
            }}
            className={`${styles.btnSecondary} ${styles.btnSm}`}
          >
            <Pencil size={13} aria-hidden="true" />
            <span>Adjust</span>
          </button>
        )}
      />

      <FormDrawer
        open={drawerOpen}
        title={editing ? `Adjust ${editing.Name}` : 'Add Equipment'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={handleSave} className={styles.btnPrimary}>
              Save Equipment
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Equipment Catalog Item</span>
          <select
            disabled={Boolean(editing)}
            value={form.Equipment_ID}
            onChange={(e) => setForm({ ...form, Equipment_ID: e.target.value })}
            className={styles.fieldControl}
          >
            {equipmentCatalog.map((eq) => (
              <option key={eq.Equipment_ID} value={eq.Equipment_ID}>
                {eq.Name} ({eq.Equipment_ID})
              </option>
            ))}
          </select>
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
          <span className={styles.fieldLabel}>Price_per_hour ($)</span>
          <input
            type="number"
            min="0"
            step="0.5"
            value={form.Price_per_hour}
            onChange={(e) => setForm({ ...form, Price_per_hour: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        {formError && <p className={styles.fieldError} role="alert">{formError}</p>}
      </FormDrawer>
    </div>
  );
}
