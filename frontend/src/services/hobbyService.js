/**
 * ERD-aligned Hobby Hub Service Layer.
 *
 * Manages:
 * - Hobby_Hub, Room, Hobby_Category, Listed_Booking, Available_Equipment queries
 * - Booking (Hobby_Booking) creation with Available_Places & Available_Equipment.Quantity validation
 * - Booking deletion on cancel (no status column added to Booking; restores Listed_Booking.Available_Places
 *   and Available_Equipment remaining quantity automatically)
 * - Client-side .ics download for reserved sessions
 */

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
import { venueRegistry } from './venueRegistry.js';

const HOBBY_BOOKINGS_KEY = 'area_hobby_bookings_erd_v1';
const HUB_ADMIN_DB_KEY = 'area_hub_admin_db_v1';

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

function buildSeedBookingsForClient(email) {
  if (!email) return [];
  if (email.toLowerCase() !== 'clara@area.library') return [];
  const { tomorrow } = getSeedBookingDates();
  const hub = HOBBY_HUBS[0];
  const room = HOBBY_ROOMS[0];
  const eq1 = AVAILABLE_EQUIPMENT[0]; // Easel
  const eq2 = AVAILABLE_EQUIPMENT[1]; // Watercolor
  return [
    {
      bookingId: 'HB-5401',
      bookingSubtype: 'Hobby_Booking',
      clientEmail: 'clara@area.library',
      listingId: 'LB-301',
      listingType: 'Art Studio Easel Bench',
      hubId: hub.hubId,
      hubName: hub.hubName,
      hubLocation: hub.location,
      roomId: room.roomId,
      roomName: room.name,
      date: tomorrow,
      dateLabel: formatDateShort(tomorrow),
      startTime: '14:00',
      endTime: '16:00',
      startHour: 14,
      durationHours: 2,
      bookedPlaces: 2,
      roomPricePerHour: room.pricePerHour,
      totalPrice: room.pricePerHour * 2 + (eq1.pricePerHour + eq2.pricePerHour) * 2,
      equipmentBookings: [
        {
          availableEquipmentId: eq1.availableEquipmentId,
          equipmentId: eq1.equipmentId,
          name: eq1.name,
          bookedQuantity: 1,
          pricePerHour: eq1.pricePerHour,
        },
        {
          availableEquipmentId: eq2.availableEquipmentId,
          equipmentId: eq2.equipmentId,
          name: eq2.name,
          bookedQuantity: 1,
          pricePerHour: eq2.pricePerHour,
        },
      ],
    },
  ];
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

export const hobbyService = {
  getCategories() {
    return HOBBY_CATEGORIES;
  },

  getHubs() {
    return venueRegistry.mergeHubs(HOBBY_HUBS);
  },

  getRooms() {
    const adminDb = readHubAdminDbSafe();
    const map = new Map(HOBBY_ROOMS.map((r) => [r.roomId, r]));
    const activeHubIds = new Set(this.getHubs().map((h) => h.hubId));
    (adminDb?.rooms || []).forEach((r) => {
      if (activeHubIds.has(r.hubId)) {
        map.set(r.roomId, { ...(map.get(r.roomId) || {}), ...r });
      }
    });
    return Array.from(map.values());
  },

  getListedBookings() {
    const hubs = this.getHubs();
    const rooms = this.getRooms();
    const adminDb = readHubAdminDbSafe();
    const map = new Map(HOBBY_LISTED_BOOKINGS.map((lb) => [lb.listingId, lb]));
    const activeHubIds = new Set(hubs.map((h) => h.hubId));
    (adminDb?.listedBookings || []).forEach((lb) => {
      if (activeHubIds.has(lb.hubId) && lb.status !== 'Closed') {
        const prev = map.get(lb.listingId) || {};
        map.set(lb.listingId, {
          ...prev,
          ...lb,
          pricePerHour: Number(lb.pricePerHour ?? lb.price ?? prev.pricePerHour ?? 14),
          description:
            lb.description ||
            prev.description ||
            `Bookable studio session (${lb.type || 'Studio Bench'}).`,
          hobbyCategoryIds: lb.hobbyCategoryIds || prev.hobbyCategoryIds || ['hc-watercolor', 'hc-writing'],
        });
      }
    });

    return Array.from(map.values()).map((lb) => {
      const hub = hubs.find((h) => h.hubId === lb.hubId);
      const room = rooms.find((r) => r.roomId === lb.roomId);
      return {
        ...lb,
        hubName: hub?.hubName || '',
        hubLocation: hub?.location || '',
        hubPhone: hub?.phone || '',
        openingHours: hub?.openingHours || '',
        roomName: room?.name || '',
        roomCapacity: room?.capacity ?? lb.availablePlaces,
      };
    });
  },

  getEquipmentForHub(hubId) {
    const adminDb = readHubAdminDbSafe();
    const map = new Map(
      AVAILABLE_EQUIPMENT.filter((eq) => eq.hubId === hubId).map((eq) => [
        eq.availableEquipmentId,
        eq,
      ])
    );
    (adminDb?.availableEquipment || []).forEach((eq) => {
      if (eq.hubId === hubId) {
        map.set(eq.availableEquipmentId, { ...(map.get(eq.availableEquipmentId) || {}), ...eq });
      }
    });
    return Array.from(map.values());
  },

  /**
   * Computes remaining places for a Listed_Booking on `dateStr` & time window,
   * plus remaining quantity for each Available_Equipment in that Hub.
   */
  async getAvailabilitySnapshot({ listingId, date: dateStr, startHour = 10, durationHours = 2 }) {
    await delay(80);
    const db = readDb();
    // Make sure seeded demo bookings are materialized in local storage on first read
    ensureClientBookings(db, 'clara@area.library');

    const listing = this.getListedBookings().find((lb) => lb.listingId === listingId);
    if (!listing) {
      throw new Error('Listed booking not found.');
    }

    const allBookings = getAllActiveBookingsRaw(db);
    const conflictingForListing = allBookings.filter(
      (b) =>
        b.listingId === listingId &&
        b.date === dateStr &&
        hoursOverlap(b.startHour, b.durationHours, startHour, durationHours)
    );

    const bookedPlaces = conflictingForListing.reduce(
      (sum, b) => sum + Number(b.bookedPlaces || 1),
      0
    );
    const remainingPlaces = Math.max(0, listing.availablePlaces - bookedPlaces);

    // Compute per-hour occupied places across the hub's operating hours
    const hub = this.getHubs().find((h) => h.hubId === listing.hubId);
    const fullHours = [];
    if (hub) {
      for (let h = hub.startHour; h < hub.endHour; h += 1) {
        const hourPlaces = allBookings
          .filter(
            (b) =>
              b.listingId === listingId &&
              b.date === dateStr &&
              h >= b.startHour &&
              h < b.startHour + b.durationHours
          )
          .reduce((sum, b) => sum + Number(b.bookedPlaces || 1), 0);
        if (hourPlaces >= listing.availablePlaces) {
          fullHours.push(h);
        }
      }
    }

    const hubEquipment = this.getEquipmentForHub(listing.hubId).map(
      (eq) => {
        const usedQty = allBookings
          .filter(
            (b) =>
              b.hubId === listing.hubId &&
              b.date === dateStr &&
              hoursOverlap(b.startHour, b.durationHours, startHour, durationHours)
          )
          .reduce((sum, b) => {
            const match = (b.equipmentBookings || []).find(
              (eb) => eb.availableEquipmentId === eq.availableEquipmentId
            );
            return sum + Number(match?.bookedQuantity || 0);
          }, 0);
        return {
          ...eq,
          remainingQuantity: Math.max(0, eq.quantity - usedQty),
        };
      }
    );

    return {
      listingId,
      availablePlacesTotal: listing.availablePlaces,
      remainingPlaces: remainingPlaces,
      fullHours,
      equipment: hubEquipment,
    };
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
  async createHobbyBooking(
    email,
    {
      listingId,
      date: dateStr,
      startHour,
      durationHours,
      bookedPlaces = 1,
      equipmentSelections = [],
    }
  ) {
    await delay(180);
    if (!email) throw new Error('Sign in required to create a Hobby Booking.');

    const listing = this.getListedBookings().find((lb) => lb.listingId === listingId);
    if (!listing) throw new Error('Selected booking listing does not exist.');
    const hub = this.getHubs().find((h) => h.hubId === listing.hubId);
    const room = this.getRooms().find((r) => r.roomId === listing.roomId);

    const db = readDb();
    ensureClientBookings(db, 'clara@area.library');
    const allBookings = getAllActiveBookingsRaw(db);

    const overlapBookings = allBookings.filter(
      (b) =>
        b.date === dateStr &&
        hoursOverlap(b.startHour, b.durationHours, startHour, durationHours)
    );

    const usedPlaces = overlapBookings
      .filter((b) => b.listingId === listingId)
      .reduce((sum, b) => sum + Number(b.bookedPlaces || 1), 0);
    const remainingPlaces = Math.max(0, listing.availablePlaces - usedPlaces);

    if (bookedPlaces > remainingPlaces) {
      throw new Error(
        `Only ${remainingPlaces} place(s) remaining for ${listing.type} in this time window.`
      );
    }

    const validatedEquip = [];
    for (const sel of equipmentSelections) {
      const qty = Number(sel.bookedQuantity || 0);
      if (qty <= 0) continue;
      const ae = this.getEquipmentForHub(listing.hubId).find(
        (e) => e.availableEquipmentId === sel.availableEquipmentId
      );
      if (!ae) throw new Error('Invalid equipment item selected for this Hub.');

      const usedEquipQty = overlapBookings
        .filter((b) => b.hubId === listing.hubId)
        .reduce((sum, b) => {
          const item = (b.equipmentBookings || []).find(
            (eb) => eb.availableEquipmentId === ae.availableEquipmentId
          );
          return sum + Number(item?.bookedQuantity || 0);
        }, 0);

      const remainingEq = Math.max(0, ae.quantity - usedEquipQty);
      if (qty > remainingEq) {
        throw new Error(`Only ${remainingEq} unit(s) of "${ae.name}" left for that slot.`);
      }

      validatedEquip.push({
        availableEquipmentId: ae.availableEquipmentId,
        equipmentId: ae.equipmentId,
        name: ae.name,
        bookedQuantity: qty,
        pricePerHour: ae.pricePerHour,
      });
    }

    const roomPrice = Number(room?.pricePerHour ?? listing.pricePerHour ?? 14);
    const equipHourly = validatedEquip.reduce(
      (sum, item) => sum + item.pricePerHour * item.bookedQuantity,
      0
    );
    const totalPrice = Number(((roomPrice + equipHourly) * durationHours).toFixed(2));

    const record = {
      bookingId: `HB-${Math.floor(1000 + Math.random() * 9000)}`,
      bookingSubtype: 'Hobby_Booking',
      clientEmail: email.toLowerCase(),
      listingId: listing.listingId,
      listingType: listing.type,
      hubId: hub?.hubId || listing.hubId,
      hubName: hub?.hubName || '',
      hubLocation: hub?.location || '',
      roomId: room?.roomId || listing.roomId,
      roomName: room?.name || '',
      date: dateStr,
      dateLabel: formatDateShort(dateStr),
      startTime: `${pad2(startHour)}:00`,
      endTime: `${pad2(startHour + durationHours)}:00`,
      startHour,
      durationHours,
      bookedPlaces,
      roomPricePerHour: roomPrice,
      totalPrice,
      equipmentBookings: validatedEquip,
    };

    const userList = ensureClientBookings(db, email);
    db.byEmail[email.toLowerCase()] = [record, ...userList];
    writeDb(db);
    return record;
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

    const nextList = list.filter((b) => b.bookingId !== bookingId);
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
