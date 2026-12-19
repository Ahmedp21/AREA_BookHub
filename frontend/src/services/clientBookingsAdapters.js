function field(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

function parseResponse(response) {
  if (typeof response !== 'string') return response;
  try {
    return JSON.parse(response);
  } catch {
    throw new Error('The BookHub server returned an invalid bookings response.');
  }
}

function localDate(value) {
  if (!value) return null;
  const text = String(value);
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (match) {
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dateKey(value) {
  const date = localDate(value);
  if (!date) return String(value || '');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function dateLabel(value) {
  const date = localDate(value);
  if (!date) return String(value || '');
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function timeParts(value) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value || ''));
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return { hour, minute, totalMinutes: hour * 60 + minute };
}

function timeLabel(value) {
  const time = timeParts(value);
  if (!time) return String(value || '');
  return new Date(2000, 0, 1, time.hour, time.minute).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function timeInputValue(value) {
  const time = timeParts(value);
  if (!time) return '';
  return `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`;
}

function adaptBooking(booking) {
  const bookingId = String(field(booking, 'bookingId') ?? '');
  const date = dateKey(field(booking, 'date'));
  const start = timeParts(field(booking, 'startTime'));
  const end = timeParts(field(booking, 'endTime'));
  const durationMinutes =
    start && end ? (end.totalMinutes - start.totalMinutes + 1440) % 1440 : 0;
  const startTime = timeLabel(field(booking, 'startTime'));
  const endTime = timeLabel(field(booking, 'endTime'));

  return {
    id: bookingId,
    bookingId,
    referenceId: bookingId,
    listingId: Number(field(booking, 'listingId') || 0),
    hubName: String(field(booking, 'hubName') || ''),
    roomName: String(field(booking, 'roomName') || ''),
    status: String(field(booking, 'status') || 'Confirmed'),
    date,
    dateStr: date,
    dateLabel: dateLabel(field(booking, 'date')),
    startHour: start?.hour ?? 0,
    startTime,
    endTime,
    startTimeValue: timeInputValue(field(booking, 'startTime')),
    endTimeValue: timeInputValue(field(booking, 'endTime')),
    duration: Number((durationMinutes / 60).toFixed(2)),
    durationHours: Number((durationMinutes / 60).toFixed(2)),
    timeRange: startTime && endTime ? `${startTime} – ${endTime}` : '',
    bookedPlaces: Number(field(booking, 'bookedPlaces') || 0),
    seats: Number(field(booking, 'bookedPlaces') || 0),
    total: Number(field(booking, 'totalPrice') || 0),
    totalPrice: Number(field(booking, 'totalPrice') || 0),
    canCancel: Boolean(field(booking, 'canCancel')),
  };
}

function mapBookingList(source, name, missingValue) {
  const raw = field(source, name);
  if (raw == null) return missingValue;
  if (!Array.isArray(raw)) {
    throw new Error(`The BookHub server returned an invalid ${name} bookings list.`);
  }
  return raw.map(adaptBooking);
}

function sortBookingsNewestFirst(items) {
  return [...items].sort((a, b) => {
    const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
    if (dateCmp !== 0) return dateCmp;
    const timeCmp = String(b.startTimeValue || '').localeCompare(
      String(a.startTimeValue || '')
    );
    if (timeCmp !== 0) return timeCmp;
    return Number(b.bookingId || 0) - Number(a.bookingId || 0);
  });
}

export function adaptClientBookingsResponse(response) {
  const payload = parseResponse(response);
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('The BookHub server returned an invalid bookings response.');
  }

  const readingSpaces = sortBookingsNewestFirst(
    mapBookingList(payload, 'readingSpaces', [])
  );
  const hobbyRoomBookings = mapBookingList(payload, 'hobbyRooms', null);
  const sortedHobbyRooms =
    hobbyRoomBookings == null
      ? null
      : sortBookingsNewestFirst(hobbyRoomBookings);

  return {
    readingSpacesCount: readingSpaces.length,
    hobbyRoomsCount: sortedHobbyRooms ? sortedHobbyRooms.length : 0,
    readingSpaces: readingSpaces.map((booking) => ({
      ...booking,
      locationId: '',
      locationName: booking.hubName,
      spotName: booking.roomName,
    })),
    hobbyRooms:
      sortedHobbyRooms == null
        ? null
        : sortedHobbyRooms.map((booking) => ({
            ...booking,
            hubId: '',
            listingId: '',
            listingType: 'Hobby room',
            equipmentBookings: [],
          })),
  };
}
