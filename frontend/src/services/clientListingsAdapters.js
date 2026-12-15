function field(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

function mapListingStatus(value) {
  const status = String(value || '');
  switch (status.toLowerCase()) {
    case 'active':
    case 'available':
      return 'Available';
    case 'unlisted':
    case 'paused':
      return 'Paused';
    default:
      return status || 'Available';
  }
}

export function adaptClientListingsResponse(response) {
  if (!response || typeof response !== 'object' || Array.isArray(response)) {
    throw new Error('The BookHub server returned an invalid listings response.');
  }

  const rawListings = field(response, 'listings');
  if (rawListings != null && !Array.isArray(rawListings)) {
    throw new Error('The BookHub server returned an invalid listings collection.');
  }

  const listings = (rawListings || []).map((listing) => ({
    listingId: String(field(listing, 'listedBookId') ?? ''),
    title: String(field(listing, 'title') || ''),
    author: String(field(listing, 'author') || ''),
    description: String(field(listing, 'description') || ''),
    digitalOrPhysical: String(field(listing, 'format') || ''),
    categoryName: '',
    status: mapListingStatus(field(listing, 'status')),
    quantity: Number(field(listing, 'quantity') || 0),
    price: Number(field(listing, 'price') || 0),
    rentCapability: Boolean(field(listing, 'rentCapability')),
    rentPricePerWeek: Number(field(listing, 'rentPricePerWeek') || 0),
  }));

  const availableListings = listings.filter(
    (listing) => listing.status === 'Available' && listing.quantity > 0
  ).length;
  const copiesInStock = listings.reduce(
    (sum, listing) => sum + listing.quantity,
    0
  );
  const rentableListings = listings.filter(
    (listing) => listing.rentCapability
  ).length;

  const responseAvailable = Number(field(response, 'availableListings'));
  const responseCopies = Number(field(response, 'copiesInStock'));
  const responseRentable = Number(field(response, 'rentableListings'));

  return {
    listings,
    stats: {
      activeListings: Number.isFinite(responseAvailable)
        ? responseAvailable
        : availableListings,
      totalCopiesListed: Number.isFinite(responseCopies)
        ? responseCopies
        : copiesInStock,
      rentableListings: Number.isFinite(responseRentable)
        ? responseRentable
        : rentableListings,
    },
  };
}

export function toClientListingStatus(status) {
  if (status === 'Available') return 'Active';
  if (status === 'Paused') return 'Unlisted';
  throw new Error('Unsupported listing status.');
}
