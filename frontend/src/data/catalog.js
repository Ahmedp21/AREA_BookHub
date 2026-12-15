import { venueRegistry } from '../services/venueRegistry.js';

export const BOOK_CATEGORIES = [
  'All',
  'Fiction',
  'Science',
  'Academic',
  'Novels',
  'Magazines',
  'Volumes',
  'Second-hand',
  'Digital',
];

export const BOOKS = [
  {
    id: 'book-watercolor',
    title: 'Modern Watercolor Studies',
    author: 'Hannah Okafor',
    category: 'Digital',
    modes: ['read', 'buy', 'borrow'],
    condition: 'New',
    buyPrice: 24,
    weeklyBorrowPrice: 4,
    formats: ['Soft Copy', 'Physical'],
    coverTone: '#526B40',
    coverAccent: '#DCE7CE',
    summary:
      'Layering washes, botanical pigments, and calm studio exercises for everyday sketchbooks.',
    excerpt:
      'Chapter 1 — Before pigment touches cold-pressed cotton, let clean water teach the paper how to breathe. A single tilted board and two soft brushes are enough for an afternoon of quiet study. Mix your earth tones slowly in ceramic wells, watching how ochre settles into the tooth of the sheet.',
  },
  {
    id: 'book-cosmos',
    title: 'Cosmos & Quiet Hours',
    author: 'Dr. Nadia Farid',
    category: 'Science',
    modes: ['read', 'buy', 'borrow'],
    condition: 'New',
    buyPrice: 28,
    weeklyBorrowPrice: 5,
    formats: ['Physical', 'Soft Copy'],
    coverTone: '#3B2418',
    coverAccent: '#E9A14B',
    summary:
      'Essays on nocturnal observation, star charts, and the discipline of patient curiosity.',
    excerpt:
      'Part I — Every observatory begins as a quiet room with a notebook. Long before telescopes grew to hills of steel, astronomers kept the night by ink, brass dividers, and steady attention. To chart a constellation is to learn the patience of seasonal return.',
  },
  {
    id: 'book-craft-q14',
    title: 'Craft & Paper Quarterly #14',
    author: 'AREA Editorial',
    category: 'Magazines',
    modes: ['read', 'buy'],
    condition: 'New',
    buyPrice: 12,
    coverTone: '#9B5B12',
    coverAccent: '#F6D1A2',
    summary:
      'Neighborhood bookbinders, natural linen dyes, and interviews with local studio makers.',
    excerpt:
      'Editorial Note — Issue 14 gathers six neighborhood workshops where thread, paste, and paper still move at the speed of hands. Inside, we visit an Oakwood bindery restoring nineteenth-century folios and share a step-by-step guide to Japanese stab binding.',
  },
  {
    id: 'book-architecture',
    title: 'Light in Timber Rooms',
    author: 'Kenji Sato',
    category: 'Academic',
    modes: ['read', 'buy', 'borrow'],
    condition: 'New',
    buyPrice: 36,
    weeklyBorrowPrice: 7,
    formats: ['Physical', 'Soft Copy'],
    coverTone: '#5A3E2B',
    coverAccent: '#D9B99A',
    summary:
      'Architectural essays on reading halls, arched clerestories, and acoustic warmth.',
    excerpt:
      'Section 2 — Wood softens both reverberation and glare, turning a public hall into a refuge for concentration. When morning sun enters through tall arched mullions, warm grain absorbs the sharpness of the hour and invites unhurried reading.',
  },
  {
    id: 'book-stitch',
    title: 'Slow Stitch & Linen Motifs',
    author: 'Leila Mansour',
    category: 'Fiction',
    modes: ['read', 'buy'],
    condition: 'New',
    buyPrice: 19,
    coverTone: '#795640',
    coverAccent: '#E3F3FF',
    summary:
      'Short stories woven around heirloom embroidery patterns and neighborhood craft circles.',
    excerpt:
      'The Green Hoop — Every Tuesday afternoon, three chairs gathered beneath the arched window. Between spools of dyed flax and half-finished botanical borders, stories passed from grandmother to apprentice in even, unhurried stitches.',
  },
  {
    id: 'book-botanical',
    title: 'The Botanical Sketchbook',
    author: 'Clara Lindholm',
    category: 'Volumes',
    modes: ['buy', 'borrow'],
    condition: 'New',
    buyPrice: 32,
    weeklyBorrowPrice: 6,
    formats: ['Physical'],
    coverTone: '#6F8F56',
    coverAccent: '#F7F1E8',
    summary:
      'Field drawings of woodland ferns, pressed leaves, and seasonal ink annotations.',
    excerpt:
      'Introduction — Carry a soft 2B pencil and a folded linen cloth. Notice the stem before the petal, and date every margin with the weather of the morning.',
  },
  {
    id: 'book-novelist',
    title: 'Letters to a Young Novelist',
    author: 'Tomasz Kowalski',
    category: 'Second-hand',
    modes: ['buy', 'borrow'],
    condition: 'Second-hand',
    buyPrice: 11,
    weeklyBorrowPrice: 3,
    formats: ['Physical'],
    coverTone: '#B86C17',
    coverAccent: '#FCF9F4',
    summary:
      'Well-loved paperback edition with clean margins and thoughtful notes on story craft.',
    excerpt:
      'Letter IV — Read slowly, keep a commonplace book, and trust the quiet scenes between major events. A room where a character pauses to make tea often reveals more than a chapter of speech.',
  },
  {
    id: 'book-orchard',
    title: "The Orchard Keeper's Almanac",
    author: 'Maren Solberg',
    category: 'Novels',
    modes: ['buy', 'borrow'],
    condition: 'Second-hand',
    buyPrice: 14,
    weeklyBorrowPrice: 3,
    formats: ['Physical', 'Soft Copy'],
    coverTone: '#4D91DB',
    coverAccent: '#F2E8DA',
    summary:
      'A gentle seasonal novel set across three generations of a valley library and apple farm.',
    excerpt:
      'Autumn — The ledger opened to October, smelling faintly of cedar shavings and rain. Outside the porch windows, crates of russet apples waited beside the bookmobile.',
  },
];

