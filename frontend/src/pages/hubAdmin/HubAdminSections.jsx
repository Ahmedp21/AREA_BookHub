import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  CalendarClock,
  Check,
  DollarSign,
  DoorOpen,
  Layers,
  Lock,
  Pencil,
  Plus,
  Trash2,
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
  const { hub, bookings, availableEquipment, occupancyTrend, overview } = data;
  const isReadingSpace = hub.hubType === 'Reading Space';
  const todayStr = new Date().toISOString().slice(0, 10);

  const todaysBookingsCount = overview
    ? Number(overview.todaysBookings || 0)
    : bookings.filter((b) => b.date === todayStr && b.status !== 'Cancelled').length;
  const upcomingBookingsCount = overview
    ? Number(overview.upcomingBookings || 0)
    : bookings.filter((b) => b.date >= todayStr && b.status === 'Confirmed').length;
  const pendingCount = bookings.filter((b) => b.status === 'Pending').length;
  const revenue = overview
    ? Number(overview.todaysRevenue || 0)
    : bookings
        .filter((b) => b.status === 'Confirmed')
        .reduce((s, b) => s + Number(b.totalPrice || 0), 0);

  const equipInUse = overview
    ? Number(overview.equipmentInUse || 0)
    : isReadingSpace
      ? 0
      : bookings
          .filter((b) => b.status === 'Confirmed')
          .flatMap((b) => b.equipmentItems || [])
          .reduce((s, e) => s + Number(e.bookedQuantity || 0), 0);

  const lowEquip = overview
    ? (overview.lowEquipments || []).map((eq) => ({
        availableEquipmentId: eq.availableEquipmentId,
        name: eq.equipmentName,
        quantity: eq.remainingQuantity,
      }))
    : isReadingSpace
      ? []
      : availableEquipment.filter((e) => e.quantity <= 4);

  const calendarBookings =
    overview?.upcomingCalendarBookings?.length
      ? overview.upcomingCalendarBookings
      : bookings.slice(0, 4);

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>{hub.hubName} · Overview</h1>
          <p className={styles.pageSub}>
            {hub.location} · {hub.openingHours}
          </p>
        </div>
      </div>

      <div className={styles.statsGrid}>
        <StatCard label="Today's Bookings" value={todaysBookingsCount} sublabel="Scheduled today" icon={<CalendarClock size={16} />} />
        <StatCard label="Upcoming Bookings" value={upcomingBookingsCount} sublabel="Confirmed sessions" icon={<Check size={16} />} />
        <StatCard label="Revenue" value={`$${revenue.toFixed(0)}`} sublabel="Confirmed bookings" icon={<DollarSign size={16} />} />
        {!isReadingSpace && (
          <StatCard label="Equipment in Use" value={equipInUse} sublabel="Booked_Quantity total" icon={<Boxes size={16} />} />
        )}
      </div>

      <div className={styles.twoCol}>
        <ChartCard
          title="Weekly Hub Bookings"
          subtitle="Reservations across rooms & desks"
          data={occupancyTrend}
          dataKey="bookings"
          color="var(--area-sage)"
          variant="line"
        />
        <ChartCard
          title="Weekly Hub Revenue ($)"
          subtitle={isReadingSpace ? 'Hourly reading space rentals' : 'Hourly space + equipment rentals'}
          data={occupancyTrend}
          dataKey="revenue"
          color="var(--area-amber)"
          prefix="$"
          variant="line"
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
            {calendarBookings.length === 0 ? (
              <p className={styles.pageSub}>
                No reservations yet — your hub profile, rooms, and booking schedule are ready for neighborhood visitors.
              </p>
            ) : (
              calendarBookings.map((b) => (
                <div
                  key={b.bookingId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    padding: '0.85rem 1rem',
                    borderRadius: '18px',
                    border: '1px solid var(--area-border)',
                    background: 'var(--area-bg-soft)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: '1rem' }}>
                      {b.roomName} · {b.clientName}
                    </strong>
                    <p style={{ fontSize: '0.88rem', color: 'var(--area-text-medium)', marginTop: '0.25rem' }}>
                      {b.date} · {b.startTime} – {b.endTime}
                    </p>
                  </div>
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
                <span>{pendingCount} pending reservation(s) — check for room and time conflicts.</span>
              </div>
            ) : (
              isReadingSpace && (
                <p className={styles.pageSub}>No pending reservation alerts right now.</p>
              )
            )}
            {!isReadingSpace &&
              lowEquip.map((eq) => (
                <div
                  key={eq.availableEquipmentId}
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
                  <strong>{eq.name}</strong>
                  <StatusBadge label={`${eq.quantity} units`} tone="amber" />
                </div>
              ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* 2. Hub Profile & Reading Space Settings */
function HubAdministratorDetails({ adminUser, onSaveAdmin, onChangePassword }) {
  const [adminForm, setAdminForm] = useState({
    name: adminUser?.name || 'Hub Administrator',
    phone: adminUser?.phone || '',
    address: adminUser?.address || '',
    city: adminUser?.city || '',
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

  const adminEmail = adminUser?.email || '';
  const adminUsername = adminUser?.username || adminEmail.split('@')[0];
  const registrationDate =
    adminUser?.readerCard?.joinDate || 'February 1, 2025';
  const accountStatus = adminUser?.readerCard?.status || 'Active';
  const readOnlyInputStyle = {
    background: 'var(--surface-2)',
    color: 'var(--text-muted)',
    cursor: 'not-allowed',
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
      await onSaveAdmin({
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
      await onChangePassword({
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

  return (
    <section className={styles.card} style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
        <h2 className={styles.cardTitle}>Administrator Details</h2>
        <StatusBadge label={accountStatus} />
      </div>

      <form
        id="hub-admin-details-form"
        onSubmit={handleAdminSubmit}
        style={{ display: 'grid', gap: '1.25rem' }}
      >
        <div className={styles.twoCol}>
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
        {adminSuccess && <p role="status" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--area-sage-dark)' }}>{adminSuccess}</p>}
      </form>

      <div
        className="hub-profile-pw-collapse"
        data-open={pwOpen ? 'true' : 'false'}
        aria-hidden={!pwOpen}
      >
        <div className="hub-profile-pw-inner">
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
            <div className={styles.twoCol}>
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
                onClick={() => {
                  setPwOpen(false);
                  setPwError('');
                  setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                }}
                className={styles.btnSecondary}
              >
                Cancel
              </button>
              <button type="submit" tabIndex={pwOpen ? 0 : -1} disabled={savingPw} className={styles.btnPrimary}>
                {savingPw ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {pwSuccess && <p role="status" style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--area-sage-dark)' }}>{pwSuccess}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <button
          type="submit"
          form="hub-admin-details-form"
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
  );
}

export function HubProfileSection({
  hub,
  adminUser,
  onSave,
  onSaveAdmin,
  onChangePassword,
}) {
  const [form, setForm] = useState({
    hubName: hub.hubName || '',
    phone: hub.phone || '',
    openingHours: hub.openingHours || '',
    location: hub.location || '',
    location2: hub.locations?.[1] || '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm({
      hubName: hub.hubName || '',
      phone: hub.phone || '',
      openingHours: hub.openingHours || '',
      location: hub.location || '',
      location2: hub.locations?.[1] || '',
    });
  }, [hub]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.hubName.trim() || !form.phone.trim() || !form.location.trim()) return;
    setSaving(true);
    try {
      await onSave({
        ...form,
        locations: [form.location, form.location2],
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.pageStack}>
      <div>
        <h1 className={styles.pageTitle}>Hub Profile</h1>
        <p className={styles.pageSub}>
          Manage public contact details and opening hours for your hub.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className={styles.card}
        style={{ display: 'grid', gap: '1.25rem', width: '100%' }}
      >
        <div className={styles.twoCol}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Hub Name *</span>
            <input
              type="text"
              value={form.hubName}
              onChange={(e) => setForm({ ...form, hubName: e.target.value })}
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
            <span className={styles.fieldLabel}>Opening Hours</span>
            <input
              type="text"
              value={form.openingHours}
              onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Location *</span>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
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
        </div>

        <div>
          <button type="submit" disabled={saving} className={styles.btnPrimary}>
            {saving ? 'Saving…' : 'Save Hub Profile'}
          </button>
        </div>
      </form>

      <style>{`
        .hub-profile-pw-collapse {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition: grid-template-rows 240ms ease, opacity 200ms ease;
        }
        .hub-profile-pw-collapse[data-open="true"] {
          grid-template-rows: 1fr;
          opacity: 1;
        }
        .hub-profile-pw-inner {
          overflow: hidden;
        }
      `}</style>
      <HubAdministratorDetails
        adminUser={adminUser}
        onSaveAdmin={onSaveAdmin}
        onChangePassword={onChangePassword}
      />
    </div>
  );
}

/* 3. Rooms & Reading Space Settings */
export function HubRoomsSection({ hub, rooms, onSaveRoom, onDeleteRoom, onSaveReadingSettings }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({ name: '', capacity: 6, pricePerHour: 12 });
  const [rsForm, setRsForm] = useState({
    pricePerHour: hub.pricePerHour ?? 9,
    capacity: hub.capacity ?? 24,
  });

  useEffect(() => {
    setRsForm({
      pricePerHour: hub.pricePerHour ?? 9,
      capacity: hub.capacity ?? 24,
    });
  }, [hub.pricePerHour, hub.capacity]);

  if (hub.hubType === 'Reading Space') {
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
              value={rsForm.pricePerHour}
              onChange={(e) => setRsForm({ ...rsForm, pricePerHour: e.target.value })}
              className={styles.fieldControl}
            />
          </label>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Capacity (total readers)</span>
            <input
              type="number"
              min="1"
              value={rsForm.capacity}
              onChange={(e) => setRsForm({ ...rsForm, capacity: e.target.value })}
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
            Manage rooms inside <strong>{hub.hubName}</strong>: name, capacity, and hourly price.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setForm({ name: '', capacity: 6, pricePerHour: 14 });
            setDrawerOpen(true);
          }}
          className={styles.btnPrimary}
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Room</span>
        </button>
      </div>

      <DataTable
        rowKey={(r) => r.roomId}
        rows={rooms}
        emptyIcon={DoorOpen}
        columns={[
          { key: 'name', header: 'Room Name', render: (r) => <strong>{r.name}</strong> },
          { key: 'capacity', header: 'Capacity', render: (r) => `${r.capacity} seats` },
          { key: 'pricePerHour', header: 'Price_per_hour', render: (r) => `$${r.pricePerHour}/hr` },
        ]}
        renderActions={(r) => (
          <>
            <button
              type="button"
              onClick={() => {
                setEditing(r);
                setForm({ name: r.name, capacity: r.capacity, pricePerHour: r.pricePerHour });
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
        title={editing ? `Edit ${editing.name}` : 'Add Studio Room'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!form.name.trim()) return;
                await onSaveRoom(form, editing?.roomId || null);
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
            value={form.name}
            readOnly={Boolean(editing)}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Capacity</span>
          <input
            type="number"
            min="1"
            value={form.capacity}
            onChange={(e) => setForm({ ...form, capacity: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Price_per_hour ($)</span>
          <input
            type="number"
            min="1"
            value={form.pricePerHour}
            onChange={(e) => setForm({ ...form, pricePerHour: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Room?"
        message={`Remove "${deleteTarget?.name}" from ${hub.hubName}?`}
        confirmLabel="Delete Room"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await onDeleteRoom(deleteTarget.roomId);
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}

/* 4. Hobby Categories */
export function HubCategoriesSection({ hub, categories, onToggleAttach, onCreateCategory }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Hobby Categories</h1>
          <p className={styles.pageSub}>
            Attach or detach supported crafts for <strong>{hub.hubName}</strong>, or create new categories.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm({ name: '', description: '' });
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
          const attached = (cat.attachedHubIds || []).includes(hub.hubId);
          return (
            <article
              key={cat.categoryId}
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
                    {cat.name}
                  </strong>
                </div>
                <div style={{ flexShrink: 0 }}>
                  <StatusBadge label={attached ? 'Attached' : 'Detached'} tone={attached ? 'sage' : 'muted'} />
                </div>
              </div>
              <p className={styles.pageSub} style={{ marginTop: 0, flex: 1 }}>
                {cat.description}
              </p>
              <button
                type="button"
                onClick={() => onToggleAttach(cat.categoryId)}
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
                if (!form.name.trim()) return;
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
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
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
    </div>
  );
}

/* 5. Equipment Inventory */
export function HubEquipmentSection({
  hub,
  onLoadEquipmentCatalog,
  availableEquipment,
  bookings,
  onSaveEquipment,
  onDeleteEquipment,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formError, setFormError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [equipmentCatalog, setEquipmentCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [form, setForm] = useState({
    equipmentId: '',
    quantity: 4,
    pricePerHour: 3,
  });

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      setEquipmentCatalog(await onLoadEquipmentCatalog());
    } catch (err) {
      setCatalogError(err.message || 'Could not load the equipment catalog.');
    } finally {
      setCatalogLoading(false);
    }
  }, [onLoadEquipmentCatalog]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!editing && !form.equipmentId && equipmentCatalog.length > 0) {
      setForm((current) => ({
        ...current,
        equipmentId: equipmentCatalog[0].equipmentId,
      }));
    }
  }, [editing, equipmentCatalog, form.equipmentId]);

  const getBookedQty = (eqId) =>
    bookings
      .filter((b) => b.status === 'Confirmed')
      .flatMap((b) => b.equipmentItems || [])
      .filter((i) => i.equipmentId === eqId)
      .reduce((s, i) => s + Number(i.bookedQuantity || 0), 0);

  const enriched = availableEquipment.map((ae) => {
    const hasBackendStats =
      typeof ae.bookedQuantity === 'number' || typeof ae.freeNow === 'number';
    const booked = hasBackendStats
      ? Number(ae.bookedQuantity || 0)
      : getBookedQty(ae.equipmentId);
    const free = hasBackendStats
      ? Number(ae.freeNow ?? Math.max(0, ae.quantity - booked))
      : Math.max(0, ae.quantity - booked);
    return {
      ...ae,
      booked,
      free,
    };
  });

  const handleSave = async () => {
    setFormError('');
    try {
      await onSaveEquipment(form, editing?.availableEquipmentId || null);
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
            Assign studio tools for <strong>{hub.hubName}</strong>. Quantity cannot drop below booked counts.
          </p>
        </div>
        <button
          type="button"
          disabled={catalogLoading || equipmentCatalog.length === 0}
          onClick={() => {
            setEditing(null);
            setFormError('');
            setForm({
              equipmentId: equipmentCatalog[0]?.equipmentId || '',
              quantity: 4,
              pricePerHour: 3,
            });
            setDrawerOpen(true);
          }}
          className={styles.btnPrimary}
        >
          <Plus size={16} aria-hidden="true" />
          <span>Add Equipment</span>
        </button>
      </div>

      {catalogLoading && <p className={styles.pageSub} role="status">Loading equipment catalog…</p>}
      {catalogError && (
        <div role="alert" className={styles.fieldError}>
          <p>Could not load equipment catalog: {catalogError}</p>
          <button type="button" onClick={loadCatalog} className={`${styles.btnSecondary} ${styles.btnSm}`}>
            Retry
          </button>
        </div>
      )}

      <DataTable
        rowKey={(e) => e.availableEquipmentId}
        rows={enriched}
        emptyIcon={Boxes}
        columns={[
          {
            key: 'name',
            header: 'Equipment',
            render: (e) => (
              <div>
                <strong>{e.name}</strong>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  <code>{e.availableEquipmentId}</code> · {e.equipmentId}
                </p>
              </div>
            ),
          },
          { key: 'quantity', header: 'Total Quantity' },
          { key: 'booked', header: 'Booked_Quantity', render: (e) => <StatusBadge label={`${e.booked} in use`} tone={e.booked > 0 ? 'amber' : 'muted'} /> },
          { key: 'free', header: 'Free Now', render: (e) => <StatusBadge label={`${e.free} free`} tone={e.free > 0 ? 'sage' : 'danger'} /> },
          { key: 'pricePerHour', header: 'Price_per_hour', render: (e) => `$${e.pricePerHour}/hr` },
        ]}
        renderActions={(e) => (
          <>
            <button
              type="button"
              onClick={() => {
                setEditing(e);
                setFormError('');
                setForm({
                  equipmentId: e.equipmentId,
                  quantity: e.quantity,
                  pricePerHour: e.pricePerHour,
                });
                setDrawerOpen(true);
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Adjust</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteError('');
                setDeleteTarget(e);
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
        title={editing ? `Adjust ${editing.name}` : 'Add Equipment'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!editing && (!form.equipmentId || catalogLoading || equipmentCatalog.length === 0)}
              className={styles.btnPrimary}
            >
              Save Equipment
            </button>
          </>
        }
      >
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Equipment Catalog Item</span>
          <select
            disabled={Boolean(editing)}
            value={form.equipmentId}
            onChange={(e) => setForm({ ...form, equipmentId: e.target.value })}
            className={styles.fieldControl}
          >
            {!equipmentCatalog.length && (
              <option value="" disabled>
                {catalogLoading ? 'Loading catalog…' : 'No catalog items available'}
              </option>
            )}
            {equipmentCatalog.map((eq) => (
              <option key={eq.equipmentId} value={eq.equipmentId}>
                {eq.name}
              </option>
            ))}
          </select>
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
          <span className={styles.fieldLabel}>Price_per_hour ($)</span>
          <input
            type="number"
            min="0"
            step="0.5"
            value={form.pricePerHour}
            onChange={(e) => setForm({ ...form, pricePerHour: e.target.value })}
            className={styles.fieldControl}
          />
        </label>
        {formError && <p className={styles.fieldError} role="alert">{formError}</p>}
      </FormDrawer>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Equipment?"
        message={`Remove "${deleteTarget?.name}" from ${hub.hubName}? Equipment linked to bookings cannot be deleted.`}
        confirmLabel="Delete Equipment"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          setDeleting(true);
          try {
            await onDeleteEquipment(deleteTarget.availableEquipmentId);
            setDeleteTarget(null);
          } catch (err) {
            setDeleteTarget(null);
            setDeleteError(err.message || 'Could not delete equipment.');
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
