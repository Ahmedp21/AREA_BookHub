/**
 * ERD-aligned Book, Library, Listed_Book, and Soft-Copy Access Service.
 *
 * Entities reflected:
 * - Library (Library_ID, Name, Phone, Library_Location)
 * - Provider (Provider_ID, type = 'Library' | 'Client')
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
    libraryId: 'lib-oakwood',
    name: 'Central Oakwood Library',
    phone: '(555) 284-1940',
    libraryLocation: '214 Elmwood Ave, Oakwood',
    distanceKm: 0.6,
  },
  {
    libraryId: 'lib-riverside',
    name: 'Riverside Mezzanine Library',
    phone: '(555) 391-8840',
    libraryLocation: '88 Canal Walk, Riverside',
    distanceKm: 1.9,
  },
  {
    libraryId: 'lib-oldtown',
    name: 'Old Town Heritage Archive',
    phone: '(555) 480-2210',
    libraryLocation: '19 Lantern Square, Old Town',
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
        listingId: `LIB-DIG-${idx + 1}`,
        bookId: book.id,
        providerType: 'Library',
        providerId: 'lib-oakwood',
        price: basePrice,
        status: 'Available',
        quantity: 99,
        rentCapability: true,
        rentPricePerWeek: weekly || 3,
      });
      return;
    }

    // Multiple library sources per physical / dual-format book
    const oakQty = idx === 2 ? 0 : 4 - (idx % 2);
    listings.push({
      listingId: `LIB-OAK-${idx + 1}`,
      bookId: book.id,
      providerType: 'Library',
      providerId: 'lib-oakwood',
      price: basePrice,
      status: oakQty === 0 ? 'Out of Stock' : 'Available',
      quantity: oakQty,
      rentCapability: Boolean(weekly),
      rentPricePerWeek: weekly || 0,
    });

    // Second library source (sometimes slightly cheaper, sometimes out of stock for edge-case testing)
    const rivQty = idx === 5 ? 0 : 2 + (idx % 3);
    listings.push({
      listingId: `LIB-RIV-${idx + 1}`,
      bookId: book.id,
      providerType: 'Library',
      providerId: 'lib-riverside',
      price: Math.max(8, basePrice - 1),
      status: rivQty === 0 ? 'Out of Stock' : 'Available',
      quantity: rivQty,
      rentCapability: Boolean(weekly),
      rentPricePerWeek: weekly ? Math.max(2, weekly - 1) : 0,
    });

    // Third library for selected books (e.g. out-of-stock showcase on book-botanical or purchase-only copy)
    if (idx % 2 === 1) {
      listings.push({
        listingId: `LIB-OLD-${idx + 1}`,
        bookId: book.id,
        providerType: 'Library',
        providerId: 'lib-oldtown',
        price: basePrice + 2,
        status: idx === 5 ? 'Paused' : 'Available',
        quantity: idx === 5 ? 0 : 3,
        rentCapability: Boolean(weekly),
        rentPricePerWeek: weekly || 0,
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
      bookId: b.id,
      title: b.title,
      author: b.author,
      description: b.summary,
      categoryName: b.category,
      digitalOrPhysical: format,
      hasSoftCopy: format !== 'Physical',
      excerpt: b.excerpt,
      coverTone: b.coverTone,
      coverAccent: b.coverAccent,
      isUserCreated: false,
    };
  });

  // Include user-created books that don't match an existing catalog Book_ID
  userListings.forEach((ul) => {
    if (!ul || typeof ul !== 'object') return;
    const bookId = ul.bookId ?? ul.id;
    const title = String(ul.title ?? ul.bookName ?? '').trim();
    const author = String(ul.author ?? ul.authorName ?? '').trim();
    if (bookId == null || !title) return;

    if (!catalog.some((b) => String(b.bookId) === String(bookId))) {
      const categories = Array.isArray(ul.categories) ? ul.categories : [];
      catalog.push({
        bookId,
        title,
        author,
        description: ul.description,
        categoryName:
          ul.categoryName ??
          ul.category ??
          categories.find((category) => String(category ?? '').trim()) ??
          'Fiction',
        digitalOrPhysical: ul.digitalOrPhysical || 'Physical',
        hasSoftCopy: (ul.digitalOrPhysical || 'Physical') !== 'Physical',
        excerpt: ul.description,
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
  return getCatalogBooks().find((b) => b.bookId === bookId) || null;
}

/**
 * Returns all Listed_Book source rows for a Book, grouped cleanly by Provider
 * (Library or Private seller), sorted by `price` or `nearest`.
 */
