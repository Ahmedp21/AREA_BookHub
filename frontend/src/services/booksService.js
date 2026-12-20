import { BOOKS, BOOK_CATEGORIES } from '../data/catalog.js';
import { apiRequest } from './apiClient.js';
import {
  getCatalogBooks as getLocalCatalogBooks,
  getSourcesForBook as getLocalSourcesForBook,
} from './bookCatalogService.js';

const COVER_PALETTES = [
  { tone: '#526B40', accent: '#DCE7CE' },
  { tone: '#3B2418', accent: '#E9A14B' },
  { tone: '#9B5B12', accent: '#F6D1A2' },
  { tone: '#5A3E2B', accent: '#D9B99A' },
  { tone: '#795640', accent: '#E3F3FF' },
  { tone: '#6F8F56', accent: '#F7F1E8' },
  { tone: '#B86C17', accent: '#FCF9F4' },
  { tone: '#4D91DB', accent: '#F2E8DA' },
];

const LOCAL_COVERS_BY_TITLE = new Map(
  BOOKS.map((book) => [
    String(book.title ?? '').trim().toLowerCase(),
    { tone: book.coverTone, accent: book.coverAccent },
  ])
);

let apiBooks = null;

function readField(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

function toFiniteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeText(value, fallback = '') {
  const text = String(value ?? '').trim();
  return text || fallback;
}

function isListingActive(status) {
  const value = String(status ?? '').trim().toLowerCase();
  if (!value) return true;
  return value === 'available' || value === 'active';
}

function hashText(value) {
  let hash = 0;
  const text = String(value ?? '');
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 9973;
  }
  return hash;
}

function resolveCover(bookId, title) {
  const localCover = LOCAL_COVERS_BY_TITLE.get(String(title ?? '').trim().toLowerCase());
  if (localCover) return localCover;
  const palette = COVER_PALETTES[hashText(`${bookId}:${title}`) % COVER_PALETTES.length];
  return { tone: palette.tone, accent: palette.accent };
}

function mapApiListing(rawListing, book) {
  const quantity = toFiniteNumber(rawListing.quantity, 0);
  const status = normalizeText(rawListing.status, 'Unknown');
  const active = isListingActive(status);
  const inStock = active && quantity > 0;
  const rentCapability = Boolean(rawListing.rentCapability);
  const providerType = normalizeText(rawListing.providerType, 'Library');
  const isClientProvider = providerType.toLowerCase() === 'client';

  const locations = Array.isArray(rawListing.locations)
    ? rawListing.locations.map((loc) => normalizeText(loc)).filter(Boolean)
    : [];
  const clientAddress = [normalizeText(rawListing.street), normalizeText(rawListing.city)]
    .filter(Boolean)
    .join(', ');
  const libraryLocation =
    locations.join(', ') ||
    clientAddress ||
    (isClientProvider ? 'Neighborhood Exchange (Client Provider)' : 'Location not provided');
  const phone =
    normalizeText(rawListing.phone) ||
    (isClientProvider ? 'Direct message on checkout' : 'Not provided');

  let disabledReason = '';
  if (!active) disabledReason = `Listing ${status.toLowerCase()}`;
  else if (quantity <= 0) disabledReason = 'Out of stock';

  return {
    listingId: String(rawListing.listedBookId ?? ''),
    bookId: book.bookId,
    bookTitle: book.title,
    bookAuthor: book.author,
    digitalOrPhysical: book.digitalOrPhysical,
    coverTone: book.coverTone,
    coverAccent: book.coverAccent,
    providerType,
    providerId: String(rawListing.providerId ?? ''),
    providerName: normalizeText(rawListing.providerName, 'Unknown Provider'),
    libraryLocation,
    phone,
    distanceKm: 99,
    quantity,
    status,
    price: toFiniteNumber(rawListing.price, 0),
    rentCapability,
    rentPricePerWeek: toFiniteNumber(rawListing.rentPricePerWeek, 0),
    availableForBuy: inStock,
    availableForRent: inStock && rentCapability,
    disabledReason,
  };
}

function mapApiBook(rawBook) {
  const bookId = String(rawBook.bookId ?? '');
  const title = normalizeText(rawBook.title, 'Untitled');
  const rawCategories = Array.isArray(rawBook.categories)
    ? rawBook.categories.map((item) => normalizeText(item)).filter(Boolean)
    : [];
  const formats = normalizeText(readField(rawBook, 'digitalOrPhysical'), 'Physical');
  const cover = resolveCover(bookId, title);
  const description = normalizeText(rawBook.description);
  const mapped = {
    bookId,
    apiBookId: rawBook.bookId,
    title,
    author: normalizeText(rawBook.author, 'Unknown author'),
    description,
    categoryName: rawCategories[0] || 'Uncategorized',
    categories: rawCategories,
    digitalOrPhysical: formats,
    hasSoftCopy: formats.toLowerCase() !== 'physical',
    excerpt: description,
    coverTone: cover.tone,
    coverAccent: cover.accent,
    isUserCreated: false,
    cheapestPrice: rawBook.cheapestPrice ?? null,
    cheapestRentPricePerWeek: rawBook.cheapestRentPricePerWeek ?? null,
    isRentable: Boolean(rawBook.isRentable),
    sources: [],
  };
  const listings = Array.isArray(rawBook.listings) ? rawBook.listings : [];
  mapped.sources = listings.map((listing) => mapApiListing(listing, mapped));
  return mapped;
}

