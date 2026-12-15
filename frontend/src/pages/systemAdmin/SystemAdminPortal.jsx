import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  BarChart3,
  Bell,
  LayoutDashboard,
  User,
  UserCheck,
  UserCog,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { ROLES } from '../../config/roles';
import { Skeleton } from '../../components/admin/AdminPrimitives';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../context/RouterContext';
import { getAdminSectionFromPath } from '../../utils/adminNavigation';
import { accountService } from '../../services/accountService';
import { systemAdminService } from '../../services/systemAdminService';
import {
  DashboardOverviewSection,
  DirectorySection,
  VerificationCenterSection,
} from './SystemAdminSections';
import {
  ComplaintsSection,
  NotificationsSection,
  ProfileSection,
  ReportsActivitySection,
} from './SystemAdminMoreSections';

const VALID_ADMIN_SECTIONS = new Set([
  'dashboard',
  'library-admins',
  'hobby-admins',
  'reading-admins',
  'clients',
  'verifications',
  'complaints',
  'reports',
  'notifications',
  'profile',
]);

const ROLE_DISPLAY_LABELS = {
  [ROLES.SYSTEM_ADMIN]: 'System Admin',
  [ROLES.LIBRARY_ADMIN]: 'Library Admin',
  [ROLES.HUB_ADMIN]: 'Hub Admin',
  [ROLES.CLIENT]: 'Client',
};

function sectionFromPathname(pathname) {
  const section = getAdminSectionFromPath(pathname, '/admin', 'dashboard');
  if (section === 'notifications-profile' || section === 'notifications&profile') {
    return 'notifications';
  }
  return VALID_ADMIN_SECTIONS.has(section) ? section : 'dashboard';
}

