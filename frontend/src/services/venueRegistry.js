/**
 * Shared client-side registry storing System Admin approved & updated
 * Libraries, Reading Spaces, and Hobby Hubs so both Admin Portals and
 * public storefront views stay synchronized immediately.
 */

const STOREFRONT_VENUES_KEY = 'area_approved_storefront_venues_v1';

function readStore() {
  try {
    const raw = localStorage.getItem(STOREFRONT_VENUES_KEY);
    if (!raw) return { libraries: {}, hubs: {}, readingSpaces: {} };
    const parsed = JSON.parse(raw);
    return {
      libraries: parsed?.libraries && typeof parsed.libraries === 'object' ? parsed.libraries : {},
      hubs: parsed?.hubs && typeof parsed.hubs === 'object' ? parsed.hubs : {},
      readingSpaces:
        parsed?.readingSpaces && typeof parsed.readingSpaces === 'object'
          ? parsed.readingSpaces
          : {},
    };
  } catch {
    return { libraries: {}, hubs: {}, readingSpaces: {} };
  }
}

function writeStore(next) {
  try {
    localStorage.setItem(STOREFRONT_VENUES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('area:venues-updated'));
  }
}

export function parseOpeningHoursRange(hoursStr) {
  const text = String(hoursStr || '');
  const matches = text.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/gi);
  if (!matches || matches.length < 2) {
    return { startHour: 9, endHour: 20 };
  }
  const to24 = (token) => {
    const m = token.match(/(\d{1,2})(?::\d{2})?\s*(AM|PM)/i);
    if (!m) return 9;
    let h = Number(m[1]) % 12;
    if (m[2].toUpperCase() === 'PM') h += 12;
    return h;
  };
  const startHour = to24(matches[0]);
  const endHour = Math.max(startHour + 1, to24(matches[1]));
  return { startHour, endHour };
}

