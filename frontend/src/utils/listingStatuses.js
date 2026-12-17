export const LISTING_STATUSES = Object.freeze([
  'Active',
  'Out of Stock',
  'Paused',
  'Unlisted',
]);

export function normalizeListingStatus(status) {
  const value = String(status ?? '').trim();
  if (!value) return 'Not listed';

  if (value.toLowerCase() === 'available') return 'Active';

  const canonical = LISTING_STATUSES.find(
    (listingStatus) => listingStatus.toLowerCase() === value.toLowerCase()
  );
  return canonical || value;
}
