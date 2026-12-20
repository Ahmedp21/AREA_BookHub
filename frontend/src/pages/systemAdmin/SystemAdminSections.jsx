import { useEffect, useId, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  DollarSign,
  ExternalLink,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { StatCard, StatusBadge } from '../../components/systemAdmin/DashboardShell';
import { useRouter } from '../../context/RouterContext';
import { HUB_TYPES, normalizeHubType, normalizeRole, ROLES } from '../../config/roles';
import { systemAdminService } from '../../services/systemAdminService';
import {
  formatRelativeTime,
  getVerificationRequests,
} from '../../services/verificationRequestsStore';
import { buildSmoothSvgPath } from '../../utils/chartGeometry';
import styles from './SystemAdmin.module.css';

const ROLE_DISPLAY_LABELS = {
  [ROLES.SYSTEM_ADMIN]: 'System Admin',
  [ROLES.LIBRARY_ADMIN]: 'Library Admin',
  [ROLES.HUB_ADMIN]: 'Hub Admin',
  [ROLES.CLIENT]: 'Client',
};

function getUserRoleLabel(user) {
  const role = normalizeRole(user);
  if (role === ROLES.HUB_ADMIN) {
    return normalizeHubType(user?.hubAdminType) === HUB_TYPES.READING_SPACE
      ? 'Reading Space Admin'
      : 'Hobby Hub Admin';
  }
  return ROLE_DISPLAY_LABELS[role] || role;
}

export function SectionHeading({ title, subtitle, action }) {
  return (
    <div className={styles.sectionHeader}>
      <div>
        <h1 className={styles.sectionTitle}>{title}</h1>
        {subtitle && <p className={styles.sectionSub}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function AreaGrowthChartCard({
  title,
  data,
  dataKey,
  color,
  valueLabel = 'Users',
  valuePrefix = '',
}) {
  const [hovered, setHovered] = useState(null);
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const gradientId = `areaChartGrad-${safeId}`;
  const clipId = `areaChartClip-${safeId}`;
  const safeData = Array.isArray(data) ? data : [];
  const numericValues = safeData.map((item) => {
    const value = Number(item?.[dataKey]);
    return Number.isFinite(value) ? value : 0;
  });
  const maxVal = Math.max(1, ...numericValues);

  const svgW = 600;
  const svgH = 160;
  const padY = 10;
  const usableH = svgH - padY;

  const points = safeData.map((item, idx) => {
    const val = numericValues[idx];
    const x =
      safeData.length === 1
        ? svgW / 2
        : ((idx + 0.5) / safeData.length) * svgW;
    const y = padY + (1 - Math.min(1, Math.max(0, val / maxVal))) * usableH;
    return {
      x,
      y,
      xPct: ((idx + 0.5) / Math.max(1, safeData.length)) * 100,
      yPct: (y / svgH) * 100,
      name: item.name,
      val,
    };
  });

  const linePath = buildSmoothSvgPath(points);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${svgH} L ${points[0].x.toFixed(2)} ${svgH} Z`
      : '';
  const hoveredPt = hovered !== null ? points[hovered] : null;

  return (
    <div className={styles.card}>
      <style>{`
        @keyframes areaGrowthReveal {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
        .area-growth-reveal-clip {
          transform-origin: left center;
          animation: areaGrowthReveal 1200ms cubic-bezier(0.215, 0.61, 0.355, 1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .area-growth-reveal-clip {
            animation: none;
          }
        }
      `}</style>
      <h3 className={styles.cardTitle}>{title}</h3>
      <div className={styles.chartBox} style={{ position: 'relative', paddingTop: '1.25rem' }}>
        <div
          style={{
            position: 'absolute',
            inset: '1.25rem 0 1.75rem 2.2rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            pointerEvents: 'none',
          }}
        >
          {[1, 0.5, 0].map((ratio) => (
            <div
              key={ratio}
              style={{
                borderBottom: '1px dashed var(--adm-border)',
                position: 'relative',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: '-2.2rem',
                  top: '-0.55rem',
                  fontSize: '11px',
                  color: 'var(--adm-muted-fg)',
                }}
              >
                {Math.round(maxVal * ratio)}
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            position: 'absolute',
            inset: '1.25rem 0 1.75rem 2.4rem',
          }}
        >
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            preserveAspectRatio="none"
            style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.25" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
              <clipPath id={clipId}>
                <rect
                  className="area-growth-reveal-clip"
                  x="0"
                  y="-12"
                  width={svgW}
                  height={svgH + 24}
                />
              </clipPath>
            </defs>
            <path
              d={areaPath}
              fill={`url(#${gradientId})`}
              clipPath={`url(#${clipId})`}
            />
            <path
              d={linePath}
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              clipPath={`url(#${clipId})`}
            />
          </svg>

          {hoveredPt && (
            <>
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${hoveredPt.xPct}%`,
                  width: '1px',
                  backgroundColor: 'var(--adm-border)',
                  pointerEvents: 'none',
                  transition: 'left 150ms ease',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: `${hoveredPt.xPct}%`,
                  top: `${hoveredPt.yPct}%`,
                  width: '10px',
                  height: '10px',
                  borderRadius: '9999px',
                  backgroundColor: 'var(--adm-card)',
                  border: `2.5px solid ${color}`,
                  transform: 'translate(-50%, -50%)',
                  pointerEvents: 'none',
                  transition: 'left 150ms ease, top 150ms ease',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: `${hoveredPt.xPct}%`,
                  top: `${Math.max(8, hoveredPt.yPct - 14)}%`,
                  transform: 'translate(-50%, -100%)',
                  background: 'var(--adm-popover)',
                  border: '1px solid var(--adm-border)',
                  borderRadius: '0.75rem',
                  padding: '0.3rem 0.55rem',
                  fontSize: '11px',
                  lineHeight: 1.35,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  zIndex: 5,
                  transition: 'left 150ms ease, top 150ms ease',
                }}
              >
                <div style={{ fontWeight: 600, color: 'var(--adm-fg)' }}>{hoveredPt.name}</div>
                <div style={{ color: 'var(--adm-muted-fg)' }}>
                  {valueLabel}: {valuePrefix}
                  {hoveredPt.val}
                </div>
              </div>
            </>
          )}

          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              gridTemplateColumns: `repeat(${safeData.length}, minmax(0, 1fr))`,
            }}
          >
            {points.map((pt, idx) => (
              <div
                key={pt.name}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                style={{ height: '100%' }}
              />
            ))}
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: '2.4rem',
            right: 0,
            bottom: 0,
            height: '1.5rem',
            display: 'grid',
            gridTemplateColumns: `repeat(${safeData.length}, minmax(0, 1fr))`,
            alignItems: 'end',
            justifyItems: 'center',
          }}
        >
          {safeData.map((item) => (
            <span key={item.name} style={{ fontSize: '11px', color: 'var(--adm-muted-fg)' }}>
              {item.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function BarChartCard({ title, data, dataKey, color, animateBars = false }) {
  const [hovered, setHovered] = useState(null);
  const maxVal = Math.max(1, ...data.map((d) => Number(d[dataKey] || 0)));

  return (
    <div className={styles.card}>
      {animateBars && (
        <style>{`
          @keyframes areaUserGrowthBarRise {
            from { transform: scaleY(0); }
            to { transform: scaleY(1); }
          }
          .area-user-growth-bar {
            transform-origin: bottom;
            animation: areaUserGrowthBarRise 700ms cubic-bezier(0.215, 0.61, 0.355, 1) both;
          }
          @media (prefers-reduced-motion: reduce) {
            .area-user-growth-bar {
              animation: none;
            }
          }
        `}</style>
      )}
      <h3 className={styles.cardTitle}>{title}</h3>
      <div className={styles.chartBox} style={{ position: 'relative', paddingTop: '1.25rem' }}>
        <div
          style={{
            position: 'absolute',
            inset: '1.25rem 0 1.75rem 2.2rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            pointerEvents: 'none',
          }}
        >
          {[1, 0.5, 0].map((ratio) => (
            <div
              key={ratio}
              style={{
                borderBottom: '1px dashed var(--adm-border)',
                position: 'relative',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  left: '-2.2rem',
                  top: '-0.55rem',
                  fontSize: '11px',
                  color: 'var(--adm-muted-fg)',
                }}
              >
                {Math.round(maxVal * ratio)}
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            height: '100%',
            paddingLeft: '2.4rem',
            display: 'grid',
            gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
            gap: '0.65rem',
            alignItems: 'end',
          }}
        >
          {data.map((item, idx) => {
            const val = Number(item[dataKey] || 0);
            const pct = Math.max(8, Math.round((val / maxVal) * 100));
            return (
              <div
                key={item.name}
                onMouseEnter={() => setHovered(idx)}
                onMouseLeave={() => setHovered(null)}
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  gap: '0.45rem',
                  position: 'relative',
                }}
              >
                {hovered === idx && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '-0.5rem',
                      background: 'var(--adm-popover)',
                      border: '1px solid var(--adm-border)',
                      borderRadius: '0.75rem',
                      padding: '0.2rem 0.5rem',
                      fontSize: '11px',
                      fontWeight: 600,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      whiteSpace: 'nowrap',
                      zIndex: 5,
                    }}
                  >
                    {item.name}: {dataKey === 'revenue' ? `$${val}` : val}
                  </div>
                )}
                <div
                  className={animateBars ? 'area-user-growth-bar' : undefined}
                  style={{
                    width: '100%',
                    maxWidth: '3.2rem',
                    height: `calc(${pct}% - 1.5rem)`,
                    backgroundColor: color,
                    borderRadius: '6px 6px 0 0',
                    transition: 'opacity 0.15s ease',
                    opacity: hovered === idx ? 0.85 : 1,
                    animationDelay: animateBars ? `${idx * 80}ms` : undefined,
                  }}
                />
                <span style={{ fontSize: '11px', color: 'var(--adm-muted-fg)' }}>
                  {item.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function mapStoredPendingVerifications() {
  return getVerificationRequests()
    .filter((req) => req?.status === 'Pending')
    .sort((a, b) => {
      const ta = Date.parse(a?.submittedAt || '') || 0;
      const tb = Date.parse(b?.submittedAt || '') || 0;
      return tb - ta;
    })
    .map((req) => {
      const applicant = String(req?.registerPayload?.fullName || '').trim();
      const rawName = req?.registerPayload?.venueName;
      const name =
        typeof rawName === 'string' && rawName.trim()
          ? rawName.trim()
          : applicant || 'Pending Verification';
      return {
        id: req.id,
        name,
        type: req.type,
        applicant,
        status: req.status,
      };
    });
}

export function DashboardOverviewSection({
  data,
  dashboardData,
  dashboardError,
  onRetry,
  onNavigate,
}) {
  const { oversight } = data;
  const openComplaints = oversight.complaints.filter(
    (c) => c.status === 'Open' || c.status === 'In review'
  ).length;
  const [pendingVerifications, setPendingVerifications] = useState(() =>
    mapStoredPendingVerifications()
  );

  useEffect(() => {
    const syncPending = () => {
      setPendingVerifications(mapStoredPendingVerifications());
    };
    syncPending();
    window.addEventListener('storage', syncPending);
    window.addEventListener('area:verifications-updated', syncPending);
    return () => {
      window.removeEventListener('storage', syncPending);
      window.removeEventListener('area:verifications-updated', syncPending);
    };
  }, [data]);

  return (
    <div className={styles.stackLg}>
      <SectionHeading
        title="Platform Overview"
        subtitle="System-wide users, verified venues, orders, and moderation queues."
      />

      <div className={styles.grid4}>
        {dashboardError ? (
          <div className={styles.card} role="alert">
            <p className={styles.sectionSub}>{dashboardError}</p>
            <button
              type="button"
              onClick={onRetry}
              className={styles.outlineBtn}
            >
              Retry
            </button>
          </div>
        ) : dashboardData ? (
          <>
            <StatCard
              label="Total Users"
              value={dashboardData.totalUsers}
              icon={<Users size={16} />}
            />
            <StatCard
              label="Verified Venues"
              value={dashboardData.verifiedVenues}
              sublabel={`${dashboardData.totalLibraries} libraries · ${dashboardData.totalHobbyHubs} hubs`}
              icon={<Building2 size={16} />}
            />
            <StatCard
              label="Platform Revenue"
              value={`$${dashboardData.platformRevenue.toFixed(0)}`}
              sublabel={`${dashboardData.totalOrders} total orders`}
              icon={<DollarSign size={16} />}
            />
          </>
        ) : null}
        <StatCard
          label="Open Complaints"
          value={openComplaints}
          sublabel={`${pendingVerifications.length} pending verifications`}
          icon={<AlertTriangle size={16} />}
        />
      </div>

      {dashboardData && (
        <div className={styles.grid2}>
          <AreaGrowthChartCard
            title="User Growth (6 Months)"
            data={dashboardData.userGrowth}
            dataKey="users"
            color="var(--adm-sage-fg)"
          />
          <AreaGrowthChartCard
            title="Sales Revenue ($)"
            data={dashboardData.salesRevenue}
            dataKey="revenue"
            color="var(--adm-amber)"
            valueLabel="Revenue"
            valuePrefix="$"
          />
        </div>
      )}

      <div className={styles.grid3}>
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <h2 className={styles.cardTitle}>Pending Verifications</h2>
            <button
              type="button"
              onClick={() => onNavigate('verifications')}
              className={styles.linkBtn}
            >
              Review all
            </button>
          </div>
          <div className={styles.listStack}>
            {pendingVerifications.length === 0 ? (
              <p className={styles.sectionSub}>No pending verifications</p>
            ) : (
              pendingVerifications.slice(0, 5).map((v) => (
                <div key={v.id} className={styles.listItem}>
                  <div>
                    <p style={{ fontWeight: 600 }}>{v.name}</p>
                    <p style={{ color: 'var(--adm-muted-fg)' }}>
                      {v.type} · {v.applicant}
                    </p>
                  </div>
                  <StatusBadge label={v.status} />
                </div>
              ))
            )}
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHead}>
            <h2 className={styles.cardTitle}>Recent Complaints</h2>
            <button
              type="button"
              onClick={() => onNavigate('complaints')}
              className={styles.linkBtn}
            >
              Open queue
            </button>
          </div>
          <div className={styles.listStack}>
            {oversight.complaints.slice(0, 4).map((c) => (
              <div key={c.id} className={styles.listItem}>
                <div style={{ minWidth: 0, paddingRight: '0.5rem' }}>
                  <p
                    style={{
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {c.target}
                  </p>
                  <p style={{ color: 'var(--adm-muted-fg)' }}>
                    {c.type} · {c.priority}
                  </p>
                </div>
                <StatusBadge label={c.status} />
              </div>
            ))}
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHead}>
            <h2 className={styles.cardTitle}>System Activity</h2>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className={styles.linkBtn}
            >
              Full log
            </button>
          </div>
          <div className={styles.listStack}>
            {oversight.activityLogs.slice(0, 4).map((log) => (
              <div key={log.id} className={styles.listItem}>
                <div>
                  <p style={{ fontWeight: 500 }}>
                    {log.actor} · {log.action}
                  </p>
                  <p style={{ color: 'var(--adm-muted-fg)' }}>
                    {log.target} · {log.timestamp}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DirectorySection({
  mode,
  users = [],
  loading = false,
  error = '',
  onRetry,
  onToggleStatus,
  onDeleteUser,
  onViewAsAdmin,
}) {
  const [inFlightByEmail, setInFlightByEmail] = useState({});
  const [viewAsBusyById, setViewAsBusyById] = useState({});
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [suspendClientTarget, setSuspendClientTarget] = useState(null);
  const [deleteClientTarget, setDeleteClientTarget] = useState(null);

  const isAdminMode =
    mode === 'library-admins' ||
    mode === 'hobby-admins' ||
    mode === 'reading-admins';

  if (isAdminMode) {
    const adminMetaByMode = {
      'library-admins': {
        title: 'Library Admins',
        subtitle: 'Open Library Administrator oversight views and manage their status.',
        match: (u) => normalizeRole(u) === ROLES.LIBRARY_ADMIN,
      },
      'hobby-admins': {
        title: 'Hobby Hub Admins',
        subtitle: 'Open Hobby Hub Administrator oversight views and manage their status.',
        match: (u) =>
          normalizeRole(u) === ROLES.HUB_ADMIN &&
          normalizeHubType(u.hubAdminType) !== HUB_TYPES.READING_SPACE,
      },
      'reading-admins': {
        title: 'Reading Space Admins',
        subtitle: 'Open Reading Space Administrator oversight views and manage their status.',
        match: (u) =>
          normalizeRole(u) === ROLES.HUB_ADMIN &&
          normalizeHubType(u.hubAdminType) === HUB_TYPES.READING_SPACE,
      },
    };
    const pageMeta = adminMetaByMode[mode];
    const admins = users.filter(pageMeta.match);

    const handleViewAsAdmin = async (adminUser) => {
      const adminId = String(adminUser?.id || '').trim();
      if (!adminId || viewAsBusyById[adminId]) return;
      setViewAsBusyById((prev) => ({ ...prev, [adminId]: true }));
      try {
        await onViewAsAdmin?.(adminUser);
      } finally {
        setViewAsBusyById((prev) => ({ ...prev, [adminId]: false }));
      }
    };

    const handleStatusAction = async (adminUser) => {
      const status = adminUser.readerCard?.status || 'Active';
      if (status === 'Active') {
        setDeactivateTarget(adminUser);
        return;
      }
      setInFlightByEmail((prev) => ({ ...prev, [adminUser.email]: true }));
      try {
        await onToggleStatus?.(adminUser);
      } finally {
        setInFlightByEmail((prev) => ({ ...prev, [adminUser.email]: false }));
      }
    };

    const confirmDeactivate = async () => {
      if (!deactivateTarget) return;
      const target = deactivateTarget;
      setDeactivateTarget(null);
      setInFlightByEmail((prev) => ({ ...prev, [target.email]: true }));
      try {
        await onToggleStatus?.(target);
      } finally {
        setInFlightByEmail((prev) => ({ ...prev, [target.email]: false }));
      }
    };

    return (
      <div className={styles.stackMd}>
        <div className={styles.sectionHeader}>
          <div>
            <h1 className={`${styles.sectionTitle} ${styles.adminTitleBold}`}>
              {pageMeta.title}
            </h1>
            <p className={styles.sectionSub}>{pageMeta.subtitle}</p>
          </div>
        </div>

        {error ? (
          <div className={styles.card} role="alert">
            <p className={styles.sectionSub}>{error}</p>
            <button
              type="button"
              onClick={onRetry}
              disabled={loading}
              className={styles.outlineBtn}
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <div className={styles.adminGrid2} aria-busy="true">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className={styles.adminSkeleton} />
            ))}
          </div>
        ) : admins.length === 0 ? (
          <div
            className={styles.card}
            style={{
              textAlign: 'center',
              padding: '2rem 1rem',
              fontSize: '0.84rem',
              color: 'var(--adm-muted-fg)',
            }}
          >
            No {pageMeta.title.toLowerCase()} found.
          </div>
        ) : (
          <div className={styles.adminGrid2}>
            {admins.map((u) => {
              const roleLabel = getUserRoleLabel(u);
              const status = u.readerCard?.status || '—';
              const isRowBusy = Boolean(inFlightByEmail[u.email]);
              const isViewAsBusy = Boolean(viewAsBusyById[String(u.id || '')]);

              return (
                <div key={u.email} className={styles.adminCard}>
                  <div className={styles.adminCardTop}>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--adm-fg)' }}>
                        {u.name}
                      </p>
                      <p
                        style={{
                          marginTop: '0.15rem',
                          fontSize: '0.78rem',
                          color: 'var(--adm-muted-fg)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {u.email} · {roleLabel}
                      </p>
                    </div>
                    <StatusBadge label={status} />
                  </div>

                  <div className={styles.adminRow2}>
                    <button
                      type="button"
                      disabled={isRowBusy || isViewAsBusy}
                      onClick={() => handleViewAsAdmin(u)}
                      className={styles.adminStatusBtn}
                    >
                      <ExternalLink size={13} />
                      <span>{isViewAsBusy ? 'Opening...' : 'View as Admin'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => handleStatusAction(u)}
                      className={styles.adminStatusBtn}
                    >
                      {status === 'Active' ? (
                        <>
                          <UserX size={14} />
                          <span>{isRowBusy ? 'Updating...' : 'Deactivate'}</span>
                        </>
                      ) : (
                        <>
                          <UserCheck size={14} />
                          <span>{isRowBusy ? 'Updating...' : 'Activate'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {deactivateTarget && (
          <div className={styles.modalOverlay} role="dialog" aria-modal="true">
            <div className={styles.modalCard}>
              <div className={styles.cardHead}>
                <h3 className={styles.cardTitle}>Deactivate {deactivateTarget.name}?</h3>
                <button
                  type="button"
                  onClick={() => setDeactivateTarget(null)}
                  className={styles.outlineBtn}
                  aria-label="Close confirmation"
                >
                  <X size={14} />
                </button>
              </div>
              <p style={{ marginTop: '0.75rem', fontSize: '0.84rem', color: 'var(--adm-muted-fg)' }}>
                {deactivateTarget.name} ({deactivateTarget.email}) will be suspended and unable to
                sign in until reactivated.
              </p>
              <div
                style={{
                  marginTop: '1.25rem',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '0.5rem',
                }}
              >
                <button
                  type="button"
                  onClick={() => setDeactivateTarget(null)}
                  className={styles.outlineBtn}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDeactivate}
                  className={styles.dangerOutlineBtn}
                >
                  Deactivate
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const list = users.filter((u) => {
    return normalizeRole(u) === ROLES.CLIENT;
  });

  const clientRequestKey = (client) => String(client?.id || client?.email || '');
  const suspendClientIsBusy = Boolean(
    suspendClientTarget &&
      inFlightByEmail[clientRequestKey(suspendClientTarget)]
  );
  const deleteClientIsBusy = Boolean(
    deleteClientTarget &&
      inFlightByEmail[clientRequestKey(deleteClientTarget)]
  );

  const runClientStatusAction = async (target, closeOnSuccess = false) => {
    const key = clientRequestKey(target);
    setInFlightByEmail((prev) => ({ ...prev, [key]: true }));
    try {
      const succeeded = await onToggleStatus?.(target);
      if (succeeded && closeOnSuccess) setSuspendClientTarget(null);
    } finally {
      setInFlightByEmail((prev) => ({ ...prev, [key]: false }));
    }
  };

  const confirmDeleteClient = async () => {
    if (!deleteClientTarget) return;
    const target = deleteClientTarget;
    const key = clientRequestKey(target);
    setInFlightByEmail((prev) => ({ ...prev, [key]: true }));
    try {
      const deleted = await onDeleteUser?.(target);
      if (deleted) setDeleteClientTarget(null);
    } finally {
      setInFlightByEmail((prev) => ({ ...prev, [key]: false }));
    }
  };

  return (
    <div className={styles.stackMd}>
      <SectionHeading
        title="Clients"
        subtitle="Registered neighborhood readers, borrowing counts, and account status."
      />

      {error ? (
        <div className={styles.card} role="alert">
          <p className={styles.sectionSub}>{error}</p>
          <button
            type="button"
            onClick={onRetry}
            disabled={loading}
            className={styles.outlineBtn}
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className={styles.grid2} aria-busy="true">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className={styles.adminSkeleton} />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div
          className={styles.card}
          style={{
            textAlign: 'center',
            padding: '2rem 1rem',
            fontSize: '0.84rem',
            color: 'var(--adm-muted-fg)',
          }}
        >
          No clients found
        </div>
      ) : (
        <div className={styles.grid2}>
          {list.map((u) => {
            const status = u.readerCard?.status || '—';
            const joinDate = u.readerCard?.joinDate || u.joinDate || '—';
            const isRowBusy = Boolean(inFlightByEmail[clientRequestKey(u)]);
            return (
              <div key={u.email} className={styles.card}>
                <div className={styles.cardHead}>
                  <div>
                    <p style={{ fontWeight: 600 }}>{u.name}</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--adm-muted-fg)' }}>
                      {u.email} · {getUserRoleLabel(u)}
                    </p>
                  </div>
                  <StatusBadge label={status} />
                </div>

                <div
                  style={{
                    marginTop: '0.85rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.5rem',
                    fontSize: '0.75rem',
                  }}
                >
                  <div style={{ color: 'var(--adm-muted-fg)' }}>
                    <span>
                      {u.ordersCount} orders · {u.bookingsCount} bookings
                    </span>
                    <p style={{ marginTop: '0.18rem' }}>
                      Join Date: {joinDate}
                    </p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => {
                        if (status === 'Active') {
                          setSuspendClientTarget(u);
                          return;
                        }
                        runClientStatusAction(u);
                      }}
                      className={styles.outlineBtn}
                    >
                      {isRowBusy
                        ? status === 'Active'
                          ? 'Suspending...'
                          : 'Activating...'
                        : status === 'Active'
                          ? 'Suspend'
                          : 'Activate'}
                    </button>
                    <button
                      type="button"
                      disabled={isRowBusy}
                      onClick={() => setDeleteClientTarget(u)}
                      title="Delete client"
                      aria-label="Delete client"
                      className={styles.clientDeleteBtn}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {suspendClientTarget && (
        <div
          className={styles.modalOverlay}
          role="dialog"
          aria-modal="true"
          aria-busy={suspendClientIsBusy}
          onClick={() => {
            if (!suspendClientIsBusy) setSuspendClientTarget(null);
          }}
        >
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.cardHead}>
              <h3 className={styles.cardTitle}>
                Suspend {suspendClientTarget.name}?
              </h3>
              <button
                type="button"
                disabled={suspendClientIsBusy}
                onClick={() => setSuspendClientTarget(null)}
                className={styles.outlineBtn}
                aria-label="Close confirmation"
              >
                <X size={14} />
              </button>
            </div>
            <p style={{ marginTop: '0.75rem', fontSize: '0.84rem', color: 'var(--adm-muted-fg)' }}>
              Suspend this client account?
            </p>
            <div
              style={{
                marginTop: '1.25rem',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.5rem',
              }}
            >
              <button
                type="button"
                disabled={suspendClientIsBusy}
                onClick={() => setSuspendClientTarget(null)}
                className={styles.outlineBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={suspendClientIsBusy}
                onClick={() => runClientStatusAction(suspendClientTarget, true)}
                className={styles.dangerOutlineBtn}
              >
                {suspendClientIsBusy ? 'Suspending...' : 'Suspend'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteClientTarget && (
        <div
          className={styles.modalOverlay}
          role="dialog"
          aria-modal="true"
          aria-busy={deleteClientIsBusy}
          onClick={() => {
            if (!deleteClientIsBusy) setDeleteClientTarget(null);
          }}
        >
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.cardHead}>
              <h3 className={styles.cardTitle}>Delete Client</h3>
              <button
                type="button"
                disabled={deleteClientIsBusy}
                onClick={() => setDeleteClientTarget(null)}
                className={styles.outlineBtn}
                aria-label="Close confirmation"
              >
                <X size={14} />
              </button>
            </div>
            <p style={{ marginTop: '0.75rem', fontSize: '0.84rem', color: 'var(--adm-muted-fg)' }}>
              Delete this client? This action cannot be undone.
            </p>
            <div
              style={{
                marginTop: '1.25rem',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.5rem',
              }}
            >
              <button
                type="button"
                disabled={deleteClientIsBusy}
                onClick={() => setDeleteClientTarget(null)}
                className={styles.outlineBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteClientIsBusy}
                onClick={confirmDeleteClient}
                className={styles.dangerOutlineBtn}
              >
                {deleteClientIsBusy ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function VerificationCenterSection({ verifications, onDecision, busyId = null }) {
  const [tab, setTab] = useState('Library');
  const [reasons, setReasons] = useState({});
  const getVerificationType = (item) =>
    item.type === 'Hobby Hub' && normalizeHubType(item.hubType) === HUB_TYPES.READING_SPACE
      ? 'Reading Space'
      : item.type;
  const filtered = verifications.filter((item) => getVerificationType(item) === tab);

  return (
    <div className={styles.stackMd}>
      <SectionHeading
        title="Verification Center"
        subtitle="Approve or reject requests for Libraries, Hobby Hubs, and Reading Spaces."
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {['Library', 'Hobby Hub', 'Reading Space'].map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setTab(type)}
            className={`${styles.pillBtn} ${tab === type ? styles.pillBtnActive : ''}`}
          >
            {type}s ({verifications.filter((item) => getVerificationType(item) === type).length})
          </button>
        ))}
      </div>

      <div className={styles.stackMd}>
        {filtered.map((v) => {
          const isBusy = busyId === v.id;
          const isDecided = v.status !== 'Pending';
          const applicantAddress = [v.street, v.city].filter(Boolean).join(', ');
          return (
          <div key={v.id} className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h3 className={styles.cardTitle}>{v.name}</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--adm-muted-fg)' }}>
                  Applicant: {v.applicant}
                  {v.applicantEmail ? ` (${v.applicantEmail})` : ''} · Submitted{' '}
                  {formatRelativeTime(v.submittedAt)}
                </p>
                {applicantAddress && (
                  <p style={{ fontSize: '0.74rem', color: 'var(--adm-muted-fg)', marginTop: '0.15rem' }}>
                    Address: {applicantAddress}
                  </p>
                )}
                {(v.location || v.locations?.length > 0 || v.openingHours || v.phone) && (
                  <p style={{ fontSize: '0.74rem', color: 'var(--adm-muted-fg)', marginTop: '0.2rem' }}>
                    {[
                      v.locations?.length ? v.locations.join(', ') : v.location,
                      v.openingHours,
                      v.phone,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
              <StatusBadge label={v.status} />
            </div>
            <p style={{ marginTop: '0.5rem', fontSize: '0.78rem', color: 'var(--adm-muted-fg)' }}>
              {v.notes}
            </p>
            {v.decisionNote && isDecided && (
              <p style={{ marginTop: '0.35rem', fontSize: '0.75rem', color: 'var(--adm-muted-fg)' }}>
                Decision note: {v.decisionNote}
              </p>
            )}
            {!isDecided && (
              <div
                style={{
                  marginTop: '0.85rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  alignItems: 'center',
                }}
              >
                <input
                  placeholder="Decision note or rejection reason..."
                  value={reasons[v.id] ?? v.decisionNote ?? ''}
                  disabled={isBusy}
                  onChange={(e) =>
                    setReasons((prev) => ({ ...prev, [v.id]: e.target.value }))
                  }
                  className={styles.input}
                  style={{ flex: '1 1 200px' }}
                />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDecision(v.id, 'Approved', reasons[v.id])}
                  className={styles.primaryBtn}
                >
                  <Check size={13} />
                  <span>{isBusy ? 'Processing…' : 'Approve'}</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDecision(v.id, 'Rejected', reasons[v.id])}
                  className={styles.dangerOutlineBtn}
                >
                  Reject
                </button>
              </div>
            )}
          </div>
          );
        })}
      </div>
    </div>
  );
}
