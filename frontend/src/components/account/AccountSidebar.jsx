import {
  BookOpen,
  CalendarCheck,
  CreditCard,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  MessageSquareWarning,
  Settings,
  Tag,
} from 'lucide-react';
import { Link, useRouter } from '../../context/RouterContext';
import styles from './AccountSidebar.module.css';

export const ACCOUNT_NAV_ITEMS = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/account/card', label: "Reader's Card", icon: CreditCard },
  { to: '/account/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/account/rooms', label: 'My Room Bookings', icon: LayoutGrid },
  { to: '/account/orders', label: 'Orders & Lendings', icon: BookOpen },
  { to: '/account/sales', label: 'My Listings', icon: Tag },
  { to: '/account/complaints', label: 'Complaints', icon: MessageSquareWarning },
  { to: '/account/settings', label: 'Settings', icon: Settings },
];

/**
 * Responsive account sub-navigation: vertical sidebar on desktop,
 * horizontal scrollable tabs on mobile.
 */
export default function AccountSidebar({
  user,
  initials,
  activeBookingCount = 0,
  tableCount = 0,
  overdueCount = 0,
  listingCount = 0,
  complaintCount = 0,
  onSignOut,
}) {
  const { pathname } = useRouter();

  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

  const isActive = (item) => {
    if (item.exact) return normalizedPath === item.to;
    if (item.to === '/account/sales') {
      return normalizedPath.startsWith('/account/sales') || normalizedPath.startsWith('/account/listings');
    }
    if (item.to === '/account/orders') {
      return normalizedPath.startsWith('/account/orders') || normalizedPath === '/account/order';
    }
    return normalizedPath.startsWith(item.to);
  };

  return (
    <aside className={styles.aside} aria-label="Account sections">
      <div className={styles.profileSnippet}>
        {user?.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.name}
            className={styles.avatarImg}
          />
        ) : (
          <div
            className={`${styles.avatarCircle} ${
              styles[`tone_${user?.avatarColor || 'sage'}`]
            }`}
            aria-hidden="true"
          >
            {initials}
          </div>
        )}
        <div className={styles.profileText}>
          <p className={styles.name}>{user?.name}</p>
          <p className={styles.memberId}>{user?.readerCard?.memberId}</p>
        </div>
      </div>

      <nav className={styles.nav} aria-label="Account navigation">
        {ACCOUNT_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);
          const count =
            item.to === '/account/bookings'
              ? activeBookingCount
              : item.to === '/account/rooms'
                ? tableCount
                : item.to === '/account/orders' && overdueCount > 0
                  ? overdueCount
                  : item.to === '/account/sales' && listingCount > 0
                    ? listingCount
                    : item.to === '/account/complaints' && complaintCount > 0
                      ? complaintCount
                      : 0;

          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={`${styles.navItem} ${active ? styles.navItemActive : ''}`}
            >
              <Icon size={17} aria-hidden="true" />
              <span className={styles.navLabel}>{item.label}</span>
              {count > 0 && (
                <span
                  className={`${styles.pill} ${
                    item.to === '/account/orders' ? styles.pillDanger : ''
                  }`}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {onSignOut && (
        <button type="button" onClick={onSignOut} className={styles.signOutBtn}>
          <LogOut size={16} aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      )}
    </aside>
  );
}
