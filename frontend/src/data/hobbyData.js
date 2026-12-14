/**
 * ERD-aligned Hobby Hub data models.
 * Entities:
 * - Hub (Hub_ID, Hub_Name, Phone, Opening_Hours, Location) + subtype Hobby_Hub
 * - Hobby_Category (Category_ID, Name, Description) many-to-many with Hobby_Hub
 * - Room (Room_ID, Hub_ID, Name, Capacity, Price_per_hour)
 * - Equipment (Equipment_ID, Name)
 * - Available_Equipment (Available_Equipment_ID, Hub_ID, Equipment_ID, Name, Quantity, Price_per_hour)
 * - Listed_Booking (Listing_ID, Hub_ID, Room_ID, Type, Available_Places)
 * - Book recommendations linked directly to /books (Book_ID)
 */

import { offsetIso } from '../utils/clock.js';

/** @typedef {{ Category_ID: string, Name: string, Description: string, icon: string, attachedHubIds: string[] }} Hobby_Category */
/** @typedef {{ Hub_ID: string, Hub_Name: string, Phone: string, Opening_Hours: string, Location: string, Hub_Type: 'Hobby_Hub', Summary: string, startHour: number, endHour: number, closedWeekdays: number[], Hobby_Category_IDs: string[] }} Hobby_Hub */
/** @typedef {{ Room_ID: string, Hub_ID: string, Name: string, Capacity: number, Price_per_hour: number }} Room */
/** @typedef {{ Equipment_ID: string, Name: string }} Equipment */
/** @typedef {{ Available_Equipment_ID: string, Hub_ID: string, Equipment_ID: string, Name: string, Quantity: number, Price_per_hour: number }} Available_Equipment */
/** @typedef {{ Listing_ID: string, Hub_ID: string, Room_ID: string, Type: string, Available_Places: number, Price_per_hour: number, Description: string, Hobby_Category_IDs: string[] }} Hobby_Listed_Booking */

/** @type {Hobby_Category[]} */
export const HOBBY_CATEGORIES = [
  {
    Category_ID: 'hc-watercolor',
    Name: 'Painting & Watercolor',
    Description: 'Botanical washes, gouache panels, and natural light drawing benches.',
    icon: 'Palette',
    attachedHubIds: ['hub-willow', 'hub-lantern'],
  },
  {
    Category_ID: 'hc-textiles',
    Name: 'Knitting & Embroidery',
    Description: 'Sashiko visible mending, crochet circles, and linen hoop tables.',
    icon: 'Scissors',
    attachedHubIds: ['hub-willow'],
  },
  {
    Category_ID: 'hc-calligraphy',
    Name: 'Calligraphy & Journaling',
    Description: 'Fountain-pen benches, brass nibs, and handmade paper binding.',
    icon: 'PenTool',
    attachedHubIds: ['hub-willow', 'hub-cedar'],
  },
  {
    Category_ID: 'hc-ceramics',
    Name: 'Clay & Botanical Press',
    Description: 'Hand-building tables with wash sinks, boards, and flower presses.',
    icon: 'Sparkles',
    attachedHubIds: ['hub-lantern', 'hub-cedar'],
  },
  {
    Category_ID: 'hc-boardgames',
    Name: 'Board Games & Chess',
    Description: 'Wide timber group tables suited for strategy games and puzzles.',
    icon: 'Puzzle',
    attachedHubIds: ['hub-cedar'],
  },
  {
    Category_ID: 'hc-writing',
    Name: 'Writing & Reading',
    Description: 'Quiet shared tables adjacent to AREA reference shelves.',
    icon: 'Feather',
    attachedHubIds: ['hub-willow', 'hub-lantern'],
  },
];

/** @type {Hobby_Hub[]} */
export const HOBBY_HUBS = [
  {
    Hub_ID: 'hub-willow',
    Hub_Name: 'Willow Stitch & Watercolor Atelier',
    Phone: '(555) 284-3390',
    Opening_Hours: '9:00 AM – 8:00 PM',
    Location: '52 Maple Court, Oakwood',
    Hub_Type: 'Hobby_Hub',
    Summary: 'North-facing windows, washable oak benches, and shared textile tools.',
    startHour: 9,
    endHour: 20,
    closedWeekdays: [1], // Mondays closed for studio maintenance
    Hobby_Category_IDs: ['hc-watercolor', 'hc-textiles', 'hc-calligraphy', 'hc-writing'],
  },
  {
    Hub_ID: 'hub-lantern',
    Hub_Name: 'Old Town Lantern Craft Room',
    Phone: '(555) 391-4420',
    Opening_Hours: '10:00 AM – 7:00 PM',
    Location: '19 Lantern Square, Old Town',
    Hub_Type: 'Hobby_Hub',
    Summary: 'Brick-walled corner studio built for calligraphy, washes, and wet clay.',
    startHour: 10,
    endHour: 19,
    closedWeekdays: [2], // Tuesdays closed
    Hobby_Category_IDs: ['hc-watercolor', 'hc-ceramics', 'hc-writing'],
  },
  {
    Hub_ID: 'hub-cedar',
    Hub_Name: 'Cedar Community Maker Annex',
    Phone: '(555) 480-1180',
    Opening_Hours: '10:00 AM – 9:00 PM',
    Location: '402 Cedar Lane, West End',
    Hub_Type: 'Hobby_Hub',
    Summary: 'Large modular tables for group board games, bookbinding, and print crafts.',
    startHour: 10,
    endHour: 21,
    closedWeekdays: [],
    Hobby_Category_IDs: ['hc-calligraphy', 'hc-ceramics', 'hc-boardgames'],
  },
];

