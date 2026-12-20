import { useCallback, useEffect, useRef, useState } from 'react';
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
import { getDashboardPathForRole } from '../../config/roles';
import { getAdminSectionFromPath } from '../../utils/adminNavigation';
import { accountService } from '../../services/accountService';
import { systemAdminService } from '../../services/systemAdminService';
import { systemAdminDirectoryService } from '../../services/systemAdminDirectoryService.js';
import { systemAdminDashboardService } from '../../services/systemAdminDashboardService.js';
import { systemAdminProfileService } from '../../services/systemAdminProfileService.js';
import { registerAdminFromVerification } from '../../services/apiClient.js';
import {
  getVerificationRequests,
  markVerificationApproved,
  markVerificationRejected,
} from '../../services/verificationRequestsStore.js';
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

const DIRECTORY_SECTION_IDS = new Set([
  'clients',
  'library-admins',
  'hobby-admins',
  'reading-admins',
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
  const { user, syncBackendUser, viewAsAdmin } = useAuth();
  const { notify } = useArea();
  const { pathname, navigate } = useRouter();
  const [activeSection, setActiveSection] = useState(() => sectionFromPathname(pathname));
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [directoryUsers, setDirectoryUsers] = useState([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState('');
  const directoryRequestId = useRef(0);
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState('');
  const dashboardRequestId = useRef(0);
  const [decidingVerificationId, setDecidingVerificationId] = useState(null);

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

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError('');
    try {
      const loadedProfile = await systemAdminProfileService.getProfile();
      setProfile(loadedProfile);
      syncBackendUser({
        id: loadedProfile.id,
        name: loadedProfile.name,
        email: loadedProfile.email,
        phone: loadedProfile.phone,
        role: loadedProfile.role,
        userType: loadedProfile.userType,
      });
      return loadedProfile;
    } catch (error) {
      setProfileError(error?.message || 'Could not load System Admin profile.');
      throw error;
    } finally {
      setProfileLoading(false);
    }
  }, [syncBackendUser]);

  const loadDirectory = useCallback(async (section) => {
    const requestId = ++directoryRequestId.current;
    setDirectoryLoading(true);
    setDirectoryError('');
    try {
      let users;
      if (section === 'clients') {
        users = await systemAdminDirectoryService.getClients();
      } else if (section === 'library-admins') {
        users = await systemAdminDirectoryService.getLibraryAdmins();
      } else if (section === 'hobby-admins') {
        users = await systemAdminDirectoryService.getHobbyHubAdmins();
      } else if (section === 'reading-admins') {
        users = await systemAdminDirectoryService.getReadingSpaceAdmins();
      } else {
        throw new Error('Unsupported System Admin directory.');
      }

      if (requestId === directoryRequestId.current) {
        setDirectoryUsers(users);
      }
      return users;
    } catch (error) {
      if (requestId === directoryRequestId.current) {
        setDirectoryError(
          error?.message || 'Could not load this System Admin directory.'
        );
      }
      throw error;
    } finally {
      if (requestId === directoryRequestId.current) {
        setDirectoryLoading(false);
      }
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    const requestId = ++dashboardRequestId.current;
    setDashboardLoading(true);
    setDashboardError('');
    try {
      const loadedDashboard = await systemAdminDashboardService.getDashboard();
      if (requestId === dashboardRequestId.current) {
        setDashboardData(loadedDashboard);
      }
      return loadedDashboard;
    } catch (error) {
      if (requestId === dashboardRequestId.current) {
        setDashboardData(null);
        setDashboardError(
          error?.message || 'Could not load the System Admin dashboard.'
        );
      }
      return null;
    } finally {
      if (requestId === dashboardRequestId.current) {
        setDashboardLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (DIRECTORY_SECTION_IDS.has(activeSection)) {
      loadDirectory(activeSection).catch(() => {});
    }
  }, [activeSection, loadDirectory]);

  useEffect(() => {
    if (activeSection === 'dashboard') {
      loadDashboard();
    }
  }, [activeSection, loadDashboard]);

  useEffect(() => {
    if (activeSection === 'profile') {
      loadProfile().catch(() => {});
    }
  }, [activeSection, loadProfile]);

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

  const storedVerificationItems = getVerificationRequests().map((req) => {
    const rawVenueName = req.registerPayload?.venueName;
    const safeVenueName =
      typeof rawVenueName === 'string' && rawVenueName.trim()
        ? rawVenueName.trim()
        : req.registerPayload?.fullName || '';
    const safeLocations = Array.isArray(req.registerPayload?.locations)
      ? req.registerPayload.locations
          .filter((loc) => typeof loc === 'string' && loc.trim())
          .map((loc) => loc.trim())
      : [];
    return {
      id: req.id,
      type: req.type,
      name: safeVenueName,
      applicant: req.registerPayload?.fullName || '',
      applicantEmail: req.registerPayload?.email || '',
      street: req.registerPayload?.street || '',
      city: req.registerPayload?.city || '',
      phone: req.registerPayload?.phone || '',
      locations: safeLocations,
      openingHours: req.registerPayload?.openingHours || '',
      notes: req.registerPayload?.verificationNotes || '',
      status: req.status || 'Pending',
      decisionNote: req.decisionNote || '',
      submittedAt: req.submittedAt,
      decidedAt: req.decidedAt,
      isStoredRequest: true,
      registerPayload: req.registerPayload,
    };
  });

  const verificationItems =
    storedVerificationItems.length > 0
      ? storedVerificationItems
      : data.oversight.verifications;

  const pendingVerificationsCount = verificationItems.filter(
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
    try {
      if (activeSection === 'clients') {
        await systemAdminDirectoryService.toggleClientStatus(target.id);
      } else {
        const nextStatus =
          target.readerCard?.status === 'Active' ? 'Suspended' : 'Active';
        await systemAdminDirectoryService.updateAdminStatus(
          target.id,
          nextStatus
        );
      }
      await loadDirectory(activeSection);
      notify(`${target.name} status updated.`);
    } catch (err) {
      notify(err.message || 'Could not update account status.', 'error');
    }
  };

  const handleToggleClientStatus = async (target) => {
    let updatedClient;
    try {
      updatedClient = await systemAdminDirectoryService.toggleClientStatus(
        target.id
      );
    } catch (err) {
      notify(err.message || 'Could not update client status.', 'error');
      return false;
    }

    setDirectoryUsers((current) =>
      current.map((client) =>
        String(client.id) === String(updatedClient.id) ? updatedClient : client
      )
    );
    const nextStatus = updatedClient.readerCard?.status;
    notify(
      `${target.name} ${
        nextStatus === 'Suspended' ? 'suspended' : 'activated'
      }.`
    );

    try {
      await loadDirectory('clients');
    } catch (err) {
      notify(
        `Client status updated, but the list could not be refreshed: ${err.message}`,
        'error'
      );
    }
    return true;
  };

  const handleDeleteClient = async (target) => {
    try {
      await systemAdminDirectoryService.deleteClient(target.id);
      setDirectoryUsers((current) =>
        current.filter((client) => String(client.id) !== String(target.id))
      );
      notify(`Deleted ${target.name}.`);
    } catch (err) {
      notify(err.message || 'Could not remove client.', 'error');
      return false;
    }

    try {
      await loadDirectory('clients');
    } catch (err) {
      notify(
        `Client deleted, but the list could not be refreshed: ${err.message}`,
        'error'
      );
    }
    return true;
  };

  const handleViewAsAdmin = async (adminUser) => {
    try {
      const { account } = await viewAsAdmin(adminUser.id, {
        returnPath: pathname,
        hubAdminType: adminUser.hubAdminType,
      });
      setData(null);
      setDashboardData(null);
      setDirectoryUsers([]);
      setProfile(null);
      navigate(getDashboardPathForRole(account));
    } catch (err) {
      notify(err.message || 'Could not switch to administrator view.', 'error');
    }
  };

  const handleVerificationDecision = async (id, status, reason) => {
    if (decidingVerificationId) return;
    if (status === 'Rejected' && !String(reason || '').trim()) {
      notify('Please add a short rejection reason.', 'error');
      return;
    }

    const storedTarget = getVerificationRequests().find((r) => r.id === id);
    if (storedTarget) {
      if (storedTarget.status !== 'Pending') return;
      setDecidingVerificationId(id);
      try {
        if (status === 'Approved') {
          await registerAdminFromVerification(storedTarget.registerPayload);
          markVerificationApproved(id, reason);
          notify('Admin approved & account created! Their console is now active.');
        } else {
          markVerificationRejected(id, reason);
          notify('Verification marked Rejected.');
        }
        loadAll();
      } catch (err) {
        notify(
          err?.message || 'Could not complete verification decision.',
          'error'
        );
      } finally {
        setDecidingVerificationId(null);
      }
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
      await systemAdminProfileService.updateProfile(updates);
      await loadProfile();
      notify('Administrator profile updated.');
    } catch (err) {
      notify(err.message || 'Could not save profile.', 'error');
    }
  };

  const handleChangePassword = (payload) =>
    systemAdminProfileService.changePassword(payload);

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
        dashboardLoading ? (
          <div style={{ padding: '2rem', maxWidth: '80rem', margin: '0 auto' }}>
            <Skeleton count={4} />
          </div>
        ) : (
          <DashboardOverviewSection
            data={data}
            dashboardData={dashboardData}
            dashboardError={dashboardError}
            onRetry={loadDashboard}
            onNavigate={handleSelectSection}
          />
        )
      )}
      {(activeSection === 'library-admins' ||
        activeSection === 'hobby-admins' ||
        activeSection === 'reading-admins') && (
        <DirectorySection
          mode={activeSection}
          users={directoryUsers}
          loading={directoryLoading}
          error={directoryError}
          onRetry={() => loadDirectory(activeSection).catch(() => {})}
          onToggleStatus={handleToggleUserStatus}
          onViewAsAdmin={handleViewAsAdmin}
        />
      )}
      {activeSection === 'clients' && (
        <DirectorySection
          mode="clients"
          users={directoryUsers}
          loading={directoryLoading}
          error={directoryError}
          onRetry={() => loadDirectory('clients').catch(() => {})}
          onToggleStatus={handleToggleClientStatus}
          onDeleteUser={handleDeleteClient}
        />
      )}
      {activeSection === 'verifications' && (
        <VerificationCenterSection
          verifications={verificationItems}
          onDecision={handleVerificationDecision}
          busyId={decidingVerificationId}
        />
      )}
      {activeSection === 'complaints' && (
        <ComplaintsSection
          complaints={data.oversight.complaints}
          onUpdateComplaint={handleUpdateComplaint}
        />
      )}
      {activeSection === 'reports' && (
        <ReportsActivitySection
          activityLogs={data.oversight.activityLogs}
          dashboardData={dashboardData}
        />
      )}
      {activeSection === 'notifications' && (
        <NotificationsSection
          notifications={data.oversight.notifications}
          onMarkAllRead={handleMarkAllRead}
        />
      )}
      {activeSection === 'profile' && (
        <ProfileSection
          user={
            profile
              ? {
                  ...user,
                  ...profile,
                  readerCard: {
                    ...user?.readerCard,
                    status: profile.accountStatus,
                    joinDate: profile.memberSince,
                  },
                }
              : user
          }
          loading={profileLoading}
          loadError={profileError}
          onRetryProfile={() => loadProfile().catch(() => {})}
          onSaveProfile={handleSaveProfile}
          onChangePassword={handleChangePassword}
          onNotify={notify}
        />
      )}
    </AdminLayout>
  );
}
