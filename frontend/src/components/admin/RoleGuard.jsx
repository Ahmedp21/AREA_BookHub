import { useEffect } from 'react';
import { ShieldAlert } from 'lucide-react';
import {
  getHubAdminType,
  getDashboardPathForRole,
  normalizeRole,
  ROLE_LABELS,
  ROLES,
} from '../../config/roles';
import { useAuth } from '../../context/AuthContext';
import { Link, useRouter } from '../../context/RouterContext';
import styles from './AdminTheme.module.css';

/**
 * Friendly 403 page rendered when a signed-in user visits an admin portal
 * belonging to another role.
 */
export function ForbiddenPage({ requiredRole, currentRole, currentUser }) {
  const homePath = getDashboardPathForRole(currentUser || currentRole);
  const homeLabel =
    currentRole === ROLES.CLIENT || currentRole === ROLES.PROVIDER
      ? 'Go to AREA Storefront'
      : `Go to ${ROLE_LABELS[currentRole] || 'My'} Dashboard`;

  return (
    <main className={styles.forbiddenWrap}>
      <section className={styles.forbiddenCard} aria-labelledby="forbidden-heading">
        <div className={styles.forbiddenIcon} aria-hidden="true">
          <ShieldAlert size={28} />
        </div>
        <span className={`${styles.badge} ${styles.badge_danger}`}>403 · Access Denied</span>
        <h1 id="forbidden-heading" className={styles.pageTitle}>
          Wrong Portal for Your Role
        </h1>
        <p className={styles.pageSub}>
          This console is restricted to{' '}
          <strong>{ROLE_LABELS[requiredRole] || requiredRole}</strong> accounts.
          You are currently signed in as{' '}
          <strong>{ROLE_LABELS[currentRole] || currentRole}</strong>.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
          <Link to={homePath} className={styles.btnPrimary}>
            {homeLabel}
          </Link>
        </div>
      </section>
    </main>
  );
}

/**
 * Route guard protecting System Admin, Library Admin, and Hub Admin portals.
 */
export default function RoleGuard({
  allowedRole,
  requiredHubType,
  children,
}) {
  const { authReady, isAuthenticated, user } = useAuth();
  const { pathname, search, navigate } = useRouter();

  const currentRole = normalizeRole(user);
  const hasLibraryAdminViewAs =
    new URLSearchParams(search || '').get('viewAs')?.trim();

  useEffect(() => {
    if (!authReady) return;
    if (!isAuthenticated) {
      const target = `${pathname}${search || ''}`;
      navigate(`/auth?mode=signin&redirect=${encodeURIComponent(target)}`, {
        replace: true,
      });
    }
  }, [allowedRole, requiredHubType, authReady, isAuthenticated, pathname, search, navigate]);

  if (!authReady) {
    return (
      <div className={styles.forbiddenWrap}>
        <div style={{ width: '100%', maxWidth: '28rem' }}>
          <div className={styles.skeletonCard} />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const isLibraryAdminSystemAdminOversight =
    currentRole === ROLES.SYSTEM_ADMIN &&
    allowedRole === ROLES.LIBRARY_ADMIN &&
    Boolean(hasLibraryAdminViewAs);
  const isHubAdminSystemAdminOversight =
    currentRole === ROLES.SYSTEM_ADMIN && allowedRole === ROLES.HUB_ADMIN;
  const isSystemAdminOversight =
    isLibraryAdminSystemAdminOversight || isHubAdminSystemAdminOversight;

  const hasRequiredHubType =
    !requiredHubType || getHubAdminType(user) === requiredHubType;
  if (
    (currentRole !== allowedRole || !hasRequiredHubType) &&
    !isSystemAdminOversight
  ) {
    return (
      <ForbiddenPage
        requiredRole={allowedRole}
        currentRole={currentRole}
        currentUser={user}
      />
    );
  }

  return children;
}
