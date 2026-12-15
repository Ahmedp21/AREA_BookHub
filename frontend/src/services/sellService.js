/**
 * ERD-aligned Sell a Book Service Layer.
 *
 * A Client (acting as Provider with type = 'Client') creates/updates/deletes a Listed_Book
 * associated with a Book and Book_Category.
 *
 * Removed non-ERD constructs:
 * - ISBN lookup fields / external ISBN search
 * - Counter-offer negotiation (Offer, Offer Ready, Accept/Decline)
 * - Payout method choice & +15% Store Credit Bonus
 * - Multi-photo upload (ListingPhoto)
 * - Delivery options & printable shipping labels
 * - Stored SellerSummary aggregates (replaced with derived read-only counts)
 */

import { BOOK_CATEGORIES, BOOKS } from '../data/catalog.js';
import { getTodayIso } from '../utils/clock.js';

const SELL_DB_KEY = 'area_listed_books_user_erd_v1';
const SELL_DRAFT_KEY = 'area_sell_draft_erd_v1';

const delay = (ms = 140) => new Promise((resolve) => setTimeout(resolve, ms));

export const LISTED_BOOK_STATUSES = ['Available', 'Paused', 'Out of Stock'];

export const SELL_BOOK_CATEGORIES = BOOK_CATEGORIES.filter((c) => c !== 'All').map(
  (name, idx) => ({
    categoryId: `cat-${idx + 1}`,
    categoryName: name,
  })
);

function createSeedListingsForDemo() {
  const b1 = BOOKS[3];
  const b2 = BOOKS[5];
  const today = getTodayIso();

  return [
    {
      listingId: 'UL-201',
      providerType: 'Client',
      providerEmail: 'clara@area.library',
      providerName: 'Private seller',
      bookId: b1.id,
      title: b1.title,
      author: b1.author,
      categoryName: b1.category,
      description: `${b1.summary} (Copy note: Very Good condition, crisp spine.)`,
      digitalOrPhysical: 'Physical',
      url: '',
      price: 19,
      quantity: 2,
      status: 'Available',
      rentCapability: true,
      rentPricePerWeek: 5,
      createdDate: today,
      coverTone: b1.coverTone,
      coverAccent: b1.coverAccent,
    },
    {
      listingId: 'UL-202',
      providerType: 'Client',
      providerEmail: 'clara@area.library',
      providerName: 'Private seller',
      bookId: b2.id,
      title: b2.title,
      author: b2.author,
      categoryName: b2.category,
      description: `${b2.summary} (Copy note: Good condition, clean pages.)`,
      digitalOrPhysical: 'Physical',
      url: '',
      price: 15,
      quantity: 1,
      status: 'Paused',
      rentCapability: false,
      rentPricePerWeek: 0,
      createdDate: today,
      coverTone: b2.coverTone,
      coverAccent: b2.coverAccent,
    },
  ];
}

function readAllDb() {
  try {
    const raw = localStorage.getItem(SELL_DB_KEY);
    if (!raw) return { byEmail: {} };
    const parsed = JSON.parse(raw);
    return {
      byEmail: parsed?.byEmail && typeof parsed.byEmail === 'object' ? parsed.byEmail : {},
    };
  } catch {
    return { byEmail: {} };
  }
}

