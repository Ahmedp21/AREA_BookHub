import { venueRegistry } from './venueRegistry';
import { HUB_TYPES, normalizeHubType } from '../config/roles';
import { sendBookingCancellationNotice } from './bookCatalogService';
import { canCancelBooking } from '../utils/reservationCancellation.js';

const HUB_STORAGE_KEY = 'area_hub_admin_db_v1';
const delay = (ms = 140) => new Promise((r) => setTimeout(r, ms));

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function createInitialHubDb() {
  const today = offsetDate(0);
  const tomorrow = offsetDate(1);
  const day2 = offsetDate(2);
  const day3 = offsetDate(3);

  return {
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
        clientEmail: 'clara@area.library',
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
        clientEmail: 'tomasz@area.library',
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
        clientEmail: 'marta@area.library',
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
        clientEmail: 'elena@area.library',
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
        clientEmail: 'nadia@area.library',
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
  for (const hub of Object.values(db.hubs || {})) {
    if (!hub) continue;
    const hubType = normalizeHubType(hub.hubType);
    if (hub.hubType !== hubType) {
      hub.hubType = hubType;
      mutated = true;
    }
  }
  return mutated;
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
    if (normalizeDbHubTypes(db)) {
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

  async loadDashboard(
    assignedHubIds = ['hub-willow', 'hub-riverside'],
    activeHubId = null,
    { simulateError = false, requiredHubType = '' } = {}
  ) {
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
    const hubBookings = db.bookings.filter((b) => b.hubId === hub.hubId);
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

  async saveRoom(hubId, payload, existingRoomId = null) {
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

  async deleteRoom(roomId) {
    await delay(120);
    const db = loadDb();
    db.rooms = db.rooms.filter((r) => r.roomId !== roomId);
    saveDb(db);
    return db.rooms;
  },

  async toggleCategoryAttach(hubId, categoryId) {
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

  async saveListedBooking(hubId, payload, existingId = null) {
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

  async bulkCreateRecurringSlots(hubId, { roomId, type, startDate, daysCount, startTime, endTime, availablePlaces, capacity, price }) {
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

  async toggleSlotStatus(listingId) {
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

  async cancelBooking(bookingId) {
    await delay(140);
    const db = loadDb();
    const target = db.bookings.find((b) => b.bookingId === bookingId);
    if (!target) throw new Error('Booking not found.');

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
      b.bookingId === bookingId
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
