import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User,
} from 'lucide-react';
import areaLogo from '../../assets/area-logo.png';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../context/RouterContext';
import styles from './AdminTheme.module.css';

/**
 * Unified sticky header shared across System Admin, Library Admin, and Hub Admin.
 */
export default function AdminHeader({
  roleBadge,
  pageTitle,
  breadcrumb,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search...',
  notifications = [],
  onMarkAllRead,
  onOpenMobileMenu,
  onSelectProfile,
  onSelectSettings,
}) {
  const { theme, toggleTheme, notify } = useArea();
  const { user, initials, signOut } = useAuth();
  const { navigate } = useRouter();

  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const rightRef = useRef(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!notifOpen && !menuOpen) return undefined;
    const onOutside = (e) => {
      if (rightRef.current && !rightRef.current.contains(e.target)) {
        setNotifOpen(false);
        setMenuOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [notifOpen, menuOpen]);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    notify(`Signed out of ${roleBadge}`);
    navigate('/auth?mode=signin');
  };

  return (
    <header className={styles.header}>
      <div className={styles.headerRow}>
        <div className={styles.headerLeft}>
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open admin navigation"
            className={styles.hamburgerBtn}
          >
            <Menu size={18} />
          </button>

          <div className={styles.headerIdentity}>
            <img
              src={areaLogo}
              alt="AREA logo"
              className={styles.headerLogo}
            />
            <div className={styles.headerTitleStack}>
              <div className={styles.headerBrandRow}>
                <span className={styles.headerWordmark}>AREA</span>
                <span className={styles.roleBadge}>{roleBadge}</span>
              </div>
              <span className={styles.breadcrumb} title={breadcrumb || pageTitle}>
                {breadcrumb || pageTitle}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.headerRight} ref={rightRef}>
          {typeof onSearchChange === 'function' && (
            <>
              <div className={styles.headerSearchWrap}>
                <Search size={15} className={styles.headerSearchIcon} aria-hidden="true" />
                <input
                  type="search"
                  value={searchValue || ''}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className={styles.headerSearchInput}
                />
              </div>
              <button
                type="button"
                onClick={() => setMobileSearchOpen((o) => !o)}
                aria-label="Toggle search"
                aria-expanded={mobileSearchOpen}
                className={`${styles.iconBtn} ${styles.headerMobileSearchBtn}`}
              >
                <Search size={17} />
              </button>
            </>
          )}

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          className={styles.iconBtn}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setMenuOpen(false);
            }}
            aria-label={`Notifications (${unreadCount} unread)`}
            aria-expanded={notifOpen}
            className={styles.iconBtn}
          >
            <Bell size={17} />
            {unreadCount > 0 && <span className={styles.notifBadge}>{unreadCount}</span>}
          </button>

          {notifOpen && (
            <div className={styles.popover} role="region" aria-label="Notifications">
              <div className={styles.popoverHeader}>
                <strong style={{ fontSize: '0.86rem' }}>Notifications</strong>
                {onMarkAllRead && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--area-amber-dark)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div style={{ maxHeight: '16rem', overflowY: 'auto', display: 'grid', gap: '0.45rem', marginTop: '0.5rem' }}>
                {notifications.length === 0 ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '0.5rem' }}>
                    All caught up.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: '0.55rem 0.65rem',
                        borderRadius: '12px',
                        border: '1px solid var(--border)',
                        background: !n.read ? 'var(--surface-2)' : 'transparent',
                        fontSize: '0.78rem',
                      }}
                    >
                      <p style={{ fontWeight: 600 }}>{n.title}</p>
                      <p style={{ color: 'var(--text-muted)', marginTop: '2px' }}>{n.detail}</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.7rem', marginTop: '3px' }}>
                        {n.time}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => {
              setMenuOpen((o) => !o);
              setNotifOpen(false);
            }}
            aria-label="Admin user menu"
            aria-expanded={menuOpen}
            className={styles.userBtn}
          >
            <span className={styles.userAvatar} aria-hidden="true">
              {initials}
            </span>
            <span className={styles.userMeta}>
              <span className={styles.userName}>{user?.name || roleBadge}</span>
              <span className={styles.userRole}>{roleBadge}</span>
            </span>
          </button>

          {menuOpen && (
            <div className={styles.popover} style={{ width: '14.5rem' }} role="menu">
              <div className={styles.popoverHeader} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '2px' }}>
                <strong style={{ fontSize: '0.84rem' }}>{user?.name}</strong>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  {user?.email}
                </span>
              </div>

              {onSelectProfile && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectProfile();
                    setMenuOpen(false);
                  }}
                  className={styles.menuItem}
                >
                  <User size={15} aria-hidden="true" />
                  <span>Profile</span>
                </button>
              )}

              {onSelectSettings && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectSettings();
                    setMenuOpen(false);
                  }}
                  className={styles.menuItem}
                >
                  <Settings size={15} aria-hidden="true" />
                  <span>Settings</span>
                </button>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                className={`${styles.menuItem} ${styles.menuItemDanger}`}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
        </div>
      </div>

      {typeof onSearchChange === 'function' && mobileSearchOpen && (
        <div className={styles.headerMobileSearchRow}>
          <div style={{ position: 'relative' }}>
            <Search size={15} className={styles.headerSearchIcon} aria-hidden="true" />
            <input
              type="search"
              value={searchValue || ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className={styles.headerSearchInput}
            />
          </div>
        </div>
      )}
    </header>
  );
}
