import TableBookingForm from '../../components/hobby/TableBookingForm';
import HobbyHubLayout from './HobbyHubLayout';
import styles from './TablesSuppliesPage.module.css';

/**
 * /hobby-hub/tables — ERD-aligned Hobby Table & Available Equipment Booking page.
 * Supplies shelf removed per ERD alignment audit.
 */
export default function TablesSuppliesPage() {
  return (
    <HobbyHubLayout>
      <div className={styles.stack}>
        <header className={styles.header}>
          <h1 className={styles.title}>Reserve a Hobby Room &amp; Equipment</h1>
          <p className={styles.subtitle}>
            Choose an available Hobby Hub place first, pick an available studio Room there,
            then select your date, hours, places needed, and shared equipment.
          </p>
        </header>

        <TableBookingForm />
      </div>
    </HobbyHubLayout>
  );
}
