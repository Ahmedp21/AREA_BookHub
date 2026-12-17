import { useEffect, useState } from 'react';
import {
  Bell,
  CircleUserRound,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  X,
} from 'lucide-react';
import areaLogo from '../../assets/area-logo.png';
import { normalizeRole, ROLES } from '../../config/roles';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../context/RouterContext';
import styles from './DashboardShell.module.css';

function resolveBadgeTone(label) {
  const low = String(label || '').toLowerCase();
  if (
    [
      'active',
      'verified',
      'approved',
      'available',
      'confirmed',
      'resolved',
      'paid',
      'completed',
      'on time',
      'open',
      'excellent',
      'good',
      'returned',
      'platform oversight',
    ].includes(low)
  ) {
    return 'sage';
  }
  if (
    [
      'pending',
      'due soon',
      'low stock',
      'processing',
      'worn',
      'needs care',
      'paused',
      'medium',
    ].includes(low)
  ) {
    return 'amber';
  }
  if (['in review', 'in progress', 'reserved', 'needs info', 'info', 'low'].includes(low)) {
    return 'info';
  }
  if (
    [
      'suspended',
      'rejected',
      'overdue',
      'conflict',
      'high',
      'flagged duplicate',
      'lost',
      'damaged',
      'out of stock',
      'unpaid',
      'under maintenance',
      'maintenance',
    ].includes(low)
  ) {
    return 'danger';
  }
  return 'muted';
}

const TONE_STYLES = {
  sage: {
    backgroundColor: 'var(--adm-sage)',
    color: 'var(--adm-sage-fg)',
    borderColor: 'color-mix(in oklch, var(--adm-sage-fg) 18%, transparent)',
  },
  amber: {
    backgroundColor: 'var(--adm-amber-soft)',
    color: 'var(--adm-amber-soft-fg)',
    borderColor: 'color-mix(in oklch, var(--adm-amber) 32%, transparent)',
  },
  info: {
    backgroundColor: 'var(--adm-info-soft)',
    color: 'var(--adm-info)',
    borderColor: 'color-mix(in oklch, var(--adm-info) 25%, transparent)',
  },
  danger: {
    backgroundColor: 'color-mix(in oklch, var(--adm-danger) 12%, transparent)',
    color: 'var(--adm-danger)',
    borderColor: 'color-mix(in oklch, var(--adm-danger) 25%, transparent)',
  },
  muted: {
    backgroundColor: 'var(--adm-muted)',
    color: 'var(--adm-muted-fg)',
    borderColor: 'var(--adm-border)',
  },
};

export function StatusBadge({ label, tone, className = '' }) {
  const resolved = tone || resolveBadgeTone(label);
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        borderRadius: '9999px',
        border: '1px solid',
        padding: '2px 10px',
        fontSize: '0.75rem',
        fontWeight: 500,
        whiteSpace: 'nowrap',
        ...TONE_STYLES[resolved],
      }}
    >
      {label}
    </span>
  );
}

export function StatCard({ label, value, sublabel, icon }) {
  return (
    <div
      style={{
        borderRadius: '1rem',
        border: '1px solid var(--adm-border)',
        backgroundColor: 'var(--adm-card)',
        padding: '1rem',
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.04)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '0.5rem',
        }}
      >
        <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--adm-muted-fg)' }}>
          {label}
        </span>
        {icon && <span style={{ color: 'var(--adm-muted-fg)' }}>{icon}</span>}
      </div>
      <p
        style={{
          marginTop: '0.5rem',
          fontFamily: 'var(--adm-font-serif)',
          fontSize: '1.5rem',
          fontWeight: 600,
          letterSpacing: '-0.02em',
          color: 'var(--adm-fg)',
        }}
      >
        {value}
      </p>
      {sublabel && (
        <p style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: 'var(--adm-muted-fg)' }}>
          {sublabel}
        </p>
      )}
    </div>
  );
}

