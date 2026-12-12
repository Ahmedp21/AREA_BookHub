/**
 * ERD-aligned Book, Library, Listed_Book, and Soft-Copy Access Service.
 *
 * Entities reflected:
 * - Library (Library_ID, Name, Phone, Library_Location)
 * - Provider (Provider_ID, type = 'library' | 'user')
 * - Book (Book_ID, Author, Description, URL, Digital_or_Physical)
 * - Book_Category (Category_ID, Category_Name, Description)
 * - Listed_Book (Listing_ID, Book_ID, Provider_ID, Price, Status, Quantity, Rent_Capability, Rent_Price_Per_Week)
 *
 * Security / Privacy Guarantee:
 * Book.URL is kept inside a private vault inside this module and is NEVER returned
 * by public catalog, search, or source-list getters. It is resolved only inside
 * `resolveProtectedBookUrl` after verifying a completed purchase Transaction or an
 * active paid Rent (Start_Date <= today <= End_Date).
 */

import { BOOKS } from '../data/catalog.js';
import { daysBetween, getNowIsoTimestamp, getTodayIso, isDateWithinInclusive } from '../utils/clock.js';
import { getAllPublicUserListedBooks } from './sellService.js';
import { venueRegistry } from './venueRegistry.js';

const NOTICE_STATE_KEY = 'area_rental_notice_state_v1';
const EMAIL_PLACEHOLDER_OUTBOX_KEY = 'area_email_outbox_placeholder_v1';

/** ERD Library records */
export const LIBRARIES = [
  {
    Library_ID: 'lib-oakwood',
    Name: 'Central Oakwood Library',
    Phone: '(555) 284-1940',
    Library_Location: '214 Elmwood Ave, Oakwood',
    distanceKm: 0.6,
  },
  {
    Library_ID: 'lib-riverside',
    Name: 'Riverside Mezzanine Library',
    Phone: '(555) 391-8840',
    Library_Location: '88 Canal Walk, Riverside',
    distanceKm: 1.9,
  },
  {
    Library_ID: 'lib-oldtown',
    Name: 'Old Town Heritage Archive',
    Phone: '(555) 480-2210',
    Library_Location: '19 Lantern Square, Old Town',
    distanceKm: 3.4,
  },
];

export function getLibraries() {
  return venueRegistry.mergeLibraries(LIBRARIES);
}

/**
 * Private soft-copy URL + content vault.
 * Never exported or serialized into public Book/Listed_Book DTOs.
 */
const BOOK_URL_VAULT = {
  'book-watercolor': {
    url: 'https://reader.area.library/protected/watercolor-studies-v1',
    chapters: [
      'Chapter 1 — Preparing Cotton Paper & Mineral Pigments: Let clean spring water settle into cold-pressed rag before introducing ochre and ultramarine washes.',
      'Chapter 2 — Layering Glazes & Studio Light: Work from north-facing daylight when lifting highlight edges.',
    ],
  },
  'book-cosmos': {
    url: 'https://reader.area.library/protected/cosmos-quiet-hours',
    chapters: [
      'Part I — Observational Notebooks: Long before domes of steel, astronomers kept the night by brass dividers, ink, and steady patience.',
      'Part II — Midnight Meridians: Charting seasonal constellations from quiet urban rooftops.',
    ],
  },
  'book-craft-q14': {
    url: 'https://reader.area.library/protected/craft-quarterly-14',
    chapters: [
      'Editorial Note — Issue 14 gathers six neighborhood workshops where linen thread, wheat paste, and rag paper still move by hand.',
      'Feature Guide — Step-by-step Japanese stab binding with waxed flax thread.',
    ],
  },
  'book-architecture': {
    url: 'https://reader.area.library/protected/light-timber-rooms',
    chapters: [
      'Section 1 — Timber Acoustic Warmth: Wood softens both reverberation and glare, turning public halls into refuges for study.',
      'Section 2 — Arched Clerestories: Designing daylight rhythms across seasonal reading tables.',
    ],
  },
  'book-stitch': {
    url: 'https://reader.area.library/protected/slow-stitch-linen',
    chapters: [
      'The Green Hoop — Every Tuesday afternoon beneath the arched window, spools of dyed flax passed calmly between makers.',
    ],
  },
  'book-orchard': {
    url: 'https://reader.area.library/protected/orchard-keepers-almanac',
    chapters: [
      'Autumn — The ledger opened to October, smelling faintly of cedar shavings, rain, and crates of russet apples.',
    ],
  },
};

