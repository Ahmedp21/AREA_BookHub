import { BookOpen, CreditCard, Trash2 } from 'lucide-react';
import { useArea } from '../../context/AreaContext';
import { Link } from '../../context/RouterContext';
import StatusBadge from './StatusBadge';
import styles from './OrderItem.module.css';

function getInitials(title) {
  return (title || 'AR')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

/**
 * Displays an ERD Order (`Purchase` with Order_Items or `Rent_Payment`), its
 * Transaction receipt, guarded "Open soft copy" link for paid digital items,
 * and deferred-commit Cancel with Undo for unpaid/unshipped orders.
 */
export default function OrderItem({ item, onCancelOrder, compact = false }) {
  const { scheduleUndoableAction, isPendingRemoval } = useArea();
  const orderId = item.orderId || item.id;
  const cancelling = isPendingRemoval(`order:${orderId}`);

  const canCancel =
    typeof item.canCancel === 'boolean'
      ? item.canCancel
      : item.kind === 'Purchase' &&
        (item.status === 'Pending Payment' || item.status === 'Processing');

  const digitalItems = (item.items || []).filter(
    (oi) => oi.digitalOrPhysical !== 'Physical' && oi.listingId
  );

  const isPaid =
    Boolean(item.transaction) &&
    item.status !== 'Cancelled' &&
    item.canOpenSoftCopy !== false;

  return (
    <article
      className={`${styles.item} ${compact ? styles.compact : ''}`}
      style={cancelling ? { opacity: 0.62, borderStyle: 'dashed' } : undefined}
    >
      <div
        className={styles.cover}
        style={{
          background: item.coverTone || 'var(--area-sage-dark)',
          color: item.coverAccent || 'var(--area-text-inverse)',
        }}
        aria-hidden="true"
      >
        <span className={styles.coverSpine} />
        <span className={styles.coverMonogram}>{getInitials(item.title)}</span>
      </div>

      <div className={styles.body}>
        <div className={styles.topLine}>
          <div>
            <h3 className={styles.title}>{item.title}</h3>
            <p className={styles.author}>
              {item.author} · {item.kind === 'Rent_Payment' ? 'Rent Transaction Receipt' : `${item.itemCount || item.items?.length || 1} Order_Item(s)`}
            </p>
          </div>
          <StatusBadge status={cancelling ? 'cancelling...' : item.status} />
        </div>

        <div className={styles.dateRow}>
          <span>Order_ID: {orderId}</span>
          {item.orderedDate && <span>Date: {item.orderedDate}</span>}
          {item.transaction ? (
            <span>
              <CreditCard size={12} aria-hidden="true" /> {item.transaction.paymentMethod} ·{' '}
              {String(item.transaction.datetime).slice(0, 10)}
            </span>
          ) : (
            <span>No Transaction recorded (Unpaid)</span>
          )}
        </div>

        {item.rentListingId && (
          <p className={styles.author}>
            Linked Rent: {item.rentListingId} ({item.rentStartDate} → {item.rentEndDate})
          </p>
        )}
      </div>

      <div className={styles.rightCol}>
        <span className={styles.price}>${Number(item.total || 0).toFixed(2)}</span>
        <div className={styles.actions}>
          {isPaid &&
            digitalItems.map((oi) => (
              <Link
                key={oi.orderItemId}
                to={`/read/${encodeURIComponent(oi.listingId)}`}
                className={styles.secondaryBtn}
              >
                <BookOpen size={13} aria-hidden="true" />
                <span>Open soft copy</span>
              </Link>
            ))}

          {canCancel && onCancelOrder && (
            <button
              type="button"
              disabled={cancelling}
              onClick={() =>
                scheduleUndoableAction({
                  key: `order:${orderId}`,
                  label: `Order ${orderId} cancelled`,
                  commit: () => onCancelOrder(orderId),
                })
              }
              className={styles.trackBtn}
            >
              <Trash2 size={13} aria-hidden="true" />
              <span>{cancelling ? 'Cancelling…' : 'Cancel Order'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
