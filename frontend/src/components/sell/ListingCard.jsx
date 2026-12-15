import { Edit3, PauseCircle, PlayCircle, Trash2 } from 'lucide-react';
import StatusBadge from '../account/StatusBadge';
import styles from './ListingCard.module.css';

function getInitials(title) {
  return (title || 'BK')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

/**
 * Seller Listed_Book card for /account/sales with ERD-aligned actions:
 * Edit, Toggle Status (Available <-> Paused), and deferred-commit Remove with Undo.
 */
export default function ListingCard({
  listing,
  pendingRemoval = false,
  onEdit,
  onToggleStatus,
  onRemove,
}) {
  return (
    <article
      className={styles.card}
      style={pendingRemoval ? { opacity: 0.62, borderStyle: 'dashed' } : undefined}
    >
      <div className={styles.topRow}>
        <div
          className={styles.coverFallback}
          style={{
            background: listing.coverTone || 'var(--area-sage-dark)',
            color: listing.coverAccent || 'var(--area-text-inverse)',
          }}
          aria-hidden="true"
        >
          <span className={styles.spine} />
          <span>{getInitials(listing.title)}</span>
        </div>

        <div className={styles.main}>
          <div className={styles.titleLine}>
            <div>
              <h3 className={styles.title}>{listing.title}</h3>
              <p className={styles.author}>
                {listing.author} · {listing.digitalOrPhysical} · {listing.categoryName}
              </p>
            </div>
            <StatusBadge status={pendingRemoval ? 'cancelling...' : listing.status} />
          </div>

          <div className={styles.metaRow}>
            <span>Listing_ID: {listing.listingId}</span>
            <span>Qty: {listing.quantity}</span>
            <span>Price: ${Number(listing.price || 0).toFixed(2)}</span>
            <span>
              {listing.rentCapability
                ? `Rent: $${Number(listing.rentPricePerWeek || 0).toFixed(2)}/wk`
                : 'Purchase only'}
            </span>
          </div>

          {listing.description && (
            <p className={styles.author} style={{ marginTop: 4 }}>
              {listing.description}
            </p>
          )}
        </div>
      </div>

      <div className={styles.actionsBar}>
        <button
          type="button"
          disabled={pendingRemoval}
          onClick={() => onEdit?.(listing.listingId)}
          className={styles.actionBtn}
        >
          <Edit3 size={14} aria-hidden="true" />
          <span>Edit</span>
        </button>

        <button
          type="button"
          disabled={pendingRemoval || Number(listing.quantity) === 0}
          onClick={() => onToggleStatus?.(listing)}
          className={styles.actionBtn}
        >
          {listing.status === 'Available' ? (
            <>
              <PauseCircle size={14} aria-hidden="true" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <PlayCircle size={14} aria-hidden="true" />
              <span>Activate</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={pendingRemoval}
          onClick={() => onRemove?.(listing)}
          className={styles.cancelBtn}
        >
          <Trash2 size={14} aria-hidden="true" />
          <span>{pendingRemoval ? 'Removing…' : 'Remove'}</span>
        </button>
      </div>
    </article>
  );
}