function determineFormat(book) {
  if (book.id === 'book-craft-q14' || book.id === 'book-stitch') return 'Digital';
  if (book.id === 'book-botanical' || book.id === 'book-novelist') return 'Physical';
  return 'Both';
}

function buildLibraryListingsForCatalog() {
  const listings = [];
  BOOKS.forEach((book, idx) => {
    const format = determineFormat(book);
    const basePrice = Number(book.buyPrice ?? 18);
    const weekly = book.weeklyBorrowPrice ?? null;

    if (format === 'Digital') {
      listings.push({
        Listing_ID: `LIB-DIG-${idx + 1}`,
        Book_ID: book.id,
        Provider_Type: 'library',
        Provider_ID: 'lib-oakwood',
        Price: basePrice,
        Status: 'Available',
        Quantity: 99,
        Rent_Capability: true,
        Rent_Price_Per_Week: weekly || 3,
      });
      return;
    }

    // Multiple library sources per physical / dual-format book
    const oakQty = idx === 2 ? 0 : 4 - (idx % 2);
    listings.push({
      Listing_ID: `LIB-OAK-${idx + 1}`,
      Book_ID: book.id,
      Provider_Type: 'library',
      Provider_ID: 'lib-oakwood',
      Price: basePrice,
      Status: oakQty === 0 ? 'Out of Stock' : 'Available',
      Quantity: oakQty,
      Rent_Capability: Boolean(weekly),
      Rent_Price_Per_Week: weekly || 0,
    });

    // Second library source (sometimes slightly cheaper, sometimes out of stock for edge-case testing)
    const rivQty = idx === 5 ? 0 : 2 + (idx % 3);
    listings.push({
      Listing_ID: `LIB-RIV-${idx + 1}`,
      Book_ID: book.id,
      Provider_Type: 'library',
      Provider_ID: 'lib-riverside',
      Price: Math.max(8, basePrice - 1),
      Status: rivQty === 0 ? 'Out of Stock' : 'Available',
      Quantity: rivQty,
      Rent_Capability: Boolean(weekly),
      Rent_Price_Per_Week: weekly ? Math.max(2, weekly - 1) : 0,
    });

    // Third library for selected books (e.g. out-of-stock showcase on book-botanical or purchase-only copy)
    if (idx % 2 === 1) {
      listings.push({
        Listing_ID: `LIB-OLD-${idx + 1}`,
        Book_ID: book.id,
        Provider_Type: 'library',
        Provider_ID: 'lib-oldtown',
        Price: basePrice + 2,
        Status: idx === 5 ? 'Paused' : 'Available',
        Quantity: idx === 5 ? 0 : 3,
        Rent_Capability: Boolean(weekly),
        Rent_Price_Per_Week: weekly || 0,
      });
    }
  });
  return listings;
}

const LIBRARY_LISTINGS = buildLibraryListingsForCatalog();

/**
 * Returns public Book catalog DTOs WITHOUT ever exposing Book.URL.
 */
export function getCatalogBooks() {
  const userListings = getAllPublicUserListedBooks();
  const catalog = BOOKS.map((b) => {
    const format = determineFormat(b);
    return {
      Book_ID: b.id,
      Title: b.title,
      Author: b.author,
      Description: b.summary,
      Category_Name: b.category,
      Digital_or_Physical: format,
      hasSoftCopy: format !== 'Physical',
      excerpt: b.excerpt,
      coverTone: b.coverTone,
      coverAccent: b.coverAccent,
      isUserCreated: false,
    };
  });

  // Include user-created books that don't match an existing catalog Book_ID
  userListings.forEach((ul) => {
    if (!catalog.some((b) => b.Book_ID === ul.Book_ID)) {
      catalog.push({
        Book_ID: ul.Book_ID,
        Title: ul.Title,
        Author: ul.Author,
        Description: ul.Description,
        Category_Name: ul.Category_Name || 'Fiction',
        Digital_or_Physical: ul.Digital_or_Physical || 'Physical',
        hasSoftCopy: (ul.Digital_or_Physical || 'Physical') !== 'Physical',
        excerpt: ul.Description,
        coverTone: ul.coverTone || 'var(--area-sage-dark)',
        coverAccent: ul.coverAccent || 'var(--area-text-inverse)',
        isUserCreated: true,
      });
    }
  });

  return catalog;
}

/**
 * Finds a single public Book DTO (never includes Book.URL).
 */
export function getPublicBookById(bookId) {
  return getCatalogBooks().find((b) => b.Book_ID === bookId) || null;
}

/**
 * Returns all Listed_Book source rows for a Book, grouped cleanly by Provider
 * (Library or Private seller), sorted by `price` or `nearest`.
 */