export default function SystemAdminPortal() {
  const { user, updateProfile } = useAuth();
  const { notify } = useArea();
  const { pathname, navigate } = useRouter();
  const [activeSection, setActiveSection] = useState(() => sectionFromPathname(pathname));
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    if (
      pathname === '/admin/notifications-profile' ||
      pathname === '/admin/notifications&profile'
    ) {
      navigate('/admin/notifications', { replace: true });
      return;
    }
    const rawSection = getAdminSectionFromPath(pathname, '/admin', 'dashboard');
    if (!VALID_ADMIN_SECTIONS.has(rawSection)) {
      navigate('/admin', { replace: true });
      return;
    }
    setActiveSection(sectionFromPathname(pathname));
  }, [pathname, navigate]);

  const handleSelectSection = useCallback(
    (sectionId) => {
      setActiveSection(sectionId);
      const target = sectionId === 'dashboard' ? '/admin' : `/admin/${sectionId}`;
      if (pathname !== target) {
        navigate(target, { scrollToTop: false });
      }
    },
    [pathname, navigate]
  );

  const loadAll = useCallback(async () => {
    if (!user?.email) return;
    try {
      const overview = await systemAdminService.loadOverview(user.email);
      setData(overview);
    } catch (err) {
      notify(err.message || 'Could not load System Administrator data.', 'error');
    }
  }, [user?.email, notify]);

  useEffect(() => {
    loadAll();
    const onSync = () => loadAll();
    window.addEventListener('area:verifications-updated', onSync);
    window.addEventListener('area:complaints-updated', onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener('area:verifications-updated', onSync);
      window.removeEventListener('area:complaints-updated', onSync);
      window.removeEventListener('storage', onSync);
    };
  }, [loadAll]);

  if (!data) {
    return (
      <div style={{ padding: '2rem', maxWidth: '80rem', margin: '0 auto' }}>
        <Skeleton count={4} />
      </div>
    );
  }

  const pendingVerificationsCount = data.oversight.verifications.filter(
    (v) => v.status === 'Pending'
  ).length;
  const openComplaintsCount = data.oversight.complaints.filter(
    (c) => c.status === 'Open' || c.status === 'In review'
  ).length;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'library-admins', label: 'Library Admins', icon: UserCog },
    { id: 'hobby-admins', label: 'Hobby Hub Admins', icon: UserCog },
    { id: 'reading-admins', label: 'Reading Space Admins', icon: UserCog },
    { id: 'clients', label: 'Clients', icon: UserCheck },
    {
      id: 'verifications',
      label: 'Verification Center',
      icon: BadgeCheck,
      badge: pendingVerificationsCount,
    },
    {
      id: 'complaints',
      label: 'Complaints',
      icon: AlertTriangle,
      badge: openComplaintsCount,
    },
    { id: 'reports', label: 'Reports & Activity', icon: BarChart3 },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const handleUpdateAssignment = async (targetEmail, updates) => {
    try {
      await accountService.adminUpdateUser(user.email, targetEmail, updates);
      systemAdminService.logActivity(
        user.email,
        user.name,
        'Updated venue assignment',
        targetEmail
      );
      notify(`Updated assignment for ${targetEmail}`);
      await loadAll();
      return true;
    } catch (err) {
      notify(err.message || 'Could not update assignment.', 'error');
      return false;
    }
  };

  const handleToggleUserStatus = async (target) => {
    const nextStatus =
      target.readerCard?.status === 'Suspended' ? 'Active' : 'Suspended';
    try {
      await accountService.adminUpdateUser(user.email, target.email, {
        status: nextStatus,
      });
      systemAdminService.logActivity(
        user.email,
        user.name,
        `${nextStatus === 'Active' ? 'Activated' : 'Suspended'} account`,
        target.name
      );
      notify(`${target.name} is now ${nextStatus}.`);
      await loadAll();
      return true;
    } catch (err) {
      notify(err.message || 'Could not update status.', 'error');
      return false;
    }
  };

  const handleDeleteClient = async (target) => {
    try {
      await accountService.adminDeleteUser(user.email, target.email);
      systemAdminService.logActivity(
        user.email,
        user.name,
        'Removed account',
        target.name
      );
      notify(`Removed ${target.name}`);
      await loadAll();
    } catch (err) {
      notify(err.message || 'Could not remove client.', 'error');
    }
  };

  const handleVerificationDecision = (id, status, reason) => {
    if (status === 'Rejected' && !String(reason || '').trim()) {
      notify('Please add a short rejection reason.', 'error');
      return;
    }
    const nextOversight = systemAdminService.updateVerification(
      user.email,
      user.name,
      id,
      status,
      reason
    );
    setData((prev) => ({ ...prev, oversight: nextOversight }));
    loadAll();
    notify(
      status === 'Approved'
        ? 'Admin approved & notified! Their console is now active.'
        : `Verification marked ${status}.`
    );
  };

  const handleUpdateComplaint = (id, status, note) => {
    const nextOversight = systemAdminService.updateComplaint(
      user.email,
      user.name,
      id,
      status,
      note
    );
    setData((prev) => ({ ...prev, oversight: nextOversight }));
    notify(note);
  };

  const handleMarkAllRead = () => {
    const nextOversight = systemAdminService.markAllNotificationsRead(user.email);
    setData((prev) => ({ ...prev, oversight: nextOversight }));
    notify('All notifications marked as read.');
  };

  const handleSaveProfile = async (updates) => {
    try {
      await updateProfile(updates);
      notify('Administrator profile updated.');
    } catch (err) {
      notify(err.message || 'Could not save profile.', 'error');
    }
  };

  const activeNav = navItems.find((n) => n.id === activeSection) || navItems[0];

  return (
    <AdminLayout
      roleBadge="System Admin"
      roleTitle="System Administrator"
      scopeLabel="Platform Oversight"
      pageTitle={activeNav?.label || 'Dashboard'}
      breadcrumb={`System Admin / ${activeNav?.label || 'Dashboard'}`}
      navItems={navItems}
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search users, libraries, hubs..."
      notifications={data.oversight.notifications}
      onMarkAllRead={handleMarkAllRead}
      onSelectProfile={() => handleSelectSection('profile')}
    >
      {activeSection === 'dashboard' && (
        <DashboardOverviewSection data={data} onNavigate={handleSelectSection} />
      )}
      {(activeSection === 'library-admins' ||
        activeSection === 'hobby-admins' ||
        activeSection === 'reading-admins') && (
        <DirectorySection
          mode={activeSection}
          users={data.users}
          orgs={data.oversight.orgs}
          onToggleStatus={handleToggleUserStatus}
        />
      )}
      {activeSection === 'clients' && (
        <DirectorySection
          mode="clients"
          users={data.users}
          orgs={data.oversight.orgs}
          onToggleStatus={handleToggleUserStatus}
          onDeleteUser={handleDeleteClient}
        />
      )}
      {activeSection === 'verifications' && (
        <VerificationCenterSection
          verifications={data.oversight.verifications}
          onDecision={handleVerificationDecision}
        />
      )}
      {activeSection === 'complaints' && (
        <ComplaintsSection
          complaints={data.oversight.complaints}
          onUpdateComplaint={handleUpdateComplaint}
        />
      )}
      {activeSection === 'reports' && (
        <ReportsActivitySection activityLogs={data.oversight.activityLogs} />
      )}
      {activeSection === 'notifications' && (
        <NotificationsSection
          notifications={data.oversight.notifications}
          onMarkAllRead={handleMarkAllRead}
        />
      )}
      {activeSection === 'profile' && (
        <ProfileSection
          user={user}
          onSaveProfile={handleSaveProfile}
          onNotify={notify}
        />
      )}
    </AdminLayout>
  );
}
