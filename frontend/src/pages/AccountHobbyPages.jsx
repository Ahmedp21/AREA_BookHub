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
import EmptyState from '../components/account/EmptyState';
import { useArea } from '../context/AreaContext';
import { useHobby } from '../context/HobbyContext';
import { useRouter } from '../context/RouterContext';
import { getBookingCancellationMessage } from '../utils/bookingCancellation';
import styles from './AccountHobbyPages.module.css';

/**
 * Hobby Rooms tab content inside /account/bookings.
 * Cancelling uses deferred-commit Undo and deletes the Booking row
 * (no status column added to Booking; Available_Places & Equipment restore automatically).
 */
export function HobbyRoomsBookingsTab() {
  const {
    tableBookings,
    loading,
    error,
    refreshHobbyHub,
    cancelTableBooking,
  } = useHobby();
  const { notify, scheduleUndoableAction, isPendingRemoval } = useArea();
  const { navigate } = useRouter();

  const handleCancelWithUndo = (tb) => {
    const cancellationMessage = getBookingCancellationMessage(tb.date, tb.startHour);
    if (cancellationMessage) {
      notify(cancellationMessage, 'info');
      return;
    }

    scheduleUndoableAction({
      key: `hobby-booking:${tb.bookingId}`,
      label: `Room booking "${tb.roomName}" cancelled`,
      commit: async () => {
        const cancellationMessage = getBookingCancellationMessage(tb.date, tb.startHour);
        if (cancellationMessage) {
          notify(cancellationMessage, 'info');
          return;
        }
        await cancelTableBooking(tb.bookingId);
      },
    });
  };

  return (
    <>
      {error && (
        <AccountErrorState message={error} onRetry={() => refreshHobbyHub()} />
      )}

      <section className={styles.sectionCard}>
        {loading ? (
          <AccountSkeleton rows={3} />
        ) : tableBookings.length === 0 ? (
          <EmptyState
            icon={LayoutGrid}
            title="No hobby room bookings yet"
            description="Reserve an easel studio, craft room, or community maker hall by the hour."
            actionLabel="Reserve a Hobby Room"
            actionTo="/hobby-hub"
          />
        ) : (
          <div className={styles.listStack}>
            {tableBookings.map((tb) => {
              const cancelling = isPendingRemoval(`hobby-booking:${tb.bookingId}`);
              return (
                <article
                  key={tb.bookingId}
                  className={`${styles.itemCard} ${cancelling ? styles.itemCancelling : ''}`}
                >
                  <div className={styles.itemMain}>
                    <div className={styles.badges}>
                      <span className={styles.catPill}>
                        {cancelling ? 'cancelling...' : 'Confirmed'}
                      </span>
                      <span className={styles.refPill}>{tb.bookingId}</span>
                      <span className={styles.refPill}>Listing {tb.listingId}</span>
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
                        <Clock size={13} aria-hidden="true" /> {tb.startTime} – {tb.endTime} ({tb.durationHours}h)
                      </span>
                      <span>
                        <Users size={13} aria-hidden="true" /> {tb.bookedPlaces} place(s)
                      </span>
                    </p>
                    {tb.equipmentBookings?.length > 0 && (
                      <p className={styles.itemSub}>
                        Equipment:{' '}
                        {tb.equipmentBookings.map(
                          (eq) => `${eq.name} ×${eq.bookedQuantity}`
                        ).join(', ')}
                      </p>
                    )}
                  </div>

                  <div className={styles.itemActions}>
                    <strong className={styles.price}>
                      ${Number(tb.totalPrice || 0).toFixed(2)}
                    </strong>
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() => {
                        const params = new URLSearchParams({
                          hub: tb.hubId || '',
                          listing: tb.listingId || '',
                        });
                        navigate(`/hobby-hub?${params.toString()}`);
                      }}
                      className={styles.secondaryBtn}
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      <span>Reschedule</span>
                    </button>
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() => handleCancelWithUndo(tb)}
                      className={styles.dangerBtn}
                    >
                      {cancelling ? 'Cancelling…' : 'Cancel'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
