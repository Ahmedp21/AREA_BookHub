import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, Clock, MapPin, RefreshCw, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, RefreshCw, Users } from 'lucide-react';
import { READING_SPACES, formatHour } from '../../data/catalog';
import { useArea } from '../../context/AreaContext';
import { useRouter } from '../../context/RouterContext';
import { readingSpacesService } from '../../services/readingSpacesService';
import { getBookingCancellationMessage } from '../../utils/bookingCancellation';
import { getTodayIso, offsetIso } from '../../utils/clock';
import { readingSpacesService } from '../../services/readingSpacesService';
import modalStyles from '../../pages/AccountHobbyPages.module.css';
import ConfirmDialog from './ConfirmDialog';
import StatusBadge from './StatusBadge';
import styles from './BookingCard.module.css';

function pad2(value) {
  return String(value).padStart(2, '0');
}

function normalized(value) {
  return String(value || '').trim().toLowerCase();
}

// Cache the reading spaces catalog so opening a reschedule modal does not
// refetch the hub opening hours for every booking card.
let readingSpacesPromise = null;
function loadReadingSpaces() {
  if (!readingSpacesPromise) {
    readingSpacesPromise = readingSpacesService.getSpaces(READING_SPACES).catch((error) => {
      readingSpacesPromise = null;
      throw error;
    });
  }
  return readingSpacesPromise;
}

function toTimeInput(value, fallbackHour = 9) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value || ''));
  if (match) return `${pad2(Number(match[1]))}:${match[2]}`;
  return `${pad2(Number(fallbackHour) || 9)}:00`;
}

function parseTimeMinutes(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(String(value || ''));
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

function validateRescheduleForm(form) {
  const errors = {};
  const { date, startTime, endTime, readersCount } = form;

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.date = 'Please select a valid date.';
  }

  const startMinutes = parseTimeMinutes(startTime);
  if (startMinutes === null) {
    errors.startTime = 'Please enter a valid start time.';
  }

  const endMinutes = parseTimeMinutes(endTime);
  if (endMinutes === null) {
    errors.endTime = 'Please enter a valid end time.';
  } else if (startMinutes !== null) {
    if (endMinutes <= startMinutes) {
      errors.endTime = 'End time must be after start time on the same day.';
    } else if ((endMinutes - startMinutes) % 60 !== 0) {
      errors.endTime = 'Duration must be in whole hours (e.g. 1, 2, 3 hours).';
    } else {
      const hours = (endMinutes - startMinutes) / 60;
      if (hours < 1 || hours > 24) {
        errors.endTime = 'Duration must be between 1 and 24 hours.';
      }
    }
  }

  if (date && startMinutes !== null) {
    const candidate = new Date(`${date}T${startTime}:00`);
    if (Number.isNaN(candidate.getTime()) || candidate.getTime() <= Date.now()) {
      errors.date = errors.date || 'The new booking time must be in the future.';
    }
  }

  const readers = Number(readersCount);
  if (!Number.isInteger(readers) || readers < 1 || readers > 500) {
    errors.readersCount = 'Readers count must be a whole number between 1 and 500.';
  }

  return errors;
}

function normalizeIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ''));
  return match ? `${match[1]}-${match[2]}-${match[3]}` : '';
}

