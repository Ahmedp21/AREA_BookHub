import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { HOBBY_CATEGORIES } from '../data/hobbyData';
import { hobbyService } from '../services/hobbyService';
import { useAuth } from './AuthContext';

const HobbyContext = createContext(null);

export function HobbyProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const [tableBookings, setTableBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [venueTick, setVenueTick] = useState(0);

  useEffect(() => {
    const sync = () => setVenueTick((t) => t + 1);
    window.addEventListener('area:venues-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('area:venues-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const hubs = useMemo(() => hobbyService.getHubs(), [venueTick]);
  const rooms = useMemo(() => hobbyService.getRooms(), [venueTick]);
  const listedBookings = useMemo(() => hobbyService.getListedBookings(), [venueTick]);

  const refreshHobbyHub = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const bookings =
        isAuthenticated && user?.email
          ? await hobbyService.getUserHobbyBookings(user.email)
          : [];
      setTableBookings(bookings);
    } catch (err) {
      setError(err.message || 'Unable to load Hobby Hub data right now.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.email]);

  useEffect(() => {
    refreshHobbyHub();
  }, [refreshHobbyHub]);

  const createHobbyBooking = useCallback(
    async (payload) => {
      if (!user?.email) {
        throw new Error('Please sign in to reserve a Hobby Table.');
      }
      const record = await hobbyService.createHobbyBooking(user.email, payload);
      setTableBookings((prev) => [record, ...prev]);
      return record;
    },
    [user?.email]
  );

  /** Deletes Booking directly from storage so Available_Places and Equipment restore automatically. */
  const cancelTableBooking = useCallback(
    async (bookingId) => {
      if (!user?.email) return [];
      const next = await hobbyService.deleteHobbyBooking(user.email, bookingId);
      setTableBookings(next);
      return next;
    },
    [user?.email]
  );

  const value = useMemo(
    () => ({
      categories: HOBBY_CATEGORIES,
      hubs,
      rooms,
      listedBookings,
      tableBookings,
      loading,
      error,
      refreshHobbyHub,
      createHobbyBooking,
      cancelTableBooking,
    }),
    [
      hubs,
      rooms,
      listedBookings,
      tableBookings,
      loading,
      error,
      refreshHobbyHub,
      createHobbyBooking,
      cancelTableBooking,
    ]
  );

  return <HobbyContext.Provider value={value}>{children}</HobbyContext.Provider>;
}

export function useHobby() {
  const ctx = useContext(HobbyContext);
  if (!ctx) throw new Error('useHobby must be used inside HobbyProvider');
  return ctx;
}