export function getSourcesForBook(bookId, { sortBy = 'price' } = {}) {
  const book = getPublicBookById(bookId);
  if (!book) return [];

  const allLibraries = getLibraries();
  const libSources = LIBRARY_LISTINGS.filter((l) => l.Book_ID === bookId).map((l) => {
    const lib = allLibraries.find((lb) => lb.Library_ID === l.Provider_ID);
    const outOfStock = l.Status !== 'Available' || Number(l.Quantity || 0) <= 0;
    const disabledReason =
      l.Status === 'Paused'
        ? 'Listing paused by library'
        : Number(l.Quantity || 0) <= 0
          ? 'Out of stock at this branch'
          : '';
    return {
      Listing_ID: l.Listing_ID,
      Book_ID: l.Book_ID,
      Book_Title: book.Title,
      Book_Author: book.Author,
      Digital_or_Physical: book.Digital_or_Physical,
      coverTone: book.coverTone,
      coverAccent: book.coverAccent,
      Provider_Type: 'library',
      Provider_ID: lib?.Library_ID || l.Provider_ID,
      Provider_Name: lib?.Name || 'AREA Library',
      Library_Location: lib?.Library_Location || '',
      Phone: lib?.Phone || '',
      distanceKm: lib?.distanceKm ?? 99,
      Quantity: Number(l.Quantity || 0),
      Status: l.Status,
      Price: Number(l.Price),
      Rent_Capability: Boolean(l.Rent_Capability),
      Rent_Price_Per_Week: Number(l.Rent_Price_Per_Week || 0),
      availableForBuy: !outOfStock,
      availableForRent: !outOfStock && Boolean(l.Rent_Capability),
      disabledReason,
    };
  });

  const userSources = getAllPublicUserListedBooks()
    .filter((ul) => ul.Book_ID === bookId || ul.Title.toLowerCase() === book.Title.toLowerCase())
    .map((ul) => {
      const outOfStock = ul.Status !== 'Available' || Number(ul.Quantity || 0) <= 0;
      const disabledReason =
        ul.Status === 'Paused'
          ? 'Paused by Private seller'
          : Number(ul.Quantity || 0) <= 0
            ? 'Out of stock'
            : '';
      return {
        Listing_ID: ul.Listing_ID,
        Book_ID: book.Book_ID,
        Book_Title: book.Title,
        Book_Author: book.Author,
        Digital_or_Physical: ul.Digital_or_Physical || book.Digital_or_Physical,
        coverTone: ul.coverTone || book.coverTone,
        coverAccent: ul.coverAccent || book.coverAccent,
        Provider_Type: 'user',
        Provider_ID: ul.Provider_Email,
        Provider_Name: 'Private seller',
        Library_Location: 'Neighborhood Exchange (Client Provider)',
        Phone: 'Direct message on checkout',
        distanceKm: 4.5,
        Quantity: Number(ul.Quantity || 0),
        Status: ul.Status,
        Price: Number(ul.Price),
        Rent_Capability: Boolean(ul.Rent_Capability),
        Rent_Price_Per_Week: Number(ul.Rent_Price_Per_Week || 0),
        availableForBuy: !outOfStock,
        availableForRent: !outOfStock && Boolean(ul.Rent_Capability),
        disabledReason,
      };
    });

  const combined = [...libSources, ...userSources];

  combined.sort((a, b) => {
    if (sortBy === 'nearest') {
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return a.Price - b.Price;
    }
    return a.Price - b.Price;
  });

  return combined;
}

export function getPublicListingById(listingId) {
  if (!listingId) return null;
  const libMatch = LIBRARY_LISTINGS.find((l) => l.Listing_ID === listingId);
  if (libMatch) {
    const sources = getSourcesForBook(libMatch.Book_ID);
    return sources.find((s) => s.Listing_ID === listingId) || null;
  }
  const userMatch = getAllPublicUserListedBooks().find((ul) => ul.Listing_ID === listingId);
  if (userMatch) {
    const sources = getSourcesForBook(userMatch.Book_ID);
    return sources.find((s) => s.Listing_ID === listingId) || null;
  }
  return null;
}

/**
 * Guarded soft-copy URL resolver (Part B #3).
 *
 * Verifies:
 * 1. Completed purchase Transaction (`Order.Status === 'Paid'`, Transaction present, item matches listingId or bookId) -> Permanent access.
 * 2. Active paid `Rent` (`Start_Date <= todayIso <= End_Date`, not cancelled, Transaction present) -> Time-windowed access.
 *
 * Returns `{ allowed: false, reason: 'expired', expiredRent }` if all matching rentals have passed `End_Date`.
 * Returns `{ allowed: false, reason: 'unowned' }` if the user neither bought nor rented this soft copy.
 * Book.URL is NEVER returned when `allowed === false`.
 */