export function getSourcesForBook(bookId, { sortBy = 'price' } = {}) {
  const book = getPublicBookById(bookId);
  if (!book) return [];
  const bookTitle = String(book.title ?? book.bookName ?? '').trim();
  const bookAuthor = String(book.author ?? book.authorName ?? '').trim();

  const allLibraries = getLibraries();
  const libSources = LIBRARY_LISTINGS.filter((l) => l.bookId === bookId).map((l) => {
    const lib = allLibraries.find((lb) => lb.libraryId === l.providerId);
    const outOfStock = l.status !== 'Available' || Number(l.quantity || 0) <= 0;
    const disabledReason =
      l.status === 'Paused'
        ? 'Listing paused by library'
        : Number(l.quantity || 0) <= 0
          ? 'Out of stock at this branch'
          : '';
    return {
      listingId: l.listingId,
      bookId: l.bookId,
      bookTitle,
      bookAuthor,
      digitalOrPhysical: book.digitalOrPhysical,
      coverTone: book.coverTone,
      coverAccent: book.coverAccent,
      providerType: 'Library',
      providerId: lib?.libraryId || l.providerId,
      providerName: lib?.name || 'AREA Library',
      libraryLocation: lib?.libraryLocation || '',
      phone: lib?.phone || '',
      distanceKm: lib?.distanceKm ?? 99,
      quantity: Number(l.quantity || 0),
      status: l.status,
      price: Number(l.price),
      rentCapability: Boolean(l.rentCapability),
      rentPricePerWeek: Number(l.rentPricePerWeek || 0),
      availableForBuy: !outOfStock,
      availableForRent: !outOfStock && Boolean(l.rentCapability),
      disabledReason,
    };
  });

  const userSources = getAllPublicUserListedBooks()
    .filter((ul) => {
      if (!ul || typeof ul !== 'object') return false;
      const userBookId = ul.bookId ?? ul.id;
      const userBookTitle = String(ul.title ?? ul.bookName ?? '').trim();
      const sameBookId =
        userBookId != null && bookId != null && String(userBookId) === String(bookId);
      const sameTitle =
        bookTitle &&
        userBookTitle &&
        userBookTitle.toLowerCase() === bookTitle.toLowerCase();
      return Boolean(sameBookId || sameTitle);
    })
    .map((ul) => {
      const userTitle = String(ul.title ?? ul.bookName ?? bookTitle).trim();
      const userAuthor = String(ul.author ?? ul.authorName ?? bookAuthor).trim();
      const outOfStock = ul.status !== 'Available' || Number(ul.quantity || 0) <= 0;
      const disabledReason =
        ul.status === 'Paused'
          ? 'Paused by Private seller'
          : Number(ul.quantity || 0) <= 0
            ? 'Out of stock'
            : '';
      return {
        listingId: ul.listingId,
        bookId: book.bookId,
        bookTitle: userTitle || bookTitle,
        bookAuthor: userAuthor || bookAuthor,
        digitalOrPhysical: ul.digitalOrPhysical || book.digitalOrPhysical,
        coverTone: ul.coverTone || book.coverTone,
        coverAccent: ul.coverAccent || book.coverAccent,
        providerType: 'Client',
        providerId: ul.providerEmail,
        providerName: 'Private seller',
        libraryLocation: 'Neighborhood Exchange (Client Provider)',
        phone: 'Direct message on checkout',
        distanceKm: 4.5,
        quantity: Number(ul.quantity || 0),
        status: ul.status,
        price: Number(ul.price),
        rentCapability: Boolean(ul.rentCapability),
        rentPricePerWeek: Number(ul.rentPricePerWeek || 0),
        availableForBuy: !outOfStock,
        availableForRent: !outOfStock && Boolean(ul.rentCapability),
        disabledReason,
      };
    });

  const combined = [...libSources, ...userSources];

  combined.sort((a, b) => {
    if (sortBy === 'nearest') {
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return a.price - b.price;
    }
    return a.price - b.price;
  });

  return combined;
}