export const READING_SPACES = [
  {
    id: 'loc-oakwood',
    name: 'Central Oakwood Library',
    district: 'Oakwood',
    address: '214 Elmwood Ave, Oakwood',
    openingHours: '8:00 AM – 9:00 PM',
    startHour: 8,
    endHour: 21,
    capacity: 6,
    hourlyPrice: 6,
    closedWeekdays: [],
    accentColor: '#9B5B12',
    amenities: ['Arched windows', 'Brass reading lamps', 'Power outlets'],
    spots: [
      {
        id: 'window-nook',
        name: 'Window Nook',
        description: 'Plush armchair beside the arched windows',
        hourlyPrice: 8,
        maxSeats: 2,
      },
      {
        id: 'quiet-desk',
        name: 'Quiet Desk',
        description: 'Individual oak desk with warm task lamp',
        hourlyPrice: 7,
        maxSeats: 2,
      },
      {
        id: 'group-table',
        name: 'Group Table',
        description: 'Long walnut table for shared study',
        hourlyPrice: 6,
        maxSeats: 6,
      },
    ],
  },
  {
    id: 'loc-riverside',
    name: 'Riverside Mezzanine Reading Hub',
    district: 'Riverside',
    address: '88 Canal Walk, Riverside',
    openingHours: '9:00 AM – 10:00 PM',
    startHour: 9,
    endHour: 22,
    capacity: 4,
    hourlyPrice: 8,
    closedWeekdays: [1], // Closed Mondays
    accentColor: '#526B40',
    amenities: ['Skylight loft', 'Herbal tea bar', 'Silent acoustics'],
    spots: [
      {
        id: 'window-nook',
        name: 'Window Nook',
        description: 'River-view banquette with cushions',
        hourlyPrice: 10,
        maxSeats: 2,
      },
      {
        id: 'quiet-desk',
        name: 'Quiet Desk',
        description: 'Ergonomic timber desk under the skylight',
        hourlyPrice: 9,
        maxSeats: 2,
      },
      {
        id: 'group-table',
        name: 'Group Table',
        description: 'Four-seat reading table near the tea bar',
        hourlyPrice: 8,
        maxSeats: 4,
      },
    ],
  },
  {
    id: 'loc-heritage',
    name: 'Old Town Heritage Archive',
    district: 'Old Town',
    address: '17 Lantern Square, Old Town',
    openingHours: '10:00 AM – 8:00 PM',
    startHour: 10,
    endHour: 20,
    capacity: 8,
    hourlyPrice: 9,
    closedWeekdays: [0], // Closed Sundays
    accentColor: '#5A3E2B',
    amenities: ['Reference stacks', 'Leather armchairs', 'Bookstands'],
    spots: [
      {
        id: 'window-nook',
        name: 'Window Nook',
        description: 'Deep green leather armchair by the hearth',
        hourlyPrice: 12,
        maxSeats: 2,
      },
      {
        id: 'quiet-desk',
        name: 'Quiet Desk',
        description: 'Heritage reading carrel with brass bookstand',
        hourlyPrice: 11,
        maxSeats: 2,
      },
      {
        id: 'group-table',
        name: 'Group Table',
        description: 'Long archive table for research groups',
        hourlyPrice: 9,
        maxSeats: 8,
      },
    ],
  },
  {
    id: 'loc-cedar',
    name: 'Cedar Lane Community Study',
    district: 'Northside',
    address: '402 Cedar Lane, Northside',
    openingHours: '7:00 AM – 7:00 PM',
    startHour: 7,
    endHour: 19,
    capacity: 5,
    hourlyPrice: 5,
    closedWeekdays: [],
    accentColor: '#4D91DB',
    amenities: ['Morning sunlight', 'Fast Wi-Fi', 'Neighborhood shelf'],
    spots: [
      {
        id: 'window-nook',
        name: 'Window Nook',
        description: 'Sunny corner bench overlooking the garden',
        hourlyPrice: 6,
        maxSeats: 2,
      },
      {
        id: 'quiet-desk',
        name: 'Quiet Desk',
        description: 'Compact pine desk in the calm zone',
        hourlyPrice: 5,
        maxSeats: 1,
      },
      {
        id: 'group-table',
        name: 'Group Table',
        description: 'Shared community table for up to five',
        hourlyPrice: 5,
        maxSeats: 5,
      },
    ],
  },
];