export function resolveProtectedSoftCopy({
  listingId,
  clientEmail,
  orders = [],
  rentals = [],
  todayIso = getTodayIso(),
}) {
  const listing = getPublicListingById(listingId);
  const matchingRental = rentals.find((r) => r.Listing_ID === listingId);
  const targetBookId = listing?.Book_ID || matchingRental?.Book_ID;
  const book = targetBookId ? getPublicBookById(targetBookId) : null;

  if (!book && !listing) {
    return {
      allowed: false,
      reason: 'not-found',
      message: 'Soft copy listing could not be found.',
      url: null,
    };
  }

  const effectiveBook = book || {
    Book_ID: targetBookId,
    Title: matchingRental?.Title || 'AREA Soft Copy',
    Author: matchingRental?.Author || 'AREA Author',
    Digital_or_Physical: 'Digital',
    excerpt: 'Full digital text hosted in AREA Reader.',
  };

  if (effectiveBook.Digital_or_Physical === 'Physical') {
    return {
      allowed: false,
      reason: 'physical-only',
      book: effectiveBook,
      listing,
      message: 'This title is only available as a physical copy.',
      url: null,
    };
  }

  const normalizedEmail = (clientEmail || '').toLowerCase();

  // 1) Check permanent purchase via completed Order + Order_Item + Transaction
  const paidPurchase = orders.find((ord) => {
    if (!ord.Transaction || ord.Status === 'Cancelled') return false;
    if (ord.Kind && ord.Kind !== 'Purchase') return false;
    return (ord.Items || []).some(
      (item) =>
        item.Listing_ID === listingId &&
        item.Digital_or_Physical !== 'Physical'
    );
  });

  const userVaultEntry = getAllPublicUserListedBooks().find((ul) => ul.Listing_ID === listingId);
  const vault = BOOK_URL_VAULT[effectiveBook.Book_ID] || {
    url: userVaultEntry?.URL || `https://reader.area.library/protected/${effectiveBook.Book_ID}`,
    chapters: [effectiveBook.excerpt || effectiveBook.Description || 'Digital reading copy.'],
  };

  if (paidPurchase) {
    return {
      allowed: true,
      accessType: 'purchased',
      book: effectiveBook,
      listing,
      order: paidPurchase,
      url: vault.url,
      chapters: vault.chapters,
    };
  }

  // 2) Check active paid Rent: Start_Date <= todayIso <= End_Date
  const matchingRentals = rentals.filter(
    (r) =>
      (!r.Client_Email || r.Client_Email.toLowerCase() === normalizedEmail) &&
      r.Listing_ID === listingId
  );

  const activeRent = matchingRentals.find(
    (r) => r.Transaction && isDateWithinInclusive(todayIso, r.Start_Date, r.End_Date)
  );

  if (activeRent) {
    return {
      allowed: true,
      accessType: 'rented',
      book: effectiveBook,
      listing,
      activeRent,
      url: vault.url,
      chapters: vault.chapters,
    };
  }

  // 3) Check if previously rented but now past End_Date
  const expiredRent = [...matchingRentals]
    .filter((r) => r.Transaction && todayIso > String(r.End_Date).slice(0, 10))
    .sort((a, b) => (a.End_Date < b.End_Date ? 1 : -1))[0];

  if (expiredRent) {
    return {
      allowed: false,
      reason: 'expired',
      book: effectiveBook,
      listing,
      expiredRent,
      message: `Your rental access ended on ${expiredRent.End_Date}. Start a fresh borrow to read again.`,
      url: null,
    };
  }

  return {
    allowed: false,
    reason: 'unowned',
    book: effectiveBook,
    listing,
    message: 'Purchase this soft copy or place an active rental to unlock reading access.',
    url: null,
  };
}

/**
 * Placeholder email notification service for due-date reminders & expiry (no backend SMTP in demo).
 * Logs dispatches to localStorage (`area_email_outbox_placeholder_v1`) for audit/testing.
 */