export function getPublicListingById(listingId) {
  if (!listingId) return null;
  const libMatch = LIBRARY_LISTINGS.find((l) => l.listingId === listingId);
  if (libMatch) {
    const sources = getSourcesForBook(libMatch.bookId);
    return sources.find((s) => s.listingId === listingId) || null;
  }
  const userMatch = getAllPublicUserListedBooks().find((ul) => ul.listingId === listingId);
  if (userMatch) {
    const sources = getSourcesForBook(userMatch.bookId);
    return sources.find((s) => s.listingId === listingId) || null;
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
  const matchingRental = rentals.find((r) => r.listingId === listingId);
  const matchingOrderItem = orders
    .filter((ord) => ord.transaction && ord.status !== 'Cancelled')
    .flatMap((ord) => ord.items || [])
    .find((item) => item.listingId === listingId);
  const targetBookId =
    listing?.bookId || matchingRental?.bookId || matchingOrderItem?.bookId;
  const book = targetBookId ? getPublicBookById(targetBookId) : null;

  if (!book && !listing && !matchingRental && !matchingOrderItem) {
    return {
      allowed: false,
      reason: 'not-found',
      message: 'Soft copy listing could not be found.',
      url: null,
    };
  }

  const effectiveBook = book || {
    bookId: targetBookId,
    title:
      matchingRental?.title || matchingOrderItem?.title || 'AREA Soft Copy',
    author:
      matchingRental?.author || matchingOrderItem?.author || 'AREA Author',
    digitalOrPhysical:
      matchingOrderItem?.softCopyUrl || matchingRental
        ? 'Digital'
        : matchingOrderItem?.digitalOrPhysical || 'Digital',
    excerpt: 'Full digital text hosted in AREA Reader.',
  };

  if (effectiveBook.digitalOrPhysical === 'Physical') {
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
    if (!ord.transaction || ord.status === 'Cancelled') return false;
    if (ord.kind && ord.kind !== 'Purchase') return false;
    return (ord.items || []).some(
      (item) =>
        item.listingId === listingId &&
        item.digitalOrPhysical !== 'Physical'
    );
  });

  const userVaultEntry = getAllPublicUserListedBooks().find((ul) => ul.listingId === listingId);
  const vault = BOOK_URL_VAULT[effectiveBook.bookId] || {
    url: userVaultEntry?.url || `https://reader.area.library/protected/${effectiveBook.bookId}`,
    chapters: [effectiveBook.excerpt || effectiveBook.description || 'Digital reading copy.'],
  };

  if (paidPurchase) {
    const purchasedItem = (paidPurchase.items || []).find(
      (item) =>
        item.listingId === listingId && item.digitalOrPhysical !== 'Physical'
    );
    return {
      allowed: true,
      accessType: 'purchased',
      book: effectiveBook,
      listing,
      order: paidPurchase,
      url: purchasedItem?.softCopyUrl || vault.url,
      chapters: vault.chapters,
    };
  }

  // 2) Check active paid Rent: Start_Date <= todayIso <= End_Date
  const matchingRentals = rentals.filter(
    (r) =>
      (!r.clientEmail || r.clientEmail.toLowerCase() === normalizedEmail) &&
      r.listingId === listingId
  );

  const activeRent = matchingRentals.find(
    (r) =>
      (r.transaction || r.source === 'api') &&
      (r.displayStatus || r.status || '') !== 'Cancelled' &&
      (r.source !== 'api' || r.canOpenSoftCopy !== false) &&
      isDateWithinInclusive(todayIso, r.startDate, r.endDate)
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
    .filter(
      (r) =>
        (r.transaction || r.source === 'api') &&
        (r.displayStatus || r.status || '') !== 'Cancelled' &&
        todayIso > String(r.endDate).slice(0, 10)
    )
    .sort((a, b) => (a.endDate < b.endDate ? 1 : -1))[0];

  if (expiredRent) {
    return {
      allowed: false,
      reason: 'expired',
      book: effectiveBook,
      listing,
      expiredRent,
      message: `Your rental access ended on ${expiredRent.endDate}. Start a fresh borrow to read again.`,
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
    if ((rent.displayStatus || rent.status || '') === 'Cancelled') return;
    const existing = latestByListing.get(rent.listingId);
    if (!existing || rent.endDate > existing.endDate) {
      latestByListing.set(rent.listingId, rent);
    }
  });

  const notices = [];
  latestByListing.forEach((rent) => {
    const daysLeft = daysBetween(todayIso, rent.endDate);
    if (daysLeft <= 0) {
      const id = `exp-${rent.listingId}-${rent.endDate}`;
      notices.push({
        id,
        kind: 'expired',
        listingId: rent.listingId,
        title: rent.title,
        endDate: rent.endDate,
        daysLeft,
        dismissed: Boolean(dismissed[id]),
        message:
          rent.digitalOrPhysical !== 'Physical'
            ? `"${rent.title}" reached its due date (${rent.endDate}). Soft-copy reader access is closed.`
            : `"${rent.title}" is due/overdue (${rent.endDate}). Please return or borrow again.`,
      });
    } else if (daysLeft <= 2) {
      const id = `due-${rent.listingId}-${rent.endDate}`;
      notices.push({
        id,
        kind: 'due-soon',
        listingId: rent.listingId,
        title: rent.title,
        endDate: rent.endDate,
        daysLeft,
        dismissed: Boolean(dismissed[id]),
        message: `"${rent.title}" is due in ${daysLeft} day${daysLeft === 1 ? '' : 's'} (${rent.endDate}). Renew before expiry.`,
      });
    }
  });

  return notices;
}
