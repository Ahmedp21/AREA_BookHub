import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Download,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Repeat,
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
import { canCancelBooking } from '../../utils/reservationCancellation.js';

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
const HUB_TYPE_OPTIONS = [
  { value: 'Hobby_Hub', label: 'Hobby Hub' },
  { value: 'Reading_Space_Hub', label: 'Reading Space' },
];

function defaultSlotType(hubType) {
  return hubType === 'Reading_Space_Hub' ? 'Quiet Desk' : 'Craft Table';
}

function createSlotForm(hub, rooms, slot = null) {
  const hubType = hub?.Hub_Type || 'Hobby_Hub';
  const isReadingSpace = hubType === 'Reading_Space_Hub';
  const roomId =
    slot?.Room_ID ||
    (isReadingSpace
      ? rooms.find((room) => room.Hub_ID === hub?.Hub_ID)?.Room_ID || ''
      : '');
  const room = rooms.find((item) => item.Room_ID === roomId);
  const capacity = isReadingSpace
    ? slot?.Capacity ?? 6
    : room?.Capacity ?? '';
  return {
    Hub_Type: hubType,
    Hub_ID: hub?.Hub_ID || slot?.Hub_ID || '',
    Room_ID: roomId,
    Type: slot?.Type || defaultSlotType(hubType),
    Date: slot?.Date || new Date().toISOString().slice(0, 10),
    Start_Time: slot?.Start_Time || '10:00',
    End_Time: slot?.End_Time || '12:00',
    Available_Places: isReadingSpace
      ? slot?.Available_Places ?? 6
      : capacity,
    Capacity: capacity,
    Price: isReadingSpace
      ? slot?.Price ?? 14
      : room?.Price_per_hour ?? '',
    Status: slot?.Status || 'Open',
  };
}

function createBulkForm(hub, rooms) {
  const hubType = hub?.Hub_Type || 'Hobby_Hub';
  const isReadingSpace = hubType === 'Reading_Space_Hub';
  const roomId = isReadingSpace
    ? rooms.find((room) => room.Hub_ID === hub?.Hub_ID)?.Room_ID || ''
    : '';
  const room = rooms.find((item) => item.Room_ID === roomId);
  const capacity = isReadingSpace ? 6 : room?.Capacity ?? '';
  return {
    Hub_Type: hubType,
    Hub_ID: hub?.Hub_ID || '',
    Room_ID: roomId,
    Type: defaultSlotType(hubType),
    startDate: new Date().toISOString().slice(0, 10),
    daysCount: 5,
    Start_Time: '10:00',
    End_Time: '12:00',
    Available_Places: capacity,
    Capacity: capacity,
    Price: isReadingSpace ? 15 : room?.Price_per_hour ?? '',
  };
}

