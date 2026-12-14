import styles from './HobbyHubLayout.module.css';

/**
 * Shared container shell for all /hobby-hub/* routes.
 */
export default function HobbyHubLayout({ children }) {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Hobby Hubs &amp; Creative Rooms</h1>
        <p className={styles.subtitle}>
          Explore local hobby hubs, browse available studio rooms, and reserve
          creative spaces with shared equipment.
        </p>
      </header>
      {children}
    </div>
  );
}