function sortSources(sources, sortBy = 'price') {
  return [...sources].sort((a, b) => {
    if (sortBy === 'nearest') {
      if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
      return a.price - b.price;
    }
    return a.price - b.price;
  });
}

function buildLocalSnapshot() {
  return getLocalCatalogBooks().map((book) => {
    const categories = Array.isArray(book.categories) && book.categories.length
      ? book.categories
      : [book.categoryName].filter(Boolean);
    return { ...book, categories };
  });
}

function stripInternalBook(book) {
  const { sources, apiBookId, ...publicBook } = book;
  return publicBook;
}

function updateApiBook(book) {
  if (!apiBooks) return;
  const index = apiBooks.findIndex(
    (entry) => String(entry.bookId) === String(book.bookId)
  );
  if (index >= 0) apiBooks[index] = book;
  else apiBooks.push(book);
}

function findLocalBook(bookId) {
  return (
    getLocalCatalogBooks().find(
      (book) => String(book.bookId) === String(bookId)
    ) || null
  );
}

export const booksService = {
  /**
   * Returns the currently active catalog: backend-mapped books when available,
   * otherwise the local/mock catalog.
   */
  getCatalogSnapshot() {
    if (apiBooks) return apiBooks.map(stripInternalBook);
    return buildLocalSnapshot();
  },

  isUsingApi() {
    return Boolean(apiBooks);
  },

  getSourcesForBook(bookId, { sortBy = 'price' } = {}) {
    if (apiBooks) {
      const book = apiBooks.find(
        (entry) => String(entry.bookId) === String(bookId)
      );
      if (!book) return [];
      return sortSources(book.sources, sortBy);
    }
    return getLocalSourcesForBook(bookId, { sortBy });
  },

  /**
   * Loads the client Books catalog from GET /api/books. Falls back to the
   * local/mock catalog when the backend is unreachable; HTTP errors surface.
   */
  async loadCatalog({ signal } = {}) {
    try {
      const response = await apiRequest('/api/books', { auth: false, signal });
      if (!Array.isArray(response)) {
        throw new Error('The Books endpoint returned an invalid response.');
      }
      apiBooks = response.map(mapApiBook);
      return apiBooks.map(stripInternalBook);
    } catch (error) {
      if (error?.isNetworkError) {
        apiBooks = null;
        return buildLocalSnapshot();
      }
      apiBooks = null;
      throw error;
    }
  },

  /**
   * Loads a single Book detail from GET /api/books/{id}. On network failure it
   * falls back to the currently loaded API book or the local/mock catalog.
   */
  async loadBookById(bookId, { signal } = {}) {
    const localFallback = () => {
      if (apiBooks) {
        const existing = apiBooks.find(
          (entry) => String(entry.bookId) === String(bookId)
        );
        if (existing) {
          return {
            book: stripInternalBook(existing),
            sources: sortSources(existing.sources, 'price'),
            source: 'api-cache',
            apiOnline: true,
          };
        }
      }
      const localBook = findLocalBook(bookId);
      if (!localBook) return null;
      return {
        book: localBook,
        sources: getLocalSourcesForBook(localBook.bookId, { sortBy: 'price' }),
        source: 'local',
        apiOnline: false,
      };
    };

    try {
      const response = await apiRequest(
        `/api/books/${encodeURIComponent(bookId)}`,
        { auth: false, signal }
      );
      if (!response || typeof response !== 'object' || Array.isArray(response)) {
        throw new Error('The Book detail endpoint returned an invalid response.');
      }
      const book = mapApiBook(response);
      updateApiBook(book);
      return {
        book: stripInternalBook(book),
        sources: sortSources(book.sources, 'price'),
        source: 'api',
        apiOnline: true,
      };
    } catch (error) {
      if (error?.isNetworkError) return localFallback();
      throw error;
    }
  },

  getCategoryOptions(books = booksService.getCatalogSnapshot()) {
    const options = [];
    const seen = new Set();
    const push = (value) => {
      const name = normalizeText(value);
      if (!name) return;
      const key = name.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      options.push(name);
    };

    BOOK_CATEGORIES.forEach(push);
    books.forEach((book) => {
      const categories =
        Array.isArray(book.categories) && book.categories.length
          ? book.categories
          : [book.categoryName];
      categories.forEach(push);
    });
    return options;
  },
};
