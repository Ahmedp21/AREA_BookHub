import { BOOKS, BOOK_CATEGORIES, HOBBY_VENUES, READING_SPACES } from '../data/catalog';
import { HOBBY_CATEGORIES, HOBBY_HUBS, HOBBY_LISTED_BOOKINGS } from '../data/hobbyData';
import { accountService } from './accountService';
import { hubAdminService } from './hubAdminService';
import { libraryAdminService } from './libraryAdminService';

const OVERSIGHT_KEY = 'area_sysadmin_oversight_v1';
const SELL_LISTINGS_KEY = 'area_sell_listings_v1';

const DEFAULT_OVERSIGHT = {
  verifications: [
    {
      id: 'ver-1',
      name: 'Willow Stitch & Watercolor Atelier',
      type: 'Hobby Hub',
      applicant: 'Leila Mansour',
      submittedAt: '2 days ago',
      status: 'Pending',
      notes: 'Studio safety & kiln ventilation certificate attached.',
    },
    {
      id: 'ver-2',
      name: 'Maple Street Rare Folios',
      type: 'Seller',
      applicant: 'Tomasz Kowalski',
      submittedAt: '3 days ago',
      status: 'Pending',
      notes: 'Requesting verified second-hand bookshop badge.',
    },
    {
      id: 'ver-3',
      name: 'Northgate Quiet Reading Annex',
      type: 'Library',
      applicant: 'Dr. Nadia Farid',
      submittedAt: '5 days ago',
      status: 'Pending',
      notes: '18-seat sunlit reading room with archival catalog.',
    },
    {
      id: 'ver-4',
      name: 'Central Oakwood Library',
      type: 'Library',
      applicant: 'Hannah Okafor',
      submittedAt: '2 weeks ago',
      status: 'Approved',
      notes: 'Verified flagship neighborhood branch.',
    },
  ],
  complaints: [
    {
      id: 'cmp-1',
      target: 'Listing: "Letters to a Young Novelist"',
      type: 'Condition Mismatch',
      priority: 'High',
      reporter: 'clara@area.library',
      status: 'Open',
      createdAt: 'Today, 09:40 AM',
      description: 'Spine crease not noted in second-hand listing description.',
      auditTrail: ['Ticket opened by reader clara@area.library'],
    },
    {
      id: 'cmp-2',
      target: 'Riverside Mezzanine Desk #4',
      type: 'Noise / Quiet Policy',
      priority: 'Medium',
      reporter: 'member@area.library',
      status: 'In review',
      createdAt: 'Yesterday, 4:15 PM',
      description: 'Group call held in quiet study zone during peak hours.',
      auditTrail: ['Ticket opened', 'Assigned to venue moderator'],
    },
    {
      id: 'cmp-3',
      target: 'Workshop Refund Request (#HOB-48210)',
      type: 'Billing',
      priority: 'Low',
      reporter: 'reader@area.library',
      status: 'Resolved',
      createdAt: '4 days ago',
      description: 'Rescheduled seat to next Saturday session.',
      auditTrail: ['Ticket opened', 'Seat transferred and confirmed'],
    },
  ],
  orgs: [
    ...READING_SPACES.map((s) => ({
      id: s.id,
      name: s.name,
      kind: 'Library',
      location: s.district,
      adminName: 'Library Desk',
      status: 'Active',
      capacity: s.capacity,
    })),
    ...(HOBBY_VENUES || []).map((v) => ({
      id: v.id,
      name: v.name,
      kind: 'Hobby Hub',
      location: v.district || 'Oakwood',
      adminName: 'Studio Host',
      status: 'Active',
      capacity: v.capacity || 12,
    })),
  ],
  categories: [
    // Sample linked counts (marked as sample data; client catalog uses static string categories)
    { id: 'cat-book-1', name: 'Botanical & Nature', kind: 'Book Category', linkedCount: 84, isSampleCount: true },
    { id: 'cat-book-2', name: 'Academic & Design', kind: 'Book Category', linkedCount: 112, isSampleCount: true },
    { id: 'cat-book-3', name: 'Art & Illustration', kind: 'Book Category', linkedCount: 73, isSampleCount: true },
    { id: 'cat-hobby-1', name: 'Watercolor Painting', kind: 'Hobby Category', linkedCount: 19, isSampleCount: true },
    { id: 'cat-hobby-2', name: 'Crocheting & Yarn', kind: 'Hobby Category', linkedCount: 14, isSampleCount: true },
    { id: 'cat-hobby-3', name: 'Embroidery & Stitch', kind: 'Hobby Category', linkedCount: 11, isSampleCount: true },
    { id: 'cat-hobby-4', name: 'Botanical Drawing', kind: 'Hobby Category', linkedCount: 16, isSampleCount: true },
    { id: 'cat-equip-1', name: 'Painting Easels & Palettes', kind: 'Equipment Type', linkedCount: 28, isSampleCount: true },
    { id: 'cat-equip-2', name: 'Crochet Hooks & Yarn Caddies', kind: 'Equipment Type', linkedCount: 22, isSampleCount: true },
    { id: 'cat-equip-3', name: 'Embroidery Hoops & Frames', kind: 'Equipment Type', linkedCount: 18, isSampleCount: true },
  ],
  policies: {
    maxBorrowDays: 21,
    maxActiveBorrowings: 5,
    lateFeePerDay: 2,
    cancellationWindowHours: 12,
    commissionPercent: 8,
    flatPlatformFee: 1.5,
    overdueNoticeTemplate:
      'Hello {{name}}, your borrowed copy of {{book}} was due on {{date}}. Please return it to avoid daily late fees.',
    bookingConfirmationTemplate:
      'Your quiet space at {{venue}} is confirmed for {{date}} ({{time}}). Please keep voices soft.',
    maintenanceMode: false,
  },
  notifications: [
    {
      id: 'notif-1',
      role: 'system_admin',
      title: '3 Venue Verifications Pending',
      detail: 'Willow Stitch Atelier and 2 other venues await approval.',
      time: '12m ago',
      read: false,
    },
    {
      id: 'notif-2',
      role: 'system_admin',
      title: 'High-Priority Listing Complaint',
      detail: 'Condition mismatch reported on Letters to a Young Novelist.',
      time: '1h ago',
      read: false,
    },
    {
      id: 'notif-3',
      role: 'system_admin',
      title: 'System Backup Completed',
      detail: 'All reader records and catalog snapshots verified.',
      time: 'Yesterday',
      read: true,
    },
  ],
  activityLogs: [
    {
      id: 'act-1',
      actor: 'Clara Bennett',
      action: 'Initialized System Administrator Console',
      target: 'Platform Oversight',
      timestamp: 'Today, 08:30 AM',
    },
    {
      id: 'act-2',
      actor: 'Library Desk',
      action: 'Confirmed space reservation',
      target: 'Central Oakwood Library',
      timestamp: 'Today, 09:12 AM',
    },
    {
      id: 'act-3',
      actor: 'Clara Bennett',
      action: 'Verified flagship venue',
      target: 'Central Oakwood Library',
      timestamp: 'Yesterday, 5:45 PM',
    },
  ],
};