/** @type {Room[]} */
export const HOBBY_ROOMS = [
  { Room_ID: 'rm-1', Hub_ID: 'hub-willow', Name: 'North Window Easel Studio', Capacity: 8, Price_per_hour: 16 },
  { Room_ID: 'rm-2', Hub_ID: 'hub-willow', Name: 'Oak Stitch & Yarn Table', Capacity: 6, Price_per_hour: 12 },
  { Room_ID: 'rm-3', Hub_ID: 'hub-lantern', Name: 'Wash Sink & Botanical Nook', Capacity: 4, Price_per_hour: 18 },
  { Room_ID: 'rm-4', Hub_ID: 'hub-cedar', Name: 'Cedar Long Table Hall', Capacity: 10, Price_per_hour: 14 },
];

/** @type {Equipment[]} */
export const EQUIPMENT_CATALOG = [
  { Equipment_ID: 'EQ-01', Name: 'Tabletop Beechwood Easel' },
  { Equipment_ID: 'EQ-02', Name: 'Mineral Watercolor Palette Set' },
  { Equipment_ID: 'EQ-03', Name: 'Bamboo Embroidery Hoop & Sashiko Kit' },
  { Equipment_ID: 'EQ-04', Name: 'Ergonomic Crochet Hook Roll' },
  { Equipment_ID: 'EQ-05', Name: 'Dip Pen & Ink Calligraphy Caddy' },
  { Equipment_ID: 'EQ-06', Name: 'Wooden Botanical Flower Press' },
  { Equipment_ID: 'EQ-07', Name: 'Tournament Chess & Timer Set' },
];

/** @type {Available_Equipment[]} */
export const AVAILABLE_EQUIPMENT = [
  { Available_Equipment_ID: 'AE-101', Hub_ID: 'hub-willow', Equipment_ID: 'EQ-01', Name: 'Tabletop Beechwood Easel', Quantity: 6, Price_per_hour: 3 },
  { Available_Equipment_ID: 'AE-102', Hub_ID: 'hub-willow', Equipment_ID: 'EQ-02', Name: 'Mineral Watercolor Palette Set', Quantity: 8, Price_per_hour: 4 },
  { Available_Equipment_ID: 'AE-103', Hub_ID: 'hub-willow', Equipment_ID: 'EQ-03', Name: 'Bamboo Embroidery Hoop & Sashiko Kit', Quantity: 5, Price_per_hour: 2 },
  { Available_Equipment_ID: 'AE-104', Hub_ID: 'hub-willow', Equipment_ID: 'EQ-04', Name: 'Ergonomic Crochet Hook Roll', Quantity: 4, Price_per_hour: 2 },
  { Available_Equipment_ID: 'AE-201', Hub_ID: 'hub-lantern', Equipment_ID: 'EQ-02', Name: 'Mineral Watercolor Palette Set', Quantity: 5, Price_per_hour: 4 },
  { Available_Equipment_ID: 'AE-202', Hub_ID: 'hub-lantern', Equipment_ID: 'EQ-06', Name: 'Wooden Botanical Flower Press', Quantity: 4, Price_per_hour: 3 },
  { Available_Equipment_ID: 'AE-301', Hub_ID: 'hub-cedar', Equipment_ID: 'EQ-05', Name: 'Dip Pen & Ink Calligraphy Caddy', Quantity: 6, Price_per_hour: 3 },
  { Available_Equipment_ID: 'AE-302', Hub_ID: 'hub-cedar', Equipment_ID: 'EQ-07', Name: 'Tournament Chess & Timer Set', Quantity: 5, Price_per_hour: 2 },
];

/** @type {Hobby_Listed_Booking[]} */
export const HOBBY_LISTED_BOOKINGS = [
  {
    Listing_ID: 'LB-301',
    Hub_ID: 'hub-willow',
    Room_ID: 'rm-1',
    Type: 'Art Studio Easel Bench',
    Available_Places: 8,
    Price_per_hour: 16,
    Description: 'Wide maple table with wash water jars and natural north light.',
    Hobby_Category_IDs: ['hc-watercolor', 'hc-calligraphy'],
  },
  {
    Listing_ID: 'LB-302',
    Hub_ID: 'hub-willow',
    Room_ID: 'rm-2',
    Type: 'Fiber & Stitch Craft Table',
    Available_Places: 6,
    Price_per_hour: 12,
    Description: 'Warm oak worktable stocked near textile reference volumes.',
    Hobby_Category_IDs: ['hc-textiles', 'hc-writing'],
  },
  {
    Listing_ID: 'LB-303',
    Hub_ID: 'hub-lantern',
    Room_ID: 'rm-3',
    Type: 'Botanical & Clay Bench',
    Available_Places: 4,
    Price_per_hour: 18,
    Description: 'Stone-top studio bench adjacent to dedicated wash sinks.',
    Hobby_Category_IDs: ['hc-ceramics', 'hc-watercolor'],
  },
  {
    Listing_ID: 'LB-304',
    Hub_ID: 'hub-cedar',
    Room_ID: 'rm-4',
    Type: 'Group Craft & Game Table',
    Available_Places: 10,
    Price_per_hour: 14,
    Description: 'Generous timber table for ink work, binding, or board games.',
    Hobby_Category_IDs: ['hc-boardgames', 'hc-calligraphy', 'hc-ceramics'],
  },
];

/** Default seeded Booking hours/dates helper (computed from clock) */
export function getSeedBookingDates() {
  return {
    tomorrow: offsetIso(1),
    inThreeDays: offsetIso(3),
  };
}
