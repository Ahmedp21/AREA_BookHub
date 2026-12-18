import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  Calendar,
  CalendarCheck,
  Clock,
  LayoutGrid,
  MapPin,
  MessageSquareWarning,
  Plus,
  Sparkles,
  Tag,
  Users,
  X,
} from 'lucide-react';
import AccountLayout from '../components/account/AccountLayout';
import {
  AccountErrorState,
  AccountSkeleton,
} from '../components/account/AccountSkeleton';
import AuthForm from '../components/account/AuthForm';
import BookingCard from '../components/account/BookingCard';
import EmptyState from '../components/account/EmptyState';
import OrderItem from '../components/account/OrderItem';
import ProfileForm from '../components/account/ProfileForm';
import ReaderCard from '../components/account/ReaderCard';
import RentCard from '../components/account/RentCard';
import { HobbyRoomsBookingsTab } from './AccountHobbyPages';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { useHobby } from '../context/HobbyContext';
import { Link, useRouter } from '../context/RouterContext';
import {
  canRoleAccessPath,
  getDashboardPathForRole,
  isAdminRole,
} from '../config/roles';
import { systemAdminService } from '../services/systemAdminService';
import { clientService } from '../services/clientService';
import {
  mapClientOverviewResponse,
  mapClientProfileResponse,
} from '../services/clientAdapters';
import { getBookingCancellationMessage } from '../utils/bookingCancellation';
import hobbyStyles from './AccountHobbyPages.module.css';
import secondaryStyles from './SecondaryPages.module.css';
import styles from './AccountPages.module.css';

const ORDER_TABS = [
  { id: 'rentals', label: 'Borrowed & Rentals' },
  { id: 'orders', label: 'Purchase & Payment Receipts' },
];

function sanitizeRedirect(raw) {
  if (!raw || typeof raw !== 'string') return '/account';
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/account';
  return raw;
}

/**
 * Guards private /account/* sub-routes; redirects signed-out visitors
 * to the navigation bar's /auth sign-in page and returns them afterward.
 */
export function ProtectedAccountRoute({ children }) {
  const { authReady, isAuthenticated, user } = useAuth();
  const { pathname, search, navigate } = useRouter();
  const isAdmin = isAdminRole(user);

  useEffect(() => {
    if (!authReady) return;
    if (!isAuthenticated) {
      const target = `${pathname}${search || ''}`;
      navigate(`/auth?mode=signin&redirect=${encodeURIComponent(target)}`, {
        replace: true,
      });
      return;
    }
    if (isAdmin) {
      navigate(getDashboardPathForRole(user), { replace: true });
    }
  }, [authReady, isAuthenticated, isAdmin, user, pathname, search, navigate]);

  if (!authReady) {
    return (
      <div className={styles.authPage}>
        <AccountSkeleton rows={3} />
      </div>
    );
  }

  if (!isAuthenticated || isAdmin) {
    return null;
  }

  return children;
}

/**
 * Sign-in / Sign-up page under /account/sign-in and /account/sign-up.
 */
export function AccountAuthPage({ initialMode = 'signin' }) {
  const { authReady, isAuthenticated, user } = useAuth();
  const { searchParams, navigate } = useRouter();
  const [mode, setMode] = useState(initialMode);

  const redirectParam = searchParams.get('redirect');
  const redirectTarget = sanitizeRedirect(redirectParam);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (authReady && isAuthenticated) {
      const fallback = getDashboardPathForRole(user);
      const target =
        redirectParam && canRoleAccessPath(user, redirectTarget)
          ? redirectTarget
          : fallback;
      navigate(target, { replace: true });
    }
  }, [authReady, isAuthenticated, user, redirectParam, redirectTarget, navigate]);

  const handleSwitchMode = (nextMode) => {
    setMode(nextMode);
    const suffix = redirectParam
      ? `?redirect=${encodeURIComponent(redirectParam)}`
      : '';
    navigate(
      `${nextMode === 'signup' ? '/account/sign-up' : '/account/sign-in'}${suffix}`,
      { replace: true }
    );
  };

  return (
    <div className={styles.authPage}>
      <AuthForm
        mode={mode}
        redirectNotice={
          redirectParam
            ? 'Sign in to continue to your requested account section.'
            : ''
        }
        onSwitchMode={handleSwitchMode}
        onSuccess={(account) => {
          const fallback = getDashboardPathForRole(account);
          const target =
            redirectParam && canRoleAccessPath(account, redirectTarget)
              ? redirectTarget
              : fallback;
          navigate(target, { replace: true });
        }}
      />
    </div>
  );
}

