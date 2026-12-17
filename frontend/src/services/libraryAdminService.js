import { BOOKS } from '../data/catalog';
import { normalizeRole, ROLES } from '../config/roles';
import {
  apiRequest,
  getApiToken,
  getStoredApiAccount,
  hasApiToken,
} from './apiClient';
import {
  apiId,
  mapCategoriesResponse,
  mapCatalogResponse,
  mapLibraryCatalogResponse,
  mapLibraryProfile,
  mapListingsResponse,
  mapOrdersResponse,
  mapOverview,
  mapRentalsOverview,
  toChangePasswordRequest,
  toCreateBookRequest,
  toCreateCategoryRequest,
  toCreateWalkInRentRequest,
  toUpdateAdminDetailsRequest,
  toUpdateBookRequest,
  toUpdateCategoryRequest,
  toUpdateLibraryDetailsRequest,
  toUpdateListingRequest,
} from './libraryAdminAdapters';
import { venueRegistry } from './venueRegistry';

const LIB_STORAGE_KEY = 'area_library_admin_db_v1';
const delay = (ms = 140) => new Promise((r) => setTimeout(r, ms));
let viewAsAdminId = '';

const VIEW_AS_READ_ERROR =
  "This admin's data requires backend support for System Admin oversight.";
const VIEW_AS_WRITE_ERROR =
  "Editing this admin's data requires backend support";

function isLibraryAdminApiMode(account) {
  if (viewAsAdminId) return true;
  const resolvedAccount = account || getStoredApiAccount();
  return (
    normalizeRole(resolvedAccount) === ROLES.LIBRARY_ADMIN &&
    (Boolean(resolvedAccount?.backendAccount) || hasApiToken())
  );
}

function libraryAdminRequest(path, options = {}) {
  const method = String(options.method || 'GET').toUpperCase();
  if (viewAsAdminId) {
    throw new Error(
      method === 'GET' ? VIEW_AS_READ_ERROR : VIEW_AS_WRITE_ERROR
    );
  }
  const token = getApiToken();
  if (!token) {
    throw new Error(
      'A backend Library Admin session is required. Sign in with a Library Admin account connected to the BookHub API.'
    );
  }
  return apiRequest(path, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
    auth: true,
    requireToken: true,
  });
}

async function loadApiCatalogAndCategories({ includeUnlisted = false } = {}) {
  const [rawBooks, rawCategories] = await Promise.all([
    libraryAdminRequest('/api/library-admin/catalog'),
    libraryAdminRequest('/api/library-admin/Categories'),
  ]);
  return {
    books: includeUnlisted
      ? mapCatalogResponse(rawBooks)
      : mapLibraryCatalogResponse(rawBooks),
    categories: mapCategoriesResponse(rawCategories),
  };
}

async function loadApiRentals() {
  const response = await libraryAdminRequest('/api/library-admin/rentals');
  return mapRentalsOverview(response).rentals;
}

const ACCOUNTS_DB_KEY = 'area_accounts_db_v1';

