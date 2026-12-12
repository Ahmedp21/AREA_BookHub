import { useCallback, useEffect, useState } from 'react';
import {
  BadgeCheck,
  BarChart3,
  Boxes,
  Building2,
  CalendarClock,
  CalendarDays,
  DoorOpen,
  Layers,
  LayoutDashboard,
  X,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { EmptyState, Skeleton } from '../../components/admin/AdminPrimitives';
import styles from '../../components/admin/AdminTheme.module.css';
import { normalizeRole, ROLES } from '../../config/roles';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../context/RouterContext';
import { accountService } from '../../services/accountService';
import { hubAdminService } from '../../services/hubAdminService';
import {
  HubCategoriesSection,
  HubEquipmentSection,
  HubOverviewSection,
  HubProfileSection,
  HubRoomsSection,
} from './HubAdminSections';
import {
  HubReportsSection,
  HubReservationsSection,
  HubSchedulesSection,
} from './HubAdminOpsSections';

function sectionFromPath(pathname) {
  if (!pathname || pathname === '/hub-admin' || pathname === '/hub-admin/') {
    return 'overview';
  }
  return pathname.replace(/^\/hub-admin\//, '').split('/')[0] || 'overview';
}

export default function HubAdminPortal() {
  const { user } = useAuth();
  const { notify } = useArea();
  const { pathname, searchParams, navigate } = useRouter();
  const venueIdParam = searchParams.get('venueId');
  const isReadOnlyOversight = normalizeRole(user) === ROLES.SYSTEM_ADMIN;

  const [section, setSection] = useState(() => sectionFromPath(pathname));
  const [selectedHubId, setSelectedHubId] = useState(
    () => venueIdParam || user?.assignedHubIds?.[0] || 'hub-willow'
  );
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [approvalDismissed, setApprovalDismissed] = useState(false);

  useEffect(() => {
    setSection(sectionFromPath(pathname));
  }, [pathname]);

  useEffect(() => {
    if (venueIdParam) {
      setSelectedHubId(venueIdParam);
    }
  }, [venueIdParam]);

  const handleSelectSection = useCallback(
    (id) => {
      setSection(id);
      const next = id === 'overview' ? '/hub-admin' : `/hub-admin/${id}`;
      const suffix = venueIdParam
        ? `?venueId=${encodeURIComponent(venueIdParam)}&oversight=readonly`
        : '';
      if (pathname !== next) navigate(`${next}${suffix}`, { scrollToTop: false });
    },
    [pathname, venueIdParam, navigate]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const assignedIds = venueIdParam
        ? [venueIdParam]
        : user?.assignedHubIds || ['hub-willow', 'hub-riverside'];
      const res = await hubAdminService.loadDashboard(
        assignedIds,
        venueIdParam || selectedHubId
      );
      setData(res);
    } catch (err) {
      setError(err.message || 'Could not load Hub Admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [venueIdParam, user?.assignedHubIds, selectedHubId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isReadingSpace = data?.hub?.Hub_Type === 'Reading_Space_Hub';

  useEffect(() => {
    if (isReadingSpace && (section === 'equipment' || section === 'categories')) {
      handleSelectSection('overview');
    }
  }, [isReadingSpace, section, handleSelectSection]);

  const blockIfReadOnly = () => {
    if (!isReadOnlyOversight) return false;
    notify('Read-only oversight mode: changes are disabled.', 'error');
    return true;
  };

  if (loading && !data) {
    return (
      <div style={{ padding: '2rem', maxWidth: '80rem', margin: '0 auto' }}>
        <Skeleton count={4} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ padding: '2rem', maxWidth: '40rem', margin: '0 auto' }}>
        <EmptyState
          icon={Building2}
          title="Could not load Hub Console"
          description={error}
          actionLabel="Retry"
          onAction={loadData}
        />
      </div>
    );
  }

  const pendingCount = data.bookings.filter((b) => b.Status === 'Pending').length;

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'Hub Profile', icon: Building2 },
    {
      id: 'rooms',
      label: isReadingSpace ? 'Reading Space Settings' : 'Rooms',
      icon: DoorOpen,
    },
    ...(!isReadingSpace
      ? [
          { id: 'categories', label: 'Hobby Categories', icon: Layers },
          { id: 'equipment', label: 'Equipment Inventory', icon: Boxes },
        ]
      : []),
    { id: 'schedules', label: 'Booking Schedules', icon: CalendarClock },
    {
      id: 'reservations',
      label: 'Reservations',
      icon: CalendarDays,
      badge: pendingCount,
    },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  const activeNav = navItems.find((n) => n.id === section) || navItems[0];
  const approvalNotif =
    !isReadOnlyOversight &&
    user?.adminApprovalNotification &&
    !user.adminApprovalNotification.read &&
    !approvalDismissed
      ? {
          id: user.adminApprovalNotification.id,
          title: user.adminApprovalNotification.title,
          detail: user.adminApprovalNotification.detail,
          time: user.adminApprovalNotification.approvedAt || 'Just now',
          read: false,
        }
      : null;

  const mergedNotifications = approvalNotif
    ? [approvalNotif, ...(data.notifications || [])]
    : data.notifications || [];

  const handleDismissApproval = () => {
    setApprovalDismissed(true);
    if (user?.email) {
      accountService.markAdminApprovalNoticeRead(user.email);
    }
  };

  return (
    <AdminLayout
      roleBadge="Hub Admin"
      roleTitle="Hub Administrator"
      scopeLabel={data.hub.Hub_Name}
      pageTitle={activeNav.label}
      breadcrumb={`Hub Admin / ${data.hub.Hub_Name} / ${activeNav.label}`}
      navItems={navItems}
      activeSection={section}
      onSelectSection={handleSelectSection}
      notifications={mergedNotifications}
      onMarkAllRead={() => {
        const nextNotifs = hubAdminService.markAllNotificationsRead(data.hub.Hub_ID);
        setData((prev) => ({ ...prev, notifications: nextNotifs }));
        handleDismissApproval();
        notify('Notifications marked read');
      }}
      onSelectProfile={() => handleSelectSection('profile')}
      onSelectSettings={() => handleSelectSection('rooms')}
    >
      {approvalNotif && (
        <div
          role="status"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '1.15rem',
            padding: '0.85rem 1rem',
            borderRadius: '16px',
            border: '1px solid var(--area-status-confirmed-border)',
            background: 'var(--area-status-confirmed-bg)',
            color: 'var(--area-status-confirmed-text)',
            fontSize: '0.86rem',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
            <BadgeCheck size={17} aria-hidden="true" />
            <span>{approvalNotif.detail}</span>
          </span>
          <button
            type="button"
            onClick={handleDismissApproval}
            aria-label="Dismiss approval notification"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.32rem 0.75rem',
              borderRadius: '999px',
              border: '1px solid currentColor',
              background: 'transparent',
              color: 'inherit',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <X size={13} aria-hidden="true" />
            <span>Dismiss</span>
          </button>
        </div>
      )}

      {data.assignedHubs.length > 1 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: '1.25rem',
            padding: '0.75rem 1rem',
            borderRadius: '16px',
            border: '1px solid var(--border)',
            background: 'var(--surface)',
          }}
        >
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            Assigned Hubs ({data.assignedHubs.length})
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
            {data.assignedHubs.map((h) => (
              <button
                key={h.Hub_ID}
                type="button"
                onClick={() => setSelectedHubId(h.Hub_ID)}
                className={
                  h.Hub_ID === data.hub.Hub_ID
                    ? `${styles.btnPrimary} ${styles.btnSm}`
                    : `${styles.btnSecondary} ${styles.btnSm}`
                }
              >
                {h.Hub_Name}
              </button>
            ))}
          </div>
        </div>
      )}

      {section === 'overview' && (
        <HubOverviewSection data={data} onNavigate={handleSelectSection} />
      )}

      {section === 'profile' && (
        <HubProfileSection
          hub={data.hub}
          onSave={async (updates) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.updateHubProfile(data.hub.Hub_ID, updates);
            notify('Hub profile updated');
            await loadData();
          }}
        />
      )}

      {section === 'rooms' && (
        <HubRoomsSection
          hub={data.hub}
          rooms={data.rooms}
          onSaveRoom={async (payload, roomId) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.saveRoom(data.hub.Hub_ID, payload, roomId);
            notify(roomId ? 'Room updated' : 'Room added');
            await loadData();
          }}
          onDeleteRoom={async (roomId) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.deleteRoom(roomId);
            notify('Room removed');
            await loadData();
          }}
          onSaveReadingSettings={async (rsUpdates) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.updateHubProfile(data.hub.Hub_ID, {
              ...data.hub,
              ...rsUpdates,
            });
            notify('Reading Space settings updated');
            await loadData();
          }}
        />
      )}

      {section === 'categories' && !isReadingSpace && (
        <HubCategoriesSection
          hub={data.hub}
          categories={data.hobbyCategories}
          onToggleAttach={async (catId) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.toggleCategoryAttach(data.hub.Hub_ID, catId);
            notify('Hub category assignment updated');
            await loadData();
          }}
          onCreateCategory={async (payload) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.createHobbyCategory(data.hub.Hub_ID, payload);
            notify(`Created and attached "${payload.Name}"`);
            await loadData();
          }}
        />
      )}

      {section === 'equipment' && !isReadingSpace && (
        <HubEquipmentSection
          hub={data.hub}
          equipmentCatalog={data.equipmentCatalog}
          availableEquipment={data.availableEquipment}
          bookings={data.bookings}
          onSaveEquipment={async (payload, availId) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.saveAvailableEquipment(data.hub.Hub_ID, payload, availId);
            notify('Equipment inventory updated');
            await loadData();
          }}
        />
      )}

      {section === 'schedules' && (
        <HubSchedulesSection
          rooms={data.rooms}
          listedBookings={data.listedBookings}
          onSaveSlot={async (payload, slotId) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.saveListedBooking(data.hub.Hub_ID, payload, slotId);
            notify(slotId ? 'Schedule slot updated' : 'Schedule slot created');
            await loadData();
          }}
          onBulkCreate={async (payload) => {
            if (blockIfReadOnly()) return;
            const created = await hubAdminService.bulkCreateRecurringSlots(
              data.hub.Hub_ID,
              payload
            );
            notify(`Created ${created.length} recurring slot(s)`);
            await loadData();
          }}
          onToggleSlot={async (slotId) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.toggleSlotStatus(slotId);
            notify('Slot availability toggled');
            await loadData();
          }}
        />
      )}

      {section === 'reservations' && (
        <HubReservationsSection
          isReadingSpace={isReadingSpace}
          bookings={data.bookings}
          onUpdateStatus={async (bookingId, status) => {
            if (blockIfReadOnly()) return false;
            try {
              await hubAdminService.updateBookingStatus(bookingId, status);
              notify(`Booking ${bookingId} marked ${status}`);
              await loadData();
              return true;
            } catch (err) {
              notify(err.message, 'error');
              return false;
            }
          }}
          onUndoStatus={async (bookingId) => {
            if (blockIfReadOnly()) return false;
            try {
              const res = await hubAdminService.undoBookingStatus(bookingId);
              notify(`Restored booking ${bookingId} to ${res.restoredStatus}`);
              await loadData();
              return true;
            } catch (err) {
              notify(err.message, 'error');
              return false;
            }
          }}
        />
      )}

      {section === 'reports' && <HubReportsSection data={data} />}
    </AdminLayout>
  );
}
