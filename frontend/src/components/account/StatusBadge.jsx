import styles from './StatusBadge.module.css';

const TONE_MAP = {
  confirmed: 'confirmed',
  active: 'confirmed',
  'active rent': 'confirmed',
  delivered: 'confirmed',
  returned: 'confirmed',
  accepted: 'confirmed',
  paid: 'confirmed',
  completed: 'confirmed',
  published: 'confirmed',
  available: 'confirmed',
  pending: 'pending',
  'pending start': 'pending',
  'pending payment': 'pending',
  paused: 'pending',
  processing: 'pending',
  'in transit': 'pending',
  'due soon': 'pending',
  submitted: 'pending',
  'under review': 'pending',
  'in review': 'pending',
  'pending review': 'pending',
  'almost full': 'pending',
  open: 'info',
  resolved: 'confirmed',
  cancelled: 'danger',
  'cancelling...': 'danger',
  expired: 'danger',
  overdue: 'danger',
  'out of stock': 'danger',
  suspended: 'danger',
  rejected: 'danger',
  declined: 'danger',
  full: 'danger',
  'sold out': 'danger',
  reserved: 'info',
  'ready for pickup': 'info',
  borrowed: 'info',
  'offer ready': 'info',
  shipped: 'info',
  received: 'info',
  'shipped/received': 'info',
  waitlisted: 'info',
  online: 'info',
  new: 'info',
  info: 'info',
};

/**
 * Semantic status pill harmonizing with AREA light and dark themes.
 */
export default function StatusBadge({ status, tone }) {
  const normalized = (tone || TONE_MAP[(status || '').toLowerCase()] || 'info');
  return (
    <span className={`${styles.badge} ${styles[normalized] || styles.info}`}>
      <span className={styles.dot} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
