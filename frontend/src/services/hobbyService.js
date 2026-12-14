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
      Booking_ID: 'HB-5401',
      Booking_Subtype: 'Hobby_Booking',
      Client_Email: 'clara@area.library',
      Listing_ID: 'LB-301',
      Listing_Type: 'Art Studio Easel Bench',
      Hub_ID: hub.Hub_ID,
      Hub_Name: hub.Hub_Name,
      Hub_Location: hub.Location,
      Room_ID: room.Room_ID,
      Room_Name: room.Name,
      Date: tomorrow,
      Date_Label: formatDateShort(tomorrow),
      Start_Time: '14:00',
      End_Time: '16:00',
      Start_Hour: 14,
      Duration_Hours: 2,
      Booked_Places: 2,
      Room_Price_per_hour: room.Price_per_hour,
      Total_Price: room.Price_per_hour * 2 + (eq1.Price_per_hour + eq2.Price_per_hour) * 2,
      Equipment_Bookings: [
        {
          Available_Equipment_ID: eq1.Available_Equipment_ID,
          Equipment_ID: eq1.Equipment_ID,
          Name: eq1.Name,
          Booked_Quantity: 1,
          Price_per_hour: eq1.Price_per_hour,
        },
        {
          Available_Equipment_ID: eq2.Available_Equipment_ID,
          Equipment_ID: eq2.Equipment_ID,
          Name: eq2.Name,
          Booked_Quantity: 1,
          Price_per_hour: eq2.Price_per_hour,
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
    const map = new Map(HOBBY_ROOMS.map((r) => [r.Room_ID, r]));
    const activeHubIds = new Set(this.getHubs().map((h) => h.Hub_ID));
    (adminDb?.rooms || []).forEach((r) => {
      if (activeHubIds.has(r.Hub_ID)) {
        map.set(r.Room_ID, { ...(map.get(r.Room_ID) || {}), ...r });
      }
    });
    return Array.from(map.values());
  },

  getListedBookings() {
    const hubs = this.getHubs();
    const rooms = this.getRooms();
    const adminDb = readHubAdminDbSafe();
    const map = new Map(HOBBY_LISTED_BOOKINGS.map((lb) => [lb.Listing_ID, lb]));
    const activeHubIds = new Set(hubs.map((h) => h.Hub_ID));
    (adminDb?.listedBookings || []).forEach((lb) => {
      if (activeHubIds.has(lb.Hub_ID) && lb.Status !== 'Closed') {
        const prev = map.get(lb.Listing_ID) || {};
        map.set(lb.Listing_ID, {
          ...prev,
          ...lb,
          Price_per_hour: Number(lb.Price_per_hour ?? lb.Price ?? prev.Price_per_hour ?? 14),
          Description:
            lb.Description ||
            prev.Description ||
            `Bookable studio session (${lb.Type || 'Studio Bench'}).`,
          Hobby_Category_IDs: lb.Hobby_Category_IDs || prev.Hobby_Category_IDs || ['hc-watercolor', 'hc-writing'],
        });
      }
    });

    return Array.from(map.values()).map((lb) => {
      const hub = hubs.find((h) => h.Hub_ID === lb.Hub_ID);
      const room = rooms.find((r) => r.Room_ID === lb.Room_ID);
      return {
        ...lb,
        Hub_Name: hub?.Hub_Name || '',
        Hub_Location: hub?.Location || '',
        Hub_Phone: hub?.Phone || '',
        Opening_Hours: hub?.Opening_Hours || '',
        Room_Name: room?.Name || '',
        Room_Capacity: room?.Capacity ?? lb.Available_Places,
      };
    });
  },

  getEquipmentForHub(hubId) {
    const adminDb = readHubAdminDbSafe();
    const map = new Map(
      AVAILABLE_EQUIPMENT.filter((eq) => eq.Hub_ID === hubId).map((eq) => [
        eq.Available_Equipment_ID,
        eq,
      ])
    );
    (adminDb?.availableEquipment || []).forEach((eq) => {
      if (eq.Hub_ID === hubId) {
        map.set(eq.Available_Equipment_ID, { ...(map.get(eq.Available_Equipment_ID) || {}), ...eq });
      }
    });
    return Array.from(map.values());
  },

  /**
   * Computes remaining places for a Listed_Booking on `dateStr` & time window,
   * plus remaining quantity for each Available_Equipment in that Hub.
   */
  async getAvailabilitySnapshot({ Listing_ID, Date: dateStr, Start_Hour = 10, Duration_Hours = 2 }) {
    await delay(80);
    const db = readDb();
    // Make sure seeded demo bookings are materialized in local storage on first read
    ensureClientBookings(db, 'clara@area.library');

    const listing = this.getListedBookings().find((lb) => lb.Listing_ID === Listing_ID);
    if (!listing) {
      throw new Error('Listed booking not found.');
    }

    const allBookings = getAllActiveBookingsRaw(db);
    const conflictingForListing = allBookings.filter(
      (b) =>
        b.Listing_ID === Listing_ID &&
        b.Date === dateStr &&
        hoursOverlap(b.Start_Hour, b.Duration_Hours, Start_Hour, Duration_Hours)
    );

    const bookedPlaces = conflictingForListing.reduce(
      (sum, b) => sum + Number(b.Booked_Places || 1),
      0
    );
    const remainingPlaces = Math.max(0, listing.Available_Places - bookedPlaces);

    // Compute per-hour occupied places across the hub's operating hours
    const hub = this.getHubs().find((h) => h.Hub_ID === listing.Hub_ID);
    const fullHours = [];
    if (hub) {
      for (let h = hub.startHour; h < hub.endHour; h += 1) {
        const hourPlaces = allBookings
          .filter(
            (b) =>
              b.Listing_ID === Listing_ID &&
              b.Date === dateStr &&
              h >= b.Start_Hour &&
              h < b.Start_Hour + b.Duration_Hours
          )
          .reduce((sum, b) => sum + Number(b.Booked_Places || 1), 0);
        if (hourPlaces >= listing.Available_Places) {
          fullHours.push(h);
        }
      }
    }

    const hubEquipment = this.getEquipmentForHub(listing.Hub_ID).map(
      (eq) => {
        const usedQty = allBookings
          .filter(
            (b) =>
              b.Hub_ID === listing.Hub_ID &&
              b.Date === dateStr &&
              hoursOverlap(b.Start_Hour, b.Duration_Hours, Start_Hour, Duration_Hours)
          )
          .reduce((sum, b) => {
            const match = (b.Equipment_Bookings || []).find(
              (eb) => eb.Available_Equipment_ID === eq.Available_Equipment_ID
            );
            return sum + Number(match?.Booked_Quantity || 0);
          }, 0);
        return {
          ...eq,
          Remaining_Quantity: Math.max(0, eq.Quantity - usedQty),
        };
      }
    );

    return {
      Listing_ID,
      Available_Places_Total: listing.Available_Places,
      Remaining_Places: remainingPlaces,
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
      Listing_ID,
      Date: dateStr,
      Start_Hour,
      Duration_Hours,
      Booked_Places = 1,
      equipmentSelections = [],
    }
  ) {
    await delay(180);
    if (!email) throw new Error('Sign in required to create a Hobby Booking.');

    const listing = this.getListedBookings().find((lb) => lb.Listing_ID === Listing_ID);
    if (!listing) throw new Error('Selected booking listing does not exist.');
    const hub = this.getHubs().find((h) => h.Hub_ID === listing.Hub_ID);
    const room = this.getRooms().find((r) => r.Room_ID === listing.Room_ID);

    const db = readDb();
    ensureClientBookings(db, 'clara@area.library');
    const allBookings = getAllActiveBookingsRaw(db);

    const overlapBookings = allBookings.filter(
      (b) =>
        b.Date === dateStr &&
        hoursOverlap(b.Start_Hour, b.Duration_Hours, Start_Hour, Duration_Hours)
    );

    const usedPlaces = overlapBookings
      .filter((b) => b.Listing_ID === Listing_ID)
      .reduce((sum, b) => sum + Number(b.Booked_Places || 1), 0);
    const remainingPlaces = Math.max(0, listing.Available_Places - usedPlaces);

    if (Booked_Places > remainingPlaces) {
      throw new Error(
        `Only ${remainingPlaces} place(s) remaining for ${listing.Type} in this time window.`
      );
    }

    const validatedEquip = [];
    for (const sel of equipmentSelections) {
      const qty = Number(sel.Booked_Quantity || 0);
      if (qty <= 0) continue;
      const ae = this.getEquipmentForHub(listing.Hub_ID).find(
        (e) => e.Available_Equipment_ID === sel.Available_Equipment_ID
      );
      if (!ae) throw new Error('Invalid equipment item selected for this Hub.');

      const usedEquipQty = overlapBookings
        .filter((b) => b.Hub_ID === listing.Hub_ID)
        .reduce((sum, b) => {
          const item = (b.Equipment_Bookings || []).find(
            (eb) => eb.Available_Equipment_ID === ae.Available_Equipment_ID
          );
          return sum + Number(item?.Booked_Quantity || 0);
        }, 0);

      const remainingEq = Math.max(0, ae.Quantity - usedEquipQty);
      if (qty > remainingEq) {
        throw new Error(`Only ${remainingEq} unit(s) of "${ae.Name}" left for that slot.`);
      }

      validatedEquip.push({
        Available_Equipment_ID: ae.Available_Equipment_ID,
        Equipment_ID: ae.Equipment_ID,
        Name: ae.Name,
        Booked_Quantity: qty,
        Price_per_hour: ae.Price_per_hour,
      });
    }

    const roomPrice = Number(room?.Price_per_hour ?? listing.Price_per_hour ?? 14);
    const equipHourly = validatedEquip.reduce(
      (sum, item) => sum + item.Price_per_hour * item.Booked_Quantity,
      0
    );
    const Total_Price = Number(((roomPrice + equipHourly) * Duration_Hours).toFixed(2));

    const record = {
      Booking_ID: `HB-${Math.floor(1000 + Math.random() * 9000)}`,
      Booking_Subtype: 'Hobby_Booking',
      Client_Email: email.toLowerCase(),
      Listing_ID: listing.Listing_ID,
      Listing_Type: listing.Type,
      Hub_ID: hub?.Hub_ID || listing.Hub_ID,
      Hub_Name: hub?.Hub_Name || '',
      Hub_Location: hub?.Location || '',
      Room_ID: room?.Room_ID || listing.Room_ID,
      Room_Name: room?.Name || '',
      Date: dateStr,
      Date_Label: formatDateShort(dateStr),
      Start_Time: `${pad2(Start_Hour)}:00`,
      End_Time: `${pad2(Start_Hour + Duration_Hours)}:00`,
      Start_Hour,
      Duration_Hours,
      Booked_Places,
      Room_Price_per_hour: roomPrice,
      Total_Price,
      Equipment_Bookings: validatedEquip,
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
  async deleteHobbyBooking(email, Booking_ID) {
    await delay(140);
    if (!email) return [];
    const db = readDb();
    const key = email.toLowerCase();
    const list = ensureClientBookings(db, key);
    const booking = list.find((item) => item.Booking_ID === Booking_ID);
    if (booking) {
      const cancellationMessage = getBookingCancellationMessage(
        booking.Date,
        booking.Start_Hour
      );
      if (cancellationMessage) throw new Error(cancellationMessage);
    }

    const nextList = list.filter((b) => b.Booking_ID !== Booking_ID);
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
