import { useCallback, useEffect, useState } from 'react';
import { Clock, LampDesk, MapPin, Phone, Users } from 'lucide-react';
import BookingModal from '../components/BookingModal';
import { AccountErrorState, AccountSkeleton } from '../components/account/AccountSkeleton';
import { getReadingSpaces } from '../data/catalog';
import { readingSpacesService } from '../services/readingSpacesService';
import styles from './ReadingSpacesPage.module.css';

export default function ReadingSpacesPage() {
  const [bookingTarget, setBookingTarget] = useState(null);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSpaces = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setSpaces(await readingSpacesService.getSpaces(getReadingSpaces()));
    } catch (err) {
      setError(err.message || 'Unable to load Reading Spaces.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const sync = () => loadSpaces();
    window.addEventListener('area:venues-updated', sync);
    window.addEventListener('storage', sync);
    loadSpaces();
    return () => {
      window.removeEventListener('area:venues-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, [loadSpaces]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const locationId = params.get('location');
    if (!params.get('reschedule') || !locationId || !spaces.length) return;
    setBookingTarget(
      spaces.find(
        (space) =>
          String(space.id) === locationId || String(space.legacyId || '') === locationId
      ) || null
    );
  }, [spaces]);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Reading Spaces</h1>
        <p className={styles.subtitle}>
          Choose a neighborhood library or reading hub below. Opening hours,
          seating capacity, and hourly rates vary by location.
        </p>
      </div>

      {error && <AccountErrorState message={error} onRetry={loadSpaces} />}
      {loading && !spaces.length ? (
        <AccountSkeleton rows={3} />
      ) : (
        <div className={styles.grid}>
          {spaces.map((space) => (
            <article key={space.id} className={styles.card}>
              <div>
              {/* Architectural Header Visual */}
              <div
                className={styles.cardBanner}
                style={{
                  background: `linear-gradient(135deg, ${space.accentColor} 0%, #3B2418 100%)`,
                }}
              >
                <div className={styles.bannerTop}>
                  <span className={styles.districtBadge}>{space.district}</span>
                  <LampDesk size={20} className={styles.bannerIcon} aria-hidden="true" />
                </div>
                <div className={styles.bannerBottom}>
                  <h2 className={styles.cardTitle}>{space.name}</h2>
                  <p className={styles.bannerPrice}>
                    From ${space.hourlyPrice}/hr <span>per reader</span>
                  </p>
                </div>
              </div>

              <div className={styles.metaList}>
                <p className={styles.metaItem}>
                  <MapPin size={16} className={styles.metaIcon} />
                  <span>{space.address}</span>
                </p>
                <p className={styles.metaItem}>
                  <Clock size={16} className={styles.metaIcon} />
                  <span>{space.openingHours}</span>
                </p>
                {space.phone && (
                  <p className={styles.metaItem}>
                    <Phone size={16} className={styles.metaIcon} />
                    <span>{space.phone}</span>
                  </p>
                )}
                <p className={styles.metaItem}>
                  <Users size={16} className={styles.metaIcon} />
                  <span>Up to {space.capacity} readers</span>
                </p>
              </div>

              <div className={styles.amenities}>
                {space.amenities.map((amenity) => (
                  <span key={amenity} className={styles.amenityTag}>
                    {amenity}
                  </span>
                ))}
              </div>
              </div>

              <div className={styles.cardFooter}>
              <button
                type="button"
                onClick={() => setBookingTarget(space)}
                className={styles.bookBtn}
              >
                Book
              </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <BookingModal
        location={bookingTarget}
        onClose={() => setBookingTarget(null)}
      />
    </div>
  );
}
