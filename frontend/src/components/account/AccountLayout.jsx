import { useEffect, useState } from 'react';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { useHobby } from '../../context/HobbyContext';
import { useRouter } from '../../context/RouterContext';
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

  const activeBookingCount = bookings.length;
  const tableCount = tableBookings.length;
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