function formatDateOption(value) {
  const iso = normalizeIsoDate(value);
  if (!iso) return String(value || '');
  const date = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Lists the dates the reading space still has free hourly slots on, using the
 * `GET /api/reading-spaces/listings/{listingId}/availability` endpoint for every
 * candidate date. The room's own current date stays selectable because the
 * backend ignores the booking being rescheduled when it checks the new slot.
 * Returns the resolved hub so the modal can also show the free hours per date.
 */
async function loadRescheduleDateOptions(hubName, currentDate) {
  const todayIso = getTodayIso();

  let hub = null;
  try {
    const spaces = await readingSpacesService.getSpaces();
    const target = String(hubName || '').trim().toLowerCase();
    hub = (spaces || []).find(
      (space) => String(space?.name || '').trim().toLowerCase() === target
    ) || null;
  } catch {
    hub = null;
  }

  let candidates = [];
  if (
    hub?.hasAvailableDatesSchedule &&
    Array.isArray(hub.availableDates) &&
    hub.availableDates.length > 0
  ) {
    candidates = hub.availableDates.filter((iso) => iso >= todayIso);
  } else {
    for (let i = 1; i <= 60; i += 1) candidates.push(offsetIso(i));
  }
  if (currentDate && currentDate >= todayIso) candidates.push(currentDate);
  candidates = Array.from(new Set(candidates)).sort().slice(0, 30);
  if (candidates.length === 0) return { dates: [], hub };

  const listingId = hub?.spots?.[0]?.id;
  // Without a listing we can't verify per-slot capacity — keep the listed dates.
  if (!listingId) return { dates: candidates, hub };

  const openStart = Number(hub.startHour ?? 8);
  const openEnd = Number(hub.endHour ?? 22);
  const totalHours = Math.max(1, openEnd - openStart);
  const freeFlags = await Promise.all(
    candidates.map(async (iso) => {
      if (iso === currentDate) return true;
      try {
        const bookedHours = await readingSpacesService.getAvailability(listingId, iso);
        return Array.isArray(bookedHours) && bookedHours.length < totalHours;
      } catch {
        return false;
      }
    })
  );
  return { dates: candidates.filter((_, index) => freeFlags[index]), hub };
}

/**
 * Custom select that always opens its list below the trigger. The list is
 * rendered with `position: fixed` so the modal's own scroll container can never
 * clip it, and it scrolls internally once there are more options than fit.
 */
function TimeDropdown({
  value,
  options,
  onChange,
  disabled = false,
  loading = false,
  placeholder = '',
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const toggleRef = useRef(null);
  const listRef = useRef(null);

  const selected = options.find((option) => option.value === value) || null;

  const openList = () => {
    const el = toggleRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPosition({ left: rect.left, top: rect.bottom + 4, width: rect.width });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (
        toggleRef.current?.contains(event.target) ||
        listRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    const closeList = () => setOpen(false);
    const onScroll = (event) => {
      // Scrolling the list itself must keep it open — only external scrolls
      // (like the modal scrolling) invalidate the fixed position.
      if (listRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', closeList);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', closeList);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  const handleToggle = () => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    openList();
  };

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <div className={styles.dropdown}>
      <button
        type="button"
        ref={toggleRef}
        className={`${styles.dropdownToggle} ${open ? styles.dropdownToggleOpen : ''}`}
        disabled={disabled}
        onClick={handleToggle}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={styles.dropdownValue}>
          {selected ? selected.label : placeholder || (loading ? 'Loading…' : 'Select')}
        </span>
        <ChevronDown size={16} aria-hidden="true" className={styles.dropdownChevron} />
      </button>
      {open && position && (
        <ul
          ref={listRef}
          className={styles.dropdownList}
          role="listbox"
          style={{ left: position.left, top: position.top, width: position.width }}
        >
          {options.map((option) => (
            <li key={option.value}>
              <button
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={`${styles.dropdownOption} ${
                  option.value === value ? styles.dropdownOptionActive : ''
                }`}
                onClick={() => handleSelect(option.value)}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Reading space reservation item with confirmation-based Cancel and inline Reschedule modal.
 */
export default function BookingCard({
  booking,
  onCancel,
  onReschedule,
  compact = false,
  actionsUnavailable = false,
  rescheduleUnavailable = false,
}) {
  const { navigate } = useRouter();
  const { isPendingRemoval } = useArea();
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [cancellingState, setCancellingState] = useState(false);
  const cancelling = cancellingState || isPendingRemoval(`reading-booking:${booking.id}`);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [rescheduleDates, setRescheduleDates] = useState([]);
  const [datesLoading, setDatesLoading] = useState(false);
  const [datesError, setDatesError] = useState('');
  const [rescheduleHub, setRescheduleHub] = useState(null);
  const datesRequestRef = useRef(0);
  const [hubHours, setHubHours] = useState(null);
  const [bookedHours, setBookedHours] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [form, setForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    readersCount: 1,
  });

  const hasListingId = Number(booking.listingId) > 0;

  const statusText = String(booking.status || 'Confirmed');
  const isConfirmed = statusText.toLowerCase() === 'confirmed';
  const timePolicyMessage = getBookingCancellationMessage(
    booking.dateStr,
    booking.startHour
  );
  const cancelBlockedByApi =
    typeof booking.canCancel === 'boolean' && !booking.canCancel;

  const modificationBlockedReason = !isConfirmed
    ? `This booking is ${statusText.toLowerCase()} and can no longer be changed.`
    : cancelBlockedByApi || timePolicyMessage
      ? timePolicyMessage ||
        'Bookings can only be changed at least 72 hours before the start time.'
      : '';

  const cancelDisabled =
    cancelling ||
    rescheduling ||
    actionsUnavailable ||
    Boolean(modificationBlockedReason);
  const rescheduleDisabled =
    cancelling ||
    rescheduling ||
    actionsUnavailable ||
    rescheduleUnavailable ||
    Boolean(modificationBlockedReason);

  const space = READING_SPACES.find((s) => s.id === booking.locationId);

  const validationErrors = useMemo(() => validateRescheduleForm(form), [form]);
  const isFormValid = Object.keys(validationErrors).length === 0;

  useEffect(() => {
    if (!rescheduleOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !rescheduling) {
        setRescheduleOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [rescheduleOpen, rescheduling]);

  const rescheduleListingId = rescheduleHub?.spots?.[0]?.id;

  useEffect(() => {
    if (!rescheduleOpen || !rescheduleListingId || !form.date) {
      setSlotsLoading(false);
      setBookedHours((prev) => (prev.length ? [] : prev));
      return undefined;
    }
    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError('');
    readingSpacesService
      .getAvailability(rescheduleListingId, form.date)
      .then((hours) => {
        if (cancelled) return;
        setBookedHours(Array.isArray(hours) ? hours : []);
        setSlotsLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setSlotsError(err?.message || 'Unable to load available times.');
        setBookedHours([]);
        setSlotsLoading(false);
  // Resolve the hub opening hours so the time pickers only offer bookable hours.
  useEffect(() => {
    if (!rescheduleOpen || !hasListingId) return undefined;
    let cancelled = false;
    loadReadingSpaces()
      .then((spaces) => {
        if (cancelled || !Array.isArray(spaces)) return;
        const match =
          spaces.find((item) =>
            (item.spots || []).some(
              (spot) => Number(spot.id) === Number(booking.listingId)
            )
          ) ||
          spaces.find(
            (item) => normalized(item.name) === normalized(booking.hubName)
          );
        if (match) {
          setHubHours({ startHour: match.startHour, endHour: match.endHour });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [rescheduleOpen, hasListingId, booking.listingId, booking.hubName]);

  // Load the fully-booked hours for the chosen date so reserved slots are hidden.
  useEffect(() => {
    if (!rescheduleOpen || !hasListingId || !form.date) return undefined;
    let cancelled = false;
    setAvailabilityLoading(true);
    setAvailabilityError('');
    setBookedHours([]);
    readingSpacesService
      .getAvailability(booking.listingId, form.date)
      .then((hours) => {
        if (!cancelled) setBookedHours(Array.isArray(hours) ? hours : []);
      })
      .catch((err) => {
        if (!cancelled) {
          setAvailabilityError(err?.message || 'Unable to load slot availability.');
        }
      })
      .finally(() => {
        if (!cancelled) setAvailabilityLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [rescheduleOpen, rescheduleListingId, form.date]);

  const openHours = useMemo(() => {
    const start = Number(rescheduleHub?.startHour ?? 8);
    const end = Math.min(Number(rescheduleHub?.endHour ?? 22), 23);
    return { start, end: Math.max(start + 1, end) };
  }, [rescheduleHub]);

  const freeStartHours = useMemo(() => {
    if (!rescheduleHub) return [];
    const blocked = new Set(bookedHours);
    const hours = [];
    for (let hour = openHours.start; hour < openHours.end; hour += 1) {
      if (!blocked.has(hour)) hours.push(hour);
    }
    return hours;
  }, [rescheduleHub, bookedHours, openHours]);

  const endHourOptions = useMemo(() => {
    const startHour = form.startTime
      ? Number(String(form.startTime).slice(0, 2))
      : NaN;
    if (!Number.isInteger(startHour)) return [];
    const blocked = new Set(bookedHours);
    let allowed = startHour;
    while (allowed < openHours.end && !blocked.has(allowed)) allowed += 1;
    const options = [];
    for (let hour = startHour + 1; hour <= Math.min(allowed, 23); hour += 1) {
      options.push(hour);
    }
    return options;
  }, [form.startTime, bookedHours, openHours]);

  // Keep the start/end selects valid whenever the date (and its booked hours) changes.
  useEffect(() => {
    if (!rescheduleOpen || !rescheduleHub || slotsLoading) return undefined;
    const blocked = new Set(bookedHours);
    let firstFree = null;
    for (let hour = openHours.start; hour < openHours.end; hour += 1) {
      if (!blocked.has(hour)) {
        firstFree = hour;
        break;
      }
    }
    setForm((prev) => {
      const startHour = prev.startTime ? Number(String(prev.startTime).slice(0, 2)) : NaN;
      const endHour = prev.endTime ? Number(String(prev.endTime).slice(0, 2)) : NaN;
      if (firstFree === null) {
        return prev.startTime === '' && prev.endTime === ''
          ? prev
          : { ...prev, startTime: '', endTime: '' };
      }
      const startOk =
        Number.isInteger(startHour) &&
        startHour >= openHours.start &&
        startHour < openHours.end &&
        !blocked.has(startHour);
      if (!startOk) {
        return {
          ...prev,
          startTime: `${pad2(firstFree)}:00`,
          endTime: `${pad2(Math.min(firstFree + 1, openHours.end, 23))}:00`,
        };
      }
      let allowed = startHour;
      while (allowed < openHours.end && !blocked.has(allowed)) allowed += 1;
      const endOk = Number.isInteger(endHour) && endHour > startHour && endHour <= allowed;
      if (endOk) return prev;
      return { ...prev, endTime: `${pad2(Math.min(startHour + 1, allowed, 23))}:00` };
    });
    return undefined;
  }, [rescheduleOpen, rescheduleHub, slotsLoading, bookedHours, openHours]);

  const handleStartTimeChange = (value) => {
    const startHour = Number(String(value).slice(0, 2));
    const blocked = new Set(bookedHours);
    let allowed = startHour;
    while (allowed < openHours.end && !blocked.has(allowed)) allowed += 1;
    const endHour = Math.min(startHour + 1, allowed, 23);
    setForm((prev) => ({
      ...prev,
      startTime: value,
      endTime: `${pad2(endHour)}:00`,
    }));
    setSubmitError('');
  };
  }, [rescheduleOpen, hasListingId, booking.listingId, form.date]);

  const openStart = hubHours?.startHour ?? 8;
  const openEnd = hubHours?.endHour ?? 22;

  const startHourOptions = useMemo(() => {
    if (!hasListingId) return [];
    const options = [];
    for (let hour = openStart; hour < openEnd; hour += 1) {
      if (!bookedHours.includes(hour)) options.push(hour);
    }
    return options;
  }, [hasListingId, openStart, openEnd, bookedHours]);

  const endHourOptions = useMemo(() => {
    if (!hasListingId) return [];
    const startHourNumber = Number(String(form.startTime).slice(0, 2));
    if (!Number.isInteger(startHourNumber)) return [];
    const options = [];
    for (let hour = startHourNumber + 1; hour <= openEnd; hour += 1) {
      if (bookedHours.includes(hour - 1)) break;
      options.push(hour);
    }
    return options;
  }, [hasListingId, openEnd, bookedHours, form.startTime]);

  // Keep the selected times inside the available set once availability is known.
  useEffect(() => {
    if (!rescheduleOpen || !hasListingId || availabilityLoading || availabilityError) return;
    if (startHourOptions.length === 0) return;
    const startHourNumber = Number(String(form.startTime).slice(0, 2));
    const validStart = startHourOptions.includes(startHourNumber)
      ? startHourNumber
      : startHourOptions[0];
    const endOptions = [];
    for (let hour = validStart + 1; hour <= openEnd; hour += 1) {
      if (bookedHours.includes(hour - 1)) break;
      endOptions.push(hour);
    }
    const endHourNumber = Number(String(form.endTime).slice(0, 2));
    const validEnd = endOptions.includes(endHourNumber) ? endHourNumber : endOptions[0];
    const nextStart = `${pad2(validStart)}:00`;
    const nextEnd = validEnd != null ? `${pad2(validEnd)}:00` : form.endTime;
    if (nextStart !== form.startTime || nextEnd !== form.endTime) {
      setForm((prev) => ({ ...prev, startTime: nextStart, endTime: nextEnd }));
    }
  }, [
    rescheduleOpen,
    hasListingId,
    availabilityLoading,
    availabilityError,
    startHourOptions,
    openEnd,
    bookedHours,
    form.startTime,
    form.endTime,
  ]);

  const availabilityBlocked =
    hasListingId &&
    (availabilityLoading ||
      Boolean(availabilityError) ||
      startHourOptions.length === 0 ||
      endHourOptions.length === 0);

  const openRescheduleModal = () => {
    if (onReschedule) {
      const startTime =
        booking.startTimeValue || toTimeInput(booking.startTime, booking.startHour);
      const endTime =
        booking.endTimeValue ||
        toTimeInput(
          booking.endTime,
          Number(booking.startHour || 9) + Math.max(1, Math.round(booking.durationHours || 1))
        );
      const currentDate = normalizeIsoDate(booking.dateStr || booking.date);
      const requestId = datesRequestRef.current + 1;
      datesRequestRef.current = requestId;
      setForm({
        date: '',
        startTime,
        endTime,
        readersCount: Number(booking.bookedPlaces || booking.seats || 1),
      });
      setSubmitError('');
      setRescheduleDates([]);
      setRescheduleHub(null);
      setBookedHours([]);
      setSlotsError('');
      setDatesError('');
      setDatesLoading(true);
      setRescheduleOpen(true);
      loadRescheduleDateOptions(booking.locationName || booking.hubName, currentDate)
        .then(({ dates, hub }) => {
          if (datesRequestRef.current !== requestId) return;
          setRescheduleHub(hub);
          setRescheduleDates(dates);
          setForm((prev) => ({
            ...prev,
            date: dates.includes(currentDate) ? currentDate : dates[0] || '',
          }));
          setDatesLoading(false);
        })
        .catch((err) => {
          if (datesRequestRef.current !== requestId) return;
          setDatesError(err?.message || 'Unable to load available dates.');
          setDatesLoading(false);
        });
      return;
    }

    const params = new URLSearchParams({
      reschedule: booking.id,
      location: booking.locationId || '',
      spot: booking.spotName || '',
    });
    navigate(`/reading-spaces?${params.toString()}`);
  };

  const handleConfirmCancel = async () => {
    if (!onCancel || cancelling) return;
    setCancelConfirmOpen(false);
    setCancellingState(true);
    try {
      await onCancel(booking.id);
    } finally {
      setCancellingState(false);
    }
  };

  const handleRescheduleSubmit = async (event) => {
    event.preventDefault();
    if (!onReschedule || !isFormValid || rescheduling) return;
    setSubmitError('');

    const startMinutes = parseTimeMinutes(form.startTime);
    const endMinutes = parseTimeMinutes(form.endTime);
    const durationHours = (endMinutes - startMinutes) / 60;

    setRescheduling(true);
    try {
      await onReschedule(booking.id, {
        newDate: form.date,
        newStartTime: `${form.startTime}:00`,
        durationHours,
        readersCount: Number(form.readersCount),
      });
      setRescheduleOpen(false);
    } catch (err) {
      setSubmitError(
        err?.message || 'Unable to reschedule this reading space booking.'
      );
    } finally {
      setRescheduling(false);
    }
  };

  return (
    <>
      <article
        className={`${styles.card} ${cancelling ? styles.cardMuted : ''} ${
          compact ? styles.cardCompact : ''
        }`}
        style={cancelling ? { opacity: 0.62, borderStyle: 'dashed' } : undefined}
      >
        <div className={styles.main}>
          <div className={styles.titleRow}>
            <h3 className={styles.title}>
              {booking.locationName}
              {booking.spotName ? ` · ${booking.spotName}` : ''}
            </h3>
            <StatusBadge status={cancelling ? 'cancelling...' : statusText} />
          </div>

          <div className={styles.metaRow}>
            <span className={styles.metaChip}>
              <Calendar size={14} aria-hidden="true" />
              <span>{booking.dateLabel}</span>
            </span>
            <span className={styles.metaChip}>
              <Clock size={14} aria-hidden="true" />
              <span>{booking.timeRange}</span>
            </span>
            <span className={styles.metaChip}>
              <Users size={14} aria-hidden="true" />
              <span>
                {booking.seats} reader{booking.seats > 1 ? 's' : ''}
              </span>
            </span>
            {space?.district && (
              <span className={styles.metaChip}>
                <MapPin size={14} aria-hidden="true" />
                <span>{space.district}</span>
              </span>
            )}
          </div>
        </div>

        <div className={styles.side}>
          <span className={styles.price}>${Number(booking.total || 0).toFixed(2)}</span>
          <div className={styles.actions}>
            {!cancelling && (
              <button
                type="button"
                disabled={rescheduleDisabled}
                title={
                  actionsUnavailable || rescheduleUnavailable
                    ? 'Not available yet'
                    : modificationBlockedReason || undefined
                }
                onClick={openRescheduleModal}
                className={styles.secondaryBtn}
              >
                <RefreshCw size={13} aria-hidden="true" />
                <span>Reschedule</span>
              </button>
            )}
            {(onCancel || actionsUnavailable) && (
              <button
                type="button"
                disabled={cancelDisabled}
                title={
                  actionsUnavailable
                    ? 'Not available yet'
                    : modificationBlockedReason || undefined
                }
                onClick={() => setCancelConfirmOpen(true)}
                className={styles.cancelBtn}
              >
                {cancelling ? 'Cancelling…' : 'Cancel'}
              </button>
            )}
          </div>
        </div>
      </article>

      <ConfirmDialog
        open={cancelConfirmOpen}
        title="Cancel this booking?"
        message={`Cancel your reading space booking at ${booking.locationName} on ${booking.dateLabel || booking.dateStr}?`}
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancelConfirmOpen(false)}
      />

      {rescheduleOpen && (
        <div
          className={modalStyles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby={`reschedule-reading-${booking.id}`}
          onClick={(event) => {
            if (event.target === event.currentTarget && !rescheduling) {
              setRescheduleOpen(false);
            }
          }}
        >
          <form
            noValidate
            className={modalStyles.modalCard}
            onSubmit={handleRescheduleSubmit}
          >
            <h3 id={`reschedule-reading-${booking.id}`} className={modalStyles.modalTitle}>
              Reschedule booking
            </h3>
            <p className={modalStyles.modalSubtitle}>
              {booking.locationName}
              {booking.spotName ? ` · ${booking.spotName}` : ''}
            </p>

            <div className={modalStyles.modalGrid}>
              <label className={modalStyles.field}>
                <span>Date</span>
                <select
                  value={form.date}
                  disabled={rescheduling || datesLoading || rescheduleDates.length === 0}
                  onChange={(event) => {
                    setForm((prev) => ({ ...prev, date: event.target.value }));
                    setSubmitError('');
                  }}
                  required
                >
                  {rescheduleDates.length === 0 ? (
                    <option value="">
                      {datesLoading ? 'Loading available dates…' : 'No available dates'}
                    </option>
                  ) : (
                    rescheduleDates.map((iso) => (
                      <option key={iso} value={iso}>
                        {formatDateOption(iso)}
                      </option>
                    ))
                  )}
                </select>
                {datesError && (
                  <span style={{ color: 'var(--area-status-danger-text)', fontSize: '0.75rem' }}>
                    {datesError}
                  </span>
                )}
                {!datesError && !datesLoading && rescheduleDates.length === 0 && (
                  <span style={{ color: 'var(--area-status-danger-text)', fontSize: '0.75rem' }}>
                    No available dates for this reading space.
                  </span>
                )}
                {validationErrors.date && rescheduleDates.length > 0 && (
                  <span style={{ color: 'var(--area-status-danger-text)', fontSize: '0.75rem' }}>
                    {validationErrors.date}
                  </span>
                )}
              </label>

              <label className={modalStyles.field}>
                <span>Readers</span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  step={1}
                  value={form.readersCount}
                  disabled={rescheduling}
                  onChange={(event) => {
                    setForm((prev) => ({
                      ...prev,
                      readersCount: event.target.value,
                    }));
                    setSubmitError('');
                  }}
                  required
                />
                {validationErrors.readersCount && (
                  <span style={{ color: 'var(--area-status-danger-text)', fontSize: '0.75rem' }}>
                    {validationErrors.readersCount}
                  </span>
                )}
              </label>

              <label className={modalStyles.field}>
                <span>Start time</span>
                <TimeDropdown
                  value={form.startTime}
                  options={freeStartHours.map((hour) => ({
                    value: `${pad2(hour)}:00`,
                    label: formatHour(hour),
                  }))}
                  disabled={rescheduling || slotsLoading || freeStartHours.length === 0}
                  loading={slotsLoading}
                  placeholder={slotsLoading ? 'Loading times…' : 'No available times'}
                  onChange={handleStartTimeChange}
                />
                {!slotsError && validationErrors.startTime && freeStartHours.length > 0 && (
                {hasListingId ? (
                  <select
                    value={form.startTime}
                    disabled={rescheduling || availabilityLoading || startHourOptions.length === 0}
                    onChange={(event) => {
                      setForm((prev) => ({ ...prev, startTime: event.target.value }));
                      setSubmitError('');
                    }}
                    required
                  >
                    {availabilityLoading && (
                      <option value={form.startTime}>Loading…</option>
                    )}
                    {!availabilityLoading && startHourOptions.length === 0 && (
                      <option value={form.startTime}>No slots available</option>
                    )}
                    {!availabilityLoading &&
                      startHourOptions.map((hour) => (
                        <option key={hour} value={`${pad2(hour)}:00`}>
                          {formatHour(hour)}
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    type="time"
                    value={form.startTime}
                    disabled={rescheduling}
                    onChange={(event) => {
                      setForm((prev) => ({ ...prev, startTime: event.target.value }));
                      setSubmitError('');
                    }}
                    required
                  />
                )}
                {validationErrors.startTime && (
                  <span style={{ color: 'var(--area-status-danger-text)', fontSize: '0.75rem' }}>
                    {validationErrors.startTime}
                  </span>
                )}
              </label>

              <label className={modalStyles.field}>
                <span>End time</span>
                <TimeDropdown
                  value={form.endTime}
                  options={endHourOptions.map((hour) => ({
                    value: `${pad2(hour)}:00`,
                    label: formatHour(hour),
                  }))}
                  disabled={rescheduling || slotsLoading || endHourOptions.length === 0}
                  loading={slotsLoading}
                  placeholder={slotsLoading ? 'Loading times…' : 'No available times'}
                  onChange={(value) => {
                    setForm((prev) => ({ ...prev, endTime: value }));
                    setSubmitError('');
                  }}
                />
                {!slotsError && validationErrors.endTime && endHourOptions.length > 0 && (
                {hasListingId ? (
                  <select
                    value={form.endTime}
                    disabled={rescheduling || availabilityLoading || endHourOptions.length === 0}
                    onChange={(event) => {
                      setForm((prev) => ({ ...prev, endTime: event.target.value }));
                      setSubmitError('');
                    }}
                    required
                  >
                    {availabilityLoading && (
                      <option value={form.endTime}>Loading…</option>
                    )}
                    {!availabilityLoading && endHourOptions.length === 0 && (
                      <option value={form.endTime}>No slots available</option>
                    )}
                    {!availabilityLoading &&
                      endHourOptions.map((hour) => (
                        <option key={hour} value={`${pad2(hour)}:00`}>
                          {formatHour(hour)}
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    type="time"
                    value={form.endTime}
                    disabled={rescheduling}
                    onChange={(event) => {
                      setForm((prev) => ({ ...prev, endTime: event.target.value }));
                      setSubmitError('');
                    }}
                    required
                  />
                )}
                {validationErrors.endTime && (
                  <span style={{ color: 'var(--area-status-danger-text)', fontSize: '0.75rem' }}>
                    {validationErrors.endTime}
                  </span>
                )}
              </label>
            </div>

            {slotsError && (
              <p className={modalStyles.modalError} role="alert">
                {slotsError}
              </p>
            )}
            {hasListingId && availabilityLoading && (
              <p className={modalStyles.modalSubtitle} aria-live="polite">
                Loading available slots…
              </p>
            )}
            {hasListingId && !availabilityLoading && availabilityError && (
              <p className={modalStyles.modalError} role="alert">
                {availabilityError}
              </p>
            )}
            {hasListingId &&
              !availabilityLoading &&
              !availabilityError &&
              startHourOptions.length === 0 && (
                <p className={modalStyles.modalError} role="alert">
                  No available time slots for the selected date.
                </p>
              )}

            {submitError && (
              <p className={modalStyles.modalError} role="alert">
                {submitError}
              </p>
            )}

            <div className={modalStyles.modalActions}>
              <button
                type="button"
                className={modalStyles.secondaryBtn}
                disabled={rescheduling}
                onClick={() => setRescheduleOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={modalStyles.primaryBtn}
                disabled={
                  rescheduling || !isFormValid || datesLoading || rescheduleDates.length === 0
                }
                disabled={rescheduling || !isFormValid || availabilityBlocked}
              >
                {rescheduling ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