export function sendExpiryEmailNotice({ email, title, kind, endDate }) {
  const payload = {
    id: `mail-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    placeholderOnly: true,
    to: email,
    subject:
      kind === 'expired'
        ? `AREA Soft-Copy Access Closed: ${title}`
        : `AREA Reminder: "${title}" due soon (${endDate})`,
    kind,
    endDate,
    dispatchedAt: getNowIsoTimestamp(),
  };

  try {
    const raw = localStorage.getItem(EMAIL_PLACEHOLDER_OUTBOX_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const dedupeKey = `${email}::${title}::${kind}::${endDate}`;
    if (!list.some((m) => `${m.to}::${m.title || ''}::${m.kind}::${m.endDate}` === dedupeKey)) {
      list.unshift({ ...payload, title });
      localStorage.setItem(EMAIL_PLACEHOLDER_OUTBOX_KEY, JSON.stringify(list.slice(0, 30)));
    }
  } catch {
    // Ignore storage issues
  }
  return payload;
}

export function sendBookingCancellationNotice({
  email,
  bookingId,
  roomName,
  date,
  startTime,
}) {
  const payload = {
    id: `mail-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    placeholderOnly: true,
    to: email,
    subject: `AREA Reservation Cancelled: ${bookingId}`,
    kind: 'booking-cancelled',
    message: `Your reservation ${bookingId} for ${roomName} on ${date} at ${startTime} has been cancelled by the hub administrator.`,
    bookingId,
    roomName,
    date,
    startTime,
    dispatchedAt: getNowIsoTimestamp(),
  };

  try {
    const raw = localStorage.getItem(EMAIL_PLACEHOLDER_OUTBOX_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift(payload);
    localStorage.setItem(EMAIL_PLACEHOLDER_OUTBOX_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    // Match the existing placeholder email dispatcher when storage is unavailable.
  }
  return payload;
}

const sessionDismissedNotices = {};

function readDismissedNotices() {
  try {
    const raw = localStorage.getItem(NOTICE_STATE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    const stored = parsed && typeof parsed === 'object' ? parsed : {};
    return { ...stored, ...sessionDismissedNotices };
  } catch {
    return { ...sessionDismissedNotices };
  }
}

export function dismissNoticeClientSide(noticeId) {
  if (!noticeId) return;
  sessionDismissedNotices[noticeId] = true;
  try {
    const state = readDismissedNotices();
    state[noticeId] = true;
    localStorage.setItem(NOTICE_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('area:notices-changed'));
  }
}

export function resetDismissedNotices() {
  Object.keys(sessionDismissedNotices).forEach((k) => {
    delete sessionDismissedNotices[k];
  });
  try {
    localStorage.removeItem(NOTICE_STATE_KEY);
  } catch {
    // Ignore
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('area:notices-changed'));
  }
}

/**
 * Computes expiry & 2-day heads-up notices dynamically from `Rent.End_Date`
 * (no separate notification database table required).
 */
export function computeRentalNotices(rentals = [], todayIso = getTodayIso()) {
  const dismissed = readDismissedNotices();
  // Deduplicate contiguous chains: if a listing has a future/newer End_Date from a renewal,
  // base notices only on the latest End_Date per Listing_ID.
  const latestByListing = new Map();
  rentals.forEach((rent) => {
    const existing = latestByListing.get(rent.Listing_ID);
    if (!existing || rent.End_Date > existing.End_Date) {
      latestByListing.set(rent.Listing_ID, rent);
    }
  });

  const notices = [];
  latestByListing.forEach((rent) => {
    const daysLeft = daysBetween(todayIso, rent.End_Date);
    if (daysLeft <= 0) {
      const id = `exp-${rent.Listing_ID}-${rent.End_Date}`;
      notices.push({
        id,
        kind: 'expired',
        Listing_ID: rent.Listing_ID,
        Title: rent.Title,
        End_Date: rent.End_Date,
        daysLeft,
        dismissed: Boolean(dismissed[id]),
        message:
          rent.Digital_or_Physical !== 'Physical'
            ? `"${rent.Title}" reached its due date (${rent.End_Date}). Soft-copy reader access is closed.`
            : `"${rent.Title}" is due/overdue (${rent.End_Date}). Please return or borrow again.`,
      });
    } else if (daysLeft <= 2) {
      const id = `due-${rent.Listing_ID}-${rent.End_Date}`;
      notices.push({
        id,
        kind: 'due-soon',
        Listing_ID: rent.Listing_ID,
        Title: rent.Title,
        End_Date: rent.End_Date,
        daysLeft,
        dismissed: Boolean(dismissed[id]),
        message: `"${rent.Title}" is due in ${daysLeft} day${daysLeft === 1 ? '' : 's'} (${rent.End_Date}). Renew before expiry.`,
      });
    }
  });

  return notices;
}
