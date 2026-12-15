import { BOOKS } from '../data/catalog.js';
import {
  ADMIN_ENV_EMAILS,
  HUB_TYPES,
  isAdminRole,
  normalizeHubType,
  normalizeRole,
  ROLES,
} from '../config/roles.js';
import {
  formatDateShort,
  getNowIsoTimestamp,
  getTodayIso,
  offsetIso,
} from '../utils/clock.js';
import { getBookingCancellationMessage } from '../utils/bookingCancellation.js';
import { hashPassword, verifyPasswordHash } from '../utils/crypto.js';

export function makeRentCompositeKey(clientEmail, listingId, startDate) {
  return `${String(clientEmail || '').trim().toLowerCase()}::${String(listingId || '')}::${String(startDate || '').slice(0, 10)}`;
}

const ACCOUNTS_KEY = 'area_accounts_db_v1';
const SESSION_KEY = 'area_auth_session_v1';
export const SYSTEM_ADMIN_EMAIL = ADMIN_ENV_EMAILS[ROLES.SYSTEM_ADMIN];
export const LIBRARY_ADMIN_EMAIL = ADMIN_ENV_EMAILS[ROLES.LIBRARY_ADMIN];
export const HUB_ADMIN_EMAIL = ADMIN_ENV_EMAILS[ROLES.HUB_ADMIN];
export const HOBBY_HUB_ADMIN_CREDENTIALS = {
  email: ADMIN_ENV_EMAILS.HOBBY_HUB_ADMIN,
  password: 'hobby123',
};
export const READING_SPACE_ADMIN_CREDENTIALS = {
  email: ADMIN_ENV_EMAILS.READING_SPACE_ADMIN,
  password: 'reading123',
};
export const PUBLIC_SIGNUP_ROLES = [ROLES.CLIENT];

/**
 * @typedef {'Confirmed' | 'Pending' | 'Cancelled'} BookingStatus
 * @typedef {'orders' | 'borrowed' | 'reserved'} LendingTab
 * @typedef {'Delivered' | 'In Transit' | 'Processing' | 'Borrowed' | 'Overdue' | 'Returned' | 'Ready for Pickup' | 'Pending' | 'Cancelled'} OrderStatus
 */

/**
 * @typedef {Object} NotificationPreferences
 * @property {boolean} bookingReminders
 * @property {boolean} dueDateAlerts
 * @property {boolean} newArrivals
 * @property {boolean} hobbyEvents
 */

/**
 * @typedef {Object} ReaderCardInfo
 * @property {string} memberId
 * @property {string} joinDate
 * @property {'Active' | 'Pending' | 'Suspended'} status
 * @property {string} tier
 * @property {string} homeBranch
 * @property {number} borrowLimit
 */

/**
 * @typedef {Object} UserAccount
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {string} phone
 * @property {string} avatarColor
 * @property {string} avatarUrl
 * @property {string} userType
 * @property {ReaderCardInfo} readerCard
 * @property {NotificationPreferences} preferences
 */

/**
 * @typedef {Object} SpaceBookingItem
 * @property {string} id
 * @property {string} locationId
 * @property {string} locationName
 * @property {string} spotName
 * @property {string} dateStr
 * @property {string} dateLabel
 * @property {number} startHour
 * @property {number} duration
 * @property {string} timeRange
 * @property {number} seats
 * @property {number} total
 * @property {BookingStatus} status
 * @property {string} notes
 * @property {string} createdAt
 */

/**
 * @typedef {Object} BookOrderRecord
 * @property {string} id
 * @property {string} orderRef
 * @property {LendingTab} category
 * @property {string} title
 * @property {string} author
 * @property {string} coverTone
 * @property {string} coverAccent
 * @property {string} format
 * @property {string} orderedDate
 * @property {string} [dueDate]
 * @property {string} [returnedDate]
 * @property {string} [pickupUntil]
 * @property {number} total
 * @property {OrderStatus} status
 * @property {number} renewalsLeft
 * @property {string[]} trackingSteps
 */

/**
 * @typedef {Object} SavedBookItem
 * @property {string} id
 * @property {string} title
 * @property {string} author
 * @property {string} category
 * @property {string} coverTone
 * @property {string} coverAccent
 * @property {number} buyPrice
 */

const delay = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));

function formatOffsetDate(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return {
    iso: date.toISOString().slice(0, 10),
    label: date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
  };
}

function getBookMeta(bookId) {
  return BOOKS.find((b) => b.id === bookId) || BOOKS[0];
}