function readOversight() {
  try {
    const raw = localStorage.getItem(OVERSIGHT_KEY);
    if (!raw) {
      localStorage.setItem(OVERSIGHT_KEY, JSON.stringify(DEFAULT_OVERSIGHT));
      return DEFAULT_OVERSIGHT;
    }
    const parsed = JSON.parse(raw);
    const hasSeededGlobalCats =
      Array.isArray(parsed.categories) &&
      parsed.categories.some((c) => c.linkedCount !== undefined);
    return {
      ...DEFAULT_OVERSIGHT,
      ...parsed,
      categories: hasSeededGlobalCats
        ? parsed.categories
        : DEFAULT_OVERSIGHT.categories,
      policies: { ...DEFAULT_OVERSIGHT.policies, ...(parsed.policies || {}) },
    };
  } catch {
    return DEFAULT_OVERSIGHT;
  }
}

function saveOversight(next) {
  try {
    localStorage.setItem(OVERSIGHT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function readSellListings() {
  try {
    const raw = localStorage.getItem(SELL_LISTINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Object.entries(parsed).flatMap(([ownerEmail, items]) =>
      (Array.isArray(items) ? items : []).map((item) => ({ ...item, ownerEmail }))
    );
  } catch {
    return [];
  }
}

export const systemAdminService = {
  async loadOverview(actorEmail) {
    accountService.requireSystemAdmin(actorEmail);
    const users = await accountService.adminListUsers(actorEmail);
    const { bookings, orders } = await accountService.adminGetAllBookingsAndOrders(
      actorEmail
    );
    const oversight = readOversight();
    const orgsById = new Map((oversight.orgs || []).map((org) => [org.id, org]));
    hubAdminService.getHubs().forEach((hub) => {
      const current = orgsById.get(hub.Hub_ID) || {};
      orgsById.set(hub.Hub_ID, {
        ...current,
        id: hub.Hub_ID,
        name: hub.Hub_Name,
        kind: 'Hobby Hub',
        hubType: hub.Hub_Type,
        location: hub.Location,
        locations: hub.Locations || [hub.Location],
        capacity: hub.Capacity,
      });
    });
    oversight.orgs = Array.from(orgsById.values());
    const sellListings = readSellListings();

    const userGrowth = [
      { name: 'Jul', users: 18 },
      { name: 'Aug', users: 29 },
      { name: 'Sep', users: 42 },
      { name: 'Oct', users: 61 },
      { name: 'Nov', users: 84 },
      { name: 'Dec', users: Math.max(96, users.length * 32) },
    ];

    const baseRevenue = orders.reduce((s, o) => s + Number(o.total || 0), 0) +
      bookings.reduce((s, b) => s + Number(b.total || 0), 0);

    const salesRevenue = [
      { name: 'Jul', revenue: 420 },
      { name: 'Aug', revenue: 590 },
      { name: 'Sep', revenue: 710 },
      { name: 'Oct', revenue: 880 },
      { name: 'Nov', revenue: 1140 },
      { name: 'Dec', revenue: Math.max(1280, Math.round(baseRevenue + 980)) },
    ];

    return {
      users,
      bookings,
      orders,
      books: BOOKS,
      hobbyHubs: HOBBY_HUBS,
      hobbyListedBookings: HOBBY_LISTED_BOOKINGS,
      sellListings,
      oversight,
      userGrowth,
      salesRevenue,
    };
  },

  logActivity(actorEmail, actorName, action, target) {
    accountService.requireSystemAdmin(actorEmail);
    const current = readOversight();
    const entry = {
      id: `act-${Date.now()}`,
      actor: actorName || actorEmail,
      action,
      target,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    const next = {
      ...current,
      activityLogs: [entry, ...current.activityLogs].slice(0, 100),
    };
    saveOversight(next);
    return next.activityLogs;
  },

  submitAdminVerificationRequest({
    applicantName,
    applicantEmail,
    phone = '',
    type,
    venueMode = 'new',
    existingVenueId = '',
    venueId = '',
    venueName,
    location = '',
    locations = [],
    openingHours = '9:00 AM – 8:00 PM',
    capacity = 16,
    hubType = 'Hobby_Hub',
    notes = '',
  }) {
    const current = readOversight();
    const id = `ver-${Date.now().toString(36)}`;
    const nowLabel = `Today, ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    const item = {
      id,
      name: String(venueName || '').trim(),
      type,
      applicant: String(applicantName || '').trim(),
      applicantEmail: String(applicantEmail || '').trim().toLowerCase(),
      phone: String(phone || '').trim(),
      location: String(location || '').trim(),
      locations: Array.isArray(locations)
        ? locations.map((entry) => String(entry || '').trim()).filter(Boolean)
        : location
          ? [String(location).trim()]
          : [],
      openingHours: String(openingHours || '').trim(),
      capacity: Number(capacity) || 16,
      hubType,
      venueMode,
      existingVenueId,
      venueId,
      submittedAt: nowLabel,
      status: 'Pending',
      notes: String(notes || '').trim() || `Submitted ${type} admin verification request.`,
    };

    const notif = {
      id: `notif-${Date.now().toString(36)}`,
      role: 'system_admin',
      title: `New ${type} Admin Verification`,
      detail: `${item.applicant} (${item.applicantEmail}) requested access for "${item.name}". Review in Verification Center.`,
      time: 'Just now',
      read: false,
    };

    const activity = {
      id: `act-${Date.now().toString(36)}`,
      actor: item.applicant,
      action: `Requested ${type} Admin verification`,
      target: item.name,
      timestamp: nowLabel,
    };

    const next = {
      ...current,
      verifications: [item, ...(current.verifications || [])],
      notifications: [notif, ...(current.notifications || [])].slice(0, 50),
      activityLogs: [activity, ...(current.activityLogs || [])].slice(0, 100),
    };
    saveOversight(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:verifications-updated'));
    }
    return item;
  },

  resubmitAdminVerificationRequest({
    applicantEmail,
    location,
    openingHours,
    notes,
  }) {
    const email = String(applicantEmail || '').trim().toLowerCase();
    if (!email) return null;
    const current = readOversight();
    const nowLabel = `Today, ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    let matchedItem = null;
    const nextVerifications = (current.verifications || []).map((v) => {
      if (String(v.applicantEmail || '').toLowerCase() !== email) return v;
      matchedItem = {
        ...v,
        status: 'Pending',
        submittedAt: nowLabel,
        ...(location !== undefined ? { location } : {}),
        ...(openingHours !== undefined ? { openingHours } : {}),
        ...(notes !== undefined ? { notes } : {}),
      };
      return matchedItem;
    });
    if (!matchedItem) return null;
    const notif = {
      id: `notif-${Date.now().toString(36)}`,
      role: 'system_admin',
      title: `Updated ${matchedItem.type} Verification`,
      detail: `${matchedItem.applicant} updated info for "${matchedItem.name}" and resubmitted.`,
      time: 'Just now',
      read: false,
    };
    saveOversight({
      ...current,
      verifications: nextVerifications,
      notifications: [notif, ...(current.notifications || [])].slice(0, 50),
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:verifications-updated'));
    }
    return matchedItem;
  },

  updateVerification(actorEmail, actorName, id, status, reason = '') {
    accountService.requireSystemAdmin(actorEmail);
    const current = readOversight();
    const targetItem = current.verifications.find((v) => v.id === id);

    let nextOrgs = [...(current.orgs || [])];
    let nextNotifications = [...(current.notifications || [])];

    if (targetItem) {
      const isVenueAdmin =
        targetItem.type === 'Library' ||
        targetItem.type === 'Hobby Hub' ||
        targetItem.type === 'Reading Space';
      const resolvedVenueId =
        targetItem.venueMode === 'existing' && targetItem.existingVenueId
          ? targetItem.existingVenueId
          : targetItem.venueId ||
            `${targetItem.type === 'Library' ? 'lib' : 'hub'}-${id}`;

      if (status === 'Approved' && isVenueAdmin) {
        // Ensure venue exists OR is updated in oversight orgs + its Admin Console DB + storefront registry
        const orgIdx = nextOrgs.findIndex((o) => o.id === resolvedVenueId);
        if (orgIdx >= 0) {
          nextOrgs[orgIdx] = {
            ...nextOrgs[orgIdx],
            name: targetItem.name || nextOrgs[orgIdx].name,
            location: targetItem.location || nextOrgs[orgIdx].location,
            locations: targetItem.locations || nextOrgs[orgIdx].locations || [targetItem.location],
            address: targetItem.location || nextOrgs[orgIdx].address,
            adminName: targetItem.applicant || nextOrgs[orgIdx].adminName,
            status: 'Active',
            capacity: Number(targetItem.capacity) || nextOrgs[orgIdx].capacity || 18,
            ...(targetItem.type !== 'Library'
              ? { hubType: targetItem.hubType || 'Hobby_Hub' }
              : {}),
          };
        } else {
          nextOrgs.unshift({
            id: resolvedVenueId,
            name: targetItem.name,
            kind: targetItem.type === 'Library' ? 'Library' : 'Hobby Hub',
            location: targetItem.location || 'Neighborhood District',
            locations: targetItem.locations || [targetItem.location],
            address: targetItem.location || 'Neighborhood District',
            adminName: targetItem.applicant || 'Administrator',
            status: 'Active',
            capacity: Number(targetItem.capacity) || 18,
            ...(targetItem.type !== 'Library'
              ? { hubType: targetItem.hubType || 'Hobby_Hub' }
              : {}),
          });
        }

        if (targetItem.type === 'Library') {
          libraryAdminService.registerLibrary({
            Library_ID: resolvedVenueId,
            Name: targetItem.name,
            Phone: targetItem.phone,
            Library_Location: targetItem.location,
            Locations: targetItem.locations,
            Opening_Hours: targetItem.openingHours,
            capacity: targetItem.capacity,
          });
          libraryAdminService.addNotification({
            Library_ID: resolvedVenueId,
            title: 'Library Verification Approved',
            detail: `${targetItem.name} verified by ${actorName || actorEmail}.${reason ? ` Note: ${reason}` : ''}`,
          });
        } else {
          hubAdminService.registerHub({
            Hub_ID: resolvedVenueId,
            Hub_Name: targetItem.name,
            Phone: targetItem.phone,
            Opening_Hours: targetItem.openingHours,
            Location: targetItem.location,
            Locations: targetItem.locations,
            Hub_Type: targetItem.hubType || 'Hobby_Hub',
            Capacity: Number(targetItem.capacity) || 18,
          });
          hubAdminService.addNotification({
            Hub_ID: resolvedVenueId,
            title:
              targetItem.hubType === 'Reading_Space_Hub'
                ? 'Reading Space Verification Approved'
                : 'Hobby Hub Verification Approved',
            detail: `${targetItem.name} verified by ${actorName || actorEmail}.${reason ? ` Note: ${reason}` : ''}`,
          });
        }
      }

      if (targetItem.applicantEmail) {
        accountService.approveOrUpdatePendingAdmin(actorEmail, targetItem.applicantEmail, {
          status,
          decisionNote: reason,
          venueId: resolvedVenueId,
          venueName: targetItem.name,
          venueType: targetItem.type,
        });
      }

      nextNotifications = nextNotifications.map((n) =>
        n.detail && targetItem.name && n.detail.includes(targetItem.name)
          ? { ...n, read: true }
          : n
      );
    }

    const next = {
      ...current,
      orgs: nextOrgs,
      notifications: nextNotifications,
      verifications: current.verifications.map((v) =>
        v.id === id ? { ...v, status, ...(reason ? { decisionReason: reason } : {}) } : v
      ),
    };
    saveOversight(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:complaints-updated'));
      window.dispatchEvent(new CustomEvent('area:verifications-updated'));
    }
    this.logActivity(
      actorEmail,
      actorName,
      `Marked verification ${status}`,
      targetItem?.name || id
    );
    return readOversight();
  },

  toggleOrgStatus(actorEmail, actorName, orgId) {
    accountService.requireSystemAdmin(actorEmail);
    const current = readOversight();
    let targetName = orgId;
    let nextStatus = 'Active';
    const next = {
      ...current,
      orgs: current.orgs.map((o) => {
        if (o.id !== orgId) return o;
        targetName = o.name;
        nextStatus = o.status === 'Active' ? 'Suspended' : 'Active';
        return { ...o, status: nextStatus };
      }),
    };
    saveOversight(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:complaints-updated'));
    }
    this.logActivity(actorEmail, actorName, `${nextStatus} venue`, targetName);
    return readOversight();
  },

  async getCategories(actorEmail) {
    accountService.requireSystemAdmin(actorEmail);
    await new Promise((r) => setTimeout(r, 120));
    const current = readOversight();
    const order = { 'Book Category': 0, 'Hobby Category': 1, 'Equipment Type': 2 };
    return [...(current.categories || [])].sort(
      (a, b) => (order[a.kind] ?? 9) - (order[b.kind] ?? 9)
    );
  },

  async addCategory(actorEmail, actorName, name, kind) {
    accountService.requireSystemAdmin(actorEmail);
    const trimmed = String(name || '').trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      throw new Error('Category name must be between 2 and 60 characters.');
    }
    const allowedKinds = ['Book Category', 'Hobby Category', 'Equipment Type'];
    if (!allowedKinds.includes(kind)) {
      throw new Error('Invalid category type.');
    }

    const current = readOversight();
    const duplicate = (current.categories || []).some(
      (c) => c.kind === kind && c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      throw new Error(`"${trimmed}" already exists in ${kind}.`);
    }

    const cat = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      kind,
      linkedCount: 0,
      isSampleCount: false,
    };
    const next = {
      ...current,
      categories: [...(current.categories || []), cat],
    };
    saveOversight(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:complaints-updated'));
    }
    this.logActivity(actorEmail, actorName, `Added ${kind}`, cat.name);
    return this.getCategories(actorEmail);
  },

  async updateCategory(actorEmail, actorName, catId, nextName) {
    accountService.requireSystemAdmin(actorEmail);
    const trimmed = String(nextName || '').trim();
    if (trimmed.length < 2 || trimmed.length > 60) {
      throw new Error('Category name must be between 2 and 60 characters.');
    }

    const current = readOversight();
    const target = (current.categories || []).find((c) => c.id === catId);
    if (!target) throw new Error('Category not found.');

    const duplicate = (current.categories || []).some(
      (c) =>
        c.id !== catId &&
        c.kind === target.kind &&
        c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      throw new Error(`"${trimmed}" already exists in ${target.kind}.`);
    }

    const next = {
      ...current,
      categories: current.categories.map((c) =>
        c.id === catId ? { ...c, name: trimmed } : c
      ),
    };
    saveOversight(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:complaints-updated'));
    }
    this.logActivity(
      actorEmail,
      actorName,
      `Renamed ${target.kind}`,
      `${target.name} → ${trimmed}`
    );
    return this.getCategories(actorEmail);
  },

  async deleteCategory(actorEmail, actorName, catId, { forceUncategorize = false } = {}) {
    accountService.requireSystemAdmin(actorEmail);
    const current = readOversight();
    const target = (current.categories || []).find((c) => c.id === catId);
    if (!target) throw new Error('Category not found.');
    if ((target.linkedCount || 0) > 0 && !forceUncategorize) {
      throw new Error(
        `${target.linkedCount} items are linked to this category. Confirm uncategorizing before deletion.`
      );
    }

    const next = {
      ...current,
      categories: current.categories.filter((c) => c.id !== catId),
    };
    saveOversight(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:complaints-updated'));
    }
    this.logActivity(actorEmail, actorName, `Deleted ${target.kind}`, target.name);
    return this.getCategories(actorEmail);
  },

  getUserComplaints(reporterEmail) {
    const email = String(reporterEmail || '').trim().toLowerCase();
    if (!email) return [];
    const current = readOversight();
    return (current.complaints || []).filter(
      (c) => String(c.reporter || '').trim().toLowerCase() === email
    );
  },

  submitUserComplaint({
    reporterEmail,
    reporterName,
    target,
    type,
    priority = 'Medium',
    description,
  }) {
    const email = String(reporterEmail || '').trim().toLowerCase();
    if (!email) {
      throw new Error('Please sign in to submit a complaint.');
    }
    const cleanTarget = String(target || '').trim();
    const cleanDesc = String(description || '').trim();
    const cleanType = String(type || 'Other').trim() || 'Other';
    const cleanPriority = ['Low', 'Medium', 'High'].includes(priority)
      ? priority
      : 'Medium';

    if (!cleanTarget) {
      throw new Error('Please enter or choose the booking, order, or subject.');
    }
    if (cleanDesc.length < 10) {
      throw new Error('Please provide at least 10 characters describing the issue.');
    }

    const current = readOversight();
    const nowLabel = `Today, ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    const id = `cmp-${Date.now().toString(36)}`;
    const newComplaint = {
      id,
      target: cleanTarget,
      type: cleanType,
      priority: cleanPriority,
      reporter: email,
      status: 'Open',
      createdAt: nowLabel,
      description: cleanDesc,
      auditTrail: [`Ticket opened by reader ${email}`],
    };

    const newNotification = {
      id: `notif-${Date.now().toString(36)}`,
      role: 'system_admin',
      title: `${cleanPriority}-Priority ${cleanType} Complaint`,
      detail: `${cleanTarget} — reported by ${reporterName || email}`,
      time: 'Just now',
      read: false,
    };

    const newActivity = {
      id: `act-${Date.now().toString(36)}`,
      actor: reporterName || email,
      action: `Submitted complaint (${cleanType})`,
      target: cleanTarget,
      timestamp: nowLabel,
    };

    const next = {
      ...current,
      complaints: [newComplaint, ...(current.complaints || [])],
      notifications: [newNotification, ...(current.notifications || [])].slice(0, 50),
      activityLogs: [newActivity, ...(current.activityLogs || [])].slice(0, 100),
    };
    saveOversight(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:complaints-updated'));
    }
    return newComplaint;
  },

  updateComplaint(actorEmail, actorName, id, status, note) {
    accountService.requireSystemAdmin(actorEmail);
    const current = readOversight();
    const target = current.complaints.find((c) => c.id === id);
    const next = {
      ...current,
      complaints: current.complaints.map((c) =>
        c.id === id
          ? {
              ...c,
              status,
              auditTrail: [...(c.auditTrail || []), note || `Marked ${status}`],
            }
          : c
      ),
    };
    saveOversight(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:complaints-updated'));
    }
    this.logActivity(
      actorEmail,
      actorName,
      note || `Updated complaint to ${status}`,
      target?.target || id
    );
    return readOversight();
  },

  async getPolicies(actorEmail) {
    accountService.requireSystemAdmin(actorEmail);
    const current = readOversight();
    return { ...DEFAULT_OVERSIGHT.policies, ...(current.policies || {}) };
  },

  async savePolicies(actorEmail, actorName, policies) {
    accountService.requireSystemAdmin(actorEmail);
    await new Promise((r) => setTimeout(r, 220));

    const numericFields = [
      { key: 'maxBorrowDays', label: 'Max Borrow Period (days)' },
      { key: 'maxActiveBorrowings', label: 'Max Active Borrowings' },
      { key: 'lateFeePerDay', label: 'Late Fee ($/day)' },
      { key: 'cancellationWindowHours', label: 'Cancellation Window (hours)' },
      { key: 'commissionPercent', label: 'Commission (%)' },
      { key: 'flatPlatformFee', label: 'Flat Platform Fee ($)' },
    ];

    for (const f of numericFields) {
      const val = Number(policies[f.key]);
      if (!Number.isFinite(val) || val < 0) {
        throw new Error(`${f.label} must be 0 or greater.`);
      }
    }

    const commission = Number(policies.commissionPercent);
    if (commission < 0 || commission > 100) {
      throw new Error('Commission (%) must be between 0 and 100.');
    }

    if (!String(policies.overdueNoticeTemplate || '').trim()) {
      throw new Error('Overdue Notice Template must not be empty.');
    }
    if (!String(policies.bookingConfirmationTemplate || '').trim()) {
      throw new Error('Booking Confirmation Template must not be empty.');
    }

    const current = readOversight();
    const sanitized = {
      maxBorrowDays: Number(policies.maxBorrowDays),
      maxActiveBorrowings: Number(policies.maxActiveBorrowings),
      lateFeePerDay: Number(policies.lateFeePerDay),
      cancellationWindowHours: Number(policies.cancellationWindowHours),
      commissionPercent: Number(policies.commissionPercent),
      flatPlatformFee: Number(policies.flatPlatformFee),
      overdueNoticeTemplate: String(policies.overdueNoticeTemplate).trim(),
      bookingConfirmationTemplate: String(policies.bookingConfirmationTemplate).trim(),
      maintenanceMode: Boolean(policies.maintenanceMode),
    };
    const next = { ...current, policies: sanitized };
    saveOversight(next);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('area:complaints-updated'));
    }
    this.logActivity(actorEmail, actorName, 'Updated platform policies', 'Policies & Config');
    return readOversight();
  },

  markAllNotificationsRead(actorEmail) {
    accountService.requireSystemAdmin(actorEmail);
    const current = readOversight();
    const next = {
      ...current,
      notifications: current.notifications.map((n) => ({ ...n, read: true })),
    };
    saveOversight(next);
    return readOversight();
  },
};
