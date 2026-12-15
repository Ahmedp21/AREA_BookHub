const CANCELLATION_NOTICE_WINDOW_MS = 72 * 60 * 60 * 1000;

export function canCancelBooking(booking, now = new Date()) {
  if (!booking?.date || !booking?.startTime) return false;
  const reservationStart = new Date(`${booking.date}T${booking.startTime}:00`);
  return (
    Number.isFinite(reservationStart.getTime()) &&
    reservationStart.getTime() - now.getTime() >= CANCELLATION_NOTICE_WINDOW_MS
  );
}
