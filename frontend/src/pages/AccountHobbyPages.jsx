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
import { useHobby } from '../context/HobbyContext';
import styles from './AccountHobbyPages.module.css';

/** Hobby Rooms tab content inside /account/bookings. */
export function HobbyRoomsBookingsTab({
  bookings: bookingsOverride,
  loading: loadingOverride,
  error: errorOverride,
  onRetry,
}) {
  const {
    tableBookings,
    loading,
    error,
    refreshHobbyHub,
  } = useHobby();
  const currentBookings = bookingsOverride ?? tableBookings;
  const currentLoading = loadingOverride ?? loading;
  const currentError = errorOverride ?? error;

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
          ) : currentBookings.length === 0 ? (
            <EmptyState
              icon={LayoutGrid}
              title="No hobby room bookings yet"
              description="Reserve an easel studio, craft room, or community maker hall by the hour."
              actionLabel="Reserve a Hobby Room"
              actionTo="/hobby-hub"
            />
          ) : (
            <div className={styles.listStack}>
              {currentBookings.map((tb) => (
                <article
                  key={tb.bookingId}
                  className={styles.itemCard}
                >
                  <div className={styles.itemMain}>
                    <div className={styles.badges}>
                      <span className={styles.catPill}>
                        {tb.status || 'Confirmed'}
                      </span>
                      <span className={styles.refPill}>{tb.bookingId}</span>
                      {tb.listingId && (
                        <span className={styles.refPill}>Listing {tb.listingId}</span>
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
                      disabled
                      title="Not available yet"
                      className={styles.secondaryBtn}
                    >
                      <RefreshCw size={14} aria-hidden="true" />
                      <span>Reschedule</span>
                    </button>
                    <button
                      type="button"
                      disabled
                      title="Not available yet"
                      className={styles.dangerBtn}
                    >
                      Cancel
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  );
}
