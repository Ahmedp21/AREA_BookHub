function field(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

function mapListingStatus(value) {
  const status = String(value || '').trim();
  switch (status.toLowerCase()) {
    case 'active':
    case 'available':
      return 'Active';
    case 'out of stock':
      return 'Out of Stock';
    case 'paused':
      return 'Paused';
    case 'unlisted':
      return 'Unlisted';
    default:
      return status || 'Active';
  }
}

function mapPublicListingMeta(publicBooks) {
  const byListingId = new Map();
  if (!Array.isArray(publicBooks)) return byListingId;

  publicBooks.forEach((book) => {
    const bookListings = field(book, 'listings');
    if (!Array.isArray(bookListings)) return;
    const categories = field(book, 'categories');
    const categoryName =
      Array.isArray(categories) && categories.length
        ? String(categories[0] || '').trim()
        : '';
    bookListings.forEach((publicListing) => {
      const id = String(field(publicListing, 'listedBookId') ?? '');
      if (!id) return;
      byListingId.set(id, {
        status: field(publicListing, 'status'),
        categoryName,
        description: String(field(book, 'description') || ''),
        url: String(field(book, 'url') || field(book, 'URL') || ''),
        format: String(field(book, 'digitalOrPhysical') || ''),
      });
    });
  });

  return byListingId;
}

export function adaptClientListingsResponse(response, publicBooks = null) {
  if (!response || typeof response !== 'object' || Array.isArray(response)) {
    throw new Error('The BookHub server returned an invalid listings response.');
  }

  const rawListings = field(response, 'listings');
  if (rawListings != null && !Array.isArray(rawListings)) {
    throw new Error('The BookHub server returned an invalid listings collection.');
  }

  const publicMetaById = mapPublicListingMeta(publicBooks);

  const listings = (rawListings || []).map((listing) => {
    const listingId = String(field(listing, 'listedBookId') ?? '');
    const publicMeta = publicMetaById.get(listingId);
    return {
      listingId,
      title: String(field(listing, 'title') || ''),
      author: String(field(listing, 'author') || ''),
      description: String(
        field(listing, 'description') || publicMeta?.description || ''
      ),
      digitalOrPhysical: String(
        field(listing, 'format') || publicMeta?.format || ''
      ),
      categoryName: String(
        field(listing, 'categoryName') || publicMeta?.categoryName || ''
      ),
      url: String(
        field(listing, 'url') || field(listing, 'URL') || publicMeta?.url || ''
      ),
      status: mapListingStatus(
        publicMeta?.status ?? field(listing, 'status')
      ),
      quantity: Number(field(listing, 'quantity') || 0),
      price: Number(field(listing, 'price') || 0),
      rentCapability: Boolean(field(listing, 'rentCapability')),
      rentPricePerWeek: Number(field(listing, 'rentPricePerWeek') || 0),
    };
  });

  const availableListings = listings.filter(
    (listing) => listing.status === 'Active' && listing.quantity > 0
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
  const normalized = String(status || '').trim().toLowerCase();
  if (normalized === 'available' || normalized === 'active') return 'Active';
  if (
    normalized === 'paused' ||
    normalized === 'unlisted' ||
    normalized === 'out of stock'
  ) {
    return 'Unlisted';
  }
  throw new Error('Unsupported listing status.');
}
