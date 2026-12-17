import { useEffect, useState } from 'react';
import { ArrowLeft, Eye } from 'lucide-react';
import { normalizeRole, ROLES } from '../../config/roles';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../context/RouterContext';
import AdminHeader from './AdminHeader';
import AdminSidebar from './AdminSidebar';
import styles from './AdminTheme.module.css';

/**
 * Unified AdminLayout shell shared by System Admin, Library Admin, and Hub Admin.
 */
export default function AdminLayout({
  roleBadge,
  roleTitle,
  scopeLabel,
  pageTitle,
  breadcrumb,
  navItems,
  activeSection,
  onSelectSection,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  notifications,
  onMarkAllRead,
  onSelectProfile,
  onSelectSettings,
  readOnlyOversight,
  oversightSubject,
  children,
}) {
  const { user, impersonation, returnToSystemAdmin } = useAuth();
  const { navigate } = useRouter();
  const isImpersonating = Boolean(impersonation);
  const isReadOnlyOversight =
    readOnlyOversight ??
    (normalizeRole(user) === ROLES.SYSTEM_ADMIN && roleBadge !== 'System Admin');
  const [collapsed, setCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 && window.innerWidth < 1024 : false
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setCollapsed(true);
      } else if (window.innerWidth >= 1024) {
        setCollapsed(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <div className={styles.adminRoot}>
      <AdminSidebar
        roleTitle={roleTitle}
        scopeLabel={scopeLabel}
        navItems={navItems}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className={styles.mainCol}>
        <AdminHeader
          roleBadge={roleBadge}
          pageTitle={pageTitle}
          breadcrumb={breadcrumb}
          searchValue={searchValue}
          onSearchChange={onSearchChange}
          searchPlaceholder={searchPlaceholder}
          notifications={notifications}
          onMarkAllRead={onMarkAllRead}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onSelectProfile={onSelectProfile}
          onSelectSettings={onSelectSettings}
        />
        {(isImpersonating || isReadOnlyOversight || oversightSubject) && (
          <div role="status" className={styles.oversightBanner}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Eye size={15} />
              <span>
                {isImpersonating
                  ? `Viewing as ${impersonation.targetName || user?.name || 'Admin'}`
                  : oversightSubject
                    ? `Viewing as ${oversightSubject}`
                    : 'System Admin oversight view'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                if (isImpersonating) {
                  const restored = returnToSystemAdmin();
                  navigate(restored?.returnPath || '/admin/library-admins');
                  return;
                }
                const backOversightPath =
                  roleBadge === 'Library Admin'
                    ? '/admin/library-admins'
                    : roleBadge === 'Reading Space Admin'
                      ? '/admin/reading-admins'
                      : roleBadge === 'Hobby Hub Admin'
                        ? '/admin/hobby-admins'
                        : '/admin';
                navigate(backOversightPath);
              }}
              className={styles.oversightBackBtn}
            >
              <ArrowLeft size={13} />
              <span>
                {isImpersonating ? 'Return to System Admin' : 'Back to Oversight'}
              </span>
            </button>
          </div>
        )}
        <main
          className={styles.mainContent}
          data-oversight-readonly={isReadOnlyOversight ? 'true' : undefined}
          onSubmitCapture={
            isReadOnlyOversight
              ? (e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }
              : undefined
          }
        >
          {children}
        </main>
      </div>
    </div>
  );
}
