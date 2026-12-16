import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CreditCard,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { Link, useRouter } from '../../context/RouterContext';
import { daysBetween } from '../../utils/clock';
import StatusBadge from './StatusBadge';
import styles from './OrderItem.module.css';

function getInitials(title) {
  return (title || 'RN')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

/**
 * Displays a single ERD Rent record (composite key Client + Listed_Book + Start_Date),
 * linked Order/Transaction receipt, "Open soft copy" guarded link, Renew modal,
 * and deferred-commit Cancel Undo if the Rent has not yet started.
 */
export default function RentCard({ rent, compact = false }) {
  const { todayIso, checkRenewalEligibility, renewRent, cancelPendingRent } = useAuth();
  const { notify, scheduleUndoableAction, isPendingRemoval } = useArea();
  const { navigate } = useRouter();

  const [renewOpen, setRenewOpen] = useState(false);
  const [weeks, setWeeks] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('Card •• 4242');
  const [busy, setBusy] = useState(false);
  const [renewError, setRenewError] = useState('');

  const cancelling = isPendingRemoval(`rent:${rent.rentKey}`);
  const apiStatus = rent.source === 'api' ? rent.displayStatus || rent.status : '';
  const isCancelled = apiStatus === 'Cancelled' || rent.status === 'Cancelled';
  const isPendingStart = apiStatus
    ? apiStatus === 'Pending Start'
    : todayIso < String(rent.startDate).slice(0, 10);
  const daysLeft = daysBetween(todayIso, rent.endDate);
  const isExpired = apiStatus
    ? apiStatus === 'Expired'
    : daysLeft < 0 || todayIso > String(rent.endDate).slice(0, 10);
  const isDueSoon = apiStatus
    ? apiStatus === 'Due Soon'
    : !isExpired && daysLeft <= 2 && !isPendingStart;
  const isDigital = rent.digitalOrPhysical !== 'Physical';
  const canOpenSoftCopy =
    rent.source === 'api'
      ? Boolean(rent.canOpenSoftCopy)
      : isDigital && !isExpired && !isPendingStart && !isCancelled;
  const canCancelRent =
    rent.source === 'api' ? Boolean(rent.canCancel) && !isCancelled : isPendingStart;
  const canRenewRent =
    rent.source === 'api' ? Boolean(rent.canRenew) && !isCancelled : !isPendingStart && !isCancelled;

  const statusText = cancelling
    ? 'cancelling...'
    : apiStatus
      ? apiStatus
      : isCancelled
        ? 'Cancelled'
        : isPendingStart
          ? 'Pending Start'
          : isExpired
            ? 'Expired'
            : isDueSoon
              ? 'Due Soon'
              : 'Active Rent';

  const eligibility = useMemo(() => {
    if (!renewOpen) return null;
    return checkRenewalEligibility(rent.rentKey, weeks);
  }, [renewOpen, rent.rentKey, weeks, checkRenewalEligibility]);

  const handleConfirmRenew = async (e) => {
    e.preventDefault();
    setBusy(true);
    setRenewError('');
    try {
      const res = await renewRent(rent.rentKey, { weeks, paymentMethod });
      setRenewOpen(false);
      notify(
        res.newOrder
          ? `Renewed! New Rent (${res.newRent.startDate} → ${res.newRent.endDate}) & Order ${res.newOrder.orderId} created.`
          : `Renewed! Rental period extended to ${res.newRent.endDate}.`
      );
    } catch (err) {
      setRenewError(err.message || 'Renewal failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <article
        className={`${styles.item} ${isExpired ? styles.overdue : ''} ${
          compact ? styles.compact : ''
        }`}
        style={cancelling ? { opacity: 0.62, borderStyle: 'dashed' } : undefined}
      >
        <div
          className={styles.cover}
          style={{
            background: rent.coverTone || 'var(--area-sage-dark)',
            color: rent.coverAccent || 'var(--area-text-inverse)',
          }}
          aria-hidden="true"
        >
          <span className={styles.coverSpine} />
          <span className={styles.coverMonogram}>{getInitials(rent.title)}</span>
        </div>

        <div className={styles.body}>
          <div className={styles.topLine}>
            <div>
              <h3 className={styles.title}>
                {rent.title}
                {rent.isRenewal ? ' (Renewal Period)' : ''}
              </h3>
              <p className={styles.author}>
                {rent.author} · {rent.digitalOrPhysical} · {rent.providerName}
              </p>
            </div>
            <StatusBadge status={statusText} />
          </div>

          <div className={styles.dateRow}>
            <span>Listing: {rent.listingId}</span>
            <span>
              <Calendar size={12} aria-hidden="true" /> {rent.startDate} → {rent.endDate}
            </span>
            <span>Rate: ${Number(rent.weeklyPrice || 0).toFixed(2)}/wk</span>
            {rent.orderId && <span>Receipt Order: {rent.orderId}</span>}
            {rent.transaction && (
              <span>
                <CreditCard size={12} aria-hidden="true" /> {rent.transaction.paymentMethod} ·{' '}
                {String(rent.transaction.datetime).slice(0, 10)}
              </span>
            )}
          </div>

          {isDueSoon && (
            <p className={styles.overdueBanner} role="note">
              <AlertCircle size={14} aria-hidden="true" />
              <span>Due in {daysLeft} day(s) ({rent.endDate}). Renew before expiry.</span>
            </p>
          )}
          {isExpired && (
            <p className={styles.overdueBanner} role="note">
              <AlertCircle size={14} aria-hidden="true" />
              <span>
                {isDigital
                  ? `Access expired (${rent.endDate}) — soft-copy link closed.`
                  : `Due date (${rent.endDate}) reached — rental period ended.`}
              </span>
            </p>
          )}
        </div>

        <div className={styles.rightCol}>
          <span className={styles.price}>${Number(rent.totalPrice || 0).toFixed(2)}</span>
          <div className={styles.actions}>
            {canOpenSoftCopy && !cancelling && (
              <Link
                to={`/read/${encodeURIComponent(rent.listingId)}`}
                className={styles.secondaryBtn}
              >
                <BookOpen size={13} aria-hidden="true" />
                <span>Open soft copy</span>
              </Link>
            )}

            {canRenewRent && !cancelling && (
              <button
                type="button"
                onClick={() => {
                  if (!isExpired) {
                    navigate(
                      `/books?tab=borrow&search=${encodeURIComponent(rent.title)}&listing=${encodeURIComponent(rent.listingId)}`
                    );
                    return;
                  }
                  setRenewError('');
                  setWeeks(1);
                  setRenewOpen(true);
                }}
                className={styles.secondaryBtn}
              >
                <RotateCw size={13} aria-hidden="true" />
                <span>Renew</span>
              </button>
            )}

            {canCancelRent && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() =>
                  scheduleUndoableAction({
                    key: `rent:${rent.rentKey}`,
                    label: `Pending rental "${rent.title}" cancelled`,
                    commit: () => cancelPendingRent(rent.rentKey),
                  })
                }
                className={styles.trackBtn}
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>{cancelling ? 'Cancelling…' : 'Cancel'}</span>
              </button>
            )}
          </div>
        </div>
      </article>

      {renewOpen && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label={`Renew ${rent.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setRenewOpen(false);
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <p className={styles.modalKicker}>
                  Renew Rent · Composite Key ({rent.listingId}, prev End {rent.endDate})
                </p>
                <h3 className={styles.modalTitle}>{rent.title}</h3>
              </div>
              <button
                type="button"
                className={styles.modalClose}
                aria-label="Close renewal dialog"
                onClick={() => setRenewOpen(false)}
              >
                ×
              </button>
            </div>

            {eligibility && !eligibility.eligible ? (
              <div className={styles.blockedNotice} role="alert">
                <p>{eligibility.message}</p>
                <div className={styles.actions} style={{ marginTop: 12 }}>
                  {eligibility.reason === 'expired' && (
                    <Link
                      to={`/books?tab=borrow&search=${encodeURIComponent(rent.title)}`}
                      className={styles.secondaryBtn}
                      onClick={() => setRenewOpen(false)}
                    >
                      Start Fresh Borrow
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => setRenewOpen(false)}
                    className={styles.trackBtn}
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmRenew} className={styles.renewForm}>
                <p className={styles.author}>
                  {eligibility?.extendsExistingRent ? (
                    <>
                      Extends this rental by <strong>1 week</strong> ({eligibility?.newStartDate} →{' '}
                      {eligibility?.newEndDate}) through the BookHub backend.
                    </>
                  ) : (
                    <>
                      Creates a <strong>new Rent row</strong> ({eligibility?.newStartDate} →{' '}
                      {eligibility?.newEndDate}) + <strong>new Order</strong> +{' '}
                      <strong>new Transaction</strong> without modifying previous rental history.
                    </>
                  )}
                </p>

                {eligibility?.singleWeekOnly ? (
                  <p className={styles.author}>
                    1 week — ${Number(eligibility?.totalPrice || 0).toFixed(2)}
                  </p>
                ) : (
                  <label className={styles.fieldLabel}>
                    <span>Extra Weeks (${Number(rent.weeklyPrice || 0).toFixed(2)}/week)</span>
                    <select
                      value={weeks}
                      onChange={(e) => setWeeks(Number(e.target.value))}
                    >
                      {[1, 2, 3, 4].map((w) => (
                        <option key={w} value={w}>
                          {w} week{w > 1 ? 's' : ''} — $
                          {(w * Number(rent.weeklyPrice || 0)).toFixed(2)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className={styles.fieldLabel}>
                  <span>Payment Method</span>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="Card •• 4242">Card •• 4242</option>
                    <option value="AREA Desk Cash">AREA Desk Cash</option>
                  </select>
                </label>

                <div className={styles.statusRow}>
                  <span>Renewal Total</span>
                  <strong>${Number(eligibility?.totalPrice || 0).toFixed(2)}</strong>
                </div>

                {renewError && (
                  <p style={{ color: 'var(--area-status-danger-text)', fontSize: '0.84rem' }}>
                    {renewError}
                  </p>
                )}

                <div className={styles.actions}>
                  <button
                    type="button"
                    onClick={() => setRenewOpen(false)}
                    className={styles.trackBtn}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className={styles.secondaryBtn}
                  >
                    {busy ? 'Processing…' : 'Confirm & Pay Renewal'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
