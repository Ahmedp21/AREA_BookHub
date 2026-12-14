import { BOOKS } from '../data/catalog';
import { venueRegistry } from './venueRegistry';

const LIB_STORAGE_KEY = 'area_library_admin_db_v1';
const delay = (ms = 140) => new Promise((r) => setTimeout(r, ms));

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function createInitialLibraryDb() {
  const defaultLibId = 'lib-oakwood';
  const categories = [
    { Category_ID: 'cat-1', Category_Name: 'Art & Illustration', Description: 'Watercolor, drawing, and studio sketchbooks.' },
    { Category_ID: 'cat-2', Category_Name: 'Science & Nature', Description: 'Astronomy, botany, and natural history essays.' },
    { Category_ID: 'cat-3', Category_Name: 'Fiction & Novels', Description: 'Literary fiction, epistolary works, and neighborhood tales.' },
    { Category_ID: 'cat-4', Category_Name: 'Architecture & Craft', Description: 'Timber craft, bookbinding, and design monographs.' },
    { Category_ID: 'cat-5', Category_Name: 'Magazines & Journals', Description: 'Quarterly craft and neighborhood periodicals.' },
  ];

  const categoryByCatalogName = {
    Digital: 'cat-1',
    Science: 'cat-2',
    Magazines: 'cat-5',
    Academic: 'cat-4',
    Fiction: 'cat-3',
    Volumes: 'cat-1',
    'Second-hand': 'cat-3',
    Novels: 'cat-3',
  };

  const books = BOOKS.map((b, idx) => ({
    Book_ID: b.id,
    Title: b.title,
    Author: b.author,
    Description: b.summary,
    Digital_or_Physical:
      b.modes.includes('read') && b.formats?.includes('Physical')
        ? 'Both'
        : b.modes.includes('read')
          ? 'Digital'
          : 'Physical',
    URL: b.modes.includes('read')
      ? `https://reader.area.library/books/${b.id}`
      : '',
    Category_IDs: [categoryByCatalogName[b.category] || 'cat-3'],
    Cover_Tone: b.coverTone,
    Created_Order: idx + 1,
  }));

  const listings = BOOKS.map((b, idx) => ({
    Listing_ID: `LST-${1001 + idx}`,
    Library_ID: defaultLibId,
    Book_ID: b.id,
    Price: b.buyPrice ?? 18,
    Quantity: idx === 2 ? 0 : idx === 5 ? 1 : 3 + (idx % 4),
    Status: idx === 2 ? 'Out of Stock' : 'Active',
    Rent_Capability: b.weeklyBorrowPrice !== undefined,
    Rent_Price_Per_Week: b.weeklyBorrowPrice ?? 4,
    Digital_Access_Status: b.modes.includes('read') ? 'Active' : 'N/A',
  }));

  const rents = [
    {
      Listing_ID: 'LST-1001',
      Library_ID: defaultLibId,
      Book_Title: BOOKS[0].title,
      Borrower_Name: 'Clara Vance',
      Borrower_Email: 'clara@area.library',
      Start_Date: offsetDate(-4),
      End_Date: offsetDate(10),
      Weekly_Price: 4,
      Total_Price: 8,
      Status: 'Active',
    },
    {
      Listing_ID: 'LST-1004',
      Library_ID: defaultLibId,
      Book_Title: BOOKS[3].title,
      Borrower_Name: 'Tomasz Kowalski',
      Borrower_Email: 'tomasz@area.library',
      Start_Date: offsetDate(-17),
      End_Date: offsetDate(-3),
      Weekly_Price: 7,
      Total_Price: 14,
      Status: 'Overdue',
    },
    {
      Listing_ID: 'LST-1006',
      Library_ID: defaultLibId,
      Book_Title: BOOKS[5].title,
      Borrower_Name: 'Maren Solberg',
      Borrower_Email: 'maren@area.library',
      Start_Date: offsetDate(1),
      End_Date: offsetDate(15),
      Weekly_Price: 6,
      Total_Price: 12,
      Status: 'Pending',
    },
    {
      Listing_ID: 'LST-1006',
      Library_ID: defaultLibId,
      Book_Title: BOOKS[5].title,
      Borrower_Name: 'Samir Patel',
      Borrower_Email: 'samir@area.library',
      Start_Date: offsetDate(2),
      End_Date: offsetDate(9),
      Weekly_Price: 6,
      Total_Price: 6,
      Status: 'Active',
    },
    {
      Listing_ID: 'LST-1007',
      Library_ID: defaultLibId,
      Book_Title: BOOKS[6].title,
      Borrower_Name: 'Elena Rostova',
      Borrower_Email: 'elena@area.library',
      Start_Date: offsetDate(-20),
      End_Date: offsetDate(-13),
      Weekly_Price: 3,
      Total_Price: 3,
      Status: 'Returned',
    },
  ];

  const orders = [
    {
      Order_ID: 'ORD-8801',
      Library_ID: defaultLibId,
      Client_Name: 'Clara Vance',
      Client_Email: 'clara@area.library',
      Item_Count: 2,
      Status: 'Completed',
      Created_At: offsetDate(-2),
      Order_Items: [
        { Order_Item_ID: 'OI-1', Listing_ID: 'LST-1001', Title: BOOKS[0].title, Quantity: 1, Unit_Price: 24 },
        { Order_Item_ID: 'OI-2', Listing_ID: 'LST-1005', Title: BOOKS[4].title, Quantity: 1, Unit_Price: 19 },
      ],
      Transaction: {
        Transaction_ID: 'TXN-9910',
        Payment_Method: 'Card ·••• 4242',
        Datetime: `${offsetDate(-2)} 14:22`,
        Total_Quantity: 2,
        Total_Price: 43,
      },
    },
    {
      Order_ID: 'ORD-8802',
      Library_ID: defaultLibId,
      Client_Name: 'Kenji Sato',
      Client_Email: 'kenji@area.library',
      Item_Count: 1,
      Status: 'Processing',
      Created_At: offsetDate(-1),
      Order_Items: [
        { Order_Item_ID: 'OI-3', Listing_ID: 'LST-1002', Title: BOOKS[1].title, Quantity: 1, Unit_Price: 28 },
      ],
      Transaction: {
        Transaction_ID: 'TXN-9914',
        Payment_Method: 'Reader Credit',
        Datetime: `${offsetDate(-1)} 11:05`,
        Total_Quantity: 1,
        Total_Price: 28,
      },
    },
    {
      Order_ID: 'ORD-8803',
      Library_ID: defaultLibId,
      Client_Name: 'Nora Klein',
      Client_Email: 'nora@area.library',
      Item_Count: 1,
      Status: 'Cancelled',
      Created_At: offsetDate(-5),
      Order_Items: [
        { Order_Item_ID: 'OI-4', Listing_ID: 'LST-1008', Title: BOOKS[7].title, Quantity: 1, Unit_Price: 14 },
      ],
      Transaction: {
        Transaction_ID: 'TXN-9899',
        Payment_Method: 'Card ·••• 8819',
        Datetime: `${offsetDate(-5)} 16:40`,
        Total_Quantity: 1,
        Total_Price: 14,
      },
    },
  ];

  return {
    libraries: {
      'lib-oakwood': {
        Library_ID: 'lib-oakwood',
        Name: 'Central Oakwood Library',
        Phone: '(555) 284-2210',
        Library_Location: '214 Elmwood Ave, Oakwood',
        Opening_Hours: 'Mon–Sun · 8:00 AM – 9:00 PM',
      },
      'loc-oakwood': {
        Library_ID: 'loc-oakwood',
        Name: 'Central Oakwood Library',
        Phone: '(555) 284-2210',
        Library_Location: '214 Elmwood Ave, Oakwood',
        Opening_Hours: 'Mon–Sun · 8:00 AM – 9:00 PM',
      },
      'loc-riverside': {
        Library_ID: 'loc-riverside',
        Name: 'Riverside Mezzanine Reading Hub',
        Phone: '(555) 391-8840',
        Library_Location: '88 Canal Walk, Riverside',
        Opening_Hours: 'Tue–Sun · 9:00 AM – 10:00 PM',
      },
    },
    categories,
    books,
    listings,
    rents,
    orders,
    notifications: [
      {
        id: 'lib-n1',
        Library_ID: 'lib-oakwood',
        title: 'Overdue Lending Alert',
        detail: `Light in Timber Rooms (${BOOKS[3].author}) is 3 days past due.`,
        time: '15m ago',
        read: false,
      },
      {
        id: 'lib-n2',
        Library_ID: 'lib-oakwood',
        title: 'Out of Stock Listing',
        detail: `${BOOKS[2].title} (LST-1003) has 0 physical copies remaining.`,
        time: '1h ago',
        read: false,
      },
      {
        id: 'lib-n3',
        Library_ID: 'lib-oakwood',
        title: 'Pending Borrow Request',
        detail: 'Maren Solberg requested The Botanical Sketchbook.',
        time: '3h ago',
        read: false,
      },
    ],
    activity: [
      { id: 'la-1', Library_ID: 'lib-oakwood', message: 'Checked out Cosmos & Quiet Hours to Order #ORD-8802', time: 'Today, 11:05 AM' },
      { id: 'la-2', Library_ID: 'lib-oakwood', message: 'Flagged overdue return (Light in Timber Rooms · Tomasz Kowalski)', time: 'Today, 09:00 AM' },
      { id: 'la-3', Library_ID: 'lib-oakwood', message: 'Updated digital reader URL for Modern Watercolor Studies', time: 'Yesterday' },
    ],
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(LIB_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialLibraryDb();
      localStorage.setItem(LIB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw);
  } catch {
    return createInitialLibraryDb();
  }
}

function saveDb(db) {
  try {
    localStorage.setItem(LIB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage errors
  }
}

function datesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && bStart <= aEnd;
}

export const libraryAdminService = {
  async loadDashboard(libraryId = 'lib-oakwood', { simulateError = false } = {}) {
    await delay(180);
    if (simulateError) {
      throw new Error('Could not reach Library inventory desk right now.');
    }
    const db = loadDb();
    const lib =
      db.libraries[libraryId] ||
      db.libraries['lib-oakwood'] ||
      Object.values(db.libraries)[0];

    const isDefaultBranch =
      lib.Library_ID === 'lib-oakwood' || lib.Library_ID === 'loc-oakwood';
    const matchBranch = (item) =>
      item.Library_ID === lib.Library_ID || (isDefaultBranch && !item.Library_ID);

    const branchListings = (db.listings || []).filter(matchBranch);
    const branchRents = (db.rents || []).filter(matchBranch);
    const branchOrders = (db.orders || []).filter(matchBranch);
    const branchNotifications = (db.notifications || []).filter(matchBranch);
    const branchActivity = (db.activity || []).filter(matchBranch);

    const isCleanNewBranch = Boolean(lib.isNewVenue);
    const monthlyTrend = isCleanNewBranch
      ? [
          { name: 'Jul', rentals: 0, orders: 0 },
          { name: 'Aug', rentals: 0, orders: 0 },
          { name: 'Sep', rentals: 0, orders: 0 },
          { name: 'Oct', rentals: 0, orders: 0 },
          { name: 'Nov', rentals: 0, orders: 0 },
          { name: 'Dec', rentals: branchRents.length, orders: branchOrders.length },
        ]
      : [
          { name: 'Jul', rentals: 18, orders: 11 },
          { name: 'Aug', rentals: 24, orders: 15 },
          { name: 'Sep', rentals: 21, orders: 19 },
          { name: 'Oct', rentals: 29, orders: 22 },
          { name: 'Nov', rentals: 34, orders: 26 },
          { name: 'Dec', rentals: branchRents.length + 28, orders: branchOrders.length + 20 },
        ];

    return {
      library: lib,
      categories: db.categories,
      books: db.books,
      listings: branchListings,
      rents: branchRents,
      orders: branchOrders,
      notifications: branchNotifications,
      activity: branchActivity,
      monthlyTrend,
    };
  },

  registerLibrary(payload) {
    const db = loadDb();
    const id = String(payload.Library_ID || `lib-${Date.now().toString(36)}`).trim();
    const isBuiltIn = [
      'lib-oakwood',
      'lib-riverside',
      'lib-oldtown',
      'loc-oakwood',
      'loc-riverside',
    ].includes(id);
    const existing = db.libraries[id];
    const primaryLocation = String(
      payload.Library_Location || existing?.Library_Location || 'Main Street'
    ).trim();
    const locations = Array.isArray(payload.Locations)
      ? payload.Locations.map((location) => String(location || '').trim()).filter(Boolean)
      : existing?.Locations || [primaryLocation];
    const nextLib = {
      Library_ID: id,
      Name: String(payload.Name || existing?.Name || 'Neighborhood Library').trim(),
      Phone: String(payload.Phone || existing?.Phone || '(555) 284-1000').trim(),
      Library_Location: primaryLocation,
      Locations: locations.length ? locations : [primaryLocation],
      Opening_Hours: String(
        payload.Opening_Hours || existing?.Opening_Hours || 'Mon–Sat · 9:00 AM – 8:00 PM'
      ).trim(),
      isNewVenue: existing?.isNewVenue ?? !isBuiltIn,
    };
    db.libraries[id] = nextLib;
    if (!existing && !isBuiltIn) {
      db.activity = [
        {
          id: `la-${Date.now().toString(36)}`,
          Library_ID: id,
          message: `Branch "${nextLib.Name}" approved & opened by System Admin`,
          time: 'Just now',
        },
        ...(db.activity || []),
      ].slice(0, 50);
    }
    saveDb(db);
    venueRegistry.upsertApprovedLibrary({
      ...nextLib,
      capacity: payload.capacity,
    });
    return nextLib;
  },

  addNotification(notif) {
    const db = loadDb();
    const entry = {
      id: notif.id || `lib-n-${Date.now().toString(36)}`,
      Library_ID: notif.Library_ID || 'lib-oakwood',
      title: notif.title || 'System Admin Update',
      detail: notif.detail || '',
      time: notif.time || 'Just now',
      read: false,
    };
    db.notifications = [entry, ...(db.notifications || [])].slice(0, 50);
    saveDb(db);
    return entry;
  },

  async updateLibraryProfile(libraryId, updates) {
    await delay(140);
    const db = loadDb();
    const targetId = db.libraries[libraryId] ? libraryId : 'lib-oakwood';
    const location = String(updates.Library_Location || '').trim();
    const submittedLocations = Array.isArray(updates.Locations)
      ? updates.Locations.map((entry) => String(entry || '').trim()).filter(Boolean)
      : (db.libraries[targetId].Locations || []).slice(1);
    const locations = [
      location,
      ...submittedLocations.filter((entry) => entry !== location),
    ].filter((entry, index, entries) => entry && entries.indexOf(entry) === index);
    db.libraries[targetId] = {
      ...db.libraries[targetId],
      Name: String(updates.Name || '').trim(),
      Phone: String(updates.Phone || '').trim(),
      Library_Location: location,
      Locations: locations,
      Opening_Hours: String(updates.Opening_Hours || '').trim(),
    };
    db.activity = [
      {
        id: `la-${Date.now()}`,
        Library_ID: targetId,
        message: `Updated library profile (${db.libraries[targetId].Name})`,
        time: 'Just now',
      },
      ...(db.activity || []),
    ].slice(0, 50);
    saveDb(db);
    venueRegistry.upsertApprovedLibrary(db.libraries[targetId]);
    return db.libraries[targetId];
  },

  async saveBook(
    bookPayload,
    existingBookId = null,
    libraryId = 'lib-oakwood',
    listingPayload = null
  ) {
    await delay(150);
    const db = loadDb();
    if (existingBookId) {
      db.books = db.books.map((b) =>
        b.Book_ID === existingBookId ? { ...b, ...bookPayload } : b
      );
      db.rents = db.rents.map((r) => {
        const l = db.listings.find((x) => x.Listing_ID === r.Listing_ID);
        return l && l.Book_ID === existingBookId
          ? { ...r, Book_Title: bookPayload.Title }
          : r;
      });
    } else {
      const bookId = `book-${Date.now()}`;
      const newBook = {
        Book_ID: bookId,
        ...bookPayload,
        Cover_Tone: '#526B40',
      };
      db.books = [newBook, ...db.books];

      const existingIds = new Set(db.listings.map((l) => l.Listing_ID));
      let listingId = `LST-${Math.floor(1100 + Math.random() * 8800)}`;
      while (existingIds.has(listingId)) {
        listingId = `LST-${Math.floor(1100 + Math.random() * 8800)}`;
      }

      const isDigitalOnly = bookPayload.Digital_or_Physical === 'Digital';
      const quantity = isDigitalOnly
        ? null
        : listingPayload?.Quantity !== undefined && listingPayload?.Quantity !== null
          ? Number(listingPayload.Quantity)
          : 4;
      const price =
        listingPayload?.Price !== undefined ? Number(listingPayload.Price) : 20;
      const rentCapability = listingPayload
        ? Boolean(listingPayload.Rent_Capability)
        : !isDigitalOnly;
      const rentPrice = rentCapability
        ? Number(listingPayload?.Rent_Price_Per_Week ?? 5)
        : null;
      const status =
        isDigitalOnly || Number(quantity) > 0
          ? 'Active'
          : bookPayload.Digital_or_Physical === 'Physical' && Number(quantity) === 0
            ? 'Out of Stock'
            : 'Active';

      db.listings = [
        {
          Listing_ID: listingId,
          Library_ID: libraryId || 'lib-oakwood',
          Book_ID: bookId,
          Price: price,
          Quantity: quantity,
          Status: status,
          Rent_Capability: rentCapability,
          Rent_Price_Per_Week: rentPrice,
          Digital_Access_Status:
            bookPayload.Digital_or_Physical === 'Physical' ? 'N/A' : 'Active',
        },
        ...db.listings,
      ];
    }
    db.activity = [
      {
        id: `la-${Date.now()}`,
        Library_ID: libraryId || 'lib-oakwood',
        message: `${existingBookId ? 'Updated' : 'Added'} book "${bookPayload.Title}"`,
        time: 'Just now',
      },
      ...(db.activity || []),
    ].slice(0, 50);
    saveDb(db);
    return db;
  },

  async deleteBook(bookId) {
    await delay(130);
    const db = loadDb();
    const target = db.books.find((b) => b.Book_ID === bookId);
    db.books = db.books.filter((b) => b.Book_ID !== bookId);
    db.listings = db.listings.filter((l) => l.Book_ID !== bookId);
    db.activity = [
      {
        id: `la-${Date.now()}`,
        message: `Removed book "${target?.Title || bookId}" from catalog`,
        time: 'Just now',
      },
      ...(db.activity || []),
    ].slice(0, 30);
    saveDb(db);
    return db;
  },

  async updateListing(listingId, updates) {
    await delay(120);
    const db = loadDb();
    db.listings = db.listings.map((l) => {
      if (l.Listing_ID !== listingId) return l;
      const qty = updates.Quantity !== undefined ? Number(updates.Quantity) : l.Quantity;
      const status = qty <= 0 ? 'Out of Stock' : updates.Status || (l.Status === 'Out of Stock' ? 'Active' : l.Status);
      return {
        ...l,
        ...updates,
        Quantity: Math.max(0, qty),
        Status: status,
      };
    });
    saveDb(db);
    return db.listings;
  },

  async bulkUpdateListings(listingIds, action) {
    await delay(140);
    const db = loadDb();
    db.listings = db.listings.map((l) => {
      if (!listingIds.includes(l.Listing_ID)) return l;
      if (action === 'pause') return { ...l, Status: 'Paused' };
      if (action === 'activate') {
        return { ...l, Status: l.Quantity > 0 ? 'Active' : 'Out of Stock' };
      }
      if (action === 'restock') {
        return { ...l, Quantity: l.Quantity + 3, Status: 'Active' };
      }
      return l;
    });
    saveDb(db);
    return db.listings;
  },

  async saveCategory(payload, existingId = null) {
    await delay(120);
    const db = loadDb();
    if (existingId) {
      db.categories = db.categories.map((c) =>
        c.Category_ID === existingId ? { ...c, ...payload } : c
      );
    } else {
      db.categories = [
        ...db.categories,
        { Category_ID: `cat-${Date.now()}`, ...payload },
      ];
    }
    saveDb(db);
    return db.categories;
  },

  async deleteCategory(categoryId) {
    await delay(120);
    const db = loadDb();
    db.categories = db.categories.filter((c) => c.Category_ID !== categoryId);
    db.books = db.books.map((b) => ({
      ...b,
      Category_IDs: (b.Category_IDs || []).filter((id) => id !== categoryId),
    }));
    saveDb(db);
    return db;
  },

  isSameRent(a, b) {
    if (!a || !b) return false;
    const aBorrower = String(a.Borrower_Email || a.Borrower_Name || '').trim().toLowerCase();
    const bBorrower = String(b.Borrower_Email || b.Borrower_Name || '').trim().toLowerCase();
    return (
      aBorrower === bBorrower &&
      a.Listing_ID === b.Listing_ID &&
      a.Start_Date === b.Start_Date
    );
  },

  /**
   * Conflict detection: checks overlapping Active/Overdue rents on the same Listing_ID
   * against available Quantity.
   */
  checkRentConflict(db, rentRecord) {
    const listing = db.listings.find((l) => l.Listing_ID === rentRecord.Listing_ID);
    if (!listing) return 'Listing not found.';
    if (!listing.Rent_Capability) return 'Rent capability is disabled for this listing.';
    if (listing.Quantity <= 0) return 'Out of stock: 0 copies available for lending.';

    const overlappingCount = db.rents.filter(
      (r) =>
        !this.isSameRent(r, rentRecord) &&
        r.Listing_ID === rentRecord.Listing_ID &&
        (r.Status === 'Active' || r.Status === 'Overdue') &&
        datesOverlap(r.Start_Date, r.End_Date, rentRecord.Start_Date, rentRecord.End_Date)
    ).length;

    if (overlappingCount >= listing.Quantity) {
      return `Borrowing conflict: all ${listing.Quantity} cop${listing.Quantity === 1 ? 'y is' : 'ies are'} already lent out during ${rentRecord.Start_Date} – ${rentRecord.End_Date}.`;
    }
    return '';
  },

  async updateRentStatus(rentRef, nextStatus) {
    await delay(150);
    const db = loadDb();
    const target = db.rents.find((r) => this.isSameRent(r, rentRef));
    if (!target) throw new Error('Rental record not found.');

    if (nextStatus === 'Active') {
      const conflictMsg = this.checkRentConflict(db, target);
      if (conflictMsg) {
        throw new Error(conflictMsg);
      }
    }

    db.rents = db.rents.map((r) =>
      this.isSameRent(r, rentRef) ? { ...r, Status: nextStatus } : r
    );
    db.activity = [
      {
        id: `la-${Date.now()}`,
        message: `Marked rental for "${target.Book_Title}" (${target.Borrower_Name}) as ${nextStatus}`,
        time: 'Just now',
      },
      ...(db.activity || []),
    ].slice(0, 30);
    saveDb(db);
    return db;
  },

  async createRentRecord(payload, libraryId = 'lib-oakwood') {
    await delay(150);
    const db = loadDb();
    const listing = db.listings.find((l) => l.Listing_ID === payload.Listing_ID);
    const book = db.books.find((b) => b.Book_ID === listing?.Book_ID);
    const newRent = {
      Listing_ID: payload.Listing_ID,
      Library_ID: libraryId || listing?.Library_ID || 'lib-oakwood',
      Book_Title: book?.Title || 'Catalog Book',
      Borrower_Name: payload.Borrower_Name.trim(),
      Borrower_Email: payload.Borrower_Email.trim(),
      Start_Date: payload.Start_Date,
      End_Date: payload.End_Date,
      Weekly_Price: listing?.Rent_Price_Per_Week ?? 4,
      Total_Price: Number(payload.Total_Price || listing?.Rent_Price_Per_Week || 4),
      Status: 'Active',
    };
    const conflictMsg = this.checkRentConflict(db, newRent);
    if (conflictMsg) throw new Error(conflictMsg);
    db.rents = [newRent, ...db.rents];
    saveDb(db);
    return db;
  },

  async cancelOrder(orderId) {
    await delay(140);
    const db = loadDb();
    db.orders = db.orders.map((o) =>
      o.Order_ID === orderId ? { ...o, Status: 'Cancelled' } : o
    );
    db.activity = [
      { id: `la-${Date.now()}`, message: `Cancelled Order ${orderId}`, time: 'Just now' },
      ...(db.activity || []),
    ].slice(0, 30);
    saveDb(db);
    return db;
  },

  markAllNotificationsRead(libraryId = 'lib-oakwood') {
    const db = loadDb();
    const isDefaultBranch =
      libraryId === 'lib-oakwood' || libraryId === 'loc-oakwood';
    db.notifications = (db.notifications || []).map((n) => {
      const match = n.Library_ID === libraryId || (isDefaultBranch && !n.Library_ID);
      return match ? { ...n, read: true } : n;
    });
    saveDb(db);
    return db.notifications.filter(
      (n) => n.Library_ID === libraryId || (isDefaultBranch && !n.Library_ID)
    );
  },
};
