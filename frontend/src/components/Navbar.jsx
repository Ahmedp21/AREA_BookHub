import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Palette,
  ShoppingBag,
  Sun,
  Tag,
  User,
  X,
} from 'lucide-react';
import areaLogo from '../assets/area-logo.png';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';
import styles from './Navbar.module.css';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/books', label: 'Books' },
  { to: '/reading-spaces', label: 'Reading Spaces' },
  { to: '/hobby-hub', label: 'Hobby Hub', icon: Palette },
  { to: '/sell', label: 'Sell a Book' },
];

export default function Navbar() {
  const { pathname, navigate } = useRouter();
  const { cartCount, theme, toggleTheme, notify } = useArea();
  const {
    user,
    initials,
    isAuthenticated,
    expiryNotices,
    dismissExpiryNotice,
    signOut,
  } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const headerRef = useRef(null);
  const menuRef = useRef(null);
  const bellRef = useRef(null);

  const activeNotices = useMemo(
    () => (expiryNotices || []).filter((n) => !n.dismissed),
    [expiryNotices]
  );

  const isHome = pathname === '/';

  useEffect(() => {
    let rafId = 0;
    const updateScroll = () => {
      rafId = 0;
      setScrolled(window.scrollY > 40);
    };
    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    };
    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    setBellOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMobileNavOpen(false);
      }
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileNavOpen(false);
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleSignOut = async () => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    await signOut();
    notify('Signed out of AREA');
    if (pathname.startsWith('/account')) {
      navigate('/account');
    }
  };

  const isActive = (to) => {
    if (to === '/') return pathname === '/';
    if (to === '/sell') {
      return pathname.startsWith('/sell');
    }
    return pathname.startsWith(to);
  };

  const transparent = isHome && !scrolled;

  return (
    <header
      ref={headerRef}
      className={`${styles.header} ${isHome ? styles.headerHome : ''} ${transparent
        ? styles.headerTransparent
        : `${styles.headerSolid} ${scrolled ? styles.headerScrolled : ''}`
        }`}
    >
      <div className={styles.inner}>
        <Link to="/" className={styles.brand}>
          <img
            src={areaLogo}
            alt="AREA — Online Library & Hobby Hub"
            className={`${styles.logoImg} ${transparent ? styles.logoImgLight : ''}`}
          />
          <span
            className={`${styles.brandTagline} ${transparent ? styles.brandTaglineLight : ''
              }`}
          >
            Online Library &amp; Hobby Hub
          </span>
        </Link>

        <nav className={styles.desktopNav} aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            const active = isActive(item.to);
            const NavIcon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`${styles.navLink} ${transparent ? styles.navLinkLight : ''
                  } ${active
                    ? transparent
                      ? styles.navLinkLightActive
                      : styles.navLinkActive
                    : ''
                  }`}
              >
                {NavIcon && <NavIcon size={15} aria-hidden="true" />}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.actions}>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to night mode'
            }
            title={theme === 'dark' ? 'Light Mode' : 'Night Mode'}
            className={`${styles.iconBtn} ${transparent ? styles.iconBtnLight : ''
              }`}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <Link
            to="/cart"
            aria-label={`Shopping cart with ${cartCount} items`}
            className={`${styles.iconBtn} ${transparent ? styles.iconBtnLight : ''
              } ${isActive('/cart') ? styles.iconBtnActive : ''}`}
          >
            <ShoppingBag size={18} />
            {cartCount > 0 && <span className={styles.badge}>{cartCount}</span>}
          </Link>

          {isAuthenticated && (
            <div className={styles.userMenuWrap} ref={bellRef}>
              <button
                type="button"
                onClick={() => setBellOpen((prev) => !prev)}
                aria-expanded={bellOpen}
                aria-label={`Due date notifications (${activeNotices.length})`}
                className={`${styles.iconBtn} ${transparent ? styles.iconBtnLight : ''
                  }`}
              >
                <Bell size={18} />
                {activeNotices.length > 0 && (
                  <span className={styles.badge}>{activeNotices.length}</span>
                )}
              </button>

              {bellOpen && (
                <div
                  role="region"
                  aria-label="Rental expiry notices"
                  className={styles.dropdown}
                  style={{ width: 290 }}
                >
                  <div className={styles.dropdownHeader}>
                    <p className={styles.dropdownName}>Due-Date Notices</p>
                    <p className={styles.dropdownEmail}>
                      Computed from Rent.End_Date
                    </p>
                  </div>
                  {activeNotices.length === 0 ? (
                    <p style={{ padding: '10px 12px', fontSize: '0.82rem', color: 'var(--area-text-medium)' }}>
                      No rentals due soon or expired.
                    </p>
                  ) : (
                    activeNotices.map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: 10,
                          background: 'var(--area-bg-soft)',
                          marginBottom: 6,
                          fontSize: '0.8rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <span style={{ color: 'var(--area-text-primary)', fontWeight: 600 }}>
                          {n.message}
                        </span>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                          <Link
                            to="/account/orders"
                            onClick={() => setBellOpen(false)}
                            style={{ color: 'var(--area-amber-dark)', fontWeight: 700, textDecoration: 'none' }}
                          >
                            Orders &amp; Renew
                          </Link>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissExpiryNotice(n.id);
                            }}
                            style={{
                              border: '1px solid var(--area-border-dark)',
                              background: 'var(--area-bg-white)',
                              color: 'var(--area-text-primary)',
                              cursor: 'pointer',
                              fontSize: '0.76rem',
                              fontWeight: 600,
                              padding: '4px 10px',
                              borderRadius: 999,
                            }}
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {isAuthenticated ? (
            <div className={styles.userMenuWrap} ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                aria-label="Open user menu"
                className={`${styles.userTrigger} ${transparent ? styles.userTriggerLight : ''
                  }`}
              >
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className={styles.userAvatarImg}
                  />
                ) : (
                  <span
                    className={`${styles.userInitials} ${styles[`tone_${user?.avatarColor || 'sage'}`]
                      }`}
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                )}
                <span className={styles.userName}>{user?.name?.split(' ')[0]}</span>
                <ChevronDown
                  size={14}
                  className={`${styles.chevron} ${menuOpen ? styles.chevronOpen : ''}`}
                  aria-hidden="true"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className={styles.dropdown}
                >
                  <div className={styles.dropdownHeader}>
                    <p className={styles.dropdownName}>{user?.name}</p>
                    <p className={styles.dropdownEmail}>{user?.email}</p>
                  </div>

                  <Link
                    to="/account"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className={styles.dropdownItem}
                  >
                    <User size={15} aria-hidden="true" />
                    <span>My Account</span>
                  </Link>
                  <Link
                    to="/account/bookings"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className={styles.dropdownItem}
                  >
                    <CalendarCheck size={15} aria-hidden="true" />
                    <span>My Bookings</span>
                  </Link>
                  <Link
                    to="/account/rooms"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className={styles.dropdownItem}
                  >
                    <LayoutGrid size={15} aria-hidden="true" />
                    <span>My Room Bookings</span>
                  </Link>
                  <Link
                    to="/account/orders"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className={styles.dropdownItem}
                  >
                    <BookOpen size={15} aria-hidden="true" />
                    <span>My Orders</span>
                  </Link>
                  <Link
                    to="/account/sales"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className={styles.dropdownItem}
                  >
                    <Tag size={15} aria-hidden="true" />
                    <span>My Listings</span>
                  </Link>

                  <div className={styles.dropdownDivider} />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className={`${styles.dropdownItem} ${styles.dropdownSignOut}`}
                  >
                    <LogOut size={15} aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className={styles.authBtnRow}>
              <Link
                to="/auth?mode=signin"
                className={`${styles.signInBtn} ${transparent ? styles.signInBtnLight : ''
                  }`}
              >
                Sign In
              </Link>
              <Link to="/auth?mode=signup" className={styles.signUpBtn}>
                Sign Up
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-expanded={mobileNavOpen}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className={`${styles.menuToggle} ${transparent ? styles.iconBtnLight : ''
              }`}
          >
            {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileNavOpen && (
        <div className={styles.mobileDrawer}>
          <nav className={styles.mobileNav} aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => {
              const active = isActive(item.to);
              const NavIcon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileNavOpen(false)}
                  className={`${styles.mobileLink} ${active ? styles.mobileLinkActive : ''
                    }`}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    {NavIcon && <NavIcon size={16} aria-hidden="true" />}
                    {item.label}
                  </span>
                </Link>
              );
            })}
            {!isAuthenticated && (
              <div className={styles.mobileAuthRow}>
                <Link
                  to="/auth?mode=signin"
                  onClick={() => setMobileNavOpen(false)}
                  className={styles.mobileSignIn}
                >
                  Sign In
                </Link>
                <Link
                  to="/auth?mode=signup"
                  onClick={() => setMobileNavOpen(false)}
                  className={styles.mobileSignUp}
                >
                  Sign Up
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
