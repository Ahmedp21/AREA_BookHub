import {
  AVAILABLE_EQUIPMENT,
  HOBBY_CATEGORIES,
  HOBBY_HUBS,
  HOBBY_LISTED_BOOKINGS,
  HOBBY_ROOMS,
  getSeedBookingDates,
} from '../data/hobbyData.js';
import { formatDateShort } from '../utils/clock.js';
import { getBookingCancellationMessage } from '../utils/bookingCancellation.js';
import { apiRequest, getApiToken } from './apiClient.js';
import {
  collectScheduledDateStrings,
  filterValidOpenIsoDates,
  getOpenDatesForListing,
  normalizeIsoDate,
  resolveListingIdForDate,
  toIsoDateString,
} from '../utils/hobbySchedule.js';
import { parseOpeningHoursRange, venueRegistry } from './venueRegistry.js';
import { normalizePaymentMethod } from '../utils/paymentMethods.js';

const HOBBY_BOOKINGS_KEY = 'area_hobby_bookings_erd_v1';
const HUB_ADMIN_DB_KEY = 'area_hub_admin_db_v1';

let apiCatalog = null;

function readHubAdminDbSafe() {
  try {
    const raw = localStorage.getItem(HUB_ADMIN_DB_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const delay = (ms = 140) => new Promise((resolve) => setTimeout(resolve, ms));

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatHourRange(startHour, durationHours) {
  const fmt = (h) => {
    const mod = h % 12 === 0 ? 12 : h % 12;
    const suffix = h >= 12 ? 'PM' : 'AM';
    return `${mod}:00 ${suffix}`;
  };
  return `${fmt(startHour)} – ${fmt(startHour + durationHours)}`;
}

function buildSeedBookingsForClient() {
  return [];
}

function readDb() {
  try {
    const raw = localStorage.getItem(HOBBY_BOOKINGS_KEY);
    if (!raw) return { byEmail: {} };
    const parsed = JSON.parse(raw);
    return {
      byEmail: parsed?.byEmail && typeof parsed.byEmail === 'object' ? parsed.byEmail : {},
    };
  } catch {
    return { byEmail: {} };
  }
}

function writeDb(db) {
  try {
    localStorage.setItem(HOBBY_BOOKINGS_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage failures
  }
}

function getAllActiveBookingsRaw(db) {
  const list = [];
  Object.values(db.byEmail || {}).forEach((arr) => {
    if (Array.isArray(arr)) list.push(...arr);
  });
  return list;
}

function ensureClientBookings(db, email) {
  const key = (email || '').toLowerCase();
  if (!key) return [];
  if (!db.byEmail[key]) {
    db.byEmail[key] = buildSeedBookingsForClient(key);
    writeDb(db);
  }
  return db.byEmail[key];
}

function hoursOverlap(startA, durA, startB, durB) {
  return startA < startB + durB && startB < startA + durA;
}

function readField(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

function normalized(value) {
  return String(value ?? '').trim().toLowerCase();
}

function slugify(value) {
  return normalized(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'category';
}

function toFiniteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function toPositiveInt(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

function parseTimeHourValue(value) {
  const match = String(value || '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour + minute / 60;
}

const DAY_INDEX = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

function parseClosedWeekdays(openingHours, fallback = []) {
  const text = String(openingHours || '').trim();
  if (!text) return fallback;
  if (/^daily\b/i.test(text)) return [];
  const match = text.match(
    /^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)\s*[-–]\s*(Sun|Mon|Tue|Wed|Thu|Fri|Sat)/i
  );
  if (!match) return fallback;
  const start = DAY_INDEX[match[1].slice(0, 3).toLowerCase()];
  const end = DAY_INDEX[match[2].slice(0, 3).toLowerCase()];
  if (start === undefined || end === undefined) return fallback;
  const closed = [];
  for (let day = 0; day < 7; day += 1) {
    const isOpen =
      start <= end
        ? day >= start && day <= end
        : day >= start || day <= end;
    if (!isOpen) closed.push(day);
  }
  return closed;
}

function categoryIconForName(name) {
  const value = normalized(name);
  if (value.includes('paint') || value.includes('art')) return 'Palette';
  if (value.includes('photo')) return 'Palette';
  if (value.includes('music')) return 'Sparkles';
  if (
    value.includes('pottery') ||
    value.includes('clay') ||
    value.includes('ceramic')
  ) {
    return 'Sparkles';
  }
  if (
    value.includes('knit') ||
    value.includes('textile') ||
    value.includes('handcraft') ||
    value.includes('craft') ||
    value.includes('sew')
  ) {
    return 'Scissors';
  }
  if (
    value.includes('writ') ||
    value.includes('callig') ||
    value.includes('read') ||
    value.includes('book')
  ) {
    return 'PenTool';
  }
  if (
    value.includes('game') ||
    value.includes('chess') ||
    value.includes('puzzle')
  ) {
    return 'Puzzle';
  }
  return 'Sparkles';
}

function buildApiCategories(rawCategories, rawHubs) {
  const names = [];
  const pushName = (value) => {
    const name = String(value ?? '').trim();
    if (name && !names.some((existing) => normalized(existing) === normalized(name))) {
      names.push(name);
    }
  };

  if (Array.isArray(rawCategories)) {
    rawCategories.forEach((item) => {
      const name =
        typeof item === 'string'
          ? item
          : readField(item, 'categoryName') ?? readField(item, 'name');
      pushName(name);
    });
  }

  if (Array.isArray(rawHubs)) {
    rawHubs.forEach((hub) => {
      const hubCategories = readField(hub, 'hobbyCategories');
      if (Array.isArray(hubCategories)) hubCategories.forEach(pushName);
    });
  }

  return names.map((name) => {
    const local = HOBBY_CATEGORIES.find(
      (category) => normalized(category.name) === normalized(name)
    );
    return {
      categoryId: local?.categoryId || `api-cat-${slugify(name)}`,
      name,
      description:
        local?.description ||
        `Explore ${name} classes, tools, and studio sessions at AREA Hobby Hubs.`,
      icon: local?.icon || categoryIconForName(name),
      attachedHubIds: local?.attachedHubIds || [],
    };
  });
}

function mapApiHubs(rawHubs, categories, localHubs) {
  const categoryIdByName = new Map(
    categories.map((category) => [normalized(category.name), category.categoryId])
  );

  return rawHubs.map((rawHub) => {
    const apiHubId = toPositiveInt(readField(rawHub, 'hubId'));
    if (!apiHubId) {
      throw new Error('The Hobby Hub endpoint returned a hub without a valid ID.');
    }
    const hubName =
      String(readField(rawHub, 'hubName') || '').trim() ||
      `Hobby Hub #${apiHubId}`;
    const rawLocations = readField(rawHub, 'locations');
    const locations = Array.isArray(rawLocations)
      ? rawLocations.map((location) => String(location || '').trim()).filter(Boolean)
      : [];
    const localHub = localHubs.find(
      (hub) => normalized(hub.hubName) === normalized(hubName)
    );
    const openingHours =
      String(readField(rawHub, 'openingHours') || '').trim() ||
      localHub?.openingHours ||
      '';
    const { startHour, endHour } = parseOpeningHoursRange(openingHours);
    const rawCategoryNames = readField(rawHub, 'hobbyCategories');
    const hobbyCategoryIds = (Array.isArray(rawCategoryNames) ? rawCategoryNames : [])
      .map((name) => categoryIdByName.get(normalized(name)))
      .filter(Boolean);
    const availableRoomsCount = toFiniteNumber(
      readField(rawHub, 'availableRoomsCount'),
      0
    );
    const availableEquipmentCount = toFiniteNumber(
      readField(rawHub, 'availableEquipmentCount'),
      0
    );

    return {
      apiHubId,
      hubId: String(apiHubId),
      hubName,
      phone: String(readField(rawHub, 'phone') || localHub?.phone || ''),
      openingHours,
      location: locations.join(', ') || localHub?.location || '',
      locations: locations.length
        ? locations
        : localHub?.locations || [localHub?.location].filter(Boolean),
      hubType: localHub?.hubType || 'Hobby Hub',
      summary:
        localHub?.summary ||
        `Creative studio space with ${availableRoomsCount} available room(s) and ${availableEquipmentCount} equipment kit(s).`,
      startHour,
      endHour,
      closedWeekdays: parseClosedWeekdays(
        openingHours,
        localHub?.closedWeekdays || []
      ),
      hobbyCategoryIds,
      availableRoomsCount,
      availableEquipmentCount,
    };
  });
}

function mapApiRooms(rawRooms, hub, localSnapshot) {
  if (!Array.isArray(rawRooms)) {
    throw new Error('The Hobby Hub rooms endpoint returned an invalid response.');
  }

  const localRoomNameById = new Map(
    localSnapshot.rooms.map((room) => [room.roomId, room.name])
  );
  const findLocalListing = (roomName) => {
    const byHubAndName = localSnapshot.listedBookings.find(
      (listing) =>
        normalized(localRoomNameById.get(listing.roomId)) === normalized(roomName) &&
        normalized(listing.hubName) === normalized(hub.hubName)
    );
    return (
      byHubAndName ||
      localSnapshot.listedBookings.find(
        (listing) =>
          normalized(localRoomNameById.get(listing.roomId)) === normalized(roomName)
      ) ||
      null
    );
  };

  const rooms = [];
  const listingsByRoom = new Map();
  const todayIso = toIsoDateString(new Date());

  rawRooms.forEach((rawRoom) => {
    const listingId = toPositiveInt(readField(rawRoom, 'listingId'));
    if (!listingId) {
      throw new Error(
        'The Hobby Hub rooms endpoint returned a room without a valid listing ID.'
      );
    }
    const roomName =
      String(readField(rawRoom, 'roomName') || '').trim() ||
      `Studio Room #${listingId}`;
    const capacity = toFiniteNumber(readField(rawRoom, 'capacity'), 0);
    const pricePerHour = toFiniteNumber(readField(rawRoom, 'pricePerHour'), 0);
    const availablePlaces = toFiniteNumber(
      readField(rawRoom, 'availablePlaces'),
      0
    );
    const rawDate = normalizeIsoDate(
      readField(rawRoom, 'date') ??
        readField(rawRoom, 'listingDate') ??
        readField(rawRoom, 'scheduledDate')
    );
    const extraDates = [
      ...(Array.isArray(readField(rawRoom, 'scheduledDates'))
        ? readField(rawRoom, 'scheduledDates')
        : []),
      ...(Array.isArray(readField(rawRoom, 'availableDates'))
        ? readField(rawRoom, 'availableDates')
        : []),
    ]
      .map(normalizeIsoDate)
      .filter(Boolean);
    const hasRowSchedule = rawDate !== '' || extraDates.length > 0;
    const rowDates = Array.from(
      new Set([rawDate, ...extraDates].filter(Boolean))
    );

    const roomKey = normalized(roomName) || String(listingId);
    const existing = listingsByRoom.get(roomKey);
    if (!existing) {
      const localListing = findLocalListing(roomName);
      const listingIdByDate = {};
      rowDates.forEach((iso) => {
        listingIdByDate[iso] = String(listingId);
      });
      listingsByRoom.set(roomKey, {
        listingId: String(listingId),
        roomId: String(listingId),
        hubId: hub.hubId,
        roomName,
        capacity,
        pricePerHour,
        availablePlaces,
        localListing,
        hasScheduleMetadata: hasRowSchedule,
        scheduledDates: [...rowDates],
        listingIdByDate,
        allListingIds: [String(listingId)],
      });
      return;
    }

    existing.capacity = Math.max(existing.capacity, capacity);
    existing.availablePlaces = Math.max(existing.availablePlaces, availablePlaces);
    if (pricePerHour > 0) existing.pricePerHour = pricePerHour;
    if (hasRowSchedule) existing.hasScheduleMetadata = true;
    if (!existing.allListingIds.includes(String(listingId))) {
      existing.allListingIds.push(String(listingId));
    }
    rowDates.forEach((iso) => {
      if (!existing.scheduledDates.includes(iso)) {
        existing.scheduledDates.push(iso);
      }
      if (!existing.listingIdByDate[iso]) {
        existing.listingIdByDate[iso] = String(listingId);
      }
    });
  });

  const listings = [];
  listingsByRoom.forEach((entry) => {
    const sortedDates = entry.scheduledDates.slice().sort();
    const firstUpcomingDate =
      sortedDates.find((iso) => iso >= todayIso) || sortedDates[0] || '';
    const primaryId =
      (firstUpcomingDate && entry.listingIdByDate[firstUpcomingDate]) ||
      entry.listingId;

    rooms.push({
      roomId: entry.roomId,
      listingId: primaryId,
      hubId: hub.hubId,
      name: entry.roomName,
      capacity: entry.capacity,
      pricePerHour: entry.pricePerHour,
      availablePlaces: entry.availablePlaces,
      hubName: hub.hubName,
    });

    listings.push({
      listingId: primaryId,
      hubId: hub.hubId,
      roomId: entry.roomId,
      source: 'api',
      hasScheduleMetadata: entry.hasScheduleMetadata,
      type: entry.localListing?.type || 'Studio Room',
      availablePlaces: entry.availablePlaces,
      pricePerHour: entry.pricePerHour,
      description:
        entry.localListing?.description ||
        `Bookable studio room (${entry.roomName}) at ${hub.hubName}.`,
      hobbyCategoryIds: entry.localListing?.hobbyCategoryIds?.length
        ? entry.localListing.hobbyCategoryIds
        : hub.hobbyCategoryIds,
      roomName: entry.roomName,
      roomCapacity: entry.capacity,
      hubName: hub.hubName,
      hubLocation: hub.location,
      hubPhone: hub.phone,
      openingHours: hub.openingHours,
      date: firstUpcomingDate || undefined,
      scheduledDates: sortedDates,
      listingIdByDate: entry.listingIdByDate,
      allListingIds: entry.allListingIds,
    });
  });

  return { rooms, listings };
}

function mapApiEquipment(rawEquipments, hub) {
  if (!Array.isArray(rawEquipments)) {
    throw new Error('The Hobby Hub equipment endpoint returned an invalid response.');
  }

  return rawEquipments
    .map((rawEquipment) => {
      const availableEquipmentId = toPositiveInt(
        readField(rawEquipment, 'availableEquipmentId')
      );
      if (!availableEquipmentId) return null;
      const name =
        String(
          readField(rawEquipment, 'equipmentName') ||
            readField(rawEquipment, 'name') ||
            ''
        ).trim() || `Equipment #${availableEquipmentId}`;
      const quantity = Math.max(
        0,
        toFiniteNumber(readField(rawEquipment, 'quantity'), 0)
      );
      const pricePerHour = toFiniteNumber(
        readField(rawEquipment, 'pricePerHour'),
        0
      );
      return {
        availableEquipmentId,
        equipmentId: String(
          readField(rawEquipment, 'equipmentId') ?? availableEquipmentId
        ),
        hubId: hub.hubId,
        name,
        quantity,
        pricePerHour,
      };
    })
    .filter(Boolean);
}

function getLocalHubs() {
  return venueRegistry.mergeHubs(HOBBY_HUBS);
}

function getLocalRooms(hubs = getLocalHubs()) {
  const adminDb = readHubAdminDbSafe();
  const map = new Map(HOBBY_ROOMS.map((room) => [room.roomId, room]));
  const activeHubIds = new Set(hubs.map((hub) => hub.hubId));
  (adminDb?.rooms || []).forEach((room) => {
    if (activeHubIds.has(room.hubId)) {
      map.set(room.roomId, { ...(map.get(room.roomId) || {}), ...room });
    }
  });
  return Array.from(map.values());
}

function getLocalListedBookings(hubs = getLocalHubs(), rooms = getLocalRooms(hubs)) {
  const adminDb = readHubAdminDbSafe();
  const map = new Map(
    HOBBY_LISTED_BOOKINGS.map((listing) => [listing.listingId, listing])
  );
  const activeHubIds = new Set(hubs.map((hub) => hub.hubId));
  (adminDb?.listedBookings || []).forEach((listing) => {
    if (activeHubIds.has(listing.hubId) && listing.status !== 'Closed') {
      const previous = map.get(listing.listingId) || {};
      map.set(listing.listingId, {
        ...previous,
        ...listing,
        pricePerHour: Number(
          listing.pricePerHour ?? listing.price ?? previous.pricePerHour ?? 14
        ),
        description:
          listing.description ||
          previous.description ||
          `Bookable studio session (${listing.type || 'Studio Bench'}).`,
        hobbyCategoryIds:
          listing.hobbyCategoryIds ||
          previous.hobbyCategoryIds ||
          ['hc-watercolor', 'hc-writing'],
      });
    }
  });

  return Array.from(map.values()).map((listing) => {
    const hub = hubs.find((item) => item.hubId === listing.hubId);
    const room = rooms.find((item) => item.roomId === listing.roomId);
    return {
      ...listing,
      hubName: hub?.hubName || '',
      hubLocation: hub?.location || '',
      hubPhone: hub?.phone || '',
      openingHours: hub?.openingHours || '',
      roomName: room?.name || '',
      roomCapacity: room?.capacity ?? listing.availablePlaces,
    };
  });
}

function getLocalEquipmentForHub(hubId) {
  const adminDb = readHubAdminDbSafe();
  const map = new Map(
    AVAILABLE_EQUIPMENT.filter((equipment) => equipment.hubId === hubId).map(
      (equipment) => [equipment.availableEquipmentId, equipment]
    )
  );
  (adminDb?.availableEquipment || []).forEach((equipment) => {
    if (equipment.hubId === hubId) {
      map.set(equipment.availableEquipmentId, {
        ...(map.get(equipment.availableEquipmentId) || {}),
        ...equipment,
      });
    }
  });
  return Array.from(map.values());
}

function buildLocalCatalog() {
  const hubs = getLocalHubs();
  const rooms = getLocalRooms(hubs);
  const listedBookings = getLocalListedBookings(hubs, rooms);
  return {
    categories: HOBBY_CATEGORIES,
    hubs,
    rooms,
    listedBookings,
  };
}

function getActiveCatalog() {
  return apiCatalog || buildLocalCatalog();
}

async function computeLocalAvailabilitySnapshot({
  listingId,
  date: dateStr,
  startHour = 10,
  durationHours = 2,
}) {
  await delay(80);
  const db = readDb();

  const listing = hobbyService
    .getListedBookings()
    .find((item) => String(item.listingId) === String(listingId));
  if (!listing) {
    throw new Error('Listed booking not found.');
  }

  const allBookings = getAllActiveBookingsRaw(db);
  const hub = hobbyService
    .getHubs()
    .find((item) => String(item.hubId) === String(listing.hubId));
  const scheduledDates = collectScheduledDateStrings(listing);
  const isUnscheduledDate =
    scheduledDates.size > 0 && !scheduledDates.has(String(dateStr).slice(0, 10));
  const conflictingForListing = allBookings.filter(
    (booking) =>
      String(booking.listingId) === String(listingId) &&
      booking.date === dateStr &&
      hoursOverlap(booking.startHour, booking.durationHours, startHour, durationHours)
  );

  // Hobby rooms are reserved as a whole, so any overlapping reservation
  // makes the entire target time window unavailable.
  const remainingPlaces = isUnscheduledDate
    ? 0
    : conflictingForListing.length > 0
      ? 0
      : listing.availablePlaces;

  // Compute per-hour reserved hours across the hub's operating hours
  const slotHours = [];
  const fullHours = [];
  if (hub) {
    for (let hour = hub.startHour; hour < hub.endHour; hour += 1) {
      slotHours.push(hour);
      const hasBooking = allBookings.some(
        (booking) =>
          String(booking.listingId) === String(listingId) &&
          booking.date === dateStr &&
          hour >= booking.startHour &&
          hour < booking.startHour + booking.durationHours
      );
      if (hasBooking) {
        fullHours.push(hour);
      }
    }
  }

  const hubEquipment = hobbyService.getEquipmentForHub(listing.hubId).map((equipment) => {
    const usedQty = allBookings
      .filter(
        (booking) =>
          String(booking.hubId) === String(listing.hubId) &&
          booking.date === dateStr &&
          hoursOverlap(
            booking.startHour,
            booking.durationHours,
            startHour,
            durationHours
          )
      )
      .reduce((sum, booking) => {
        const match = (booking.equipmentBookings || []).find(
          (item) =>
            String(item.availableEquipmentId) ===
            String(equipment.availableEquipmentId)
        );
        return sum + Number(match?.bookedQuantity || 0);
      }, 0);
    return {
      ...equipment,
      remainingQuantity: Math.max(0, equipment.quantity - usedQty),
    };
  });

  return {
    listingId,
    availablePlacesTotal: listing.availablePlaces,
    remainingPlaces,
    slotHours,
    fullHours,
    equipment: hubEquipment,
    isClosed: isUnscheduledDate,
  };
}

async function fetchApiRoomSlotPayload(listingId, dateStr) {
  const id = toPositiveInt(listingId);
  if (!id) {
    throw new Error('The selected room listing does not have a valid backend ID.');
  }
  const isoDate = String(dateStr || '').slice(0, 10);
  const query = new URLSearchParams({
    listingId: String(id),
    date: isoDate,
  }).toString();

  let response;
  try {
    response = await apiRequest('/api/HobbyHub/rooms/available-slots', {
      method: 'POST',
      auth: false,
      body: {
        listingId: id,
        date: isoDate,
      },
    });
  } catch (error) {
    if (error?.status !== 405 && error?.status !== 415) throw error;
    response = await apiRequest(`/api/HobbyHub/rooms/available-slots?${query}`, {
      method: 'GET',
      auth: false,
    });
  }

  if (!response || typeof response !== 'object' || Array.isArray(response)) {
    throw new Error('The availability endpoint returned an invalid response.');
  }
  const rawSlots = readField(response, 'slots');
  if (!Array.isArray(rawSlots)) {
    throw new Error('The availability endpoint returned an invalid slots list.');
  }

  const returnedDate = normalizeIsoDate(
    readField(response, 'date') ??
      readField(response, 'listingDate') ??
      readField(response, 'scheduledDate')
  );
  const listedDates = Array.from(
    new Set(
      [
        ...(Array.isArray(readField(response, 'dates'))
          ? readField(response, 'dates')
          : []),
        ...(Array.isArray(readField(response, 'availableDates'))
          ? readField(response, 'availableDates')
          : []),
        ...(Array.isArray(readField(response, 'scheduledDates'))
          ? readField(response, 'scheduledDates')
          : []),
      ]
        .map(normalizeIsoDate)
        .filter(Boolean)
    )
  );

  return { rawSlots, returnedDate, listedDates };
}

async function fetchApiAvailabilitySnapshot({
  listingId,
  date: dateStr,
  startHour = 10,
  durationHours = 2,
}) {
  const listing = hobbyService
    .getListedBookings()
    .find((item) => String(item.listingId) === String(listingId));
  const resolvedListingId = resolveListingIdForDate(listing, dateStr) ?? listingId;
  const isoDate = normalizeIsoDate(dateStr);
  const { rawSlots, returnedDate, listedDates } = await fetchApiRoomSlotPayload(
    resolvedListingId,
    dateStr
  );
  const isUnlistedDate =
    (listedDates.length > 0 && isoDate && !listedDates.includes(isoDate)) ||
    (Boolean(returnedDate) && Boolean(isoDate) && returnedDate !== isoDate);
  const totalPlaces = toFiniteNumber(
    listing?.roomCapacity ?? listing?.availablePlaces,
    toFiniteNumber(listing?.availablePlaces, 0)
  );

  const fullHourSet = new Set();
  const slotHourSet = new Set();
  const slots = [];
  rawSlots.forEach((rawSlot) => {
    const start = parseTimeHourValue(readField(rawSlot, 'startTime'));
    if (start === null) return;
    const parsedEnd = parseTimeHourValue(readField(rawSlot, 'endTime'));
    const end = parsedEnd !== null && parsedEnd > start ? parsedEnd : start + 1;
    const availablePlaces = Math.max(
      0,
      toFiniteNumber(readField(rawSlot, 'availablePlaces'), 0)
    );
    slots.push({ start, end, availablePlaces });
    for (let hour = Math.floor(start); hour < Math.ceil(end); hour += 1) {
      slotHourSet.add(hour);
    }
    // A hobby room is reserved as a whole: any existing reservation for the
    // slot (or zero remaining capacity) hashes the slot out.
    const reserved =
      availablePlaces <= 0 ||
      (totalPlaces > 0 && availablePlaces < totalPlaces);
    if (reserved) {
      for (let hour = Math.floor(start); hour < Math.ceil(end); hour += 1) {
        fullHourSet.add(hour);
      }
    }
  });

  const requestedStart = Number(startHour);
  const requestedDuration = Math.max(1, Number(durationHours) || 1);
  const requestedEnd = requestedStart + requestedDuration;
  const overlappingSlots = slots.filter(
    (slot) => slot.start < requestedEnd && slot.end > requestedStart
  );
  const remainingPlaces = isUnlistedDate
    ? 0
    : overlappingSlots.length > 0
      ? Math.min(...overlappingSlots.map((slot) => slot.availablePlaces))
      : 0;

  const hubEquipment = hobbyService
    .getEquipmentForHub(listing?.hubId)
    .map((equipment) => ({
      ...equipment,
      remainingQuantity: Math.max(
        0,
        toFiniteNumber(equipment.quantity, 0)
      ),
    }));

  return {
    listingId: String(listingId),
    availablePlacesTotal: totalPlaces,
    remainingPlaces,
    slotHours: Array.from(slotHourSet).sort((a, b) => a - b),
    fullHours: Array.from(fullHourSet).sort((a, b) => a - b),
    equipment: hubEquipment,
    isClosed: isUnlistedDate || slots.length === 0,
  };
}

async function createLocalHobbyBooking(
  email,
  {
    listingId,
    date: dateStr,
    startHour,
    durationHours,
    bookedPlaces = 1,
    equipmentSelections = [],
    paymentMethod,
  }
) {
  await delay(180);
  if (!email) throw new Error('Sign in required to create a Hobby Booking.');

  const listing = hobbyService
    .getListedBookings()
    .find((item) => String(item.listingId) === String(listingId));
  if (!listing) throw new Error('Selected booking listing does not exist.');
  const hub = hobbyService
    .getHubs()
    .find((item) => String(item.hubId) === String(listing.hubId));
  const room = hobbyService
    .getRooms()
    .find((item) => String(item.roomId) === String(listing.roomId));

  const db = readDb();
  const allBookings = getAllActiveBookingsRaw(db);

  const overlapBookings = allBookings.filter(
    (booking) =>
      booking.date === dateStr &&
      hoursOverlap(booking.startHour, booking.durationHours, startHour, durationHours)
  );

  const roomCapacity = Math.max(
    1,
    Number(room?.capacity ?? listing.roomCapacity ?? listing.availablePlaces ?? bookedPlaces) || 1
  );
  const hasRoomConflict = overlapBookings.some(
    (booking) => String(booking.listingId) === String(listingId)
  );
  if (hasRoomConflict) {
    throw new Error(
      'This room is already reserved for the selected time. Please choose another slot.'
    );
  }

  const validatedEquip = [];
  for (const selection of equipmentSelections) {
    const qty = Number(selection.bookedQuantity || 0);
    if (qty <= 0) continue;
    const availableEquipment = hobbyService
      .getEquipmentForHub(listing.hubId)
      .find(
        (equipment) =>
          String(equipment.availableEquipmentId) ===
          String(selection.availableEquipmentId)
      );
    if (!availableEquipment) {
      throw new Error('Invalid equipment item selected for this Hub.');
    }

    const usedEquipQty = overlapBookings
      .filter((booking) => String(booking.hubId) === String(listing.hubId))
      .reduce((sum, booking) => {
        const item = (booking.equipmentBookings || []).find(
          (entry) =>
            String(entry.availableEquipmentId) ===
            String(availableEquipment.availableEquipmentId)
        );
        return sum + Number(item?.bookedQuantity || 0);
      }, 0);

    const remainingEq = Math.max(0, availableEquipment.quantity - usedEquipQty);
    if (qty > remainingEq) {
      throw new Error(
        `Only ${remainingEq} unit(s) of "${availableEquipment.name}" left for that slot.`
      );
    }

    validatedEquip.push({
      availableEquipmentId: availableEquipment.availableEquipmentId,
      equipmentId: availableEquipment.equipmentId,
      name: availableEquipment.name,
      bookedQuantity: qty,
      pricePerHour: availableEquipment.pricePerHour,
    });
  }

  const roomPrice = Number(room?.pricePerHour ?? listing.pricePerHour ?? 14);
  const equipHourly = validatedEquip.reduce(
    (sum, item) => sum + item.pricePerHour * item.bookedQuantity,
    0
  );
  const totalPrice = Number(
    ((roomPrice + equipHourly) * durationHours).toFixed(2)
  );

  const record = {
    bookingId: `HB-${Math.floor(1000 + Math.random() * 9000)}`,
    bookingSubtype: 'Hobby_Booking',
    status: 'Confirmed',
    clientEmail: email.toLowerCase(),
    listingId: listing.listingId,
    listingType: listing.type,
    hubId: hub?.hubId || listing.hubId,
    hubName: hub?.hubName || listing.hubName || '',
    hubLocation: hub?.location || listing.hubLocation || '',
    roomId: room?.roomId || listing.roomId,
    roomName: room?.name || listing.roomName || '',
    date: dateStr,
    dateLabel: formatDateShort(dateStr),
    startTime: `${pad2(startHour)}:00`,
    endTime: `${pad2(startHour + durationHours)}:00`,
    startHour,
    durationHours,
    bookedPlaces: roomCapacity,
    roomCapacity,
    roomPricePerHour: roomPrice,
    totalPrice,
    paymentMethod: normalizePaymentMethod(paymentMethod),
    transactionRecorded: false,
    orderId: '',
    equipmentBookings: validatedEquip,
  };

  const userList = ensureClientBookings(db, email);
  db.byEmail[email.toLowerCase()] = [record, ...userList];
  writeDb(db);
  return record;
}

async function createApiHobbyBooking(
  email,
  {
    listingId,
    date: dateStr,
    startHour,
    durationHours,
    bookedPlaces = 1,
    equipmentSelections = [],
    paymentMethod,
  },
  { listing, hub, room }
) {
  const effectiveListingId = resolveListingIdForDate(listing, dateStr) ?? listingId;
  const apiListingId = toPositiveInt(effectiveListingId);
  const apiHubId = toPositiveInt(hub?.apiHubId ?? hub?.hubId ?? listing?.hubId);
  if (!apiListingId || !apiHubId) {
    throw new Error('The selected room listing does not have valid backend identifiers.');
  }

  const normalizedStartHour = Number(startHour);
  const normalizedDuration = Math.max(1, Number(durationHours) || 1);
  // Reserving a Hobby Room reserves the whole room, so occupancy is recorded
  // against the full room capacity.
  const roomCapacity = Math.max(
    1,
    Number(
      room?.capacity ??
        listing?.roomCapacity ??
        listing?.availablePlaces ??
        bookedPlaces
    ) || 1
  );
  const normalizedPlaces = roomCapacity;
  const bookingDate = String(dateStr || '').slice(0, 10);

  const equipmentBookings = [];
  const equipments = [];
  for (const selection of equipmentSelections) {
    const quantity = Number(selection.bookedQuantity || 0);
    if (quantity <= 0) continue;
    const availableEquipmentId = toPositiveInt(selection.availableEquipmentId);
    if (!availableEquipmentId) {
      throw new Error('Selected equipment does not have a valid backend ID.');
    }
    const catalogItem = hobbyService
      .getEquipmentForHub(listing.hubId)
      .find(
        (item) =>
          String(item.availableEquipmentId) === String(availableEquipmentId)
      );
    const pricePerHour = toFiniteNumber(
      selection.pricePerHour ?? catalogItem?.pricePerHour,
      0
    );
    const equipmentName =
      selection.name ||
      catalogItem?.name ||
      `Equipment #${availableEquipmentId}`;
    equipments.push({
      availableEquipmentId,
      equipmentName,
      quantity,
      pricePerHour,
    });
    equipmentBookings.push({
      availableEquipmentId: String(availableEquipmentId),
      equipmentId: selection.equipmentId ?? catalogItem?.equipmentId ?? '',
      name: equipmentName,
      bookedQuantity: quantity,
      pricePerHour,
    });
  }

  const normalizedPaymentMethod = normalizePaymentMethod(paymentMethod);
  let response;
  try {
    response = await apiRequest('/api/HobbyHub/rooms/reserve', {
      method: 'POST',
      auth: true,
      body: {
        hubId: apiHubId,
        listingId: apiListingId,
        date: bookingDate,
        startTime: `${pad2(normalizedStartHour)}:00:00`,
        endTime: `${pad2(normalizedStartHour + normalizedDuration)}:00:00`,
        bookedPlaces: normalizedPlaces,
        equipments,
        paymentMethod: normalizedPaymentMethod,
      },
    });
  } catch (error) {
    if (error?.status === 403) {
      const clientError = new Error(
        'A Client account is required to reserve a Hobby Room.'
      );
      clientError.status = error.status;
      clientError.payload = error.payload;
      throw clientError;
    }
    throw error;
  }

  const rawBookingId = readField(response, 'bookingId');
  if (rawBookingId === undefined || rawBookingId === null || rawBookingId === '') {
    throw new Error('The reservation endpoint did not return a booking ID.');
  }

  const rawOrderId = readField(response, 'orderId');
  const orderId =
    rawOrderId !== undefined && rawOrderId !== null && String(rawOrderId).trim() !== ''
      ? String(rawOrderId)
      : '';
  const responsePaymentMethod = String(
    readField(response, 'paymentMethod') || normalizedPaymentMethod
  );

  const roomPrice = Number(room?.pricePerHour ?? listing.pricePerHour ?? 0);
  const equipHourly = equipments.reduce(
    (sum, item) => sum + item.pricePerHour * item.quantity,
    0
  );
  const totalPrice = Number(
    ((roomPrice + equipHourly) * normalizedDuration).toFixed(2)
  );

  return {
    bookingId: String(rawBookingId),
    orderId,
    paymentMethod: responsePaymentMethod,
    transactionRecorded: Boolean(orderId),
    bookingSubtype: 'Hobby_Booking',
    status: 'Confirmed',
    clientEmail: email.toLowerCase(),
    listingId: listing.listingId,
    listingType: listing.type,
    hubId: hub.hubId,
    hubName: hub.hubName || listing.hubName || '',
    hubLocation: hub.location || listing.hubLocation || '',
    roomId: room?.roomId || listing.roomId,
    roomName: room?.name || listing.roomName || '',
    date: bookingDate,
    dateLabel: formatDateShort(bookingDate),
    startTime: `${pad2(normalizedStartHour)}:00`,
    endTime: `${pad2(normalizedStartHour + normalizedDuration)}:00`,
    startHour: normalizedStartHour,
    durationHours: normalizedDuration,
    bookedPlaces: normalizedPlaces,
    roomCapacity,
    roomPricePerHour: roomPrice,
    totalPrice,
    equipmentBookings,
  };
}

export const hobbyService = {
  getCategories() {
    return getActiveCatalog().categories;
  },

  getHubs() {
    return getActiveCatalog().hubs;
  },

  getRooms() {
    return getActiveCatalog().rooms;
  },

  getListedBookings() {
    return getActiveCatalog().listedBookings;
  },

  getCatalogSnapshot() {
    const catalog = getActiveCatalog();
    return {
      categories: catalog.categories,
      hubs: catalog.hubs,
      rooms: catalog.rooms,
      listedBookings: catalog.listedBookings,
    };
  },

  /**
   * Loads the client Hobby Hub catalog from the backend. Falls back to the
   * local/mock catalog only when the backend is unreachable; HTTP errors surface.
   */
  async loadCatalog() {
    try {
      const page = await apiRequest('/api/HobbyHub', { auth: false });
      if (
        !page ||
        typeof page !== 'object' ||
        Array.isArray(page) ||
        !Array.isArray(readField(page, 'hubs'))
      ) {
        throw new Error('The Hobby Hub endpoint returned an invalid response.');
      }

      const rawHubs = readField(page, 'hubs');
      const categories = buildApiCategories(readField(page, 'categories'), rawHubs);
      const localSnapshot = buildLocalCatalog();
      const hubs = mapApiHubs(rawHubs, categories, localSnapshot.hubs);

      const hubResponses = await Promise.all(
        hubs.map(async (hub) => {
          const [roomsResponse, equipmentResponse] = await Promise.all([
            apiRequest(
              `/api/HobbyHub/${encodeURIComponent(hub.apiHubId)}/rooms`,
              { auth: false }
            ),
            apiRequest(
              `/api/HobbyHub/${encodeURIComponent(hub.apiHubId)}/equipments`,
              { auth: false }
            ),
          ]);
          return { hub, roomsResponse, equipmentResponse };
        })
      );

      const rooms = [];
      const listedBookings = [];
      const equipment = [];
      hubResponses.forEach(({ hub, roomsResponse, equipmentResponse }) => {
        const mapped = mapApiRooms(roomsResponse, hub, localSnapshot);
        rooms.push(...mapped.rooms);
        listedBookings.push(...mapped.listings);
        equipment.push(...mapApiEquipment(equipmentResponse, hub));
      });

      apiCatalog = {
        categories,
        hubs,
        rooms,
        listedBookings,
        equipment,
        statistics: readField(page, 'statistics') || null,
      };
      return apiCatalog;
    } catch (error) {
      if (error?.isNetworkError) {
        apiCatalog = null;
        return buildLocalCatalog();
      }
      throw error;
    }
  },

  getEquipmentForHub(hubId) {
    if (apiCatalog) {
      return (apiCatalog.equipment || []).filter(
        (equipment) => String(equipment.hubId) === String(hubId)
      );
    }
    return getLocalEquipmentForHub(hubId);
  },

  /**
   * Returns the upcoming dates that are actually scheduled/available for a
   * room listing. Scheduled dates come from the listing itself (or a hub
   * admin schedule cached in this browser); when the backend does not expose
   * them, each open day is checked against the availability endpoint.
   */
  async getListingAvailableDates(listingId, { days = 30 } = {}) {
    const catalog = getActiveCatalog();
    const listing = catalog.listedBookings.find(
      (item) => String(item.listingId) === String(listingId)
    );
    if (!listing) return [];
    const hub = catalog.hubs.find(
      (item) => String(item.hubId) === String(listing.hubId)
    );

    const candidateDays = getOpenDatesForListing(listing, hub, { days });
    const explicitDates = collectScheduledDateStrings(listing);
    if (
      !apiCatalog ||
      listing.hasScheduleMetadata ||
      explicitDates.size > 0 ||
      candidateDays.length === 0
    ) {
      return candidateDays;
    }

    // Query POST /api/HobbyHub/rooms/available-slots using the room's listing IDs
    // across candidate days. The backend filters by Booking_Listed.Date and throws
    // an HTTP error for unlisted dates, so only 200 responses with slots count as open.
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayIso = toIsoDateString(today);
    const listingIds =
      Array.isArray(listing.allListingIds) && listing.allListingIds.length > 0
        ? listing.allListingIds
        : [listing.listingId];

    const discoveredDates = new Set();
    const discoveredListingIdByDate = { ...(listing.listingIdByDate || {}) };
    let sawAuthoritativeHubDate = false;
    let sawAnyServerResponse = false;
    let sawNetworkError = false;

    const recordPayloadForDate = (id, queriedIso, { rawSlots, returnedDate, listedDates }) => {
      if (listedDates.length > 0) {
        sawAuthoritativeHubDate = true;
        listedDates.forEach((entryIso) => {
          discoveredDates.add(entryIso);
          if (!discoveredListingIdByDate[entryIso]) {
            discoveredListingIdByDate[entryIso] = String(id);
          }
        });
        return;
      }
      if (returnedDate && returnedDate !== queriedIso) {
        sawAuthoritativeHubDate = true;
        discoveredDates.add(returnedDate);
        if (!discoveredListingIdByDate[returnedDate]) {
          discoveredListingIdByDate[returnedDate] = String(id);
        }
        return;
      }
      if (rawSlots.length > 0) {
        const effectiveIso = returnedDate || queriedIso;
        discoveredDates.add(effectiveIso);
        if (!discoveredListingIdByDate[effectiveIso]) {
          discoveredListingIdByDate[effectiveIso] = String(id);
        }
      }
    };

    await Promise.all(
      listingIds.map(async (id) => {
        try {
          const payload = await fetchApiRoomSlotPayload(id, todayIso);
          sawAnyServerResponse = true;
          recordPayloadForDate(id, todayIso, payload);
        } catch (error) {
          if (error?.isNetworkError) {
            sawNetworkError = true;
          } else {
            sawAnyServerResponse = true;
          }
        }
      })
    );

    const finalizeDiscovered = () => {
      const validDates = filterValidOpenIsoDates(
        discoveredDates,
        [],
        todayIso
      );
      listing.scheduledDates = validDates;
      listing.listingIdByDate = discoveredListingIdByDate;
      listing.hasScheduleMetadata = true;
      return validDates.map((iso) => new Date(`${iso}T00:00:00`));
    };

    if (sawAuthoritativeHubDate) {
      return finalizeDiscovered();
    }

    // A physical room can own several Booking_Listed rows (one row per date),
    // each carrying its own listing_id, and the /rooms endpoint does not expose
    // the row Date. So the date -> listing_id map only becomes known as we probe.
    // Try every listing id of the room for each candidate day; the correct id is
    // recorded from whichever probe answers with slots.
    const probeTargets = candidateDays.flatMap((day) => {
      const iso = toIsoDateString(day);
      if (iso === todayIso) return [];
      return listingIds.map((id) => ({ iso, id }));
    });

    await Promise.all(
      probeTargets.map(async ({ iso, id }) => {
        try {
          const payload = await fetchApiRoomSlotPayload(id, iso);
          sawAnyServerResponse = true;
          recordPayloadForDate(id, iso, payload);
        } catch (error) {
          if (error?.isNetworkError) {
            sawNetworkError = true;
          } else {
            // HTTP 404/500 ("Listing not found.") means this date is not listed in Booking_Listed.
            sawAnyServerResponse = true;
          }
        }
      })
    );

    if (sawNetworkError && !sawAnyServerResponse) {
      return candidateDays;
    }

    return finalizeDiscovered();
  },

  /**
   * Computes remaining places for a Listed_Booking on `dateStr` & time window,
   * plus remaining quantity for each Available_Equipment in that Hub.
   */
  async getAvailabilitySnapshot(options) {
    const { listingId } = options;
    const activeListing = getActiveCatalog().listedBookings.find(
      (listing) => String(listing.listingId) === String(listingId)
    );

    if (apiCatalog && activeListing) {
      try {
        return await fetchApiAvailabilitySnapshot(options);
      } catch (error) {
        if (!error?.isNetworkError) throw error;
      }
    }

    return computeLocalAvailabilitySnapshot(options);
  },

  async getUserHobbyBookings(email) {
    await delay(100);
    if (!email) return [];
    const db = readDb();
    return [...ensureClientBookings(db, email)];
  },

  /**
   * Creates an ERD Hobby_Booking deducting Available_Places and Available_Equipment
   * across overlapping slots.
   */
  async createHobbyBooking(email, payload) {
    const { listingId } = payload;
    const listing = this.getListedBookings().find(
      (item) => String(item.listingId) === String(listingId)
    );
    const hub = listing
      ? this.getHubs().find(
          (item) => String(item.hubId) === String(listing.hubId)
        )
      : null;
    const room = listing
      ? this.getRooms().find(
          (item) => String(item.roomId) === String(listing.roomId)
        )
      : null;

    if (apiCatalog && listing && getApiToken()) {
      try {
        return await createApiHobbyBooking(email, payload, {
          listing,
          hub,
          room,
        });
      } catch (error) {
        if (!error?.isNetworkError) throw error;
      }
    }

    return createLocalHobbyBooking(email, payload);
  },

  /**
   * Cancelling a Booking deletes it completely (no status column added to Booking)
   * so Listed_Booking.Available_Places and Available_Equipment quantities are automatically restored.
   */
  async deleteHobbyBooking(email, bookingId) {
    await delay(140);
    if (!email) return [];
    const db = readDb();
    const key = email.toLowerCase();
    const list = ensureClientBookings(db, key);
    const booking = list.find((item) => item.bookingId === bookingId);
    if (booking) {
      const cancellationMessage = getBookingCancellationMessage(
        booking.date,
        booking.startHour
      );
      if (cancellationMessage) throw new Error(cancellationMessage);
    }

    const nextList = list.filter((item) => item.bookingId !== bookingId);
    db.byEmail[key] = nextList;
    writeDb(db);
    return nextList;
  },

  async rescheduleHobbyBooking(email, bookingId, updates) {
    await delay(140);
    if (!email) return [];
    const db = readDb();
    const key = email.toLowerCase();
    const list = ensureClientBookings(db, key);
    const target = list.find(
      (item) => String(item.bookingId) === String(bookingId)
    );
    if (!target) throw new Error('Booking not found.');
    if (target.status && target.status !== 'Confirmed') {
      throw new Error('Only confirmed bookings can be edited.');
    }
    const cancellationMessage = getBookingCancellationMessage(
      target.date,
      target.startHour
    );
    if (cancellationMessage) {
      throw new Error('Bookings can only be edited at least 72 hours before their start time.');
    }

    const parseHour = (value) => {
      const match = /^(\d{1,2}):(\d{2})/.exec(String(value || ''));
      if (!match) return null;
      const hour = Number(match[1]);
      const minute = Number(match[2]);
      if (hour > 23 || minute > 59) return null;
      return hour + minute / 60;
    };
    const startHour = parseHour(updates.startTime);
    const endHour = parseHour(updates.endTime);
    if (startHour === null || endHour === null || endHour <= startHour) {
      throw new Error('End time must be after start time.');
    }
    const bookedPlaces = Number(updates.bookedPlaces);
    if (!Number.isInteger(bookedPlaces) || bookedPlaces <= 0) {
      throw new Error('You must book at least one place.');
    }
    const dateStr = String(updates.date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      throw new Error('Please choose a valid date.');
    }

    const durationHours = Number((endHour - startHour).toFixed(2));
    const roomPrice = Number(target.roomPricePerHour || 0);
    const equipHourly = (target.equipmentBookings || []).reduce(
      (sum, item) =>
        sum + Number(item.pricePerHour || 0) * Number(item.bookedQuantity || 0),
      0
    );
    const totalPrice = Number(
      ((roomPrice + equipHourly) * durationHours).toFixed(2)
    );
    const updated = {
      ...target,
      date: dateStr,
      dateLabel: formatDateShort(dateStr),
      startTime: `${String(Math.floor(startHour)).padStart(2, '0')}:${String(
        Math.round((startHour % 1) * 60)
      ).padStart(2, '0')}`,
      endTime: `${String(Math.floor(endHour)).padStart(2, '0')}:${String(
        Math.round((endHour % 1) * 60)
      ).padStart(2, '0')}`,
      startHour: Math.floor(startHour),
      durationHours,
      bookedPlaces,
      totalPrice,
    };
    const nextList = list.map((item) =>
      String(item.bookingId) === String(bookingId) ? updated : item
    );
    db.byEmail[key] = nextList;
    writeDb(db);
    return nextList;
  },
};

/**
 * Downloads an .ics calendar file for a Booking.
 */
export function downloadCalendarEvent({
  title,
  dateISO,
  startHour = 10,
  durationHours = 2,
  location = 'AREA Hobby Hub',
  description = '',
}) {
  const cleanDate = String(dateISO || '2026-12-10').replace(/-/g, '');
  const pad = (n) => String(n).padStart(2, '0');
  const startStr = `${cleanDate}T${pad(startHour)}0000`;
  const endStr = `${cleanDate}T${pad(startHour + Number(durationHours || 2))}0000`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AREA BookHub//Hobby Hub//EN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@area.library`,
    `DTSTAMP:${cleanDate}T090000Z`,
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${title}`,
    `LOCATION:${location}`,
    `DESCRIPTION:${description.replace(/\r?\n/g, ' ')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
