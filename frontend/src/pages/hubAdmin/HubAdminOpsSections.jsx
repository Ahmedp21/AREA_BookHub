import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Download,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Plus,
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
import {
  DetailedReport,
  ManagerialReport,
  formatMoney,
  formatNumber,
  groupRows,
  summarize,
} from '../../components/admin/ReportsKit';
import { useArea } from '../../context/AreaContext';
import { canCancelBooking } from '../../utils/reservationCancellation.js';
import { getPlacesFreeValidationError } from '../../utils/slotValidation.js';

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
  { value: 'Hobby Hub', label: 'Hobby Hub' },
  { value: 'Reading Space', label: 'Reading Space' },
];

function defaultSlotType(hubType) {
  return hubType === 'Reading Space' ? 'Quiet Desk' : 'Craft Table';
}

function createSlotForm(hub, rooms, slot = null) {
  const hubType = hub?.hubType || 'Hobby Hub';
  const isReadingSpace = hubType === 'Reading Space';
  const roomId =
    slot?.roomId ||
    (isReadingSpace
      ? rooms.find((room) => room.hubId === hub?.hubId)?.roomId || ''
      : '');
  const room = rooms.find((item) => item.roomId === roomId);
  const capacity = isReadingSpace
    ? hub?.capacity ?? 0
    : room?.capacity ?? '';
  return {
    hubType: hubType,
    hubId: hub?.hubId || slot?.hubId || '',
    hubName: hub?.hubName || slot?.hubName || '',
    roomId: roomId,
    type: slot?.type || defaultSlotType(hubType),
    date: slot?.date || new Date().toISOString().slice(0, 10),
    startTime: slot?.startTime || '10:00',
    endTime: slot?.endTime || '12:00',
    availablePlaces: capacity,
    capacity: capacity,
    price: isReadingSpace
      ? hub?.pricePerHour ?? 0
      : room?.pricePerHour ?? '',
    status: slot?.status || 'Open',
  };
}

