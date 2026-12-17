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
import { getHubAdminType, HUB_TYPES, normalizeRole, ROLES } from '../../config/roles';
import { useArea } from '../../context/AreaContext';
import { useAuth } from '../../context/AuthContext';
import { useRouter } from '../../context/RouterContext';
import { useAdminApprovalNotice } from '../../hooks/useAdminApprovalNotice';
import { getAdminSectionFromPath } from '../../utils/adminNavigation';
import { hubAdminService } from '../../services/hubAdminService';
import { systemAdminDirectoryService } from '../../services/systemAdminDirectoryService';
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

export default function HubAdminPortal({
  hubType = HUB_TYPES.HOBBY,
  basePath = '/hobby-hub-admin',
}) {
  const { user, updateProfile, changePassword, refreshDashboard } = useAuth();
  const { notify } = useArea();
  const { pathname, searchParams, navigate, state } = useRouter();
  const venueIdParam = searchParams.get('venueId');
  const isReadOnlyOversight = normalizeRole(user) === ROLES.SYSTEM_ADMIN;
  const isReadingSpace = hubType === HUB_TYPES.READING_SPACE;
  const viewAsAdminId = searchParams.get('adminId');
  const isViewingAsAdmin = isReadOnlyOversight && Boolean(viewAsAdminId);
  const defaultHubId = isReadingSpace ? 'hub-riverside' : 'hub-willow';

  const [section, setSection] = useState(() => getAdminSectionFromPath(pathname, basePath));
  const [data, setData] = useState(null);
  const [viewAsAdmin, setViewAsAdmin] = useState(() =>
    state?.viewAsAdmin &&
    String(state.viewAsAdmin.id) === String(viewAsAdminId)
      ? state.viewAsAdmin
      : null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { approvalNotice, dismissApprovalNotice } = useAdminApprovalNotice(
    user,
    isReadOnlyOversight
  );

  useEffect(() => {
    setSection(getAdminSectionFromPath(pathname, basePath));
  }, [pathname, basePath]);

  const handleSelectSection = useCallback(
    (id) => {
      setSection(id);
      const next = id === 'overview' ? basePath : `${basePath}/${id}`;
      const suffix = venueIdParam
        ? `?venueId=${encodeURIComponent(venueIdParam)}&oversight=readonly`
        : '';
      if (pathname !== next) navigate(`${next}${suffix}`, { scrollToTop: false });
    },
    [basePath, pathname, venueIdParam, navigate]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (isViewingAsAdmin) {
        setData(null);
        const admins = isReadingSpace
          ? await systemAdminDirectoryService.getReadingSpaceAdmins()
          : await systemAdminDirectoryService.getHobbyHubAdmins();
        const selectedAdmin = admins.find(
          (admin) => String(admin.id) === String(viewAsAdminId)
        );
        setViewAsAdmin(selectedAdmin || null);
        setError(
          selectedAdmin
            ? 'The backend does not provide a dashboard endpoint for this admin ID yet.'
            : `The selected ${isReadingSpace ? 'Reading Space' : 'Hobby Hub'} Admin was not found.`
        );
        return;
      }

      setViewAsAdmin(null);
      const assignedHubIds = Array.isArray(user?.assignedHubIds)
        ? user.assignedHubIds
        : [];
      const assignedIds = venueIdParam
        ? [venueIdParam]
        : assignedHubIds.length > 0
          ? assignedHubIds.slice(0, 1)
          : [defaultHubId];
      const isApiMode = hubAdminService.isApiMode();
      const res = await hubAdminService.loadDashboard(
        assignedIds,
        venueIdParam || (isApiMode ? null : assignedIds[0] || defaultHubId),
        { requiredHubType: hubType }
      );
      setData(res);
    } catch (err) {
      setError(err.message || 'Could not load Hub Admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [
    defaultHubId,
    hubType,
    isReadingSpace,
    isViewingAsAdmin,
    state,
    venueIdParam,
    viewAsAdminId,
    user?.assignedHubIds,
  ]);

  const loadEquipmentCatalog = useCallback(
    () => hubAdminService.getEquipmentCatalog(),
    []
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const dataHubType = data?.hub?.hubType || getHubAdminType(user);

  useEffect(() => {
    if (dataHubType === HUB_TYPES.READING_SPACE && (section === 'equipment' || section === 'categories')) {
      handleSelectSection('overview');
    }
  }, [dataHubType, section, handleSelectSection]);

  const blockIfReadOnly = () => {
    if (!isReadOnlyOversight) return false;
    notify('Oversight mode: changes are disabled.', 'error');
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
        {isViewingAsAdmin && viewAsAdmin && (
          <div className={styles.card} role="status" style={{ marginBottom: '1rem' }}>
            Viewing as <strong>{viewAsAdmin.name}</strong>
          </div>
        )}
        <EmptyState
          icon={Building2}
          title={
            isViewingAsAdmin
              ? viewAsAdmin
                ? 'Admin dashboard unavailable'
                : 'Admin not found'
              : 'Could not load Hub Console'
          }
          description={error}
          actionLabel={
            isViewingAsAdmin ? 'Return to System Admin' : 'Retry'
          }
          onAction={
            isViewingAsAdmin
              ? () =>
                  navigate(
                    isReadingSpace
                      ? '/admin/reading-space-admins'
                      : '/admin/hobby-hub-admins'
                  )
              : loadData
          }
        />
      </div>
    );
  }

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
    },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  const activeNav = navItems.find((n) => n.id === section) || navItems[0];
  const mergedNotifications = approvalNotice
    ? [approvalNotice, ...(data.notifications || [])]
    : data.notifications || [];

  return (
    <AdminLayout
      roleBadge={isReadingSpace ? 'Reading Space Admin' : 'Hobby Hub Admin'}
      roleTitle={isReadingSpace ? 'Reading Space Administrator' : 'Hobby Hub Administrator'}
      oversightSubject={isViewingAsAdmin ? viewAsAdmin?.name : undefined}
      scopeLabel={data.hub.hubName}
      pageTitle={activeNav.label}
      breadcrumb={`${isReadingSpace ? 'Reading Space Admin' : 'Hobby Hub Admin'} / ${data.hub.hubName} / ${activeNav.label}`}
      navItems={navItems}
      activeSection={section}
      onSelectSection={handleSelectSection}
      notifications={mergedNotifications}
      onMarkAllRead={() => {
        const nextNotifs = hubAdminService.markAllNotificationsRead(data.hub.hubId);
        setData((prev) => ({ ...prev, notifications: nextNotifs }));
        dismissApprovalNotice();
        notify('Notifications marked read');
      }}
      onSelectProfile={() => handleSelectSection('profile')}
      onSelectSettings={() => handleSelectSection('rooms')}
    >
      {approvalNotice && (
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
            <span>{approvalNotice.detail}</span>
          </span>
          <button
            type="button"
            onClick={dismissApprovalNotice}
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

      {section === 'overview' && (
        <HubOverviewSection data={data} onNavigate={handleSelectSection} />
      )}

      {section === 'profile' && (
        <HubProfileSection
          hub={data.hub}
          adminUser={data.adminUser || user}
          onSave={async (updates) => {
            if (blockIfReadOnly()) return;
            try {
              await hubAdminService.updateHubProfile(data.hub.hubId, updates);
              notify('Hub profile updated');
              await loadData();
            } catch (err) {
              notify(err.message || 'Could not update hub profile.', 'error');
            }
          }}
          onSaveAdmin={async (updates) => {
            if (blockIfReadOnly()) return;
            if (hubAdminService.isApiMode()) {
              await hubAdminService.updateAdministratorDetails(updates, data.adminUser);
              await refreshDashboard();
              await loadData();
            } else {
              await updateProfile(updates);
            }
            notify('Administrator details updated');
          }}
          onChangePassword={async (payload) => {
            if (blockIfReadOnly()) return;
            if (hubAdminService.isApiMode()) {
              await hubAdminService.changeAdminPassword(payload);
            } else {
              await changePassword(payload);
            }
            notify('Password updated');
          }}
        />
      )}

      {section === 'rooms' && (
        <HubRoomsSection
          hub={data.hub}
          rooms={data.rooms}
          onSaveRoom={async (payload, roomId) => {
            if (blockIfReadOnly()) return;
            try {
              await hubAdminService.saveRoom(data.hub.hubId, payload, roomId);
              notify(roomId ? 'Room updated' : 'Room added');
              await loadData();
            } catch (err) {
              notify(err.message || 'Could not save room.', 'error');
            }
          }}
          onDeleteRoom={async (roomId) => {
            if (blockIfReadOnly()) return;
            try {
              await hubAdminService.deleteRoom(data.hub.hubId, roomId);
              notify('Room removed');
              await loadData();
            } catch (err) {
              notify(err.message || 'Could not delete room.', 'error');
            }
          }}
          onSaveReadingSettings={async (rsUpdates) => {
            if (blockIfReadOnly()) return;
            try {
              await hubAdminService.updateReadingSpaceSettings(data.hub.hubId, {
                ...data.hub,
                ...rsUpdates,
              });
              notify('Reading Space settings updated');
              await loadData();
            } catch (err) {
              notify(err.message || 'Could not update reading space settings.', 'error');
            }
          }}
        />
      )}

      {section === 'categories' && !isReadingSpace && (
        <HubCategoriesSection
          hub={data.hub}
          categories={data.hobbyCategories}
          onToggleAttach={async (catId) => {
            if (blockIfReadOnly()) return;
            try {
              await hubAdminService.toggleCategoryAttach(data.hub.hubId, catId);
              notify('Hub category assignment updated');
              await loadData();
            } catch (err) {
              notify(err.message || 'Could not update category assignment.', 'error');
            }
          }}
          onCreateCategory={async (payload) => {
            if (blockIfReadOnly()) return;
            try {
              await hubAdminService.createHobbyCategory(data.hub.hubId, payload);
              notify(`Created and attached "${payload.name}"`);
              await loadData();
            } catch (err) {
              notify(err.message || 'Could not create category.', 'error');
            }
          }}
        />
      )}

      {section === 'equipment' && !isReadingSpace && (
        <HubEquipmentSection
          hub={data.hub}
          onLoadEquipmentCatalog={loadEquipmentCatalog}
          availableEquipment={data.availableEquipment}
          bookings={data.bookings}
          onSaveEquipment={async (payload, availId) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.saveAvailableEquipment(data.hub.hubId, payload, availId);
            notify('Equipment inventory updated');
            await loadData();
          }}
          onDeleteEquipment={async (availableEquipmentId) => {
            if (blockIfReadOnly()) return;
            await hubAdminService.deleteAvailableEquipment(
              data.hub.hubId,
              availableEquipmentId
            );
            notify('Equipment removed from inventory');
            await loadData();
          }}
        />
      )}

      {section === 'schedules' && (
        <HubSchedulesSection
          hubs={data.assignedHubs}
          initialHubId={data.hub.hubId}
          rooms={data.scheduleRooms}
          listedBookings={data.scheduleSlots}
          onSaveSlot={async (hubId, payload, slotId) => {
            if (blockIfReadOnly()) return;
            try {
              await hubAdminService.saveListedBooking(hubId, payload, slotId);
              notify(slotId ? 'Schedule slot updated' : 'Schedule slot created');
              await loadData();
            } catch (err) {
              notify(err.message || 'Could not save schedule slot.', 'error');
            }
          }}
          onBulkCreate={async (hubId, payload) => {
            if (blockIfReadOnly()) return;
            try {
              const created = await hubAdminService.bulkCreateRecurringSlots(
                hubId,
                payload
              );
              notify(`Created ${created.length} recurring slot(s)`);
              await loadData();
            } catch (err) {
              notify(err.message || 'Could not create recurring slots.', 'error');
            }
          }}
          onToggleSlot={async (slotId, status) => {
            if (blockIfReadOnly()) return;
            try {
              await hubAdminService.toggleSlotStatus(slotId, status);
              notify('Slot availability toggled');
              await loadData();
            } catch (err) {
              notify(err.message || 'Could not toggle slot availability.', 'error');
            }
          }}
        />
      )}

      {section === 'reservations' && (
        <HubReservationsSection
          isReadingSpace={isReadingSpace}
          bookings={data.bookings}
          onGetReservationDetails={async (bookingId) => {
            try {
              return await hubAdminService.getReservationDetails(bookingId);
            } catch (err) {
              notify(err.message || 'Could not load reservation details.', 'error');
              return null;
            }
          }}
          onCancelBooking={async (bookingId) => {
            if (blockIfReadOnly()) return false;
            try {
              await hubAdminService.cancelBooking(bookingId);
              notify(`Reservation ${bookingId} cancelled; client notice queued.`);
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
