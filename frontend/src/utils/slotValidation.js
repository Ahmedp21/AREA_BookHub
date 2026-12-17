/**
 * Validates that Places Free is > 0 and does not exceed capacity when capacity is positive.
 */
export function getPlacesFreeValidationError(availablePlaces, capacity) {
  if (
    availablePlaces === '' ||
    availablePlaces === null ||
    availablePlaces === undefined
  ) {
    return 'Places Free must be greater than zero.';
  }
  const places = Number(availablePlaces);
  const cap = Number(capacity);
  if (!Number.isFinite(places) || places <= 0) {
    return 'Places Free must be greater than zero.';
  }
  if (Number.isFinite(cap) && cap > 0 && places > cap) {
    return `Places Free cannot exceed Space Capacity (${cap}).`;
  }
  return '';
}
