import { formatHour } from '../../data/catalog';
import styles from './AvailabilityGrid.module.css';

/**
 * Hourly availability slot grid with loading skeleton state.
 * Mirrors AREA Reading Spaces slot picking conventions.
 */
export default function AvailabilityGrid({
  allHours,
  bookedHours,
  startHour,
  duration,
  isClosedDay,
  closedMessage = 'This studio is closed on the selected weekday. Please choose another date.',
  loading,
  onSelectHour,
}) {
  if (loading) {
    return (
      <div className={styles.skeletonGrid} aria-busy="true" aria-label="Loading table availability">
        {Array.from({ length: 10 }, (_, idx) => (
          <div key={idx} className={styles.skeletonSlot} />
        ))}
      </div>
    );
  }

  if (isClosedDay) {
    return (
      <div className={styles.closedBox} role="status">
        {closedMessage}
      </div>
    );
  }

  return (
    <div className={styles.slotsGrid} role="group" aria-label="Hourly time slots">
      {allHours.map((hour) => {
        const isBooked = bookedHours.includes(hour);
        const isSelected =
          startHour !== null && hour >= startHour && hour < startHour + duration;

        return (
          <button
            key={hour}
            type="button"
            disabled={isBooked}
            aria-pressed={isSelected}
            onClick={() => onSelectHour(hour)}
            className={`${styles.slotBtn} ${isBooked ? styles.slotBooked : ''} ${
              isSelected ? styles.slotSelected : ''
            }`}
          >
            <span>{formatHour(hour)}</span>
            {isBooked && <span className={styles.slotTag}>Reserved</span>}
          </button>
        );
      })}
    </div>
  );
}