export function HubSchedulesSection({
  hubs,
  initialHubId,
  rooms,
  listedBookings,
  onSaveSlot,
  onBulkCreate,
  onToggleSlot,
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [scheduleSearch, setScheduleSearch] = useState('');
  const [priceFilter, setPriceFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [placesFilter, setPlacesFilter] = useState('');
  const initialHub = hubs.find((hub) => hub.Hub_ID === initialHubId) || hubs[0];
  const isReadingSpace = initialHub?.Hub_Type === 'Reading_Space_Hub';
  const [form, setForm] = useState(() => createSlotForm(initialHub, rooms));
  const [bulkForm, setBulkForm] = useState(() => createBulkForm(initialHub, rooms));
  const formIsReadingSpace = form.Hub_Type === 'Reading_Space_Hub';
  const bulkIsReadingSpace = bulkForm.Hub_Type === 'Reading_Space_Hub';
  const formRooms = rooms.filter((room) => room.Hub_ID === form.Hub_ID);
  const bulkRooms = rooms.filter((room) => room.Hub_ID === bulkForm.Hub_ID);

  const getRoomName = (id) => rooms.find((r) => r.Room_ID === id)?.Name || 'Studio Desk';
  const getHubTypeName = (hubType) =>
    HUB_TYPE_OPTIONS.find((type) => type.value === hubType)?.label || 'Hub';
  const priceOptions = useMemo(
    () =>
      [...new Set(listedBookings.map((slot) => String(slot.Price ?? '')))]
        .filter(Boolean)
        .sort((a, b) => Number(a) - Number(b)),
    [listedBookings]
  );
  const dateOptions = useMemo(
    () => [...new Set(listedBookings.map((slot) => slot.Date))].filter(Boolean).sort(),
    [listedBookings]
  );
  const placesOptions = useMemo(
    () =>
      [...new Set(listedBookings.map((slot) => String(
        isReadingSpace ? slot.Available_Places ?? '' : slot.Capacity ?? ''
      )))]
        .filter(Boolean)
        .sort((a, b) => Number(a) - Number(b)),
    [isReadingSpace, listedBookings]
  );
  const filteredSlots = useMemo(() => {
    const query = scheduleSearch.trim().toLowerCase();
    const resolveRoomName = (id) =>
      rooms.find((room) => room.Room_ID === id)?.Name || 'Studio Desk';
    return listedBookings.filter((slot) => {
      const countLabel = isReadingSpace ? 'Places Free' : 'Capacity';
      const countValue = isReadingSpace ? slot.Available_Places : slot.Capacity;
      const values = [
        HUB_TYPE_OPTIONS.find((type) => type.value === slot.Hub_Type)?.label || 'Hub',
        resolveRoomName(slot.Room_ID),
        slot.Type,
        slot.Listing_ID,
        slot.Date,
        countLabel,
        countValue,
        slot.Price,
        `$${slot.Price}/hr`,
      ];
      const matchesSearch =
        !query || values.some((value) => String(value ?? '').toLowerCase().includes(query));
      return (
        matchesSearch &&
        (!priceFilter || String(slot.Price ?? '') === priceFilter) &&
        (!dateFilter || slot.Date === dateFilter) &&
        (!placesFilter ||
          String(isReadingSpace ? slot.Available_Places ?? '' : slot.Capacity ?? '') ===
            placesFilter)
      );
    });
  }, [dateFilter, isReadingSpace, listedBookings, placesFilter, priceFilter, rooms, scheduleSearch]);

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Booking Schedules</h1>
          <p className={styles.pageSub}>
            Manage schedule slots for your hub.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          <button
            type="button"
            onClick={() => {
              const hub = hubs.find((item) => item.Hub_ID === initialHubId) || hubs[0];
              setBulkForm(createBulkForm(hub, rooms));
              setBulkOpen(true);
            }}
            className={styles.btnSecondary}
          >
            <Repeat size={15} aria-hidden="true" />
            <span>Bulk Recurring Slots</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              const hub = hubs.find((item) => item.Hub_ID === initialHubId) || hubs[0];
              setForm(createSlotForm(hub, rooms));
              setDrawerOpen(true);
            }}
            className={styles.btnPrimary}
          >
            <Plus size={16} aria-hidden="true" />
            <span>Add Slot</span>
          </button>
        </div>
      </div>

      <FilterBar
        searchValue={scheduleSearch}
        onSearchChange={setScheduleSearch}
        searchPlaceholder={`Search type, room, date, ${
          isReadingSpace ? 'places' : 'capacity'
        }, or price...`}
        onReset={() => {
          setScheduleSearch('');
          setPriceFilter('');
          setDateFilter('');
          setPlacesFilter('');
        }}
        filters={[
          {
            key: 'price',
            label: 'Price',
            value: priceFilter,
            onChange: setPriceFilter,
            options: [
              { value: '', label: 'All prices' },
              ...priceOptions.map((price) => ({
                value: price,
                label: `$${price}/hr`,
              })),
            ],
          },
          {
            key: 'date',
            label: 'Date',
            value: dateFilter,
            onChange: setDateFilter,
            options: [
              { value: '', label: 'All dates' },
              ...dateOptions.map((date) => ({ value: date, label: date })),
            ],
          },
          {
            key: 'places',
            label: isReadingSpace ? 'Available Places' : 'Capacity',
            value: placesFilter,
            onChange: setPlacesFilter,
            options: [
              { value: '', label: isReadingSpace ? 'Places' : 'Capacity' },
              ...placesOptions.map((places) => ({
                value: places,
                label: places,
              })),
            ],
          },
        ]}
      />

      <DataTable
        rowKey={(s) => s.Listing_ID}
        rows={filteredSlots}
        emptyIcon={LayoutGrid}
        columns={[
          {
            key: 'Hub_Type',
            header: 'Type',
            render: (s) => getHubTypeName(s.Hub_Type),
          },
          {
            key: 'Room_ID',
            header: isReadingSpace ? 'Room / Space' : 'Room',
            render: (s) => (
              <div>
                <strong>{getRoomName(s.Room_ID)}</strong>
                {isReadingSpace && (
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {s.Type} · <code>{s.Listing_ID}</code>
                  </p>
                )}
              </div>
            ),
          },
          { key: 'Date', header: 'Date', render: (s) => s.Date },
          isReadingSpace
            ? {
                key: 'Available_Places',
                header: 'Availability',
                render: (s) => (
                  <div>
                    <strong>Places Free</strong>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {s.Available_Places}
                    </p>
                  </div>
                ),
              }
            : {
                key: 'Capacity',
                header: 'Capacity',
                render: (s) => `${s.Capacity ?? rooms.find((room) => room.Room_ID === s.Room_ID)?.Capacity ?? 0} places`,
              },
          { key: 'Price', header: 'Price', render: (s) => `$${s.Price}/hr` },
        ]}
        renderActions={(s) => (
          <>
            <button
              type="button"
              onClick={() => {
                setEditing(s);
                setForm(createSlotForm(hubs.find((hub) => hub.Hub_ID === s.Hub_ID), rooms, s));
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
              disabled={!form.Room_ID}
              onClick={async () => {
                const {
                  Hub_ID: hubId,
                  Hub_Type: _hubType,
                  ...slotData
                } = form;
                await onSaveSlot(
                  hubId,
                  {
                    ...slotData,
                    Available_Places: Number(
                      formIsReadingSpace
                        ? slotData.Available_Places
                        : slotData.Capacity
                    ),
                    Capacity: Number(slotData.Capacity),
                    Price: Number(slotData.Price),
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
          <span className={styles.fieldLabel}>{formIsReadingSpace ? 'Space' : 'Room'}</span>
          <select
            value={form.Room_ID}
            onChange={(e) => {
              const Room_ID = e.target.value;
              const selectedRoom = formRooms.find((room) => room.Room_ID === Room_ID);
              setForm((current) => ({
                ...current,
                Room_ID,
                ...(formIsReadingSpace
                  ? {}
                  : {
                      Available_Places: selectedRoom?.Capacity ?? current.Available_Places,
                      Capacity: selectedRoom?.Capacity ?? current.Capacity,
                      Price: selectedRoom?.Price_per_hour ?? current.Price,
                    }),
              }));
            }}
            className={styles.fieldControl}
            required
          >
            <option value="" disabled>
              Select a {formIsReadingSpace ? 'space' : 'room'} first
            </option>
            {formRooms.map((r) => (
              <option key={r.Room_ID} value={r.Room_ID}>
                {r.Name}
              </option>
            ))}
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
        {formIsReadingSpace ? (
          <>
            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Places Free</span>
                <input
                  type="number"
                  min="0"
                  value={form.Available_Places}
                  onChange={(e) =>
                    setForm({ ...form, Available_Places: e.target.value })
                  }
                  className={styles.fieldControl}
                />
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Space Capacity</span>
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
          </>
        ) : (
          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Room Capacity</span>
              <input
                type="number"
                value={form.Capacity}
                readOnly
                className={styles.fieldControl}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Price per Hour ($)</span>
              <input
                type="number"
                value={form.Price}
                readOnly
                className={styles.fieldControl}
              />
            </label>
          </div>
        )}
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
              disabled={!bulkForm.Room_ID}
              onClick={async () => {
                const {
                  Hub_ID: hubId,
                  Hub_Type: _hubType,
                  ...slotData
                } = bulkForm;
                await onBulkCreate(hubId, {
                  ...slotData,
                  daysCount: Math.max(1, Math.min(14, Number(bulkForm.daysCount))),
                  Available_Places: Number(
                    bulkIsReadingSpace
                      ? bulkForm.Available_Places
                      : bulkForm.Capacity
                  ),
                  Capacity: Number(bulkForm.Capacity),
                  Price: Number(bulkForm.Price),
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
          <span className={styles.fieldLabel}>{bulkIsReadingSpace ? 'Space' : 'Room'}</span>
          <select
            value={bulkForm.Room_ID}
            onChange={(e) => {
              const Room_ID = e.target.value;
              const selectedRoom = bulkRooms.find((room) => room.Room_ID === Room_ID);
              setBulkForm((current) => ({
                ...current,
                Room_ID,
                ...(bulkIsReadingSpace
                  ? {}
                  : {
                      Available_Places: selectedRoom?.Capacity ?? current.Available_Places,
                      Capacity: selectedRoom?.Capacity ?? current.Capacity,
                      Price: selectedRoom?.Price_per_hour ?? current.Price,
                    }),
              }));
            }}
            className={styles.fieldControl}
            required
          >
            <option value="" disabled>
              Select a {bulkIsReadingSpace ? 'space' : 'room'} first
            </option>
            {bulkRooms.map((r) => (
              <option key={r.Room_ID} value={r.Room_ID}>
                {r.Name}
              </option>
            ))}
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
        {bulkIsReadingSpace ? (
          <>
            <div className={styles.twoCol}>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Places Free</span>
                <input
                  type="number"
                  min="0"
                  value={bulkForm.Available_Places}
                  onChange={(e) =>
                    setBulkForm({ ...bulkForm, Available_Places: e.target.value })
                  }
                  className={styles.fieldControl}
                />
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Space Capacity</span>
                <input
                  type="number"
                  min="1"
                  value={bulkForm.Capacity}
                  onChange={(e) => setBulkForm({ ...bulkForm, Capacity: e.target.value })}
                  className={styles.fieldControl}
                />
              </label>
            </div>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Price ($/hr)</span>
              <input
                type="number"
                min="1"
                value={bulkForm.Price}
                onChange={(e) => setBulkForm({ ...bulkForm, Price: e.target.value })}
                className={styles.fieldControl}
              />
            </label>
          </>
        ) : (
          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Room Capacity</span>
              <input
                type="number"
                value={bulkForm.Capacity}
                readOnly
                className={styles.fieldControl}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Price per Hour ($)</span>
              <input
                type="number"
                value={bulkForm.Price}
                readOnly
                className={styles.fieldControl}
              />
            </label>
          </div>
        )}
      </FormDrawer>
    </div>
  );
}

/* 7. Reservations */
export function HubReservationsSection({
  bookings,
  onCancelBooking,
  isReadingSpace = false,
}) {
  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [timeFilter, setTimeFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);

  const handleCancel = async (booking) => {
    return onCancelBooking(booking.Booking_ID);
  };

  const reservationDates = useMemo(
    () => [...new Set(bookings.map((booking) => booking.Date).filter(Boolean))].sort(),
    [bookings]
  );
  const reservationTimes = useMemo(
    () =>
      [
        ...new Set(
          bookings
            .filter((booking) => booking.Start_Time || booking.End_Time)
            .map((booking) => `${booking.Start_Time ?? ''}–${booking.End_Time ?? ''}`)
        ),
      ].sort(),
    [bookings]
  );

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        [b.Booking_ID, b.Client_Name, b.Room_Name].some((value) =>
          String(value ?? '').toLowerCase().includes(q)
        );
      const time = `${b.Start_Time ?? ''}–${b.End_Time ?? ''}`;
      return (
        matchesSearch &&
        (isReadingSpace || !dateFilter || b.Date === dateFilter) &&
        (isReadingSpace || !timeFilter || time === timeFilter)
      );
    });
  }, [bookings, dateFilter, isReadingSpace, search, timeFilter]);

  return (
    <div className={styles.pageStack}>
      <div className={styles.sectionTop}>
        <div>
          <h1 className={styles.pageTitle}>Reservations</h1>
          <p className={styles.pageSub}>
            Cancel reservations at least 72 hours before their start time. A cancellation notice will be queued for the client.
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
        onReset={
          isReadingSpace
            ? undefined
            : () => {
                setSearch('');
                setDateFilter('');
                setTimeFilter('');
              }
        }
        filters={
          isReadingSpace
            ? []
            : [
                {
                  key: 'date',
                  label: 'Date',
                  value: dateFilter,
                  onChange: setDateFilter,
                  options: [
                    { value: '', label: 'All dates' },
                    ...reservationDates.map((date) => ({ value: date, label: date })),
                  ],
                },
                {
                  key: 'time',
                  label: 'Time',
                  value: timeFilter,
                  onChange: setTimeFilter,
                  options: [
                    { value: '', label: 'All times' },
                    ...reservationTimes.map((time) => ({ value: time, label: time })),
                  ],
                },
              ]
        }
      />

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
              {['Pending', 'Confirmed'].includes(b.Status) && (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(b)}
                  disabled={!canCancelBooking(b)}
                  title={
                    canCancelBooking(b)
                      ? 'Cancel this reservation and queue a client notice.'
                      : 'Reservations can only be cancelled at least 72 hours before they start.'
                  }
                  className={`${styles.btnDanger} ${styles.btnSm}`}
                >
                  Cancel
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
          ['Pending', 'Confirmed'].includes(selected?.Status) ? (
            <div>
              <button
                type="button"
                disabled={!canCancelBooking(selected)}
                onClick={() => {
                  const target = selected;
                  setSelected(null);
                  setConfirmCancel(target);
                }}
                title={
                  canCancelBooking(selected)
                    ? 'Cancel this reservation and queue a client notice.'
                    : 'Reservations can only be cancelled at least 72 hours before they start.'
                }
                className={styles.btnDanger}
              >
                Cancel Reservation
              </button>
              {!canCancelBooking(selected) && (
                <p className={styles.pageSub} role="status" style={{ marginTop: '0.5rem' }}>
                  This reservation cannot be cancelled within 72 hours of its start time.
                </p>
              )}
            </div>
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
        title="Cancel Reservation?"
        message={`Cancel ${confirmCancel?.Booking_ID} for ${confirmCancel?.Client_Name} on ${confirmCancel?.Date} at ${confirmCancel?.Start_Time}? A cancellation notice will be queued for the client.`}
        confirmLabel="Cancel Reservation"
        cancelLabel="Keep Reservation"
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
