import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock,
  CreditCard,
  Minus,
  Plus,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../context/RouterContext';
import { formatHour } from '../data/catalog';
import { hasApiToken } from '../services/apiClient';
import { downloadCalendarEvent } from '../services/hobbyService';
import { readingSpacesService } from '../services/readingSpacesService';
import {
  DEFAULT_PAYMENT_METHOD,
  PAYMENT_METHOD_OPTIONS,
} from '../utils/paymentMethods';
import styles from './BookingModal.module.css';

const NO_BOOKABLE_DATES_MESSAGE =
  'No bookable dates are configured for this space yet. Please check back later.';

function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function findFirstOpenDate(location) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayIso = toDateStr(today);
  if (location?.hasAvailableDatesSchedule) {
    const firstUpcoming = (location.availableDates || []).find((iso) => iso >= todayIso);
    if (firstUpcoming) {
      const parsed = new Date(`${firstUpcoming}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return today;
  }
  const closedWeekdays = location?.closedWeekdays || [];
  for (let i = 0; i < 14; i += 1) {
    const candidate = new Date(today);
    candidate.setDate(today.getDate() + i);
    if (!closedWeekdays.includes(candidate.getDay())) {
      return candidate;
    }
  }
  return today;
}

export default function BookingModal({ location, onClose }) {
  const { addToCart, notify } = useArea();
  const { isAuthenticated } = useAuth();
  const { navigate } = useRouter();

  const [selectedDate, setSelectedDate] = useState(() =>
    location ? findFirstOpenDate(location) : new Date()
  );
  const [startHour, setStartHour] = useState(null);
  const [duration, setDuration] = useState(2);
  const [readers, setReaders] = useState(1);
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(DEFAULT_PAYMENT_METHOD);
  const [error, setError] = useState('');
  const [bookedHours, setBookedHours] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmedRecord, setConfirmedRecord] = useState(null);
  const availabilityRequestId = useRef(0);

  useEffect(() => {
    if (!location) return;
    setSelectedDate(findFirstOpenDate(location));
    setStartHour(null);
    setDuration(2);
    setReaders(1);
    setNotes('');
    setPaymentMethod(DEFAULT_PAYMENT_METHOD);
    setError('');
    setConfirmedRecord(null);
  }, [location]);

  const dateStr = toDateStr(selectedDate);
  // A reading space has no seating types in the data model; every booking
  // listed row is just a per-date listing of the same space, so we always use
  // the first listing for availability and booking.
  const selectedSpot = location?.spots?.[0];

  const loadAvailability = useCallback(async () => {
    if (!location || !selectedSpot) return;
    const requestId = availabilityRequestId.current + 1;
    availabilityRequestId.current = requestId;
    setAvailabilityLoading(true);
    setAvailabilityError('');
    setBookedHours([]);
    try {
      const hours = await readingSpacesService.getAvailability(
        selectedSpot.id,
        dateStr
      );
      if (availabilityRequestId.current === requestId) setBookedHours(hours);
    } catch (err) {
      if (availabilityRequestId.current === requestId) {
        setAvailabilityError(err.message || 'Unable to load slot availability.');
      }
    } finally {
      if (availabilityRequestId.current === requestId) {
        setAvailabilityLoading(false);
      }
    }
  }, [dateStr, location, selectedSpot]);

  useEffect(() => {
    if (!location || !selectedSpot) return undefined;
    loadAvailability();
    return () => {
      availabilityRequestId.current += 1;
    };
  }, [location, loadAvailability, selectedSpot]);

  useEffect(() => {
    if (!location) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [location, onClose]);

  const todayStr = toDateStr(new Date());
  const hasExplicitSchedule = Boolean(location?.hasAvailableDatesSchedule);
  const scheduledDateStrings = useMemo(() => {
    if (!hasExplicitSchedule) return [];
    return (location?.availableDates || []).filter((iso) => iso >= todayStr);
  }, [hasExplicitSchedule, location?.availableDates, todayStr]);

  const upcomingDays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const byIso = new Map();
    for (let idx = 0; idx < 14; idx += 1) {
      const d = new Date(today);
      d.setDate(today.getDate() + idx);
      byIso.set(toDateStr(d), d);
    }
    scheduledDateStrings.forEach((iso) => {
      if (!byIso.has(iso)) {
        const parsed = new Date(`${iso}T00:00:00`);
        if (!Number.isNaN(parsed.getTime())) byIso.set(iso, parsed);
      }
    });
    return Array.from(byIso.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, d]) => d);
  }, [scheduledDateStrings]);

  if (!location) return null;

  const isDateClosed = (d, ds = toDateStr(d)) =>
    hasExplicitSchedule
      ? !scheduledDateStrings.includes(ds)
      : (location.closedWeekdays || []).includes(d.getDay());

  const isClosedDay = isDateClosed(selectedDate, dateStr);
  const allHours = Array.from(
    { length: location.endHour - location.startHour },
    (_, i) => location.startHour + i
  );

  const isRangeFree = (start, hrs) => {
    if (start + hrs > location.endHour) return false;
    for (let h = start; h < start + hrs; h += 1) {
      if (bookedHours.includes(h)) return false;
    }
    return true;
  };

  const maxDuration = (() => {
    if (startHour === null) return 1;
    let d = 1;
    while (d < 6 && isRangeFree(startHour, d + 1)) {
      d += 1;
    }
    return d;
  })();

  const handleSelectHour = (hour) => {
    if (
      availabilityLoading ||
      availabilityError ||
      bookedHours.includes(hour) ||
      isClosedDay
    ) return;
    setError('');
    if (startHour === null) {
      setStartHour(hour);
      setDuration(1);
      return;
    }
    if (hour > startHour) {
      const span = hour - startHour + 1;
      if (span <= 6 && isRangeFree(startHour, span)) {
        setDuration(span);
        return;
      }
    }
    setStartHour(hour);
    setDuration(1);
  };

  // Capacity and price belong to the reading space itself, so read them
  // straight from the space and they stay in sync when a Hub Admin updates it.
  const maxReaders = Math.max(1, Number(location.capacity) || 1);
  const pricePerHour = Number(location.hourlyPrice) || 0;
  const totalPrice = pricePerHour * duration * readers;

  const readableDate = selectedDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleDateInputChange = (e) => {
    const val = e.target.value;
    if (!val) return;
    const parsed = new Date(`${val}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return;
    if (isDateClosed(parsed, val)) {
      setError(
        hasExplicitSchedule
          ? `${location.name} is closed on ${val}. Please choose one of its scheduled dates.`
          : `${location.name} is closed on that day of the week.`
      );
      return;
    }
    setError('');
    setSelectedDate(parsed);
    setStartHour(null);
  };

  const validateBooking = () => {
    if (!selectedSpot) {
      setError(NO_BOOKABLE_DATES_MESSAGE);
      return false;
    }
    if (availabilityLoading) {
      setError('Please wait for the selected seating availability to load.');
      return false;
    }
    if (availabilityError) {
      setError('Availability could not be loaded. Select the date or seating type to retry.');
      return false;
    }
    if (isClosedDay) {
      setError(`${location.name} is closed on this day. Please choose another date.`);
      return false;
    }
    if (startHour === null) {
      setError('Please select an available time slot.');
      return false;
    }
    if (!isRangeFree(startHour, duration)) {
      setError('Selected duration overlaps a booked slot. Please adjust your time.');
      return false;
    }
    return true;
  };

  const handleConfirmNow = async () => {
    if (!selectedSpot) {
      setError(NO_BOOKABLE_DATES_MESSAGE);
      return false;
    }
    if (!isAuthenticated) {
      notify('Sign in first', 'info');
      return;
    }
    if (!hasApiToken()) {
      setError(
        'A backend Client session is required to confirm a booking. Sign in with a Client account connected to the BookHub API.'
      );
      return;
    }
    if (!validateBooking()) return;
    setError('');
    setConfirming(true);
    try {
      const record = await readingSpacesService.confirmBooking({
        listingId: selectedSpot.id,
        date: dateStr,
        startHour,
        durationHours: duration,
        readersCount: readers,
        locationName: location.name,
        spotName: selectedSpot.name,
        paymentMethod,
        total: totalPrice,
      });
      await loadAvailability();
      setConfirmedRecord(record);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('area:bookings-updated'));
      }
      notify(`Booking confirmed at ${location.name}`);
    } catch (err) {
      const message = err.message || 'Could not confirm this Reading Space booking.';
      setError(message);
      // The API rejects a booking when the requested readers would push the
      // slot's reservations past the space capacity — surface it as a notice.
      notify(message, 'error');
    } finally {
      setConfirming(false);
    }
  };

  const handleAddToCart = () => {
    if (!selectedSpot) {
      setError(NO_BOOKABLE_DATES_MESSAGE);
      return false;
    }
    if (!validateBooking()) return;
    if (!isAuthenticated) {
      notify('Sign in first', 'info');
      return;
    }
    const added = addToCart({
      id: `rs-${Date.now()}`,
      kind: 'reading-space',
      listingId: selectedSpot.id,
      locationId: location.id,
      locationName: location.name,
      spotName: selectedSpot.name,
      dateStr,
      dateLabel: readableDate,
      startHour,
      timeRange: `${formatHour(startHour)} – ${formatHour(startHour + duration)}`,
      hours: duration,
      seats: readers,
      hourlyPrice: pricePerHour,
      paymentMethod,
      notes: notes.trim(),
    });
    if (!added) return;
    onClose();
  };

  return (
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-label={`Book ${location.name}`}
    >
      <div className={styles.overlayClick} onClick={onClose} aria-hidden="true" />

      <div className={styles.drawer}>
        <div className={styles.drawerHeader}>
          <div>
            <p className={styles.eyebrow}>{location.district}</p>
            <h2 className={styles.title}>{location.name}</h2>
            <p className={styles.address}>{location.address}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking panel"
            className={styles.closeBtn}
          >
            <X size={18} />
          </button>
        </div>

        {!location.spots?.length ? (
          <div
            className={styles.drawerBody}
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
            }}
          >
            <p
              role="status"
              style={{
                margin: 0,
                fontSize: '0.9rem',
                color: 'var(--area-text-muted)',
              }}
            >
              {NO_BOOKABLE_DATES_MESSAGE}
            </p>
            <button
              type="button"
              onClick={onClose}
              className={styles.secondaryBtn}
            >
              Close
            </button>
          </div>
        ) : confirmedRecord ? (
          <div className={styles.confirmationBody}>
            <div className={styles.confirmCard}>
              <div className={styles.confirmBadge}>
                <CheckCircle2 size={32} />
              </div>
              <h3 className={styles.confirmHeading}>Reading Space Reserved</h3>
              <p className={styles.confirmRef}>
                Reference: <strong>{confirmedRecord.id.toUpperCase()}</strong>
              </p>

              <div className={styles.summaryBox}>
                <div className={styles.summaryRow}>
                  <span>Location</span>
                  <strong>{confirmedRecord.locationName}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Seating</span>
                  <strong>{confirmedRecord.spotName}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Date</span>
                  <strong>{confirmedRecord.dateLabel}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Time</span>
                  <strong>
                    {confirmedRecord.timeRange} ({confirmedRecord.duration}h)
                  </strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Readers</span>
                  <strong>{confirmedRecord.seats}</strong>
                </div>
                <div className={styles.summaryRow}>
                  <span>Payment Method</span>
                  <strong>{confirmedRecord.paymentMethod}</strong>
                </div>
                <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
                  <span>Total</span>
                  <strong>${confirmedRecord.total.toFixed(2)}</strong>
                </div>
              </div>

              <div className={styles.confirmActions}>
                  <button
                    type="button"
                    onClick={() => {
                      downloadCalendarEvent({
                        title: `${confirmedRecord.spotName} at ${confirmedRecord.locationName}`,
                        dateISO: dateStr,
                        startHour: confirmedRecord.startHour,
                        durationHours: confirmedRecord.duration,
                        location: confirmedRecord.locationName,
                        description: `Booking_ID: ${confirmedRecord.id}`,
                      });
                      notify('Calendar invite (.ics) downloaded');
                    }}
                    className={styles.secondaryBtn}
                  >
                    <CalendarPlus size={15} aria-hidden="true" />
                    <span>Add to calendar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate('/account/bookings');
                    }}
                    className={styles.primaryBtn}
                  >
                    View in Bookings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate('/reading-spaces');
                    }}
                    className={styles.secondaryBtn}
                  >
                    Book another space
                  </button>
                </div>
              </div>
            </div>
          ) : (
              <>
                <div className={styles.drawerBody}>
                  {/* 1. Date */}
                  <section className={styles.section}>
                    <div className={styles.sectionHeaderRow}>
                      <h3 className={styles.sectionTitle}>
                        <CalendarDays size={16} />
                        <span>1. Select Date</span>
                      </h3>
                      <input
                        type="date"
                        min={todayStr}
                        value={dateStr}
                        onChange={handleDateInputChange}
                        aria-label="Choose custom booking date"
                        className={styles.dateInput}
                      />
                    </div>

                    <div className={styles.dateStrip}>
                      {upcomingDays.map((d) => {
                        const ds = toDateStr(d);
                        const closed = isDateClosed(d, ds);
                        const selected = !closed && ds === dateStr;
                        return (
                          <button
                            key={ds}
                            type="button"
                            disabled={closed}
                            onClick={() => {
                              setSelectedDate(d);
                              setStartHour(null);
                              setError('');
                              if (selected && availabilityError) loadAvailability();
                            }}
                            className={`${styles.dateChip} ${selected ? styles.dateChipSelected : ''
                              } ${closed ? styles.dateChipClosed : ''}`}
                          >
                            <span className={styles.chipDay}>
                              {d.toLocaleDateString('en-US', { weekday: 'short' })}
                            </span>
                            <span className={styles.chipNum}>{d.getDate()}</span>
                            <span className={styles.chipMonth}>
                              {closed
                                ? 'Closed'
                                : d.toLocaleDateString('en-US', { month: 'short' })}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* 2. Time Slots */}
                  <section className={styles.section}>
                    <h3 className={styles.sectionTitle}>
                      <Clock size={16} />
                      <span>2. Available Time Slots</span>
                    </h3>
                    <p className={styles.helperText}>
                      {availabilityLoading
                        ? 'Loading booked slots…'
                        : availabilityError
                          ? 'Availability is unavailable. Select the date or seating type to retry.'
                          : isClosedDay
                            ? 'This reading space is closed on the selected date. Please pick an open date.'
                            : 'Tap a start time, then tap an end slot or adjust duration below. Booked slots are unavailable.'}
                    </p>

                    <div className={styles.slotsGrid}>
                      {allHours.map((hour) => {
                        const isBooked = bookedHours.includes(hour) || isClosedDay;
                        const isSelected =
                          startHour !== null &&
                          hour >= startHour &&
                          hour < startHour + duration;

                        return (
                          <button
                            key={hour}
                            type="button"
                            disabled={availabilityLoading || Boolean(availabilityError) || isBooked}
                            onClick={() => handleSelectHour(hour)}
                            className={`${styles.slotBtn} ${isBooked ? styles.slotBooked : ''
                              } ${isSelected ? styles.slotSelected : ''}`}
                          >
                            <span>{formatHour(hour)}</span>
                            {isBooked && (
                              <span className={styles.slotTag}>Booked</span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className={styles.stepperCard}>
                      <div>
                        <p className={styles.stepperLabel}>Duration</p>
                        <p className={styles.stepperSub}>
                          {startHour === null
                            ? 'Select a start time first'
                            : `${formatHour(startHour)} – ${formatHour(
                              startHour + duration
                            )}`}
                        </p>
                      </div>
                      <div className={styles.stepperControls}>
                        <button
                          type="button"
                          aria-label="Decrease duration"
                          disabled={startHour === null || duration <= 1}
                          onClick={() => setDuration((d) => Math.max(1, d - 1))}
                          className={styles.stepBtn}
                        >
                          <Minus size={15} />
                        </button>
                        <span className={styles.stepVal}>{duration}h</span>
                        <button
                          type="button"
                          aria-label="Increase duration"
                          disabled={startHour === null || duration >= maxDuration}
                          onClick={() =>
                            setDuration((d) => Math.min(maxDuration, d + 1))
                          }
                          className={styles.stepBtn}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* 3. Readers */}
                  <section className={styles.section}>
                    <h3 className={styles.sectionTitle}>
                      <Users size={16} />
                      <span>3. Number of Readers</span>
                    </h3>

                    <div className={styles.stepperCard}>
                      <p className={styles.stepperLabel}>
                        Up to {maxReaders} readers
                      </p>
                      <p className={styles.spacePrice}>${pricePerHour}/hr</p>
                    </div>

                    <div className={styles.stepperCard}>
                      <div>
                        <p className={styles.stepperLabel}>Number of readers</p>
                        <p className={styles.stepperSub}>
                          Maximum {maxReaders} readers
                        </p>
                      </div>
                      <div className={styles.stepperControls}>
                        <button
                          type="button"
                          aria-label="Decrease readers"
                          disabled={readers <= 1}
                          onClick={() => setReaders((r) => Math.max(1, r - 1))}
                          className={styles.stepBtn}
                        >
                          <Minus size={15} />
                        </button>
                        <span className={styles.stepVal}>{readers}</span>
                        <button
                          type="button"
                          aria-label="Increase readers"
                          disabled={readers >= maxReaders}
                          onClick={() =>
                            setReaders((r) => Math.min(maxReaders, r + 1))
                          }
                          className={styles.stepBtn}
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>
                  </section>

                  {(availabilityError || error) && (
                    <p role="alert" className={styles.errorBox}>
                      {availabilityError
                        ? `${availabilityError} Select the date or seating type to retry.`
                        : error}
                    </p>
                  )}

                  <div className={styles.footerBox}>
                    <label htmlFor="reading-payment-method" className={styles.paymentField}>
                      <span>
                        <CreditCard size={14} aria-hidden="true" /> Payment Method
                      </span>
                      <select
                        id="reading-payment-method"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className={styles.paymentSelect}
                      >
                        {PAYMENT_METHOD_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div className={styles.footerRow}>
                      <div>
                        <p className={styles.footerLabel}>Total · {paymentMethod}</p>
                        <p className={styles.footerPrice}>${totalPrice.toFixed(2)}</p>
                      </div>
                      <div className={styles.footerBtns}>
                        <button
                          type="button"
                          onClick={handleAddToCart}
                          className={styles.secondaryBtn}
                        >
                          <ShoppingBag size={15} />
                          <span>Add to Cart</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleConfirmNow}
                          disabled={confirming || availabilityLoading || Boolean(availabilityError)}
                          className={styles.primaryBtn}
                        >
                          Confirm Booking
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
        )}
            </div>
          </div>
        );
}
