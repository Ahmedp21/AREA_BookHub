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
/** @typedef {{ Hub_ID: string, Hub_Name: string, Phone: string, Opening_Hours: string, Location: string, Hub_Type: 'Hobby Hub', Summary: string, startHour: number, endHour: number, closedWeekdays: number[], Hobby_Category_IDs: string[] }} Hobby_Hub */
/** @typedef {{ Room_ID: string, Hub_ID: string, Name: string, Capacity: number, Price_per_hour: number }} Room */
/** @typedef {{ Equipment_ID: string, Name: string }} Equipment */
/** @typedef {{ Available_Equipment_ID: string, Hub_ID: string, Equipment_ID: string, Name: string, Quantity: number, Price_per_hour: number }} Available_Equipment */
/** @typedef {{ Listing_ID: string, Hub_ID: string, Room_ID: string, Type: string, Available_Places: number, Price_per_hour: number, Description: string, Hobby_Category_IDs: string[] }} Hobby_Listed_Booking */

/** @type {Hobby_Category[]} */
export const HOBBY_CATEGORIES = [
  {
    categoryId: 'hc-watercolor',
    name: 'Painting & Watercolor',
    description: 'Botanical washes, gouache panels, and natural light drawing benches.',
    icon: 'Palette',
    attachedHubIds: ['hub-willow', 'hub-lantern'],
  },
  {
    categoryId: 'hc-textiles',
    name: 'Knitting & Embroidery',
    description: 'Sashiko visible mending, crochet circles, and linen hoop tables.',
    icon: 'Scissors',
    attachedHubIds: ['hub-willow'],
  },
  {
    categoryId: 'hc-calligraphy',
    name: 'Calligraphy & Journaling',
    description: 'Fountain-pen benches, brass nibs, and handmade paper binding.',
    icon: 'PenTool',
    attachedHubIds: ['hub-willow', 'hub-cedar'],
  },
  {
    categoryId: 'hc-ceramics',
    name: 'Clay & Botanical Press',
    description: 'Hand-building tables with wash sinks, boards, and flower presses.',
    icon: 'Sparkles',
    attachedHubIds: ['hub-lantern', 'hub-cedar'],
  },
  {
    categoryId: 'hc-boardgames',
    name: 'Board Games & Chess',
    description: 'Wide timber group tables suited for strategy games and puzzles.',
    icon: 'Puzzle',
    attachedHubIds: ['hub-cedar'],
  },
  {
    categoryId: 'hc-writing',
    name: 'Writing & Reading',
    description: 'Quiet shared tables adjacent to AREA reference shelves.',
    icon: 'Feather',
    attachedHubIds: ['hub-willow', 'hub-lantern'],
  },
];

/** @type {Hobby_Hub[]} */
export const HOBBY_HUBS = [
  {
    hubId: 'hub-willow',
    hubName: 'Willow Stitch & Watercolor Atelier',
    phone: '(555) 284-3390',
    openingHours: '9:00 AM – 8:00 PM',
    location: '52 Maple Court, Oakwood',
    hubType: 'Hobby Hub',
    summary: 'North-facing windows, washable oak benches, and shared textile tools.',
    startHour: 9,
    endHour: 20,
    closedWeekdays: [1], // Mondays closed for studio maintenance
    hobbyCategoryIds: ['hc-watercolor', 'hc-textiles', 'hc-calligraphy', 'hc-writing'],
  },
  {
    hubId: 'hub-lantern',
    hubName: 'Old Town Lantern Craft Room',
    phone: '(555) 391-4420',
    openingHours: '10:00 AM – 7:00 PM',
    location: '19 Lantern Square, Old Town',
    hubType: 'Hobby Hub',
    summary: 'Brick-walled corner studio built for calligraphy, washes, and wet clay.',
    startHour: 10,
    endHour: 19,
    closedWeekdays: [2], // Tuesdays closed
    hobbyCategoryIds: ['hc-watercolor', 'hc-ceramics', 'hc-writing'],
  },
  {
    hubId: 'hub-cedar',
    hubName: 'Cedar Community Maker Annex',
    phone: '(555) 480-1180',
    openingHours: '10:00 AM – 9:00 PM',
    location: '402 Cedar Lane, West End',
    hubType: 'Hobby Hub',
    summary: 'Large modular tables for group board games, bookbinding, and print crafts.',
    startHour: 10,
    endHour: 21,
    closedWeekdays: [],
    hobbyCategoryIds: ['hc-calligraphy', 'hc-ceramics', 'hc-boardgames'],
  },
];

