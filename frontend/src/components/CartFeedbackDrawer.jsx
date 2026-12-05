import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, ShoppingBag, X } from 'lucide-react';
import { useArea } from '../context/AreaContext';
import { useRouter } from '../context/RouterContext';
import styles from './CartFeedbackDrawer.module.css';

const AUTO_DISMISS_MS = 4500;

/**
 * Accessible immediate feedback drawer / toast triggered whenever any
 * "Add to cart" button or icon is clicked.
 */
export default function CartFeedbackDrawer() {
  const { cartFeedback, dismissCartFeedback } = useArea();
  const { pathname, search, navigate } = useRouter();
  const [paused, setPaused] = useState(false);
  const routeWhenShownRef = useRef(null);

  // Record route when feedback appears, reset hover pause, and dismiss on route change
  useEffect(() => {
    setPaused(false);
    if (!cartFeedback) {
      routeWhenShownRef.current = null;
      return;
    }
    routeWhenShownRef.current = `${pathname}${search}`;
  }, [cartFeedback?.id]);

  useEffect(() => {
    if (!cartFeedback || !routeWhenShownRef.current) return;
    if (`${pathname}${search}` !== routeWhenShownRef.current) {
      dismissCartFeedback();
    }
  }, [pathname, search, cartFeedback, dismissCartFeedback]);

  // Auto-dismiss after delay unless hovered/focused, plus Escape key handler
  useEffect(() => {
    if (!cartFeedback) return undefined;

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        dismissCartFeedback();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    let timerId;
    if (!paused) {
      timerId = setTimeout(() => {
        dismissCartFeedback();
      }, AUTO_DISMISS_MS);
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (timerId) clearTimeout(timerId);
    };
  }, [cartFeedback, paused, dismissCartFeedback]);

  if (!cartFeedback) return null;

  return (
    <div
      className={styles.wrapper}
      role="region"
      aria-label="Added to cart confirmation"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className={styles.sheet}>
        <div className={styles.topRow}>
          <span className={styles.statusIcon} aria-hidden="true">
            <CheckCircle2 size={18} />
          </span>
          <div className={styles.copy}>
            <p className={styles.kicker}>Added to cart ({cartFeedback.cartCount} in bag)</p>
            <p className={styles.title}>
              {cartFeedback.title} × {cartFeedback.quantity}
            </p>
            {cartFeedback.providerName && (
              <p className={styles.meta}>Source: {cartFeedback.providerName}</p>
            )}
          </div>
          <button
            type="button"
            onClick={dismissCartFeedback}
            aria-label="Dismiss cart confirmation"
            className={styles.closeBtn}
          >
            <X size={16} />
          </button>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={() => {
              dismissCartFeedback();
              navigate('/cart');
            }}
            className={styles.primaryBtn}
          >
            <ShoppingBag size={15} aria-hidden="true" />
            <span>View cart</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={dismissCartFeedback}
            className={styles.secondaryBtn}
          >
            Continue shopping
          </button>
        </div>
      </div>
    </div>
  );
}
