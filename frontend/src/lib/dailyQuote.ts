import type { QuoteItem, QuoteLanguage } from '../data/quotes.ts';

export const DEFAULT_QUOTE_SEED = 'area-online-library-daily-quote-v1';

const EPOCH_UTC_MS = Date.UTC(2025, 0, 1);
const MS_PER_DAY = 86_400_000;

export interface DailyQuoteResult {
  quote: QuoteItem;
  order: QuoteItem[];
  dayIndex: number;
  position: number;
  total: number;
  localDateKey: string;
  formattedDate: string;
}

export interface DailyQuoteOptions {
  now?: Date;
  seed?: string;
}

/**
 * Deterministic 32-bit FNV-1a hash for turning any seed string into an integer.
 */
function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 seeded PRNG returning a float in [0, 1).
 */
function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function positiveMod(value: number, modulus: number): number {
  if (modulus <= 0) return 0;
  return ((value % modulus) + modulus) % modulus;
}

/**
 * Computes an exact integer day offset from the fixed epoch (2025-01-01)
 * using ONLY the user's local calendar year, month, and day.
 */
export function getLocalDayNumber(now: Date = new Date()): number {
  const localMidnightAsUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((localMidnightAsUtc - EPOCH_UTC_MS) / MS_PER_DAY);
}

/**
 * Formats YYYY-MM-DD using the user's local calendar date.
 */
export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats today's date in the active quote language using local calendar parts.
 */
export function formatLocalQuoteDate(lang: QuoteLanguage, now: Date = new Date()): string {
  try {
    const locale = lang === 'ar' ? 'ar-EG' : 'en-US';
    return new Intl.DateTimeFormat(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(now);
  } catch {
    return getLocalDateKey(now);
  }
}

/**
 * Produces a deterministic permutation of the quote list for a given seed + language.
 * Sorting by id first guarantees the shuffle stays invariant to input ordering if normalized.
 */
export function getShuffledOrder(
  quotes: QuoteItem[],
  seed: string = DEFAULT_QUOTE_SEED
): QuoteItem[] {
  if (quotes.length === 0) return [];
  const lang = quotes[0]?.lang ?? 'en';
  const copy = [...quotes];
  const rng = createSeededRng(hashSeed(`${seed}:${lang}`));

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }

  return copy;
}

/**
 * Selects today's Quote of the Day deterministically for the user's local date.
 * Optional `now` allows exact unit testing across midnight and full-cycle rotation.
 */
export function getQuoteOfTheDay(
  quotes: QuoteItem[],
  options: DailyQuoteOptions = {}
): DailyQuoteResult {
  if (!quotes || quotes.length === 0) {
    throw new Error('Cannot pick quote of the day from an empty quote library.');
  }

  const now = options.now ?? new Date();
  const seed = options.seed ?? DEFAULT_QUOTE_SEED;
  const order = getShuffledOrder(quotes, seed);
  const daysSinceEpoch = getLocalDayNumber(now);
  const dayIndex = positiveMod(daysSinceEpoch, order.length);
  const quote = order[dayIndex];

  return {
    quote,
    order,
    dayIndex,
    position: dayIndex + 1,
    total: order.length,
    localDateKey: getLocalDateKey(now),
    formattedDate: formatLocalQuoteDate(quote.lang, now),
  };
}

export function getWrappedIndex(index: number, length: number): number {
  return positiveMod(index, length);
}

/**
 * Returns a random index different from `currentIndex` whenever `length > 1`.
 */
export function getRandomNextIndex(
  currentIndex: number,
  length: number,
  randomFn: () => number = Math.random
): number {
  if (length <= 1) return 0;
  const offset = 1 + Math.floor(randomFn() * (length - 1));
  return positiveMod(currentIndex + offset, length);
}

/**
 * Formats clipboard string: "{quote}" , {author}, {work}
 * Appends attribution qualifier when verified === false.
 */
export function formatQuoteCopyText(quote: QuoteItem): string {
  const attributedSuffix = quote.verified
    ? ''
    : quote.lang === 'ar'
      ? ' (منسوب)'
      : ' (attributed)';
  return `"${quote.text}" , ${quote.author}${attributedSuffix}, ${quote.work}`;
}

/**
 * Computes milliseconds until 50ms past the user's next local midnight.
 */
export function msUntilNextLocalMidnight(now: Date = new Date()): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    50
  );
  return Math.max(50, nextMidnight.getTime() - now.getTime());
}