export const venueRegistry = {
  getApprovedVenues() {
    return readStore();
  },

  upsertApprovedLibrary(payload) {
    if (!payload?.Library_ID) return null;
    const store = readStore();
    const id = String(payload.Library_ID).trim();
    const prev = store.libraries[id] || {};
    const primaryLocation = String(
      payload.Library_Location || prev.Library_Location || 'Main Street'
    ).trim();
    const locations = Array.isArray(payload.Locations)
      ? payload.Locations.map((location) => String(location || '').trim()).filter(Boolean)
      : prev.Locations || [primaryLocation];
    const record = {
      ...prev,
      Library_ID: id,
      Name: String(payload.Name || prev.Name || 'AREA Library Branch').trim(),
      Phone: String(payload.Phone || prev.Phone || '(555) 284-1000').trim(),
      Library_Location: primaryLocation,
      Locations: locations.length ? locations : [primaryLocation],
      Opening_Hours: String(
        payload.Opening_Hours || prev.Opening_Hours || '9:00 AM – 8:00 PM'
      ).trim(),
      distanceKm: payload.distanceKm ?? prev.distanceKm ?? 2.1,
      updatedAt: new Date().toISOString(),
    };
    store.libraries[id] = record;

    // Keep matching reading space synced when Oakwood / Riverside / Old Town is updated
    const libToSpaceMap = {
      'lib-oakwood': 'loc-oakwood',
      'lib-riverside': 'loc-riverside',
      'lib-oldtown': 'loc-heritage',
    };
    const linkedSpaceId = libToSpaceMap[id];
    if (linkedSpaceId) {
      const prevSpace = store.readingSpaces[linkedSpaceId] || {};
      const { startHour, endHour } = parseOpeningHoursRange(record.Opening_Hours);
      store.readingSpaces[linkedSpaceId] = {
        ...prevSpace,
        id: linkedSpaceId,
        name: record.Name,
        address: record.Library_Location,
        openingHours: record.Opening_Hours,
        startHour,
        endHour,
        ...(payload.capacity ? { capacity: Number(payload.capacity) } : {}),
      };
    }

    writeStore(store);
    return record;
  },

  upsertApprovedHub(payload) {
    if (!payload?.Hub_ID) return null;
    const store = readStore();
    const id = String(payload.Hub_ID).trim();
    const { startHour, endHour } = parseOpeningHoursRange(payload.Opening_Hours);
    const primaryLocation = String(payload.Location || 'Neighborhood District').trim();
    const locations = Array.isArray(payload.Locations)
      ? payload.Locations.map((location) => String(location || '').trim()).filter(Boolean)
      : [primaryLocation];

    if (payload.Hub_Type === 'Reading_Space_Hub' || id === 'hub-riverside') {
      const spaceId = id === 'hub-riverside' ? 'loc-riverside' : id;
      const prevSpace = store.readingSpaces[spaceId] || {};
      store.readingSpaces[spaceId] = {
        ...prevSpace,
        id: spaceId,
        name: String(payload.Hub_Name || prevSpace.name || 'Reading Space Hub').trim(),
        district: String(payload.Location || prevSpace.district || 'Neighborhood').split(',').pop().trim(),
        address: String(payload.Location || prevSpace.address || 'Main Avenue').trim(),
        Locations: locations,
        openingHours: String(payload.Opening_Hours || prevSpace.openingHours || '9:00 AM – 8:00 PM').trim(),
        startHour,
        endHour,
        capacity: Number(payload.Capacity ?? prevSpace.capacity ?? 12),
        hourlyPrice: Number(payload.Price_per_Hour ?? prevSpace.hourlyPrice ?? 9),
        closedWeekdays: prevSpace.closedWeekdays || [],
        accentColor: prevSpace.accentColor || '#526B40',
        amenities: prevSpace.amenities || ['Verified study desks', 'Reading lamps', 'Quiet zone'],
        spots: prevSpace.spots || [
          {
            id: 'quiet-desk',
            name: 'Quiet Desk',
            description: 'Dedicated individual reading desk',
            hourlyPrice: Number(payload.Price_per_Hour ?? 9),
            maxSeats: 2,
          },
          {
            id: 'group-table',
            name: 'Group Table',
            description: 'Shared reading table for study sessions',
            hourlyPrice: Math.max(5, Number(payload.Price_per_Hour ?? 9) - 1),
            maxSeats: Math.max(4, Math.min(8, Number(payload.Capacity ?? 6))),
          },
        ],
      };
    }

    // Register in Hobby Hubs store too if it's a Hobby_Hub (or existing hub-willow/lantern/cedar)
    if (payload.Hub_Type !== 'Reading_Space_Hub' || id.startsWith('hub-')) {
      const prevHub = store.hubs[id] || {};
      store.hubs[id] = {
        ...prevHub,
        Hub_ID: id,
        Hub_Name: String(payload.Hub_Name || prevHub.Hub_Name || 'Neighborhood Hobby Hub').trim(),
        Phone: String(payload.Phone || prevHub.Phone || '(555) 284-3000').trim(),
        Opening_Hours: String(
          payload.Opening_Hours || prevHub.Opening_Hours || '9:00 AM – 8:00 PM'
        ).trim(),
        Location: String(payload.Location || prevHub.Location || primaryLocation).trim(),
        Locations: locations.length ? locations : [primaryLocation],
        Hub_Type: payload.Hub_Type || prevHub.Hub_Type || 'Hobby_Hub',
        Summary: String(
          payload.Summary ||
            prevHub.Summary ||
            'Verified neighborhood studio space with shared worktables and tools.'
        ).trim(),
        startHour,
        endHour,
        closedWeekdays: prevHub.closedWeekdays || [],
        Hobby_Category_IDs:
          payload.Hobby_Category_IDs ||
          prevHub.Hobby_Category_IDs || ['hc-watercolor', 'hc-writing'],
        Price_per_Hour: Number(payload.Price_per_Hour ?? prevHub.Price_per_Hour ?? 14),
        Capacity: Number(payload.Capacity ?? prevHub.Capacity ?? 16),
      };
    }

    writeStore(store);
    return store.hubs[id] || store.readingSpaces[id] || null;
  },

  mergeLibraries(baseLibraries) {
    const store = readStore();
    const map = new Map();
    baseLibraries.forEach((lib) => {
      const override = store.libraries[lib.Library_ID];
      map.set(lib.Library_ID, override ? { ...lib, ...override } : lib);
    });
    Object.values(store.libraries).forEach((extra) => {
      if (!map.has(extra.Library_ID)) {
        map.set(extra.Library_ID, extra);
      }
    });
    return Array.from(map.values());
  },

  mergeReadingSpaces(baseSpaces) {
    const store = readStore();
    const map = new Map();
    baseSpaces.forEach((sp) => {
      const override = store.readingSpaces[sp.id];
      map.set(sp.id, override ? { ...sp, ...override } : sp);
    });
    Object.values(store.readingSpaces).forEach((extra) => {
      if (!map.has(extra.id)) {
        map.set(extra.id, extra);
      }
    });
    return Array.from(map.values());
  },

  mergeHubs(baseHubs) {
    const store = readStore();
    const map = new Map();
    baseHubs.forEach((hub) => {
      const override = store.hubs[hub.Hub_ID];
      map.set(hub.Hub_ID, override ? { ...hub, ...override } : hub);
    });
    Object.values(store.hubs).forEach((extra) => {
      if (!map.has(extra.Hub_ID) && extra.Hub_Type !== 'Reading_Space_Hub') {
        map.set(extra.Hub_ID, extra);
      }
    });
    return Array.from(map.values());
  },
};