function readLocalAccountsDb() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_DB_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalAccountsDb(db) {
  try {
    localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

function localRentReference(rentKey) {
  return `local:${encodeURIComponent(String(rentKey || ''))}`;
}

function mapLocalBorrowRent(email, record, rent) {
  const rentKey =
    rent.rentKey ||
    `${email}::${rent.listingId || ''}::${String(rent.startDate || '').slice(0, 10)}`;
  return {
    rentId: localRentReference(rentKey),
    listingId: String(rent.listingId == null ? '' : rent.listingId),
    bookTitle: rent.title || 'Catalog Book',
    borrowerId: email,
    borrowerName: record?.account?.name || email,
    borrowerEmail: rent.clientEmail || email,
    startDate: String(rent.startDate || '').slice(0, 10),
    endDate: String(rent.endDate || '').slice(0, 10),
    weeklyPrice: Number(rent.weeklyPrice || 0),
    totalPrice: Number(rent.totalPrice || 0),
    status: rent.status || 'Pending',
    source: 'local',
  };
}

/**
 * Client borrow checkout still stores its Rent rows in the local accounts
 * database because the backend has no client-facing "create rent" endpoint.
 * Include those rows when the Library Admin views the same browser so they are
 * visible alongside real API rentals instead of silently disappearing.
 */
function loadLocalBorrowRentals(libraryName) {
  const target = String(libraryName || '').trim().toLowerCase();
  if (!target) return [];
  const db = readLocalAccountsDb();
  const rows = [];
  Object.entries(db).forEach(([emailKey, record]) => {
    if (!record || !Array.isArray(record.rentals)) return;
    const email = String(record.account?.email || emailKey || '').trim().toLowerCase();
    record.rentals.forEach((rent) => {
      if (!rent || typeof rent !== 'object') return;
      const provider = String(rent.providerName || '').trim().toLowerCase();
      if (provider !== target) return;
      rows.push(mapLocalBorrowRent(email, record, rent));
    });
  });
  return rows;
}

function mergeLocalBorrowRentals(apiRentals, libraryName) {
  const rentals = Array.isArray(apiRentals) ? apiRentals : [];
  const localRentals = loadLocalBorrowRentals(libraryName);
  if (localRentals.length === 0) return rentals;

  const existingKeys = new Set(
    rentals.map((rent) =>
      [
        String(rent.listingId || ''),
        String(rent.startDate || '').slice(0, 10),
        String(rent.endDate || '').slice(0, 10),
        String(rent.borrowerEmail || '').trim().toLowerCase(),
      ].join('::')
    )
  );

  const uniqueLocal = localRentals.filter((rent) => {
    const key = [
      String(rent.listingId || ''),
      String(rent.startDate || '').slice(0, 10),
      String(rent.endDate || '').slice(0, 10),
      String(rent.borrowerEmail || '').trim().toLowerCase(),
    ].join('::');
    return !existingKeys.has(key);
  });

  return [...uniqueLocal, ...rentals];
}

function updateLocalBorrowRentStatus(rentRef, nextStatus) {
  const db = readLocalAccountsDb();
  let matched = false;

  Object.keys(db).forEach((emailKey) => {
    const record = db[emailKey];
    if (!record || !Array.isArray(record.rentals)) return;
    const email = String(record.account?.email || emailKey || '').trim().toLowerCase();
    const targetRef = String(rentRef?.rentId || '');
    const rent = record.rentals.find(
      (item) => mapLocalBorrowRent(email, record, item).rentId === targetRef
    );
    if (!rent) return;
    matched = true;

    rent.status = nextStatus;
    const orderStatusByRentStatus = {
      Pending: 'Paid',
      Active: 'Paid',
      Overdue: 'Paid',
      Returned: 'Returned',
      Rejected: 'Cancelled',
    };
    const orderStatus = orderStatusByRentStatus[nextStatus];
    if (orderStatus) {
      record.orders = (record.orders || []).map((order) => {
        const matchesOrder =
          rent.orderId &&
          (String(order.orderId || order.id || order.orderRef || '') ===
            String(rent.orderId));
        return matchesOrder ? { ...order, status: orderStatus } : order;
      });
    }
  });

  if (!matched) {
    throw new Error('Rental record not found.');
  }
  writeLocalAccountsDb(db);
  return { ...rentRef, status: nextStatus };
}

async function loadApiOrders() {
  const response = await libraryAdminRequest('/api/library-admin/orders');
  return mapOrdersResponse(response);
}

async function loadBackendDashboard(section, libraryId) {
  const parsedLibraryId = Number(libraryId);
  const overviewPath =
    Number.isInteger(parsedLibraryId) && parsedLibraryId > 0
      ? `/api/library-admin/overview?libraryId=${parsedLibraryId}`
      : '/api/library-admin/overview';
  const overviewResponse = await libraryAdminRequest(overviewPath);
  const data = {
    ...mapOverview(overviewResponse),
    books: [],
    catalogBooks: [],
    categories: [],
    listings: [],
    rents: [],
    orders: [],
  };

  const loadCatalog = async () => {
    const rawBooks = await libraryAdminRequest('/api/library-admin/catalog');
    return mapLibraryCatalogResponse(rawBooks);
  };
  const loadListings = async ({ includeUnlisted = false } = {}) => {
    const rawListings = await libraryAdminRequest('/api/library-admin/listings');
    return mapListingsResponse(rawListings, { includeUnlisted });
  };
  if (section === 'profile') {
    const profileResponse = await libraryAdminRequest('/api/library-admin/profile');
    const profile = mapLibraryProfile(profileResponse);
    data.library = profile.library;
    data.adminUser = profile.adminUser;
    return data;
  }

  if (section === 'catalog' || section === 'categories') {
    const [catalogData, listings] = await Promise.all([
      loadApiCatalogAndCategories({ includeUnlisted: section === 'catalog' }),
      section === 'catalog'
        ? loadListings({ includeUnlisted: true })
        : Promise.resolve([]),
    ]);
    if (section === 'catalog') {
      data.catalogBooks = catalogData.books;
    } else {
      data.books = catalogData.books;
    }
    data.categories = catalogData.categories;
    data.listings = listings;
  } else if (section === 'listings') {
    [data.books, data.listings] = await Promise.all([loadCatalog(), loadListings()]);
  } else if (section === 'borrowing') {
    data.rents = mergeLocalBorrowRentals(
      await loadApiRentals(),
      data.library?.name
    );
  } else if (section === 'orders') {
    data.orders = await loadApiOrders();
  } else if (section === 'overview' || section === 'reports') {
    const [books, listings, rentals, orders] = await Promise.all([
      loadCatalog(),
      loadListings(),
      loadApiRentals(),
      loadApiOrders(),
    ]);
    data.books = books;
    data.listings = listings;
    data.rents = mergeLocalBorrowRentals(rentals, data.library?.name);
    data.orders = orders;
  }

  return data;
}

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function createInitialLibraryDb() {
  const defaultLibId = 'lib-oakwood';
  const categories = [
    { categoryId: 'cat-1', categoryName: 'Art & Illustration', description: 'Watercolor, drawing, and studio sketchbooks.' },
    { categoryId: 'cat-2', categoryName: 'Science & Nature', description: 'Astronomy, botany, and natural history essays.' },
    { categoryId: 'cat-3', categoryName: 'Fiction & Novels', description: 'Literary fiction, epistolary works, and neighborhood tales.' },
    { categoryId: 'cat-4', categoryName: 'Architecture & Craft', description: 'Timber craft, bookbinding, and design monographs.' },
    { categoryId: 'cat-5', categoryName: 'Magazines & Journals', description: 'Quarterly craft and neighborhood periodicals.' },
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
    bookId: b.id,
    title: b.title,
    author: b.author,
    description: b.summary,
    digitalOrPhysical:
      b.modes.includes('read') && b.formats?.includes('Physical')
        ? 'Both'
        : b.modes.includes('read')
          ? 'Digital'
          : 'Physical',
    url: b.modes.includes('read')
      ? `https://reader.area.library/books/${b.id}`
      : '',
    categoryIds: [categoryByCatalogName[b.category] || 'cat-3'],
    coverTone: b.coverTone,
    createdOrder: idx + 1,
  }));

  const listings = BOOKS.map((b, idx) => ({
    listingId: `LST-${1001 + idx}`,
    libraryId: defaultLibId,
    bookId: b.id,
    price: b.buyPrice ?? 18,
    quantity: idx === 2 ? 0 : idx === 5 ? 1 : 3 + (idx % 4),
    status: idx === 2 ? 'Out of Stock' : 'Active',
    rentCapability: b.weeklyBorrowPrice !== undefined,
    rentPricePerWeek: b.weeklyBorrowPrice ?? 4,
    digitalAccessStatus: b.modes.includes('read') ? 'Active' : 'N/A',
  }));

  const rents = [
    {
      listingId: 'LST-1001',
      libraryId: defaultLibId,
      bookTitle: BOOKS[0].title,
      borrowerName: 'Clara Vance',
      borrowerEmail: '',
      startDate: offsetDate(-4),
      endDate: offsetDate(10),
      weeklyPrice: 4,
      totalPrice: 8,
      status: 'Active',
    },
    {
      listingId: 'LST-1004',
      libraryId: defaultLibId,
      bookTitle: BOOKS[3].title,
      borrowerName: 'Tomasz Kowalski',
      borrowerEmail: '',
      startDate: offsetDate(-17),
      endDate: offsetDate(-3),
      weeklyPrice: 7,
      totalPrice: 14,
      status: 'Overdue',
    },
    {
      listingId: 'LST-1006',
      libraryId: defaultLibId,
      bookTitle: BOOKS[5].title,
      borrowerName: 'Maren Solberg',
      borrowerEmail: '',
      startDate: offsetDate(1),
      endDate: offsetDate(15),
      weeklyPrice: 6,
      totalPrice: 12,
      status: 'Pending',
    },
    {
      listingId: 'LST-1006',
      libraryId: defaultLibId,
      bookTitle: BOOKS[5].title,
      borrowerName: 'Samir Patel',
      borrowerEmail: '',
      startDate: offsetDate(2),
      endDate: offsetDate(9),
      weeklyPrice: 6,
      totalPrice: 6,
      status: 'Active',
    },
    {
      listingId: 'LST-1007',
      libraryId: defaultLibId,
      bookTitle: BOOKS[6].title,
      borrowerName: 'Elena Rostova',
      borrowerEmail: '',
      startDate: offsetDate(-20),
      endDate: offsetDate(-13),
      weeklyPrice: 3,
      totalPrice: 3,
      status: 'Returned',
    },
  ];

  const orders = [
    {
      orderId: 'ORD-8801',
      libraryId: defaultLibId,
      clientName: 'Clara Vance',
      clientEmail: '',
      itemCount: 2,
      status: 'Completed',
      createdAt: offsetDate(-2),
      orderItems: [
        { orderItemId: 'OI-1', listingId: 'LST-1001', title: BOOKS[0].title, quantity: 1, unitPrice: 24 },
        { orderItemId: 'OI-2', listingId: 'LST-1005', title: BOOKS[4].title, quantity: 1, unitPrice: 19 },
      ],
      transaction: {
        transactionId: 'TXN-9910',
        paymentMethod: 'Card ·••• 4242',
        datetime: `${offsetDate(-2)} 14:22`,
        totalQuantity: 2,
        totalPrice: 43,
      },
    },
    {
      orderId: 'ORD-8802',
      libraryId: defaultLibId,
      clientName: 'Kenji Sato',
      clientEmail: '',
      itemCount: 1,
      status: 'Processing',
      createdAt: offsetDate(-1),
      orderItems: [
        { orderItemId: 'OI-3', listingId: 'LST-1002', title: BOOKS[1].title, quantity: 1, unitPrice: 28 },
      ],
      transaction: {
        transactionId: 'TXN-9914',
        paymentMethod: 'Reader Credit',
        datetime: `${offsetDate(-1)} 11:05`,
        totalQuantity: 1,
        totalPrice: 28,
      },
    },
    {
      orderId: 'ORD-8803',
      libraryId: defaultLibId,
      clientName: 'Nora Klein',
      clientEmail: '',
      itemCount: 1,
      status: 'Cancelled',
      createdAt: offsetDate(-5),
      orderItems: [
        { orderItemId: 'OI-4', listingId: 'LST-1008', title: BOOKS[7].title, quantity: 1, unitPrice: 14 },
      ],
      transaction: {
        transactionId: 'TXN-9899',
        paymentMethod: 'Card ·••• 8819',
        datetime: `${offsetDate(-5)} 16:40`,
        totalQuantity: 1,
        totalPrice: 14,
      },
    },
  ];

  return {
    libraries: {
      'lib-oakwood': {
        libraryId: 'lib-oakwood',
        name: 'Central Oakwood Library',
        phone: '(555) 284-2210',
        libraryLocation: '214 Elmwood Ave, Oakwood',
        openingHours: 'Mon–Sun · 8:00 AM – 9:00 PM',
      },
      'loc-oakwood': {
        libraryId: 'loc-oakwood',
        name: 'Central Oakwood Library',
        phone: '(555) 284-2210',
        libraryLocation: '214 Elmwood Ave, Oakwood',
        openingHours: 'Mon–Sun · 8:00 AM – 9:00 PM',
      },
      'loc-riverside': {
        libraryId: 'loc-riverside',
        name: 'Riverside Mezzanine Reading Hub',
        phone: '(555) 391-8840',
        libraryLocation: '88 Canal Walk, Riverside',
        openingHours: 'Tue–Sun · 9:00 AM – 10:00 PM',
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
        libraryId: 'lib-oakwood',
        title: 'Overdue Lending Alert',
        detail: `Light in Timber Rooms (${BOOKS[3].author}) is 3 days past due.`,
        time: '15m ago',
        read: false,
      },
      {
        id: 'lib-n2',
        libraryId: 'lib-oakwood',
        title: 'Out of Stock Listing',
        detail: `${BOOKS[2].title} (LST-1003) has 0 physical copies remaining.`,
        time: '1h ago',
        read: false,
      },
      {
        id: 'lib-n3',
        libraryId: 'lib-oakwood',
        title: 'Pending Borrow Request',
        detail: 'Maren Solberg requested The Botanical Sketchbook.',
        time: '3h ago',
        read: false,
      },
    ],
    activity: [
      { id: 'la-1', libraryId: 'lib-oakwood', message: 'Checked out Cosmos & Quiet Hours to Order #ORD-8802', time: 'Today, 11:05 AM' },
      { id: 'la-2', libraryId: 'lib-oakwood', message: 'Flagged overdue return (Light in Timber Rooms · Tomasz Kowalski)', time: 'Today, 09:00 AM' },
      { id: 'la-3', libraryId: 'lib-oakwood', message: 'Updated digital reader URL for Modern Watercolor Studies', time: 'Yesterday' },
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
  setViewAsAdminContext(adminId) {
    viewAsAdminId = String(adminId || '').trim();
  },

  clearViewAsAdminContext() {
    viewAsAdminId = '';
  },

  isBackendMode(account) {
    return isLibraryAdminApiMode(account);
  },

  async loadCatalogAndCategories(account) {
    if (!isLibraryAdminApiMode(account)) {
      throw new Error('Catalog data requires a backend Library Admin session.');
    }
    return loadApiCatalogAndCategories();
  },

  async loadRentalListings(account) {
    if (!isLibraryAdminApiMode(account)) {
      throw new Error('Listing data requires a backend Library Admin session.');
    }
    const response = await libraryAdminRequest('/api/library-admin/listings');
    return mapListingsResponse(response);
  },

  async loadRentals(account) {
    if (!isLibraryAdminApiMode(account)) {
      throw new Error('Rental data requires a backend Library Admin session.');
    }
    const apiRentals = await loadApiRentals();
    const resolvedAccount = account || getStoredApiAccount();
    return mergeLocalBorrowRentals(
      apiRentals,
      resolvedAccount?.assignedLibraryName
    );
  },

  async loadOrders(account) {
    if (!isLibraryAdminApiMode(account)) {
      throw new Error('Orders require a backend Library Admin session.');
    }
    return loadApiOrders();
  },

  async loadDashboard(
    libraryId = 'lib-oakwood',
    { simulateError = false, section = 'overview', account } = {}
  ) {
    if (isLibraryAdminApiMode(account)) {
      return loadBackendDashboard(section, libraryId);
    }
    if (section === 'catalog') {
      throw new Error('Catalog data requires a backend Library Admin session.');
    }
    if (section === 'orders') {
      throw new Error('Orders require a backend Library Admin session.');
    }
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
      lib.libraryId === 'lib-oakwood' || lib.libraryId === 'loc-oakwood';
    const matchBranch = (item) =>
      item.libraryId === lib.libraryId || (isDefaultBranch && !item.libraryId);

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
    const id = String(payload.libraryId || `lib-${Date.now().toString(36)}`).trim();
    const isBuiltIn = [
      'lib-oakwood',
      'lib-riverside',
      'lib-oldtown',
      'loc-oakwood',
      'loc-riverside',
    ].includes(id);
    const existing = db.libraries[id];
    const primaryLocation = String(
      payload.libraryLocation || existing?.libraryLocation || 'Main Street'
    ).trim();
    const locations = Array.isArray(payload.locations)
      ? payload.locations.map((location) => String(location || '').trim()).filter(Boolean)
      : existing?.locations || [primaryLocation];
    const nextLib = {
      libraryId: id,
      name: String(payload.name || existing?.name || 'Neighborhood Library').trim(),
      phone: String(payload.phone || existing?.phone || '(555) 284-1000').trim(),
      libraryLocation: primaryLocation,
      locations: locations.length ? locations : [primaryLocation],
      openingHours: String(
        payload.openingHours || existing?.openingHours || 'Mon–Sat · 9:00 AM – 8:00 PM'
      ).trim(),
      isNewVenue: existing?.isNewVenue ?? !isBuiltIn,
    };
    db.libraries[id] = nextLib;
    if (!existing && !isBuiltIn) {
      db.activity = [
        {
          id: `la-${Date.now().toString(36)}`,
          libraryId: id,
          message: `Branch "${nextLib.name}" approved & opened by System Admin`,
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
      libraryId: notif.libraryId || 'lib-oakwood',
      title: notif.title || 'System Admin Update',
      detail: notif.detail || '',
      time: notif.time || 'Just now',
      read: false,
    };
    db.notifications = [entry, ...(db.notifications || [])].slice(0, 50);
    saveDb(db);
    return entry;
  },

  async updateLibraryProfile(libraryId, updates, account) {
    if (isLibraryAdminApiMode(account)) {
      return libraryAdminRequest('/api/library-admin/profile/library', {
        method: 'PUT',
        body: toUpdateLibraryDetailsRequest(updates),
      });
    }
    await delay(140);
    const db = loadDb();
    const targetId = db.libraries[libraryId] ? libraryId : 'lib-oakwood';
    const location = String(updates.libraryLocation || '').trim();
    const submittedLocations = Array.isArray(updates.locations)
      ? updates.locations.map((entry) => String(entry || '').trim()).filter(Boolean)
      : (db.libraries[targetId].locations || []).slice(1);
    const locations = [
      location,
      ...submittedLocations.filter((entry) => entry !== location),
    ].filter((entry, index, entries) => entry && entries.indexOf(entry) === index);
    db.libraries[targetId] = {
      ...db.libraries[targetId],
      name: String(updates.name || '').trim(),
      phone: String(updates.phone || '').trim(),
      libraryLocation: location,
      locations: locations,
      openingHours: String(updates.openingHours || '').trim(),
    };
    db.activity = [
      {
        id: `la-${Date.now()}`,
        libraryId: targetId,
        message: `Updated library profile (${db.libraries[targetId].name})`,
        time: 'Just now',
      },
      ...(db.activity || []),
    ].slice(0, 50);
    saveDb(db);
    venueRegistry.upsertApprovedLibrary(db.libraries[targetId]);
    return db.libraries[targetId];
  },

  async updateAdminDetails(updates, account) {
    if (!isLibraryAdminApiMode(account)) {
      throw new Error('Administrator profile updates require a backend Library Admin session.');
    }
    return libraryAdminRequest('/api/library-admin/profile/admin', {
      method: 'PUT',
      body: toUpdateAdminDetailsRequest(updates),
    });
  },

  async changeAdminPassword(payload, account) {
    if (!isLibraryAdminApiMode(account)) {
      throw new Error('Password updates require a backend Library Admin session.');
    }
    return libraryAdminRequest('/api/library-admin/profile/change-password', {
      method: 'PUT',
      body: toChangePasswordRequest(payload),
    });
  },

  async saveBook(
    bookPayload,
    existingBookId = null,
    libraryId = 'lib-oakwood',
    listingPayload = null,
    account
  ) {
    if (isLibraryAdminApiMode(account)) {
      if (existingBookId) {
        const bookId = apiId(existingBookId, 'book');
        return libraryAdminRequest(`/api/library-admin/catalog/${bookId}`, {
          method: 'PUT',
          body: toUpdateBookRequest(bookId, bookPayload),
        });
      }
      return libraryAdminRequest('/api/library-admin/catalog', {
        method: 'POST',
        body: toCreateBookRequest(bookPayload, listingPayload),
      });
    }
    await delay(150);
    const db = loadDb();
    if (existingBookId) {
      db.books = db.books.map((b) =>
        b.bookId === existingBookId ? { ...b, ...bookPayload } : b
      );
      db.rents = db.rents.map((r) => {
        const l = db.listings.find((x) => x.listingId === r.listingId);
        return l && l.bookId === existingBookId
          ? { ...r, bookTitle: bookPayload.title }
          : r;
      });
    } else {
      const bookId = `book-${Date.now()}`;
      const newBook = {
        bookId: bookId,
        ...bookPayload,
        coverTone: '#526B40',
      };
      db.books = [newBook, ...db.books];

      const existingIds = new Set(db.listings.map((l) => l.listingId));
      let listingId = `LST-${Math.floor(1100 + Math.random() * 8800)}`;
      while (existingIds.has(listingId)) {
        listingId = `LST-${Math.floor(1100 + Math.random() * 8800)}`;
      }

      const isDigitalOnly = bookPayload.digitalOrPhysical === 'Digital';
      const quantity = isDigitalOnly
        ? null
        : listingPayload?.quantity !== undefined && listingPayload?.quantity !== null
          ? Number(listingPayload.quantity)
          : 4;
      const price =
        listingPayload?.price !== undefined ? Number(listingPayload.price) : 20;
      const rentCapability = listingPayload
        ? Boolean(listingPayload.rentCapability)
        : !isDigitalOnly;
      const rentPrice = rentCapability
        ? Number(listingPayload?.rentPricePerWeek ?? 5)
        : null;
      const requestedStatus = listingPayload?.status;
      const status =
        !isDigitalOnly && Number(quantity) === 0
          ? 'Out of Stock'
          : requestedStatus === 'Out of Stock'
            ? 'Out of Stock'
            : 'Active';

      db.listings = [
        {
          listingId: listingId,
          libraryId: libraryId || 'lib-oakwood',
          bookId: bookId,
          price: price,
          quantity: quantity,
          status: status,
          rentCapability: rentCapability,
          rentPricePerWeek: rentPrice,
          digitalAccessStatus:
            bookPayload.digitalOrPhysical === 'Physical' ? 'N/A' : 'Active',
        },
        ...db.listings,
      ];
    }
    db.activity = [
      {
        id: `la-${Date.now()}`,
        libraryId: libraryId || 'lib-oakwood',
        message: `${existingBookId ? 'Updated' : 'Added'} book "${bookPayload.title}"`,
        time: 'Just now',
      },
      ...(db.activity || []),
    ].slice(0, 50);
    saveDb(db);
    return db;
  },

  async deleteBook(bookId, account) {
    if (isLibraryAdminApiMode(account)) {
      return libraryAdminRequest(
        `/api/library-admin/catalog/${apiId(bookId, 'book')}`,
        { method: 'DELETE' }
      );
    }
    await delay(130);
    const db = loadDb();
    const target = db.books.find((b) => b.bookId === bookId);
    db.books = db.books.filter((b) => b.bookId !== bookId);
    db.listings = db.listings.filter((l) => l.bookId !== bookId);
    db.activity = [
      {
        id: `la-${Date.now()}`,
        message: `Removed book "${target?.title || bookId}" from catalog`,
        time: 'Just now',
      },
      ...(db.activity || []),
    ].slice(0, 30);
    saveDb(db);
    return db;
  },

  async updateListing(listingId, updates, account) {
    if (isLibraryAdminApiMode(account)) {
      return libraryAdminRequest('/api/library-admin/listings', {
        method: 'PUT',
        body: toUpdateListingRequest(listingId, updates),
      });
    }
    await delay(120);
    const db = loadDb();
    db.listings = db.listings.map((l) => {
      if (l.listingId !== listingId) return l;
      const qty = updates.quantity !== undefined ? Number(updates.quantity) : l.quantity;
      const status = qty <= 0 ? 'Out of Stock' : updates.status || (l.status === 'Out of Stock' ? 'Active' : l.status);
      return {
        ...l,
        ...updates,
        quantity: Math.max(0, qty),
        status: status,
      };
    });
    saveDb(db);
    return db.listings;
  },

  async bulkUpdateListings(listingIds, action, currentListings = [], account) {
    if (isLibraryAdminApiMode(account)) {
      const currentById = new Map(
        currentListings.map((listing) => [String(listing.listingId), listing])
      );
      const results = await Promise.allSettled(
        listingIds.map((listingId) => {
          const current = currentById.get(String(listingId));
          if (!current) {
            throw new Error(`Listing ${listingId} is not available for bulk update.`);
          }
          const quantity =
            action === 'restock'
              ? Number(current.quantity || 0) + 3
              : Number(current.quantity || 0);
          const status =
            action === 'pause'
              ? 'Paused'
              : quantity <= 0
                ? 'Out of Stock'
                : 'Active';
          return libraryAdminService.updateListing(
            listingId,
            { ...current, quantity, status },
            account
          );
        })
      );
      const failures = results.filter((result) => result.status === 'rejected');
      if (failures.length) {
        const messages = failures
          .map((result) => result.reason?.message)
          .filter(Boolean);
        throw new Error(
          `Updated ${results.length - failures.length} of ${results.length} listings. ${messages.join(' ')}`
        );
      }
      return results.map((result) => result.value);
    }
    await delay(140);
    const db = loadDb();
    db.listings = db.listings.map((l) => {
      if (!listingIds.includes(l.listingId)) return l;
      if (action === 'pause') return { ...l, status: 'Paused' };
      if (action === 'activate') {
        return { ...l, status: l.quantity > 0 ? 'Active' : 'Out of Stock' };
      }
      if (action === 'restock') {
        return { ...l, quantity: l.quantity + 3, status: 'Active' };
      }
      return l;
    });
    saveDb(db);
    return db.listings;
  },

  async saveCategory(payload, existingId = null, account) {
    if (isLibraryAdminApiMode(account)) {
      return existingId
        ? libraryAdminRequest('/api/library-admin/Categories', {
            method: 'PUT',
            body: toUpdateCategoryRequest(existingId, payload),
          })
        : libraryAdminRequest('/api/library-admin/Categories', {
            method: 'POST',
            body: toCreateCategoryRequest(payload),
          });
    }
    await delay(120);
    const db = loadDb();
    if (existingId) {
      db.categories = db.categories.map((c) =>
        c.categoryId === existingId ? { ...c, ...payload } : c
      );
    } else {
      db.categories = [
        ...db.categories,
        { categoryId: `cat-${Date.now()}`, ...payload },
      ];
    }
    saveDb(db);
    return db.categories;
  },

  async deleteCategory(categoryId, account) {
    if (isLibraryAdminApiMode(account)) {
      return libraryAdminRequest(
        `/api/library-admin/Categories/${apiId(categoryId, 'category')}`,
        { method: 'DELETE' }
      );
    }
    await delay(120);
    const db = loadDb();
    db.categories = db.categories.filter((c) => c.categoryId !== categoryId);
    db.books = db.books.map((b) => ({
      ...b,
      categoryIds: (b.categoryIds || []).filter((id) => id !== categoryId),
    }));
    saveDb(db);
    return db;
  },

  isSameRent(a, b) {
    if (!a || !b) return false;
    const aBorrower = String(a.borrowerEmail || a.borrowerName || '').trim().toLowerCase();
    const bBorrower = String(b.borrowerEmail || b.borrowerName || '').trim().toLowerCase();
    return (
      aBorrower === bBorrower &&
      a.listingId === b.listingId &&
      a.startDate === b.startDate
    );
  },

  /**
   * Conflict detection: checks overlapping Active/Overdue rents on the same Listing_ID
   * against available Quantity.
   */
  checkRentConflict(db, rentRecord) {
    const listing = db.listings.find((l) => l.listingId === rentRecord.listingId);
    if (!listing) return 'Listing not found.';
    if (!listing.rentCapability) return 'Rent capability is disabled for this listing.';
    if (listing.quantity <= 0) return 'Out of stock: 0 copies available for lending.';

    const overlappingCount = db.rents.filter(
      (r) =>
        !this.isSameRent(r, rentRecord) &&
        r.listingId === rentRecord.listingId &&
        (r.status === 'Active' || r.status === 'Overdue') &&
        datesOverlap(r.startDate, r.endDate, rentRecord.startDate, rentRecord.endDate)
    ).length;

    if (overlappingCount >= listing.quantity) {
      return `Borrowing conflict: all ${listing.quantity} cop${listing.quantity === 1 ? 'y is' : 'ies are'} already lent out during ${rentRecord.startDate} – ${rentRecord.endDate}.`;
    }
    return '';
  },

  async updateRentStatus(rentRef, nextStatus, account) {
    if (isLibraryAdminApiMode(account)) {
      if (
        rentRef?.source === 'local' ||
        !/^\d+$/.test(String(rentRef?.rentId ?? ''))
      ) {
        return updateLocalBorrowRentStatus(rentRef, nextStatus);
      }
      const rentId = apiId(rentRef.rentId, 'rental');
      const actionByStatus = {
        Active: 'approve',
        Rejected: 'reject',
        Returned: 'return',
      };
      const action = actionByStatus[nextStatus];
      if (!action) {
        throw new Error(`Unsupported rental status: ${nextStatus}.`);
      }
      return libraryAdminRequest(
        `/api/library-admin/rentals/${rentId}/${action}`,
        { method: 'PUT' }
      );
    }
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
      this.isSameRent(r, rentRef) ? { ...r, status: nextStatus } : r
    );
    db.activity = [
      {
        id: `la-${Date.now()}`,
        message: `Marked rental for "${target.bookTitle}" (${target.borrowerName}) as ${nextStatus}`,
        time: 'Just now',
      },
      ...(db.activity || []),
    ].slice(0, 30);
    saveDb(db);
    return db;
  },

  async createRentRecord(payload, libraryId = 'lib-oakwood', account) {
    if (isLibraryAdminApiMode(account)) {
      return libraryAdminRequest('/api/library-admin/rentals/walk-in', {
        method: 'POST',
        body: toCreateWalkInRentRequest(payload),
      });
    }
    await delay(150);
    const db = loadDb();
    const listing = db.listings.find((l) => l.listingId === payload.listingId);
    const book = db.books.find((b) => b.bookId === listing?.bookId);
    const newRent = {
      listingId: payload.listingId,
      libraryId: libraryId || listing?.libraryId || 'lib-oakwood',
      bookTitle: book?.title || 'Catalog Book',
      borrowerName: payload.borrowerName.trim(),
      borrowerEmail: payload.borrowerEmail.trim(),
      startDate: payload.startDate,
      endDate: payload.endDate,
      weeklyPrice: listing?.rentPricePerWeek ?? 4,
      totalPrice: Number(payload.totalPrice || listing?.rentPricePerWeek || 4),
      status: 'Active',
    };
    const conflictMsg = this.checkRentConflict(db, newRent);
    if (conflictMsg) throw new Error(conflictMsg);
    db.rents = [newRent, ...db.rents];
    saveDb(db);
    return db;
  },

  async cancelOrder(orderId, account) {
    if (isLibraryAdminApiMode(account)) {
      return libraryAdminRequest(
        `/api/library-admin/orders/${apiId(orderId, 'order')}/cancel`,
        { method: 'PUT' }
      );
    }
    await delay(140);
    const db = loadDb();
    db.orders = db.orders.map((o) =>
      o.orderId === orderId ? { ...o, status: 'Cancelled' } : o
    );
    db.activity = [
      { id: `la-${Date.now()}`, message: `Cancelled Order ${orderId}`, time: 'Just now' },
      ...(db.activity || []),
    ].slice(0, 30);
    saveDb(db);
    return db;
  },

  async getOrderById(orderId, account) {
    if (!isLibraryAdminApiMode(account)) {
      const db = loadDb();
      const order = db.orders.find((item) => String(item.orderId) === String(orderId));
      if (!order) throw new Error(`Order ${orderId} was not found.`);
      return order;
    }
    const response = await libraryAdminRequest(
      `/api/library-admin/orders/${apiId(orderId, 'order')}`
    );
    return mapOrder(response);
  },

  markAllNotificationsRead(libraryId = 'lib-oakwood') {
    const db = loadDb();
    const isDefaultBranch =
      libraryId === 'lib-oakwood' || libraryId === 'loc-oakwood';
    db.notifications = (db.notifications || []).map((n) => {
      const match = n.libraryId === libraryId || (isDefaultBranch && !n.libraryId);
      return match ? { ...n, read: true } : n;
    });
    saveDb(db);
    return db.notifications.filter(
      (n) => n.libraryId === libraryId || (isDefaultBranch && !n.libraryId)
    );
  },
};
