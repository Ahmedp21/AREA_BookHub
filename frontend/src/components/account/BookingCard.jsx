import { Calendar, Clock, MapPin, RefreshCw, Users } from 'lucide-react';
import { READING_SPACES } from '../../data/catalog';
import { useArea } from '../../context/AreaContext';
import { useRouter } from '../../context/RouterContext';
import { getBookingCancellationMessage } from '../../utils/bookingCancellation';
import StatusBadge from './StatusBadge';
import styles from './BookingCard.module.css';

/**
 * Reading space reservation item with deferred-commit Undo cancellation (deletes Booking)
 * and Reschedule flow.
 */
export default function BookingCard({
  booking,
  onCancel,
  compact = false,
  actionsUnavailable = false,
  rescheduleUnavailable = false,
}) {
  const { notify, scheduleUndoableAction, isPendingRemoval } = useArea();
  const { navigate } = useRouter();

  const cancelling = isPendingRemoval(`reading-booking:${booking.id}`);
  const rescheduleDisabled = actionsUnavailable || rescheduleUnavailable;
  const cancelBlockedByApi =
    typeof booking.canCancel === 'boolean' && !booking.canCancel;

  const space = READING_SPACES.find((s) => s.id === booking.locationId);

  const handleUndoableCancel = () => {
    const cancellationMessage = getBookingCancellationMessage(
      booking.dateStr,
      booking.startHour
    );
    if (cancellationMessage) {
      notify(cancellationMessage, 'info');
      return;
    }

    scheduleUndoableAction({
      key: `reading-booking:${booking.id}`,
      label: `Booking "${booking.locationName}" cancelled`,
      commit: async () => {
        const cancellationMessage = getBookingCancellationMessage(
          booking.dateStr,
          booking.startHour
        );
        if (cancellationMessage) {
          notify(cancellationMessage, 'info');
          return;
        }
        await onCancel?.(booking.id);
      },
    });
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
            <StatusBadge status={cancelling ? 'cancelling...' : booking.status || 'Confirmed'} />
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
                title={rescheduleDisabled ? 'Not available yet' : undefined}
                onClick={() => {
                  const params = new URLSearchParams({
                    reschedule: booking.id,
                    location: booking.locationId || '',
                    spot: booking.spotName || '',
                  });
                  navigate(`/reading-spaces?${params.toString()}`);
                }}
                className={styles.secondaryBtn}
              >
                <RefreshCw size={13} aria-hidden="true" />
                <span>Reschedule</span>
              </button>
            )}
            {(onCancel || actionsUnavailable) && (
              <button
                type="button"
                disabled={cancelling || actionsUnavailable || cancelBlockedByApi}
                title={
                  actionsUnavailable
                    ? 'Not available yet'
                    : cancelBlockedByApi
                      ? 'Cancellation is not allowed for this reservation.'
                      : undefined
                }
                onClick={handleUndoableCancel}
                className={styles.cancelBtn}
              >
                {cancelling ? 'Cancelling…' : 'Cancel'}
              </button>
            )}
          </div>
        </div>
      </article>

    </>
  );
}
