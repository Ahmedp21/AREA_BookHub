import { formatHour } from '../data/catalog.js';
import { normalizeIsoDate } from '../utils/hobbySchedule.js';
import { normalizePaymentMethod } from '../utils/paymentMethods.js';

function field(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

function normalized(value) {
  return String(value || '').trim().toLowerCase();
}

function toHour(value) {
  const match = String(value || '').match(/(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const meridiem = (match[3] || '').replace(/\./g, '').toLowerCase();
  if (meridiem === 'pm') hour = (hour % 12) + 12;
  if (meridiem === 'am') hour %= 12;
  return hour;
}

function openingHourRange(openingHours, fallback) {
  const matches = String(openingHours || '').match(
    /(\d{1,2})(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?/gi
  ) || [];
  if (matches.length < 2) {
    return { startHour: fallback?.startHour ?? 9, endHour: fallback?.endHour ?? 20 };
  }
  const startHour = toHour(matches[0]);
  const endHour = toHour(matches[1]);
  if (startHour === null || endHour === null || endHour <= startHour) {
    return { startHour: fallback?.startHour ?? 9, endHour: fallback?.endHour ?? 20 };
  }
  return { startHour, endHour };
}

function formatLocalDate(value) {
  const dateText = String(value || '').slice(0, 10);
  const match = dateText.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateText;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function mapReadingSpacesResponse(response, fallbackSpaces = []) {
  if (!Array.isArray(response)) {
    throw new Error('The Reading Spaces endpoint returned an invalid response.');
  }

  return response.map((space) => {
    const name = String(field(space, 'hubName') || 'Reading Space');
    const locations = Array.isArray(field(space, 'locations'))
      ? field(space, 'locations').map((value) => String(value || '').trim()).filter(Boolean)
      : [];
    const address = locations.join(', ');
    const fallback = fallbackSpaces.find(
      (item) =>
        normalized(item.name) === normalized(name) ||
        (address && normalized(item.address) === normalized(address))
    );
    const openingHours =
      String(field(space, 'openingHours') || '').trim() ||
      fallback?.openingHours ||
      '';
    const { startHour, endHour } = openingHourRange(openingHours, fallback);
    const hourlyPrice = Number(field(space, 'pricePerHour') || 0);
    const capacity = Number(field(space, 'capacity') || 0);
    const seatingOptions = Array.isArray(field(space, 'seatingOptions'))
      ? field(space, 'seatingOptions')
      : [];
    const rawAvailableDates = field(space, 'availableDates');
    const hasAvailableDatesSchedule = Array.isArray(rawAvailableDates);
    const availableDates = hasAvailableDatesSchedule
      ? Array.from(new Set(rawAvailableDates.map(normalizeIsoDate).filter(Boolean))).sort()
      : [];

    return {
      id: Number(field(space, 'hubId')),
      legacyId: fallback?.id,
      name,
      district:
        fallback?.district ||
        address.split(',').pop()?.trim() ||
        'Reading Space',
      address: address || fallback?.address || '',
      phone: String(field(space, 'phone') || '').trim() || fallback?.phone || '',
      openingHours,
      startHour,
      endHour,
      capacity,
      hourlyPrice,
      closedWeekdays: fallback?.closedWeekdays || [],
      hasAvailableDatesSchedule,
      availableDates,
      accentColor: fallback?.accentColor || '#526B40',
      amenities: fallback?.amenities || [],
      spots: seatingOptions.map((option) => {
        const type = String(field(option, 'type') || 'Seating');
        const fallbackSpot = fallback?.spots?.find(
          (spot) => normalized(spot.name) === normalized(type)
        );
        return {
          id: Number(field(option, 'listingId')),
          name: type,
          description: fallbackSpot?.description || type,
          hourlyPrice,
          maxSeats: Number(field(option, 'availablePlaces') ?? capacity),
        };
      }),
    };
  });
}

function parseTimeHour(value) {
  const hour = toHour(value);
  return hour === null ? null : hour;
}

export function mapBookedSlotsResponse(response) {
  if (!Array.isArray(response)) {
    throw new Error('The availability endpoint returned an invalid response.');
  }

  const hours = new Set();
  response.forEach((slot) => {
    const start = parseTimeHour(field(slot, 'startTime'));
    const end = parseTimeHour(field(slot, 'endTime'));
    if (start === null || end === null || end <= start) return;
    for (let hour = Math.floor(start); hour < Math.ceil(end); hour += 1) {
      hours.add(hour);
    }
  });
  return [...hours].sort((a, b) => a - b);
}

export function toConfirmReadingSpaceBookingRequest({
  listingId,
  date,
  startHour,
  durationHours,
  readersCount,
  paymentMethod,
}) {
  return {
    listingId: Number(listingId),
    date: String(date).slice(0, 10),
    startTime: `${String(startHour).padStart(2, '0')}:00:00`,
    durationHours: Number(durationHours),
    readersCount: Number(readersCount),
    paymentMethod: normalizePaymentMethod(paymentMethod),
  };
}

export function mapBookingConfirmationResponse(response, request) {
  const startHour = parseTimeHour(field(response, 'startTime')) ?? request.startHour;
  const endHour =
    parseTimeHour(field(response, 'endTime')) ??
    request.startHour + request.durationHours;
  const rawOrderId = field(response, 'orderId');
  const orderId =
    rawOrderId !== undefined && rawOrderId !== null && String(rawOrderId).trim() !== ''
      ? String(rawOrderId)
      : '';
  const paymentMethod = String(
    field(response, 'paymentMethod') || normalizePaymentMethod(request.paymentMethod)
  );
  return {
    id: String(field(response, 'bookingId') ?? ''),
    orderId,
    paymentMethod,
    transactionRecorded: Boolean(orderId),
    locationName: String(field(response, 'hubName') || request.locationName),
    spotName: String(field(response, 'seatingType') || request.spotName),
    dateLabel: formatLocalDate(field(response, 'date') || request.date),
    startHour,
    duration: request.durationHours,
    timeRange: `${formatHour(startHour)} – ${formatHour(endHour)}`,
    seats: request.readersCount,
    total: Number(field(response, 'totalPrice') ?? request.total),
  };
}
