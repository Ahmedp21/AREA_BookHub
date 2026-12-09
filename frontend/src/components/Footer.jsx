import areaLogo from '../assets/area-logo.png';
import { useArea } from '../context/AreaContext';
import { useAuth } from '../context/AuthContext';
import { Link, useRouter } from '../context/RouterContext';
import styles from './Footer.module.css';

export default function Footer() {
  const { isAuthenticated, signOut } = useAuth();
  const { notify } = useArea();
  const { pathname, navigate } = useRouter();

  const handleSignOut = async () => {
    await signOut();
    notify('Signed out of AREA');
    if (pathname.startsWith('/account')) {
      navigate('/account');
    }
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brandCol}>
          <Link to="/" className={styles.brandRow}>
            <img
              src={areaLogo}
              alt="AREA — Online Library & Hobby Hub"
              loading="lazy"
              className={styles.logoImg}
            />
            <div>
              <p className={styles.brandTitle}>Online Library &amp; Hobby Hub</p>
              <p className={styles.brandDesc}>
                A neighborhood home for books, quiet tables, and creative hands.
              </p>
            </div>
          </Link>
        </div>

        <div className={styles.linksGrid}>
          <div className={styles.linkGroup}>
            <h3 className={styles.groupTitle}>Explore</h3>
            <Link to="/" className={styles.link}>Home</Link>
            <Link to="/books" className={styles.link}>Books</Link>
            <Link to="/reading-spaces" className={styles.link}>Reading Spaces</Link>
            <Link to="/hobby-hub" className={styles.link}>Hobby Hub</Link>
          </div>

          <div className={styles.linkGroup}>
            <h3 className={styles.groupTitle}>Services</h3>
            <Link to="/books?tab=read" className={styles.link}>Read Online</Link>
            <Link to="/books?tab=buy" className={styles.link}>Buy Books</Link>
            <Link to="/books?tab=borrow" className={styles.link}>Borrow &amp; Reserve</Link>
            <Link to="/sell" className={styles.link}>Sell Your Books</Link>
          </div>

          <div className={styles.linkGroup}>
            <h3 className={styles.groupTitle}>Account</h3>
            <Link to="/cart" className={styles.link}>Cart</Link>
            <Link to="/account" className={styles.link}>My Account</Link>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleSignOut}
                className={styles.linkButton}
              >
                Sign Out
              </button>
            ) : (
              <>
                <Link to="/auth?mode=signin" className={styles.link}>Sign In</Link>
                <Link to="/auth?mode=signup" className={styles.link}>Sign Up</Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className={styles.bottomBar}>
        <p>© {new Date().getFullYear()} AREA · Activities · Reading · Entertainment · Aspire</p>
      </div>
    </footer>
  );
}
