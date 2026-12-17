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
  const { user } = useAuth();
  const { navigate } = useRouter();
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
        {(isReadOnlyOversight || oversightSubject) && (
          <div
            role="status"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
              padding: '0.65rem 1.5rem',
              backgroundColor: 'var(--amber-soft, #f6e7cb)',
              color: 'var(--amber-soft-foreground, #6f420a)',
              borderBottom: '1px solid var(--border)',
              fontSize: '0.82rem',
              fontWeight: 500,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Eye size={15} />
              <span>
                {oversightSubject
                  ? `Viewing as ${oversightSubject}`
                  : 'System Admin oversight view'}
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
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
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.35rem 0.85rem',
                borderRadius: '9999px',
                border: '1px solid currentColor',
                background: 'transparent',
                color: 'inherit',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={13} />
              <span>Back to Oversight</span>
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