function writeAllDb(db) {
  try {
    localStorage.setItem(SELL_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage failures
  }
}

function ensureUserListings(db, email) {
  const key = (email || '').toLowerCase();
  if (!key) return [];
  if (!db.byEmail[key]) {
    db.byEmail[key] =
      key === 'clara@area.library' ? createSeedListingsForDemo() : [];
    writeAllDb(db);
  }
  return db.byEmail[key];
}

/**
 * Computes read-only derived counts directly from the Client's Listed_Book rows
 * (no stored SellerSummary table required).
 */
export function computeDerivedListingStats(listings = []) {
  const totalListings = listings.length;
  const activeListings = listings.filter(
    (l) => l.status === 'Available' && Number(l.quantity || 0) > 0
  ).length;
  const totalCopiesListed = listings.reduce(
    (sum, l) => sum + Number(l.quantity || 0),
    0
  );
  const rentableListings = listings.filter((l) => Boolean(l.rentCapability)).length;
  return {
    totalListings,
    activeListings,
    totalCopiesListed,
    rentableListings,
  };
}

/**
 * Synchronous read helper used by bookCatalogService to include all Private seller
 * Listed_Books in "Where to get it" source lists.
 */
export function getAllPublicUserListedBooks() {
  const db = readAllDb();
  ensureUserListings(db, 'clara@area.library');
  const all = [];
  Object.values(db.byEmail || {}).forEach((arr) => {
    if (Array.isArray(arr)) {
      all.push(...arr);
    }
  });
  return all;
}

export const sellService = {
  searchCatalogBooks(query = '') {
    const q = query.trim().toLowerCase();
    if (!q) return BOOKS.slice(0, 6);
    return BOOKS.filter(
      (b) =>
        b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q)
    ).slice(0, 8);
  },

  async getUserListings(email, { simulateError = false } = {}) {
    await delay(140);
    if (simulateError) {
      throw new Error('Unable to load your Listed_Books right now.');
    }
    if (!email) return [];
    const db = readAllDb();
    return [...ensureUserListings(db, email)];
  },

  async createListing(email, payload) {
    await delay(180);
    if (!email) throw new Error('Sign in required to create a Listed_Book.');
    const db = readAllDb();
    const list = ensureUserListings(db, email);

    const qty = Math.max(0, Number(payload.quantity ?? 1));
    const rentCap = Boolean(payload.rentCapability);
    const rentWeekly = rentCap ? Math.max(1, Number(payload.rentPricePerWeek || 4)) : 0;

    const record = {
      listingId: `UL-${Math.floor(1000 + Math.random() * 9000)}`,
      providerType: 'Client',
      providerEmail: email.toLowerCase(),
      providerName: 'Private seller',
      bookId: payload.bookId || `bk-user-${Date.now()}`,
      title: String(payload.title || '').trim(),
      author: String(payload.author || '').trim(),
      categoryName: payload.categoryName || 'Fiction',
      description: String(payload.description || '').trim(),
      digitalOrPhysical: payload.digitalOrPhysical || 'Physical',
      url:
        payload.digitalOrPhysical === 'Physical'
          ? ''
          : String(payload.url || '').trim(),
      price: Number(Number(payload.price || 14).toFixed(2)),
      quantity: qty,
      status: qty === 0 ? 'Out of Stock' : payload.status || 'Available',
      rentCapability: rentCap,
      rentPricePerWeek: rentWeekly,
      createdDate: getTodayIso(),
      coverTone: payload.coverTone || 'var(--area-sage-dark)',
      coverAccent: payload.coverAccent || 'var(--area-text-inverse)',
    };

    const next = [record, ...list];
    db.byEmail[email.toLowerCase()] = next;
    writeAllDb(db);
    this.clearDraft(email);
    return record;
  },

  async updateListing(email, listingId, patch) {
    await delay(160);
    if (!email) throw new Error('Sign in required.');
    const db = readAllDb();
    const list = ensureUserListings(db, email);
    const idx = list.findIndex((item) => item.listingId === listingId);
    if (idx === -1) throw new Error('Listing not found.');

    const prev = list[idx];
    const nextQty =
      patch.quantity !== undefined ? Math.max(0, Number(patch.quantity)) : prev.quantity;
    const rentCap =
      patch.rentCapability !== undefined
        ? Boolean(patch.rentCapability)
        : prev.rentCapability;

    const updated = {
      ...prev,
      ...patch,
      quantity: nextQty,
      status: nextQty === 0 ? 'Out of Stock' : patch.status || prev.status || 'Available',
      rentCapability: rentCap,
      rentPricePerWeek: rentCap
        ? Math.max(1, Number(patch.rentPricePerWeek ?? prev.rentPricePerWeek ?? 4))
        : 0,
      url:
        (patch.digitalOrPhysical || prev.digitalOrPhysical) === 'Physical'
          ? ''
          : (patch.url ?? prev.url),
    };

    const nextList = list.map((item, i) => (i === idx ? updated : item));
    db.byEmail[email.toLowerCase()] = nextList;
    writeAllDb(db);
    return updated;
  },

  /** Removes the client's Listed_Book record directly on deferred-commit confirmation. */
  async deleteListing(email, listingId) {
    await delay(140);
    if (!email) return [];
    const db = readAllDb();
    const key = email.toLowerCase();
    const list = ensureUserListings(db, key);
    const nextList = list.filter((item) => item.listingId !== listingId);
    db.byEmail[key] = nextList;
    writeAllDb(db);
    return nextList;
  },

  loadDraft(email) {
    if (!email) return null;
    try {
      const raw = localStorage.getItem(`${SELL_DRAFT_KEY}_${email.toLowerCase()}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  saveDraft(email, formData) {
    if (!email) return;
    try {
      localStorage.setItem(
        `${SELL_DRAFT_KEY}_${email.toLowerCase()}`,
        JSON.stringify(formData)
      );
    } catch {
      // Ignore storage errors
    }
  },

  clearDraft(email) {
    if (!email) return;
    try {
      localStorage.removeItem(`${SELL_DRAFT_KEY}_${email.toLowerCase()}`);
    } catch {
      // Ignore storage errors
    }
  },
};
