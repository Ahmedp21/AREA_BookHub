import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarClock,
  ExternalLink,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';
import {
  getPublicListingById,
  resolveProtectedSoftCopy,
} from '../services/bookCatalogService';
import { clientService } from '../services/clientService';
import { getTodayIso } from '../utils/clock';
import styles from './ReaderPage.module.css';

/**
 * Guarded Soft-Copy Reader Route: `/read/:listingId` (Part B #3).
 *
 * - Never reads a URL from DOM or query params; resolves Book.URL solely inside
 *   `resolveProtectedSoftCopy` after verifying completed purchase Transaction
 *   or active paid Rent (`Start_Date <= today <= End_Date`).
 * - Auto-closes reader content on next interval tick, window focus, or mocked clock update
 *   if the rental period expires.
 */
export default function ReaderPage({ listingId }) {
  const { user, isAuthenticated, orders, rentals, checkRenewalEligibility, renewRent } =
    useAuth();
  const { notify } = useArea();
  const { navigate } = useRouter();

  const [todayIso, setTodayIso] = useState(() => getTodayIso());
  const [fontSize, setFontSize] = useState('md');
  const [sessionRevokedMsg, setSessionRevokedMsg] = useState('');
  const [renewOpen, setRenewOpen] = useState(false);
  const [renewWeeks, setRenewWeeks] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('Card •• 4242');
  const [renewBusy, setRenewBusy] = useState(false);
  const [renewError, setRenewError] = useState('');
  const [apiSoftCopy, setApiSoftCopy] = useState({
    loading: false,
    error: '',
    access: null,
  });

  // Auto-check access periodically (every 3s), on window focus, and on mocked clock change
  useEffect(() => {
    const syncClock = () => {
      const next = getTodayIso();
      setTodayIso((prev) => (prev !== next ? next : prev));
    };
    window.addEventListener('focus', syncClock);
    window.addEventListener('area:clock-changed', syncClock);
    const timer = setInterval(syncClock, 3000);
    return () => {
      window.removeEventListener('focus', syncClock);
      window.removeEventListener('area:clock-changed', syncClock);
      clearInterval(timer);
    };
  }, []);

  const access = useMemo(
    () =>
      resolveProtectedSoftCopy({
        listingId,
        clientEmail: user?.email,
        orders,
        rentals,
        todayIso,
      }),
    [listingId, user?.email, orders, rentals, todayIso]
  );

  useEffect(() => {
    const apiRent =
      access.allowed && access.activeRent?.source === 'api'
        ? access.activeRent
        : null;
    if (!apiRent) {
      setApiSoftCopy({ loading: false, error: '', access: null });
      return undefined;
    }
    let active = true;
    setApiSoftCopy({ loading: true, error: '', access: null });
    clientService
      .getSoftCopyAccess(apiRent.rentId)
      .then((data) => {
        if (active) setApiSoftCopy({ loading: false, error: '', access: data });
      })
      .catch((err) => {
        if (active) {
          setApiSoftCopy({
            loading: false,
            error:
              err.message ||
              'Unable to verify soft-copy access with the BookHub API.',
            access: null,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [access]);

  useEffect(() => {
    if (!access.allowed && access.reason === 'expired') {
      setSessionRevokedMsg(
        `Access closed: rental due date (${access.expiredRent?.endDate || ''}) has been reached.`
      );
    } else if (access.allowed) {
      setSessionRevokedMsg('');
    }
  }, [access]);

  const listingMeta = useMemo(() => getPublicListingById(listingId), [listingId]);

  // The digital text URL shown to the reader. Purchases keep a permanent URL;
  // active rentals expose one only for the rental window. API-backed rentals
  // surface the real Book.URL from the verified soft-copy endpoint, so we never
  // fall back to the placeholder reader link when the API has none.
  const softCopyUrl = useMemo(() => {
    if (access.accessType === 'rented' && access.activeRent?.source === 'api') {
      return apiSoftCopy.access?.softCopyUrl || '';
    }
    return access.url || '';
  }, [access, apiSoftCopy]);

  const targetRentKey =
    access.activeRent?.rentKey || access.expiredRent?.rentKey || '';
  const renewalCheck = useMemo(() => {
    if (!targetRentKey) return null;
    return checkRenewalEligibility(targetRentKey, renewWeeks);
  }, [targetRentKey, renewWeeks, checkRenewalEligibility, todayIso]);

  const handleConfirmRenew = async (e) => {
    e.preventDefault();
    if (!targetRentKey) return;
    setRenewBusy(true);
    setRenewError('');
    try {
      const res = await renewRent(targetRentKey, {
        weeks: renewWeeks,
        paymentMethod,
      });
      setRenewOpen(false);
      notify(
        res.newOrder
          ? `Renewed! New Rent ${res.newRent.startDate} – ${res.newRent.endDate} & Transaction ${res.newOrder.orderId} recorded.`
          : `Renewed! Rental period extended to ${res.newRent.endDate}.`
      );
    } catch (err) {
      setRenewError(err.message || 'Unable to renew this rental.');
    } finally {
      setRenewBusy(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className={styles.page}>
        <section className={styles.lockedCard} role="alert">
          <Lock size={30} className={styles.lockedIcon} aria-hidden="true" />
          <h1 className={styles.title}>Sign in required for soft-copy access</h1>
          <p className={styles.desc}>
            Digital copies are protected behind your AREA Account and active rental or purchase Transaction.
          </p>
          <div className={styles.actions}>
            <Link
              to={`/auth?mode=signin&redirect=${encodeURIComponent(`/read/${listingId}`)}`}
              className={styles.primaryBtn}
            >
              Sign In
            </Link>
            <Link to="/books" className={styles.secondaryBtn}>
              Back to Books
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const apiSoftCopyBlocked =
    access.allowed &&
    access.activeRent?.source === 'api' &&
    Boolean(apiSoftCopy.error);

  if (!access.allowed || apiSoftCopyBlocked) {
    const isExpired = !apiSoftCopyBlocked && access.reason === 'expired';
    return (
      <div className={styles.page}>
        <section className={styles.lockedCard} role="alert" aria-live="assertive">
          <div className={styles.badgeRow}>
            <span className={styles.expiredBadge}>
              <AlertTriangle size={14} aria-hidden="true" />
              <span>{isExpired ? 'Access expired' : 'Access locked'}</span>
            </span>
          </div>

          <h1 className={styles.title}>
            {isExpired
              ? `Access expired — ${access.book?.title || 'Soft Copy'}`
              : 'Soft-copy access requires purchase or active rental'}
          </h1>

          <p className={styles.desc}>
            {apiSoftCopyBlocked
              ? apiSoftCopy.error
              : sessionRevokedMsg || access.message}
          </p>

          <div className={styles.metaStrip}>
            <span>Listing_ID: {listingId}</span>
            <span>Today (Clock): {todayIso}</span>
            {access.expiredRent?.endDate && (
              <span>Due / End_Date: {access.expiredRent.endDate}</span>
            )}
          </div>

          <div className={styles.actions}>
            {isExpired && (
              <button
                type="button"
                onClick={() => {
                  setRenewError('');
                  setRenewOpen(true);
                }}
                className={styles.primaryBtn}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Renew / Borrow Again</span>
              </button>
            )}
            <Link
              to={`/books?tab=borrow&search=${encodeURIComponent(access.book?.title || '')}`}
              className={isExpired ? styles.secondaryBtn : styles.primaryBtn}
            >
              Borrow a Copy
            </Link>
            <Link to="/account/orders" className={styles.secondaryBtn}>
              Orders &amp; Lendings
            </Link>
          </div>
        </section>

        {renewOpen && (
          <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label="Renew soft copy">
            <div className={styles.modalCard}>
              <h2 className={styles.modalTitle}>
                {renewalCheck?.reason === 'expired'
                  ? 'Rental Already Expired'
                  : 'Renew Soft-Copy Access'}
              </h2>
              {renewalCheck && !renewalCheck.eligible ? (
                <div className={styles.blockedBox}>
                  <p>{renewalCheck.message}</p>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      onClick={() => {
                        setRenewOpen(false);
                        navigate(
                          `/books?tab=borrow&search=${encodeURIComponent(access.book?.title || '')}`
                        );
                      }}
                      className={styles.primaryBtn}
                    >
                      Start Fresh Borrow
                    </button>
                    <button
                      type="button"
                      onClick={() => setRenewOpen(false)}
                      className={styles.secondaryBtn}
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirmRenew} className={styles.renewForm}>
                  <p className={styles.desc}>
                    {renewalCheck?.extendsExistingRent ? (
                      <>
                        Extends this rental by 1 week:{' '}
                        <strong>{renewalCheck?.newStartDate}</strong> →{' '}
                        <strong>{renewalCheck?.newEndDate}</strong>
                      </>
                    ) : (
                      <>
                        New rental period starts cleanly from previous End_Date:{' '}
                        <strong>{renewalCheck?.newStartDate}</strong> →{' '}
                        <strong>{renewalCheck?.newEndDate}</strong>
                      </>
                    )}
                  </p>

                  {!renewalCheck?.singleWeekOnly && (
                    <>
                      <label className={styles.field}>
                        <span>Extra duration (weeks)</span>
                        <select
                          value={renewWeeks}
                          onChange={(e) => setRenewWeeks(Number(e.target.value))}
                        >
                          <option value={1}>1 week (${Number(renewalCheck?.weeklyPrice || 4).toFixed(2)})</option>
                          <option value={2}>2 weeks (${Number((renewalCheck?.weeklyPrice || 4) * 2).toFixed(2)})</option>
                          <option value={3}>3 weeks (${Number((renewalCheck?.weeklyPrice || 4) * 3).toFixed(2)})</option>
                        </select>
                      </label>
                      <label className={styles.field}>
                        <span>Payment Method</span>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                        >
                          <option value="Card •• 4242">Card •• 4242</option>
                          <option value="AREA Desk Cash">AREA Desk Cash</option>
                        </select>
                      </label>
                    </>
                  )}

                  <p className={styles.totalLine}>
                    Total: <strong>${Number(renewalCheck?.totalPrice || 0).toFixed(2)}</strong>
                  </p>

                  {renewError && <p className={styles.errorText}>{renewError}</p>}

                  <div className={styles.actions}>
                    <button
                      type="button"
                      onClick={() => setRenewOpen(false)}
                      className={styles.secondaryBtn}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={renewBusy}
                      className={styles.primaryBtn}
                    >
                      {renewBusy ? 'Processing…' : 'Confirm & Pay Renewal'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <Link to="/account/orders" className={styles.backLink}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Orders &amp; Lendings</span>
        </Link>

        <div className={styles.topControls}>
          <span className={styles.verifiedPill}>
            <ShieldCheck size={14} aria-hidden="true" />
            <span>
              {access.accessType === 'purchased'
                ? 'Purchased Soft Copy · Permanent Access'
                : `Active Rent until ${access.activeRent?.endDate}`}
            </span>
          </span>

          {['sm', 'md', 'lg'].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setFontSize(sz)}
              className={`${styles.sizeBtn} ${fontSize === sz ? styles.sizeBtnActive : ''}`}
            >
              {sz.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <article className={styles.readerCard}>
        <header className={styles.readerHead}>
          <p className={styles.kicker}>
            <BookOpen size={14} aria-hidden="true" />
            <span>Protected AREA Reader · Listing {listingId}</span>
          </p>
          <h1 className={styles.title}>{access.book?.title}</h1>
          <p className={styles.author}>{access.book?.author}</p>
          <p className={styles.resolvedTag}>
            Verified Resource Session · Active Date {todayIso}
            {access.activeRent?.endDate ? ` · Due ${access.activeRent.endDate}` : ''}
          </p>
        </header>

        <div
          className={`${styles.readerBody} ${
            fontSize === 'sm'
              ? styles.textSm
              : fontSize === 'lg'
                ? styles.textLg
                : styles.textMd
          }`}
        >
          {(access.chapters || []).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        {softCopyUrl && (
          <div className={styles.softCopyBox}>
            <span className={styles.softCopyLabel}>
              <ExternalLink size={14} aria-hidden="true" />
              <span>
                {access.accessType === 'purchased'
                  ? 'Digital text URL · Permanent access'
                  : `Digital text URL · Unavailable after ${access.activeRent?.endDate}`}
              </span>
            </span>
            <a
              href={softCopyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.softCopyUrl}
            >
              {softCopyUrl}
            </a>
          </div>
        )}

        {access.accessType === 'rented' && (
          <footer className={styles.readerFooter}>
            <p className={styles.footerNote}>
              <CalendarClock size={15} aria-hidden="true" />
              <span>
                Your soft-copy session automatically closes after{' '}
                <strong>{access.activeRent?.endDate}</strong>.
              </span>
            </p>
            <button
              type="button"
              onClick={() => {
                setRenewError('');
                setRenewOpen(true);
              }}
              className={styles.primaryBtn}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>Renew Rental</span>
            </button>
          </footer>
        )}
      </article>

      {renewOpen && (
        <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label="Renew soft copy rental">
          <div className={styles.modalCard}>
            <h2 className={styles.modalTitle}>Renew {access.book?.title}</h2>
            {renewalCheck && !renewalCheck.eligible ? (
              <div className={styles.blockedBox}>
                <p>{renewalCheck.message}</p>
                <div className={styles.actions}>
                  <button
                    type="button"
                    onClick={() => setRenewOpen(false)}
                    className={styles.secondaryBtn}
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmRenew} className={styles.renewForm}>
                <p className={styles.desc}>
                  {renewalCheck?.extendsExistingRent ? (
                    <>
                      Extends this rental by 1 week:{' '}
                      <strong>{renewalCheck?.newStartDate}</strong> →{' '}
                      <strong>{renewalCheck?.newEndDate}</strong>
                    </>
                  ) : (
                    <>
                      New rental period starts cleanly from previous End_Date:{' '}
                      <strong>{renewalCheck?.newStartDate}</strong> →{' '}
                      <strong>{renewalCheck?.newEndDate}</strong>
                    </>
                  )}
                </p>

                {!renewalCheck?.singleWeekOnly && (
                  <>
                    <label className={styles.field}>
                      <span>Extra duration (weeks)</span>
                      <select
                        value={renewWeeks}
                        onChange={(e) => setRenewWeeks(Number(e.target.value))}
                      >
                        <option value={1}>1 week (${Number(renewalCheck?.weeklyPrice || 4).toFixed(2)})</option>
                        <option value={2}>2 weeks (${Number((renewalCheck?.weeklyPrice || 4) * 2).toFixed(2)})</option>
                        <option value={3}>3 weeks (${Number((renewalCheck?.weeklyPrice || 4) * 3).toFixed(2)})</option>
                      </select>
                    </label>

                    <label className={styles.field}>
                      <span>Payment Method</span>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <option value="Card •• 4242">Card •• 4242</option>
                        <option value="AREA Desk Cash">AREA Desk Cash</option>
                      </select>
                    </label>
                  </>
                )}

                <p className={styles.totalLine}>
                  Total: <strong>${Number(renewalCheck?.totalPrice || 0).toFixed(2)}</strong>
                </p>

                {renewError && <p className={styles.errorText}>{renewError}</p>}

                <div className={styles.actions}>
                  <button
                    type="button"
                    onClick={() => setRenewOpen(false)}
                    className={styles.secondaryBtn}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={renewBusy}
                    className={styles.primaryBtn}
                  >
                    {renewBusy ? 'Processing…' : 'Confirm & Pay Renewal'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
