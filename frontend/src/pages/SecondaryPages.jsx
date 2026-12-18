import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CreditCard,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { useHobby } from '../context/HobbyContext';
import { Link, useRouter } from '../context/RouterContext';
import { hasApiToken } from '../services/apiClient';
import { toCompleteCartPaymentRequest } from '../services/clientLendingsAdapters';
import { clientService } from '../services/clientService';
import { readingSpacesService } from '../services/readingSpacesService';
import {
  DEFAULT_PAYMENT_METHOD,
  PAYMENT_METHOD_OPTIONS,
} from '../utils/paymentMethods';
import styles from './SecondaryPages.module.css';

/**
 * /cart — Client cart page committing Purchases (Order + Order_Item + Transaction),
 * Rentals (Rent + Order/Transaction), Reading Space Normal_Bookings, and Hobby_Bookings.
 * Removing a cart item supports deferred-commit Undo.
 */
export function CartPage() {
  const {
    cart,
    removeFromCart,
    notify,
    scheduleUndoableAction,
    isPendingRemoval,
  } = useArea();
  const { isAuthenticated, checkoutCartOrder, refreshDashboard } = useAuth();
  const { createHobbyBooking } = useHobby();
  const { navigate } = useRouter();

  const [paymentMethod, setPaymentMethod] = useState(DEFAULT_PAYMENT_METHOD);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  const activeItems = cart.filter((item) => !isPendingRemoval(`cart:${item.id}`));

  const total = activeItems.reduce((sum, item) => {
    if (item.kind === 'book-buy') {
      return sum + Number(item.unitPrice || 0) * Number(item.quantity || 1);
    }
    if (item.kind === 'book-borrow') {
      return sum + Number(
        item.total ?? Number(item.weeklyPrice || 0) * Number(item.weeks || 1)
      );
    }
    if (item.kind === 'hobby-table') {
      return sum + Number(item.total || 0);
    }
    return sum + Number(item.hourlyPrice || 0) * Number(item.hours || 1) * Number(item.seats || 1);
  }, 0);

  const handleCheckout = async () => {
    if (activeItems.length === 0) return;
    if (!isAuthenticated) {
      notify('Please sign in to complete your checkout', 'info');
      navigate('/auth?mode=signin&redirect=%2Fcart');
      return;
    }

    if (!paymentMethod || !String(paymentMethod).trim()) {
      setCheckoutError('Please select a payment method.');
      return;
    }

    const hobbyItems = activeItems.filter((i) => i.kind === 'hobby-table');
    const readingItems = activeItems.filter((i) => i.kind === 'reading-space');
    const lendingItems = activeItems.filter(
      (i) => i.kind === 'book-buy' || i.kind === 'book-borrow'
    );

    if (lendingItems.length > 0) {
      try {
        toCompleteCartPaymentRequest({ cartItems: lendingItems, paymentMethod });
      } catch (validationErr) {
        setCheckoutError(validationErr.message || 'Please check your cart items.');
        return;
      }
    }

    setSubmitting(true);
    setCheckoutError('');
    try {
      const apiActive = hasApiToken();
      const createdBookings = [];

      const completedIds = [];

      for (const h of hobbyItems) {
        const booking = await createHobbyBooking({
          listingId: h.listingId,
          date: h.date,
          startHour: h.startHour,
          durationHours: h.durationHours,
          bookedPlaces: h.bookedPlaces,
          equipmentSelections: h.equipmentSelections || [],
          paymentMethod: h.paymentMethod || paymentMethod,
        });
        createdBookings.push(booking);
        completedIds.push(h.id);
      }

      if (apiActive) {
        for (const rs of readingItems) {
          if (!rs.listingId) {
            throw new Error(
              `"${rs.locationName || 'Reading space'}" is missing its spot ID. Remove it and re-add it from Reading Spaces.`
            );
          }
          const booking = await readingSpacesService.confirmBooking({
            listingId: rs.listingId,
            date: rs.dateStr,
            startHour: rs.startHour,
            durationHours: rs.hours,
            readersCount: rs.seats,
            locationName: rs.locationName,
            spotName: rs.spotName,
            paymentMethod: rs.paymentMethod || paymentMethod,
            total:
              Number(rs.hourlyPrice || 0) *
              Number(rs.hours || 1) *
              Number(rs.seats || 1),
          });
          createdBookings.push(booking);
          completedIds.push(rs.id);
        }

        if (lendingItems.length > 0) {
          const paymentRes = await clientService.completeCartPayment({
            cartItems: lendingItems,
            paymentMethod,
          });
          lendingItems.forEach((item) => completedIds.push(item.id));
          await refreshDashboard({ silent: true });

          const confirmedOrders =
            paymentRes.orderId != null
              ? [
                  {
                    orderId: `ORD-${paymentRes.orderId}`,
                    items: lendingItems
                      .filter((i) => i.kind === 'book-buy')
                      .map((i) => ({
                        listingId: i.listingId,
                        title: i.title,
                        digitalOrPhysical: i.digitalOrPhysical,
                      })),
                  },
                ]
              : [];

          const confirmedRentals = lendingItems
            .filter((i) => i.kind === 'book-borrow')
            .map((i, idx) => ({
              rentId: paymentRes.rentIds?.[idx] ?? i.listingId,
              listingId: i.listingId,
              title: i.title,
              digitalOrPhysical: i.digitalOrPhysical,
              endDate: i.endDate,
            }));

          notify(
            paymentRes.message ||
              'Checkout complete — Transaction & Bookings recorded'
          );
          navigate('/checkout-confirmed', {
            replace: true,
            state: {
              confirmed: true,
              orders: confirmedOrders,
              rentals: confirmedRentals,
              bookings: createdBookings,
              paymentMethod: paymentRes.paymentMethod || paymentMethod,
              itemIdsToClear: completedIds,
            },
          });
          return;
        }

        if (createdBookings.length > 0) {
          await refreshDashboard({ silent: true });
        }

        notify('Checkout complete — Bookings recorded');
        navigate('/checkout-confirmed', {
          replace: true,
          state: {
            confirmed: true,
            orders: [],
            rentals: [],
            bookings: createdBookings,
            paymentMethod,
            itemIdsToClear: completedIds,
          },
        });
        return;
      }

      const itemsForOrderCheckout = [...readingItems, ...lendingItems];
      let res = {
        createdOrders: [],
        createdRentals: [],
        createdBookings: [],
      };
      if (itemsForOrderCheckout.length > 0) {
        res = await checkoutCartOrder({
          cartItems: itemsForOrderCheckout,
          paymentMethod,
        });
        itemsForOrderCheckout.forEach((item) => completedIds.push(item.id));
      } else if (createdBookings.length > 0) {
        await refreshDashboard({ silent: true });
      }

      notify('Checkout complete — Transaction & Bookings recorded');
      navigate('/checkout-confirmed', {
        replace: true,
        state: {
          confirmed: true,
          orders: res.createdOrders || [],
          rentals: res.createdRentals || [],
          bookings: [...createdBookings, ...(res.createdBookings || [])],
          paymentMethod,
          itemIdsToClear: completedIds,
        },
      });
    } catch (err) {
      setCheckoutError(err.message || 'Unable to complete checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Cart</h1>
        <p className={styles.subtitle}>
          Review books to buy, rentals, and studio bookings before payment.
        </p>
      </div>

      {!isAuthenticated ? (
        <div className={styles.emptyCard}>
          <ShoppingBag size={28} className={styles.emptyIcon} />
          <h2 className={styles.cardTitle}>Sign in first</h2>
          <p className={styles.desc}>
            Please sign in to your AREA account to add books or bookings to your cart and complete checkout.
          </p>
          <div className={styles.confirmBtns}>
            <Link to="/auth?mode=signin&redirect=%2Fcart" className={styles.primaryBtn}>
              Sign in first
            </Link>
            <Link to="/auth?mode=signup&redirect=%2Fcart" className={styles.secondaryBtn}>
              Create account
            </Link>
          </div>
        </div>
      ) : cart.length === 0 ? (
        <div className={styles.emptyCard}>
          <ShoppingBag size={28} className={styles.emptyIcon} />
          <h2 className={styles.cardTitle}>Your cart is empty</h2>
          <p className={styles.desc}>
            Explore Books, Reading Spaces, or Hobby Hub rooms to add items.
          </p>
          <div className={styles.confirmBtns}>
            <Link to="/books" className={styles.primaryBtn}>
              Browse Books
            </Link>
            <Link to="/reading-spaces" className={styles.secondaryBtn}>
              Reading Spaces
            </Link>
          </div>
        </div>
      ) : (
        <div className={styles.twoCol}>
          <div className={styles.listStack}>
            {cart.map((item) => {
              const cancelling = isPendingRemoval(`cart:${item.id}`);
              const itemTotal =
                item.kind === 'book-buy'
                  ? Number(item.unitPrice || 0) * Number(item.quantity || 1)
                  : item.kind === 'book-borrow'
                    ? Number(
                        item.total ??
                          Number(item.weeklyPrice || 0) * Number(item.weeks || 1)
                      )
                    : item.kind === 'hobby-table'
                      ? Number(item.total || 0)
                      : Number(item.hourlyPrice || 0) * Number(item.hours || 1) * Number(item.seats || 1);

              return (
                <div
                  key={item.id}
                  className={styles.cartItem}
                  style={cancelling ? { opacity: 0.6, borderStyle: 'dashed' } : undefined}
                >
                  <div>
                    <span className={styles.badge}>
                      {cancelling
                        ? 'cancelling...'
                        : item.kind === 'book-buy'
                          ? 'Purchase'
                          : item.kind === 'hobby-table'
                            ? 'Hobby_Booking'
                            : item.kind === 'book-borrow'
                              ? 'Rent'
                              : 'Normal_Booking'}
                    </span>
                    <p className={styles.itemTitle}>
                      {item.kind === 'reading-space'
                        ? `${item.locationName} · ${item.spotName}`
                        : item.title}
                    </p>
                    <p className={styles.itemSub}>
                      {item.kind === 'book-buy' &&
                        `${item.author} · ${item.providerName || 'AREA'} · Qty ${item.quantity || 1}`}
                      {item.kind === 'book-borrow' &&
                        `${item.author} · ${item.weeks} wk(s) · ${item.startDate} – ${item.endDate}`}
                      {item.kind === 'reading-space' &&
                        `${item.dateLabel} · ${item.timeRange} · ${item.seats} seat(s)`}
                      {item.kind === 'hobby-table' &&
                        `${item.dateLabel} · ${item.timeRange} · ${item.bookedPlaces} place(s)`}
                    </p>
                  </div>
                  <div className={styles.cartRight}>
                    <span className={styles.price}>${itemTotal.toFixed(2)}</span>
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() =>
                        scheduleUndoableAction({
                          key: `cart:${item.id}`,
                          label: `"${item.title || item.locationName}" removed from cart`,
                          commit: () => removeFromCart(item.id),
                        })
                      }
                      aria-label="Remove item from cart"
                      className={styles.removeBtn}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className={styles.summaryCard}>
            <h2 className={styles.sectionHeading}>Order &amp; Transaction Summary</h2>
            <div className={styles.summaryRow}>
              <span>Active Items</span>
              <span>{activeItems.length}</span>
            </div>

            <label
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                marginTop: 10,
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              <span>
                <CreditCard size={13} aria-hidden="true" /> Payment Method
              </span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  style={{
                    minHeight: 42,
                    padding: '0 10px',
                    borderRadius: 10,
                    border: '1px solid var(--area-border-dark)',
                    background: 'var(--area-bg-soft)',
                    color: 'var(--area-text-primary)',
                  }}
                >
                  {PAYMENT_METHOD_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
            </label>

            <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
              <span>Total</span>
              <strong>${total.toFixed(2)}</strong>
            </div>

            {checkoutError && (
              <p style={{ color: 'var(--area-status-danger-text)', fontSize: '0.84rem' }}>
                {checkoutError}
              </p>
            )}

            <button
              type="button"
              disabled={submitting || activeItems.length === 0}
              onClick={handleCheckout}
              className={styles.primaryBtn}
              style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}
            >
              {submitting ? 'Completing Transaction…' : 'Complete Payment & Bookings'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * /checkout-confirmed — Dedicated post-checkout confirmation page.
 */
export function CheckoutConfirmedPage() {
  const { state, navigate } = useRouter();
  const { removeFromCart } = useArea();

  const confirmation = state?.confirmed ? state : null;

  useEffect(() => {
    if (!confirmation) {
      navigate('/cart', { replace: true });
      return;
    }
    if (Array.isArray(confirmation.itemIdsToClear) && confirmation.itemIdsToClear.length > 0) {
      confirmation.itemIdsToClear.forEach((id) => removeFromCart(id));
    }
  }, [confirmation, navigate, removeFromCart]);

  if (!confirmation) {
    return null;
  }

  const digitalLinks = [];
  (confirmation.orders || []).forEach((ord) => {
    (ord.items || []).forEach((item) => {
      if (item.digitalOrPhysical !== 'Physical' && item.listingId) {
        digitalLinks.push({
          listingId: item.listingId,
          title: item.title,
          label: 'Purchased Soft Copy',
        });
      }
    });
  });
  (confirmation.rentals || []).forEach((r) => {
    if (r.digitalOrPhysical !== 'Physical' && r.listingId) {
      digitalLinks.push({
        listingId: r.listingId,
        title: r.title,
        label: `Rented until ${r.endDate}`,
      });
    }
  });

  return (
    <div className={styles.page}>
      <div className={styles.confirmCard} aria-live="polite">
        <CheckCircle2 size={36} className={styles.confirmIcon} />
        <h2 className={styles.cardTitle}>Checkout Confirmed</h2>
        <p className={styles.desc}>
          Paid via <strong>{confirmation.paymentMethod}</strong>.{' '}
          {(confirmation.orders || []).map((o) => o.orderId).join(', ') || 'Bookings recorded'}.
        </p>

        {digitalLinks.length > 0 && (
          <div style={{ width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {digitalLinks.map((d) => (
              <Link
                key={d.listingId}
                to={`/read/${encodeURIComponent(d.listingId)}`}
                className={styles.primaryBtn}
                style={{ justifyContent: 'center' }}
              >
                <BookOpen size={15} aria-hidden="true" />
                <span>Open soft copy · {d.title} ({d.label})</span>
              </Link>
            ))}
          </div>
        )}

        <div className={styles.confirmBtns}>
          <Link to="/account/orders" className={styles.primaryBtn}>
            Orders &amp; Lendings
          </Link>
          <Link to="/books" className={styles.secondaryBtn}>
            Browse More Books
          </Link>
        </div>
      </div>
    </div>
  );
}
