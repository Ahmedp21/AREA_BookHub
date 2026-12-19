import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Clock,
  LayoutGrid,
  MapPin,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  AccountErrorState,
  AccountSkeleton,
} from '../components/account/AccountSkeleton';
import ConfirmDialog from '../components/account/ConfirmDialog';
import EmptyState from '../components/account/EmptyState';
import StatusBadge from '../components/account/StatusBadge';
import { useArea } from '../context/AreaContext';
import { useHobby } from '../context/HobbyContext';
import { formatHour } from '../data/catalog';
import { clientService } from '../services/clientService';
import { hobbyService } from '../services/hobbyService';
import { getBookingCancellationMessage } from '../utils/bookingCancellation';
import {
  resolveListingIdForDate,
  toIsoDateString,
} from '../utils/hobbySchedule';
import styles from './AccountHobbyPages.module.css';

function normalizeText(value) {
  return String(value || '').trim().toLowerCase();
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function toTimeInput(value, fallbackHour = 0) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value || ''));
  if (match) return `${pad2(Number(match[1]))}:${match[2]}`;
  return `${pad2(Number(fallbackHour) || 0)}:00`;
}

function parseTimeMinutes(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(String(value || ''));
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

function normalizeIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  return match ? `${match[1]}-${match[2]}-${match[3]}` : '';
}

