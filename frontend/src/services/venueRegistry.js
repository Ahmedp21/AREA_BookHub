/**
 * Shared client-side registry storing System Admin approved & updated
 * Libraries, Reading Spaces, and Hobby Hubs so both Admin Portals and
 * public storefront views stay synchronized immediately.
 */

import { HUB_TYPES, normalizeHubType } from '../config/roles.js';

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
    if (!payload?.libraryId) return null;
    const store = readStore();
    const id = String(payload.libraryId).trim();
    const prev = store.libraries[id] || {};
    const primaryLocation = String(
      payload.libraryLocation || prev.libraryLocation || 'Main Street'
    ).trim();
    const locations = Array.isArray(payload.locations)
      ? payload.locations.map((location) => String(location || '').trim()).filter(Boolean)
      : prev.locations || [primaryLocation];
    const record = {
      ...prev,
      libraryId: id,
      name: String(payload.name || prev.name || 'AREA Library Branch').trim(),
      phone: String(payload.phone || prev.phone || '(555) 284-1000').trim(),
      libraryLocation: primaryLocation,
      locations: locations.length ? locations : [primaryLocation],
      openingHours: String(
        payload.openingHours || prev.openingHours || '9:00 AM – 8:00 PM'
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
      const { startHour, endHour } = parseOpeningHoursRange(record.openingHours);
      store.readingSpaces[linkedSpaceId] = {
        ...prevSpace,
        id: linkedSpaceId,
        name: record.name,
        address: record.libraryLocation,
        openingHours: record.openingHours,
        startHour,
        endHour,
        ...(payload.capacity ? { capacity: Number(payload.capacity) } : {}),
      };
    }

    writeStore(store);
    return record;
  },

  upsertApprovedHub(payload) {
    if (!payload?.hubId) return null;
    const store = readStore();
    const id = String(payload.hubId).trim();
    const { startHour, endHour } = parseOpeningHoursRange(payload.openingHours);
    const primaryLocation = String(payload.location || 'Neighborhood District').trim();
    const locations = Array.isArray(payload.locations)
      ? payload.locations.map((location) => String(location || '').trim()).filter(Boolean)
      : [primaryLocation];

    const payloadHubType = normalizeHubType(payload.hubType);
    if (payloadHubType === HUB_TYPES.READING_SPACE || id === 'hub-riverside') {
      const spaceId = id === 'hub-riverside' ? 'loc-riverside' : id;
      const prevSpace = store.readingSpaces[spaceId] || {};
      store.readingSpaces[spaceId] = {
        ...prevSpace,
        id: spaceId,
        name: String(payload.hubName || prevSpace.name || 'Reading Space Hub').trim(),
        district: String(payload.location || prevSpace.district || 'Neighborhood').split(',').pop().trim(),
        address: String(payload.location || prevSpace.address || 'Main Avenue').trim(),
        locations: locations,
        openingHours: String(payload.openingHours || prevSpace.openingHours || '9:00 AM – 8:00 PM').trim(),
        startHour,
        endHour,
        capacity: Number(payload.capacity ?? prevSpace.capacity ?? 12),
        hourlyPrice: Number(payload.pricePerHour ?? prevSpace.hourlyPrice ?? 9),
        closedWeekdays: prevSpace.closedWeekdays || [],
        accentColor: prevSpace.accentColor || '#526B40',
        amenities: prevSpace.amenities || ['Verified study desks', 'Reading lamps', 'Quiet zone'],
        spots: prevSpace.spots || [
          {
            id: 'quiet-desk',
            name: 'Quiet Desk',
            description: 'Dedicated individual reading desk',
            hourlyPrice: Number(payload.pricePerHour ?? 9),
            maxSeats: 2,
          },
          {
            id: 'group-table',
            name: 'Group Table',
            description: 'Shared reading table for study sessions',
            hourlyPrice: Math.max(5, Number(payload.pricePerHour ?? 9) - 1),
            maxSeats: Math.max(4, Math.min(8, Number(payload.capacity ?? 6))),
          },
        ],
      };
    }

    // Register in Hobby Hubs store too if it's a Hobby Hub (or existing hub-willow/lantern/cedar)
    if (payloadHubType !== HUB_TYPES.READING_SPACE || id.startsWith('hub-')) {
      const prevHub = store.hubs[id] || {};
      store.hubs[id] = {
        ...prevHub,
        hubId: id,
        hubName: String(payload.hubName || prevHub.hubName || 'Neighborhood Hobby Hub').trim(),
        phone: String(payload.phone || prevHub.phone || '(555) 284-3000').trim(),
        openingHours: String(
          payload.openingHours || prevHub.openingHours || '9:00 AM – 8:00 PM'
        ).trim(),
        location: String(payload.location || prevHub.location || primaryLocation).trim(),
        locations: locations.length ? locations : [primaryLocation],
        hubType: normalizeHubType(payload.hubType || prevHub.hubType || HUB_TYPES.HOBBY),
        summary: String(
          payload.summary ||
            prevHub.summary ||
            'Verified neighborhood studio space with shared worktables and tools.'
        ).trim(),
        startHour,
        endHour,
        closedWeekdays: prevHub.closedWeekdays || [],
        hobbyCategoryIds:
          payload.hobbyCategoryIds ||
          prevHub.hobbyCategoryIds || ['hc-watercolor', 'hc-writing'],
        pricePerHour: Number(payload.pricePerHour ?? prevHub.pricePerHour ?? 14),
        capacity: Number(payload.capacity ?? prevHub.capacity ?? 16),
      };
    }

    writeStore(store);
    return store.hubs[id] || store.readingSpaces[id] || null;
  },

  mergeLibraries(baseLibraries) {
    const store = readStore();
    const map = new Map();
    baseLibraries.forEach((lib) => {
      const override = store.libraries[lib.libraryId];
      map.set(lib.libraryId, override ? { ...lib, ...override } : lib);
    });
    Object.values(store.libraries).forEach((extra) => {
      if (!map.has(extra.libraryId)) {
        map.set(extra.libraryId, extra);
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
      const override = store.hubs[hub.hubId];
      map.set(
        hub.hubId,
        override
          ? { ...hub, ...override, hubType: normalizeHubType(override.hubType ?? hub.hubType) }
          : hub
      );
    });
    Object.values(store.hubs).forEach((extra) => {
      if (!map.has(extra.hubId) && normalizeHubType(extra.hubType) !== HUB_TYPES.READING_SPACE) {
        map.set(extra.hubId, {
          ...extra,
          hubType: normalizeHubType(extra.hubType),
        });
      }
    });
    return Array.from(map.values());
  },
};
