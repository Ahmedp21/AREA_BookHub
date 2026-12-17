import { venueRegistry } from './venueRegistry';
import { HUB_TYPES, normalizeHubType, normalizeRole, ROLES } from '../config/roles';
import { sendBookingCancellationNotice } from './bookCatalogService';
import { canCancelBooking } from '../utils/reservationCancellation.js';
import {
  apiRequest,
  getStoredApiAccount,
  isApiSessionActive,
  updateStoredApiAccount,
} from './apiClient.js';

const HUB_STORAGE_KEY = 'area_hub_admin_db_v1';
const LISTING_UI_KEY = 'area_hub_admin_listing_ui_v1';
const CANCELLED_BOOKINGS_KEY = 'area_hub_admin_cancelled_bookings_v1';
const delay = (ms = 140) => new Promise((r) => setTimeout(r, ms));

function isHubAdminApiMode() {
  return (
    isApiSessionActive() &&
    normalizeRole(getStoredApiAccount()) === ROLES.HUB_ADMIN
  );
}

function isReadingSpaceApiMode() {
  return (
    isHubAdminApiMode() &&
    normalizeHubType(getStoredApiAccount()?.hubAdminType) === HUB_TYPES.READING_SPACE
  );
}

function readListingUiOverlay() {
  try {
    const raw = localStorage.getItem(LISTING_UI_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function readCancelledBookingIds() {
  try {
    const raw = localStorage.getItem(CANCELLED_BOOKINGS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

function rememberCancelledBooking(bookingId) {
  if (bookingId === undefined || bookingId === null) return;
  try {
    const ids = readCancelledBookingIds();
    ids.add(String(bookingId));
    localStorage.setItem(CANCELLED_BOOKINGS_KEY, JSON.stringify([...ids]));
  } catch {
    // Local persistence is a fallback only; cancellation itself already succeeded.
  }
}

function writeListingUiMetadata(listingId, payload) {
  if (listingId === undefined || listingId === null) return;
  try {
    const overlay = readListingUiOverlay();
    const key = String(listingId);
    const previous = overlay[key] || {};
    const normalizedDate =
      payload.date !== undefined ? toDateString(payload.date) : previous.date;
    overlay[key] = {
      ...previous,
      hubId:
        payload.hubId !== undefined && payload.hubId !== null
          ? String(payload.hubId)
          : previous.hubId,
      roomName:
        payload.roomName !== undefined
          ? String(payload.roomName || '').trim()
          : payload.roomId !== undefined
            ? String(payload.roomId || '').trim()
            : previous.roomName,
      date: normalizedDate,
      isClosed:
        payload.isClosed !== undefined
          ? Boolean(payload.isClosed)
          : payload.status !== undefined
            ? payload.status === 'Closed'
            : previous.isClosed ?? false,
      type: payload.type ?? previous.type,
      startTime: payload.startTime ?? previous.startTime,
      endTime: payload.endTime ?? previous.endTime,
    };
    localStorage.setItem(LISTING_UI_KEY, JSON.stringify(overlay));
  } catch {
    // Optional GUI-only metadata; ignore storage errors.
  }
}

function syncHubListingSchedulesToOverlay(hubId, listings) {
  if (hubId === undefined || hubId === null || !Array.isArray(listings)) return;
  try {
    const overlay = readListingUiOverlay();
    const targetHubId = String(hubId);
    // Replace prior cached schedule rows for this hub with the authoritative API list.
    Object.keys(overlay).forEach((key) => {
      if (String(overlay[key]?.hubId ?? '') === targetHubId) {
        delete overlay[key];
      }
    });
    listings.forEach((listing) => {
      const id = String(listing.listingId);
      const prev = overlay[id] || {};
      overlay[id] = {
        ...prev,
        hubId: String(listing.hubId ?? targetHubId),
        roomName: String(listing.roomName ?? listing.roomId ?? prev.roomName ?? '').trim(),
        date: toDateString(listing.date),
        isClosed: Boolean(listing.isClosed),
        type: listing.type ?? prev.type,
        startTime: listing.startTime ?? prev.startTime,
        endTime: listing.endTime ?? prev.endTime,
      };
    });
    localStorage.setItem(LISTING_UI_KEY, JSON.stringify(overlay));
  } catch {
    // Optional GUI-only metadata; ignore storage errors.
  }
}

function toDateString(value) {
  if (!value) return '';
  if (typeof value === 'string') {
    const text = value.trim();
    if (!text || text.toLowerCase() === 'undefined' || text.toLowerCase() === 'null') {
      return '';
    }
    const iso = text.slice(0, 10);
    // SQL Server DateOnly defaults (0001-01-01) mean "no scheduled date".
    return Number(iso.slice(0, 4)) >= 1900 ? iso : '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  if (year < 1900) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toTimeString(value) {
  if (!value) return '';
  const text = String(value);
  if (text.toLowerCase() === 'undefined' || text.toLowerCase() === 'null') return '';
  const match = text.match(/^(\d{1,2}):(\d{2})/);
  if (match) return `${match[1].padStart(2, '0')}:${match[2]}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return text;
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function readBookingField(booking, ...names) {
  const entries = Object.entries(booking || {});
  for (const name of names) {
    const key = name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const entry = entries.find(
      ([candidate, value]) =>
        value !== undefined &&
        value !== null &&
        candidate.toLowerCase().replace(/[^a-z0-9]/g, '') === key
    );
    if (entry) return entry[1];
  }
  return undefined;
}

function normalizeBookingStatus(value) {
  const status = String(value || '').trim().toLowerCase();
  if (['cancelled', 'canceled'].includes(status)) return 'Cancelled';
  if (status === 'pending') return 'Pending';
  if (['confirmed', 'approved', 'active', 'booked', 'reserved', ''].includes(status)) {
    return 'Confirmed';
  }
  if (['completed', 'complete'].includes(status)) return 'Completed';
  return String(value);
}

function normalizeBookingRecord(
  booking,
  hubId,
  equipmentNameById = new Map(),
  statusOverride = undefined
) {
  const bookingId = readBookingField(
    booking,
    'bookingId',
    'reservationId',
    'id'
  );
  const status = readBookingField(
    booking,
    'status',
    'bookingStatus',
    'reservationStatus'
  );
  const equipmentItems = readBookingField(
    booking,
    'equipmentItems',
    'bookedEquipments',
    'equipmentBookings'
  );

  return {
    ...booking,
    bookingId: bookingId === undefined ? '' : String(bookingId),
    listingId: String(readBookingField(booking, 'listingId') ?? ''),
    hubId: String(readBookingField(booking, 'hubId') ?? hubId),
    clientId: readBookingField(booking, 'clientId'),
    clientName: String(
      readBookingField(booking, 'clientName', 'customerName', 'readerName') || ''
    ),
    clientEmail: String(
      readBookingField(booking, 'clientEmail', 'customerEmail', 'email') || ''
    ),
    roomName: String(readBookingField(booking, 'roomName', 'room') || ''),
    date: toDateString(
      readBookingField(booking, 'date', 'bookingDate', 'reservationDate')
    ),
    startTime: toTimeString(
      readBookingField(booking, 'startTime', 'reservationStartTime')
    ),
    endTime: toTimeString(
      readBookingField(booking, 'endTime', 'reservationEndTime')
    ),
    totalPrice:
      Number(readBookingField(booking, 'totalPrice', 'price', 'amount')) || 0,
    bookingType: String(
      readBookingField(booking, 'bookingType', 'bookingSubtype') || 'Hobby_Booking'
    ),
    // HubReservationDTO currently omits status; callers may supply a resolved override.
    status:
      statusOverride === undefined
        ? normalizeBookingStatus(status)
        : normalizeBookingStatus(statusOverride),
    equipmentItems: Array.isArray(equipmentItems)
      ? equipmentItems.map((item) => {
          const equipmentId = String(
            readBookingField(item, 'equipmentId', 'availableEquipmentId') ?? ''
          );
          return {
            equipmentId,
            name:
              equipmentNameById.get(equipmentId) ||
              readBookingField(item, 'name', 'equipmentName') ||
              `Equipment #${equipmentId}`,
            bookedQuantity:
              Number(readBookingField(item, 'bookedQuantity', 'quantity')) || 0,
            pricePerHour: Number(readBookingField(item, 'pricePerHour')) || 0,
          };
        })
      : [],
  };
}

function offsetDateString(startDate, days) {
  const base = new Date(`${startDate}T12:00:00`);
  if (Number.isNaN(base.getTime())) return toDateString(startDate);
  base.setDate(base.getDate() + days);
  return toDateString(base);
}

function mapAdminUser(adminDetails, fallback) {
  const details = adminDetails || {};
  const email = details.email || fallback?.email || '';
  return {
    name: details.name || details.adminName || fallback?.name || '',
    phone: details.phone || details.adminPhone || fallback?.phone || '',
    address: details.address || fallback?.address || '',
    city: details.city || fallback?.city || '',
    email,
    username: details.username || fallback?.username || email.split('@')[0] || '',
    registrationDate: details.registrationDate || '',
    accountStatus: details.accountStatus || fallback?.readerCard?.status || 'Active',
    readerCard: {
      joinDate: details.registrationDate
        ? toDateString(details.registrationDate)
        : fallback?.readerCard?.joinDate || '',
      status: details.accountStatus || fallback?.readerCard?.status || 'Active',
    },
  };
}

function toApiEquipmentId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function mapApiEquipmentCatalog(items) {
  if (!Array.isArray(items)) {
    throw new Error('The equipment catalog response is invalid.');
  }
  return items.map((item) => {
    const equipmentId = toApiEquipmentId(item?.equipmentId);
    const name = String(item?.name || '').trim();
    if (!equipmentId || !name) {
      throw new Error('The equipment catalog returned an item without a valid ID or name.');
    }
    return { equipmentId: String(equipmentId), name };
  });
}

async function loadReadingSpaceApiDashboard() {
  updateStoredApiAccount({ hubAdminType: HUB_TYPES.READING_SPACE });
  const [profile, settings, overviewRaw, reservationsRaw] = await Promise.all([
    apiRequest('/api/ReadingSpaceAdmin/profile'),
    apiRequest('/api/ReadingSpaceAdmin/settings').catch(() => null),
    apiRequest('/api/ReadingSpaceAdmin/overview').catch(() => null),
    apiRequest('/api/ReadingSpaceAdmin/reservations').catch(() => []),
  ]);

  const hubId = String(profile?.hubId ?? '');
  const encodedHubId = encodeURIComponent(hubId);
  const listingsRaw = hubId
    ? await apiRequest(`/api/HubAdmin/${encodedHubId}/listings`).catch(() => [])
    : [];

  const adminUser = mapAdminUser(profile, getStoredApiAccount());
  const locations = Array.isArray(profile?.locations)
    ? profile.locations.map((entry) => String(entry || '').trim()).filter(Boolean)
    : [];
  const pricePerHour = Number(settings?.pricePerHour) || 0;
  const capacity = Number(settings?.capacity) || 0;
  const hub = {
    hubId,
    hubName: profile?.hubName || 'Reading Space',
    phone: profile?.hubPhone || '',
    openingHours: profile?.openingHours || '',
    location: locations[0] || '',
    locations,
    hubType: HUB_TYPES.READING_SPACE,
    pricePerHour,
    capacity,
    administratorDetails: profile || null,
  };
  const assignedHubs = [hub];

  const listingUiOverlay = readListingUiOverlay();
  const listedBookings = (Array.isArray(listingsRaw) ? listingsRaw : []).map((listing) => {
    const listingId = String(listing.listingId);
    const uiMeta = listingUiOverlay[listingId] || {};
    const isClosed = Boolean(listing.isClosed);
    return {
      listingId,
      hubId: String(listing.hubId ?? hub.hubId),
      roomId: listing.roomName || '',
      type: uiMeta.type || 'Quiet Desk',
      date: toDateString(listing.date),
      startTime: uiMeta.startTime || '10:00',
      endTime: uiMeta.endTime || '12:00',
      availablePlaces: Number(listing.availablePlaces) || 0,
      capacity: capacity || Number(listing.availablePlaces) || 0,
      price: Number(listing.price) || pricePerHour || 0,
      status: isClosed ? 'Closed' : 'Open',
      isClosed,
    };
  });

  const cancelledBookingIds = readCancelledBookingIds();
  const bookings = (Array.isArray(reservationsRaw) ? reservationsRaw : []).map((reservation) => {
    const bookingId = String(reservation?.bookingId ?? '');
    const resolvedStatus = cancelledBookingIds.has(bookingId)
      ? 'Cancelled'
      : reservation?.status;
    return {
      ...normalizeBookingRecord(reservation, hub.hubId, new Map(), resolvedStatus),
      roomName: reservation?.spaceName || hub.hubName,
      bookedPlaces: Number(reservation?.bookedPlaces) || 0,
      bookingType: 'Reading_Space_Booking',
      canCancel: Boolean(reservation?.canCancel),
    };
  });

  const trendByDay = new Map();
  for (const item of overviewRaw?.weeklyHubBookings || []) {
    const name = String(item?.day || '').trim();
    if (!name) continue;
    trendByDay.set(name, {
      name,
      bookings: Number(item?.bookingsCount) || 0,
      revenue: trendByDay.get(name)?.revenue || 0,
    });
  }
  for (const item of overviewRaw?.weeklyHubRevenue || []) {
    const name = String(item?.day || '').trim();
    if (!name) continue;
    const entry = trendByDay.get(name) || { name, bookings: 0, revenue: 0 };
    entry.revenue = Number(item?.revenue) || 0;
    trendByDay.set(name, entry);
  }
  const occupancyTrend = [...trendByDay.values()];

  const overview = overviewRaw
    ? {
        todaysBookings: Number(overviewRaw.todaysBookings) || 0,
        upcomingBookings: Number(overviewRaw.upcomingBookings) || 0,
        todaysRevenue: Number(overviewRaw.revenue) || 0,
        equipmentInUse: 0,
        lowEquipments: [],
        upcomingCalendarBookings: bookings
          .filter((b) => b.status === 'Confirmed')
          .slice(0, 10)
          .map((b) => ({
            bookingId: b.bookingId,
            roomName: b.roomName || hub.hubName,
            clientName: b.clientName,
            date: b.date,
            startTime: b.startTime,
            endTime: b.endTime,
          })),
      }
    : null;

  const scheduleSlots = listedBookings.map((slot) => ({
    ...slot,
    hubName: hub.hubName,
    hubType: HUB_TYPES.READING_SPACE,
  }));

  return {
    hub,
    adminUser,
    assignedHubs,
    rooms: [],
    scheduleRooms: [],
    availableEquipment: [],
    hobbyCategories: [],
    listedBookings,
    scheduleSlots,
    bookings,
    notifications: [],
    occupancyTrend,
    overview,
  };
}

async function loadApiDashboard(activeHubId, requiredHubType) {
  const hubType = requiredHubType ? normalizeHubType(requiredHubType) : HUB_TYPES.HOBBY;
  const isReadingSpace = hubType === HUB_TYPES.READING_SPACE;
  if (isReadingSpace) {
    try {
      return await loadReadingSpaceApiDashboard();
    } catch (err) {
      // Untouched backend issues "HubAdmin" JWT roles while ReadingSpaceAdminController
      // requires "ReadingSpaceAdmin"; fall back to HubAdmin + public reading-spaces API on 403.
      if (err?.status !== 403) throw err;
    }
  }
  const [attached, readingSpacesRaw] = await Promise.all([
    apiRequest('/api/HubAdmin/attached-hubs'),
    isReadingSpace
      ? apiRequest('/api/reading-spaces', { auth: false }).catch(() => null)
      : Promise.resolve(null),
  ]);
  if (!Array.isArray(attached) || attached.length === 0) {
    throw new Error('No hubs are attached to this administrator account.');
  }

  const assignedHubs = attached.map((item) => ({
    hubId: String(item.hubId),
    hubName: item.hubName || `Hub #${item.hubId}`,
    hubType,
  }));
  const readingSpaceIds = new Set(
    (Array.isArray(readingSpacesRaw) ? readingSpacesRaw : []).map((space) =>
      String(space?.hubId ?? '')
    )
  );
  const hubMeta =
    assignedHubs.find((item) => item.hubId === String(activeHubId)) ||
    (isReadingSpace
      ? assignedHubs.find((item) => readingSpaceIds.has(item.hubId))
      : null) ||
    assignedHubs[0];
  const hubId = hubMeta.hubId;
  const encodedHubId = encodeURIComponent(hubId);

  const [profile, overviewRaw, roomsRaw, allCategoriesRaw, hubCategoriesRaw, equipmentRaw, listingsRaw, reservationsRaw] =
    await Promise.all([
      apiRequest(`/api/HubAdmin/${encodedHubId}/profile`),
      apiRequest(`/api/HubAdmin/${encodedHubId}/overview`).catch(() => null),
      isReadingSpace
        ? Promise.resolve([])
        : apiRequest(`/api/HubAdmin/${encodedHubId}/rooms`),
      isReadingSpace
        ? Promise.resolve([])
        : apiRequest('/api/HubAdmin/categories'),
      isReadingSpace
        ? Promise.resolve([])
        : apiRequest(`/api/HubAdmin/${encodedHubId}/categories`),
      isReadingSpace
        ? Promise.resolve([])
        : apiRequest(`/api/HubAdmin/${encodedHubId}/equipments`),
      apiRequest(`/api/HubAdmin/${encodedHubId}/listings`),
      apiRequest(`/api/HubAdmin/${encodedHubId}/reservations`),
    ]);

  const readingSpaceMeta =
    isReadingSpace && Array.isArray(readingSpacesRaw)
      ? readingSpacesRaw.find((space) => String(space?.hubId) === String(hubId))
      : null;

  const adminUser = mapAdminUser(
    profile?.administratorDetails,
    getStoredApiAccount()
  );
  const locations = Array.isArray(profile?.locations)
    ? profile.locations.map((entry) => String(entry || '').trim()).filter(Boolean)
    : [];
  const hub = {
    hubId: String(profile?.hubId ?? hubId),
    hubName: profile?.hubName || hubMeta.hubName,
    phone: profile?.phone || '',
    openingHours: profile?.openingHours || '',
    location: locations[0] || '',
    locations,
    hubType,
    ...(readingSpaceMeta
      ? {
          pricePerHour: Number(readingSpaceMeta.pricePerHour) || 0,
          capacity: Number(readingSpaceMeta.capacity) || 0,
        }
      : {}),
    administratorDetails: profile?.administratorDetails || null,
  };

  const rooms = (roomsRaw || []).map((room) => {
    const roomName = room.roomName || '';
    return {
      roomId: roomName,
      name: roomName,
      capacity: Number(room.capacity) || 0,
      pricePerHour: Number(room.pricePerHour) || 0,
      hubId: hub.hubId,
    };
  });
  const roomByName = new Map(rooms.map((room) => [room.name, room]));

  const attachedCategoryIds = new Set(
    (hubCategoriesRaw || []).map((category) => String(category.categoryId))
  );
  const hobbyCategories = (allCategoriesRaw || []).map((category) => ({
    categoryId: String(category.categoryId),
    name: category.categoryName || '',
    description: category.description || '',
    attachedHubIds: attachedCategoryIds.has(String(category.categoryId))
      ? [hub.hubId]
      : [],
  }));

  const availableEquipment = (equipmentRaw || []).map((item) => ({
    availableEquipmentId: String(item.availableEquipmentId),
    hubId: hub.hubId,
    equipmentId: String(item.equipmentId),
    name: item.equipmentName || `Equipment #${item.equipmentId}`,
    quantity: Number(item.quantity) || 0,
    pricePerHour: Number(item.pricePerHour) || 0,
    bookedQuantity: Number(item.bookedQuantity) || 0,
    freeNow: Number(item.freeNow) || 0,
  }));
  const equipmentNameById = new Map(
    availableEquipment.map((item) => [item.equipmentId, item.name])
  );

  const listingUiOverlay = readListingUiOverlay();
  const listedBookings = (listingsRaw || []).map((listing) => {
    const listingId = String(listing.listingId);
    const roomName = listing.roomName || '';
    const room = roomByName.get(roomName);
    const uiMeta = listingUiOverlay[listingId] || {};
    const isClosed = Boolean(listing.isClosed);
    return {
      listingId,
      hubId: String(listing.hubId ?? hub.hubId),
      roomId: roomName,
      type: uiMeta.type || (isReadingSpace ? 'Quiet Desk' : 'Room'),
      date: toDateString(listing.date),
      startTime: uiMeta.startTime || '10:00',
      endTime: uiMeta.endTime || '12:00',
      availablePlaces: Number(listing.availablePlaces) || 0,
      capacity:
        room?.capacity ??
        (isReadingSpace ? hub.capacity : undefined) ??
        (Number(listing.availablePlaces) || 0),
      price: Number(listing.price) || (isReadingSpace ? hub.pricePerHour || 0 : 0),
      status: isClosed ? 'Closed' : 'Open',
      isClosed,
    };
  });
  syncHubListingSchedulesToOverlay(hub.hubId, listedBookings);

  const cancelledBookingIds = readCancelledBookingIds();
  const overviewCalendar = Array.isArray(overviewRaw?.upcomingCalendarBookings)
    ? overviewRaw.upcomingCalendarBookings
    : null;
  const confirmedCalendarIds = new Set(
    (overviewCalendar || []).map((item) => String(item.bookingId))
  );
  // Take(10) returns fewer than 10 rows only when the confirmed upcoming set is complete.
  const canInferCancelled = Boolean(
    overviewCalendar && overviewCalendar.length < 10
  );
  const today = toDateString(new Date());
  const bookings = (reservationsRaw || []).map((reservation) => {
    const bookingId = String(
      readBookingField(reservation, 'bookingId', 'reservationId', 'id') ?? ''
    );
    const explicitStatus = readBookingField(
      reservation,
      'status',
      'bookingStatus',
      'reservationStatus'
    );
    const hasExplicitStatus =
      explicitStatus !== undefined &&
      explicitStatus !== null &&
      String(explicitStatus).trim() !== '';
    let statusOverride = 'Confirmed';
    if (hasExplicitStatus) {
      statusOverride = normalizeBookingStatus(explicitStatus);
    } else if (cancelledBookingIds.has(bookingId)) {
      statusOverride = 'Cancelled';
    } else if (canInferCancelled) {
      const date = toDateString(
        readBookingField(reservation, 'date', 'bookingDate', 'reservationDate')
      );
      if (
        date &&
        date >= today &&
        !confirmedCalendarIds.has(bookingId)
      ) {
        statusOverride = 'Cancelled';
      }
    }
    return normalizeBookingRecord(
      reservation,
      hub.hubId,
      equipmentNameById,
      statusOverride
    );
  });

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const trendByDate = new Map();
  for (const item of overviewRaw?.weeklyBookings || []) {
    const date = toDateString(item.date);
    if (!date) continue;
    const day = new Date(`${date}T12:00:00`);
    trendByDate.set(date, {
      date,
      name: Number.isNaN(day.getTime()) ? date : dayNames[day.getDay()],
      bookings: Number(item.bookingsCount) || 0,
      revenue: trendByDate.get(date)?.revenue || 0,
    });
  }
  for (const item of overviewRaw?.weeklyRevenue || []) {
    const date = toDateString(item.date);
    if (!date) continue;
    const day = new Date(`${date}T12:00:00`);
    const entry = trendByDate.get(date) || {
      date,
      name: Number.isNaN(day.getTime()) ? date : dayNames[day.getDay()],
      bookings: 0,
      revenue: 0,
    };
    entry.revenue = Number(item.revenue) || 0;
    trendByDate.set(date, entry);
  }
  const occupancyTrend = [...trendByDate.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => ({
      name: entry.name,
      bookings: entry.bookings,
      revenue: entry.revenue,
    }));

  const overview = overviewRaw
    ? {
        todaysBookings: Number(overviewRaw.todaysBookings) || 0,
        upcomingBookings: Number(overviewRaw.upcomingBookings) || 0,
        todaysRevenue: Number(overviewRaw.todaysRevenue) || 0,
        equipmentInUse: Number(overviewRaw.equipmentInUse) || 0,
        lowEquipments: (overviewRaw.lowEquipments || []).map((item) => ({
          availableEquipmentId: String(item.availableEquipmentId),
          equipmentName: item.equipmentName || '',
          remainingQuantity: Number(item.remainingQuantity) || 0,
        })),
        upcomingCalendarBookings: (overviewRaw.upcomingCalendarBookings || []).map((item) => ({
          bookingId: String(item.bookingId),
          roomName: item.roomName || '',
          clientName: item.clientName || '',
          date: toDateString(item.date),
          startTime: toTimeString(item.startTime),
          endTime: toTimeString(item.endTime),
        })),
      }
    : null;

  const scheduleSlots = listedBookings.map((slot) => ({
    ...slot,
    hubName: hub.hubName,
    hubType,
  }));

  return {
    hub,
    adminUser,
    assignedHubs: assignedHubs.map((item) =>
      item.hubId === hub.hubId ? { ...item, ...hub } : item
    ),
    rooms,
    scheduleRooms: rooms,
    availableEquipment,
    hobbyCategories,
    listedBookings,
    scheduleSlots,
    bookings,
    // Notifications remain GUI/local-only until the backend exposes them.
    notifications: [],
    occupancyTrend,
    overview,
  };
}

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function createReadingSpaceDemoBookings() {
  return [
    {
      bookingId: 'BK-RS-101',
      listingId: 'LB-401',
      hubId: 'hub-riverside',
      roomId: 'rm-4',
      roomName: 'Mezzanine Quiet Bay',
      clientName: 'Amina Hassan',
      clientEmail: 'amina.hassan@example.test',
      date: offsetDate(4),
      startTime: '09:00',
      endTime: '11:00',
      totalPrice: 18,
      bookingType: 'Reading_Space_Booking',
      status: 'Confirmed',
      equipmentItems: [],
    },
    {
      bookingId: 'BK-RS-102',
      listingId: 'LB-401',
      hubId: 'hub-riverside',
      roomId: 'rm-4',
      roomName: 'Mezzanine Quiet Bay',
      clientName: 'Daniel Mercer',
      clientEmail: 'daniel.mercer@example.test',
      date: offsetDate(6),
      startTime: '12:00',
      endTime: '14:00',
      totalPrice: 18,
      bookingType: 'Reading_Space_Booking',
      status: 'Pending',
      equipmentItems: [],
    },
    {
      bookingId: 'BK-RS-103',
      listingId: 'LB-401',
      hubId: 'hub-riverside',
      roomId: 'rm-4',
      roomName: 'Mezzanine Quiet Bay',
      clientName: 'Sofia Chen',
      clientEmail: 'sofia.chen@example.test',
      date: offsetDate(8),
      startTime: '17:00',
      endTime: '19:00',
      totalPrice: 18,
      bookingType: 'Reading_Space_Booking',
      status: 'Confirmed',
      equipmentItems: [],
    },
  ];
}

function createInitialHubDb() {
  const today = offsetDate(0);
  const tomorrow = offsetDate(1);
  const day2 = offsetDate(2);
  const day3 = offsetDate(3);
  const demoReadingSpaceBookings =
    import.meta.env?.DEV === true ? createReadingSpaceDemoBookings() : [];

  return {
    mockReadingSpaceReservationsSeeded: import.meta.env?.DEV === true,
    hubs: {
      'hub-willow': {
        hubId: 'hub-willow',
        hubName: 'Willow Stitch & Watercolor Atelier',
        phone: '(555) 284-3390',
        openingHours: '9:00 AM – 8:00 PM',
        location: '52 Maple Court, Oakwood',
        hubType: HUB_TYPES.HOBBY,
        pricePerHour: 15,
        capacity: 18,
      },
      'hub-riverside': {
        hubId: 'hub-riverside',
        hubName: 'Riverside Mezzanine Reading Hub',
        phone: '(555) 391-8840',
        openingHours: '9:00 AM – 10:00 PM',
        location: '88 Canal Walk, Riverside',
        hubType: HUB_TYPES.READING_SPACE,
        pricePerHour: 9,
        capacity: 24,
      },
    },
    rooms: [
      { roomId: 'rm-1', hubId: 'hub-willow', name: 'North Window Easel Studio', capacity: 8, pricePerHour: 16 },
      { roomId: 'rm-2', hubId: 'hub-willow', name: 'Oak Stitch & Yarn Table', capacity: 6, pricePerHour: 12 },
      { roomId: 'rm-3', hubId: 'hub-willow', name: 'Ceramics & Wash Sink Nook', capacity: 4, pricePerHour: 18 },
      { roomId: 'rm-4', hubId: 'hub-riverside', name: 'Mezzanine Quiet Bay', capacity: 12, pricePerHour: 9 },
    ],
    equipmentCatalog: [
      { equipmentId: 'EQ-01', name: 'Tabletop Beechwood Easel' },
      { equipmentId: 'EQ-02', name: 'Mineral Watercolor Palette Set' },
      { equipmentId: 'EQ-03', name: 'Bamboo Embroidery Hoop Kit' },
      { equipmentId: 'EQ-04', name: 'Ergonomic Crochet Hook Roll' },
      { equipmentId: 'EQ-05', name: 'Brass Reading Task Lamp' },
    ],
    availableEquipment: [
      { availableEquipmentId: 'AE-101', hubId: 'hub-willow', equipmentId: 'EQ-01', name: 'Tabletop Beechwood Easel', quantity: 6, pricePerHour: 3 },
      { availableEquipmentId: 'AE-102', hubId: 'hub-willow', equipmentId: 'EQ-02', name: 'Mineral Watercolor Palette Set', quantity: 8, pricePerHour: 4 },
      { availableEquipmentId: 'AE-103', hubId: 'hub-willow', equipmentId: 'EQ-03', name: 'Bamboo Embroidery Hoop Kit', quantity: 5, pricePerHour: 2 },
      { availableEquipmentId: 'AE-104', hubId: 'hub-willow', equipmentId: 'EQ-04', name: 'Ergonomic Crochet Hook Roll', quantity: 4, pricePerHour: 2 },
      { availableEquipmentId: 'AE-201', hubId: 'hub-riverside', equipmentId: 'EQ-05', name: 'Brass Reading Task Lamp', quantity: 10, pricePerHour: 1 },
    ],
    hobbyCategories: [
      { categoryId: 'hc-1', name: 'Painting & Watercolor', description: 'Botanical washes, gouache, and plein-air studies.', attachedHubIds: ['hub-willow'] },
      { categoryId: 'hc-2', name: 'Crochet & Yarn', description: 'Granny squares, cotton throws, and beginner circles.', attachedHubIds: ['hub-willow'] },
      { categoryId: 'hc-3', name: 'Drawing & Sketching', description: 'Graphite, ink linework, and architectural sketches.', attachedHubIds: ['hub-willow'] },
      { categoryId: 'hc-4', name: 'Coloring & Paper Craft', description: 'Relaxed coloring tables and card folding.', attachedHubIds: [] },
      { categoryId: 'hc-5', name: 'Embroidery & Mending', description: 'Sashiko darning and heirloom linen stitching.', attachedHubIds: ['hub-willow'] },
    ],
    listedBookings: [
      {
        listingId: 'LB-301',
        hubId: 'hub-willow',
        roomId: 'rm-1',
        type: 'Art Studio Nook',
        date: today,
        startTime: '10:00',
        endTime: '12:00',
        availablePlaces: 4,
        capacity: 8,
        price: 16,
        status: 'Open',
      },
      {
        listingId: 'LB-302',
        hubId: 'hub-willow',
        roomId: 'rm-2',
        type: 'Craft Table',
        date: tomorrow,
        startTime: '14:00',
        endTime: '16:00',
        availablePlaces: 6,
        capacity: 6,
        price: 12,
        status: 'Open',
      },
      {
        listingId: 'LB-303',
        hubId: 'hub-willow',
        roomId: 'rm-3',
        type: 'Group Table',
        date: day2,
        startTime: '16:00',
        endTime: '18:00',
        availablePlaces: 4,
        capacity: 4,
        price: 18,
        status: 'Open',
      },
      {
        listingId: 'LB-401',
        hubId: 'hub-riverside',
        roomId: 'rm-4',
        type: 'Quiet Desk',
        date: today,
        startTime: '11:00',
        endTime: '13:00',
        availablePlaces: 8,
        capacity: 12,
        price: 9,
        status: 'Open',
      },
    ],
    bookings: [
      {
        bookingId: 'BK-901',
        listingId: 'LB-301',
        hubId: 'hub-willow',
        roomId: 'rm-1',
        roomName: 'North Window Easel Studio',
        clientName: 'Clara Vance',
        clientEmail: '',
        date: today,
        startTime: '10:00',
        endTime: '12:00',
        totalPrice: 46,
        bookingType: 'Hobby_Booking',
        status: 'Confirmed',
        equipmentItems: [
          { equipmentId: 'EQ-01', name: 'Tabletop Beechwood Easel', bookedQuantity: 2, pricePerHour: 3 },
          { equipmentId: 'EQ-02', name: 'Mineral Watercolor Palette Set', bookedQuantity: 2, pricePerHour: 4 },
        ],
      },
      {
        bookingId: 'BK-902',
        listingId: 'LB-301',
        hubId: 'hub-willow',
        roomId: 'rm-1',
        roomName: 'North Window Easel Studio',
        clientName: 'Tomasz Kowalski',
        clientEmail: '',
        date: today,
        startTime: '10:00',
        endTime: '12:00',
        totalPrice: 38,
        bookingType: 'Hobby_Booking',
        status: 'Pending',
        equipmentItems: [
          { equipmentId: 'EQ-01', name: 'Tabletop Beechwood Easel', bookedQuantity: 1, pricePerHour: 3 },
        ],
      },
      {
        bookingId: 'BK-903',
        listingId: 'LB-302',
        hubId: 'hub-willow',
        roomId: 'rm-2',
        roomName: 'Oak Stitch & Yarn Table',
        clientName: 'Marta Lindqvist',
        clientEmail: '',
        date: tomorrow,
        startTime: '14:00',
        endTime: '16:00',
        totalPrice: 28,
        bookingType: 'Hobby_Booking',
        status: 'Confirmed',
        equipmentItems: [
          { equipmentId: 'EQ-03', name: 'Bamboo Embroidery Hoop Kit', bookedQuantity: 2, pricePerHour: 2 },
        ],
      },
      {
        bookingId: 'BK-904',
        listingId: 'LB-303',
        hubId: 'hub-willow',
        roomId: 'rm-3',
        roomName: 'Ceramics & Wash Sink Nook',
        clientName: 'Elena Rostova',
        clientEmail: '',
        date: day3,
        startTime: '11:00',
        endTime: '13:00',
        totalPrice: 36,
        bookingType: 'Hobby_Booking',
        status: 'Pending',
        equipmentItems: [],
      },
      {
        bookingId: 'BK-905',
        listingId: 'LB-401',
        hubId: 'hub-riverside',
        roomId: 'rm-4',
        roomName: 'Mezzanine Quiet Bay',
        clientName: 'Dr. Nadia Farid',
        clientEmail: '',
        date: today,
        startTime: '11:00',
        endTime: '13:00',
        totalPrice: 20,
        bookingType: 'Normal_Booking',
        status: 'Confirmed',
        equipmentItems: [
          { equipmentId: 'EQ-05', name: 'Brass Reading Task Lamp', bookedQuantity: 1, pricePerHour: 1 },
        ],
      },
      ...demoReadingSpaceBookings,
    ],
    notifications: [
      {
        id: 'hub-n1',
        hubId: 'hub-willow',
        title: 'Booking Conflict Check Ready',
        detail: 'BK-902 overlaps BK-901 in North Window Easel Studio today 10:00–12:00.',
        time: '10m ago',
        read: false,
      },
      {
        id: 'hub-n2',
        hubId: 'hub-willow',
        title: 'New Hobby Booking Request',
        detail: 'Elena Rostova requested Ceramics & Wash Sink Nook.',
        time: '1h ago',
        read: false,
      },
    ],
  };
}

function normalizeDbHubTypes(db) {
  let mutated = false;
  if (!db.hubs || typeof db.hubs !== 'object') {
    db.hubs = {};
    mutated = true;
  }

  const readingSpaceHubDefaults = createInitialHubDb().hubs['hub-riverside'];
  if (!db.hubs['hub-riverside']) {
    db.hubs['hub-riverside'] = { ...readingSpaceHubDefaults };
    mutated = true;
  }

  for (const [hubId, hub] of Object.entries(db.hubs)) {
    if (!hub) continue;
    const hubType =
      hubId === 'hub-riverside'
        ? HUB_TYPES.READING_SPACE
        : normalizeHubType(hub.hubType);
    if (hub.hubType !== hubType) {
      hub.hubType = hubType;
      mutated = true;
    }
  }
  return mutated;
}

function seedMockReadingSpaceBookings(db) {
  if (
    import.meta.env?.DEV !== true ||
    db.mockReadingSpaceReservationsSeeded === true
  ) {
    return false;
  }

  if (!Array.isArray(db.bookings)) db.bookings = [];
  const hasReadingSpaceBookings = db.bookings.some(
    (booking) =>
      String(readBookingField(booking, 'hubId')) === 'hub-riverside'
  );
  if (!hasReadingSpaceBookings) {
    db.bookings.push(...createReadingSpaceDemoBookings());
  }
  db.mockReadingSpaceReservationsSeeded = true;
  return true;
}

function loadDb() {
  try {
    const raw = localStorage.getItem(HUB_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialHubDb();
      localStorage.setItem(HUB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const db = JSON.parse(raw);
    const changedHubTypes = normalizeDbHubTypes(db);
    const seededMockBookings = seedMockReadingSpaceBookings(db);
    if (changedHubTypes || seededMockBookings) {
      localStorage.setItem(HUB_STORAGE_KEY, JSON.stringify(db));
    }
    return db;
  } catch {
    return createInitialHubDb();
  }
}

function notifyVenuesUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('area:venues-updated'));
  }
}

function saveDb(db) {
  try {
    localStorage.setItem(HUB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
  notifyVenuesUpdated();
}

export const hubAdminService = {
  getHubs() {
    return Object.values(loadDb().hubs);
  },

  isApiMode() {
    return isHubAdminApiMode();
  },

  async getEquipmentCatalog() {
    if (isHubAdminApiMode()) {
      const items = await apiRequest('/api/HubAdmin/equipment-names');
      return mapApiEquipmentCatalog(items);
    }
    await delay(100);
    return loadDb().equipmentCatalog || [];
  },

  async loadDashboard(
    assignedHubIds = ['hub-willow', 'hub-riverside'],
    activeHubId = null,
    { simulateError = false, requiredHubType = '' } = {}
  ) {
    if (isHubAdminApiMode()) {
      if (simulateError) {
        throw new Error('Could not reach Hub management service.');
      }
      return loadApiDashboard(activeHubId, requiredHubType);
    }
    await delay(180);
    if (simulateError) {
      throw new Error('Could not reach Hub management service.');
    }
    const db = loadDb();
    const allowedIds = Array.isArray(assignedHubIds)
      ? assignedHubIds
      : requiredHubType
        ? []
        : ['hub-willow'];
    const assignedHubs = allowedIds
      .map((id) => db.hubs[id])
      .filter(Boolean);
    const scopedHubs = requiredHubType
      ? assignedHubs.filter(
          (assignedHub) => normalizeHubType(assignedHub.hubType) === normalizeHubType(requiredHubType)
        )
      : assignedHubs;
    if (requiredHubType && scopedHubs.length === 0) {
      throw new Error('No assigned hubs are available for this administrator portal.');
    }
    const fallbackHubs =
      scopedHubs.length > 0 ? scopedHubs : Object.values(db.hubs);
    const hub =
      fallbackHubs.find((h) => h.hubId === activeHubId) || fallbackHubs[0];

    const hubRooms = db.rooms.filter((r) => r.hubId === hub.hubId);
    const hubEquipment = db.availableEquipment.filter((e) => e.hubId === hub.hubId);
    const hubSlots = db.listedBookings.filter((s) => s.hubId === hub.hubId);
    const scheduleHubIds = new Set(fallbackHubs.map((assignedHub) => assignedHub.hubId));
    const scheduleRooms = db.rooms.filter((room) => scheduleHubIds.has(room.hubId));
    const scheduleSlots = db.listedBookings
      .filter((slot) => scheduleHubIds.has(slot.hubId))
      .map((slot) => ({
        ...slot,
        hubName: db.hubs[slot.hubId]?.hubName || '',
        hubType: db.hubs[slot.hubId]?.hubType || '',
      }));
    const hubBookings = db.bookings
      .filter((booking) => String(readBookingField(booking, 'hubId')) === hub.hubId)
      .map((booking) => normalizeBookingRecord(booking, hub.hubId));
    const isSeedHub = ['hub-willow', 'hub-riverside'].includes(hub.hubId);
    const hubNotifications = (db.notifications || []).filter(
      (n) => n.hubId === hub.hubId || (isSeedHub && !n.hubId)
    );

    const occupancyTrend = hub.isNewVenue && hubBookings.length === 0
      ? [
          { name: 'Mon', bookings: 0, revenue: 0 },
          { name: 'Tue', bookings: 0, revenue: 0 },
          { name: 'Wed', bookings: 0, revenue: 0 },
          { name: 'Thu', bookings: 0, revenue: 0 },
          { name: 'Fri', bookings: 0, revenue: 0 },
          { name: 'Sat', bookings: 0, revenue: 0 },
        ]
      : [
          { name: 'Mon', bookings: 6, revenue: 185 },
          { name: 'Tue', bookings: 8, revenue: 240 },
          { name: 'Wed', bookings: 7, revenue: 210 },
          { name: 'Thu', bookings: 11, revenue: 340 },
          { name: 'Fri', bookings: 13, revenue: 410 },
          { name: 'Sat', bookings: hubBookings.length + 10, revenue: 480 },
        ];

    return {
      hub,
      assignedHubs: fallbackHubs,
      rooms: hubRooms,
      scheduleRooms,
      equipmentCatalog: db.equipmentCatalog,
      availableEquipment: hubEquipment,
      hobbyCategories: db.hobbyCategories,
      listedBookings: hubSlots,
      scheduleSlots,
      bookings: hubBookings,
      notifications: hubNotifications,
      occupancyTrend,
    };
  },

  registerHub(payload) {
    const db = loadDb();
    const id = String(payload.hubId || `hub-${Date.now().toString(36)}`).trim();
    const isBuiltIn = ['hub-willow', 'hub-riverside', 'hub-lantern', 'hub-cedar'].includes(id);
    const existing = db.hubs[id];
    const capacity = Number(payload.capacity ?? existing?.capacity ?? 16) || 16;
    const price = Number(payload.pricePerHour ?? existing?.pricePerHour ?? 14) || 14;
    const primaryLocation = String(
      payload.location || existing?.location || 'Oakwood District'
    ).trim();
    const locations = Array.isArray(payload.locations)
      ? payload.locations.map((location) => String(location || '').trim()).filter(Boolean)
      : existing?.locations || [primaryLocation];
    const nextHub = {
      hubId: id,
      hubName: String(payload.hubName || existing?.hubName || 'Neighborhood Hobby Hub').trim(),
      phone: String(payload.phone || existing?.phone || '(555) 284-3000').trim(),
      openingHours: String(
        payload.openingHours || existing?.openingHours || '9:00 AM – 8:00 PM'
      ).trim(),
      location: primaryLocation,
      locations: locations.length ? locations : [primaryLocation],
      hubType: normalizeHubType(payload.hubType || existing?.hubType || HUB_TYPES.HOBBY),
      summary: String(
        payload.summary ||
          existing?.summary ||
          'Verified studio rooms, worktables, and shared neighborhood equipment.'
      ).trim(),
      pricePerHour: price,
      capacity: capacity,
      isNewVenue: existing?.isNewVenue ?? !isBuiltIn,
    };
    db.hubs[id] = nextHub;

    const hasRooms = db.rooms.some((r) => r.hubId === id);
    if (!hasRooms) {
      const roomId = `rm-${Date.now().toString(36)}`;
      const roomCap = Math.max(4, Math.min(capacity, 12));
      db.rooms.push({
        roomId: roomId,
        hubId: id,
        name: 'Main Studio Room',
        capacity: roomCap,
        pricePerHour: price,
      });
      if (!db.listedBookings.some((lb) => lb.hubId === id)) {
        db.listedBookings.push({
          listingId: `LB-${Date.now().toString().slice(-4)}`,
          hubId: id,
          roomId: roomId,
          type: nextHub.hubType === HUB_TYPES.READING_SPACE ? 'Quiet Study Bay' : 'Open Craft Bench',
          date: offsetDate(1),
          startTime: '10:00',
          endTime: '12:00',
          availablePlaces: roomCap,
          capacity: roomCap,
          price: price,
          status: 'Open',
          hobbyCategoryIds: ['hc-watercolor', 'hc-writing'],
        });
      }
    }

    saveDb(db);
    venueRegistry.upsertApprovedHub(nextHub);
    return nextHub;
  },

  addNotification(notif) {
    const db = loadDb();
    const entry = {
      id: notif.id || `hub-n-${Date.now().toString(36)}`,
      hubId: notif.hubId || 'hub-willow',
      title: notif.title || 'System Admin Update',
      detail: notif.detail || '',
      time: notif.time || 'Just now',
      read: false,
    };
    db.notifications = [entry, ...(db.notifications || [])].slice(0, 50);
    saveDb(db);
    return entry;
  },

  async updateHubProfile(hubId, updates) {
    if (isHubAdminApiMode()) {
      const primary = String(updates.location || '').trim();
      const submitted = Array.isArray(updates.locations) ? updates.locations : [];
      const locations = Array.from(
        new Set([primary, ...submitted].map((entry) => String(entry || '').trim()).filter(Boolean))
      );
      if (isReadingSpaceApiMode()) {
        try {
          await apiRequest('/api/ReadingSpaceAdmin/hub-profile', {
            method: 'PUT',
            body: {
              hubName: String(updates.hubName || '').trim(),
              phone: String(updates.phone || '').trim(),
              openingHours: String(updates.openingHours || '').trim() || null,
              locations,
            },
          });
          return { ...updates, hubId, location: locations[0] || '', locations };
        } catch (err) {
          if (err?.status !== 403) throw err;
        }
      }
      await apiRequest(`/api/HubAdmin/${encodeURIComponent(hubId)}/profile`, {
        method: 'PUT',
        body: {
          hubName: String(updates.hubName || '').trim(),
          phone: String(updates.phone || '').trim(),
          openingHours: String(updates.openingHours || '').trim(),
          locations,
        },
      });
      return { ...updates, hubId, location: locations[0] || '', locations };
    }
    await delay(140);
    const db = loadDb();
    if (!db.hubs[hubId]) throw new Error('Hub not found.');
    const location = String(updates.location || '').trim();
    const submittedLocations = Array.isArray(updates.locations)
      ? updates.locations.map((entry) => String(entry || '').trim()).filter(Boolean)
      : (db.hubs[hubId].locations || []).slice(1);
    const locations = [
      location,
      ...submittedLocations.filter((entry) => entry !== location),
    ].filter((entry, index, entries) => entry && entries.indexOf(entry) === index);
    const updatedHub = {
      ...db.hubs[hubId],
      hubName: String(updates.hubName || '').trim(),
      phone: String(updates.phone || '').trim(),
      openingHours: String(updates.openingHours || '').trim(),
      location: location,
      locations: locations,
      pricePerHour: Number(updates.pricePerHour ?? db.hubs[hubId].pricePerHour),
      capacity: Number(updates.capacity ?? db.hubs[hubId].capacity),
    };
    db.hubs[hubId] = updatedHub;
    if (updatedHub.hubType === HUB_TYPES.READING_SPACE) {
      db.listedBookings = db.listedBookings.map((slot) => {
        if (slot.hubId !== hubId) return slot;
        const capacity = updatedHub.capacity;
        return {
          ...slot,
          capacity: capacity,
          price: updatedHub.pricePerHour,
          availablePlaces: Math.max(
            0,
            Math.min(Number(slot.availablePlaces ?? capacity), capacity)
          ),
        };
      });
    }
    saveDb(db);
    venueRegistry.upsertApprovedHub(updatedHub);
    return updatedHub;
  },

  async updateReadingSpaceSettings(hubId, updates) {
    if (isHubAdminApiMode()) {
      const pricePerHour = Number(updates.pricePerHour);
      const capacity = Number(updates.capacity);
      return apiRequest('/api/ReadingSpaceAdmin/settings', {
        method: 'PUT',
        body: { pricePerHour, capacity },
      });
    }
    return this.updateHubProfile(hubId, updates);
  },

  async saveRoom(hubId, payload, existingRoomId = null) {
    if (isHubAdminApiMode()) {
      const capacity = Number(payload.capacity);
      const pricePerHour = Number(payload.pricePerHour);
      if (existingRoomId) {
        await apiRequest(
          `/api/HubAdmin/${encodeURIComponent(hubId)}/rooms/${encodeURIComponent(existingRoomId)}`,
          {
            method: 'PUT',
            body: { capacity, pricePerHour },
          }
        );
      } else {
        await apiRequest(`/api/HubAdmin/${encodeURIComponent(hubId)}/rooms`, {
          method: 'POST',
          body: {
            roomName: String(payload.name || '').trim(),
            capacity,
            pricePerHour,
          },
        });
      }
      return true;
    }
    await delay(130);
    const db = loadDb();
    if (existingRoomId) {
      db.rooms = db.rooms.map((r) =>
        r.roomId === existingRoomId
          ? {
              ...r,
              name: payload.name.trim(),
              capacity: Number(payload.capacity),
              pricePerHour: Number(payload.pricePerHour),
            }
          : r
      );
    } else {
      db.rooms = [
        ...db.rooms,
        {
          roomId: `rm-${Date.now()}`,
          hubId: hubId,
          name: payload.name.trim(),
          capacity: Number(payload.capacity),
          pricePerHour: Number(payload.pricePerHour),
        },
      ];
    }
    saveDb(db);
    return db.rooms;
  },

  async deleteRoom(hubIdOrRoomId, maybeRoomId) {
    if (isHubAdminApiMode()) {
      const hubId = hubIdOrRoomId;
      const roomId = maybeRoomId;
      await apiRequest(
        `/api/HubAdmin/${encodeURIComponent(hubId)}/rooms/${encodeURIComponent(roomId)}`,
        { method: 'DELETE' }
      );
      return true;
    }
    const roomId = maybeRoomId ?? hubIdOrRoomId;
    await delay(120);
    const db = loadDb();
    db.rooms = db.rooms.filter((r) => r.roomId !== roomId);
    saveDb(db);
    return db.rooms;
  },

  async toggleCategoryAttach(hubId, categoryId) {
    if (isHubAdminApiMode()) {
      const attachedRaw = await apiRequest(
        `/api/HubAdmin/${encodeURIComponent(hubId)}/categories`
      );
      const isAttached = (attachedRaw || []).some(
        (category) => String(category.categoryId) === String(categoryId)
      );
      await apiRequest(
        `/api/HubAdmin/${encodeURIComponent(hubId)}/categories/${encodeURIComponent(categoryId)}`,
        { method: isAttached ? 'DELETE' : 'POST' }
      );
      return true;
    }
    await delay(110);
    const db = loadDb();
    db.hobbyCategories = db.hobbyCategories.map((c) => {
      if (c.categoryId !== categoryId) return c;
      const attached = (c.attachedHubIds || []).includes(hubId);
      return {
        ...c,
        attachedHubIds: attached
          ? c.attachedHubIds.filter((id) => id !== hubId)
          : [...(c.attachedHubIds || []), hubId],
      };
    });
    saveDb(db);
    return db.hobbyCategories;
  },

  async createHobbyCategory(hubId, { name, description }) {
    if (isHubAdminApiMode()) {
      const trimmedName = String(name || '').trim();
      const trimmedDescription = String(description || '').trim();
      const response = await apiRequest('/api/HubAdmin/categories', {
        method: 'POST',
        body: {
          categoryName: trimmedName,
          description: trimmedDescription,
        },
      });
      const categoryId =
        typeof response === 'number'
          ? response
          : response?.categoryId ?? response?.id;
      if (categoryId === undefined || categoryId === null) {
        throw new Error('Category was created but the server did not return its id.');
      }
      await apiRequest(
        `/api/HubAdmin/${encodeURIComponent(hubId)}/categories/${encodeURIComponent(categoryId)}`,
        { method: 'POST' }
      );
      return {
        categoryId: String(categoryId),
        name: trimmedName,
        description: trimmedDescription,
        attachedHubIds: [String(hubId)],
      };
    }
    await delay(130);
    const db = loadDb();
    const newCat = {
      categoryId: `hc-${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      attachedHubIds: [hubId],
    };
    db.hobbyCategories = [...db.hobbyCategories, newCat];
    saveDb(db);
    return newCat;
  },

  getBookedEquipmentCount(db, hubId, equipmentId) {
    return db.bookings
      .filter((b) => b.hubId === hubId && b.status === 'Confirmed')
      .flatMap((b) => b.equipmentItems || [])
      .filter((ei) => ei.equipmentId === equipmentId)
      .reduce((sum, ei) => sum + Number(ei.bookedQuantity || 0), 0);
  },

  async saveAvailableEquipment(hubId, payload, existingAvailId = null) {
    if (isHubAdminApiMode()) {
      const quantity = Number(payload.quantity);
      const pricePerHour = Number(payload.pricePerHour);
      if (existingAvailId) {
        const availableEquipmentId = toApiEquipmentId(existingAvailId);
        if (!availableEquipmentId) {
          throw new Error('Select a valid equipment inventory item.');
        }
        await apiRequest(
          `/api/HubAdmin/equipments/${availableEquipmentId}`,
          {
            method: 'PUT',
            body: { quantity, pricePerHour },
          }
        );
      } else {
        const equipmentId = toApiEquipmentId(payload.equipmentId);
        if (!equipmentId) {
          throw new Error('Select a valid equipment catalog item.');
        }
        await apiRequest(`/api/HubAdmin/${encodeURIComponent(hubId)}/equipments`, {
          method: 'POST',
          body: { equipmentId, quantity, pricePerHour },
        });
      }
      return true;
    }
    await delay(130);
    const db = loadDb();
    const bookedQty = this.getBookedEquipmentCount(db, hubId, payload.equipmentId);
    const nextQty = Number(payload.quantity);
    if (nextQty < bookedQty) {
      throw new Error(
        `Cannot set quantity to ${nextQty}: ${bookedQty} unit(s) are currently reserved by confirmed bookings.`
      );
    }

    const eqItem = db.equipmentCatalog.find((e) => e.equipmentId === payload.equipmentId);
    if (existingAvailId) {
      db.availableEquipment = db.availableEquipment.map((ae) =>
        ae.availableEquipmentId === existingAvailId
          ? {
              ...ae,
              quantity: nextQty,
              pricePerHour: Number(payload.pricePerHour),
            }
          : ae
      );
    } else {
      const duplicate = db.availableEquipment.find(
        (ae) => ae.hubId === hubId && ae.equipmentId === payload.equipmentId
      );
      if (duplicate) {
        throw new Error(`${eqItem?.name || 'Equipment'} is already in this hub's inventory.`);
      }
      db.availableEquipment = [
        ...db.availableEquipment,
        {
          availableEquipmentId: `AE-${Math.floor(300 + Math.random() * 699)}`,
          hubId: hubId,
          equipmentId: payload.equipmentId,
          name: eqItem?.name || 'Studio Equipment',
          quantity: nextQty,
          pricePerHour: Number(payload.pricePerHour),
        },
      ];
    }
    saveDb(db);
    return db.availableEquipment;
  },

  async deleteAvailableEquipment(hubId, availableEquipmentId) {
    if (isHubAdminApiMode()) {
      const id = toApiEquipmentId(availableEquipmentId);
      if (!id) {
        throw new Error('Select a valid equipment inventory item.');
      }
      await apiRequest(`/api/HubAdmin/equipments/${id}`, { method: 'DELETE' });
      return true;
    }

    await delay(130);
    const db = loadDb();
    const target = db.availableEquipment.find(
      (item) => String(item.availableEquipmentId) === String(availableEquipmentId)
    );
    if (!target) {
      throw new Error('Equipment not found.');
    }
    const hasBookings = db.bookings.some((booking) =>
      booking.hubId === hubId &&
      (booking.equipmentItems || []).some(
        (item) => String(item.equipmentId) === String(target.equipmentId)
      )
    );
    if (hasBookings) {
      throw new Error('Cannot delete this equipment because it is referenced by bookings.');
    }
    db.availableEquipment = db.availableEquipment.filter(
      (item) => String(item.availableEquipmentId) !== String(availableEquipmentId)
    );
    saveDb(db);
    return db.availableEquipment;
  },

  async saveListedBooking(hubId, payload, existingId = null) {
    if (isHubAdminApiMode()) {
      const isReadingSpace = isReadingSpaceApiMode();
      const roomName = String(payload.roomName || payload.roomId || '').trim();
      if (!isReadingSpace && !roomName) {
        throw new Error('Select a room or space that belongs to the selected hub.');
      }
      const availablePlaces = Number(payload.availablePlaces ?? payload.capacity);
      const price = Number(payload.price);
      if (!Number.isFinite(availablePlaces) || availablePlaces <= 0) {
        throw new Error('Available places must be greater than zero.');
      }
      if (existingId) {
        await apiRequest(
          `/api/HubAdmin/listings/${encodeURIComponent(existingId)}`,
          {
            method: 'PUT',
            body: {
              availablePlaces,
              price: Number.isFinite(price) ? price : 0,
              date: toDateString(payload.date),
            },
          }
        );
        writeListingUiMetadata(existingId, { ...payload, hubId, roomName });
        return true;
      }
      const response = await apiRequest(
        `/api/HubAdmin/${encodeURIComponent(hubId)}/slots`,
        {
          method: 'POST',
          body: {
            roomName,
            date: toDateString(payload.date),
            availablePlaces,
            price: Number.isFinite(price) ? price : 0,
          },
        }
      );
      const listingId =
        typeof response === 'number'
          ? response
          : response?.listingId ?? response?.id;
      if (listingId !== undefined && listingId !== null) {
        writeListingUiMetadata(listingId, { ...payload, hubId, roomName, isClosed: false });
      }
      return true;
    }
    await delay(130);
    const db = loadDb();
    if (!db.hubs[hubId]) throw new Error('Hub not found.');
    const room = db.rooms.find(
      (item) => item.roomId === payload.roomId && item.hubId === hubId
    );
    if (!room) {
      throw new Error('Select a room or space that belongs to the selected hub.');
    }
    const hub = db.hubs[hubId];
    const slotPayload =
      hub.hubType === HUB_TYPES.HOBBY
        ? {
            ...payload,
            availablePlaces: Number(room.capacity),
            capacity: Number(room.capacity),
            price: Number(room.pricePerHour),
          }
        : {
            ...payload,
            availablePlaces: Math.max(
              0,
              Math.min(
                Number(payload.availablePlaces ?? hub.capacity),
                Number(hub.capacity)
              )
            ),
            capacity: Number(hub.capacity),
            price: Number(hub.pricePerHour),
          };

    if (existingId) {
      if (!db.listedBookings.some((slot) => slot.listingId === existingId)) {
        throw new Error('Booking slot not found.');
      }
      db.listedBookings = db.listedBookings.map((s) =>
        s.listingId === existingId ? { ...s, ...slotPayload, hubId: hubId } : s
      );
    } else {
      db.listedBookings = [
        {
          listingId: `LB-${Math.floor(400 + Math.random() * 599)}`,
          hubId: hubId,
          ...slotPayload,
        },
        ...db.listedBookings,
      ];
    }
    saveDb(db);
    return db.listedBookings;
  },

  async bulkCreateRecurringSlots(hubId, { roomId, roomName: explicitRoomName, type, startDate, daysCount, startTime, endTime, availablePlaces, capacity, price }) {
    if (isHubAdminApiMode()) {
      const isReadingSpace = isReadingSpaceApiMode();
      const roomName = String(explicitRoomName || roomId || '').trim();
      if (!isReadingSpace && !roomName) {
        throw new Error('Select a room or space that belongs to the selected hub.');
      }
      const count = Math.max(1, Math.min(14, Number(daysCount) || 1));
      const places = Number(availablePlaces ?? capacity);
      const numericPrice = Number(price);
      if (!Number.isFinite(places) || places <= 0) {
        throw new Error('Available places must be greater than zero.');
      }
      const created = [];
      for (let index = 0; index < count; index += 1) {
        const date = offsetDateString(startDate, index);
        try {
          const response = await apiRequest(
            `/api/HubAdmin/${encodeURIComponent(hubId)}/slots`,
            {
              method: 'POST',
              body: {
                roomName,
                date,
                availablePlaces: places,
                price: Number.isFinite(numericPrice) ? numericPrice : 0,
              },
            }
          );
          const listingId =
            typeof response === 'number'
              ? response
              : response?.listingId ?? response?.id;
          if (listingId !== undefined && listingId !== null) {
            writeListingUiMetadata(listingId, {
              hubId,
              roomName,
              date,
              isClosed: false,
              type,
              startTime,
              endTime,
            });
          }
          created.push({
            listingId: String(listingId ?? ''),
            hubId: String(hubId),
            roomId: roomName,
            type,
            date,
            startTime,
            endTime,
            availablePlaces: places,
            capacity: Number(capacity) || places,
            price: numericPrice,
            status: 'Open',
          });
        } catch (err) {
          throw new Error(
            `${err.message} (${created.length} of ${count} slot(s) were created before this error.)`
          );
        }
      }
      return created;
    }
    await delay(160);
    const db = loadDb();
    if (!db.hubs[hubId]) throw new Error('Hub not found.');
    const room = db.rooms.find(
      (item) => item.roomId === roomId && item.hubId === hubId
    );
    if (!room) {
      throw new Error('Select a room or space that belongs to the selected hub.');
    }
    const hub = db.hubs[hubId];
    const isHobbyHub = hub.hubType === HUB_TYPES.HOBBY;
    const slotCapacity = Number(isHobbyHub ? room.capacity : hub.capacity ?? capacity);
    const slotPrice = Number(isHobbyHub ? room.pricePerHour : hub.pricePerHour ?? price);
    const slotAvailablePlaces = Number(
      isHobbyHub
        ? room.capacity
        : Math.max(0, Math.min(Number(availablePlaces ?? slotCapacity), slotCapacity))
    );
    const base = new Date(`${startDate}T12:00:00`);
    const created = [];
    for (let i = 0; i < daysCount; i += 1) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      created.push({
        listingId: `LB-${Date.now().toString().slice(-4)}-${i}`,
        hubId: hubId,
        roomId: roomId,
        type: type,
        date: d.toISOString().slice(0, 10),
        startTime: startTime,
        endTime: endTime,
        availablePlaces: slotAvailablePlaces,
        capacity: slotCapacity,
        price: slotPrice,
        status: 'Open',
      });
    }
    db.listedBookings = [...created, ...db.listedBookings];
    saveDb(db);
    return created;
  },

  async toggleSlotStatus(listingId, currentStatus) {
    if (isHubAdminApiMode()) {
      const action = currentStatus === 'Closed' ? 'open' : 'close';
      await apiRequest(
        `/api/HubAdmin/listings/${encodeURIComponent(listingId)}/${action}`,
        { method: 'PATCH' }
      );
      writeListingUiMetadata(listingId, { isClosed: action === 'close' });
      return true;
    }
    await delay(110);
    const db = loadDb();
    db.listedBookings = db.listedBookings.map((s) =>
      s.listingId === listingId
        ? { ...s, status: s.status === 'Open' ? 'Closed' : 'Open' }
        : s
    );
    saveDb(db);
    return db.listedBookings;
  },

  async getReservationDetails(bookingId) {
    if (isHubAdminApiMode()) {
      const reservation = await apiRequest(
        `/api/HubAdmin/reservations/${encodeURIComponent(bookingId)}`
      );
      return {
        bookingId: String(reservation.bookingId),
        roomName: reservation.roomName || '',
        clientName: reservation.clientName || '',
        date: toDateString(reservation.date),
        startTime: toTimeString(reservation.startTime),
        endTime: toTimeString(reservation.endTime),
        totalPrice: Number(reservation.totalPrice) || 0,
        equipmentItems: (reservation.bookedEquipments || []).map((item) => {
          const equipmentId = String(item.availableEquipmentId);
          return {
            equipmentId,
            name: `Equipment #${equipmentId}`,
            bookedQuantity: Number(item.quantity) || 0,
            pricePerHour: Number(item.pricePerHour) || 0,
          };
        }),
      };
    }

    await delay(100);
    const reservation = loadDb().bookings.find(
      (booking) => String(booking.bookingId) === String(bookingId)
    );
    if (!reservation) throw new Error('Booking not found.');
    return reservation;
  },

  async cancelBooking(bookingId) {
    if (isHubAdminApiMode()) {
      const path = isReadingSpaceApiMode()
        ? `/api/ReadingSpaceAdmin/reservations/${encodeURIComponent(bookingId)}/cancel`
        : `/api/HubAdmin/reservations/${encodeURIComponent(bookingId)}/cancel`;
      await apiRequest(path, { method: 'PATCH' });
      rememberCancelledBooking(bookingId);
      return true;
    }
    await delay(140);
    const db = loadDb();
    const targetRecord = db.bookings.find(
      (booking) =>
        String(readBookingField(booking, 'bookingId', 'reservationId', 'id')) ===
        String(bookingId)
    );
    if (!targetRecord) throw new Error('Booking not found.');
    const target = normalizeBookingRecord(targetRecord, targetRecord.hubId);

    if (!['Confirmed', 'Pending'].includes(target.status)) {
      throw new Error('Only pending or confirmed reservations can be cancelled.');
    }
    if (!canCancelBooking(target)) {
      throw new Error('Reservations can only be cancelled at least 72 hours before they start.');
    }
    if (!target.clientEmail) {
      throw new Error('The client email is missing; the reservation cannot be cancelled.');
    }

    db.bookings = db.bookings.map((b) =>
      String(readBookingField(b, 'bookingId', 'reservationId', 'id')) ===
      String(bookingId)
        ? { ...b, status: 'Cancelled' }
        : b
    );
    saveDb(db);
    sendBookingCancellationNotice({
      email: target.clientEmail,
      bookingId: target.bookingId,
      roomName: target.roomName,
      date: target.date,
      startTime: target.startTime,
    });
    return db.bookings;
  },

  async updateAdministratorDetails(payload, existingAdmin = null) {
    if (!isHubAdminApiMode()) {
      throw new Error('Administrator profile updates require a backend Hub Admin session.');
    }
    const name = String(payload.name || '').trim();
    const phone = String(payload.phone || '').trim();
    const street = String(payload.address || '').trim();
    const city = String(payload.city || '').trim();

    if (isReadingSpaceApiMode()) {
      try {
        const body = {
          fullName: name,
          phone,
          address: street,
          city,
        };
        await apiRequest('/api/ReadingSpaceAdmin/administrator-details', {
          method: 'PUT',
          body,
        });
        updateStoredApiAccount({
          name,
          phone,
          address: street,
          city,
        });
        return body;
      } catch (err) {
        if (err?.status !== 403) throw err;
      }
    }

    const parts = name.split(/\s+/).filter(Boolean);
    const fname = parts[0] || name;
    const lname = parts.slice(1).join(' ');
    const storedAccount = getStoredApiAccount();
    const existing = existingAdmin || {};
    const email = existing.email || storedAccount?.email || '';
    const userName = existing.username || email;
    const body = {
      fname,
      lname,
      phoneNumber: phone,
      street,
      city,
      email,
      userName,
    };
    await apiRequest('/api/HubAdmin/administrator-details', {
      method: 'PUT',
      body,
    });
    updateStoredApiAccount({
      name,
      phone: body.phoneNumber,
      address: body.street,
      city: body.city,
    });
    return body;
  },

  async changeAdminPassword(payload) {
    if (!isHubAdminApiMode()) {
      throw new Error('Password changes require a backend Hub Admin session.');
    }
    const newPassword = payload.newPassword;
    const body = {
      currentPassword: payload.currentPassword,
      newPassword,
      confirmNewPassword: payload.confirmPassword || newPassword,
    };
    if (isReadingSpaceApiMode()) {
      try {
        await apiRequest('/api/ReadingSpaceAdmin/change-password', {
          method: 'PUT',
          body,
        });
        return true;
      } catch (err) {
        if (err?.status !== 403) throw err;
      }
    }
    await apiRequest('/api/HubAdmin/change-password', {
      method: 'PUT',
      body,
    });
    return true;
  },

  markAllNotificationsRead(hubId = 'hub-willow') {
    const db = loadDb();
    const isSeedHub = ['hub-willow', 'hub-riverside'].includes(hubId);
    db.notifications = (db.notifications || []).map((n) => {
      const match = n.hubId === hubId || (isSeedHub && !n.hubId);
      return match ? { ...n, read: true } : n;
    });
    saveDb(db);
    return db.notifications.filter(
      (n) => n.hubId === hubId || (isSeedHub && !n.hubId)
    );
  },
};