export const HOBBY_VENUES = [
  {
    id: 'venue-willow-atelier',
    name: 'Willow Stitch & Watercolor Atelier',
    address: '52 Maple Court, Oakwood',
    openingHours: '9:00 AM – 8:00 PM',
    hobbies: ['Painting', 'Embroidery', 'Drawing'],
    hourlyPrice: 15,
    description: 'North-facing arched windows, deep ceramic wash sinks, tilted easels, and thread wall.',
  },
  {
    id: 'venue-hearth-yarn',
    name: 'Hearthside Yarn & Stitch House',
    address: '119 Orchard Street, Riverside',
    openingHours: '10:00 AM – 9:00 PM',
    hobbies: ['Crocheting', 'Embroidery'],
    hourlyPrice: 12,
    description: 'Soft armchairs, warm floor lamps, pattern library, and round oak craft tables.',
  },
  {
    id: 'venue-marigold',
    name: 'Marigold Paper & Pigment Loft',
    address: '74 Linden Blvd, Northside',
    openingHours: '10:00 AM – 8:00 PM',
    hobbies: ['Coloring', 'Drawing', 'Painting'],
    hourlyPrice: 11,
    description: 'Sun-drenched glass nook overlooking courtyard trees with heavy maple worktables.',
  },
];

export function getReadingSpaces() {
  return venueRegistry.mergeReadingSpaces(READING_SPACES);
}

export function formatHour(hour24) {
  const h = hour24 % 24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${suffix}`;
}

export function getDefaultBookedHours(entityId, dateStr) {
  let hash = 0;
  const key = `${entityId}:${dateStr}`;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 997;
  }
  const pool = [10, 11, 13, 14, 15, 16, 18];
  const first = pool[hash % pool.length] ?? 11;
  const second = pool[(hash + 3) % pool.length] ?? 15;
  return first === second ? [first] : [first, second];
}
