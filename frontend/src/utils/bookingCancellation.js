import { getNowDate } from './clock.js';

const CANCELLATION_NOTICE_MS = 72 * 60 * 60 * 1000;

export function getBookingCancellationMessage(dateIso, startHour, now = getNowDate()) {
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
    String(dateIso || '').slice(0, 10)
  );
  const hour = Number(startHour);
  if (
    !dateParts ||
    !Number.isInteger(hour) ||
    hour < 0 ||
    hour > 23 ||
    !(now instanceof Date) ||
    Number.isNaN(now.getTime())
  ) {
    return "This reservation's date or time is unavailable, so it can't be cancelled.";
  }

  const [, year, month, day] = dateParts.map(Number);
  const start = new Date(year, month - 1, day, hour);
  if (
    start.getFullYear() !== year ||
    start.getMonth() !== month - 1 ||
    start.getDate() !== day
  ) {
    return "This reservation's date or time is unavailable, so it can't be cancelled.";
  }

  const timeUntilStart = start.getTime() - now.getTime();
  if (timeUntilStart <= 0) {
    return 'This reservation has already passed and can no longer be cancelled.';
  }
  if (timeUntilStart <= CANCELLATION_NOTICE_MS) {
    return "This booking can't be cancelled because it starts within 72 hours.";
  }
  return '';
}

export function canCancelBooking(dateIso, startHour, now = getNowDate()) {
  return !getBookingCancellationMessage(dateIso, startHour, now);
}
