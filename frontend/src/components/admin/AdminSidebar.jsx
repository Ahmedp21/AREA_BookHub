import { useEffect, useRef } from 'react';
import { PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import areaLogo from '../../assets/area-logo.png';
import styles from './AdminTheme.module.css';

/**
 * Shared responsive sidebar for all three AREA Admin consoles.
 */
export default function AdminSidebar({
  roleTitle,
  scopeLabel,
  navItems = [],
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen, onCloseMobile]);

  const renderNav = (isCollapsed) => (
    <nav className={styles.navList} aria-label={`${roleTitle} navigation`}>
      {navItems.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            title={isCollapsed ? item.label : undefined}
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              onSelectSection(item.id);
              onCloseMobile?.();
            }}
            className={`${styles.navItem} ${active ? styles.navItemActive : ''} ${
              isCollapsed ? styles.navItemCollapsed : ''
            }`}
          >
            <Icon size={17} style={{ flexShrink: 0 }} aria-hidden="true" />
            {!isCollapsed && <span className={styles.navLabel}>{item.label}</span>}
            {!isCollapsed && item.badge !== undefined && item.badge > 0 && (
              <span className={`${styles.navBadge} ${active ? styles.navBadgeActive : ''}`}>
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <>
      <aside className={`${styles.sidebar} ${collapsed ? styles.sidebarCollapsed : ''}`}>
        <div className={styles.sidebarTop}>
          <div className={styles.sidebarBrand}>
            <img
              src={areaLogo}
              alt="AREA logo"
              className={styles.sidebarLogo}
            />
            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <span className={styles.sidebarSub}>Admin Suite</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={styles.collapseBtn}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        </div>

        {!collapsed && (
          <div className={styles.roleBanner}>
            <p className={styles.roleBannerLabel}>{roleTitle}</p>
            <p className={styles.roleBannerScope} title={scopeLabel}>
              {scopeLabel}
            </p>
          </div>
        )}

        {renderNav(collapsed)}
      </aside>

      {mobileOpen && (
        <div
          className={styles.drawerOverlay}
          role="dialog"
          aria-modal="true"
          aria-label={`${roleTitle} navigation drawer`}
        >
          <div className={styles.drawerBackdrop} onClick={onCloseMobile} aria-hidden="true" />
          <aside className={styles.drawerPanel}>
            <div className={styles.sidebarTop}>
              <div className={styles.sidebarBrand}>
                <img
                  src={areaLogo}
                  alt="AREA logo"
                  className={styles.sidebarLogo}
                />
                <div>
                  <span className={styles.sidebarSub}>{roleTitle}</span>
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className={styles.collapseBtn}
              >
                <X size={18} />
              </button>
            </div>
            <div className={styles.roleBanner}>
              <p className={styles.roleBannerLabel}>{roleTitle}</p>
              <p className={styles.roleBannerScope}>{scopeLabel}</p>
            </div>
            {renderNav(false)}
          </aside>
        </div>
      )}
    </>
  );
}