export function ProtectedSystemAdminRoute({ children }) {
  const { authReady, isAuthenticated, user } = useAuth();
  const { notify } = useArea();
  const { pathname, search, navigate } = useRouter();

  const role = normalizeRole(user);

  useEffect(() => {
    if (!authReady) return;
    if (!isAuthenticated) {
      const target = `${pathname}${search || ''}`;
      navigate(`/auth?mode=signin&redirect=${encodeURIComponent(target)}`, {
        replace: true,
      });
      return;
    }
    if (role !== ROLES.SYSTEM_ADMIN) {
      notify('Access denied: System Administrator privileges required.', 'error');
      navigate('/account', { replace: true });
    }
  }, [authReady, isAuthenticated, role, pathname, search, navigate, notify]);

  if (!authReady) {
    return (
      <div style={{ padding: '4rem 2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Verifying System Administrator session...
      </div>
    );
  }

  if (!isAuthenticated || role !== ROLES.SYSTEM_ADMIN) {
    return null;
  }

  return children;
}

export default function DashboardShell({
  roleTitle = 'System Administrator',
  contextBadge = 'Platform Oversight',
  navItems = [],
  activeSection,
  onSelectSection,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search users, libraries, hubs...',
  notifications = [],
  onMarkAllRead,
  children,
}) {
  const { navigate } = useRouter();
  const { theme, toggleTheme, notify } = useArea();
  const { user, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleSignOut = async () => {
    setProfileOpen(false);
    await signOut();
    notify('Signed out of System Administrator');
    navigate('/');
  };

  const renderNav = (isCollapsed) => (
    <nav className={styles.nav} aria-label={`${roleTitle} navigation`}>
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            title={isCollapsed ? item.label : undefined}
            onClick={() => {
              onSelectSection(item.id);
              setMobileOpen(false);
            }}
            className={`${styles.navItem} ${isActive ? styles.navItemActive : ''} ${
              isCollapsed ? styles.navItemCollapsed : ''
            }`}
          >
            <Icon size={16} style={{ flexShrink: 0 }} />
            {!isCollapsed && (
              <span
                style={{
                  flex: 1,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.label}
              </span>
            )}
            {!isCollapsed && item.badge !== undefined && item.badge > 0 && (
              <span className={`${styles.navBadge} ${isActive ? styles.navBadgeActive : ''}`}>
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className={styles.admRoot}>
      <aside className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ''}`}>
        <div className={styles.sidebarHeader}>
          <div className={styles.brandWrap}>
            <img
              src={areaLogo}
              alt="AREA Bookstore logo"
              className={styles.brandLogo}
            />
            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <span className={styles.brandSub}>BOOKSTORE</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={styles.collapseBtn}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        {!collapsed && (
          <div className={styles.roleBanner}>
            <p className={styles.roleBannerTitle}>{roleTitle}</p>
            <p className={styles.roleBannerMotto}>
              Activities · Reading · Entertainment · Aspire
            </p>
          </div>
        )}

        {renderNav(collapsed)}
      </aside>

      {mobileOpen && (
        <div className={styles.mobileDrawerOverlay}>
          <div className={styles.mobileBackdrop} onClick={() => setMobileOpen(false)} />
          <aside className={styles.mobileDrawer}>
            <div className={styles.sidebarHeader} style={{ padding: '0 1rem' }}>
              <div className={styles.brandWrap}>
                <img src={areaLogo} alt="AREA logo" className={styles.brandLogo} />
                <div>
                  <span className={styles.brandSub}>{roleTitle}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close sidebar"
                className={styles.collapseBtn}
              >
                <X size={16} />
              </button>
            </div>
            {renderNav(false)}
          </aside>
        </div>
      )}

      <div className={styles.mainCol}>
        <header className={styles.topbar}>
          <div className={styles.topbarRow}>
            <div className={styles.topbarLeft}>
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className={styles.mobileMenuBtn}
              >
                <Menu size={16} />
              </button>

              <div className={styles.searchWrap}>
                <Search size={16} className={styles.searchIcon} />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className={styles.searchInput}
                />
              </div>

              <StatusBadge label={contextBadge} tone="sage" />
            </div>

            <div className={styles.topbarRight}>
              {typeof onSearchChange === 'function' && (
                <button
                  type="button"
                  onClick={() => setMobileSearchOpen((o) => !o)}
                  aria-label="Toggle search"
                  aria-expanded={mobileSearchOpen}
                  className={`${styles.iconSquareBtn} ${styles.mobileSearchToggle}`}
                >
                  <Search size={16} />
                </button>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle color theme"
                className={styles.iconSquareBtn}
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className={styles.iconSquareBtn}
              >
                <Bell size={16} />
                {unreadCount > 0 && <span className={styles.notifCount}>{unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className={styles.popoverMenu} style={{ width: '20rem', padding: '0.75rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingBottom: '0.5rem',
                    }}
                  >
                    <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Notifications</span>
                    <button
                      type="button"
                      onClick={() => onMarkAllRead?.()}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--adm-primary)',
                        fontSize: '0.75rem',
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      Mark all read
                    </button>
                  </div>
                  <div style={{ maxHeight: '16rem', overflowY: 'auto', display: 'grid', gap: '0.5rem' }}>
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        style={{
                          borderRadius: '0.75rem',
                          border: '1px solid var(--adm-border)',
                          padding: '0.625rem',
                          fontSize: '0.75rem',
                          background: !n.read ? 'color-mix(in oklch, var(--adm-secondary) 50%, transparent)' : 'transparent',
                        }}
                      >
                        <p style={{ fontWeight: 600 }}>{n.title}</p>
                        <p style={{ marginTop: '2px', color: 'var(--adm-muted-fg)' }}>{n.detail}</p>
                        <p style={{ marginTop: '4px', fontSize: '11px', color: 'var(--adm-muted-fg)' }}>
                          {n.time}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className={styles.profileBtn}
              >
                <CircleUserRound size={20} style={{ color: 'var(--adm-primary)' }} />
                <div className={styles.profileMeta}>
                  <span
                    style={{
                      display: 'block',
                      maxWidth: '7.5rem',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                    }}
                  >
                    {user?.name || 'Clara Bennett'}
                  </span>
                  <span style={{ display: 'block', fontSize: '10px', color: 'var(--adm-muted-fg)' }}>
                    {roleTitle}
                  </span>
                </div>
              </button>

              {profileOpen && (
                <div className={styles.popoverMenu} style={{ width: '14rem', padding: '0.5rem' }}>
                  <div
                    style={{
                      borderBottom: '1px solid var(--adm-border)',
                      padding: '0.5rem 0.625rem',
                    }}
                  >
                    <p style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                      {user?.name || 'Clara Bennett'}
                    </p>
                    <p style={{ fontSize: '11px', color: 'var(--adm-muted-fg)' }}>
                      {user?.email || ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSection('notifications');
                      setProfileOpen(false);
                    }}
                    style={{
                      marginTop: '0.25rem',
                      display: 'flex',
                      width: '100%',
                      alignItems: 'center',
                      gap: '0.5rem',
                      borderRadius: '0.5rem',
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--adm-fg)',
                      padding: '0.5rem 0.625rem',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    <CircleUserRound size={14} />
                    <span>Profile &amp; Notifications</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    style={{
                      display: 'flex',
                      width: '100%',
                      alignItems: 'center',
                      gap: '0.5rem',
                      borderRadius: '0.5rem',
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--adm-danger)',
                      padding: '0.5rem 0.625rem',
                      fontSize: '0.75rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                    }}
                  >
                    <LogOut size={14} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
            </div>
          </div>

          {typeof onSearchChange === 'function' && mobileSearchOpen && (
            <div className={styles.mobileSearchRow}>
              <div style={{ position: 'relative' }}>
                <Search size={16} className={styles.searchIcon} />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  className={styles.searchInput}
                />
              </div>
            </div>
          )}
        </header>

        <main className={styles.mainInner}>{children}</main>
      </div>
    </div>
  );
}