/** @type {Room[]} */
export const HOBBY_ROOMS = [
  { roomId: 'rm-1', hubId: 'hub-willow', name: 'North Window Easel Studio', capacity: 8, pricePerHour: 16 },
  { roomId: 'rm-2', hubId: 'hub-willow', name: 'Oak Stitch & Yarn Table', capacity: 6, pricePerHour: 12 },
  { roomId: 'rm-3', hubId: 'hub-lantern', name: 'Wash Sink & Botanical Nook', capacity: 4, pricePerHour: 18 },
  { roomId: 'rm-4', hubId: 'hub-cedar', name: 'Cedar Long Table Hall', capacity: 10, pricePerHour: 14 },
];

/** @type {Equipment[]} */
export const EQUIPMENT_CATALOG = [
  { equipmentId: 'EQ-01', name: 'Tabletop Beechwood Easel' },
  { equipmentId: 'EQ-02', name: 'Mineral Watercolor Palette Set' },
  { equipmentId: 'EQ-03', name: 'Bamboo Embroidery Hoop & Sashiko Kit' },
  { equipmentId: 'EQ-04', name: 'Ergonomic Crochet Hook Roll' },
  { equipmentId: 'EQ-05', name: 'Dip Pen & Ink Calligraphy Caddy' },
  { equipmentId: 'EQ-06', name: 'Wooden Botanical Flower Press' },
  { equipmentId: 'EQ-07', name: 'Tournament Chess & Timer Set' },
];

/** @type {Available_Equipment[]} */
export const AVAILABLE_EQUIPMENT = [
  { availableEquipmentId: 'AE-101', hubId: 'hub-willow', equipmentId: 'EQ-01', name: 'Tabletop Beechwood Easel', quantity: 6, pricePerHour: 3 },
  { availableEquipmentId: 'AE-102', hubId: 'hub-willow', equipmentId: 'EQ-02', name: 'Mineral Watercolor Palette Set', quantity: 8, pricePerHour: 4 },
  { availableEquipmentId: 'AE-103', hubId: 'hub-willow', equipmentId: 'EQ-03', name: 'Bamboo Embroidery Hoop & Sashiko Kit', quantity: 5, pricePerHour: 2 },
  { availableEquipmentId: 'AE-104', hubId: 'hub-willow', equipmentId: 'EQ-04', name: 'Ergonomic Crochet Hook Roll', quantity: 4, pricePerHour: 2 },
  { availableEquipmentId: 'AE-201', hubId: 'hub-lantern', equipmentId: 'EQ-02', name: 'Mineral Watercolor Palette Set', quantity: 5, pricePerHour: 4 },
  { availableEquipmentId: 'AE-202', hubId: 'hub-lantern', equipmentId: 'EQ-06', name: 'Wooden Botanical Flower Press', quantity: 4, pricePerHour: 3 },
  { availableEquipmentId: 'AE-301', hubId: 'hub-cedar', equipmentId: 'EQ-05', name: 'Dip Pen & Ink Calligraphy Caddy', quantity: 6, pricePerHour: 3 },
  { availableEquipmentId: 'AE-302', hubId: 'hub-cedar', equipmentId: 'EQ-07', name: 'Tournament Chess & Timer Set', quantity: 5, pricePerHour: 2 },
];

/** @type {Hobby_Listed_Booking[]} */
export const HOBBY_LISTED_BOOKINGS = [
  {
    listingId: 'LB-301',
    hubId: 'hub-willow',
    roomId: 'rm-1',
    type: 'Art Studio Easel Bench',
    availablePlaces: 8,
    pricePerHour: 16,
    description: 'Wide maple table with wash water jars and natural north light.',
    hobbyCategoryIds: ['hc-watercolor', 'hc-calligraphy'],
  },
  {
    listingId: 'LB-302',
    hubId: 'hub-willow',
    roomId: 'rm-2',
    type: 'Fiber & Stitch Craft Table',
    availablePlaces: 6,
    pricePerHour: 12,
    description: 'Warm oak worktable stocked near textile reference volumes.',
    hobbyCategoryIds: ['hc-textiles', 'hc-writing'],
  },
  {
    listingId: 'LB-303',
    hubId: 'hub-lantern',
    roomId: 'rm-3',
    type: 'Botanical & Clay Bench',
    availablePlaces: 4,
    pricePerHour: 18,
    description: 'Stone-top studio bench adjacent to dedicated wash sinks.',
    hobbyCategoryIds: ['hc-ceramics', 'hc-watercolor'],
  },
  {
    listingId: 'LB-304',
    hubId: 'hub-cedar',
    roomId: 'rm-4',
    type: 'Group Craft & Game Table',
    availablePlaces: 10,
    pricePerHour: 14,
    description: 'Generous timber table for ink work, binding, or board games.',
    hobbyCategoryIds: ['hc-boardgames', 'hc-calligraphy', 'hc-ceramics'],
  },
];

/** Default seeded Booking hours/dates helper (computed from clock) */
export function getSeedBookingDates() {
  return {
    tomorrow: offsetIso(1),
    inThreeDays: offsetIso(3),
  };
}