function formatDateOption(value) {
  const iso = normalizeIsoDate(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return String(value || '');
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function collectListingDates(listing) {
  if (!listing) return [];
  const dates = new Set();
  const add = (value) => {
    if (Array.isArray(value)) {
      value.forEach(add);
      return;
    }
    const iso = normalizeIsoDate(value);
    if (iso) dates.add(iso);
  };
  add(listing.date);
  add(listing.listingDate);
  add(listing.scheduledDates);
  add(listing.availableDates);
  add(listing.dates);
  return Array.from(dates).sort();
}

function toIsoDateList(days) {
  return (Array.isArray(days) ? days : [])
    .map((day) =>
      day instanceof Date ? toIsoDateString(day) : normalizeIsoDate(day)
    )
    .filter(Boolean)
    .sort();
}

/** A room is reserved as a whole, so a date is usable only when it still has a free hour. */
async function isRoomFreeOnDate(listingId, dateIso, booking) {
  try {
    const snapshot = await hobbyService.getAvailabilitySnapshot({
      listingId,
      date: dateIso,
      startHour: Number(booking.startHour || 0),
      durationHours: Math.max(1, Number(booking.durationHours) || 1),
    });
    if (!snapshot || snapshot.isClosed) return false;
    const slotHours = Array.isArray(snapshot.slotHours)
      ? snapshot.slotHours
      : [];
    const fullHours = Array.isArray(snapshot.fullHours)
      ? snapshot.fullHours
      : [];
    return slotHours.some((hour) => !fullHours.includes(hour));
  } catch {
    return false;
  }
}

/**
 * Lists the dates the hub has scheduled for a room, minus the days that are
 * already fully reserved. The booking's own date stays selectable because the
 * backend ignores that booking when checking the new slot.
 */
async function loadRescheduleDates(listing, currentDate, booking) {
  if (!listing?.listingId) return [];
  let listedDates = [];
  try {
    listedDates = toIsoDateList(
      await hobbyService.getListingAvailableDates(listing.listingId, {
        days: 30,
      })
    );
  } catch {
    listedDates = [];
  }
  if (listedDates.length === 0) listedDates = collectListingDates(listing);
  if (listedDates.length === 0) return [];

  const freeFlags = await Promise.all(
    listedDates.map((iso) =>
      iso === currentDate
        ? Promise.resolve(true)
        : isRoomFreeOnDate(listing.listingId, iso, booking)
    )
  );
  return listedDates.filter((_, index) => freeFlags[index]);
}

function resolveApiBookingDetails(booking, localMatch, listedBookings) {
  if (localMatch?.listingId && localMatch?.hubId) {
    return {
      listingId: localMatch.listingId,
      hubId: localMatch.hubId,
      equipmentBookings: localMatch.equipmentBookings || [],
    };
  }

  const candidates = (listedBookings || []).filter(
    (listing) =>
      normalizeText(listing.hubName) === normalizeText(booking.hubName) &&
      normalizeText(listing.roomName) === normalizeText(booking.roomName)
  );
  const listing =
    candidates.find((item) => item.date === booking.date) || candidates[0];
  if (!listing?.listingId || !listing?.hubId) return null;
  return {
    listingId: listing.listingId,
    hubId: listing.hubId,
    equipmentBookings: [],
  };
}

function getActionState(booking, source) {
  const status = String(booking.status || 'Confirmed');
  if (status !== 'Confirmed') {
    return {
      canModify: false,
      reason: `This booking is ${status.toLowerCase()} and can no longer be changed.`,
    };
  }

  if (source === 'api') {
    if (booking.canCancel === false) {
      return {
        canModify: false,
        reason:
          'Bookings can only be changed at least 72 hours before their start time.',
      };
    }
    return { canModify: true, reason: '' };
  }

  const cancellationMessage = getBookingCancellationMessage(
    booking.date,
    booking.startHour
  );
  if (cancellationMessage) {
    return { canModify: false, reason: cancellationMessage };
  }
  return { canModify: true, reason: '' };
}

/** Hobby Rooms tab content inside /account/bookings. */
export function HobbyRoomsBookingsTab({
  bookings: bookingsOverride,
  loading: loadingOverride,
  error: errorOverride,
  source = 'local',
  onRetry,
  onRefresh,
}) {
  const {
    tableBookings,
    loading,
    error,
    listedBookings,
    refreshHobbyHub,
    cancelTableBooking,
    rescheduleTableBooking,
  } = useHobby();
  const { notify, scheduleUndoableAction, isPendingRemoval } = useArea();
  const [busyId, setBusyId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    bookedPlaces: 1,
  });
  const [rescheduleDates, setRescheduleDates] = useState([]);
  const [rescheduleDatesLoading, setRescheduleDatesLoading] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');
  const [rescheduleListingId, setRescheduleListingId] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState({
    loading: false,
    slotHours: [],
    fullHours: [],
    isClosed: false,
    error: '',
  });
  const rescheduleRequestRef = useRef(0);

  const currentBookings = bookingsOverride ?? tableBookings;
  const currentLoading = loadingOverride ?? loading;
  const currentError = errorOverride ?? error;

  const localById = useMemo(
    () =>
      new Map(
        (tableBookings || []).map((booking) => [
          String(booking.bookingId),
          booking,
        ])
      ),
    [tableBookings]
  );

  const enrichedBookings = useMemo(
    () =>
      (currentBookings || []).map((booking) => {
        const local = localById.get(String(booking.bookingId));
        if (!local) return booking;
        return {
          ...local,
          ...booking,
          listingId: booking.listingId || local.listingId,
          hubId: booking.hubId || local.hubId,
          equipmentBookings:
            booking.equipmentBookings?.length > 0
              ? booking.equipmentBookings
              : local.equipmentBookings || [],
          roomPricePerHour:
            booking.roomPricePerHour ?? local.roomPricePerHour,
          roomCapacity: booking.roomCapacity ?? local.roomCapacity,
        };
      }),
    [currentBookings, localById]
  );

  const reloadAfterAction = async () => {
    if (onRefresh) {
      await onRefresh();
    } else if (source !== 'api') {
      await refreshHobbyHub();
    }
  };

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    setCancelTarget(null);
    scheduleUndoableAction({
      key: `hobby-booking:${target.bookingId}`,
      label: `Hobby room booking "${target.roomName}" cancelled`,
      commit: async () => {
        try {
          if (source === 'api') {
            await clientService.cancelHobbyBooking(target.bookingId);
            await reloadAfterAction();
            refreshHobbyHub?.().catch(() => {});
          } else {
            await cancelTableBooking(target.bookingId);
          }
          notify('Hobby room booking cancelled.', 'success');
        } catch (err) {
          notify(
            err?.message || 'Unable to cancel this hobby room booking.',
            'error'
          );
        }
      },
    });
  };

  const openReschedule = (booking) => {
    const requestId = rescheduleRequestRef.current + 1;
    rescheduleRequestRef.current = requestId;
    const localMatch = localById.get(String(booking.bookingId));
    const details =
      source === 'api'
        ? resolveApiBookingDetails(booking, localMatch, listedBookings)
        : { listingId: booking.listingId || localMatch?.listingId };
    const listing = (listedBookings || []).find(
      (item) => String(item.listingId) === String(details?.listingId)
    );
    const currentDate = normalizeIsoDate(booking.date);
    setRescheduleDates([]);
    setRescheduleDatesLoading(true);
    setRescheduleError('');
    setRescheduleListingId(details?.listingId ? String(details.listingId) : '');
    setRescheduleSlots({ loading: false, slotHours: [], fullHours: [], isClosed: false, error: '' });
    setRescheduleForm({
      date: '',
      startTime: toTimeInput(booking.startTime, booking.startHour),
      endTime: toTimeInput(
        booking.endTime,
        Number(booking.startHour || 0) + Number(booking.durationHours || 1)
      ),
      bookedPlaces: Number(booking.bookedPlaces || 1),
    });
    setRescheduleTarget(booking);

    loadRescheduleDates(listing, currentDate, booking).then((dates) => {
      if (rescheduleRequestRef.current !== requestId) return;
      setRescheduleDates(dates);
      setRescheduleForm((prev) => ({
        ...prev,
        date: dates.includes(currentDate) ? currentDate : dates[0] || '',
      }));
      setRescheduleDatesLoading(false);
    });
  };

  // Load the reserved hours for the chosen date so the time pickers only offer
  // free slots (a hobby room is reserved as a whole, so reserved hours are full).
  useEffect(() => {
    if (!rescheduleTarget || !rescheduleListingId || !rescheduleForm.date) {
      return undefined;
    }
    let cancelled = false;
    setRescheduleSlots({
      loading: true,
      slotHours: [],
      fullHours: [],
      isClosed: false,
      error: '',
    });
    hobbyService
      .getAvailabilitySnapshot({
        listingId: rescheduleListingId,
        date: rescheduleForm.date,
        startHour: Number(rescheduleTarget.startHour || 0),
        durationHours: Math.max(1, Number(rescheduleTarget.durationHours) || 1),
      })
      .then((snapshot) => {
        if (cancelled) return;
        setRescheduleSlots({
          loading: false,
          slotHours: Array.isArray(snapshot?.slotHours) ? snapshot.slotHours : [],
          fullHours: Array.isArray(snapshot?.fullHours) ? snapshot.fullHours : [],
          isClosed: Boolean(snapshot?.isClosed),
          error: '',
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setRescheduleSlots({
          loading: false,
          slotHours: [],
          fullHours: [],
          isClosed: false,
          error: err?.message || 'Unable to load availability for this date.',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [rescheduleTarget, rescheduleListingId, rescheduleForm.date]);

  const hobbyHasAvailability = Boolean(rescheduleListingId);
  const hobbySlotHours = rescheduleSlots.slotHours;
  const hobbyFullHours = rescheduleSlots.fullHours;
  const hobbyOpenEnd = hobbySlotHours.length
    ? hobbySlotHours[hobbySlotHours.length - 1] + 1
    : 0;

  const hobbyStartOptions = useMemo(() => {
    if (!hobbyHasAvailability || rescheduleSlots.loading) return [];
    return hobbySlotHours.filter((hour) => !hobbyFullHours.includes(hour));
  }, [hobbyHasAvailability, rescheduleSlots.loading, hobbySlotHours, hobbyFullHours]);

  const hobbyEndOptions = useMemo(() => {
    if (!hobbyHasAvailability || rescheduleSlots.loading) return [];
    const startHourNumber = Number(String(rescheduleForm.startTime).slice(0, 2));
    if (!Number.isInteger(startHourNumber)) return [];
    const options = [];
    for (let hour = startHourNumber + 1; hour <= hobbyOpenEnd; hour += 1) {
      if (!hobbySlotHours.includes(hour - 1) || hobbyFullHours.includes(hour - 1)) break;
      options.push(hour);
    }
    return options;
  }, [
    hobbyHasAvailability,
    rescheduleSlots.loading,
    hobbySlotHours,
    hobbyFullHours,
    hobbyOpenEnd,
    rescheduleForm.startTime,
  ]);

  // Keep the selected times inside the available set once availability is known.
  useEffect(() => {
    if (!rescheduleTarget || !hobbyHasAvailability) return;
    if (rescheduleSlots.loading || rescheduleSlots.error) return;
    if (hobbyStartOptions.length === 0) return;
    const startHourNumber = Number(String(rescheduleForm.startTime).slice(0, 2));
    const validStart = hobbyStartOptions.includes(startHourNumber)
      ? startHourNumber
      : hobbyStartOptions[0];
    const endOptions = [];
    for (let hour = validStart + 1; hour <= hobbyOpenEnd; hour += 1) {
      if (!hobbySlotHours.includes(hour - 1) || hobbyFullHours.includes(hour - 1)) break;
      endOptions.push(hour);
    }
    const endHourNumber = Number(String(rescheduleForm.endTime).slice(0, 2));
    const validEnd = endOptions.includes(endHourNumber) ? endHourNumber : endOptions[0];
    const nextStart = `${pad2(validStart)}:00`;
    const nextEnd = validEnd != null ? `${pad2(validEnd)}:00` : rescheduleForm.endTime;
    if (nextStart !== rescheduleForm.startTime || nextEnd !== rescheduleForm.endTime) {
      setRescheduleForm((prev) => ({
        ...prev,
        startTime: nextStart,
        endTime: nextEnd,
      }));
    }
  }, [
    rescheduleTarget,
    hobbyHasAvailability,
    rescheduleSlots.loading,
    rescheduleSlots.error,
    hobbyStartOptions,
    hobbyOpenEnd,
    hobbySlotHours,
    hobbyFullHours,
    rescheduleForm.startTime,
    rescheduleForm.endTime,
  ]);

  const hobbyAvailabilityBlocked =
    hobbyHasAvailability &&
    (rescheduleSlots.loading ||
      Boolean(rescheduleSlots.error) ||
      hobbyStartOptions.length === 0 ||
      hobbyEndOptions.length === 0);

  const handleRescheduleSubmit = async (event) => {
    event.preventDefault();
    if (!rescheduleTarget) return;
    const target = rescheduleTarget;
    const { date, startTime, endTime } = rescheduleForm;
    const bookedPlaces = Number(rescheduleForm.bookedPlaces);

    setRescheduleError('');
    if (rescheduleDatesLoading) return;
    if (rescheduleDates.length === 0) {
      setRescheduleError(
        'No available dates were provided by the backend for this room.'
      );
      return;
    }
    if (!rescheduleDates.includes(date)) {
      setRescheduleError('Please choose an available date.');
      return;
    }
    const startMinutes = parseTimeMinutes(startTime);
    const endMinutes = parseTimeMinutes(endTime);
    if (
      startMinutes === null ||
      endMinutes === null ||
      endMinutes <= startMinutes
    ) {
      setRescheduleError('End time must be after start time.');
      return;
    }
    if (!Number.isInteger(bookedPlaces) || bookedPlaces <= 0) {
      setRescheduleError('You must book at least one place.');
      return;
    }
    const newStart = new Date(`${date}T${startTime}:00`);
    if (
      Number.isNaN(newStart.getTime()) ||
      newStart.getTime() < Date.now() + 72 * 60 * 60 * 1000
    ) {
      setRescheduleError(
        'The new booking must be at least 72 hours from now.'
      );
      return;
    }

    setBusyId(target.bookingId);
    try {
      if (source === 'api') {
        const localMatch = localById.get(String(target.bookingId));
        const details = resolveApiBookingDetails(
          target,
          localMatch,
          listedBookings
        );
        if (!details?.listingId || !details?.hubId) {
          throw new Error(
            'Reschedule is unavailable because the room listing could not be matched.'
          );
        }
        const equipments = (details.equipmentBookings || [])
          .map((equipment) => ({
            availableEquipmentId: Number(equipment.availableEquipmentId),
            equipmentName:
              equipment.name || equipment.equipmentName || '',
            quantity: Number(
              equipment.bookedQuantity ?? equipment.quantity ?? 0
            ),
            pricePerHour: Number(equipment.pricePerHour || 0),
          }))
          .filter(
            (equipment) =>
              equipment.availableEquipmentId > 0 && equipment.quantity > 0
          );

        const listing = (listedBookings || []).find(
          (item) => String(item.listingId) === String(details.listingId)
        );
        // Each hub listing row is bound to one date, so send the id for the chosen date.
        const listingIdForDate =
          resolveListingIdForDate(listing, date) ?? details.listingId;

        await clientService.updateHobbyBooking(target.bookingId, {
          hubId: Number(details.hubId),
          listingId: Number(listingIdForDate),
          date,
          startTime: `${startTime}:00`,
          endTime: `${endTime}:00`,
          bookedPlaces,
          equipments,
        });
        await reloadAfterAction();
        refreshHobbyHub?.().catch(() => {});
      } else {
        await rescheduleTableBooking(target.bookingId, {
          date,
          startTime,
          endTime,
          bookedPlaces,
        });
      }
      setRescheduleTarget(null);
      notify('Hobby room booking rescheduled.', 'success');
    } catch (err) {
      setRescheduleError(
        err?.message || 'Unable to reschedule this hobby room booking.'
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      {currentError ? (
        <AccountErrorState
          message={currentError}
          onRetry={onRetry || (() => refreshHobbyHub())}
        />
      ) : (
        <section className={styles.sectionCard}>
          {currentLoading ? (
            <AccountSkeleton rows={3} />
          ) : enrichedBookings.length === 0 ? (
            <EmptyState
              icon={LayoutGrid}
              title="No hobby room bookings yet"
              description="Reserve an easel studio, craft room, or community maker hall by the hour."
              actionLabel="Reserve a Hobby Room"
              actionTo="/hobby-hub"
            />
          ) : (
            <div className={styles.listStack}>
              {enrichedBookings.map((tb) => {
                const localMatch = localById.get(String(tb.bookingId));
                const details =
                  source === 'api'
                    ? resolveApiBookingDetails(tb, localMatch, listedBookings)
                    : null;
                const actionState = getActionState(tb, source);
                const canReschedule =
                  actionState.canModify &&
                  (source !== 'api' || Boolean(details));
                const rescheduleReason =
                  source === 'api' && actionState.canModify && !details
                    ? 'Reschedule is unavailable because the room listing could not be matched.'
                    : actionState.reason;
                const cancelling = isPendingRemoval(
                  `hobby-booking:${tb.bookingId}`
                );
                const isBusy =
                  busyId === tb.bookingId || cancelling;

                return (
                  <article
                    key={tb.bookingId}
                    className={`${styles.itemCard} ${
                      isBusy ? styles.itemCancelling : ''
                    }`}
                  >
                    <div className={styles.itemMain}>
                      <div className={styles.badges}>
                        <StatusBadge status={tb.status || 'Confirmed'} />
                        <span className={styles.refPill}>{tb.bookingId}</span>
                        {tb.listingId && (
                          <span className={styles.refPill}>
                            Listing {tb.listingId}
                          </span>
                        )}
                      </div>
                      <h3 className={styles.itemTitle}>
                        {tb.listingType} · {tb.hubName}
                      </h3>
                      <p className={styles.itemMeta}>
                        <span>
                          <MapPin size={13} aria-hidden="true" /> {tb.roomName}
                        </span>
                        <span>
                          <Calendar size={13} aria-hidden="true" />{' '}
                          {tb.dateLabel || tb.date}
                        </span>
                        <span>
                          <Clock size={13} aria-hidden="true" /> {tb.startTime}{' '}
                          – {tb.endTime} ({tb.durationHours}h)
                        </span>
                        <span>
                          <Users size={13} aria-hidden="true" />{' '}
                          {tb.bookedPlaces} place(s)
                        </span>
                      </p>
                      {tb.equipmentBookings?.length > 0 && (
                        <p className={styles.itemSub}>
                          Equipment:{' '}
                          {tb.equipmentBookings
                            .map(
                              (eq) =>
                                `${eq.name || eq.equipmentName} ×${
                                  eq.bookedQuantity ?? eq.quantity
                                }`
                            )
                            .join(', ')}
                        </p>
                      )}
                    </div>

                    <div className={styles.itemActions}>
                      <strong className={styles.price}>
                        ${Number(tb.totalPrice || 0).toFixed(2)}
                      </strong>
                      <div className={styles.itemActionsButtons}>
                        <button
                          type="button"
                          disabled={!canReschedule || isBusy}
                          title={
                            canReschedule ? undefined : rescheduleReason || undefined
                          }
                          onClick={() => openReschedule(tb)}
                          className={styles.secondaryBtn}
                        >
                          <RefreshCw size={14} aria-hidden="true" />
                          <span>Reschedule</span>
                        </button>
                        <button
                          type="button"
                          disabled={!actionState.canModify || isBusy}
                          title={
                            actionState.canModify
                              ? undefined
                              : actionState.reason || undefined
                          }
                          onClick={() => setCancelTarget(tb)}
                          className={styles.dangerBtn}
                        >
                          {cancelling ? 'Cancelling…' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel hobby room booking?"
        message={
          cancelTarget
            ? `Cancel your booking for ${cancelTarget.roomName} at ${cancelTarget.hubName} on ${cancelTarget.dateLabel || cancelTarget.date}? You will get a short undo window before it is final.`
            : ''
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelTarget(null)}
      />

      {rescheduleTarget && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reschedule-hobby-title"
          onClick={(event) => {
            if (event.target === event.currentTarget && !busyId) {
              setRescheduleTarget(null);
            }
          }}
        >
          <form
            className={styles.modalCard}
            onSubmit={handleRescheduleSubmit}
          >
            <h3 id="reschedule-hobby-title" className={styles.modalTitle}>
              Reschedule booking
            </h3>
            <p className={styles.modalSubtitle}>
              {rescheduleTarget.roomName} · {rescheduleTarget.hubName}
            </p>
            <div className={styles.modalGrid}>
              <label className={styles.field}>
                <span>Date</span>
                <select
                  value={rescheduleForm.date}
                  disabled={rescheduleDates.length === 0}
                  onChange={(event) =>
                    setRescheduleForm((prev) => ({
                      ...prev,
                      date: event.target.value,
                    }))
                  }
                  required
                >
                  <option value="" disabled>
                    Select an available date
                  </option>
                  {rescheduleDates.map((date) => (
                    <option key={date} value={date}>
                      {formatDateOption(date)}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.field}>
                <span>Places</span>
                <input
                  type="number"
                  value={rescheduleForm.bookedPlaces}
                  readOnly
                  aria-readonly="true"
                  title="Places cannot be changed"
                  className={styles.readOnlyInput}
                />
              </label>
              <label className={styles.field}>
                <span>Start time</span>
                {hobbyHasAvailability ? (
                  <select
                    value={rescheduleForm.startTime}
                    disabled={rescheduleSlots.loading || hobbyStartOptions.length === 0}
                    onChange={(event) =>
                      setRescheduleForm((prev) => ({
                        ...prev,
                        startTime: event.target.value,
                      }))
                    }
                    required
                  >
                    {rescheduleSlots.loading && (
                      <option value={rescheduleForm.startTime}>Loading…</option>
                    )}
                    {!rescheduleSlots.loading && hobbyStartOptions.length === 0 && (
                      <option value={rescheduleForm.startTime}>No slots available</option>
                    )}
                    {!rescheduleSlots.loading &&
                      hobbyStartOptions.map((hour) => (
                        <option key={hour} value={`${pad2(hour)}:00`}>
                          {formatHour(hour)}
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    type="time"
                    value={rescheduleForm.startTime}
                    onChange={(event) =>
                      setRescheduleForm((prev) => ({
                        ...prev,
                        startTime: event.target.value,
                      }))
                    }
                    required
                  />
                )}
              </label>
              <label className={styles.field}>
                <span>End time</span>
                {hobbyHasAvailability ? (
                  <select
                    value={rescheduleForm.endTime}
                    disabled={rescheduleSlots.loading || hobbyEndOptions.length === 0}
                    onChange={(event) =>
                      setRescheduleForm((prev) => ({
                        ...prev,
                        endTime: event.target.value,
                      }))
                    }
                    required
                  >
                    {rescheduleSlots.loading && (
                      <option value={rescheduleForm.endTime}>Loading…</option>
                    )}
                    {!rescheduleSlots.loading && hobbyEndOptions.length === 0 && (
                      <option value={rescheduleForm.endTime}>No slots available</option>
                    )}
                    {!rescheduleSlots.loading &&
                      hobbyEndOptions.map((hour) => (
                        <option key={hour} value={`${pad2(hour)}:00`}>
                          {formatHour(hour)}
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    type="time"
                    value={rescheduleForm.endTime}
                    onChange={(event) =>
                      setRescheduleForm((prev) => ({
                        ...prev,
                        endTime: event.target.value,
                      }))
                    }
                    required
                  />
                )}
              </label>
            </div>
            {rescheduleDatesLoading && (
              <p className={styles.modalSubtitle} aria-live="polite">
                Loading available dates…
              </p>
            )}
            {!rescheduleDatesLoading && rescheduleDates.length === 0 && (
              <p className={styles.modalError} role="alert">
                No available dates were provided by the backend for this room.
              </p>
            )}
            {hobbyHasAvailability && rescheduleSlots.loading && (
              <p className={styles.modalSubtitle} aria-live="polite">
                Loading available slots…
              </p>
            )}
            {hobbyHasAvailability && !rescheduleSlots.loading && rescheduleSlots.error && (
              <p className={styles.modalError} role="alert">
                {rescheduleSlots.error}
              </p>
            )}
            {hobbyHasAvailability &&
              !rescheduleSlots.loading &&
              !rescheduleSlots.error &&
              hobbyStartOptions.length === 0 && (
                <p className={styles.modalError} role="alert">
                  No available time slots for the selected date.
                </p>
              )}
            {rescheduleError && (
              <p className={styles.modalError} role="alert">
                {rescheduleError}
              </p>
            )}
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={Boolean(busyId)}
                onClick={() => setRescheduleTarget(null)}
              >
                Keep booking
              </button>
              <button
                type="submit"
                className={styles.primaryBtn}
                disabled={
                  Boolean(busyId) ||
                  rescheduleDates.length === 0 ||
                  hobbyAvailabilityBlocked
                }
              >
                {busyId === rescheduleTarget.bookingId
                  ? 'Saving…'
                  : 'Save changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
