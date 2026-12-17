/**
 * Formats a Date into local YYYY-MM-DD.
 */
export function toIsoDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Normalizes a date value to YYYY-MM-DD, ignoring SQL Server default dates (0001-01-01).
 */
export function normalizeIsoDate(value) {
  if (!value) return '';
  const text = String(value).trim();
  const match = text.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) {
    // SQL Server DateOnly defaults (0001-01-01) mean "no scheduled date".
    return Number(match[1].slice(0, 4)) >= 1900 ? match[1] : '';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime()) || parsed.getFullYear() < 1900) return '';
  return toIsoDateString(parsed);
}

/**
 * Collects unique normalized ISO date strings listed on a room booking entry.
 */
export function collectScheduledDateStrings(listing) {
  const dates = new Set();
  const addDate = (value) => {
    if (Array.isArray(value)) {
      value.forEach(addDate);
      return;
    }
    const iso = normalizeIsoDate(value);
    if (iso) dates.add(iso);
  };
  if (!listing) return dates;

  addDate(listing.date);
  addDate(listing.listingDate);
  addDate(listing.scheduledDates);
  addDate(listing.availableDates);
  addDate(listing.dates);
  return dates;
}

/**
 * Resolves the backend ListingId assigned to a given date on a grouped room listing.
 */
export function resolveListingIdForDate(listing, dateStr) {
  const iso = normalizeIsoDate(dateStr);
  if (iso && listing?.listingIdByDate?.[iso]) {
    return listing.listingIdByDate[iso];
  }
  return listing?.listingId;
}

/**
 * Computes open Date objects for a room listing, closing unlisted dates for API listings.
 */
export function getOpenDatesForListing(listing, hub, { today = new Date(), days = 14 } = {}) {
  if (!listing) return [];
  const startDay = new Date(today);
  startDay.setHours(0, 0, 0, 0);
  const todayIso = toIsoDateString(startDay);
  const closedWeekdays = hub?.closedWeekdays || [];

  const explicitDates = Array.from(collectScheduledDateStrings(listing));
  if (listing.hasScheduleMetadata || explicitDates.length > 0) {
    // Explicitly listed hub dates remain bookable even if they fall on a usual closed weekday.
    return filterValidOpenIsoDates(explicitDates, [], todayIso).map(
      (iso) => new Date(`${iso}T00:00:00`)
    );
  }

  const openDays = [];
  for (let offset = 0; offset < days; offset += 1) {
    const d = new Date(startDay);
    d.setDate(startDay.getDate() + offset);
    if (!closedWeekdays.includes(d.getDay())) openDays.push(d);
  }
  return openDays;
}

/**
 * Filters a set/list of ISO dates to upcoming dates where the hub is not closed.
 */
export function filterValidOpenIsoDates(isoDates, closedWeekdays = [], todayIso = toIsoDateString(new Date())) {
  return Array.from(new Set(isoDates))
    .map(normalizeIsoDate)
    .filter((iso) => {
      if (!iso || iso < todayIso) return false;
      const d = new Date(`${iso}T00:00:00`);
      return !Number.isNaN(d.getTime()) && !closedWeekdays.includes(d.getDay());
    })
    .sort()
    .slice(0, 60);
}

