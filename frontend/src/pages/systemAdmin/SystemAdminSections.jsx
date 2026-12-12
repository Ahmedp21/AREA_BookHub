import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  DollarSign,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { StatCard, StatusBadge } from '../../components/systemAdmin/DashboardShell';
import { useRouter } from '../../context/RouterContext';
import { HUB_TYPES } from '../../config/roles';
import { systemAdminService } from '../../services/systemAdminService';
import styles from './SystemAdmin.module.css';

const ROLE_DISPLAY_LABELS = {
  system_admin: 'System Admin',
  library_admin: 'Library Admin',
  hub_admin: 'Hub Admin',
  client: 'Client',
};

function getUserRoleLabel(user) {
  const role = user?.role || user?.userType || '';
  if (role === 'hub_admin') {
    return user.hubAdminType === HUB_TYPES.READING_SPACE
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

function buildSmoothSvgPath(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export function AreaGrowthChartCard({ title, data, dataKey, color }) {
  const [hovered, setHovered] = useState(null);
  const maxVal = Math.max(1, ...data.map((d) => Number(d[dataKey] || 0)));

  const svgW = 600;
  const svgH = 160;
  const padY = 10;
  const usableH = svgH - padY;

  const points = data.map((item, idx) => {
    const val = Number(item[dataKey] || 0);
    const x =
      data.length === 1
        ? svgW / 2
        : ((idx + 0.5) / data.length) * svgW;
    const y = padY + (1 - Math.min(1, Math.max(0, val / maxVal))) * usableH;
    return {
      x,
      y,
      xPct: ((idx + 0.5) / Math.max(1, data.length)) * 100,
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
              <linearGradient id="userGrowthAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.25" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
              <clipPath id="userGrowthRevealClip">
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
              fill="url(#userGrowthAreaGradient)"
              clipPath="url(#userGrowthRevealClip)"
            />
            <path
              d={linePath}
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              clipPath="url(#userGrowthRevealClip)"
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
                <div style={{ color: 'var(--adm-muted-fg)' }}>Users: {hoveredPt.val}</div>
              </div>
            </>
          )}

          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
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
            gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
            alignItems: 'end',
            justifyItems: 'center',
          }}
        >
          {data.map((item) => (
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

export function DashboardOverviewSection({ data, onNavigate }) {
  const { users, orders, oversight, userGrowth, salesRevenue } = data;
  const activeClients = users.filter(
    (u) => (u.role || u.userType) === 'client' && u.readerCard?.status !== 'Suspended'
  ).length;
  const librariesCount = oversight.orgs.filter((o) => o.kind === 'Library').length;
  const hubsCount = oversight.orgs.filter((o) => o.kind === 'Hobby Hub').length;
  const totalRevenue = orders.reduce((s, o) => s + Number(o.total || 0), 0);
  const openComplaints = oversight.complaints.filter(
    (c) => c.status === 'Open' || c.status === 'In review'
  ).length;
  const pendingVerifications = oversight.verifications.filter(
    (v) => v.status === 'Pending'
  );

  return (
    <div className={styles.stackLg}>
      <SectionHeading
        title="Platform Overview"
        subtitle="System-wide users, verified venues, orders, and moderation queues."
      />

      <div className={styles.grid4}>
        <StatCard
          label="Total Users"
          value={users.length}
          sublabel={`${activeClients} active clients`}
          icon={<Users size={16} />}
        />
        <StatCard
          label="Verified Venues"
          value={librariesCount + hubsCount}
          sublabel={`${librariesCount} libraries · ${hubsCount} hubs`}
          icon={<Building2 size={16} />}
        />
        <StatCard
          label="Platform Revenue"
          value={`$${totalRevenue.toFixed(0)}`}
          sublabel={`${orders.length} total orders`}
          icon={<DollarSign size={16} />}
        />
        <StatCard
          label="Open Complaints"
          value={openComplaints}
          sublabel={`${pendingVerifications.length} pending verifications`}
          icon={<AlertTriangle size={16} />}
        />
      </div>

      <div className={styles.grid2}>
        <AreaGrowthChartCard
          title="User Growth (6 Months)"
          data={userGrowth}
          dataKey="users"
          color="var(--adm-sage-fg)"
        />
        <BarChartCard
          title="Sales Revenue ($)"
          data={salesRevenue}
          dataKey="revenue"
          color="var(--adm-amber)"
          animateBars
        />
      </div>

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
            {pendingVerifications.slice(0, 4).map((v) => (
              <div key={v.id} className={styles.listItem}>
                <div>
                  <p style={{ fontWeight: 600 }}>{v.name}</p>
                  <p style={{ color: 'var(--adm-muted-fg)' }}>
                    {v.type} · {v.applicant}
                  </p>
                </div>
                <StatusBadge label={v.status} />
              </div>
            ))}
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

export function UsersManagementSection({
  users,
  orgs = [],
  search,
  onCreateUser,
  onUpdateAssignment,
  onToggleStatus,
  onDeleteUser,
}) {
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [userQuery, setUserQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(userQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [userQuery]);
  const [selectedUser, setSelectedUser] = useState(null);
  const libraries = orgs.filter((o) => o.kind === 'Library');
  const hubs = orgs.filter((o) => o.kind === 'Hobby Hub');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    userType: 'client',
    assignedLibraryId: libraries[0]?.id || 'lib-oakwood',
    assignedHubId: hubs[0]?.id || 'hub-willow',
    hubAdminType: HUB_TYPES.HOBBY,
  });

  const filtered = users.filter((u) => {
    const role = u.role || u.userType;
    const status = u.readerCard?.status || 'Active';
    if (roleFilter !== 'all' && role !== roleFilter) return false;
    if (statusFilter !== 'all' && status !== statusFilter) return false;
    if (debouncedQuery.trim()) {
      const lq = debouncedQuery.trim().toLowerCase();
      if (
        !u.name.toLowerCase().includes(lq) &&
        !u.email.toLowerCase().includes(lq)
      ) {
        return false;
      }
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.readerCard?.memberId || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCreate = async (e) => {
    e.preventDefault();
      const ok = await onCreateUser(form);
    if (ok) {
      setForm({
        name: '',
        email: '',
        phone: '',
        userType: 'client',
        assignedLibraryId: libraries[0]?.id || 'lib-oakwood',
        assignedHubId: hubs[0]?.id || 'hub-willow',
        hubAdminType: HUB_TYPES.HOBBY,
      });
      setShowAdd(false);
    }
  };

  return (
    <div className={styles.stackMd}>
      <SectionHeading
        title="User Management"
        subtitle="View, create, suspend, activate, or remove platform accounts."
        action={
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className={styles.amberBtn}
          >
            <Plus size={14} />
            <span>Add User</span>
          </button>
        }
      />

      {showAdd && (
        <form
          onSubmit={handleCreate}
          className={styles.card}
          style={{
            display: 'grid',
            gap: '0.75rem',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          }}
        >
          <input
            placeholder="Full name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={styles.input}
            required
          />
          <input
            placeholder="Email address"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={styles.input}
            required
          />
          <input
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className={styles.input}
          />
          <select
            value={form.userType}
            onChange={(e) => setForm({ ...form, userType: e.target.value })}
            className={styles.select}
          >
            <option value="client">Client</option>
            <option value="library_admin">Library Admin</option>
            <option value="hub_admin">Hub Admin</option>
          </select>
          {form.userType === 'library_admin' && (
            <select
              aria-label="Assigned Library"
              value={form.assignedLibraryId}
              onChange={(e) => setForm({ ...form, assignedLibraryId: e.target.value })}
              className={styles.select}
            >
              {libraries.map((lib) => (
                <option key={lib.id} value={lib.id}>
                  Library: {lib.name}
                </option>
              ))}
            </select>
          )}
          {form.userType === 'hub_admin' && (
            <>
              <select
                aria-label="Admin Portal Type"
                value={form.hubAdminType}
                onChange={(e) => {
                  const hubAdminType = e.target.value;
                  const firstHub = hubs.find((hub) => hub.hubType === hubAdminType);
                  setForm({
                    ...form,
                    hubAdminType,
                    assignedHubId: firstHub?.id || '',
                  });
                }}
                className={styles.select}
              >
                <option value={HUB_TYPES.HOBBY}>Hobby Hub Admin</option>
                <option value={HUB_TYPES.READING_SPACE}>Reading Space Admin</option>
              </select>
              <select
                aria-label="Assigned Hub"
                value={form.assignedHubId}
                onChange={(e) => setForm({ ...form, assignedHubId: e.target.value })}
                className={styles.select}
                required
              >
                {hubs
                  .filter((hub) => hub.hubType === form.hubAdminType)
                  .map((hub) => (
                    <option key={hub.id} value={hub.id}>
                      Hub: {hub.name}
                    </option>
                  ))}
              </select>
            </>
          )}
          <button type="submit" className={styles.primaryBtn} style={{ justifyContent: 'center' }}>
            Save User
          </button>
        </form>
      )}

      <div className={styles.usersFilterRow}>
        <div className={styles.usersSearchWrap}>
          <Search size={14} className={styles.usersSearchIcon} aria-hidden="true" />
          <input
            type="text"
            value={userQuery}
            onChange={(e) => setUserQuery(e.target.value)}
            placeholder="Search by name or email"
            aria-label="Search by name or email"
            className={styles.usersSearchInput}
          />
          {userQuery.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setUserQuery('');
                setDebouncedQuery('');
              }}
              aria-label="Clear search"
              className={styles.usersSearchClear}
            >
              <X size={13} />
            </button>
          )}
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className={`${styles.select} ${styles.inputCard}`}
        >
          <option value="all">All Roles</option>
          <option value="client">Client</option>
          <option value="library_admin">Library Admin</option>
          <option value="hub_admin">Hub Admin</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={`${styles.select} ${styles.inputCard}`}
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Suspended">Suspended</option>
        </select>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  style={{
                    textAlign: 'center',
                    padding: '1.5rem 1rem',
                    color: 'var(--adm-muted-fg)',
                  }}
                >
                  No users found
                </td>
              </tr>
            ) : (
              filtered.map((u) => {
              const role = u.role || u.userType;
              const status = u.readerCard?.status || 'Active';
              return (
                <tr key={u.email}>
                  <td>
                    <button
                      type="button"
                      onClick={() => setSelectedUser(u)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: 'inherit',
                      }}
                    >
                      <p style={{ fontWeight: 600 }}>{u.name}</p>
                      <p style={{ color: 'var(--adm-muted-fg)' }}>{u.email}</p>
                    </button>
                  </td>
                  <td>{getUserRoleLabel(u)}</td>
                  <td>{u.readerCard?.joinDate || '—'}</td>
                  <td>
                    <StatusBadge label={status} />
                  </td>
                  <td>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                      {role !== 'system_admin' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onToggleStatus(u)}
                            className={styles.outlineBtn}
                          >
                            {status === 'Active' ? (
                              <>
                                <UserX size={13} />
                                <span>Suspend</span>
                              </>
                            ) : (
                              <>
                                <UserCheck size={13} />
                                <span>Activate</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteUser(u)}
                            className={styles.dangerOutlineBtn}
                            aria-label={`Remove ${u.email}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
            )}
          </tbody>
        </table>
      </div>

      {selectedUser && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.cardHead}>
              <h3 className={styles.cardTitle}>{selectedUser.name}</h3>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className={styles.outlineBtn}
              >
                <X size={14} />
              </button>
            </div>
            <div style={{ marginTop: '0.75rem', fontSize: '0.82rem', display: 'grid', gap: '0.4rem' }}>
              <p>
                <strong>Email:</strong> {selectedUser.email}
              </p>
              <p>
                <strong>Role:</strong> {getUserRoleLabel(selectedUser)}
              </p>
              <p>
                <strong>Reader Card:</strong> {selectedUser.readerCard?.memberId}
              </p>
              <p>
                <strong>Home Branch:</strong> {selectedUser.readerCard?.homeBranch}
              </p>
              {selectedUser.assignedLibraryId && onUpdateAssignment && (
                <label style={{ display: 'grid', gap: '0.25rem', marginTop: '0.25rem' }}>
                  <strong>Assigned Library</strong>
                  <select
                    value={selectedUser.assignedLibraryId}
                    onChange={(e) => {
                      onUpdateAssignment(selectedUser.email, {
                        assignedLibraryId: e.target.value,
                      });
                      setSelectedUser((prev) => ({
                        ...prev,
                        assignedLibraryId: e.target.value,
                      }));
                    }}
                    className={styles.select}
                  >
                    {libraries.map((lib) => (
                      <option key={lib.id} value={lib.id}>
                        {lib.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <p>
                <strong>Activity:</strong> {selectedUser.bookingsCount} bookings ·{' '}
                {selectedUser.ordersCount} orders
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function RolesPermissionsSection({ users, onReassignRole }) {
  const [matrix, setMatrix] = useState({
    'system_admin:Catalog & Books': true,
    'system_admin:Borrowings': true,
    'system_admin:Hobby Rooms': true,
    'system_admin:Verifications': true,
    'system_admin:Complaints': true,
    'system_admin:Policies': true,
    'library_admin:Catalog & Books': true,
    'library_admin:Borrowings': true,
    'hub_admin:Hobby Rooms': true,
    'client:Catalog & Books': true,
  });

  const nonAdmins = users.filter((u) => (u.role || u.userType) !== 'system_admin');
  const [targetEmail, setTargetEmail] = useState(nonAdmins[0]?.email || '');
  const [nextRole, setNextRole] = useState('library_admin');

  const modules = [
    'Catalog & Books',
    'Borrowings',
    'Hobby Rooms',
    'Verifications',
    'Complaints',
    'Policies',
  ];
  const roleCols = [
    'system_admin',
    'library_admin',
    'hub_admin',
    'client',
  ];

  return (
    <div className={styles.stackLg}>
      <SectionHeading
        title="Roles & Permissions"
        subtitle="Manage role capabilities and reassign user roles."
      />

      <div className={styles.tableWrap} style={{ padding: '1rem' }}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Module</th>
              {roleCols.map((r) => (
                <th key={r}>{ROLE_DISPLAY_LABELS[r] || r}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {modules.map((mod) => (
              <tr key={mod}>
                <td style={{ fontWeight: 600 }}>{mod}</td>
                {roleCols.map((r) => {
                  const key = `${r}:${mod}`;
                  return (
                    <td key={key}>
                      <input
                        type="checkbox"
                        checked={Boolean(matrix[key])}
                        disabled={r === 'system_admin'}
                        onChange={() =>
                          setMatrix((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {nonAdmins.length > 0 && (
        <div className={styles.card}>
          <h3 className={styles.cardTitle}>Reassign User Role</h3>
          <div
            style={{
              marginTop: '0.75rem',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            <select
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              className={styles.select}
            >
              {nonAdmins.map((u) => (
                <option key={u.email} value={u.email}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
            <select
              value={nextRole}
              onChange={(e) => setNextRole(e.target.value)}
              className={styles.select}
            >
              <option value="client">Client</option>
              <option value="library_admin">Library Admin</option>
              <option value="hub_admin">Hub Admin</option>
            </select>
            <button
              type="button"
              onClick={() => onReassignRole(targetEmail, nextRole)}
              className={styles.primaryBtn}
            >
              Update Role
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function resolveAdminVenueId(adminUser, orgs) {
  if (adminUser.assignedLibraryId && orgs.some((o) => o.id === adminUser.assignedLibraryId)) {
    return adminUser.assignedLibraryId;
  }
  const hubId = adminUser.assignedHubIds?.[0];
  if (hubId && orgs.some((o) => o.id === hubId)) {
    return hubId;
  }
  const branch = adminUser.readerCard?.homeBranch;
  if (branch) {
    const matched = orgs.find((o) => o.name === branch);
    if (matched) return matched.id;
  }
  return '';
}

export function DirectorySection({
  mode,
  users,
  orgs,
  loading = false,
  onToggleStatus,
  onUpdateAssignment,
}) {
  const [inFlightByEmail, setInFlightByEmail] = useState({});
  const [venueOverrides, setVenueOverrides] = useState({});
  const [deactivateTarget, setDeactivateTarget] = useState(null);

  if (mode === 'admins') {
    const admins = users.filter((u) => {
      const role = u.role || u.userType;
      return role === 'library_admin' || role === 'hub_admin';
    });

    const handleVenueChange = async (adminUser, nextVenueId) => {
      const previousVenueId =
        venueOverrides[adminUser.email] ?? resolveAdminVenueId(adminUser, orgs);
      const selectedOrg = orgs.find((o) => o.id === nextVenueId);

      setVenueOverrides((prev) => ({ ...prev, [adminUser.email]: nextVenueId }));
      setInFlightByEmail((prev) => ({ ...prev, [adminUser.email]: true }));

      try {
        const updates = selectedOrg
          ? {
              homeBranch: selectedOrg.name,
              assignedLibraryId: selectedOrg.kind === 'Library' ? selectedOrg.id : '',
              assignedHubIds: selectedOrg.kind === 'Hobby Hub' ? [selectedOrg.id] : [],
              ...(selectedOrg.kind === 'Hobby Hub'
                ? { hubAdminType: selectedOrg.hubType || HUB_TYPES.HOBBY }
                : {}),
            }
          : {
              homeBranch: 'Unassigned',
              assignedLibraryId: '',
              assignedHubIds: [],
            };

        const ok = await onUpdateAssignment?.(adminUser.email, updates);
        if (ok === false) {
          setVenueOverrides((prev) => ({
            ...prev,
            [adminUser.email]: previousVenueId,
          }));
        }
      } finally {
        setInFlightByEmail((prev) => ({ ...prev, [adminUser.email]: false }));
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
              Administrators Management
            </h1>
            <p className={styles.sectionSub}>
              Assign Library, Hobby Hub, and Reading Space Administrators to venues and manage their status.
            </p>
          </div>
        </div>

        {loading ? (
          <div className={styles.adminGrid2} aria-busy="true">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className={styles.adminSkeleton} />
            ))}
          </div>
        ) : admins.length === 0 ? (
          <div className={styles.card} style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
            <p style={{ fontWeight: 600 }}>No administrators found.</p>
            <p style={{ fontSize: '0.82rem', color: 'var(--adm-muted-fg)', marginTop: '0.25rem' }}>
              Library, Hobby Hub, and Reading Space Administrators added via User Management will appear here.
            </p>
          </div>
        ) : (
          <div className={styles.adminGrid2}>
            {admins.map((u) => {
              const roleLabel = getUserRoleLabel(u);
              const status = u.readerCard?.status || 'Active';
              const isRowBusy = Boolean(inFlightByEmail[u.email]);
              const currentVenueId =
                venueOverrides[u.email] ?? resolveAdminVenueId(u, orgs);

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
                    <select
                      value={currentVenueId}
                      disabled={isRowBusy}
                      aria-label={`Assign venue for ${u.name}`}
                      onChange={(e) => handleVenueChange(u, e.target.value)}
                      className={styles.adminVenueSelect}
                    >
                      <option value="">Unassigned</option>
                      {orgs.map((org) => (
                        <option key={org.id} value={org.id}>
                          {org.name} ({org.kind})
                        </option>
                      ))}
                    </select>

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
    const role = u.role || u.userType;
    return role === 'client';
  });

  return (
    <div className={styles.stackMd}>
      <SectionHeading
        title="Clients"
        subtitle="Registered neighborhood readers, borrowing counts, and account status."
      />

      <div className={styles.grid2}>
        {list.map((u) => {
          const role = u.role || u.userType;
          const status = u.readerCard?.status || 'Active';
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
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  fontSize: '0.75rem',
                }}
              >
                <span style={{ color: 'var(--adm-muted-fg)' }}>
                  {u.ordersCount} orders · {u.bookingsCount} bookings
                </span>
                <button
                  type="button"
                  onClick={() => onToggleStatus(u)}
                  className={styles.outlineBtn}
                >
                  {status === 'Active' ? 'Suspend' : 'Activate'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function VerificationCenterSection({ verifications, onDecision }) {
  const [tab, setTab] = useState('Library');
  const [reasons, setReasons] = useState({});
  const getVerificationType = (item) =>
    item.type === 'Hobby Hub' && item.hubType === HUB_TYPES.READING_SPACE
      ? 'Reading Space'
      : item.type;
  const filtered = verifications.filter((item) => getVerificationType(item) === tab);

  return (
    <div className={styles.stackMd}>
      <SectionHeading
        title="Verification Center"
        subtitle="Approve, reject, or request more info for Libraries, Hobby Hubs, Reading Spaces, and Sellers."
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {['Library', 'Hobby Hub', 'Reading Space', 'Seller'].map((type) => (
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
        {filtered.map((v) => (
          <div key={v.id} className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h3 className={styles.cardTitle}>{v.name}</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--adm-muted-fg)' }}>
                  Applicant: {v.applicant}
                  {v.applicantEmail ? ` (${v.applicantEmail})` : ''} · Submitted {v.submittedAt}
                </p>
                {(v.location || v.openingHours || v.phone) && (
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
                value={reasons[v.id] || ''}
                onChange={(e) =>
                  setReasons((prev) => ({ ...prev, [v.id]: e.target.value }))
                }
                className={styles.input}
                style={{ flex: '1 1 200px' }}
              />
              <button
                type="button"
                onClick={() => onDecision(v.id, 'Approved', reasons[v.id])}
                className={styles.primaryBtn}
              >
                <Check size={13} />
                <span>Approve</span>
              </button>
              <button
                type="button"
                onClick={() => onDecision(v.id, 'Needs info', reasons[v.id])}
                className={styles.outlineBtn}
              >
                Request Info
              </button>
              <button
                type="button"
                onClick={() => onDecision(v.id, 'Rejected', reasons[v.id])}
                className={styles.dangerOutlineBtn}
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function findAssignedAdminForOrg(org, users) {
  return (users || []).find((u) => {
    const role = u.role || u.userType;
    if (role !== 'library_admin' && role !== 'hub_admin') return false;
    if (u.assignedLibraryId && u.assignedLibraryId === org.id) return true;
    if (Array.isArray(u.assignedHubIds) && u.assignedHubIds.includes(org.id)) return true;
    if (u.readerCard?.homeBranch && u.readerCard.homeBranch === org.name) return true;
    return false;
  });
}

export function OrgsOversightSection({ orgs, users = [], loading = false, onToggleOrg }) {
  const { navigate } = useRouter();
  const [inFlightByOrgId, setInFlightByOrgId] = useState({});
  const [suspendTarget, setSuspendTarget] = useState(null);

  const handleToggleStatus = async (org) => {
    if (org.status === 'Active') {
      setSuspendTarget(org);
      return;
    }
    setInFlightByOrgId((prev) => ({ ...prev, [org.id]: true }));
    try {
      await onToggleOrg?.(org.id);
    } finally {
      setInFlightByOrgId((prev) => ({ ...prev, [org.id]: false }));
    }
  };

  const confirmSuspend = async () => {
    if (!suspendTarget) return;
    const target = suspendTarget;
    setSuspendTarget(null);
    setInFlightByOrgId((prev) => ({ ...prev, [target.id]: true }));
    try {
      await onToggleOrg?.(target.id);
    } finally {
      setInFlightByOrgId((prev) => ({ ...prev, [target.id]: false }));
    }
  };

  const handleViewAsAdmin = (org, assignedAdmin) => {
    const baseRoute =
      org.kind === 'Library'
        ? '/library-admin'
        : org.hubType === 'Reading_Space_Hub'
          ? '/reading-space-admin'
          : '/hobby-hub-admin';
    const params = new URLSearchParams({
      venueId: org.id,
      oversight: 'readonly',
    });
    if (assignedAdmin?.id) {
      params.set('adminId', assignedAdmin.id);
    }
    navigate(`${baseRoute}?${params.toString()}`);
  };

  return (
    <div className={styles.stackMd}>
      <div className={styles.sectionHeader}>
        <div>
          <h1 className={`${styles.sectionTitle} ${styles.adminTitleBold}`}>
            Libraries &amp; Hubs Oversight
          </h1>
          <p className={styles.sectionSub}>
            Monitor registered venues, toggle status, or open their role view in read-only oversight.
          </p>
        </div>
      </div>

      {loading ? (
        <div className={styles.adminGrid2} aria-busy="true">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className={styles.adminSkeleton} />
          ))}
        </div>
      ) : orgs.length === 0 ? (
        <div className={styles.card} style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
          <p style={{ fontWeight: 600 }}>No registered venues found.</p>
          <p style={{ fontSize: '0.82rem', color: 'var(--adm-muted-fg)', marginTop: '0.25rem' }}>
            Registered Libraries and Hobby Hubs will appear here.
          </p>
        </div>
      ) : (
        <div className={styles.adminGrid2}>
          {orgs.map((org) => {
            const assignedAdmin = findAssignedAdminForOrg(org, users);
            const adminDisplayName = assignedAdmin?.name || 'Unassigned';
            const isBusy = Boolean(inFlightByOrgId[org.id]);
            const statsText =
              org.monthlyBookings !== undefined && org.itemsCount !== undefined
                ? `${org.monthlyBookings} monthly bookings · ${org.itemsCount} items/rooms`
                : `Capacity: ${org.capacity ?? '—'} seats`;

            return (
              <div key={org.id} className={styles.orgCard}>
                <div className={styles.adminCardTop}>
                  <div style={{ minWidth: 0 }}>
                    <p
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: 'var(--adm-muted-fg)',
                      }}
                    >
                      {org.kind === 'Library' ? 'LIBRARY' : 'HOBBY HUB'}
                    </p>
                    <h3
                      style={{
                        marginTop: '0.2rem',
                        fontFamily: 'var(--adm-font-serif)',
                        fontSize: '1.12rem',
                        fontWeight: 700,
                        color: 'var(--adm-fg)',
                      }}
                    >
                      {org.name}
                    </h3>
                    <p
                      style={{
                        marginTop: '0.2rem',
                        fontSize: '0.78rem',
                        color: 'var(--adm-muted-fg)',
                      }}
                    >
                      {org.address || org.location} · Admin: {adminDisplayName}
                    </p>
                  </div>
                  <StatusBadge label={org.status} />
                </div>

                <div className={styles.orgBottomRow}>
                  <span style={{ fontSize: '0.78rem', color: 'var(--adm-muted-fg)' }}>
                    {statsText}
                  </span>

                  <div className={styles.orgBtnGroup}>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleViewAsAdmin(org, assignedAdmin)}
                      className={styles.orgPillBtn}
                    >
                      <ExternalLink size={13} />
                      <span>View as Admin</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleStatus(org)}
                      className={styles.orgPillBtn}
                    >
                      {isBusy
                        ? 'Updating...'
                        : org.status === 'Active'
                        ? 'Suspend'
                        : 'Reactivate'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {suspendTarget && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.cardHead}>
              <h3 className={styles.cardTitle}>Suspend {suspendTarget.name}?</h3>
              <button
                type="button"
                onClick={() => setSuspendTarget(null)}
                className={styles.outlineBtn}
                aria-label="Close confirmation"
              >
                <X size={14} />
              </button>
            </div>
            <p style={{ marginTop: '0.75rem', fontSize: '0.84rem', color: 'var(--adm-muted-fg)' }}>
              {suspendTarget.name} will be marked as Suspended until reactivated.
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
                onClick={() => setSuspendTarget(null)}
                className={styles.outlineBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSuspend}
                className={styles.dangerOutlineBtn}
              >
                Suspend
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function CategoriesSection({ actorEmail, onNotify, onSyncCategories }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState('Book Category');
  const [name, setName] = useState('');
  const [inlineError, setInlineError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmUncategorize, setConfirmUncategorize] = useState(false);
  const editInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    if (!actorEmail) return;
    setLoading(true);
    systemAdminService
      .getCategories(actorEmail)
      .then((list) => {
        if (active) setCategories(list);
      })
      .catch((err) => {
        onNotify?.(err.message || 'Could not load categories.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [actorEmail, onNotify]);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const validateName = (raw, targetKind, excludeId = null) => {
    const trimmed = String(raw || '').trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      return 'Category name must be between 2 and 60 characters.';
    }
    const dup = categories.some(
      (c) =>
        c.id !== excludeId &&
        c.kind === targetKind &&
        c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) {
      return `"${trimmed}" already exists in ${targetKind}.`;
    }
    return '';
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const errMsg = validateName(name, kind);
    if (errMsg) {
      setInlineError(errMsg);
      onNotify?.(errMsg, 'error');
      return;
    }
    setInlineError('');
    try {
      const updated = await systemAdminService.addCategory(
        actorEmail,
        'System Administrator',
        name,
        kind
      );
      setCategories(updated);
      onSyncCategories?.(updated);
      setName('');
      onNotify?.(`Added "${name.trim()}" to ${kind}.`);
    } catch (err) {
      setInlineError(err.message || 'Could not add category.');
      onNotify?.(err.message || 'Could not add category.', 'error');
    }
  };

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setEditingName(cat.name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingName('');
  };

  const saveEdit = async (cat) => {
    const errMsg = validateName(editingName, cat.kind, cat.id);
    if (errMsg) {
      onNotify?.(errMsg, 'error');
      return;
    }
    try {
      const updated = await systemAdminService.updateCategory(
        actorEmail,
        'System Administrator',
        cat.id,
        editingName
      );
      setCategories(updated);
      onSyncCategories?.(updated);
      cancelEdit();
      onNotify?.(`Renamed category to "${editingName.trim()}".`);
    } catch (err) {
      onNotify?.(err.message || 'Could not update category.', 'error');
    }
  };

  const openDeleteModal = (cat) => {
    setDeleteTarget(cat);
    setConfirmUncategorize(false);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const hasLinked = (deleteTarget.linkedCount || 0) > 0;
    if (hasLinked && !confirmUncategorize) {
      return;
    }
    try {
      const updated = await systemAdminService.deleteCategory(
        actorEmail,
        'System Administrator',
        deleteTarget.id,
        { forceUncategorize: hasLinked && confirmUncategorize }
      );
      setCategories(updated);
      onSyncCategories?.(updated);
      onNotify?.(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
    } catch (err) {
      onNotify?.(err.message || 'Could not delete category.', 'error');
    }
  };

  return (
    <div className={styles.stackMd}>
      <SectionHeading
        title="Website-wide Categories"
        subtitle="Manage global Book Categories, Hobby Categories, and Equipment Types."
      />

      <form onSubmit={handleAdd} className={styles.catAddBar} noValidate>
        <select
          value={kind}
          onChange={(e) => {
            setKind(e.target.value);
            if (inlineError) setInlineError('');
          }}
          aria-label="Category type"
          className={styles.catSelect}
        >
          <option value="Book Category">Book Category</option>
          <option value="Hobby Category">Hobby Category</option>
          <option value="Equipment Type">Equipment Type</option>
        </select>

        <input
          type="text"
          placeholder="New category name..."
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (inlineError) setInlineError('');
          }}
          className={styles.catInput}
          aria-label="New category name"
        />

        <button type="submit" className={styles.catAddBtn}>
          <Plus size={15} />
          <span>Add</span>
        </button>

        {inlineError && (
          <p
            role="alert"
            style={{
              width: '100%',
              fontSize: '0.78rem',
              color: 'var(--adm-danger)',
              marginTop: '0.15rem',
            }}
          >
            {inlineError}
          </p>
        )}
      </form>

      {loading ? (
        <div className={styles.catGrid} aria-busy="true">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className={styles.catSkeleton} />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className={styles.card} style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
          <p style={{ fontWeight: 600 }}>No categories yet.</p>
          <p style={{ fontSize: '0.82rem', color: 'var(--adm-muted-fg)', marginTop: '0.25rem' }}>
            Use the bar above to create your first Book Category, Hobby Category, or Equipment Type.
          </p>
        </div>
      ) : (
        <div className={styles.catGrid}>
          {categories.map((cat) => {
            const isEditing = editingId === cat.id;
            const linked = cat.linkedCount ?? 0;
            return (
              <div key={cat.id} className={styles.catCard}>
                <div className={styles.catMeta}>
                  {isEditing ? (
                    <input
                      ref={editInputRef}
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          saveEdit(cat);
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          cancelEdit();
                        }
                      }}
                      className={styles.catInlineInput}
                      aria-label={`Edit ${cat.name}`}
                    />
                  ) : (
                    <p className={styles.catName}>{cat.name}</p>
                  )}
                  <p className={styles.catSub}>
                    {cat.kind} · {linked} linked
                  </p>
                </div>

                <div className={styles.catActions}>
                  {isEditing ? (
                    <>
                      <button
                        type="button"
                        onClick={() => saveEdit(cat)}
                        title="Save"
                        aria-label="Save category name"
                        className={`${styles.catIconBtn} ${styles.catSaveIconBtn}`}
                      >
                        <Check size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={cancelEdit}
                        title="Cancel"
                        aria-label="Cancel editing"
                        className={`${styles.catIconBtn} ${styles.catCancelIconBtn}`}
                      >
                        <X size={16} />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        title="Edit"
                        aria-label={`Edit ${cat.name}`}
                        className={`${styles.catIconBtn} ${styles.catEditBtn}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(cat)}
                        title="Delete"
                        aria-label={`Delete ${cat.name}`}
                        className={`${styles.catIconBtn} ${styles.catDeleteBtn}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleteTarget && (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true">
          <div className={styles.modalCard}>
            <div className={styles.cardHead}>
              <h3 className={styles.cardTitle}>Delete {deleteTarget.name}?</h3>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className={styles.outlineBtn}
                aria-label="Close dialog"
              >
                <X size={14} />
              </button>
            </div>

            {(deleteTarget.linkedCount || 0) > 0 ? (
              <div style={{ marginTop: '0.85rem', fontSize: '0.84rem' }}>
                <p style={{ color: 'var(--adm-danger)', fontWeight: 600 }}>
                  {deleteTarget.linkedCount} items are linked to this category.
                </p>
                <p style={{ color: 'var(--adm-muted-fg)', marginTop: '0.35rem' }}>
                  Deleting it will leave those linked items uncategorized.
                </p>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    marginTop: '0.85rem',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={confirmUncategorize}
                    onChange={(e) => setConfirmUncategorize(e.target.checked)}
                  />
                  <span>
                    I confirm uncategorizing {deleteTarget.linkedCount} linked items
                  </span>
                </label>
              </div>
            ) : (
              <p style={{ marginTop: '0.75rem', fontSize: '0.84rem', color: 'var(--adm-muted-fg)' }}>
                This category has no linked items and will be permanently removed.
              </p>
            )}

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
                onClick={() => setDeleteTarget(null)}
                className={styles.outlineBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={(deleteTarget.linkedCount || 0) > 0 && !confirmUncategorize}
                onClick={handleConfirmDelete}
                className={styles.dangerOutlineBtn}
                style={{
                  opacity:
                    (deleteTarget.linkedCount || 0) > 0 && !confirmUncategorize ? 0.45 : 1,
                  cursor:
                    (deleteTarget.linkedCount || 0) > 0 && !confirmUncategorize
                      ? 'not-allowed'
                      : 'pointer',
                }}
              >
                Delete Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
