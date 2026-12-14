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
    const cancellationMessage = getBookingCancellationMessage(tb.Date, tb.Start_Hour);
    if (cancellationMessage) {
      notify(cancellationMessage, 'info');
      return;
    }

    scheduleUndoableAction({
      key: `hobby-booking:${tb.Booking_ID}`,
      label: `Room booking "${tb.Room_Name}" cancelled`,
      commit: async () => {
        const cancellationMessage = getBookingCancellationMessage(tb.Date, tb.Start_Hour);
        if (cancellationMessage) {
          notify(cancellationMessage, 'info');
          return;
        }
        await cancelTableBooking(tb.Booking_ID);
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
            actionTo="/hobby-hub/rooms"
          />
        ) : (
          <div className={styles.listStack}>
            {tableBookings.map((tb) => {
              const cancelling = isPendingRemoval(`hobby-booking:${tb.Booking_ID}`);
              return (
                <article
                  key={tb.Booking_ID}
                  className={`${styles.itemCard} ${cancelling ? styles.itemCancelling : ''}`}
                >
                  <div className={styles.itemMain}>
                    <div className={styles.badges}>
                      <span className={styles.catPill}>
                        {cancelling ? 'cancelling...' : 'Confirmed'}
                      </span>
                      <span className={styles.refPill}>{tb.Booking_ID}</span>
                      <span className={styles.refPill}>Listing {tb.Listing_ID}</span>
                    </div>
                    <h3 className={styles.itemTitle}>
                      {tb.Listing_Type} · {tb.Hub_Name}
                    </h3>
                    <p className={styles.itemMeta}>
                      <span>
                        <MapPin size={13} aria-hidden="true" /> {tb.Room_Name}
                      </span>
                      <span>
                        <Calendar size={13} aria-hidden="true" />{' '}
                        {tb.Date_Label || tb.Date}
                      </span>
                      <span>
                        <Clock size={13} aria-hidden="true" /> {tb.Start_Time} – {tb.End_Time} ({tb.Duration_Hours}h)
                      </span>
                      <span>
                        <Users size={13} aria-hidden="true" /> {tb.Booked_Places} place(s)
                      </span>
                    </p>
                    {tb.Equipment_Bookings?.length > 0 && (
                      <p className={styles.itemSub}>
                        Equipment:{' '}
                        {tb.Equipment_Bookings.map(
                          (eq) => `${eq.Name} ×${eq.Booked_Quantity}`
                        ).join(', ')}
                      </p>
                    )}
                  </div>

                  <div className={styles.itemActions}>
                    <strong className={styles.price}>
                      ${Number(tb.Total_Price || 0).toFixed(2)}
                    </strong>
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() => {
                        const params = new URLSearchParams({
                          hub: tb.Hub_ID || '',
                          listing: tb.Listing_ID || '',
                        });
                        navigate(`/hobby-hub/rooms?${params.toString()}`);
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