function createDemoAccountData() {
  const tomorrow = formatOffsetDate(2);
  const nextWeek = formatOffsetDate(6);
  const lastWeek = formatOffsetDate(-8);
  const orderedRecent = formatOffsetDate(-3);
  const orderedPast = formatOffsetDate(-16);
  const dueSoon = formatOffsetDate(5);
  const overdueDate = formatOffsetDate(-3);
  const returnedDate = formatOffsetDate(-11);
  const holdExpiry = formatOffsetDate(4);

  const b1 = getBookMeta('book-watercolor');
  const b2 = getBookMeta('book-craft-q14');
  const b3 = getBookMeta('book-cosmos');
  const b4 = getBookMeta('book-architecture');
  const b5 = getBookMeta('book-novelist');
  const b6 = getBookMeta('book-botanical');
  const b7 = getBookMeta('book-orchard');
  const b8 = getBookMeta('book-stitch');

  return {
    account: {
      id: 'usr-clara-01',
      name: 'Clara Vance',
      email: 'clara@area.library',
      phone: '(555) 284-1940',
      address: '42 Maple Street, Apt 3B',
      accountStatus: 'Active',
      avatarColor: 'sage',
      avatarUrl: '',
      userType: ROLES.CLIENT,
      readerCard: {
        memberId: 'AREA-2025-0842',
        joinDate: 'March 14, 2025',
        status: 'Active',
        tier: 'Neighborhood Reader',
        homeBranch: 'Central Oakwood Library',
        borrowLimit: 8,
      },
      preferences: {
        bookingReminders: true,
        dueDateAlerts: true,
        newArrivals: true,
        hobbyEvents: false,
      },
    },
    password: 'reader123',
    bookings: [
      {
        id: 'bk-demo-101',
        locationId: 'loc-oakwood',
        locationName: 'Central Oakwood Library',
        spotName: 'Window Nook',
        dateStr: tomorrow.iso,
        dateLabel: tomorrow.label,
        startHour: 10,
        duration: 2,
        timeRange: '10:00 AM – 12:00 PM',
        seats: 2,
        total: 16,
        status: 'Confirmed',
        notes: 'Near the south arched window if free.',
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        id: 'bk-demo-102',
        locationId: 'loc-riverside',
        locationName: 'Riverside Mezzanine Reading Hub',
        spotName: 'Quiet Desk',
        dateStr: nextWeek.iso,
        dateLabel: nextWeek.label,
        startHour: 14,
        duration: 3,
        timeRange: '2:00 PM – 5:00 PM',
        seats: 1,
        total: 27,
        status: 'Pending',
        notes: 'Awaiting mezzanine desk confirmation.',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
    orders: [
      {
        id: 'ORD-201',
        orderId: 'ORD-201',
        orderRef: 'ORD-201',
        kind: 'Purchase',
        itemCount: 1,
        status: 'Paid',
        orderedDate: formatDateShort(offsetIso(-6)),
        total: 12,
        transaction: {
          paymentMethod: 'Card •• 4242',
          datetime: new Date(Date.now() - 86400000 * 6).toISOString(),
          totalQuantity: 1,
          totalPrice: 12,
        },
        items: [
          {
            orderItemId: 'OI-201-1',
            listingId: 'LIB-DIG-3',
            bookId: 'book-craft-q14',
            title: getBookMeta('book-craft-q14').title,
            author: getBookMeta('book-craft-q14').author,
            digitalOrPhysical: 'Digital',
            quantity: 1,
            unitPrice: 12,
          },
        ],
        title: getBookMeta('book-craft-q14').title,
        author: getBookMeta('book-craft-q14').author,
        coverTone: getBookMeta('book-craft-q14').coverTone,
        coverAccent: getBookMeta('book-craft-q14').coverAccent,
      },
      {
        id: 'ORD-202',
        orderId: 'ORD-202',
        orderRef: 'ORD-202',
        kind: 'Purchase',
        itemCount: 1,
        status: 'Delivered',
        orderedDate: formatDateShort(offsetIso(-14)),
        total: 24,
        transaction: {
          paymentMethod: 'Card •• 4242',
          datetime: new Date(Date.now() - 86400000 * 14).toISOString(),
          totalQuantity: 1,
          totalPrice: 24,
        },
        items: [
          {
            orderItemId: 'OI-202-1',
            listingId: 'LIB-OAK-1',
            bookId: 'book-watercolor',
            title: getBookMeta('book-watercolor').title,
            author: getBookMeta('book-watercolor').author,
            digitalOrPhysical: 'Physical',
            quantity: 1,
            unitPrice: 24,
          },
        ],
        title: getBookMeta('book-watercolor').title,
        author: getBookMeta('book-watercolor').author,
        coverTone: getBookMeta('book-watercolor').coverTone,
        coverAccent: getBookMeta('book-watercolor').coverAccent,
      },
      {
        id: 'ORD-203',
        orderId: 'ORD-203',
        orderRef: 'ORD-203',
        kind: 'Purchase',
        itemCount: 1,
        status: 'Pending Payment',
        orderedDate: formatDateShort(offsetIso(0)),
        total: 32,
        transaction: null,
        items: [
          {
            orderItemId: 'OI-203-1',
            listingId: 'LIB-OAK-6',
            bookId: 'book-botanical',
            title: getBookMeta('book-botanical').title,
            author: getBookMeta('book-botanical').author,
            digitalOrPhysical: 'Physical',
            quantity: 1,
            unitPrice: 32,
          },
        ],
        title: getBookMeta('book-botanical').title,
        author: getBookMeta('book-botanical').author,
        coverTone: getBookMeta('book-botanical').coverTone,
        coverAccent: getBookMeta('book-botanical').coverAccent,
      },
      {
        id: 'ORD-RNT-101',
        orderId: 'ORD-RNT-101',
        orderRef: 'ORD-RNT-101',
        kind: 'Rent_Payment',
        itemCount: 1,
        status: 'Paid',
        orderedDate: formatDateShort(offsetIso(-5)),
        total: 4,
        transaction: {
          paymentMethod: 'Card •• 4242',
          datetime: new Date(Date.now() - 86400000 * 5).toISOString(),
          totalQuantity: 1,
          totalPrice: 4,
        },
        items: [],
        rentListingId: 'LIB-DIG-5',
        rentStartDate: offsetIso(-5),
        rentEndDate: offsetIso(2),
        title: getBookMeta('book-stitch').title,
        author: getBookMeta('book-stitch').author,
        coverTone: getBookMeta('book-stitch').coverTone,
        coverAccent: getBookMeta('book-stitch').coverAccent,
      },
    ],
    rentals: [
      {
        rentKey: makeRentCompositeKey('clara@area.library', 'LIB-DIG-5', offsetIso(-5)),
        clientEmail: 'clara@area.library',
        listingId: 'LIB-DIG-5',
        bookId: 'book-stitch',
        title: getBookMeta('book-stitch').title,
        author: getBookMeta('book-stitch').author,
        digitalOrPhysical: 'Digital',
        providerName: 'Central Oakwood Library',
        startDate: offsetIso(-5),
        endDate: offsetIso(2),
        weeklyPrice: 3,
        totalPrice: 3,
        rentCapability: true,
        orderId: 'ORD-RNT-101',
        transaction: {
          paymentMethod: 'Card •• 4242',
          datetime: new Date(Date.now() - 86400000 * 5).toISOString(),
          totalQuantity: 1,
          totalPrice: 3,
        },
        coverTone: getBookMeta('book-stitch').coverTone,
        coverAccent: getBookMeta('book-stitch').coverAccent,
      },
      {
        rentKey: makeRentCompositeKey('clara@area.library', 'LIB-RIV-2', offsetIso(-4)),
        clientEmail: 'clara@area.library',
        listingId: 'LIB-RIV-2',
        bookId: 'book-cosmos',
        title: getBookMeta('book-cosmos').title,
        author: getBookMeta('book-cosmos').author,
        digitalOrPhysical: 'Both',
        providerName: 'Riverside Mezzanine Library',
        startDate: offsetIso(-4),
        endDate: offsetIso(10),
        weeklyPrice: 4,
        totalPrice: 8,
        rentCapability: true,
        orderId: 'ORD-RNT-102',
        transaction: {
          paymentMethod: 'Card •• 4242',
          datetime: new Date(Date.now() - 86400000 * 4).toISOString(),
          totalQuantity: 1,
          totalPrice: 8,
        },
        coverTone: getBookMeta('book-cosmos').coverTone,
        coverAccent: getBookMeta('book-cosmos').coverAccent,
      },
      {
        rentKey: makeRentCompositeKey('clara@area.library', 'LIB-OAK-4', offsetIso(-17)),
        clientEmail: 'clara@area.library',
        listingId: 'LIB-OAK-4',
        bookId: 'book-architecture',
        title: getBookMeta('book-architecture').title,
        author: getBookMeta('book-architecture').author,
        digitalOrPhysical: 'Both',
        providerName: 'Central Oakwood Library',
        startDate: offsetIso(-17),
        endDate: offsetIso(-3),
        weeklyPrice: 7,
        totalPrice: 14,
        rentCapability: true,
        orderId: 'ORD-RNT-103',
        transaction: {
          paymentMethod: 'Card •• 4242',
          datetime: new Date(Date.now() - 86400000 * 17).toISOString(),
          totalQuantity: 1,
          totalPrice: 14,
        },
        coverTone: getBookMeta('book-architecture').coverTone,
        coverAccent: getBookMeta('book-architecture').coverAccent,
      },
      {
        rentKey: makeRentCompositeKey('clara@area.library', 'LIB-RIV-8', offsetIso(-2)),
        clientEmail: 'clara@area.library',
        listingId: 'LIB-RIV-8',
        bookId: 'book-orchard',
        title: getBookMeta('book-orchard').title,
        author: getBookMeta('book-orchard').author,
        digitalOrPhysical: 'Both',
        providerName: 'Riverside Mezzanine Library',
        startDate: offsetIso(-2),
        endDate: offsetIso(5),
        weeklyPrice: 2,
        totalPrice: 2,
        rentCapability: true,
        orderId: 'ORD-RNT-104',
        transaction: {
          paymentMethod: 'Card •• 4242',
          datetime: new Date(Date.now() - 86400000 * 2).toISOString(),
          totalQuantity: 1,
          totalPrice: 2,
        },
        coverTone: getBookMeta('book-orchard').coverTone,
        coverAccent: getBookMeta('book-orchard').coverAccent,
      },
      {
        rentKey: makeRentCompositeKey('clara@area.library', 'LIB-OAK-6', offsetIso(2)),
        clientEmail: 'clara@area.library',
        listingId: 'LIB-OAK-6',
        bookId: 'book-botanical',
        title: getBookMeta('book-botanical').title,
        author: getBookMeta('book-botanical').author,
        digitalOrPhysical: 'Physical',
        providerName: 'Central Oakwood Library',
        startDate: offsetIso(2),
        endDate: offsetIso(9),
        weeklyPrice: 6,
        totalPrice: 6,
        rentCapability: true,
        orderId: 'ORD-RNT-105',
        transaction: {
          paymentMethod: 'Card •• 4242',
          datetime: new Date().toISOString(),
          totalQuantity: 1,
          totalPrice: 6,
        },
        coverTone: getBookMeta('book-botanical').coverTone,
        coverAccent: getBookMeta('book-botanical').coverAccent,
      },
    ],
  };
}

const SYSTEM_ADMIN_SEED = {
  email: SYSTEM_ADMIN_EMAIL,
  name: 'Clara Bennett',
  role: ROLES.SYSTEM_ADMIN,
  salt: 'afe8805bba460b22aaabd8f0c6396058',
  hash: '1762bf07e19270973555259d70cc328503391e7c60e413a9380aedb5224ecdf8',
};

export function seedSystemAdmin(db) {
  let mutated = false;
  // Remove legacy/duplicate System Administrator accounts.
  for (const [k, rec] of Object.entries(db)) {
    const r = rec?.account?.role || rec?.account?.userType;
    if (
      k === 'systemadmin@aiche.org' ||
      r === 'system_administrator' ||
      (normalizeRole(r) === ROLES.SYSTEM_ADMIN && k !== SYSTEM_ADMIN_EMAIL)
    ) {
      delete db[k];
      mutated = true;
    }
  }

  // Idempotent seed: only create if missing; never duplicate on repeated runs
  if (!db[SYSTEM_ADMIN_EMAIL]) {
    db[SYSTEM_ADMIN_EMAIL] = {
      account: {
        id: 'usr-sysadmin-01',
        name: SYSTEM_ADMIN_SEED.name,
        email: SYSTEM_ADMIN_SEED.email,
        phone: '(555) 201-4400',
        avatarColor: 'brown',
        avatarUrl: '',
        role: SYSTEM_ADMIN_SEED.role,
        userType: SYSTEM_ADMIN_SEED.role,
        emailVerified: true,
        readerCard: {
          memberId: 'AREA-ADMIN-0001',
          joinDate: 'January 1, 2025',
          status: 'Active',
          tier: 'System Administrator',
          homeBranch: 'Central Oakwood Library',
          borrowLimit: 20,
        },
        preferences: {
          bookingReminders: false,
          dueDateAlerts: false,
          newArrivals: false,
          hobbyEvents: false,
        },
      },
      passwordSalt: SYSTEM_ADMIN_SEED.salt,
      passwordHash: SYSTEM_ADMIN_SEED.hash,
      bookings: [],
      orders: [],
      rentals: [],
    };
    mutated = true;
  }
  // Idempotent seed for env-configured Library Admin and Hub Admin accounts
  if (!db[LIBRARY_ADMIN_EMAIL]) {
    const { salt, hash } = hashPassword('library123');
    db[LIBRARY_ADMIN_EMAIL] = {
      account: {
        id: 'usr-libadmin-01',
        name: 'Hannah Okafor',
        email: LIBRARY_ADMIN_EMAIL,
        username: 'hannah.okafor',
        phone: '(555) 284-2210',
        address: '214 Elmwood Ave, Suite 2B',
        city: 'Oakwood',
        avatarColor: 'sage',
        avatarUrl: '',
        role: ROLES.LIBRARY_ADMIN,
        userType: ROLES.LIBRARY_ADMIN,
        assignedLibraryId: 'lib-oakwood',
        emailVerified: true,
        readerCard: {
          memberId: 'AREA-LIB-0001',
          joinDate: 'January 15, 2025',
          status: 'Active',
          tier: 'Library Administrator',
          homeBranch: 'Central Oakwood Library',
          borrowLimit: 12,
        },
        preferences: {
          bookingReminders: true,
          dueDateAlerts: true,
          newArrivals: true,
          hobbyEvents: false,
        },
      },
      passwordSalt: salt,
      passwordHash: hash,
      bookings: [],
      orders: [],
      rentals: [],
    };
    mutated = true;
  }

  if (!db[HUB_ADMIN_EMAIL]) {
    const { salt, hash } = hashPassword('hub123');
    db[HUB_ADMIN_EMAIL] = {
      account: {
        id: 'usr-hubadmin-01',
        name: 'Leila Mansour',
        email: HUB_ADMIN_EMAIL,
        phone: '(555) 284-3390',
        avatarColor: 'amber',
        avatarUrl: '',
        role: ROLES.HUB_ADMIN,
        userType: ROLES.HUB_ADMIN,
        hubAdminType: HUB_TYPES.HOBBY,
        assignedHubIds: ['hub-willow'],
        emailVerified: true,
        readerCard: {
          memberId: 'AREA-HUB-0001',
          joinDate: 'February 1, 2025',
          status: 'Active',
          tier: 'Hub Administrator',
          homeBranch: 'Willow Stitch & Watercolor Atelier',
          borrowLimit: 10,
        },
        preferences: {
          bookingReminders: true,
          dueDateAlerts: false,
          newArrivals: false,
          hobbyEvents: true,
        },
      },
      passwordSalt: salt,
      passwordHash: hash,
      bookings: [],
      orders: [],
      rentals: [],
    };
    mutated = true;
  }

  const legacyHubAdmin = db[HUB_ADMIN_EMAIL]?.account;
  if (legacyHubAdmin) {
    const normalizedHubType = normalizeHubType(
      legacyHubAdmin.hubAdminType ||
        legacyHubAdmin.pendingVenueApplication?.hubType ||
        HUB_TYPES.HOBBY
    );
    if (legacyHubAdmin.hubAdminType !== normalizedHubType) {
      legacyHubAdmin.hubAdminType = normalizedHubType;
      mutated = true;
    }
    if (
      legacyHubAdmin.hubAdminType === HUB_TYPES.HOBBY &&
      Array.isArray(legacyHubAdmin.assignedHubIds)
    ) {
      const scopedHubIds = legacyHubAdmin.assignedHubIds.filter(
        (id) => id !== 'hub-riverside'
      );
      if (scopedHubIds.length !== legacyHubAdmin.assignedHubIds.length) {
        legacyHubAdmin.assignedHubIds = scopedHubIds;
        mutated = true;
      }
    }
  }

  const seedHubAdmin = ({ email, password, id, name, hubId, hubType, phone }) => {
    if (db[email]) return;
    const { salt, hash } = hashPassword(password);
    db[email] = {
      account: {
        id,
        name,
        email,
        phone,
        avatarColor: hubType === HUB_TYPES.READING_SPACE ? 'sage' : 'amber',
        avatarUrl: '',
        role: ROLES.HUB_ADMIN,
        userType: ROLES.HUB_ADMIN,
        hubAdminType: hubType,
        assignedHubIds: [hubId],
        emailVerified: true,
        readerCard: {
          memberId: `AREA-${hubType === HUB_TYPES.READING_SPACE ? 'READ' : 'HOBBY'}-0001`,
          joinDate: 'February 1, 2025',
          status: 'Active',
          tier:
            hubType === HUB_TYPES.READING_SPACE
              ? 'Reading Space Administrator'
              : 'Hobby Hub Administrator',
          homeBranch:
            hubType === HUB_TYPES.READING_SPACE
              ? 'Riverside Mezzanine Reading Hub'
              : 'Willow Stitch & Watercolor Atelier',
          borrowLimit: 10,
        },
        preferences: {
          bookingReminders: true,
          dueDateAlerts: false,
          newArrivals: false,
          hobbyEvents: hubType === HUB_TYPES.HOBBY,
        },
      },
      passwordSalt: salt,
      passwordHash: hash,
      bookings: [],
      orders: [],
      rentals: [],
    };
    mutated = true;
  };
  seedHubAdmin({
    ...HOBBY_HUB_ADMIN_CREDENTIALS,
    id: 'usr-hobbyhubadmin-01',
    name: 'Leila Mansour',
    phone: '(555) 284-3390',
    hubId: 'hub-willow',
    hubType: HUB_TYPES.HOBBY,
  });
  seedHubAdmin({
    ...READING_SPACE_ADMIN_CREDENTIALS,
    id: 'usr-readingspaceadmin-01',
    name: 'Maya Haddad',
    phone: '(555) 391-8840',
    hubId: 'hub-riverside',
    hubType: HUB_TYPES.READING_SPACE,
  });

  // Seed another neighborhood Client with an upcoming reservation on LIB-RIV-8
  // so multi-client renewal conflict detection can be verified directly.
  if (!db['tomasz@area.library']) {
    const { salt, hash } = hashPassword('reader123');
    db['tomasz@area.library'] = {
      account: {
        id: 'usr-tomasz-01',
        name: 'Tomasz Kowalski',
        email: 'tomasz@area.library',
        phone: '(555) 391-1204',
        avatarColor: 'brown',
        avatarUrl: '',
        userType: ROLES.CLIENT,
        readerCard: {
          memberId: 'AREA-2025-1102',
          joinDate: 'May 2, 2025',
          status: 'Active',
          tier: 'Neighborhood Reader',
          homeBranch: 'Riverside Mezzanine Library',
          borrowLimit: 6,
        },
        preferences: {
          bookingReminders: true,
          dueDateAlerts: true,
          newArrivals: false,
          hobbyEvents: false,
        },
      },
      passwordSalt: salt,
      passwordHash: hash,
      bookings: [],
      orders: [],
      rentals: [
        {
          rentKey: makeRentCompositeKey('tomasz@area.library', 'LIB-RIV-8', offsetIso(5)),
          clientEmail: 'tomasz@area.library',
          listingId: 'LIB-RIV-8',
          bookId: 'book-orchard',
          title: "The Orchard Keeper's Almanac",
          author: 'Maren Solberg',
          digitalOrPhysical: 'Both',
          providerName: 'Riverside Mezzanine Library',
          startDate: offsetIso(5),
          endDate: offsetIso(12),
          weeklyPrice: 2,
          totalPrice: 2,
          rentCapability: true,
          orderId: 'ORD-TOM-801',
          transaction: {
            paymentMethod: 'Card •• 9910',
            datetime: new Date().toISOString(),
            totalQuantity: 1,
            totalPrice: 2,
          },
        },
      ],
    };
    mutated = true;
  }

  return mutated;
}

function migrateStoredAccountValues(db) {
  let mutated = false;
  for (const record of Object.values(db)) {
    const account = record?.account;
    if (!account) continue;
    const canonical = normalizeRole(account);
    if (account.role !== canonical || account.userType !== canonical) {
      account.role = canonical;
      account.userType = canonical;
      mutated = true;
    }
    if (account.hubAdminType) {
      const hubType = normalizeHubType(account.hubAdminType);
      if (account.hubAdminType !== hubType) {
        account.hubAdminType = hubType;
        mutated = true;
      }
    }
    const pendingHubType = account.pendingVenueApplication?.hubType;
    if (pendingHubType) {
      const hubType = normalizeHubType(pendingHubType);
      if (pendingHubType !== hubType) {
        account.pendingVenueApplication.hubType = hubType;
        mutated = true;
      }
    }
  }
  return mutated;
}

function loadDatabase() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const db = raw ? JSON.parse(raw) : {};
    let mutated = !raw;
    if (!db['clara@area.library']) {
      db['clara@area.library'] = createDemoAccountData();
      mutated = true;
    } else if (!Array.isArray(db['clara@area.library'].rentals)) {
      const freshDemo = createDemoAccountData();
      db['clara@area.library'] = {
        ...db['clara@area.library'],
        orders: freshDemo.orders,
        rentals: freshDemo.rentals,
        bookings: (db['clara@area.library'].bookings || []).filter((b) => b.status !== 'Cancelled'),
      };
      delete db['clara@area.library'].wishlist;
      mutated = true;
    }
    for (const [email, record] of Object.entries(db)) {
      if (email === 'clara@area.library' || !record || !Array.isArray(record.bookings)) continue;
      const bookings = record.bookings.filter(
        (booking) => !['bk-demo-101', 'bk-demo-102'].includes(booking.id)
      );
      if (bookings.length !== record.bookings.length) {
        record.bookings = bookings;
        mutated = true;
      }
    }
    if (migrateStoredAccountValues(db)) {
      mutated = true;
    }
    if (seedSystemAdmin(db)) {
      mutated = true;
    }
    if (mutated) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(db));
    }
    return db;
  } catch {
    const demo = createDemoAccountData();
    const seed = { [demo.account.email.toLowerCase()]: demo };
    seedSystemAdmin(seed);
    return seed;
  }
}

