import { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, RefreshCw, Users } from 'lucide-react';
import { READING_SPACES } from '../../data/catalog';
import { useArea } from '../../context/AreaContext';
import { useRouter } from '../../context/RouterContext';
import { getBookingCancellationMessage } from '../../utils/bookingCancellation';
import modalStyles from '../../pages/AccountHobbyPages.module.css';
import ConfirmDialog from './ConfirmDialog';
import StatusBadge from './StatusBadge';
import styles from './BookingCard.module.css';

function pad2(value) {
  return String(value).padStart(2, '0');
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
  const [form, setForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    readersCount: 1,
  });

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
      setForm({
        date: booking.dateStr || booking.date || '',
        startTime,
        endTime,
        readersCount: Number(booking.bookedPlaces || booking.seats || 1),
      });
      setSubmitError('');
      setRescheduleOpen(true);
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
                <input
                  type="date"
                  value={form.date}
                  disabled={rescheduling}
                  onChange={(event) => {
                    setForm((prev) => ({ ...prev, date: event.target.value }));
                    setSubmitError('');
                  }}
                  required
                />
                {validationErrors.date && (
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
                {validationErrors.startTime && (
                  <span style={{ color: 'var(--area-status-danger-text)', fontSize: '0.75rem' }}>
                    {validationErrors.startTime}
                  </span>
                )}
              </label>

              <label className={modalStyles.field}>
                <span>End time</span>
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
                {validationErrors.endTime && (
                  <span style={{ color: 'var(--area-status-danger-text)', fontSize: '0.75rem' }}>
                    {validationErrors.endTime}
                  </span>
                )}
              </label>
            </div>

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
                disabled={rescheduling || !isFormValid}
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
