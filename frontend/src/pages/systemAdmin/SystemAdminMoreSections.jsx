import { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCheck, Download, Eye, EyeOff, Lock } from 'lucide-react';
import { StatusBadge } from '../../components/systemAdmin/DashboardShell';
import { normalizeRole, ROLES } from '../../config/roles';
import { systemAdminService } from '../../services/systemAdminService';
import { SectionHeading } from './SystemAdminSections';
import {
  DetailedReport,
  ManagerialReport,
  formatMoney,
  formatNumber,
  summarize,
} from '../../components/admin/ReportsKit';
import styles from './SystemAdmin.module.css';

function exportCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [
    headers.map(esc).join(','),
    ...rows.map((r) => r.map(esc).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ComplaintsSection({ complaints, onUpdateComplaint }) {
  const [selectedId, setSelectedId] = useState(complaints[0]?.id || null);
  const [note, setNote] = useState('');
  const selected = complaints.find((c) => c.id === selectedId) || complaints[0] || null;

  const act = (status) => {
    if (!selected) return;
    onUpdateComplaint(selected.id, status, note.trim() || `Marked ${status}`);
    setNote('');
  };

  return (
    <div className={styles.stackMd}>
      <SectionHeading
        title="Complaints & Reported Listings"
        subtitle="Review tickets, log notes, and resolve or dismiss disputes with an audit trail."
      />

      <div
        style={{
          display: 'grid',
          gap: '1.25rem',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
        }}
      >
        <div className={styles.stackMd} style={{ gap: '0.625rem' }}>
          {complaints.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedId(c.id)}
              className={styles.card}
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                borderColor:
                  selected?.id === c.id ? 'var(--adm-primary)' : 'var(--adm-border)',
                background:
                  selected?.id === c.id
                    ? 'color-mix(in oklch, var(--adm-secondary) 50%, transparent)'
                    : 'var(--adm-card)',
              }}
            >
              <div className={styles.cardHead}>
                <p style={{ fontWeight: 600, fontSize: '0.82rem' }}>{c.target}</p>
                <StatusBadge label={c.status} />
              </div>
              <p style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: 'var(--adm-muted-fg)' }}>
                {c.type} · Priority: {c.priority}
              </p>
            </button>
          ))}
        </div>

        {selected && (
          <div className={styles.card}>
            <div className={styles.cardHead}>
              <h3 className={styles.cardTitle}>{selected.target}</h3>
              <StatusBadge label={selected.status} />
            </div>
            <p style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--adm-muted-fg)' }}>
              Reported by {selected.reporter} · {selected.createdAt}
            </p>
            <p style={{ marginTop: '0.75rem', fontSize: '0.84rem' }}>{selected.description}</p>

            <div style={{ marginTop: '1rem' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 600 }}>Audit Trail</p>
              <ul
                style={{
                  marginTop: '0.4rem',
                  paddingLeft: '1.1rem',
                  fontSize: '0.75rem',
                  color: 'var(--adm-muted-fg)',
                }}
              >
                {(selected.auditTrail || []).map((entry, idx) => (
                  <li key={idx}>{entry}</li>
                ))}
              </ul>
            </div>

            <div
              style={{
                marginTop: '1rem',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <input
                placeholder="Add resolution note..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={styles.input}
                style={{ flex: '1 1 180px' }}
              />
              <button
                type="button"
                onClick={() => act('Resolved')}
                className={styles.primaryBtn}
              >
                Resolve
              </button>
              <button
                type="button"
                onClick={() => act('In review')}
                className={styles.outlineBtn}
              >
                In Review
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ReportsActivitySection({ activityLogs, dashboardData }) {
  const [filter, setFilter] = useState('');
  const filtered = activityLogs.filter(
    (log) =>
      !filter.trim() ||
      log.actor.toLowerCase().includes(filter.toLowerCase()) ||
      log.action.toLowerCase().includes(filter.toLowerCase())
  );

  const report = useMemo(() => {
    if (!dashboardData) return null;

    const totalUsers = Number(dashboardData.totalUsers ?? 0);
    const venues = Number(dashboardData.verifiedVenues ?? 0);
    const libraries = Number(dashboardData.totalLibraries ?? 0);
    const hubCount = Number(dashboardData.totalHobbyHubs ?? 0);
    const orders = Number(dashboardData.totalOrders ?? 0);
    const revenue = Number(dashboardData.platformRevenue ?? 0);

    const growth = (dashboardData.userGrowth || []).map((point) => ({
      month: String(point.name ?? '—'),
      users: Number(point.users ?? 0),
    }));
    const sales = (dashboardData.salesRevenue || []).map((point) => ({
      month: String(point.name ?? '—'),
      revenue: Number(point.revenue ?? 0),
    }));

    const userStats = summarize(growth.map((p) => p.users));
    const revenueStats = summarize(sales.map((p) => p.revenue));
    const salesTotal = revenueStats.sum;

    return {
      managerial: [
        {
          title: 'Platform Statistics',
          subtitle: 'Overall platform totals (averages derived per venue / order).',
          items: [
            { label: 'Total Users', value: formatNumber(totalUsers) },
            { label: 'Verified Venues', value: formatNumber(venues) },
            { label: 'Libraries', value: formatNumber(libraries) },
            { label: 'Hobby Hubs', value: formatNumber(hubCount) },
            { label: 'Total Orders', value: formatNumber(orders) },
            { label: 'Platform Revenue', value: formatMoney(revenue) },
            {
              label: 'Avg Revenue / Venue',
              value: formatMoney(venues ? revenue / venues : 0),
            },
            {
              label: 'Avg Orders / Venue',
              value: formatNumber(venues ? orders / venues : 0, 1),
            },
          ],
        },
        {
          title: 'Revenue & Growth Statistics',
          subtitle: 'Monthly aggregates across the tracked periods (min / max / avg).',
          items: [
            { label: 'Peak Monthly Users', value: formatNumber(userStats.max) },
            { label: 'Avg Monthly Users', value: formatNumber(userStats.avg, 1) },
            { label: 'Lowest Monthly Users', value: formatNumber(userStats.min) },
            { label: 'Peak Monthly Revenue', value: formatMoney(revenueStats.max) },
            { label: 'Avg Monthly Revenue', value: formatMoney(revenueStats.avg) },
            { label: 'Lowest Monthly Revenue', value: formatMoney(revenueStats.min) },
          ],
        },
      ],
      detailed: [
        {
          title: 'Monthly Sales Revenue',
          groups: [
            {
              id: 'revenue',
              label: 'Revenue',
              caption: 'Revenue grouped by month — choose “Sort by” to order rows.',
              columns: [
                { key: 'month', header: 'Month', sortValue: (r) => r.month },
                {
                  key: 'revenue',
                  header: 'Revenue',
                  align: 'right',
                  render: (r) => formatMoney(r.revenue),
                  sortValue: (r) => r.revenue,
                },
                {
                  key: 'share',
                  header: 'Share',
                  align: 'right',
                  render: (r) =>
                    `${salesTotal ? ((r.revenue / salesTotal) * 100).toFixed(1) : '0.0'}%`,
                  sortValue: (r) => r.revenue,
                },
              ],
              rows: sales,
              rowKey: (r) => r.month,
            },
          ],
        },
        {
          title: 'Monthly User Growth',
          groups: [
            {
              id: 'growth',
              label: 'Users',
              caption: 'New users grouped by month — choose “Sort by” to order rows.',
              columns: [
                { key: 'month', header: 'Month', sortValue: (r) => r.month },
                {
                  key: 'users',
                  header: 'New Users',
                  align: 'right',
                  render: (r) => formatNumber(r.users),
                  sortValue: (r) => r.users,
                },
              ],
              rows: growth,
              rowKey: (r) => r.month,
            },
          ],
        },
      ],
    };
  }, [dashboardData]);

  return (
    <div className={styles.stackMd}>
      <SectionHeading
        title="Reports, Statistics & System Activity"
        subtitle="Managerial and detailed statistical reports plus the audit log (with CSV export)."
        action={
          <button
            type="button"
            onClick={() =>
              exportCsv(
                'area-activity-log.csv',
                ['Actor', 'Action', 'Target', 'Timestamp'],
                filtered.map((l) => [l.actor, l.action, l.target, l.timestamp])
              )
            }
            className={styles.outlineBtn}
          >
            <Download size={14} />
            <span>Export Activity CSV</span>
          </button>
        }
      />

      <input
        type="search"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Filter activity by actor or action..."
        className={`${styles.input} ${styles.inputCard}`}
        style={{ maxWidth: '24rem' }}
      />

      <div className={styles.tableWrap}>
        {filtered.map((log, i) => (
          <div
            key={log.id}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              padding: '0.75rem 1rem',
              fontSize: '0.75rem',
              borderBottom:
                i === filtered.length - 1 ? 'none' : '1px solid var(--adm-border)',
            }}
          >
            <div>
              <span style={{ fontWeight: 600 }}>{log.actor}</span> · {log.action}
            </div>
            <div style={{ color: 'var(--adm-muted-fg)' }}>
              {log.target} · {log.timestamp}
            </div>
          </div>
        ))}
      </div>

      {report ? (
        <>
          {report.managerial.map((m) => (
            <ManagerialReport
              key={m.title}
              title={m.title}
              subtitle={m.subtitle}
              items={m.items}
            />
          ))}
          {report.detailed.map((d) => (
            <DetailedReport key={d.title} title={d.title} groups={d.groups} />
          ))}
        </>
      ) : (
        <p className={styles.sectionSub}>
          Platform statistics load together with the dashboard data.
        </p>
      )}
    </div>
  );
}

const PROFILE_ROLE_LABELS = {
  [ROLES.SYSTEM_ADMIN]: 'System Admin',
  [ROLES.LIBRARY_ADMIN]: 'Library Admin',
  [ROLES.HUB_ADMIN]: 'Hub Admin',
  [ROLES.CLIENT]: 'Client',
};

function getInitials(name) {
  const parts = String(name || 'CB')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'CB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function NotificationsSection({ notifications = [], loading = false, onMarkAllRead }) {
  return (
    <div className={styles.stackMd}>
      <SectionHeading
        title="Notifications"
        subtitle="Recent alerts and system activity."
      />

      {loading ? (
        <div className={styles.card} aria-busy="true">
          <div className={styles.orderSkeletonRow} />
          <div className={styles.orderSkeletonRow} />
          <div className={styles.orderSkeletonRow} />
        </div>
      ) : (
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <h2
              className={styles.cardTitle}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Bell size={16} style={{ color: 'var(--adm-primary)' }} />
              <span>Notification Center</span>
            </h2>
            {notifications.length > 0 && (
              <button type="button" onClick={onMarkAllRead} className={styles.linkBtn}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                  <CheckCheck size={13} />
                  Mark all read
                </span>
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p
              style={{
                padding: '2.25rem 1rem',
                textAlign: 'center',
                color: 'var(--adm-muted-fg)',
                fontSize: '0.88rem',
              }}
            >
              You&apos;re all caught up.
            </p>
          ) : (
            <div className={styles.listStack}>
              {notifications.map((n) => (
                <div key={n.id} className={styles.listItem}>
                  <div>
                    <p style={{ fontWeight: 600 }}>{n.title}</p>
                    <p style={{ color: 'var(--adm-muted-fg)' }}>{n.detail}</p>
                    <p
                      style={{
                        marginTop: '0.2rem',
                        fontSize: '11px',
                        color: 'var(--adm-muted-fg)',
                      }}
                    >
                      {n.time}
                    </p>
                  </div>
                  {!n.read && <StatusBadge label="Open" />}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ProfileSection({
  user,
  loading = false,
  loadError = '',
  onRetryProfile,
  onSaveProfile,
  onChangePassword,
  onNotify,
}) {
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwErrors, setPwErrors] = useState({});

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user?.name, user?.phone]);

  const roleKey = normalizeRole(user);
  const roleDisplay = PROFILE_ROLE_LABELS[roleKey] || roleKey;
  const accountStatus = user?.readerCard?.status || 'Active';
  const memberSince = user?.readerCard?.joinDate;

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      if (loadError) {
        await onRetryProfile?.();
      } else {
        await onSaveProfile({ name, phone });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const resetPasswordForm = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwErrors({});
    setShowCurrent(false);
    setShowNew(false);
    setShowConfirm(false);
  };

  const togglePasswordCard = () => {
    if (pwOpen) {
      resetPasswordForm();
      setPwOpen(false);
    } else {
      setPwOpen(true);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!currentPassword) {
      nextErrors.currentPassword = 'Current password is required.';
    }
    if (!newPassword) {
      nextErrors.newPassword = 'New password is required.';
    } else if (newPassword.length < 8) {
      nextErrors.newPassword = 'New password must be at least 8 characters.';
    }
    if (!confirmPassword) {
      nextErrors.confirmPassword = 'Please confirm your new password.';
    } else if (confirmPassword !== newPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    setPwErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSavingPassword(true);
    try {
      await onChangePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      onNotify?.('Password updated successfully.');
      resetPasswordForm();
      setPwOpen(false);
    } catch (error) {
      setPwErrors({
        form: error.message || 'Could not update password. Please try again.',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading || !user) {
    return (
      <div className={styles.stackLg} aria-busy="true">
        <SectionHeading
          title="Profile"
          subtitle="Your personal details and account settings."
        />
        <div className={styles.card}>
          <div className={styles.orderSkeletonRow} />
        </div>
        <div className={styles.profileGrid2}>
          <div className={styles.card}>
            <div className={styles.orderSkeletonRow} />
          </div>
          <div className={styles.card}>
            <div className={styles.orderSkeletonRow} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.stackLg}>
      <SectionHeading
        title="Profile"
        subtitle="Your personal details and account settings."
      />

      <div className={styles.profileHeaderCard}>
        <div className={styles.profileAvatar} aria-hidden="true">
          {getInitials(user.name)}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h2
            style={{
              fontFamily: 'var(--adm-font-serif)',
              fontSize: '1.35rem',
              fontWeight: 700,
              color: 'var(--adm-fg)',
            }}
          >
            {user.name}
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--adm-muted-fg)' }}>
            {user.email}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.55rem' }}>
            <StatusBadge label={roleDisplay} tone="amber" />
            <StatusBadge label={accountStatus} />
          </div>
        </div>
      </div>

      <div className={styles.profileGrid2}>
        <form className={styles.card} onSubmit={handleProfileSubmit}>
          <h2 className={styles.cardTitle}>Personal Information</h2>
          <div className={styles.stackMd} style={{ marginTop: '0.9rem', gap: '0.85rem' }}>
            <div>
              <label
                htmlFor="profile-full-name"
                style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.78rem', fontWeight: 500 }}
              >
                Full Name
              </label>
              <input
                id="profile-full-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={styles.profileInput}
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.78rem', fontWeight: 500 }}
              >
                Email Address
              </label>
              <input
                id="profile-email"
                value={user.email || ''}
                disabled
                className={`${styles.profileInput} ${styles.profileInputReadOnly}`}
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.78rem', fontWeight: 500 }}
              >
                Phone
              </label>
              <input
                id="profile-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={styles.profileInput}
              />
            </div>

            <div>
              {loadError && (
                <p className={styles.fieldErrorText} role="alert">
                  {loadError}
                </p>
              )}
              <button type="submit" disabled={savingProfile} className={styles.amberPillBtn}>
                {savingProfile
                  ? loadError
                    ? 'Retrying...'
                    : 'Saving...'
                  : loadError
                    ? 'Retry Profile Load'
                    : 'Save Profile'}
              </button>
            </div>
          </div>
        </form>

        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Account Details</h2>
          <div className={styles.listStack} style={{ marginTop: '0.9rem' }}>
            <div className={styles.listItem}>
              <span style={{ color: 'var(--adm-muted-fg)' }}>Role</span>
              <span style={{ fontWeight: 600 }}>{roleDisplay}</span>
            </div>
            <div className={styles.listItem}>
              <span style={{ color: 'var(--adm-muted-fg)' }}>Account Status</span>
              <StatusBadge label={accountStatus} />
            </div>
            {memberSince && (
              <div className={styles.listItem}>
                <span style={{ color: 'var(--adm-muted-fg)' }}>Member since</span>
                <span style={{ fontWeight: 600 }}>{memberSince}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHead}>
          <div>
            <h2 className={styles.cardTitle}>Security</h2>
            <p style={{ fontSize: '0.78rem', color: 'var(--adm-muted-fg)', marginTop: '0.15rem' }}>
              Password
            </p>
          </div>
          <button
            type="button"
            onClick={togglePasswordCard}
            className={styles.orgPillBtn}
            aria-expanded={pwOpen}
          >
            <Lock size={14} />
            <span>Change Password</span>
          </button>
        </div>

        {pwOpen && (
          <form
            onSubmit={handlePasswordSubmit}
            style={{
              marginTop: '1.15rem',
              paddingTop: '1.15rem',
              borderTop: '1px solid var(--adm-border)',
              display: 'grid',
              gap: '0.9rem',
            }}
            noValidate
          >
            <div className={styles.profileGrid2}>
              <div>
                <label
                  htmlFor="sec-current-pw"
                  style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.78rem', fontWeight: 500 }}
                >
                  Current Password
                </label>
                <div className={styles.pwFieldWrap}>
                  <input
                    id="sec-current-pw"
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => {
                      setCurrentPassword(e.target.value);
                      if (pwErrors.currentPassword) {
                        setPwErrors((prev) => ({ ...prev, currentPassword: '' }));
                      }
                    }}
                    className={styles.profileInput}
                    style={{ paddingRight: '2.4rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    className={styles.pwEyeBtn}
                    aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  >
                    {showCurrent ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {pwErrors.currentPassword && (
                  <p className={styles.fieldErrorText}>{pwErrors.currentPassword}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="sec-new-pw"
                  style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.78rem', fontWeight: 500 }}
                >
                  New Password
                </label>
                <div className={styles.pwFieldWrap}>
                  <input
                    id="sec-new-pw"
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (pwErrors.newPassword) {
                        setPwErrors((prev) => ({ ...prev, newPassword: '' }));
                      }
                    }}
                    className={styles.profileInput}
                    style={{ paddingRight: '2.4rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    className={styles.pwEyeBtn}
                    aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  >
                    {showNew ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {pwErrors.newPassword && (
                  <p className={styles.fieldErrorText}>{pwErrors.newPassword}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="sec-confirm-pw"
                  style={{ display: 'block', marginBottom: '0.3rem', fontSize: '0.78rem', fontWeight: 500 }}
                >
                  Confirm New Password
                </label>
                <div className={styles.pwFieldWrap}>
                  <input
                    id="sec-confirm-pw"
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (pwErrors.confirmPassword) {
                        setPwErrors((prev) => ({ ...prev, confirmPassword: '' }));
                      }
                    }}
                    className={styles.profileInput}
                    style={{ paddingRight: '2.4rem' }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    className={styles.pwEyeBtn}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {pwErrors.confirmPassword && (
                  <p className={styles.fieldErrorText}>{pwErrors.confirmPassword}</p>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
              {pwErrors.form && (
                <p className={styles.fieldErrorText} role="alert">
                  {pwErrors.form}
                </p>
              )}
              <button type="submit" disabled={savingPassword} className={styles.amberPillBtn}>
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
              <button
                type="button"
                onClick={() => {
                  resetPasswordForm();
                  setPwOpen(false);
                }}
                className={styles.orgPillBtn}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