function saveDatabase(db) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function loadSessionEmail() {
  try {
    return localStorage.getItem(SESSION_KEY) || '';
  } catch {
    return '';
  }
}

function saveSessionEmail(email) {
  try {
    if (email) {
      localStorage.setItem(SESSION_KEY, email);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function buildFreshAccountRecord({ name, email, phone = '', password, userType = ROLES.CLIENT }) {
  const num = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  const joinDate = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return {
    account: {
      id: `usr-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      phone: String(phone || '').trim(),
      avatarColor: 'amber',
      avatarUrl: '',
      userType,
      readerCard: {
        memberId: `AREA-${year}-${num}`,
        joinDate,
        status: 'Active',
        tier: 'Neighborhood Reader',
        homeBranch: 'Central Oakwood Library',
        borrowLimit: 6,
      },
      preferences: {
        bookingReminders: true,
        dueDateAlerts: true,
        newArrivals: false,
        hobbyEvents: true,
      },
    },
    password,
    bookings: [],
    orders: [],
    rentals: [],
  };
}

function formatReadableNameFromEmail(email) {
  const localPart = email.split('@')[0] || 'Reader';
  return localPart
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export const DEMO_CREDENTIALS = {
  email: 'clara@area.library',
  password: 'reader123',
};

export const accountService = {
  getCurrentSessionEmail() {
    return loadSessionEmail();
  },

  async getSessionAccount() {
    await delay(140);
    const email = loadSessionEmail().toLowerCase();
    if (!email) return null;
    const db = loadDatabase();
    const record = db[email];
    return record ? record.account : null;
  },

  async signIn({ email, password }) {
    await delay(260);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    let record = db[key];

    if (record) {
      if (record.account?.readerCard?.status === 'Suspended') {
        throw new Error('This account has been suspended. Contact a System Administrator.');
      }
      if (record.passwordHash) {
        if (!verifyPasswordHash(password, record.passwordSalt, record.passwordHash)) {
          throw new Error('Incorrect password. Please check your credentials and try again.');
        }
      } else if (record.password && record.password !== password && password !== 'demo') {
        throw new Error('Incorrect password. For the demo account, use "reader123".');
      }
      const approval = record.account?.approvalStatus;
      if (approval && approval !== 'Approved') {
        const venue = record.account?.pendingVenueApplication?.venueName || record.account?.readerCard?.homeBranch || 'your venue';
        const note = record.account?.verificationDecisionNote;
        if (approval === 'Rejected') {
          throw new Error(
            `Administrator verification for ${venue} was rejected.${note ? ` Reason: ${note}` : ''}`
          );
        }
        if (approval === 'Needs info') {
          throw new Error(
            `System Admin requested more info for ${venue}.${note ? ` Note: ${note}` : ''}`
          );
        }
        throw new Error(
          `Your administrator account for ${venue} is awaiting System Admin approval in the Verification Center.`
        );
      }
    } else {
      if (
        key === SYSTEM_ADMIN_EMAIL ||
        key === LIBRARY_ADMIN_EMAIL ||
        key === HUB_ADMIN_EMAIL
      ) {
        throw new Error('Administrator account credentials could not be verified.');
      }
      const friendlyName = formatReadableNameFromEmail(email.trim());
      const { salt, hash } = hashPassword(password);
      record = buildFreshAccountRecord({
        name: friendlyName,
        email: email.trim(),
        password: '',
        userType: ROLES.CLIENT,
      });
      delete record.password;
      record.passwordSalt = salt;
      record.passwordHash = hash;
      db[key] = record;
      saveDatabase(db);
    }

    saveSessionEmail(key);
    return record.account;
  },

  getAdminVerificationState(email) {
    const key = String(email || '').trim().toLowerCase();
    if (!key) return null;
    const db = loadDatabase();
    const record = db[key];
    if (!record) return null;
    const role = normalizeRole(record.account);
    return {
      email: record.account.email,
      name: record.account.name,
      role,
      approvalStatus:
        record.account.approvalStatus ||
        (record.account.readerCard?.status === 'Pending' ? 'Pending' : 'Approved'),
      verificationDecisionNote: record.account.verificationDecisionNote || '',
      venueName:
        record.account.pendingVenueApplication?.venueName ||
        record.account.readerCard?.homeBranch ||
        '',
      pendingVenueApplication: record.account.pendingVenueApplication || null,
      adminApprovalNotification: record.account.adminApprovalNotification || null,
    };
  },

  async registerPendingAdmin({
    name,
    email,
    phone = '',
    password,
    role,
    venueMode = 'new',
    existingVenueId = '',
    venueName,
    venueLocation,
    venueLocations = [],
    openingHours = '9:00 AM – 8:00 PM',
    capacity = 16,
    hubType = HUB_TYPES.HOBBY,
    notes = '',
  }) {
    await delay(240);
    const key = String(email || '').trim().toLowerCase();
    const canonicalRole = normalizeRole(role);
    if (canonicalRole !== ROLES.LIBRARY_ADMIN && canonicalRole !== ROLES.HUB_ADMIN) {
      throw new Error('Please choose Library Admin or Hub Admin.');
    }
    const canonicalHubType = normalizeHubType(hubType);
    if (
      key === SYSTEM_ADMIN_EMAIL ||
      key === LIBRARY_ADMIN_EMAIL ||
      key === HUB_ADMIN_EMAIL
    ) {
      throw new Error('This administrator email is already provisioned.');
    }

    const db = loadDatabase();
    if (db[key]) {
      throw new Error(
        'An account with this email already exists. Check your verification status or sign in.'
      );
    }

    const { salt, hash } = hashPassword(password);
    const record = buildFreshAccountRecord({
      name,
      email,
      password: '',
      userType: canonicalRole,
    });
    delete record.password;
    record.passwordSalt = salt;
    record.passwordHash = hash;

    const cleanVenueName = String(venueName || '').trim();
    const cleanVenueLocations = Array.isArray(venueLocations)
      ? venueLocations.map((location) => String(location || '').trim()).filter(Boolean)
      : [];
    const primaryVenueLocation =
      String(venueLocation || '').trim() || cleanVenueLocations[0] || '';
    const savedVenueLocations = cleanVenueLocations.length
      ? cleanVenueLocations
      : primaryVenueLocation
        ? [primaryVenueLocation]
        : [];
    const assignedId =
      venueMode === 'existing' && existingVenueId
        ? existingVenueId
        : `${canonicalRole === ROLES.LIBRARY_ADMIN ? 'lib' : 'hub'}-${Date.now().toString(36)}`;

    record.account.role = canonicalRole;
    record.account.userType = canonicalRole;
    record.account.phone = String(phone || '').trim();
    if (canonicalRole === ROLES.HUB_ADMIN) {
      record.account.hubAdminType = canonicalHubType;
    }
    record.account.approvalStatus = 'Pending';
    record.account.verificationDecisionNote = '';
    record.account.readerCard.status = 'Pending';
    record.account.readerCard.tier =
      canonicalRole === ROLES.LIBRARY_ADMIN
        ? 'Library Administrator (Pending)'
        : 'Hub Administrator (Pending)';
    record.account.readerCard.homeBranch = cleanVenueName;

    if (canonicalRole === ROLES.LIBRARY_ADMIN) {
      record.account.assignedLibraryId = assignedId;
    } else {
      record.account.assignedHubIds = [assignedId];
    }

    record.account.pendingVenueApplication = {
      venueId: assignedId,
      venueMode,
      existingVenueId: existingVenueId || '',
      venueName: cleanVenueName,
      venueLocation: primaryVenueLocation,
      venueLocations: savedVenueLocations,
      openingHours: String(openingHours || '').trim(),
      capacity: Number(capacity) || 16,
      hubType: canonicalHubType,
      notes: String(notes || '').trim(),
    };

    db[key] = record;
    saveDatabase(db);
    return record.account;
  },

  async resubmitPendingAdmin(email, { notes, venueLocation, openingHours }) {
    await delay(180);
    const key = String(email || '').trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Administrator application not found.');

    const nextApp = {
      ...(record.account.pendingVenueApplication || {}),
      ...(venueLocation !== undefined ? { venueLocation: venueLocation.trim() } : {}),
      ...(openingHours !== undefined ? { openingHours: openingHours.trim() } : {}),
      ...(notes !== undefined ? { notes: notes.trim() } : {}),
    };

    record.account = {
      ...record.account,
      approvalStatus: 'Pending',
      verificationDecisionNote: '',
      pendingVenueApplication: nextApp,
    };
    db[key] = record;
    saveDatabase(db);
    return record.account;
  },

  approveOrUpdatePendingAdmin(
    actorEmail,
    targetEmail,
    { status, decisionNote = '', venueId = '', venueName = '', venueType = '' }
  ) {
    this.requireSystemAdmin(actorEmail);
    const key = String(targetEmail || '').trim().toLowerCase();
    if (!key) return null;
    const db = loadDatabase();
    const record = db[key];
    if (!record) return null;

    const canonicalRole = normalizeRole(record.account);
    const resolvedVenueName =
      venueName ||
      record.account.pendingVenueApplication?.venueName ||
      record.account.readerCard?.homeBranch ||
      'AREA Venue';

    const updates = {
      ...record.account,
      approvalStatus: status,
      verificationDecisionNote: String(decisionNote || '').trim(),
    };

    if (status === 'Approved') {
      updates.readerCard = {
        ...record.account.readerCard,
        status: 'Active',
        tier:
          canonicalRole === ROLES.LIBRARY_ADMIN || venueType === 'Library'
            ? 'Library Administrator'
            : 'Hub Administrator',
        homeBranch: resolvedVenueName,
      };
      if (canonicalRole === ROLES.LIBRARY_ADMIN && venueId) {
        updates.assignedLibraryId = venueId;
      } else if (canonicalRole === ROLES.HUB_ADMIN && venueId) {
        updates.assignedHubIds = [venueId];
      }
      updates.adminApprovalNotification = {
        id: `adm-appr-${Date.now().toString(36)}`,
        title: 'Verification Approved',
        detail: `System Admin approved your ${canonicalRole === ROLES.LIBRARY_ADMIN ? 'Library' : 'Hub'} Administrator account for ${resolvedVenueName}.${decisionNote ? ` Note: ${decisionNote}` : ''}`,
        venueName: resolvedVenueName,
        approvedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
    }

    db[key] = { ...record, account: updates };
    saveDatabase(db);
    return updates;
  },

  markAdminApprovalNoticeRead(email) {
    const key = String(email || '').trim().toLowerCase();
    if (!key) return null;
    const db = loadDatabase();
    const record = db[key];
    if (!record?.account?.adminApprovalNotification) return null;
    record.account.adminApprovalNotification = {
      ...record.account.adminApprovalNotification,
      read: true,
    };
    db[key] = record;
    saveDatabase(db);
    return record.account;
  },

  async signUp({ name, email, phone = '', password, userType = ROLES.CLIENT }) {
    await delay(280);
    const key = email.trim().toLowerCase();
    if (
      key === SYSTEM_ADMIN_EMAIL ||
      key === LIBRARY_ADMIN_EMAIL ||
      key === HUB_ADMIN_EMAIL ||
      isAdminRole(userType)
    ) {
      throw new Error(
        'Administrator accounts can only be provisioned by a System Administrator.'
      );
    }
    const safeRole = PUBLIC_SIGNUP_ROLES.includes(userType) ? userType : ROLES.CLIENT;
    const db = loadDatabase();

    if (db[key]) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    const { salt, hash } = hashPassword(password);
    const record = buildFreshAccountRecord({
      name,
      email,
      phone,
      password: '',
      userType: safeRole,
    });
    delete record.password;
    record.passwordSalt = salt;
    record.passwordHash = hash;

    db[key] = record;
    saveDatabase(db);
    saveSessionEmail(key);
    return record.account;
  },

  getAdminVerificationState(email) {
    const key = String(email || '').trim().toLowerCase();
    if (!key) return null;
    const db = loadDatabase();
    const record = db[key];
    if (!record) return null;
    const role = normalizeRole(record.account);
    return {
      email: record.account.email,
      name: record.account.name,
      role,
      approvalStatus:
        record.account.approvalStatus ||
        (record.account.readerCard?.status === 'Pending' ? 'Pending' : 'Approved'),
      verificationDecisionNote: record.account.verificationDecisionNote || '',
      venueName:
        record.account.pendingVenueApplication?.venueName ||
        record.account.readerCard?.homeBranch ||
        '',
      pendingVenueApplication: record.account.pendingVenueApplication || null,
      adminApprovalNotification: record.account.adminApprovalNotification || null,
    };
  },

  async registerPendingAdmin({
    name,
    email,
    phone = '',
    password,
    role,
    venueMode = 'new',
    existingVenueId = '',
    venueName,
    venueLocation,
    venueLocations = [],
    openingHours = '9:00 AM – 8:00 PM',
    capacity = 16,
    hubType = HUB_TYPES.HOBBY,
    notes = '',
  }) {
    await delay(240);
    const key = String(email || '').trim().toLowerCase();
    const canonicalRole = normalizeRole(role);
    if (canonicalRole !== ROLES.LIBRARY_ADMIN && canonicalRole !== ROLES.HUB_ADMIN) {
      throw new Error('Please choose Library Admin or Hub Admin.');
    }
    const canonicalHubType = normalizeHubType(hubType);
    if (
      key === SYSTEM_ADMIN_EMAIL ||
      key === LIBRARY_ADMIN_EMAIL ||
      key === HUB_ADMIN_EMAIL
    ) {
      throw new Error('This administrator email is already provisioned.');
    }

    const db = loadDatabase();
    if (db[key]) {
      throw new Error(
        'An account with this email already exists. Check your verification status or sign in.'
      );
    }

    const { salt, hash } = hashPassword(password);
    const record = buildFreshAccountRecord({
      name,
      email,
      password: '',
      userType: canonicalRole,
    });
    delete record.password;
    record.passwordSalt = salt;
    record.passwordHash = hash;

    const cleanVenueName = String(venueName || '').trim();
    const cleanVenueLocations = Array.isArray(venueLocations)
      ? venueLocations.map((location) => String(location || '').trim()).filter(Boolean)
      : [];
    const primaryVenueLocation =
      String(venueLocation || '').trim() || cleanVenueLocations[0] || '';
    const savedVenueLocations = cleanVenueLocations.length
      ? cleanVenueLocations
      : primaryVenueLocation
        ? [primaryVenueLocation]
        : [];
    const assignedId =
      venueMode === 'existing' && existingVenueId
        ? existingVenueId
        : `${canonicalRole === ROLES.LIBRARY_ADMIN ? 'lib' : 'hub'}-${Date.now().toString(36)}`;

    record.account.role = canonicalRole;
    record.account.userType = canonicalRole;
    record.account.phone = String(phone || '').trim();
    if (canonicalRole === ROLES.HUB_ADMIN) {
      record.account.hubAdminType = canonicalHubType;
    }
    record.account.approvalStatus = 'Pending';
    record.account.verificationDecisionNote = '';
    record.account.readerCard.status = 'Pending';
    record.account.readerCard.tier =
      canonicalRole === ROLES.LIBRARY_ADMIN
        ? 'Library Administrator (Pending)'
        : 'Hub Administrator (Pending)';
    record.account.readerCard.homeBranch = cleanVenueName;

    if (canonicalRole === ROLES.LIBRARY_ADMIN) {
      record.account.assignedLibraryId = assignedId;
    } else {
      record.account.assignedHubIds = [assignedId];
    }

    record.account.pendingVenueApplication = {
      venueId: assignedId,
      venueMode,
      existingVenueId: existingVenueId || '',
      venueName: cleanVenueName,
      venueLocation: primaryVenueLocation,
      venueLocations: savedVenueLocations,
      openingHours: String(openingHours || '').trim(),
      capacity: Number(capacity) || 16,
      hubType: canonicalHubType,
      notes: String(notes || '').trim(),
    };

    db[key] = record;
    saveDatabase(db);
    return record.account;
  },

  async resubmitPendingAdmin(email, { notes, venueLocation, openingHours }) {
    await delay(180);
    const key = String(email || '').trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Administrator application not found.');

    const nextApp = {
      ...(record.account.pendingVenueApplication || {}),
      ...(venueLocation !== undefined ? { venueLocation: venueLocation.trim() } : {}),
      ...(openingHours !== undefined ? { openingHours: openingHours.trim() } : {}),
      ...(notes !== undefined ? { notes: notes.trim() } : {}),
    };

    record.account = {
      ...record.account,
      approvalStatus: 'Pending',
      verificationDecisionNote: '',
      pendingVenueApplication: nextApp,
    };
    db[key] = record;
    saveDatabase(db);
    return record.account;
  },

  approveOrUpdatePendingAdmin(
    actorEmail,
    targetEmail,
    { status, decisionNote = '', venueId = '', venueName = '', venueType = '' }
  ) {
    this.requireSystemAdmin(actorEmail);
    const key = String(targetEmail || '').trim().toLowerCase();
    if (!key) return null;
    const db = loadDatabase();
    const record = db[key];
    if (!record) return null;

    const canonicalRole = normalizeRole(record.account);
    const resolvedVenueName =
      venueName ||
      record.account.pendingVenueApplication?.venueName ||
      record.account.readerCard?.homeBranch ||
      'AREA Venue';

    const updates = {
      ...record.account,
      approvalStatus: status,
      verificationDecisionNote: String(decisionNote || '').trim(),
    };

    if (status === 'Approved') {
      updates.readerCard = {
        ...record.account.readerCard,
        status: 'Active',
        tier:
          canonicalRole === ROLES.LIBRARY_ADMIN || venueType === 'Library'
            ? 'Library Administrator'
            : 'Hub Administrator',
        homeBranch: resolvedVenueName,
      };
      if (canonicalRole === ROLES.LIBRARY_ADMIN && venueId) {
        updates.assignedLibraryId = venueId;
      } else if (canonicalRole === ROLES.HUB_ADMIN && venueId) {
        updates.assignedHubIds = [venueId];
      }
      updates.adminApprovalNotification = {
        id: `adm-appr-${Date.now().toString(36)}`,
        title: 'Verification Approved',
        detail: `System Admin approved your ${canonicalRole === ROLES.LIBRARY_ADMIN ? 'Library' : 'Hub'} Administrator account for ${resolvedVenueName}.${decisionNote ? ` Note: ${decisionNote}` : ''}`,
        venueName: resolvedVenueName,
        approvedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
    }

    db[key] = { ...record, account: updates };
    saveDatabase(db);
    return updates;
  },

  markAdminApprovalNoticeRead(email) {
    const key = String(email || '').trim().toLowerCase();
    if (!key) return null;
    const db = loadDatabase();
    const record = db[key];
    if (!record?.account?.adminApprovalNotification) return null;
    record.account.adminApprovalNotification = {
      ...record.account.adminApprovalNotification,
      read: true,
    };
    db[key] = record;
    saveDatabase(db);
    return record.account;
  },

  async signOut() {
    await delay(100);
    saveSessionEmail('');
  },

  async getAccountDashboard(email, { simulateError = false } = {}) {
    await delay(240);
    if (simulateError) {
      throw new Error('Unable to reach the AREA library desk right now. Please try again.');
    }
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) {
      throw new Error('Account record could not be found.');
    }
    return {
      account: record.account,
      bookings: record.bookings || [],
      orders: record.orders || [],
      rentals: record.rentals || [],
    };
  },

  async updateProfile(email, updates) {
    await delay(220);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Session expired. Please sign in again.');

    const nextEmail = (updates.email || record.account.email).trim();
    const nextKey = nextEmail.toLowerCase();

    if (nextKey !== key && db[nextKey]) {
      throw new Error('Another account is already using that email address.');
    }

    const updatedAccount = {
      ...record.account,
      name: updates.name?.trim() || record.account.name,
      email: nextEmail,
      phone: updates.phone?.trim() ?? record.account.phone,
      address: updates.address?.trim() ?? record.account.address,
      city: updates.city?.trim() ?? record.account.city,
      avatarColor: updates.avatarColor || record.account.avatarColor,
      avatarUrl: updates.avatarUrl ?? record.account.avatarUrl,
    };

    const nextRecord = { ...record, account: updatedAccount };
    if (nextKey !== key) {
      delete db[key];
      saveSessionEmail(nextKey);
    }
    db[nextKey] = nextRecord;
    saveDatabase(db);
    return updatedAccount;
  },

  async changePassword(email, { currentPassword, newPassword }) {
    await delay(240);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Session expired.');

    if (record.passwordHash) {
      if (!verifyPasswordHash(currentPassword, record.passwordSalt, record.passwordHash)) {
        throw new Error('Current password does not match our records.');
      }
    } else if (record.password && record.password !== currentPassword) {
      throw new Error('Current password does not match our records.');
    }

    if (!newPassword || newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters long.');
    }

    const { salt, hash } = hashPassword(newPassword);
    const nextRecord = {
      ...record,
      passwordSalt: salt,
      passwordHash: hash,
      account: {
        ...record.account,
        mustChangePassword: false,
      },
    };
    delete nextRecord.password;
    db[key] = nextRecord;
    saveDatabase(db);
    return nextRecord.account;
  },

  async updatePreferences(email, preferences) {
    await delay(180);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Session expired.');

    const updatedAccount = {
      ...record.account,
      preferences: { ...record.account.preferences, ...preferences },
    };
    db[key] = { ...record, account: updatedAccount };
    saveDatabase(db);
    return updatedAccount;
  },

  async deleteAccount(email) {
    await delay(260);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    delete db[key];
    saveDatabase(db);
    saveSessionEmail('');
    return true;
  },

  /**
   * Cancelling a Reading Space Booking deletes the row (no Booking status column in ERD).
   */
  async cancelBooking(email, bookingId) {
    await delay(140);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Session expired.');

    const booking = (record.bookings || []).find((item) => item.id === bookingId);
    if (booking) {
      const cancellationMessage = getBookingCancellationMessage(
        booking.dateStr,
        booking.startHour
      );
      if (cancellationMessage) throw new Error(cancellationMessage);
    }

    const nextBookings = (record.bookings || []).filter((b) => b.id !== bookingId);
    db[key] = { ...record, bookings: nextBookings };
    saveDatabase(db);
    return nextBookings;
  },

  async rescheduleBooking(email, bookingId, updates) {
    await delay(220);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Session expired.');

    const nextBookings = (record.bookings || []).map((b) =>
      b.id === bookingId
        ? {
            ...b,
            dateStr: updates.dateStr,
            dateLabel: updates.dateLabel,
            startHour: updates.startHour,
            timeRange: updates.timeRange,
            status: 'Confirmed',
          }
        : b
    );
    db[key] = { ...record, bookings: nextBookings };
    saveDatabase(db);
    return nextBookings;
  },

  /**
   * Cancels an unpaid (Pending Payment) or unshipped (Processing) Order.
   * Note: Unpaid Orders have Transaction = null.
   */
  async cancelOrder(email, orderId) {
    await delay(160);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Session expired.');

    const nextOrders = (record.orders || []).map((o) => {
      if ((o.orderId || o.id) !== orderId) return o;
      if (o.status === 'Delivered' || o.status === 'In Transit') {
        throw new Error('Dispatched or delivered orders cannot be cancelled.');
      }
      return {
        ...o,
        status: 'Cancelled',
      };
    });
    db[key] = { ...record, orders: nextOrders };
    saveDatabase(db);
    return nextOrders;
  },

  /**
   * Cancels a pending Rent reservation whose Start_Date is still in the future.
   */
  async cancelPendingRent(email, rentKey) {
    await delay(150);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Session expired.');

    const todayIso = getTodayIso();
    const target = (record.rentals || []).find((r) => r.rentKey === rentKey);
    if (!target) throw new Error('Rental record not found.');
    if (todayIso >= String(target.startDate).slice(0, 10)) {
      throw new Error('Active rentals that have already started cannot be cancelled.');
    }

    const nextRentals = (record.rentals || []).filter((r) => r.rentKey !== rentKey);
    db[key] = { ...record, rentals: nextRentals };
    saveDatabase(db);
    return nextRentals;
  },

  /**
   * Synchronous/async renewal pre-check enforcing:
   * - Rent_Capability must be true
   * - Today <= Rent.End_Date (not already expired)
   * - No conflicting Rent by another Client overlapping [prev.End_Date, newEndDate)
   */
  checkRenewalEligibility(email, rentKey, weeks = 1) {
    const key = (email || '').trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    const rent = (record?.rentals || []).find((r) => r.rentKey === rentKey);
    if (!rent) {
      return { eligible: false, reason: 'not-found', message: 'Rental not found.' };
    }
    if (!rent.rentCapability) {
      return {
        eligible: false,
        reason: 'not-rentable',
        message: 'Renewals are unavailable because Rent_Capability is false for this listing.',
      };
    }

    const todayIso = getTodayIso();
    if (todayIso > String(rent.endDate).slice(0, 10)) {
      return {
        eligible: false,
        reason: 'expired',
        message: `This rental expired on ${rent.endDate}. Start a fresh borrow from the catalog instead.`,
      };
    }

    const newStartDate = String(rent.endDate).slice(0, 10);
    const newEndDate = offsetIso(Number(weeks || 1) * 7, newStartDate);

    // Check every client's rentals for a reservation overlapping [newStartDate, newEndDate)
    for (const [otherEmail, otherRec] of Object.entries(db)) {
      if (otherEmail === key) continue;
      const conflict = (otherRec?.rentals || []).find(
        (other) =>
          other.listingId === rent.listingId &&
          String(other.startDate).slice(0, 10) < newEndDate &&
          String(other.endDate).slice(0, 10) > newStartDate
      );
      if (conflict) {
        return {
          eligible: false,
          reason: 'reserved-conflict',
          conflictClient: otherRec?.account?.name || 'another reader',
          conflictStartDate: conflict.startDate,
          message: `Cannot renew: another client reserved ${rent.listingId} starting ${conflict.startDate}.`,
        };
      }
    }

    const weeklyPrice = Number(rent.weeklyPrice || 4);
    const totalPrice = Number((weeklyPrice * Number(weeks || 1)).toFixed(2));
    return {
      eligible: true,
      rent,
      newStartDate,
      newEndDate,
      weeklyPrice,
      totalPrice,
    };
  },

  /**
   * Renews an active rental by inserting:
   * 1) NEW Rent row (Start_Date = previous End_Date, composite key (Client, Listed_Book, Start_Date))
   * 2) NEW Order (Item_Count = 1, Kind = 'Rent_Payment')
   * 3) NEW Transaction (Payment_Method, Datetime, Total_Quantity = 1, Total_Price)
   * Leaves the original Rent row untouched in history.
   */
  async renewRent(email, rentKey, { weeks = 1, paymentMethod = 'Card •• 4242' } = {}) {
    await delay(200);
    const key = email.trim().toLowerCase();
    const check = this.checkRenewalEligibility(key, rentKey, weeks);
    if (!check.eligible) {
      throw new Error(check.message);
    }

    const db = loadDatabase();
    const record = db[key];
    const prev = check.rent;
    const nowIso = getNowIsoTimestamp();
    const newOrderId = `ORD-RNW-${Math.floor(1000 + Math.random() * 9000)}`;
    const newTransaction = {
      paymentMethod: paymentMethod,
      datetime: nowIso,
      totalQuantity: 1,
      totalPrice: check.totalPrice,
    };

    const newOrder = {
      id: newOrderId,
      orderId: newOrderId,
      orderRef: newOrderId,
      kind: 'Rent_Payment',
      itemCount: 1,
      status: 'Paid',
      orderedDate: formatDateShort(getTodayIso()),
      total: check.totalPrice,
      transaction: newTransaction,
      items: [],
      isRenewal: true,
      rentListingId: prev.listingId,
      rentStartDate: check.newStartDate,
      rentEndDate: check.newEndDate,
      title: `${prev.title} (Renewal)`,
      author: prev.author,
      coverTone: prev.coverTone,
      coverAccent: prev.coverAccent,
    };

    const newRentKey = makeRentCompositeKey(key, prev.listingId, check.newStartDate);
    // Avoid overwriting if an identical Start_Date key exists
    if ((record.rentals || []).some((r) => r.rentKey === newRentKey)) {
      throw new Error('A renewal starting on that End_Date already exists.');
    }

    const newRent = {
      rentKey: newRentKey,
      clientEmail: key,
      listingId: prev.listingId,
      bookId: prev.bookId,
      title: prev.title,
      author: prev.author,
      digitalOrPhysical: prev.digitalOrPhysical,
      providerName: prev.providerName,
      startDate: check.newStartDate,
      endDate: check.newEndDate,
      weeklyPrice: check.weeklyPrice,
      totalPrice: check.totalPrice,
      rentCapability: Boolean(prev.rentCapability),
      orderId: newOrderId,
      transaction: newTransaction,
      isRenewal: true,
      previousRentStartDate: prev.startDate,
      coverTone: prev.coverTone,
      coverAccent: prev.coverAccent,
    };

    const nextOrders = [newOrder, ...(record.orders || [])];
    const nextRentals = [newRent, ...(record.rentals || [])];
    db[key] = { ...record, orders: nextOrders, rentals: nextRentals };
    saveDatabase(db);

    return {
      newRent,
      newOrder,
      orders: nextOrders,
      rentals: nextRentals,
    };
  },

  /**
   * Commits checkout from client cart:
   * - Bought items -> 1 Order + Order_Items (bought items only) + 1 Transaction
   * - Borrow/Rent items -> Rent rows + Order(Item_Count=1) + Transaction
   * - Reading space items -> Normal_Booking entries
   */
  async checkoutCartOrder(email, { cartItems = [], paymentMethod = 'Card •• 4242' } = {}) {
    await delay(220);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Please sign in before completing checkout.');

    const nowIso = getNowIsoTimestamp();
    const todayIso = getTodayIso();

    const buyItems = cartItems.filter((item) => item.kind === 'book-buy');
    const borrowItems = cartItems.filter((item) => item.kind === 'book-borrow');
    const readingBookings = cartItems.filter((item) => item.kind === 'reading-space');

    const createdOrders = [];
    const createdRentals = [];
    const createdBookings = [];

    if (buyItems.length > 0) {
      const totalQty = buyItems.reduce((sum, i) => sum + Number(i.quantity || 1), 0);
      const totalPrice = Number(
        buyItems
          .reduce((sum, i) => sum + Number(i.unitPrice || 0) * Number(i.quantity || 1), 0)
          .toFixed(2)
      );
      const ordId = `ORD-${Math.floor(10000 + Math.random() * 90000)}`;
      const tx = {
        paymentMethod: paymentMethod,
        datetime: nowIso,
        totalQuantity: totalQty,
        totalPrice: totalPrice,
      };
      createdOrders.push({
        id: ordId,
        orderId: ordId,
        orderRef: ordId,
        kind: 'Purchase',
        itemCount: buyItems.length,
        status: 'Paid',
        orderedDate: formatDateShort(todayIso),
        total: totalPrice,
        transaction: tx,
        items: buyItems.map((i, idx) => ({
          orderItemId: `OI-${ordId}-${idx + 1}`,
          listingId: i.listingId,
          bookId: i.bookId || i.bookId,
          title: i.title,
          author: i.author,
          digitalOrPhysical: i.digitalOrPhysical || 'Physical',
          quantity: Number(i.quantity || 1),
          unitPrice: Number(i.unitPrice || 0),
        })),
        title: buyItems[0].title,
        author: buyItems[0].author,
        coverTone: buyItems[0].coverTone,
        coverAccent: buyItems[0].coverAccent,
      });
    }

    for (const b of borrowItems) {
      const weeks = Number(b.weeks || 2);
      const weekly = Number(b.weeklyPrice || b.unitPrice || 4);
      const startIso =
        b.rentalMode === 'borrow' ? b.startDate : todayIso;
      const endIso =
        b.rentalMode === 'borrow'
          ? b.endDate
          : offsetIso(weeks * 7, startIso);
      const totalPrice = Number(
        Number(
          b.rentalMode === 'borrow'
            ? b.total ?? weekly * weeks
            : weekly * weeks
        ).toFixed(2)
      );
      const ordId = `ORD-RNT-${Math.floor(1000 + Math.random() * 9000)}`;
      const tx = {
        paymentMethod: paymentMethod,
        datetime: nowIso,
        totalQuantity: 1,
        totalPrice: totalPrice,
      };
      const rent = {
        rentKey: makeRentCompositeKey(key, b.listingId, startIso),
        clientEmail: key,
        listingId: b.listingId,
        bookId: b.bookId || b.bookId,
        title: b.title,
        author: b.author,
        digitalOrPhysical: b.digitalOrPhysical || 'Physical',
        providerName: b.providerName || 'AREA Library',
        startDate: startIso,
        endDate: endIso,
        weeklyPrice: weekly,
        totalPrice: totalPrice,
        rentCapability: true,
        orderId: ordId,
        transaction: tx,
        coverTone: b.coverTone,
        coverAccent: b.coverAccent,
      };
      createdRentals.push(rent);
      createdOrders.push({
        id: ordId,
        orderId: ordId,
        orderRef: ordId,
        kind: 'Rent_Payment',
        itemCount: 1,
        status: 'Paid',
        orderedDate: formatDateShort(todayIso),
        total: totalPrice,
        transaction: tx,
        items: [],
        rentListingId: b.listingId,
        rentStartDate: startIso,
        rentEndDate: endIso,
        title: b.title,
        author: b.author,
        coverTone: b.coverTone,
        coverAccent: b.coverAccent,
      });
    }

    for (const rs of readingBookings) {
      createdBookings.push({
        id: `BK-${Math.floor(1000 + Math.random() * 9000)}`,
        bookingSubtype: 'Normal_Booking',
        locationId: rs.locationId,
        locationName: rs.locationName,
        spotName: rs.spotName,
        dateStr: rs.dateStr,
        dateLabel: rs.dateLabel,
        startHour: rs.startHour,
        duration: rs.duration,
        timeRange: rs.timeRange,
        seats: rs.seats,
        total: rs.total,
        createdAt: nowIso,
      });
    }

    const nextOrders = [...createdOrders, ...(record.orders || [])];
    const nextRentals = [...createdRentals, ...(record.rentals || [])];
    const nextBookings = [...createdBookings, ...(record.bookings || [])];

    db[key] = {
      ...record,
      orders: nextOrders,
      rentals: nextRentals,
      bookings: nextBookings,
    };
    saveDatabase(db);

    return {
      createdOrders,
      createdRentals,
      createdBookings,
      orders: nextOrders,
      rentals: nextRentals,
      bookings: nextBookings,
    };
  },

  async returnOrder(email, orderId) {
    await delay(160);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Session expired.');

    const todayLabel = formatDateShort(getTodayIso());
    const nextOrders = (record.orders || []).map((o) => {
      if ((o.orderId || o.id) !== orderId) return o;
      return {
        ...o,
        status: 'Returned',
        returnedDate: todayLabel,
      };
    });
    db[key] = { ...record, orders: nextOrders };
    saveDatabase(db);
    return nextOrders;
  },

  async loadSampleDataForUser(email) {
    await delay(200);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Session expired.');
    const demo = createDemoAccountData();
    db[key] = {
      ...record,
      bookings: demo.bookings,
      orders: demo.orders,
      rentals: demo.rentals,
    };
    saveDatabase(db);
    return {
      bookings: demo.bookings,
      orders: demo.orders,
      rentals: demo.rentals,
    };
  },

  requireSystemAdmin(actorEmail) {
    const key = (actorEmail || loadSessionEmail()).trim().toLowerCase();
    const db = loadDatabase();
    const actor = db[key];
    const role = normalizeRole(actor?.account);
    if (
      !actor ||
      role !== ROLES.SYSTEM_ADMIN ||
      actor.account?.readerCard?.status === 'Suspended'
    ) {
      throw new Error('Unauthorized: System Administrator privileges required.');
    }
    return actor.account;
  },

  async adminListUsers(actorEmail) {
    await delay(140);
    this.requireSystemAdmin(actorEmail);
    const db = loadDatabase();
    return Object.values(db).map((record) => ({
      ...record.account,
      bookingsCount: (record.bookings || []).length,
      ordersCount: (record.orders || []).length,
      rentalsCount: (record.rentals || []).length,
    }));
  },

  async adminUpdateUser(actorEmail, targetEmail, updates) {
    await delay(160);
    this.requireSystemAdmin(actorEmail);
    const key = targetEmail.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Target user account not found.');

    const currentRole = normalizeRole(record.account);
    const requestedRole = updates.role || updates.userType;
    if (
      currentRole === ROLES.SYSTEM_ADMIN &&
      ((requestedRole && normalizeRole(requestedRole) !== ROLES.SYSTEM_ADMIN) ||
        updates.status === 'Suspended')
    ) {
      const activeAdmins = Object.values(db).filter(
        (r) =>
          normalizeRole(r.account) === ROLES.SYSTEM_ADMIN &&
          r.account?.readerCard?.status !== 'Suspended'
      );
      if (activeAdmins.length <= 1) {
        throw new Error('Cannot demote or suspend the only active System Administrator.');
      }
    }

    const nextRole = normalizeRole(requestedRole || record.account);
    const updatedAccount = {
      ...record.account,
      name: updates.name?.trim() || record.account.name,
      phone: updates.phone !== undefined ? updates.phone.trim() : record.account.phone,
      role: nextRole,
      userType: nextRole,
      ...(updates.assignedLibraryId !== undefined
        ? { assignedLibraryId: updates.assignedLibraryId }
        : {}),
      ...(updates.assignedHubIds !== undefined
        ? { assignedHubIds: updates.assignedHubIds }
        : {}),
      ...(updates.hubAdminType !== undefined
        ? { hubAdminType: updates.hubAdminType }
        : {}),
      readerCard: {
        ...record.account.readerCard,
        status: updates.status || record.account.readerCard.status,
        tier: updates.tier || record.account.readerCard.tier,
        homeBranch: updates.homeBranch || record.account.readerCard.homeBranch,
        borrowLimit:
          updates.borrowLimit !== undefined
            ? Number(updates.borrowLimit)
            : record.account.readerCard.borrowLimit,
      },
    };

    db[key] = { ...record, account: updatedAccount };
    saveDatabase(db);
    return updatedAccount;
  },

  async adminProvisionAccount(
    actorEmail,
    {
      name,
      email,
      phone = '',
      password = 'AreaUser!2026',
      userType = ROLES.CLIENT,
      assignedLibraryId = '',
      assignedHubIds = [],
      hubAdminType = HUB_TYPES.HOBBY,
    }
  ) {
    await delay(180);
    this.requireSystemAdmin(actorEmail);
    const key = email.trim().toLowerCase();
    const db = loadDatabase();
    if (db[key]) {
      throw new Error('An account with this email already exists.');
    }
    const canonicalRole = normalizeRole(userType);
    const canonicalHubType = normalizeHubType(hubAdminType);
    const { salt, hash } = hashPassword(password);
    const record = buildFreshAccountRecord({
      name,
      email,
      password: '',
      userType: canonicalRole,
    });
    delete record.password;
    record.passwordSalt = salt;
    record.passwordHash = hash;
    record.account.role = canonicalRole;
    record.account.userType = canonicalRole;
    record.account.phone = phone.trim();
    if (canonicalRole === ROLES.LIBRARY_ADMIN) {
      record.account.assignedLibraryId = assignedLibraryId || 'lib-oakwood';
      record.account.readerCard.tier = 'Library Administrator';
    } else if (canonicalRole === ROLES.HUB_ADMIN) {
      record.account.assignedHubIds =
        assignedHubIds.length > 0 ? assignedHubIds : ['hub-willow'];
      record.account.hubAdminType = canonicalHubType;
      record.account.readerCard.tier = 'Hub Administrator';
    }
    db[key] = record;
    saveDatabase(db);
    return record.account;
  },

  async adminDeleteUser(actorEmail, targetEmail) {
    await delay(160);
    const actor = this.requireSystemAdmin(actorEmail);
    const key = targetEmail.trim().toLowerCase();
    if (key === actor.email.toLowerCase()) {
      throw new Error('You cannot delete your own active administrator account.');
    }
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('User account not found.');
    if (normalizeRole(record.account) === ROLES.SYSTEM_ADMIN) {
      throw new Error('System Administrator accounts cannot be deleted here.');
    }
    delete db[key];
    saveDatabase(db);
    return true;
  },

  async adminGetAllBookingsAndOrders(actorEmail) {
    await delay(140);
    this.requireSystemAdmin(actorEmail);
    const db = loadDatabase();
    const bookings = [];
    const orders = [];
    Object.values(db).forEach((record) => {
      const ownerName = record.account.name;
      const ownerEmail = record.account.email;
      (record.bookings || []).forEach((bk) => {
        bookings.push({ ...bk, ownerName, ownerEmail });
      });
      (record.orders || []).forEach((ord) => {
        orders.push({ ...ord, ownerName, ownerEmail });
      });
    });
    return { bookings, orders };
  },

  async adminUpdateBookingStatus(actorEmail, ownerEmail, bookingId, status) {
    await delay(140);
    this.requireSystemAdmin(actorEmail);
    const key = ownerEmail.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Booking owner account not found.');
    const nextBookings = (record.bookings || []).map((bk) =>
      bk.id === bookingId ? { ...bk, status } : bk
    );
    db[key] = { ...record, bookings: nextBookings };
    saveDatabase(db);
    return nextBookings.find((bk) => bk.id === bookingId);
  },

  async adminUpdateOrderStatus(actorEmail, ownerEmail, orderId, status) {
    await delay(140);
    this.requireSystemAdmin(actorEmail);
    const key = ownerEmail.trim().toLowerCase();
    const db = loadDatabase();
    const record = db[key];
    if (!record) throw new Error('Order owner account not found.');
    const nextOrders = (record.orders || []).map((ord) =>
      ord.id === orderId ? { ...ord, status } : ord
    );
    db[key] = { ...record, orders: nextOrders };
    saveDatabase(db);
    return nextOrders.find((ord) => ord.id === orderId);
  },
};
