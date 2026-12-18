import { useEffect, useState } from 'react';
import { isAdminRole } from '../../config/roles';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { useHobby } from '../../context/HobbyContext';
import { useRouter } from '../../context/RouterContext';
import { hasApiToken } from '../../services/apiClient';
import { clientService } from '../../services/clientService';
import { systemAdminService } from '../../services/systemAdminService';
import AccountSidebar from './AccountSidebar';
import styles from './AccountLayout.module.css';

/**
 * Shared layout shell for all signed-in Account dashboard views.
 */
export default function AccountLayout({
  title,
  subtitle,
  headerAction,
  children,
}) {
  const {
    user,
    initials,
    bookings,
    expiryNotices,
    sellerSummary,
    signOut,
  } = useAuth();
  const { tableBookings } = useHobby();
  const { notify } = useArea();
  const { navigate } = useRouter();
  const [complaintCount, setComplaintCount] = useState(0);
  const [apiCounts, setApiCounts] = useState(null);

  useEffect(() => {
    if (!user?.email || isAdminRole(user) || !hasApiToken()) {
      setApiCounts(null);
      return undefined;
    }
    let active = true;
    const syncBookings = () => {
      clientService
        .getMyBookings()
        .then((res) => {
          if (!active) return;
          setApiCounts({
            reading: res?.readingSpaces?.length ?? 0,
            hobby: res?.hobbyRooms?.length ?? 0,
          });
        })
        .catch(() => {
          // Keep existing count if background badge refresh fails.
        });
    };
    syncBookings();
    window.addEventListener('area:bookings-updated', syncBookings);
    return () => {
      active = false;
      window.removeEventListener('area:bookings-updated', syncBookings);
    };
  }, [user]);

  useEffect(() => {
    const sync = () => {
      if (!user?.email) {
        setComplaintCount(0);
        return;
      }
      const active = systemAdminService
        .getUserComplaints(user.email)
        .filter((c) => c.status === 'Open' || c.status === 'In review');
      setComplaintCount(active.length);
    };
    sync();
    window.addEventListener('area:complaints-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('area:complaints-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, [user?.email]);

  const activeBookingCount = apiCounts ? apiCounts.reading : bookings.length;
  const tableCount = apiCounts ? apiCounts.hobby : tableBookings.length;
  const overdueCount = expiryNotices.filter((n) => !n.dismissed).length;
  const listingCount = sellerSummary?.activeListings || 0;

  const handleSignOut = async () => {
    await signOut();
    notify('You have signed out');
    navigate('/account');
  };

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div>
          <p className={styles.kicker}>AREA · Reader Dashboard</p>
          <h1 className={styles.title}>{title || `Welcome back, ${user?.name}`}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {headerAction && <div className={styles.headerAction}>{headerAction}</div>}
      </header>

      <div className={styles.shell}>
        <AccountSidebar
          user={user}
          initials={initials}
          activeBookingCount={activeBookingCount}
          tableCount={tableCount}
          overdueCount={overdueCount}
          listingCount={listingCount}
          complaintCount={complaintCount}
          onSignOut={handleSignOut}
        />
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
