import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { accountService } from '../services/accountService';
import {
  getImpersonatorSession,
  updateStoredApiAccount,
} from '../services/apiClient.js';
import {
  computeRentalNotices,
  dismissNoticeClientSide,
  sendExpiryEmailNotice,
} from '../services/bookCatalogService';
import {
  computeDerivedListingStats,
  sellService,
} from '../services/sellService';
import { getBookingCancellationMessage } from '../utils/bookingCancellation';
import { getTodayIso, offsetIso } from '../utils/clock';
import { useArea } from './AreaContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const area = useArea();
  const [user, setUser] = useState(null);
  const [impersonation, setImpersonation] = useState(() => getImpersonatorSession());
  const [authReady, setAuthReady] = useState(false);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');
  const [accountBookings, setAccountBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [sellerListings, setSellerListings] = useState([]);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState('');
  const [clockTick, setClockTick] = useState(0);
  const [noticeTick, setNoticeTick] = useState(0);

  const syncBackendUser = useCallback((updates) => {
    setUser((current) => (current ? { ...current, ...updates } : current));
    updateStoredApiAccount(updates);
  }, []);

  const loadSales = useCallback(async (email, options = {}) => {
    if (!email) return;
    setSalesLoading(true);
    setSalesError('');
    try {
      const data = await sellService.getUserListings(email, options);
      setSellerListings(data);
    } catch (err) {
      setSalesError(err.message || 'Could not load your listings.');
    } finally {
      setSalesLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(
    async (email, options = {}) => {
      if (!email) return;
      setDashboardLoading(true);
      setDashboardError('');
      try {
        const [data] = await Promise.all([
          accountService.getAccountDashboard(email, options),
          loadSales(email, options),
        ]);
        setUser(data.account);
        setAccountBookings(data.bookings || []);
        setOrders(data.orders || []);
        setRentals(data.rentals || []);
      } catch (err) {
        setDashboardError(err.message || 'Could not load your account details.');
      } finally {
        setDashboardLoading(false);
      }
    },
    [loadSales]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const existing = await accountService.getSessionAccount();
        if (!active) return;
        if (existing) {
          setUser(existing);
          await loadDashboard(existing.email);
        } else {
          area.clearCart();
          area.dismissCartFeedback();
        }
      } finally {
        if (active) setAuthReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadDashboard]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen to mocked clock updates, notice dismissals & window focus
  useEffect(() => {
    const bump = () => setClockTick((t) => t + 1);
    const bumpNotices = () => setNoticeTick((n) => n + 1);
    window.addEventListener('area:clock-changed', bump);
    window.addEventListener('area:notices-changed', bumpNotices);
    window.addEventListener('focus', bump);
    const interval = setInterval(bump, 30000);
    return () => {
      window.removeEventListener('area:clock-changed', bump);
      window.removeEventListener('area:notices-changed', bumpNotices);
      window.removeEventListener('focus', bump);
      clearInterval(interval);
    };
  }, []);

  const todayIso = useMemo(() => getTodayIso(), [clockTick]);

  const expiryNotices = useMemo(() => {
    if (!user?.email) return [];
    return computeRentalNotices(rentals, todayIso);
  }, [user?.email, rentals, todayIso, noticeTick]);

  // Trigger placeholder email notification dispatcher when due-soon / expired notice activates
  useEffect(() => {
    if (!user?.email || expiryNotices.length === 0) return;
    expiryNotices.forEach((n) => {
      sendExpiryEmailNotice({
        email: user.email,
        title: n.title,
        kind: n.kind,
        endDate: n.endDate,
      });
    });
  }, [user?.email, expiryNotices]);

  const dismissExpiryNotice = useCallback((noticeId) => {
    dismissNoticeClientSide(noticeId);
    setNoticeTick((n) => n + 1);
  }, []);

  const signIn = useCallback(
    async ({ email, password }) => {
      const signedInUser = await accountService.signIn({ email, password });
      setUser(signedInUser);
      await loadDashboard(signedInUser.email);
      return signedInUser;
    },
    [loadDashboard]
  );

  const signUp = useCallback(
    async ({ name, email, phone, street, city, password, userType }) => {
      const createdUser = await accountService.signUp({
        name,
        email,
        phone,
        street,
        city,
        password,
        userType,
      });
      setUser(createdUser);
      await loadDashboard(createdUser.email);
      return createdUser;
    },
    [loadDashboard]
  );

  const signOut = useCallback(async () => {
    // Commit any deferred-commit undoable actions immediately before signing out
    await area.flushPendingUndoActions();
    await accountService.signOut();
    area.clearCart();
    area.dismissCartFeedback();
    setUser(null);
    setImpersonation(null);
    setAccountBookings([]);
    setOrders([]);
    setRentals([]);
    setSellerListings([]);
    setDashboardError('');
    setSalesError('');
  }, [area]);

  const viewAsAdmin = useCallback(
    async (targetAdminId, options = {}) => {
      const result = await accountService.impersonateAdmin(targetAdminId, options);
      setAccountBookings([]);
      setOrders([]);
      setRentals([]);
      setSellerListings([]);
      setDashboardError('');
      setSalesError('');
      setUser(result.account);
      setImpersonation(getImpersonatorSession());
      return result;
    },
    []
  );

  const returnToSystemAdmin = useCallback(() => {
    const restored = accountService.restoreSystemAdminSession();
    setAccountBookings([]);
    setOrders([]);
    setRentals([]);
    setSellerListings([]);
    setDashboardError('');
    setSalesError('');
    if (!restored?.account) {
      setUser(null);
      setImpersonation(null);
      return null;
    }
    setUser(restored.account);
    setImpersonation(null);
    return restored;
  }, []);

  const refreshDashboard = useCallback(
    (options) => {
      if (user?.email) {
        return loadDashboard(user.email, options);
      }
      return Promise.resolve();
    },
    [user?.email, loadDashboard]
  );

  const refreshSales = useCallback(
    (options) => {
      if (user?.email) {
        return loadSales(user.email, options);
      }
      return Promise.resolve();
    },
    [user?.email, loadSales]
  );

  const submitSellListing = useCallback(
    async (payload) => {
      if (!user?.email) throw new Error('Please sign in first.');
      const created = await sellService.createListing(user.email, payload);
      setSellerListings((prev) => [created, ...prev]);
      return created;
    },
    [user?.email]
  );

  const updateSellListing = useCallback(
    async (listingId, updates) => {
      if (!user?.email) throw new Error('Please sign in first.');
      const updated = await sellService.updateListing(user.email, listingId, updates);
      setSellerListings((prev) =>
        prev.map((item) => (item.listingId === listingId ? updated : item))
      );
      return updated;
    },
    [user?.email]
  );

  const deleteSellListing = useCallback(
    async (listingId) => {
      if (!user?.email) return [];
      const next = await sellService.deleteListing(user.email, listingId);
      setSellerListings(next);
      return next;
    },
    [user?.email]
  );

  const updateProfile = useCallback(
    async (updates) => {
      if (!user?.email) throw new Error('Not signed in');
      const updated = await accountService.updateProfile(user.email, updates);
      setUser(updated);
      return updated;
    },
    [user?.email]
  );

  const changePassword = useCallback(
    async (payload) => {
      if (!user?.email) throw new Error('Not signed in');
      const updated = await accountService.changePassword(user.email, payload);
      setUser(updated);
      return updated;
    },
    [user?.email]
  );

  const updatePreferences = useCallback(
    async (prefs) => {
      if (!user?.email) throw new Error('Not signed in');
      const updated = await accountService.updatePreferences(user.email, prefs);
      setUser(updated);
      return updated;
    },
    [user?.email]
  );

  const deleteAccount = useCallback(async () => {
    if (!user?.email) return;
    await accountService.deleteAccount(user.email);
    setUser(null);
    setAccountBookings([]);
    setOrders([]);
    setRentals([]);
  }, [user?.email]);

  const cancelBooking = useCallback(
    async (bookingId) => {
      const localBooking = area.bookings.find((b) => b.id === bookingId);
      if (localBooking) {
        const cancellationMessage = getBookingCancellationMessage(
          localBooking.dateStr,
          localBooking.startHour
        );
        if (cancellationMessage) throw new Error(cancellationMessage);
        area.cancelBooking(bookingId);
        return;
      }
      if (!user?.email) return;
      const next = await accountService.cancelBooking(user.email, bookingId);
      setAccountBookings(next);
    },
    [area, user?.email]
  );

  const rescheduleBooking = useCallback(
    async (bookingId, updates) => {
      if (!user?.email) return;
      const next = await accountService.rescheduleBooking(
        user.email,
        bookingId,
        updates
      );
      setAccountBookings(next);
    },
    [user?.email]
  );

  const cancelOrder = useCallback(
    async (orderId) => {
      if (!user?.email) return [];
      const next = await accountService.cancelOrder(user.email, orderId);
      setOrders(next);
      await refreshDashboard({ silent: true });
      return next;
    },
    [user?.email, refreshDashboard]
  );

  const cancelPendingRent = useCallback(
    async (rentKey) => {
      if (!user?.email) return [];
      const next = await accountService.cancelPendingRent(user.email, rentKey);
      setRentals(next);
      await refreshDashboard({ silent: true });
      return next;
    },
    [user?.email, refreshDashboard]
  );

  const checkRenewalEligibility = useCallback(
    (rentKey, weeks = 1) => {
      if (!user?.email) {
        return { eligible: false, reason: 'auth', message: 'Please sign in first.' };
      }
      const apiRent = rentals.find((rent) => rent.rentKey === rentKey);
      if (apiRent?.source === 'api') {
        const status = apiRent.displayStatus || apiRent.status || '';
        if (!apiRent.canRenew || status === 'Cancelled') {
          return {
            eligible: false,
            reason: status === 'Cancelled' ? 'cancelled' : 'not-rentable',
            message:
              status === 'Cancelled'
                ? 'Cancelled rentals cannot be renewed.'
                : status === 'Pending Start'
                  ? 'This rental has not started yet.'
                  : 'Renewals are unavailable for this rental.',
          };
        }
        const todayIso = getTodayIso();
        const endDate = String(apiRent.endDate || '').slice(0, 10);
        const baseDate = endDate && endDate >= todayIso ? endDate : todayIso;
        const weeklyPrice = Number(apiRent.weeklyPrice || 0);
        const normalizedWeeks = Math.max(1, Math.trunc(Number(weeks) || 1));
        return {
          eligible: true,
          rent: apiRent,
          newStartDate: baseDate,
          newEndDate: offsetIso(normalizedWeeks * 7, baseDate),
          weeklyPrice,
          totalPrice: Number((weeklyPrice * normalizedWeeks).toFixed(2)),
          extendsExistingRent: true,
        };
      }
      return accountService.checkRenewalEligibility(user.email, rentKey, weeks);
    },
    [user?.email, rentals]
  );

  const renewRent = useCallback(
    async (rentKey, { weeks, paymentMethod }) => {
      if (!user?.email) throw new Error('Please sign in first.');
      const res = await accountService.renewRent(user.email, rentKey, {
        weeks,
        paymentMethod,
      });
      setOrders(res.orders);
      setRentals(res.rentals);
      await refreshDashboard({ silent: true });
      setClockTick((t) => t + 1);
      return res;
    },
    [user?.email, refreshDashboard]
  );

  const checkoutCartOrder = useCallback(
    async ({ cartItems, paymentMethod }) => {
      if (!user?.email) {
        throw new Error('Please sign in to complete checkout.');
      }
      const res = await accountService.checkoutCartOrder(user.email, {
        cartItems,
        paymentMethod,
      });
      setOrders(res.orders);
      setRentals(res.rentals);
      setAccountBookings(res.bookings);
      return res;
    },
    [user?.email]
  );

  const returnOrder = useCallback(
    async (orderId) => {
      if (!user?.email) return;
      const next = await accountService.returnOrder(user.email, orderId);
      setOrders(next);
    },
    [user?.email]
  );

  const loadSampleActivity = useCallback(async () => {
    if (!user?.email) return;
    const data = await accountService.loadSampleDataForUser(user.email);
    setAccountBookings(data.bookings);
    setOrders(data.orders);
    setRentals(data.rentals);
  }, [user?.email]);

  const bookings = useMemo(() => {
    const knownIds = new Set(accountBookings.map((b) => b.id));
    const cartBookings = area.bookings.filter((b) => !knownIds.has(b.id));
    return [...cartBookings, ...accountBookings];
  }, [area.bookings, accountBookings]);

  const sellerSummary = useMemo(
    () => computeDerivedListingStats(sellerListings),
    [sellerListings]
  );

  const initials = useMemo(() => {
    if (!user?.name) return 'AR';
    const parts = user.name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }, [user?.name]);

  return (
    <AuthContext.Provider
      value={{
        user,
        impersonation,
        initials,
        isAuthenticated: Boolean(user),
        authReady,
        dashboardLoading,
        dashboardError,
        bookings,
        orders,
        rentals,
        expiryNotices,
        todayIso,
        dismissExpiryNotice,
        sellerListings,
        sellerSummary,
        salesLoading,
        salesError,
        signIn,
        signUp,
        signOut,
        viewAsAdmin,
        returnToSystemAdmin,
        refreshDashboard,
        refreshSales,
        submitSellListing,
        updateSellListing,
        deleteSellListing,
        updateProfile,
        syncBackendUser,
        changePassword,
        updatePreferences,
        deleteAccount,
        cancelBooking,
        rescheduleBooking,
        cancelOrder,
        cancelPendingRent,
        checkRenewalEligibility,
        renewRent,
        checkoutCartOrder,
        returnOrder,
        loadSampleActivity,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
