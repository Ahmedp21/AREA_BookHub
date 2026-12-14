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

  const cancelling = isPendingRemoval(`rent:${rent.Rent_Key}`);
  const isPendingStart = todayIso < String(rent.Start_Date).slice(0, 10);
  const daysLeft = daysBetween(todayIso, rent.End_Date);
  const isExpired = daysLeft < 0 || todayIso > String(rent.End_Date).slice(0, 10);
  const isDueSoon = !isExpired && daysLeft <= 2 && !isPendingStart;
  const isDigital = rent.Digital_or_Physical !== 'Physical';

  const statusText = cancelling
    ? 'cancelling...'
    : isPendingStart
      ? 'Pending Start'
      : isExpired
        ? 'Expired'
        : isDueSoon
          ? 'Due Soon'
          : 'Active Rent';

  const eligibility = useMemo(() => {
    if (!renewOpen) return null;
    return checkRenewalEligibility(rent.Rent_Key, weeks);
  }, [renewOpen, rent.Rent_Key, weeks, checkRenewalEligibility]);

  const handleConfirmRenew = async (e) => {
    e.preventDefault();
    setBusy(true);
    setRenewError('');
    try {
      const res = await renewRent(rent.Rent_Key, { weeks, paymentMethod });
      setRenewOpen(false);
      notify(
        `Renewed! New Rent (${res.newRent.Start_Date} → ${res.newRent.End_Date}) & Order ${res.newOrder.Order_ID} created.`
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
          <span className={styles.coverMonogram}>{getInitials(rent.Title)}</span>
        </div>

        <div className={styles.body}>
          <div className={styles.topLine}>
            <div>
              <h3 className={styles.title}>
                {rent.Title}
                {rent.Is_Renewal ? ' (Renewal Period)' : ''}
              </h3>
              <p className={styles.author}>
                {rent.Author} · {rent.Digital_or_Physical} · {rent.Provider_Name}
              </p>
            </div>
            <StatusBadge status={statusText} />
          </div>

          <div className={styles.dateRow}>
            <span>Listing: {rent.Listing_ID}</span>
            <span>
              <Calendar size={12} aria-hidden="true" /> {rent.Start_Date} → {rent.End_Date}
            </span>
            <span>Rate: ${Number(rent.Weekly_Price || 0).toFixed(2)}/wk</span>
            {rent.Order_ID && <span>Receipt Order: {rent.Order_ID}</span>}
            {rent.Transaction && (
              <span>
                <CreditCard size={12} aria-hidden="true" /> {rent.Transaction.Payment_Method} ·{' '}
                {String(rent.Transaction.Datetime).slice(0, 10)}
              </span>
            )}
          </div>

          {isDueSoon && (
            <p className={styles.overdueBanner} role="note">
              <AlertCircle size={14} aria-hidden="true" />
              <span>Due in {daysLeft} day(s) ({rent.End_Date}). Renew before expiry.</span>
            </p>
          )}
          {isExpired && (
            <p className={styles.overdueBanner} role="note">
              <AlertCircle size={14} aria-hidden="true" />
              <span>
                {isDigital
                  ? `Access expired (${rent.End_Date}) — soft-copy link closed.`
                  : `Due date (${rent.End_Date}) reached — rental period ended.`}
              </span>
            </p>
          )}
        </div>

        <div className={styles.rightCol}>
          <span className={styles.price}>${Number(rent.Total_Price || 0).toFixed(2)}</span>
          <div className={styles.actions}>
            {isDigital && !isExpired && !isPendingStart && !cancelling && (
              <Link
                to={`/read/${encodeURIComponent(rent.Listing_ID)}`}
                className={styles.secondaryBtn}
              >
                <BookOpen size={13} aria-hidden="true" />
                <span>Open soft copy</span>
              </Link>
            )}

            {!isPendingStart && !cancelling && (
              <button
                type="button"
                onClick={() => {
                  if (!isExpired) {
                    navigate(
                      `/books?tab=borrow&search=${encodeURIComponent(rent.Title)}&listing=${encodeURIComponent(rent.Listing_ID)}`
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

            {isPendingStart && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() =>
                  scheduleUndoableAction({
                    key: `rent:${rent.Rent_Key}`,
                    label: `Pending rental "${rent.Title}" cancelled`,
                    commit: () => cancelPendingRent(rent.Rent_Key),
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
          aria-label={`Renew ${rent.Title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget && !busy) setRenewOpen(false);
          }}
        >
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <div>
                <p className={styles.modalKicker}>
                  Renew Rent · Composite Key ({rent.Listing_ID}, prev End {rent.End_Date})
                </p>
                <h3 className={styles.modalTitle}>{rent.Title}</h3>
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
                      to={`/books?tab=borrow&search=${encodeURIComponent(rent.Title)}`}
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
                  Creates a <strong>new Rent row</strong> ({eligibility?.newStartDate} →{' '}
                  {eligibility?.newEndDate}) + <strong>new Order</strong> +{' '}
                  <strong>new Transaction</strong> without modifying previous rental history.
                </p>

                <label className={styles.fieldLabel}>
                  <span>Extra Weeks (${Number(rent.Weekly_Price || 0).toFixed(2)}/week)</span>
                  <select
                    value={weeks}
                    onChange={(e) => setWeeks(Number(e.target.value))}
                  >
                    {[1, 2, 3, 4].map((w) => (
                      <option key={w} value={w}>
                        {w} week{w > 1 ? 's' : ''} — $
                        {(w * Number(rent.Weekly_Price || 0)).toFixed(2)}
                      </option>
                    ))}
                  </select>
                </label>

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
