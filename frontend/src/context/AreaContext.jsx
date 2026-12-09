import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { getDefaultBookedHours } from '../data/catalog';
import { createUndoManager } from '../utils/undoQueue';

const STORAGE_KEY = 'area_bookhub_state_v2';
const THEME_KEY = 'area_theme_v1';
const SESSION_KEY = 'area_auth_session_v1';

function hasActiveSession() {
  try {
    return Boolean(localStorage.getItem(SESSION_KEY)?.trim());
  } catch {
    return false;
  }
}

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

const defaultState = {
  cart: [],
  bookings: [],
  orders: [],
  listings: [],
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return {
      cart: hasActiveSession() && Array.isArray(parsed.cart) ? parsed.cart : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      listings: Array.isArray(parsed.listings) ? parsed.listings : [],
    };
  } catch {
    return defaultState;
  }
}

const AreaContext = createContext(null);

export function AreaProvider({ children }) {
  const [state, setState] = useState(loadState);
  const [theme, setTheme] = useState(loadTheme);
  const [toasts, setToasts] = useState([]);
  const [cartFeedback, setCartFeedback] = useState(null);
  const [pendingUndos, setPendingUndos] = useState([]);

  const undoManagerRef = useRef(null);
  if (!undoManagerRef.current) {
    undoManagerRef.current = createUndoManager({ defaultDelayMs: 8000 });
  }

  useEffect(() => {
    const unsub = undoManagerRef.current.subscribe(setPendingUndos);
    const handleUnload = () => {
      undoManagerRef.current.flushAll();
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    return () => {
      unsub();
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const notify = useCallback((message, tone = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissCartFeedback = useCallback(() => {
    setCartFeedback(null);
  }, []);

  const addToCart = useCallback(
    (item) => {
      if (!hasActiveSession()) {
        notify('Sign in first', 'info');
        return false;
      }
      const addedQty = Number(item.quantity || 1);
      setState((prev) => {
        let nextCart;
        if (item.kind === 'book-buy') {
          const existing = prev.cart.find((c) => c.id === item.id);
          if (existing) {
            nextCart = prev.cart.map((c) =>
              c.id === item.id
                ? { ...c, quantity: (c.quantity || 1) + addedQty }
                : c
            );
          } else {
            nextCart = [...prev.cart, { ...item, quantity: addedQty }];
          }
        } else {
          nextCart = [...prev.cart, item];
        }

        const nextCount = nextCart.reduce(
          (sum, c) => sum + (c.kind === 'book-buy' ? c.quantity || 1 : 1),
          0
        );

        setCartFeedback({
          id: `cf-${Date.now()}`,
          title: item.title,
          quantity: addedQty,
          kind: item.kind,
          providerName: item.Provider_Name || item.locationName || item.Hub_Name || '',
          cartCount: nextCount,
        });

        return { ...prev, cart: nextCart };
      });
      return true;
    },
    [notify]
  );

  const removeFromCart = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((item) => item.id !== id),
    }));
  }, []);

  const clearCart = useCallback(() => {
    setState((prev) => ({
      ...prev,
      cart: [],
    }));
  }, []);

  const confirmReadingBooking = useCallback((booking) => {
    const record = {
      ...booking,
      id: `BK-${Date.now()}`,
      Booking_Subtype: 'Normal_Booking',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      bookings: [record, ...prev.bookings],
    }));
    return record;
  }, []);

  const getBookedHoursForDate = useCallback(
    (locationId, dateStr) => {
      const defaults = getDefaultBookedHours(locationId, dateStr);
      const userBooked = state.bookings
        .filter((b) => b.locationId === locationId && b.dateStr === dateStr)
        .flatMap((b) =>
          Array.from({ length: b.duration }, (_, idx) => b.startHour + idx)
        );
      return Array.from(new Set([...defaults, ...userBooked]));
    },
    [state.bookings]
  );

  /** Cancelling deletes the Reading Space Booking cleanly (no status column in ERD). */
  const cancelBooking = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.filter((b) => b.id !== id),
    }));
  }, []);

  const scheduleUndoableAction = useCallback(({ key, label, commit, delayMs }) => {
    return undoManagerRef.current.schedule({ key, label, commit, delayMs });
  }, []);

  const undoPendingAction = useCallback(
    (key) => {
      const ok = undoManagerRef.current.undo(key);
      if (ok) {
        notify('Action undone — item restored', 'info');
      }
      return ok;
    },
    [notify]
  );

  const flushPendingUndoActions = useCallback(() => {
    return undoManagerRef.current.flushAll();
  }, []);

  const isPendingRemoval = useCallback(
    (key) => pendingUndos.some((u) => u.key === key),
    [pendingUndos]
  );

  const cartCount = state.cart.reduce(
    (sum, item) => sum + (item.kind === 'book-buy' ? item.quantity || 1 : 1),
    0
  );

  return (
    <AreaContext.Provider
      value={{
        cart: state.cart,
        bookings: state.bookings,
        orders: state.orders,
        listings: state.listings,
        cartCount,
        cartFeedback,
        dismissCartFeedback,
        theme,
        toggleTheme,
        toasts,
        notify,
        dismissToast,
        pendingUndos,
        scheduleUndoableAction,
        undoPendingAction,
        flushPendingUndoActions,
        isPendingRemoval,
        addToCart,
        removeFromCart,
        clearCart,
        confirmReadingBooking,
        getBookedHoursForDate,
        cancelBooking,
      }}
    >
      {children}
    </AreaContext.Provider>
  );
}

export function useArea() {
  const ctx = useContext(AreaContext);
  if (!ctx) {
    throw new Error('useArea must be used inside AreaProvider');
  }
  return ctx;
}
