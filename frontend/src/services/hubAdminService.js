import { venueRegistry } from './venueRegistry';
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
        Hub_ID: 'hub-willow',
        Hub_Name: 'Willow Stitch & Watercolor Atelier',
        Phone: '(555) 284-3390',
        Opening_Hours: '9:00 AM – 8:00 PM',
        Location: '52 Maple Court, Oakwood',
        Hub_Type: 'Hobby_Hub',
        Price_per_Hour: 15,
        Capacity: 18,
      },
      'hub-riverside': {
        Hub_ID: 'hub-riverside',
        Hub_Name: 'Riverside Mezzanine Reading Hub',
        Phone: '(555) 391-8840',
        Opening_Hours: '9:00 AM – 10:00 PM',
        Location: '88 Canal Walk, Riverside',
        Hub_Type: 'Reading_Space_Hub',
        Price_per_Hour: 9,
        Capacity: 24,
      },
    },
    rooms: [
      { Room_ID: 'rm-1', Hub_ID: 'hub-willow', Name: 'North Window Easel Studio', Capacity: 8, Price_per_hour: 16 },
      { Room_ID: 'rm-2', Hub_ID: 'hub-willow', Name: 'Oak Stitch & Yarn Table', Capacity: 6, Price_per_hour: 12 },
      { Room_ID: 'rm-3', Hub_ID: 'hub-willow', Name: 'Ceramics & Wash Sink Nook', Capacity: 4, Price_per_hour: 18 },
      { Room_ID: 'rm-4', Hub_ID: 'hub-riverside', Name: 'Mezzanine Quiet Bay', Capacity: 12, Price_per_hour: 9 },
    ],
    equipmentCatalog: [
      { Equipment_ID: 'EQ-01', Name: 'Tabletop Beechwood Easel' },
      { Equipment_ID: 'EQ-02', Name: 'Mineral Watercolor Palette Set' },
      { Equipment_ID: 'EQ-03', Name: 'Bamboo Embroidery Hoop Kit' },
      { Equipment_ID: 'EQ-04', Name: 'Ergonomic Crochet Hook Roll' },
      { Equipment_ID: 'EQ-05', Name: 'Brass Reading Task Lamp' },
    ],
    availableEquipment: [
      { Available_Equipment_ID: 'AE-101', Hub_ID: 'hub-willow', Equipment_ID: 'EQ-01', Name: 'Tabletop Beechwood Easel', Quantity: 6, Price_per_hour: 3 },
      { Available_Equipment_ID: 'AE-102', Hub_ID: 'hub-willow', Equipment_ID: 'EQ-02', Name: 'Mineral Watercolor Palette Set', Quantity: 8, Price_per_hour: 4 },
      { Available_Equipment_ID: 'AE-103', Hub_ID: 'hub-willow', Equipment_ID: 'EQ-03', Name: 'Bamboo Embroidery Hoop Kit', Quantity: 5, Price_per_hour: 2 },
      { Available_Equipment_ID: 'AE-104', Hub_ID: 'hub-willow', Equipment_ID: 'EQ-04', Name: 'Ergonomic Crochet Hook Roll', Quantity: 4, Price_per_hour: 2 },
      { Available_Equipment_ID: 'AE-201', Hub_ID: 'hub-riverside', Equipment_ID: 'EQ-05', Name: 'Brass Reading Task Lamp', Quantity: 10, Price_per_hour: 1 },
    ],
    hobbyCategories: [
      { Category_ID: 'hc-1', Name: 'Painting & Watercolor', Description: 'Botanical washes, gouache, and plein-air studies.', attachedHubIds: ['hub-willow'] },
      { Category_ID: 'hc-2', Name: 'Crochet & Yarn', Description: 'Granny squares, cotton throws, and beginner circles.', attachedHubIds: ['hub-willow'] },
      { Category_ID: 'hc-3', Name: 'Drawing & Sketching', Description: 'Graphite, ink linework, and architectural sketches.', attachedHubIds: ['hub-willow'] },
      { Category_ID: 'hc-4', Name: 'Coloring & Paper Craft', Description: 'Relaxed coloring tables and card folding.', attachedHubIds: [] },
      { Category_ID: 'hc-5', Name: 'Embroidery & Mending', Description: 'Sashiko darning and heirloom linen stitching.', attachedHubIds: ['hub-willow'] },
    ],
    listedBookings: [
      {
        Listing_ID: 'LB-301',
        Hub_ID: 'hub-willow',
        Room_ID: 'rm-1',
        Type: 'Art Studio Nook',
        Date: today,
        Start_Time: '10:00',
        End_Time: '12:00',
        Available_Places: 4,
        Capacity: 8,
        Price: 16,
        Status: 'Open',
      },
      {
        Listing_ID: 'LB-302',
        Hub_ID: 'hub-willow',
        Room_ID: 'rm-2',
        Type: 'Craft Table',
        Date: tomorrow,
        Start_Time: '14:00',
        End_Time: '16:00',
        Available_Places: 6,
        Capacity: 6,
        Price: 12,
        Status: 'Open',
      },
      {
        Listing_ID: 'LB-303',
        Hub_ID: 'hub-willow',
        Room_ID: 'rm-3',
        Type: 'Group Table',
        Date: day2,
        Start_Time: '16:00',
        End_Time: '18:00',
        Available_Places: 4,
        Capacity: 4,
        Price: 18,
        Status: 'Open',
      },
      {
        Listing_ID: 'LB-401',
        Hub_ID: 'hub-riverside',
        Room_ID: 'rm-4',
        Type: 'Quiet Desk',
        Date: today,
        Start_Time: '11:00',
        End_Time: '13:00',
        Available_Places: 8,
        Capacity: 12,
        Price: 9,
        Status: 'Open',
      },
    ],
    bookings: [
      {
        Booking_ID: 'BK-901',
        Listing_ID: 'LB-301',
        Hub_ID: 'hub-willow',
        Room_ID: 'rm-1',
        Room_Name: 'North Window Easel Studio',
        Client_Name: 'Clara Vance',
        Client_Email: 'clara@area.library',
        Date: today,
        Start_Time: '10:00',
        End_Time: '12:00',
        Total_Price: 46,
        Booking_Type: 'Hobby_Booking',
        Status: 'Confirmed',
        Equipment_Items: [
          { Equipment_ID: 'EQ-01', Name: 'Tabletop Beechwood Easel', Booked_Quantity: 2, Price_per_hour: 3 },
          { Equipment_ID: 'EQ-02', Name: 'Mineral Watercolor Palette Set', Booked_Quantity: 2, Price_per_hour: 4 },
        ],
      },
      {
        Booking_ID: 'BK-902',
        Listing_ID: 'LB-301',
        Hub_ID: 'hub-willow',
        Room_ID: 'rm-1',
        Room_Name: 'North Window Easel Studio',
        Client_Name: 'Tomasz Kowalski',
        Client_Email: 'tomasz@area.library',
        Date: today,
        Start_Time: '10:00',
        End_Time: '12:00',
        Total_Price: 38,
        Booking_Type: 'Hobby_Booking',
        Status: 'Pending',
        Equipment_Items: [
          { Equipment_ID: 'EQ-01', Name: 'Tabletop Beechwood Easel', Booked_Quantity: 1, Price_per_hour: 3 },
        ],
      },
      {
        Booking_ID: 'BK-903',
        Listing_ID: 'LB-302',
        Hub_ID: 'hub-willow',
        Room_ID: 'rm-2',
        Room_Name: 'Oak Stitch & Yarn Table',
        Client_Name: 'Marta Lindqvist',
        Client_Email: 'marta@area.library',
        Date: tomorrow,
        Start_Time: '14:00',
        End_Time: '16:00',
        Total_Price: 28,
        Booking_Type: 'Hobby_Booking',
        Status: 'Confirmed',
        Equipment_Items: [
          { Equipment_ID: 'EQ-03', Name: 'Bamboo Embroidery Hoop Kit', Booked_Quantity: 2, Price_per_hour: 2 },
        ],
      },
      {
        Booking_ID: 'BK-904',
        Listing_ID: 'LB-303',
        Hub_ID: 'hub-willow',
        Room_ID: 'rm-3',
        Room_Name: 'Ceramics & Wash Sink Nook',
        Client_Name: 'Elena Rostova',
        Client_Email: 'elena@area.library',
        Date: day3,
        Start_Time: '11:00',
        End_Time: '13:00',
        Total_Price: 36,
        Booking_Type: 'Hobby_Booking',
        Status: 'Pending',
        Equipment_Items: [],
      },
      {
        Booking_ID: 'BK-905',
        Listing_ID: 'LB-401',
        Hub_ID: 'hub-riverside',
        Room_ID: 'rm-4',
        Room_Name: 'Mezzanine Quiet Bay',
        Client_Name: 'Dr. Nadia Farid',
        Client_Email: 'nadia@area.library',
        Date: today,
        Start_Time: '11:00',
        End_Time: '13:00',
        Total_Price: 20,
        Booking_Type: 'Normal_Booking',
        Status: 'Confirmed',
        Equipment_Items: [
          { Equipment_ID: 'EQ-05', Name: 'Brass Reading Task Lamp', Booked_Quantity: 1, Price_per_hour: 1 },
        ],
      },
    ],
    notifications: [
      {
        id: 'hub-n1',
        Hub_ID: 'hub-willow',
        title: 'Booking Conflict Check Ready',
        detail: 'BK-902 overlaps BK-901 in North Window Easel Studio today 10:00–12:00.',
        time: '10m ago',
        read: false,
      },
      {
        id: 'hub-n2',
        Hub_ID: 'hub-willow',
        title: 'New Hobby Booking Request',
        detail: 'Elena Rostova requested Ceramics & Wash Sink Nook.',
        time: '1h ago',
        read: false,
      },
    ],
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(HUB_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialHubDb();
      localStorage.setItem(HUB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw);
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
      ? assignedHubs.filter((assignedHub) => assignedHub.Hub_Type === requiredHubType)
      : assignedHubs;
    if (requiredHubType && scopedHubs.length === 0) {
      throw new Error('No assigned hubs are available for this administrator portal.');
    }
    const fallbackHubs =
      scopedHubs.length > 0 ? scopedHubs : Object.values(db.hubs);
    const hub =
      fallbackHubs.find((h) => h.Hub_ID === activeHubId) || fallbackHubs[0];

    const hubRooms = db.rooms.filter((r) => r.Hub_ID === hub.Hub_ID);
    const hubEquipment = db.availableEquipment.filter((e) => e.Hub_ID === hub.Hub_ID);
    const hubSlots = db.listedBookings.filter((s) => s.Hub_ID === hub.Hub_ID);
    const scheduleHubIds = new Set(fallbackHubs.map((assignedHub) => assignedHub.Hub_ID));
    const scheduleRooms = db.rooms.filter((room) => scheduleHubIds.has(room.Hub_ID));
    const scheduleSlots = db.listedBookings
      .filter((slot) => scheduleHubIds.has(slot.Hub_ID))
      .map((slot) => ({
        ...slot,
        Hub_Name: db.hubs[slot.Hub_ID]?.Hub_Name || '',
        Hub_Type: db.hubs[slot.Hub_ID]?.Hub_Type || '',
      }));
    const hubBookings = db.bookings.filter((b) => b.Hub_ID === hub.Hub_ID);
    const isSeedHub = ['hub-willow', 'hub-riverside'].includes(hub.Hub_ID);
    const hubNotifications = (db.notifications || []).filter(
      (n) => n.Hub_ID === hub.Hub_ID || (isSeedHub && !n.Hub_ID)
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
    const id = String(payload.Hub_ID || `hub-${Date.now().toString(36)}`).trim();
    const isBuiltIn = ['hub-willow', 'hub-riverside', 'hub-lantern', 'hub-cedar'].includes(id);
    const existing = db.hubs[id];
    const capacity = Number(payload.Capacity ?? existing?.Capacity ?? 16) || 16;
    const price = Number(payload.Price_per_Hour ?? existing?.Price_per_Hour ?? 14) || 14;
    const primaryLocation = String(
      payload.Location || existing?.Location || 'Oakwood District'
    ).trim();
    const locations = Array.isArray(payload.Locations)
      ? payload.Locations.map((location) => String(location || '').trim()).filter(Boolean)
      : existing?.Locations || [primaryLocation];
    const nextHub = {
      Hub_ID: id,
      Hub_Name: String(payload.Hub_Name || existing?.Hub_Name || 'Neighborhood Hobby Hub').trim(),
      Phone: String(payload.Phone || existing?.Phone || '(555) 284-3000').trim(),
      Opening_Hours: String(
        payload.Opening_Hours || existing?.Opening_Hours || '9:00 AM – 8:00 PM'
      ).trim(),
      Location: primaryLocation,
      Locations: locations.length ? locations : [primaryLocation],
      Hub_Type: payload.Hub_Type || existing?.Hub_Type || 'Hobby_Hub',
      Summary: String(
        payload.Summary ||
          existing?.Summary ||
          'Verified studio rooms, worktables, and shared neighborhood equipment.'
      ).trim(),
      Price_per_Hour: price,
      Capacity: capacity,
      isNewVenue: existing?.isNewVenue ?? !isBuiltIn,
    };
    db.hubs[id] = nextHub;

    const hasRooms = db.rooms.some((r) => r.Hub_ID === id);
    if (!hasRooms) {
      const roomId = `rm-${Date.now().toString(36)}`;
      const roomCap = Math.max(4, Math.min(capacity, 12));
      db.rooms.push({
        Room_ID: roomId,
        Hub_ID: id,
        Name: 'Main Studio Room',
        Capacity: roomCap,
        Price_per_hour: price,
      });
      if (!db.listedBookings.some((lb) => lb.Hub_ID === id)) {
        db.listedBookings.push({
          Listing_ID: `LB-${Date.now().toString().slice(-4)}`,
          Hub_ID: id,
          Room_ID: roomId,
          Type: nextHub.Hub_Type === 'Reading_Space_Hub' ? 'Quiet Study Bay' : 'Open Craft Bench',
          Date: offsetDate(1),
          Start_Time: '10:00',
          End_Time: '12:00',
          Available_Places: roomCap,
          Capacity: roomCap,
          Price: price,
          Status: 'Open',
          Hobby_Category_IDs: ['hc-watercolor', 'hc-writing'],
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
      Hub_ID: notif.Hub_ID || 'hub-willow',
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
    const location = String(updates.Location || '').trim();
    const submittedLocations = Array.isArray(updates.Locations)
      ? updates.Locations.map((entry) => String(entry || '').trim()).filter(Boolean)
      : (db.hubs[hubId].Locations || []).slice(1);
    const locations = [
      location,
      ...submittedLocations.filter((entry) => entry !== location),
    ].filter((entry, index, entries) => entry && entries.indexOf(entry) === index);
    const updatedHub = {
      ...db.hubs[hubId],
      Hub_Name: String(updates.Hub_Name || '').trim(),
      Phone: String(updates.Phone || '').trim(),
      Opening_Hours: String(updates.Opening_Hours || '').trim(),
      Location: location,
      Locations: locations,
      Price_per_Hour: Number(updates.Price_per_Hour ?? db.hubs[hubId].Price_per_Hour),
      Capacity: Number(updates.Capacity ?? db.hubs[hubId].Capacity),
    };
    db.hubs[hubId] = updatedHub;
    if (updatedHub.Hub_Type === 'Reading_Space_Hub') {
      db.listedBookings = db.listedBookings.map((slot) => {
        if (slot.Hub_ID !== hubId) return slot;
        const capacity = updatedHub.Capacity;
        return {
          ...slot,
          Capacity: capacity,
          Price: updatedHub.Price_per_Hour,
          Available_Places: Math.max(
            0,
            Math.min(Number(slot.Available_Places ?? capacity), capacity)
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
        r.Room_ID === existingRoomId
          ? {
              ...r,
              Name: payload.Name.trim(),
              Capacity: Number(payload.Capacity),
              Price_per_hour: Number(payload.Price_per_hour),
            }
          : r
      );
    } else {
      db.rooms = [
        ...db.rooms,
        {
          Room_ID: `rm-${Date.now()}`,
          Hub_ID: hubId,
          Name: payload.Name.trim(),
          Capacity: Number(payload.Capacity),
          Price_per_hour: Number(payload.Price_per_hour),
        },
      ];
    }
    saveDb(db);
    return db.rooms;
  },

  async deleteRoom(roomId) {
    await delay(120);
    const db = loadDb();
    db.rooms = db.rooms.filter((r) => r.Room_ID !== roomId);
    saveDb(db);
    return db.rooms;
  },

  async toggleCategoryAttach(hubId, categoryId) {
    await delay(110);
    const db = loadDb();
    db.hobbyCategories = db.hobbyCategories.map((c) => {
      if (c.Category_ID !== categoryId) return c;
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

  async createHobbyCategory(hubId, { Name, Description }) {
    await delay(130);
    const db = loadDb();
    const newCat = {
      Category_ID: `hc-${Date.now()}`,
      Name: Name.trim(),
      Description: Description.trim(),
      attachedHubIds: [hubId],
    };
    db.hobbyCategories = [...db.hobbyCategories, newCat];
    saveDb(db);
    return newCat;
  },

  getBookedEquipmentCount(db, hubId, equipmentId) {
    return db.bookings
      .filter((b) => b.Hub_ID === hubId && b.Status === 'Confirmed')
      .flatMap((b) => b.Equipment_Items || [])
      .filter((ei) => ei.Equipment_ID === equipmentId)
      .reduce((sum, ei) => sum + Number(ei.Booked_Quantity || 0), 0);
  },

  async saveAvailableEquipment(hubId, payload, existingAvailId = null) {
    await delay(130);
    const db = loadDb();
    const bookedQty = this.getBookedEquipmentCount(db, hubId, payload.Equipment_ID);
    const nextQty = Number(payload.Quantity);
    if (nextQty < bookedQty) {
      throw new Error(
        `Cannot set quantity to ${nextQty}: ${bookedQty} unit(s) are currently reserved by confirmed bookings.`
      );
    }

    const eqItem = db.equipmentCatalog.find((e) => e.Equipment_ID === payload.Equipment_ID);
    if (existingAvailId) {
      db.availableEquipment = db.availableEquipment.map((ae) =>
        ae.Available_Equipment_ID === existingAvailId
          ? {
              ...ae,
              Quantity: nextQty,
              Price_per_hour: Number(payload.Price_per_hour),
            }
          : ae
      );
    } else {
      const duplicate = db.availableEquipment.find(
        (ae) => ae.Hub_ID === hubId && ae.Equipment_ID === payload.Equipment_ID
      );
      if (duplicate) {
        throw new Error(`${eqItem?.Name || 'Equipment'} is already in this hub's inventory.`);
      }
      db.availableEquipment = [
        ...db.availableEquipment,
        {
          Available_Equipment_ID: `AE-${Math.floor(300 + Math.random() * 699)}`,
          Hub_ID: hubId,
          Equipment_ID: payload.Equipment_ID,
          Name: eqItem?.Name || 'Studio Equipment',
          Quantity: nextQty,
          Price_per_hour: Number(payload.Price_per_hour),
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
      (item) => item.Room_ID === payload.Room_ID && item.Hub_ID === hubId
    );
    if (!room) {
      throw new Error('Select a room or space that belongs to the selected hub.');
    }
    const hub = db.hubs[hubId];
    const slotPayload =
      hub.Hub_Type === 'Hobby_Hub'
        ? {
            ...payload,
            Available_Places: Number(room.Capacity),
            Capacity: Number(room.Capacity),
            Price: Number(room.Price_per_hour),
          }
        : {
            ...payload,
            Available_Places: Math.max(
              0,
              Math.min(
                Number(payload.Available_Places ?? hub.Capacity),
                Number(hub.Capacity)
              )
            ),
            Capacity: Number(hub.Capacity),
            Price: Number(hub.Price_per_Hour),
          };

    if (existingId) {
      if (!db.listedBookings.some((slot) => slot.Listing_ID === existingId)) {
        throw new Error('Booking slot not found.');
      }
      db.listedBookings = db.listedBookings.map((s) =>
        s.Listing_ID === existingId ? { ...s, ...slotPayload, Hub_ID: hubId } : s
      );
    } else {
      db.listedBookings = [
        {
          Listing_ID: `LB-${Math.floor(400 + Math.random() * 599)}`,
          Hub_ID: hubId,
          ...slotPayload,
        },
        ...db.listedBookings,
      ];
    }
    saveDb(db);
    return db.listedBookings;
  },

  async bulkCreateRecurringSlots(hubId, { Room_ID, Type, startDate, daysCount, Start_Time, End_Time, Available_Places, Capacity, Price }) {
    await delay(160);
    const db = loadDb();
    if (!db.hubs[hubId]) throw new Error('Hub not found.');
    const room = db.rooms.find(
      (item) => item.Room_ID === Room_ID && item.Hub_ID === hubId
    );
    if (!room) {
      throw new Error('Select a room or space that belongs to the selected hub.');
    }
    const hub = db.hubs[hubId];
    const isHobbyHub = hub.Hub_Type === 'Hobby_Hub';
    const slotCapacity = Number(isHobbyHub ? room.Capacity : hub.Capacity ?? Capacity);
    const slotPrice = Number(isHobbyHub ? room.Price_per_hour : hub.Price_per_Hour ?? Price);
    const slotAvailablePlaces = Number(
      isHobbyHub
        ? room.Capacity
        : Math.max(0, Math.min(Number(Available_Places ?? slotCapacity), slotCapacity))
    );
    const base = new Date(`${startDate}T12:00:00`);
    const created = [];
    for (let i = 0; i < daysCount; i += 1) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      created.push({
        Listing_ID: `LB-${Date.now().toString().slice(-4)}-${i}`,
        Hub_ID: hubId,
        Room_ID,
        Type,
        Date: d.toISOString().slice(0, 10),
        Start_Time,
        End_Time,
        Available_Places: slotAvailablePlaces,
        Capacity: slotCapacity,
        Price: slotPrice,
        Status: 'Open',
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
      s.Listing_ID === listingId
        ? { ...s, Status: s.Status === 'Open' ? 'Closed' : 'Open' }
        : s
    );
    saveDb(db);
    return db.listedBookings;
  },

  async cancelBooking(bookingId) {
    await delay(140);
    const db = loadDb();
    const target = db.bookings.find((b) => b.Booking_ID === bookingId);
    if (!target) throw new Error('Booking not found.');

    if (!['Confirmed', 'Pending'].includes(target.Status)) {
      throw new Error('Only pending or confirmed reservations can be cancelled.');
    }
    if (!canCancelBooking(target)) {
      throw new Error('Reservations can only be cancelled at least 72 hours before they start.');
    }
    if (!target.Client_Email) {
      throw new Error('The client email is missing; the reservation cannot be cancelled.');
    }

    db.bookings = db.bookings.map((b) =>
      b.Booking_ID === bookingId
        ? { ...b, Status: 'Cancelled' }
        : b
    );
    saveDb(db);
    sendBookingCancellationNotice({
      email: target.Client_Email,
      bookingId: target.Booking_ID,
      roomName: target.Room_Name,
      date: target.Date,
      startTime: target.Start_Time,
    });
    return db.bookings;
  },

  markAllNotificationsRead(hubId = 'hub-willow') {
    const db = loadDb();
    const isSeedHub = ['hub-willow', 'hub-riverside'].includes(hubId);
    db.notifications = (db.notifications || []).map((n) => {
      const match = n.Hub_ID === hubId || (isSeedHub && !n.Hub_ID);
      return match ? { ...n, read: true } : n;
    });
    saveDb(db);
    return db.notifications.filter(
      (n) => n.Hub_ID === hubId || (isSeedHub && !n.Hub_ID)
    );
  },
};