/**
 * Signed-out placeholder view matching the original /account layout.
 */
function SignedOutAccountView() {
  const { bookings, orders, cancelBooking, notify } = useArea();

  return (
    <div className={secondaryStyles.page}>
      <div className={secondaryStyles.accountTop}>
        <div>
          <h1 className={secondaryStyles.title}>Account</h1>
          <p className={secondaryStyles.subtitle}>
            Manage your reader&apos;s card, reading space reservations, and book orders.
          </p>
        </div>
        <div className={secondaryStyles.authLinks}>
          <Link
            to="/auth?mode=signin&redirect=/account"
            className={secondaryStyles.secondaryBtn}
          >
            Sign In
          </Link>
          <Link
            to="/auth?mode=signup&redirect=/account"
            className={secondaryStyles.primaryBtn}
          >
            Sign Up
          </Link>
        </div>
      </div>

      <div className={secondaryStyles.twoCol}>
        <section className={secondaryStyles.card}>
          <h2 className={secondaryStyles.sectionHeading}>
            <CalendarCheck size={18} />
            <span>Reading Space Bookings</span>
          </h2>
          {bookings.length === 0 ? (
            <p className={secondaryStyles.emptyText}>
              No reading space reservations yet.{' '}
              <Link to="/reading-spaces" className={secondaryStyles.inlineLink}>
                Book a space
              </Link>
              .
            </p>
          ) : (
            <div className={secondaryStyles.listStack}>
              {bookings.map((b) => (
                <div key={b.id} className={secondaryStyles.listItem}>
                  <div>
                    <p className={secondaryStyles.itemTitle}>
                      {b.locationName} · {b.spotName}
                    </p>
                    <p className={secondaryStyles.itemSub}>
                      {b.dateLabel} · {b.timeRange} · {b.seats} reader
                      {b.seats > 1 ? 's' : ''}
                    </p>
                    <span
                      className={`${secondaryStyles.statusTag} ${b.status === 'Cancelled' ? secondaryStyles.statusCancelled : ''
                        }`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <div className={secondaryStyles.cartRight}>
                    <span className={secondaryStyles.price}>
                      ${b.total.toFixed(2)}
                    </span>
                    {b.status !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() => {
                          const cancellationMessage = getBookingCancellationMessage(
                            b.dateStr,
                            b.startHour
                          );
                          if (cancellationMessage) {
                            notify(cancellationMessage, 'info');
                            return;
                          }
                          cancelBooking(b.id);
                          notify('Booking cancelled');
                        }}
                        className={secondaryStyles.cancelLink}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={secondaryStyles.card}>
          <h2 className={secondaryStyles.sectionHeading}>
            <BookOpen size={18} />
            <span>Book Orders &amp; Lendings</span>
          </h2>
          {orders.length === 0 ? (
            <p className={secondaryStyles.emptyText}>
              No book orders yet.{' '}
              <Link to="/books" className={secondaryStyles.inlineLink}>
                Explore Books
              </Link>
              .
            </p>
          ) : (
            <div className={secondaryStyles.listStack}>
              {orders.map((o) => (
                <div key={o.id} className={secondaryStyles.listItem}>
                  <div>
                    <p className={secondaryStyles.itemTitle}>{o.title}</p>
                    <p className={secondaryStyles.itemSub}>{o.detail}</p>
                    <span className={secondaryStyles.statusTag}>{o.status}</span>
                  </div>
                  <span className={secondaryStyles.price}>${o.total.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/**
 * Main /account route: renders Signed-Out view or Signed-In Overview Dashboard.
 */
export function AccountOverviewPage() {
  const {
    user,
    isAuthenticated,
    authReady,
    bookings,
    orders,
    rentals,
    expiryNotices,
    dismissExpiryNotice,
    sellerSummary,
    dashboardLoading,
    dashboardError,
    refreshDashboard,
    cancelBooking,
    cancelOrder,
    loadSampleActivity,
  } = useAuth();
  const { tableBookings } = useHobby();
  const { notify, scheduleUndoableAction } = useArea();
  const { navigate } = useRouter();
  const isAdmin = isAdminRole(user);
  const [orderTab, setOrderTab] = useState('rentals');
  const [clientOverview, setClientOverview] = useState(null);
  const [clientOverviewLoading, setClientOverviewLoading] = useState(false);
  const [clientOverviewError, setClientOverviewError] = useState('');
  const [bookingResponse, setBookingResponse] = useState(null);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState('');

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    setBookingsError('');
    try {
      setBookingResponse(await clientService.getMyBookings());
    } catch (error) {
      setBookingResponse(null);
      setBookingsError(error?.message || 'Unable to load your bookings.');
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  const cancelApiReadingBooking = useCallback(
    (bookingId) => {
      const target = (bookingResponse?.readingSpaces ?? bookings).find(
        (b) => b.id === bookingId
      );
      scheduleUndoableAction({
        key: `reading-booking:${bookingId}`,
        label: target?.locationName
          ? `Reading space booking "${target.locationName}" cancelled`
          : 'Reading space booking cancelled',
        commit: async () => {
          try {
            await clientService.cancelReadingSpaceBooking(bookingId);
            await loadBookings();
            window.dispatchEvent(new CustomEvent('area:bookings-updated'));
            notify(
              target?.locationName
                ? `Reading Space "${target.locationName}" deleted.`
                : 'Reading space booking cancelled.',
              'success'
            );
          } catch (err) {
            notify(
              err?.message || 'Unable to cancel this reading space booking.',
              'error'
            );
          }
        },
      });
    },
    [bookingResponse?.readingSpaces, bookings, loadBookings, notify, scheduleUndoableAction]
  );

  const rescheduleApiReadingBooking = useCallback(
    async (bookingId, payload) => {
      await clientService.rescheduleReadingSpaceBooking(bookingId, payload);
      notify('Reading space booking rescheduled.', 'success');
      await loadBookings();
      window.dispatchEvent(new CustomEvent('area:bookings-updated'));
    },
    [loadBookings, notify]
  );

  const loadClientOverview = useCallback(async () => {
    setClientOverviewLoading(true);
    setClientOverviewError('');
    try {
      const response = await clientService.getOverview();
      setClientOverview(mapClientOverviewResponse(response));
    } catch (err) {
      if (err.status === 404) {
        // Backend user has no Client profile row yet; keep the local account data as fallback.
        setClientOverview(null);
      } else {
        setClientOverviewError(err.message || 'Unable to load your Client overview.');
      }
    } finally {
      setClientOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && isAuthenticated && isAdmin) {
      navigate(getDashboardPathForRole(user), { replace: true });
    }
  }, [authReady, isAuthenticated, isAdmin, user, navigate]);

  useEffect(() => {
    if (authReady && isAuthenticated && !isAdmin) {
      loadClientOverview();
      loadBookings();
      const onBookingsUpdated = () => loadBookings();
      window.addEventListener('area:bookings-updated', onBookingsUpdated);
      return () => {
        window.removeEventListener('area:bookings-updated', onBookingsUpdated);
      };
    }
    setClientOverview(null);
    setClientOverviewError('');
    setBookingResponse(null);
    return undefined;
  }, [authReady, isAuthenticated, isAdmin, loadClientOverview, loadBookings]);

  const activeNotices = useMemo(
    () => expiryNotices.filter((n) => !n.dismissed),
    [expiryNotices]
  );

  const overviewUser = useMemo(() => {
    if (!clientOverview) return user;
    return {
      ...user,
      name: clientOverview.name || user?.name,
      accountStatus: clientOverview.status || user?.accountStatus,
      readerCard: {
        ...(user?.readerCard || {}),
        memberId:
          clientOverview.memberId ||
          user?.readerCard?.memberId ||
          (user?.id ? String(user.id) : ''),
        joinDate: clientOverview.registrationDate || user?.readerCard?.joinDate,
        status: clientOverview.status || user?.readerCard?.status,
      },
    };
  }, [clientOverview, user]);

  const openComplaintsCount = useMemo(() => {
    if (!user?.email) return 0;
    return systemAdminService
      .getUserComplaints(user.email)
      .filter((c) => c.status === 'Open' || c.status === 'In review').length;
  }, [user?.email]);

  if (!authReady) {
    return (
      <div className={styles.authPage}>
        <AccountSkeleton rows={3} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <SignedOutAccountView />;
  }

  if (isAdmin) {
    return (
      <div className={styles.authPage}>
        <AccountSkeleton rows={3} />
      </div>
    );
  }

  const apiReadingSpaces = bookingResponse?.readingSpaces ?? null;
  const readingSpaceBookings = apiReadingSpaces ?? bookings;
  const hobbyRoomBookingsFromApi = bookingResponse?.hobbyRooms ?? null;
  const hobbyRoomBookings = hobbyRoomBookingsFromApi ?? tableBookings;
  const hasNoActivity =
    !dashboardLoading &&
    !bookingsLoading &&
    readingSpaceBookings.length === 0 &&
    hobbyRoomBookings.length === 0 &&
    orders.length === 0 &&
    rentals.length === 0;
  const reservedRoomsCount =
    clientOverview?.reservedHobbyRoomsCount ?? hobbyRoomBookings.length;
  const activeListingsCount =
    clientOverview?.activeListingsCount ?? sellerSummary?.activeListings ?? 0;

  return (
    <AccountLayout
      title={`Welcome back, ${overviewUser?.name}`}
      subtitle="Manage your reader's card, quiet spaces, hobby tables, rentals, and orders."
      headerAction={
        <>
          {hasNoActivity && (
            <button
              type="button"
              onClick={async () => {
                await loadSampleActivity();
                notify('Sample library activity loaded');
              }}
              className={styles.secondaryCta}
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Load Sample Activity</span>
            </button>
          )}
          <Link to="/reading-spaces" className={styles.primaryCta}>
            <Plus size={15} aria-hidden="true" />
            <span>Book a space</span>
          </Link>
        </>
      }
    >
      {dashboardError && (
        <AccountErrorState
          message={dashboardError}
          onRetry={() => refreshDashboard()}
        />
      )}
      {clientOverviewError && (
        <AccountErrorState
          message={clientOverviewError}
          onRetry={loadClientOverview}
        />
      )}

      {/* Rental Expiry & 2-Day Due Notice Banner */}
      {activeNotices.length > 0 && (
        <section
          className={styles.sectionCard}
          aria-label="Rental expiry & due-soon notices"
          role="region"
          style={{
            borderColor: activeNotices.some((n) => n.kind === 'expired')
              ? 'var(--area-status-danger-border)'
              : 'var(--area-amber)',
            background: activeNotices.some((n) => n.kind === 'expired')
              ? 'var(--area-status-danger-bg)'
              : 'var(--area-status-pending-bg)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {activeNotices.map((notice) => (
              <div
                key={notice.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <p
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    color:
                      notice.kind === 'expired'
                        ? 'var(--area-status-danger-text)'
                        : 'var(--area-status-pending-text)',
                  }}
                >
                  <Bell size={15} aria-hidden="true" />
                  <span>{notice.message}</span>
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Link to="/account/orders" className={styles.textLink}>
                    Manage / Renew
                  </Link>
                  <button
                    type="button"
                    onClick={() => dismissExpiryNotice(notice.id)}
                    aria-label="Dismiss notice"
                    style={{
                      minWidth: 34,
                      minHeight: 34,
                      borderRadius: 999,
                      border: '1px solid var(--area-border-dark)',
                      background: 'var(--area-bg-white)',
                      color: 'var(--area-text-primary)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Row 1: Reader's Card + ERD Quick Summaries */}
      <div className={styles.topGrid}>
        <div className={styles.cardCol}>
          {dashboardLoading || clientOverviewLoading ? (
            <AccountSkeleton variant="card" />
          ) : (
            <ReaderCard user={overviewUser} />
          )}
        </div>
        <div className={styles.wishlistCol}>
          <div className={styles.hobbySummaryGrid}>
            <Link to="/account/bookings?tab=rooms" className={styles.hobbyStatCard}>
              <span className={styles.hobbyStatLabel}>
                <LayoutGrid size={14} aria-hidden="true" /> Hobby Rooms
              </span>
              <strong className={styles.hobbyStatValue}>
                {reservedRoomsCount} reserved
              </strong>
              <span className={styles.hobbyStatHint}>
                {hobbyRoomBookings[0]?.roomName || 'Reserve rooms & equipment'}
              </span>
            </Link>

            <Link to="/account/sales" className={styles.hobbyStatCard}>
              <span className={styles.hobbyStatLabel}>
                <Tag size={14} aria-hidden="true" /> My Listed Books
              </span>
              <strong className={styles.hobbyStatValue}>
                {activeListingsCount} active listing{activeListingsCount === 1 ? '' : 's'}
              </strong>
              <span className={styles.hobbyStatHint}>
                {sellerSummary?.totalCopiesListed || 0} total copies offered
              </span>
            </Link>

            <Link to="/account/complaints" className={styles.hobbyStatCard}>
              <span className={styles.hobbyStatLabel}>
                <MessageSquareWarning size={14} aria-hidden="true" /> Support &amp; Complaints
              </span>
              <strong className={styles.hobbyStatValue}>
                {openComplaintsCount} open ticket{openComplaintsCount === 1 ? '' : 's'}
              </strong>
              <span className={styles.hobbyStatHint}>
                Report an issue or check System Admin updates
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Row 2: Reading Space Bookings */}
      <section className={styles.sectionCard} aria-label="Reading space bookings">
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>
              <CalendarCheck size={19} aria-hidden="true" />
              <span>Reading Space Bookings</span>
            </h2>
            <p className={styles.sectionSub}>
              Active quiet table reservations.
            </p>
          </div>
          <div className={styles.sectionActions}>
            <Link to="/account/bookings" className={styles.textLink}>
              View all ({readingSpaceBookings.length})
            </Link>
            <Link to="/reading-spaces" className={styles.secondaryCta}>
              Book a space
            </Link>
          </div>
        </div>

        {dashboardLoading || bookingsLoading ? (
          <AccountSkeleton rows={2} />
        ) : readingSpaceBookings.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No reading space reservations yet"
            description="Reserve a sunlit window nook or quiet oak desk at one of our neighborhood hubs."
            actionLabel="Book a space"
            actionTo="/reading-spaces"
          />
        ) : (
          <div className={styles.listStack}>
            {readingSpaceBookings.slice(0, 3).map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                compact
                onReschedule={
                  apiReadingSpaces != null
                    ? rescheduleApiReadingBooking
                    : undefined
                }
                onCancel={
                  apiReadingSpaces != null
                    ? cancelApiReadingBooking
                    : async (id) => {
                        await cancelBooking(id);
                      }
                }
              />
            ))}
          </div>
        )}
      </section>

      {/* Row 2b: Hobby Hub Bookings */}
      <section className={styles.sectionCard} aria-label="Hobby hub bookings">
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>
              <LayoutGrid size={19} aria-hidden="true" />
              <span>Hobby Hub Bookings</span>
            </h2>
            <p className={styles.sectionSub}>
              Reserved hobby rooms, studios, and maker spaces.
            </p>
          </div>
          <div className={styles.sectionActions}>
            <Link to="/account/bookings?tab=rooms" className={styles.textLink}>
              View all ({hobbyRoomBookings.length})
            </Link>
            <Link to="/hobby-hub" className={styles.secondaryCta}>
              Reserve a Room
            </Link>
          </div>
        </div>

        {dashboardLoading || bookingsLoading ? (
          <AccountSkeleton rows={2} />
        ) : hobbyRoomBookings.length === 0 ? (
          <EmptyState
            icon={LayoutGrid}
            title="No hobby room bookings yet"
            description="Reserve an easel studio, craft room, or community maker hall by the hour."
            actionLabel="Reserve a Hobby Room"
            actionTo="/hobby-hub"
          />
        ) : (
          <div className={hobbyStyles.listStack}>
            {hobbyRoomBookings.slice(0, 3).map((booking) => (
              <article
                key={booking.bookingId || booking.id}
                className={hobbyStyles.itemCard}
              >
                <div className={hobbyStyles.itemMain}>
                  <div className={hobbyStyles.badges}>
                    <span className={hobbyStyles.catPill}>
                      {booking.status || 'Confirmed'}
                    </span>
                    <span className={hobbyStyles.refPill}>
                      {booking.bookingId || booking.id}
                    </span>
                  </div>
                  <h3 className={hobbyStyles.itemTitle}>
                    {booking.listingType || 'Hobby room'} · {booking.hubName}
                  </h3>
                  <p className={hobbyStyles.itemMeta}>
                    <span>
                      <MapPin size={13} aria-hidden="true" />{' '}
                      {booking.roomName}
                    </span>
                    <span>
                      <Calendar size={13} aria-hidden="true" />{' '}
                      {booking.dateLabel || booking.date}
                    </span>
                    <span>
                      <Clock size={13} aria-hidden="true" />{' '}
                      {booking.startTime} – {booking.endTime}
                    </span>
                    <span>
                      <Users size={13} aria-hidden="true" />{' '}
                      {booking.bookedPlaces} place(s)
                    </span>
                  </p>
                </div>
                <div className={hobbyStyles.itemActions}>
                  <strong className={hobbyStyles.price}>
                    ${Number(booking.totalPrice ?? booking.total ?? 0).toFixed(2)}
                  </strong>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Row 3: Book Rentals & Orders */}
      <section className={styles.sectionCard} aria-label="Book orders and rentals">
        <div className={styles.sectionHeader}>
          <div>
            <h2 className={styles.sectionTitle}>
              <BookOpen size={19} aria-hidden="true" />
              <span>Orders &amp; Lendings</span>
            </h2>
            <p className={styles.sectionSub}>
              Active rentals with renewal options, digital reader links, and purchase receipts.
            </p>
          </div>
          <Link to="/account/orders" className={styles.textLink}>
            Open full ledger
          </Link>
        </div>

        <div className={styles.tabBar} role="tablist" aria-label="Order categories">
          {ORDER_TABS.map((tab) => {
            const count = tab.id === 'rentals' ? rentals.length : orders.length;
            const active = orderTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setOrderTab(tab.id)}
                className={`${styles.tabBtn} ${active ? styles.tabBtnActive : ''}`}
              >
                <span>{tab.label}</span>
                <span className={styles.tabCount}>{count}</span>
              </button>
            );
          })}
        </div>

        {dashboardLoading ? (
          <AccountSkeleton rows={2} />
        ) : orderTab === 'rentals' ? (
          rentals.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No active or past rentals"
              description="Borrow physical or digital editions across AREA branches."
              actionLabel="Explore Books"
              actionTo="/books?tab=borrow"
            />
          ) : (
            <div className={styles.listStack}>
              {rentals.slice(0, 4).map((rent) => (
                <RentCard key={rent.rentKey} rent={rent} compact />
              ))}
            </div>
          )
        ) : orders.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No purchase orders yet"
            description="Orders and paid Transactions will appear here after checkout."
            actionLabel="Explore Books"
            actionTo="/books"
          />
        ) : (
          <div className={styles.listStack}>
            {orders.slice(0, 4).map((item) => (
              <OrderItem
                key={item.orderId || item.id}
                item={item}
                compact
                onCancelOrder={(id) => cancelOrder(id)}
              />
            ))}
          </div>
        )}
      </section>
    </AccountLayout>
  );
}

/**
 * /account/bookings — Combined Reading Spaces & Hobby Rooms Bookings page.
 */
export function AccountBookingsPage() {
  const { tableBookings: localTableBookings } = useHobby();
  const { notify, scheduleUndoableAction } = useArea();
  const { searchParams, navigate } = useRouter();
  const [bookingResponse, setBookingResponse] = useState(null);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState('');
  const [tab, setTab] = useState(
    searchParams.get('tab') === 'rooms' ? 'rooms' : 'spaces'
  );

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    setBookingsError('');
    try {
      setBookingResponse(await clientService.getMyBookings());
    } catch (error) {
      setBookingsError(error.message || 'Unable to load your bookings.');
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
    const onBookingsUpdated = () => loadBookings();
    window.addEventListener('area:bookings-updated', onBookingsUpdated);
    return () => {
      window.removeEventListener('area:bookings-updated', onBookingsUpdated);
    };
  }, [loadBookings]);

  const cancelReadingSpaceBooking = useCallback(
    (bookingId) => {
      const target = (bookingResponse?.readingSpaces || []).find(
        (b) => b.id === bookingId
      );
      scheduleUndoableAction({
        key: `reading-booking:${bookingId}`,
        label: target?.locationName
          ? `Reading space booking "${target.locationName}" cancelled`
          : 'Reading space booking cancelled',
        commit: async () => {
          try {
            await clientService.cancelReadingSpaceBooking(bookingId);
            await loadBookings();
            window.dispatchEvent(new CustomEvent('area:bookings-updated'));
            notify(
              target?.locationName
                ? `Reading Space "${target.locationName}" deleted.`
                : 'Reading space booking cancelled.',
              'success'
            );
          } catch (err) {
            notify(
              err?.message || 'Unable to cancel this reading space booking.',
              'error'
            );
          }
        },
      });
    },
    [bookingResponse?.readingSpaces, loadBookings, notify, scheduleUndoableAction]
  );

  const rescheduleReadingSpaceBooking = useCallback(
    async (bookingId, payload) => {
      await clientService.rescheduleReadingSpaceBooking(bookingId, payload);
      notify('Reading space booking rescheduled.', 'success');
      await loadBookings();
      window.dispatchEvent(new CustomEvent('area:bookings-updated'));
    },
    [loadBookings, notify]
  );

  useEffect(() => {
    setTab(searchParams.get('tab') === 'rooms' ? 'rooms' : 'spaces');
  }, [searchParams]);

  const readingSpaceBookings = bookingResponse?.readingSpaces || [];
  const hobbyRoomBookings = bookingResponse?.hobbyRooms || [];
  const hobbyRoomBookingsFromApi = bookingResponse?.hobbyRooms;

  const handleTabChange = (nextTab) => {
    setTab(nextTab);
    navigate(nextTab === 'rooms' ? '/account/bookings?tab=rooms' : '/account/bookings', {
      replace: true,
    });
  };

  return (
    <AccountLayout
      title="Bookings"
      subtitle={
        tab === 'rooms'
          ? 'Craft studios and hobby rooms reserved across AREA Hobby Hubs.'
          : 'Review your quiet table reservations across AREA Reading Spaces.'
      }
      headerAction={
        tab === 'rooms' ? (
          <Link to="/hobby-hub" className={styles.primaryCta}>
            <Plus size={15} aria-hidden="true" />
            <span>Reserve a Room</span>
          </Link>
        ) : (
          <Link to="/reading-spaces" className={styles.primaryCta}>
            <Plus size={15} aria-hidden="true" />
            <span>Book a space</span>
          </Link>
        )
      }
    >
      <div className={styles.tabBar} role="tablist" aria-label="Booking categories">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'spaces'}
          onClick={() => handleTabChange('spaces')}
          className={`${styles.tabBtn} ${tab === 'spaces' ? styles.tabBtnActive : ''}`}
        >
          <span>Reading Spaces</span>
          <span className={styles.tabCount}>{readingSpaceBookings.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'rooms'}
          onClick={() => handleTabChange('rooms')}
          className={`${styles.tabBtn} ${tab === 'rooms' ? styles.tabBtnActive : ''}`}
        >
          <span>Hobby Rooms</span>
          <span className={styles.tabCount}>{hobbyRoomBookings.length}</span>
        </button>
      </div>

      {tab === 'rooms' ? (
        <HobbyRoomsBookingsTab
          bookings={hobbyRoomBookingsFromApi ?? []}
          loading={bookingsLoading}
          error={bookingsError}
          source="api"
          onRetry={loadBookings}
          onRefresh={async () => {
            await loadBookings();
            window.dispatchEvent(new CustomEvent('area:bookings-updated'));
          }}
        />
      ) : (
        bookingsError ? (
          <AccountErrorState message={bookingsError} onRetry={loadBookings} />
        ) : (
          <section className={styles.sectionCard}>
            {bookingsLoading ? (
              <AccountSkeleton rows={3} />
            ) : readingSpaceBookings.length === 0 ? (
              <EmptyState
                icon={CalendarCheck}
                title="No reading space reservations yet"
                description="Find a quiet desk, sunlit window nook, or group table across neighborhood hubs."
                actionLabel="Book a space"
                actionTo="/reading-spaces"
              />
            ) : (
              <div className={styles.listStack}>
                {readingSpaceBookings.map((booking) => (
                  <BookingCard
                    key={booking.id}
                    booking={booking}
                    onCancel={cancelReadingSpaceBooking}
                    onReschedule={rescheduleReadingSpaceBooking}
                  />
                ))}
              </div>
            )}
          </section>
        )
      )}
    </AccountLayout>
  );
}

/**
 * /account/orders — Dedicated Book Orders, Rentals & Transactions ledger.
 */
export function AccountOrdersPage() {
  const {
    orders,
    rentals,
    expiryNotices,
    dismissExpiryNotice,
    dashboardLoading,
    dashboardError,
    refreshDashboard,
    cancelOrder,
  } = useAuth();
  const [activeTab, setActiveTab] = useState('rentals');

  useEffect(() => {
    refreshDashboard({ silent: true });
  }, [refreshDashboard]);

  const purchaseOrders = useMemo(() => {
    const rentalListingIds = new Set(
      rentals.map((r) => String(r.listingId || '')).filter(Boolean)
    );
    return orders.filter((ord) => {
      if (ord.kind !== 'Rent_Payment') return true;
      return !ord.rentListingId || !rentalListingIds.has(String(ord.rentListingId));
    });
  }, [orders, rentals]);

  const activeNotices = useMemo(
    () => expiryNotices.filter((n) => !n.dismissed),
    [expiryNotices]
  );

  return (
    <AccountLayout
      title="Book Orders & Lendings"
      subtitle="Manage active Rent periods, renew before due date, open soft copies, and inspect Transaction receipts."
      headerAction={
        <Link to="/books" className={styles.primaryCta}>
          <BookOpen size={15} aria-hidden="true" />
          <span>Explore Books</span>
        </Link>
      }
    >
      {dashboardError && (
        <AccountErrorState
          message={dashboardError}
          onRetry={() => refreshDashboard()}
        />
      )}

      {activeNotices.length > 0 && (
        <section
          className={styles.sectionCard}
          aria-label="Rental due date notices"
          style={{
            borderColor: activeNotices.some((n) => n.kind === 'expired')
              ? 'var(--area-status-danger-border)'
              : 'var(--area-amber)',
            background: activeNotices.some((n) => n.kind === 'expired')
              ? 'var(--area-status-danger-bg)'
              : 'var(--area-status-pending-bg)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {activeNotices.map((notice) => (
              <div
                key={notice.id}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <p
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    color:
                      notice.kind === 'expired'
                        ? 'var(--area-status-danger-text)'
                        : 'var(--area-status-pending-text)',
                  }}
                >
                  <Bell size={15} aria-hidden="true" />
                  <span>{notice.message}</span>
                </p>
                <button
                  type="button"
                  onClick={() => dismissExpiryNotice(notice.id)}
                  aria-label="Dismiss notice"
                  style={{
                    minWidth: 34,
                    minHeight: 34,
                    borderRadius: 999,
                    border: '1px solid var(--area-border-dark)',
                    background: 'var(--area-bg-white)',
                    color: 'var(--area-text-primary)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className={styles.sectionCard}>
        <div className={styles.tabBar} role="tablist" aria-label="Order & rental tabs">
          {ORDER_TABS.map((tab) => {
            const count = tab.id === 'rentals' ? rentals.length : purchaseOrders.length;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`${styles.tabBtn} ${active ? styles.tabBtnActive : ''}`}
              >
                <span>{tab.label}</span>
                <span className={styles.tabCount}>{count}</span>
              </button>
            );
          })}
        </div>

        {dashboardLoading ? (
          <AccountSkeleton rows={3} />
        ) : activeTab === 'rentals' ? (
          rentals.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No rentals recorded yet"
              description="Visit Borrow & Reserve to rent physical or soft-copy editions."
              actionLabel="Browse Borrowable Books"
              actionTo="/books?tab=borrow"
            />
          ) : (
            <div className={styles.listStack}>
              {rentals.map((rent) => (
                <RentCard key={rent.rentKey} rent={rent} />
              ))}
            </div>
          )
        ) : purchaseOrders.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No purchase orders or receipts yet"
            description="Complete a book purchase or rental renewal to see its Order and Transaction receipt here."
            actionLabel="Explore Books"
            actionTo="/books"
          />
        ) : (
          <div className={styles.listStack}>
            {purchaseOrders.map((item) => (
              <OrderItem
                key={item.orderId || item.id}
                item={item}
                onCancelOrder={(id) => cancelOrder(id)}
              />
            ))}
          </div>
        )}
      </section>
    </AccountLayout>
  );
}

/**
 * /account/settings — Profile & Settings page.
 */
export function AccountSettingsPage() {
  const {
    user,
    initials,
    updatePreferences,
    signOut,
  } = useAuth();
  const { notify } = useArea();
  const { navigate } = useRouter();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  const loadProfile = useCallback(async (fallbackUser = user) => {
    setProfileLoading(true);
    setProfileError('');
    try {
      const response = await clientService.getProfile();
      const mappedProfile = mapClientProfileResponse(response, fallbackUser);
      setProfile(mappedProfile);
      return mappedProfile;
    } catch (err) {
      if (err.status === 404) {
        const fallbackProfile = mapClientProfileResponse({}, fallbackUser);
        setProfile(fallbackProfile);
        return fallbackProfile;
      }
      setProfileError(err.message || 'Unable to load your Client profile.');
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const displayedName = profile?.name || user?.name || '';
  const settingsInitials = displayedName
    ? displayedName
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : initials;

  return (
    <AccountLayout
      title="Profile & Settings"
      subtitle="Update your reader profile, password, notification preferences, or account status."
    >
      {profileLoading && !profile ? (
        <AccountSkeleton rows={3} />
      ) : (
        <>
          {profileError && (
            <AccountErrorState message={profileError} onRetry={() => loadProfile()} />
          )}
          <ProfileForm
            user={profile || user}
            initials={settingsInitials}
            onSaveProfile={async (updates) => {
              const fallbackUser = {
                ...(profile || user),
                avatarColor: updates.avatarColor,
                avatarUrl: updates.avatarUrl,
              };
              const response = await clientService.updateProfile(updates);
              setProfile(mapClientProfileResponse(response, fallbackUser));
              await loadProfile(fallbackUser);
            }}
            onChangePassword={(payload) => clientService.updatePassword(payload)}
            onSavePreferences={updatePreferences}
            onSignOut={async () => {
              await signOut();
              notify('You have signed out');
              navigate('/account');
            }}
            onDeleteAccount={async () => {
              try {
                await clientService.deleteAccount();
              } catch (err) {
                setProfileError(err.message || 'Unable to delete your account.');
                throw err;
              }
              await signOut();
              navigate('/account', { replace: true });
            }}
          />
        </>
      )}
    </AccountLayout>
  );
}
