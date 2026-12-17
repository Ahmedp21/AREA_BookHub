function field(record, name) {
  if (!record) return undefined;
  const pascalName = `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
  return record[name] ?? record[pascalName];
}

function list(value, label) {
  if (value == null) return [];
  if (!Array.isArray(value)) {
    throw new Error(`The BookHub API returned an invalid ${label} response.`);
  }
  return value;
}

export function apiId(value, label) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(`Invalid ${label} identifier.`);
  }
  return id;
}

function stringId(value) {
  return value == null ? '' : String(value);
}

function normalizeListingStatus(status) {
  const value = String(status || '').trim();
  const normalized = value.toLowerCase();
  if (normalized === 'available' || normalized === 'active') return 'Active';
  if (normalized === 'out of stock' || normalized === 'outofstock') {
    return 'Out of Stock';
  }
  if (normalized === 'paused') return 'Paused';
  if (normalized === 'unlisted' || normalized === 'not listed') return 'Not listed';
  return value || 'Not listed';
}

function toApiListingStatus(status) {
  const normalized = String(status || '').trim().toLowerCase();
  if (normalized === 'available' || normalized === 'active') return 'Active';
  if (normalized === 'out of stock' || normalized === 'outofstock') {
    return 'Out of Stock';
  }
  if (normalized === 'paused') return 'Paused';
  if (normalized === 'unlisted' || normalized === 'not listed') return 'Unlisted';
  throw new Error('Unsupported listing status.');
}

function toCreateBookStatus(status, quantity) {
  const normalized = String(status || '').trim().toLowerCase();
  if (!normalized) return quantity > 0 ? 'Active' : 'Out of Stock';
  if (normalized === 'available' || normalized === 'active') return 'Active';
  if (normalized === 'out of stock' || normalized === 'outofstock') {
    return 'Out of Stock';
  }
  if (normalized === 'unlisted') return 'Unlisted';
  throw new Error('Unsupported book listing status.');
}

function apiDate(value) {
  if (!value) return '';
  return String(value).slice(0, 10);
}

function apiDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

export function mapCatalogBook(book) {
  return {
    bookId: stringId(field(book, 'bookId')),
    title: field(book, 'title') || '',
    author: field(book, 'author') || '',
    description: '',
    digitalOrPhysical: field(book, 'format') || 'Physical',
    url: field(book, 'digitalUrl') || '',
    categoryIds: list(field(book, 'categories'), 'book categories')
      .map((category) => stringId(field(category, 'categoryId'))),
    coverTone: '#526B40',
    listingStatus: normalizeListingStatus(field(book, 'listingStatus')),
  };
}

export function mapCategory(category) {
  return {
    categoryId: stringId(field(category, 'categoryId')),
    categoryName: field(category, 'categoryName') || '',
    description: field(category, 'description') || '',
    booksCount: Number(field(category, 'booksCount') || 0),
  };
}

export function mapCatalogResponse(response) {
  return list(response, 'book catalog').map(mapCatalogBook);
}

export function mapLibraryCatalogResponse(response) {
  return mapCatalogResponse(response).filter(
    (book) =>
      !['unlisted', 'not listed'].includes(book.listingStatus.trim().toLowerCase())
  );
}

export function mapCategoriesResponse(response) {
  return list(response, 'categories').map(mapCategory);
}

export function mapListing(listing) {
  return {
    listingId: stringId(field(listing, 'listingId')),
    bookId: stringId(field(listing, 'bookId')),
    bookTitle: field(listing, 'bookTitle') || '',
    price: Number(field(listing, 'price') || 0),
    quantity: Number(field(listing, 'quantity') || 0),
    rentCapability: Boolean(field(listing, 'rentCapability')),
    rentPricePerWeek: Number(field(listing, 'rentPricePerWeek') || 0),
    status: normalizeListingStatus(field(listing, 'status')),
  };
}

export function mapListingsResponse(response, { includeUnlisted = false } = {}) {
  const listings = list(response, 'listings').map(mapListing);
  return includeUnlisted
    ? listings
    : listings.filter((listing) => listing.status.trim().toLowerCase() !== 'not listed');
}

export function mapRental(rental) {
  return {
    rentId: stringId(field(rental, 'rentId')),
    listingId: stringId(field(rental, 'listingId')),
    bookTitle: field(rental, 'bookTitle') || '',
    borrowerId: stringId(field(rental, 'borrowerId')),
    borrowerName: field(rental, 'borrowerName') || '',
    borrowerEmail: field(rental, 'borrowerEmail') || '',
    startDate: apiDate(field(rental, 'startDate')),
    endDate: apiDate(field(rental, 'endDate')),
    weeklyPrice: Number(field(rental, 'weeklyRate') || 0),
    totalPrice: Number(field(rental, 'totalPrice') || 0),
    status: field(rental, 'status') || '',
  };
}

export function mapRentalsOverview(response) {
  return {
    overdueCount: Number(field(response, 'overdueCount') || 0),
    rentals: list(field(response, 'rentals'), 'rentals').map(mapRental),
  };
}

export function mapOrderItem(item) {
  return {
    orderItemId: stringId(field(item, 'orderItemId')),
    listingId: stringId(field(item, 'listingId')),
    title: field(item, 'bookTitle') || '',
    quantity: Number(field(item, 'quantity') || 0),
    unitPrice: Number(field(item, 'unitPrice') || 0),
  };
}

export function mapOrder(order) {
  const items = list(field(order, 'items'), 'order items').map(mapOrderItem);
  const transactionId = field(order, 'transactionId');
  const paymentMethod = field(order, 'paymentMethod') || '';
  const datetime = apiDateTime(field(order, 'datetime'));
  const totalPrice = Number(field(order, 'totalPrice') || 0);

  return {
    orderId: stringId(field(order, 'orderId')),
    clientId: stringId(field(order, 'clientId')),
    clientName: field(order, 'clientName') || '',
    clientEmail: field(order, 'clientEmail') || '',
    itemCount: Number(field(order, 'itemCount') ?? items.length),
    createdAt: apiDate(field(order, 'datetime')),
    status: field(order, 'status') || '',
    orderItems: items,
    transaction: {
      transactionId: transactionId == null ? '' : stringId(transactionId),
      paymentMethod,
      datetime,
      totalQuantity: items.reduce((total, item) => total + item.quantity, 0),
      totalPrice,
    },
  };
}

export function mapOrdersResponse(response) {
  return list(response, 'orders').map(mapOrder);
}

function mapMetric(metric) {
  return {
    name: field(metric, 'month') || '',
    count: Number(field(metric, 'count') || 0),
  };
}

export function mapOverview(response) {
  const rentalsByMonth = list(field(response, 'monthlyRentals'), 'monthly rentals')
    .map(mapMetric);
  const ordersByMonth = list(field(response, 'monthlyOrders'), 'monthly orders')
    .map(mapMetric);
  const orderCounts = new Map(ordersByMonth.map((item) => [item.name, item.count]));
  const rentalCounts = new Map(rentalsByMonth.map((item) => [item.name, item.count]));
  const monthNames = [...new Set([...rentalsByMonth, ...ordersByMonth].map((item) => item.name))];
  const recentActivities = list(field(response, 'recentActivities'), 'recent activities');
  const stockAlerts = list(field(response, 'stockAlerts'), 'stock alerts').map((alert) => ({
    listedBookId: stringId(field(alert, 'listedBookId')),
    title: field(alert, 'bookTitle') || '',
    quantity: Number(field(alert, 'quantity') || 0),
    status: field(alert, 'status') || '',
  }));
  const activity = recentActivities.map((item, index) => {
    const timestamp = field(item, 'timestamp');
    return {
      id: `${field(item, 'activityType') || 'activity'}-${timestamp || index}`,
      message: field(item, 'description') || '',
      time: apiDateTime(timestamp),
      activityType: field(item, 'activityType') || '',
    };
  });
  const notifications = [
    ...stockAlerts.map((alert) => ({
      id: `stock-${alert.listedBookId}`,
      title: alert.status || 'Stock alert',
      detail: `${alert.title} · ${alert.quantity} remaining`,
      time: '',
      read: false,
    })),
    ...activity.map((item) => ({
      id: item.id,
      title: item.activityType || 'Library activity',
      detail: item.message,
      time: item.time,
      read: false,
    })),
  ];

  return {
    library: {
      libraryId: stringId(field(response, 'libraryId')),
      name: field(response, 'libraryName') || '',
      locations: [],
    },
    overview: {
      totalTitles: Number(field(response, 'totalTitles') || 0),
      physicalCopies: Number(field(response, 'physicalCopies') || 0),
      activeListingsCount: Number(field(response, 'activeListingsCount') || 0),
      digitalBooksCount: Number(field(response, 'digitalBooksCount') || 0),
      activeRentalsCount: Number(field(response, 'activeRentalsCount') || 0),
      pendingBorrowsCount: Number(field(response, 'pendingBorrowsCount') || 0),
      overdueReturnsCount: Number(field(response, 'overdueReturnsCount') || 0),
      ordersThisMonthCount: Number(field(response, 'ordersThisMonthCount') || 0),
      revenue: Number(field(response, 'revenue') || 0),
    },
    monthlyTrend: monthNames.map((name) => ({
      name,
      rentals: rentalCounts.get(name) || 0,
      orders: orderCounts.get(name) || 0,
    })),
    stockAlerts,
    activity,
    notifications,
  };
}

export function mapLibraryProfile(response) {
  const locations = list(field(response, 'libraryLocations'), 'library locations');
  const registrationDate = field(response, 'registrationDate');

  return {
    library: {
      libraryId: stringId(field(response, 'libraryId')),
      name: field(response, 'libraryName') || '',
      phone: field(response, 'libraryPhone') || '',
      locations,
      libraryLocation: locations[0] || '',
      openingHours: field(response, 'openingHours') || '',
    },
    adminUser: {
      id: stringId(field(response, 'adminId')),
      name: field(response, 'fullName') || '',
      email: field(response, 'email') || '',
      username: field(response, 'username') || '',
      phone: field(response, 'phone') || '',
      address: field(response, 'address') || '',
      city: field(response, 'city') || '',
      readerCard: {
        joinDate: registrationDate ? apiDate(registrationDate) : '',
        status: field(response, 'accountStatus') || '',
      },
    },
  };
}

export function toCreateBookRequest(book, listing) {
  const isDigitalOnly = book.digitalOrPhysical === 'Digital';
  const quantity = isDigitalOnly ? 1 : Number(listing?.quantity || 0);
  const rentCapability = Boolean(listing?.rentCapability);
  return {
    title: String(book.title || '').trim(),
    author: String(book.author || '').trim(),
    format: book.digitalOrPhysical,
    digitalUrl: String(book.url || '').trim() || null,
    categoryIds: (book.categoryIds || []).map((id) => apiId(id, 'category')),
    price: Number(listing?.price || 0),
    quantity,
    status: toCreateBookStatus(listing?.status, quantity),
    rentCapability,
    rentPricePerWeek: rentCapability ? Number(listing?.rentPricePerWeek || 0) : 0,
  };
}

export function toUpdateBookRequest(bookId, book) {
  return {
    bookId: apiId(bookId, 'book'),
    title: String(book.title || '').trim(),
    author: String(book.author || '').trim(),
    format: book.digitalOrPhysical,
    digitalUrl: String(book.url || '').trim() || null,
    categoryIds: (book.categoryIds || []).map((id) => apiId(id, 'category')),
  };
}

export function toUpdateCategoryRequest(categoryId, category) {
  return {
    categoryId: apiId(categoryId, 'category'),
    categoryName: String(category.categoryName || '').trim(),
    description: String(category.description || '').trim() || null,
  };
}

export function toCreateCategoryRequest(category) {
  return {
    categoryName: String(category.categoryName || '').trim(),
    description: String(category.description || '').trim() || null,
  };
}

export function toUpdateListingRequest(listingId, listing) {
  const price = Number(listing.price);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error('Listing price must be greater than zero.');
  }
  const quantity = Number(listing.quantity);
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new Error('Listing quantity must be a whole number of zero or greater.');
  }
  return {
    listingId: apiId(listingId, 'listing'),
    price,
    quantity,
    status: toApiListingStatus(listing.status),
    rentCapability: Boolean(listing.rentCapability),
    rentPricePerWeek: listing.rentCapability ? Number(listing.rentPricePerWeek || 0) : 0,
  };
}

export function toCreateWalkInRentRequest(rent) {
  return {
    listingId: apiId(rent.listingId, 'listing'),
    borrowerName: String(rent.borrowerName || '').trim(),
    borrowerEmail: String(rent.borrowerEmail || '').trim(),
    startDate: apiDate(rent.startDate),
    endDate: apiDate(rent.endDate),
  };
}

export function toUpdateLibraryDetailsRequest(updates) {
  const locations = Array.isArray(updates.locations)
    ? updates.locations
    : [updates.libraryLocation];
  return {
    libraryName: String(updates.name || '').trim(),
    phone: String(updates.phone || '').trim(),
    libraryLocations: locations.map((location) => String(location || '').trim()).filter(Boolean),
    openingHours: String(updates.openingHours || '').trim() || null,
  };
}

export function toUpdateAdminDetailsRequest(updates) {
  return {
    fullName: String(updates.name || '').trim(),
    phone: String(updates.phone || '').trim(),
    address: String(updates.address || '').trim() || null,
    city: String(updates.city || '').trim() || null,
  };
}

export function toChangePasswordRequest(payload) {
  const newPassword = String(payload.newPassword || '');
  return {
    currentPassword: String(payload.currentPassword || ''),
    newPassword,
    confirmNewPassword: String(payload.confirmNewPassword || payload.confirmPassword || newPassword),
  };
}