function createBulkForm(hub, rooms) {
  const hubType = hub?.hubType || 'Hobby Hub';
  const isReadingSpace = hubType === 'Reading Space';
  const roomId = isReadingSpace
    ? rooms.find((room) => room.hubId === hub?.hubId)?.roomId || ''
    : '';
  const room = rooms.find((item) => item.roomId === roomId);
  const capacity = isReadingSpace ? hub?.capacity ?? 0 : room?.capacity ?? '';
  return {
    hubType: hubType,
    hubId: hub?.hubId || '',
    hubName: hub?.hubName || '',
    roomId: roomId,
    type: defaultSlotType(hubType),
    startDate: new Date().toISOString().slice(0, 10),
    daysCount: 5,
    startTime: '10:00',
    endTime: '12:00',
    availablePlaces: capacity,
    capacity: capacity,
    price: isReadingSpace ? hub?.pricePerHour ?? 0 : room?.pricePerHour ?? '',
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
  const initialHub = hubs.find((hub) => hub.hubId === initialHubId) || hubs[0];
  const isReadingSpace = initialHub?.hubType === 'Reading Space';
  const [form, setForm] = useState(() => createSlotForm(initialHub, rooms));
  const [bulkForm, setBulkForm] = useState(() => createBulkForm(initialHub, rooms));
  const formIsReadingSpace = form.hubType === 'Reading Space';
  const bulkIsReadingSpace = bulkForm.hubType === 'Reading Space';
  const singlePlacesError = formIsReadingSpace
    ? getPlacesFreeValidationError(form.availablePlaces, form.capacity)
    : '';
  const bulkPlacesError = bulkIsReadingSpace
    ? getPlacesFreeValidationError(bulkForm.availablePlaces, bulkForm.capacity)
    : '';
  const formHubName =
    hubs.find((hub) => hub.hubId === form.hubId)?.hubName || form.hubName || '';
  const bulkHubName =
    hubs.find((hub) => hub.hubId === bulkForm.hubId)?.hubName || bulkForm.hubName || '';
  const formRooms = rooms.filter((room) => room.hubId === form.hubId);
  const bulkRooms = rooms.filter((room) => room.hubId === bulkForm.hubId);

  const getRoomName = (id) => rooms.find((r) => r.roomId === id)?.name || 'Studio Desk';
  const getSlotSpaceOrRoomName = (slot) =>
    isReadingSpace
      ? slot.hubName ||
        hubs.find((hub) => hub.hubId === slot.hubId)?.hubName ||
        getRoomName(slot.roomId)
      : getRoomName(slot.roomId);
  const getHubTypeName = (hubType) =>
    HUB_TYPE_OPTIONS.find((type) => type.value === hubType)?.label || 'Hub';
  const priceOptions = useMemo(
    () =>
      [...new Set(listedBookings.map((slot) => String(slot.price ?? '')))]
        .filter(Boolean)
        .sort((a, b) => Number(a) - Number(b)),
    [listedBookings]
  );
  const dateOptions = useMemo(
    () => [...new Set(listedBookings.map((slot) => slot.date))].filter(Boolean).sort(),
    [listedBookings]
  );
  const placesOptions = useMemo(
    () =>
      [...new Set(listedBookings.map((slot) => String(
        isReadingSpace ? slot.availablePlaces ?? '' : slot.capacity ?? ''
      )))]
        .filter(Boolean)
        .sort((a, b) => Number(a) - Number(b)),
    [isReadingSpace, listedBookings]
  );
  const filteredSlots = useMemo(() => {
    const query = scheduleSearch.trim().toLowerCase();
    const resolveRoomName = (id) =>
      rooms.find((room) => room.roomId === id)?.name || 'Studio Desk';
    return listedBookings.filter((slot) => {
      const countLabel = isReadingSpace ? 'Places Free' : 'Capacity';
      const countValue = isReadingSpace ? slot.availablePlaces : slot.capacity;
      const values = [
        HUB_TYPE_OPTIONS.find((type) => type.value === slot.hubType)?.label || 'Hub',
        slot.hubType === 'Reading Space'
          ? slot.hubName ||
            hubs.find((hub) => hub.hubId === slot.hubId)?.hubName ||
            resolveRoomName(slot.roomId)
          : resolveRoomName(slot.roomId),
        slot.type,
        slot.listingId,
        slot.date,
        countLabel,
        countValue,
        slot.price,
        `$${slot.price}/hr`,
      ];
      const matchesSearch =
        !query || values.some((value) => String(value ?? '').toLowerCase().includes(query));
      return (
        matchesSearch &&
        (!priceFilter || String(slot.price ?? '') === priceFilter) &&
        (!dateFilter || slot.date === dateFilter) &&
        (!placesFilter ||
          String(isReadingSpace ? slot.availablePlaces ?? '' : slot.capacity ?? '') ===
            placesFilter)
      );
    });
  }, [dateFilter, hubs, isReadingSpace, listedBookings, placesFilter, priceFilter, rooms, scheduleSearch]);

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
              setEditing(null);
              const hub = hubs.find((item) => item.hubId === initialHubId) || hubs[0];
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
        rowKey={(s) => s.listingId}
        rows={filteredSlots}
        emptyIcon={LayoutGrid}
        columns={[
          {
            key: 'hubType',
            header: 'Type',
            render: (s) => getHubTypeName(s.hubType),
          },
          {
            key: 'roomId',
            header: isReadingSpace ? 'Space' : 'Room',
            render: (s) => (
              <div>
                <strong>{getSlotSpaceOrRoomName(s)}</strong>
                {isReadingSpace && (
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {s.type} · <code>{s.listingId}</code>
                  </p>
                )}
              </div>
            ),
          },
          { key: 'date', header: 'Date', render: (s) => s.date },
          isReadingSpace
            ? {
                key: 'availablePlaces',
                header: 'Availability',
                render: (s) => (
                  <div>
                    <strong>Places Free</strong>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {s.availablePlaces}
                    </p>
                  </div>
                ),
              }
            : {
                key: 'capacity',
                header: 'Capacity',
                render: (s) => `${s.capacity ?? rooms.find((room) => room.roomId === s.roomId)?.capacity ?? 0} places`,
              },
          { key: 'price', header: 'Price', render: (s) => `$${s.price}/hr` },
        ]}
        renderActions={(s) => (
          <>
            <button
              type="button"
              onClick={() => {
                setEditing(s);
                setForm(createSlotForm(hubs.find((hub) => hub.hubId === s.hubId), rooms, s));
                setDrawerOpen(true);
              }}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              <Pencil size={13} aria-hidden="true" />
              <span>Edit</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSlot(s.listingId, s.status)}
              className={`${styles.btnSecondary} ${styles.btnSm}`}
            >
              {s.status === 'Open' ? 'Close' : 'Open'}
            </button>
          </>
        )}
      />

      {/* Single slot drawer */}
      <FormDrawer
        open={drawerOpen}
        title={editing ? `Edit ${editing.listingId}` : 'Create Booking Slot'}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <button type="button" onClick={() => setDrawerOpen(false)} className={styles.btnSecondary}>
              Cancel
            </button>
            <button
              type="button"
              disabled={
                formIsReadingSpace
                  ? !form.hubId || Boolean(singlePlacesError)
                  : !form.roomId
              }
              onClick={async () => {
                if (singlePlacesError) return;
                const {
                  hubId: hubId,
                  hubType: _hubType,
                  hubName: _hubName,
                  ...slotData
                } = form;
                await onSaveSlot(
                  hubId,
                  {
                    ...slotData,
                    ...(formIsReadingSpace && !slotData.roomId && formHubName
                      ? { roomName: formHubName }
                      : {}),
                    availablePlaces: Number(
                      formIsReadingSpace
                        ? slotData.availablePlaces
                        : slotData.capacity
                    ),
                    capacity: Number(slotData.capacity),
                    price: Number(slotData.price),
                  },
                  editing?.listingId || null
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
        {formIsReadingSpace ? (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Space</span>
            <input
              type="text"
              value={formHubName}
              readOnly
              aria-readonly="true"
              className={styles.fieldControl}
            />
          </label>
        ) : (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Room</span>
            <select
              value={form.roomId}
              onChange={(e) => {
                const roomId = e.target.value;
                const selectedRoom = formRooms.find((room) => room.roomId === roomId);
                setForm((current) => ({
                  ...current,
                  roomId,
                  availablePlaces: selectedRoom?.capacity ?? current.availablePlaces,
                  capacity: selectedRoom?.capacity ?? current.capacity,
                  price: selectedRoom?.pricePerHour ?? current.price,
                }));
              }}
              className={styles.fieldControl}
              required
            >
              <option value="" disabled>
                Select a room first
              </option>
              {formRooms.map((r) => (
                <option key={r.roomId} value={r.roomId}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className={styles.field}>
          <span className={styles.fieldLabel}>Date</span>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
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
                  value={form.capacity}
                  readOnly
                  aria-readonly="true"
                  className={styles.fieldControl}
                />
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Space Capacity</span>
                <input
                  type="number"
                  min="1"
                  value={form.capacity}
                  readOnly
                  className={styles.fieldControl}
                />
              </label>
            </div>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Price ($/hr)</span>
              <input
                type="number"
                min="1"
                value={form.price}
                readOnly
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
                value={form.capacity}
                readOnly
                className={styles.fieldControl}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Price per Hour ($)</span>
              <input
                type="number"
                value={form.price}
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
              disabled={
                bulkIsReadingSpace
                  ? !bulkForm.hubId || Boolean(bulkPlacesError)
                  : !bulkForm.roomId
              }
              onClick={async () => {
                if (bulkPlacesError) return;
                const {
                  hubId: hubId,
                  hubType: _hubType,
                  hubName: _hubName,
                  ...slotData
                } = bulkForm;
                await onBulkCreate(hubId, {
                  ...slotData,
                  ...(bulkIsReadingSpace && !slotData.roomId && bulkHubName
                    ? { roomName: bulkHubName }
                    : {}),
                  daysCount: Math.max(1, Math.min(14, Number(bulkForm.daysCount))),
                  availablePlaces: Number(
                    bulkIsReadingSpace
                      ? bulkForm.availablePlaces
                      : bulkForm.capacity
                  ),
                  capacity: Number(bulkForm.capacity),
                  price: Number(bulkForm.price),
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
        {bulkIsReadingSpace ? (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Space</span>
            <input
              type="text"
              value={bulkHubName}
              readOnly
              aria-readonly="true"
              className={styles.fieldControl}
            />
          </label>
        ) : (
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Room</span>
            <select
              value={bulkForm.roomId}
              onChange={(e) => {
                const roomId = e.target.value;
                const selectedRoom = bulkRooms.find((room) => room.roomId === roomId);
                setBulkForm((current) => ({
                  ...current,
                  roomId,
                  availablePlaces: selectedRoom?.capacity ?? current.availablePlaces,
                  capacity: selectedRoom?.capacity ?? current.capacity,
                  price: selectedRoom?.pricePerHour ?? current.price,
                }));
              }}
              className={styles.fieldControl}
              required
            >
              <option value="" disabled>
                Select a room first
              </option>
              {bulkRooms.map((r) => (
                <option key={r.roomId} value={r.roomId}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        )}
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
                  value={bulkForm.capacity}
                  readOnly
                  aria-readonly="true"
                  className={styles.fieldControl}
                />
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Space Capacity</span>
                <input
                  type="number"
                  min="1"
                  value={bulkForm.capacity}
                  readOnly
                  className={styles.fieldControl}
                />
              </label>
            </div>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Price ($/hr)</span>
              <input
                type="number"
                min="1"
                value={bulkForm.price}
                readOnly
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
                value={bulkForm.capacity}
                readOnly
                className={styles.fieldControl}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Price per Hour ($)</span>
              <input
                type="number"
                value={bulkForm.price}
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
  onGetReservationDetails,
  onCancelBooking,
  isReadingSpace = false,
}) {
  const [viewMode, setViewMode] = useState('table');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [timeFilter, setTimeFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);
  const { scheduleUndoableAction, isPendingRemoval } = useArea();

  const cancelKey = (bookingId) => `hub-reservation:${bookingId}`;

  const handleCancel = (booking) => {
    if (!booking) return;
    setConfirmCancel(null);
    scheduleUndoableAction({
      key: cancelKey(booking.bookingId),
      label: `Reservation ${booking.bookingId} cancelled`,
      commit: async () => {
        await onCancelBooking(booking.bookingId);
      },
    });
  };

  const handleSelectBooking = async (booking) => {
    setSelected(booking);
    if (isReadingSpace) return;

    const details = await onGetReservationDetails(booking.bookingId);
    if (!details) return;
    setSelected((current) => {
      if (current?.bookingId !== booking.bookingId) return current;
      const equipmentNames = new Map(
        (current.equipmentItems || []).map((item) => [
          String(item.equipmentId),
          item.name,
        ])
      );
      return {
        ...current,
        ...details,
        equipmentItems: (details.equipmentItems || []).map((item) => ({
          ...item,
          name:
            equipmentNames.get(String(item.equipmentId)) ||
            item.name ||
            `Equipment #${item.equipmentId}`,
        })),
      };
    });
  };

  const reservationDates = useMemo(
    () => [...new Set(bookings.map((booking) => booking.date).filter(Boolean))].sort(),
    [bookings]
  );
  const reservationTimes = useMemo(
    () =>
      [
        ...new Set(
          bookings
            .filter((booking) => booking.startTime || booking.endTime)
            .map((booking) => `${booking.startTime ?? ''}–${booking.endTime ?? ''}`)
        ),
      ].sort(),
    [bookings]
  );

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        [b.bookingId, b.clientName, b.roomName].some((value) =>
          String(value ?? '').toLowerCase().includes(q)
        );
      const time = `${b.startTime ?? ''}–${b.endTime ?? ''}`;
      return (
        matchesSearch &&
        (isReadingSpace || !dateFilter || b.date === dateFilter) &&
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
            id: b.bookingId,
            date: b.date,
            time: b.startTime,
            title: `${b.roomName} (${b.clientName})`,
            status: b.status,
            raw: b,
          }))}
          onSelectEvent={(ev) => handleSelectBooking(ev.raw)}
        />
      ) : (
        <DataTable
          rowKey={(b) => b.bookingId}
          rows={filtered}
          emptyIcon={CalendarDays}
          columns={[
            {
              key: 'bookingId',
              header: 'Booking_ID',
              render: (b) => (
                <div>
                  <strong><code>{b.bookingId}</code></strong>
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {b.bookingType}
                  </p>
                </div>
              ),
            },
            {
              key: 'clientName',
              header: 'Client & Room',
              render: (b) => (
                <div>
                  <strong>{b.clientName}</strong>
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{b.roomName}</p>
                </div>
              ),
            },
            {
              key: 'date',
              header: 'Date & Time',
              render: (b) => `${b.date} · ${b.startTime}–${b.endTime}`,
            },
            ...(!isReadingSpace
              ? [
                  {
                    key: 'equipmentItems',
                    header: 'Equipment',
                    render: (b) =>
                      (b.equipmentItems || []).length === 0
                        ? 'None'
                        : b.equipmentItems.map((e) => `${e.name} (×${e.bookedQuantity})`).join(', '),
                  },
                ]
              : []),
            { key: 'totalPrice', header: 'Total_Price', render: (b) => `$${b.totalPrice}` },
          ]}
          renderActions={(b) => {
            const cancelling = isPendingRemoval(cancelKey(b.bookingId));
            return (
            <>
              <button
                type="button"
                onClick={() => handleSelectBooking(b)}
                className={`${styles.btnSecondary} ${styles.btnSm}`}
              >
                <Eye size={13} aria-hidden="true" />
                <span>Details</span>
              </button>
              {['Pending', 'Confirmed'].includes(b.status) && (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(b)}
                  disabled={!canCancelBooking(b) || cancelling}
                  title={
                    cancelling
                      ? 'Cancellation is pending. Use Undo in the notification to keep it.'
                      : canCancelBooking(b)
                        ? 'Cancel this reservation and queue a client notice.'
                        : 'Reservations can only be cancelled at least 72 hours before they start.'
                  }
                  className={`${styles.btnDanger} ${styles.btnSm}`}
                >
                  {cancelling ? 'Cancelling…' : 'Cancel'}
                </button>
              )}
            </>
            );
          }}
        />
      )}

      {/* Details Drawer */}
      <FormDrawer
        open={Boolean(selected)}
        title={`Booking ${selected?.bookingId}`}
        onClose={() => setSelected(null)}
        footer={
          ['Pending', 'Confirmed'].includes(selected?.status) ? (
            <div>
              <button
                type="button"
                disabled={
                  !canCancelBooking(selected) ||
                  isPendingRemoval(cancelKey(selected?.bookingId))
                }
                onClick={() => {
                  const target = selected;
                  setSelected(null);
                  setConfirmCancel(target);
                }}
                title={
                  isPendingRemoval(cancelKey(selected?.bookingId))
                    ? 'Cancellation is pending. Use Undo in the notification to keep it.'
                    : canCancelBooking(selected)
                      ? 'Cancel this reservation and queue a client notice.'
                      : 'Reservations can only be cancelled at least 72 hours before they start.'
                }
                className={styles.btnDanger}
              >
                {isPendingRemoval(cancelKey(selected?.bookingId))
                  ? 'Cancelling…'
                  : 'Cancel Reservation'}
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
                <strong>{selected.roomName}</strong>
                <StatusBadge label={selected.status} />
              </div>
              <p style={{ fontSize: '0.85rem' }}>
                <strong>Client:</strong> {selected.clientName}
                {selected.clientEmail ? ` (${selected.clientEmail})` : ''}
              </p>
              <p style={{ fontSize: '0.85rem' }}><strong>Date:</strong> {selected.date}</p>
              <p style={{ fontSize: '0.85rem' }}><strong>Start_Time:</strong> {selected.startTime} · <strong>End_Time:</strong> {selected.endTime}</p>
              <p style={{ fontSize: '0.85rem' }}><strong>Total_Price:</strong> ${selected.totalPrice}</p>
            </div>

            {!isReadingSpace && (
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: '0.5rem' }}>
                  Booked Equipment
                </h3>
                {(selected.equipmentItems || []).length === 0 ? (
                  <p className={styles.pageSub}>No equipment add-ons for this reservation.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {selected.equipmentItems.map((eq) => (
                      <div
                        key={eq.equipmentId}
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
                        <span>{eq.name}</span>
                        <strong>Booked_Quantity: {eq.bookedQuantity}</strong>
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
        message={`Cancel ${confirmCancel?.bookingId} for ${confirmCancel?.clientName} on ${confirmCancel?.date} at ${confirmCancel?.startTime}? A cancellation notice will be queued for the client. You will get a short undo window before it is final.`}
        confirmLabel="Cancel Reservation"
        cancelLabel="Keep Reservation"
        onCancel={() => setConfirmCancel(null)}
        onConfirm={() => handleCancel(confirmCancel)}
      />
    </div>
  );
}

/* 8. Hub Reports */
export function HubReportsSection({ data }) {
  const { hub, bookings } = data;
  const isReadingSpace = hub.hubType === 'Reading Space';

  const report = useMemo(() => {
    const bookingValue = (b) => Number(b.totalPrice ?? 0);
    const bookingStats = summarize(bookings.map(bookingValue));
    const confirmed = bookings.filter((b) => b.status === 'Confirmed');
    const confirmedStats = summarize(confirmed.map(bookingValue));
    const rooms = [...new Set(bookings.map((b) => b.roomName).filter(Boolean))];

    const amountRows = (keyFn) =>
      [...groupRows(bookings, keyFn).entries()].map(([dimension, rows]) => {
        const v = summarize(rows.map(bookingValue));
        return { dimension, count: rows.length, revenue: v.sum, avgValue: v.avg };
      });

    const amountColumns = (dimensionHeader) => [
      { key: 'dimension', header: dimensionHeader, sortValue: (r) => r.dimension },
      { key: 'count', header: 'Bookings', align: 'right', sortValue: (r) => r.count },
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
          title: 'Bookings Statistics',
          subtitle: 'Overall booking volume, confirmations and value range for this hub.',
          items: [
            { label: 'Total Bookings', value: formatNumber(bookings.length) },
            { label: 'Confirmed', value: formatNumber(confirmed.length) },
            { label: 'Total Revenue', value: formatMoney(bookingStats.sum) },
            { label: 'Avg Booking Value', value: formatMoney(bookingStats.avg) },
            { label: 'Min Booking Value', value: formatMoney(bookingStats.min) },
            { label: 'Max Booking Value', value: formatMoney(bookingStats.max) },
          ],
        },
        {
          title: 'Revenue Statistics',
          subtitle: 'Confirmed revenue and per-room distribution.',
          items: [
            { label: 'Confirmed Revenue', value: formatMoney(confirmedStats.sum) },
            { label: 'Rooms / Spaces', value: formatNumber(rooms.length) },
            {
              label: 'Avg Revenue / Room',
              value: formatMoney(rooms.length ? confirmedStats.sum / rooms.length : 0),
            },
            {
              label: 'Avg Bookings / Room',
              value: formatNumber(rooms.length ? bookings.length / rooms.length : 0, 1),
            },
            { label: 'Highest Booking', value: formatMoney(bookingStats.max) },
            { label: 'Lowest Booking', value: formatMoney(bookingStats.min) },
          ],
        },
      ],
      detailed: [
        {
          title: 'Bookings Report',
          groups: [
            {
              id: 'room',
              label: 'Room / Space',
              caption: 'Bookings grouped by room or space — choose “Sort by” to order rows.',
              columns: amountColumns('Room / Space'),
              rows: amountRows((b) => b.roomName || 'Unassigned'),
              rowKey: (r) => r.dimension,
            },
          ],
        },
      ],
    };
  }, [hub, bookings]);

  return (
    <div className={styles.pageStack}>
      <div>
        <h1 className={styles.pageTitle}>Hub Reports &amp; Statistics</h1>
        <p className={styles.pageSub}>
          Managerial and detailed statistical reports for <strong>{hub.hubName}</strong>,
          plus booking and revenue CSV exports.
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
                `${hub.hubId}-bookings.csv`,
                ['bookingId', 'bookingType', 'roomName', 'clientName', 'date', 'startTime', 'endTime', 'totalPrice', 'status'],
                bookings.map((b) => [
                  b.bookingId,
                  b.bookingType,
                  b.roomName,
                  b.clientName,
                  b.date,
                  b.startTime,
                  b.endTime,
                  b.totalPrice,
                  b.status,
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
                `${hub.hubId}-revenue.csv`,
                ['bookingId', 'date', 'clientName', 'roomName', 'totalPrice', 'status'],
                bookings
                  .filter((b) => b.status === 'Confirmed')
                  .map((b) => [
                    b.bookingId,
                    b.date,
                    b.clientName,
                    b.roomName,
                    b.totalPrice,
                    b.status,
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
