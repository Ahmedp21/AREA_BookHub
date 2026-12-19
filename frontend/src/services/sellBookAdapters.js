function field(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

export function adaptSellBookCatalog(response) {
  const booksResponse = Array.isArray(response)
    ? response
    : field(response, 'bookCatalogs');
  if (!Array.isArray(booksResponse)) {
    throw new Error('The BookHub server returned an invalid book catalog response.');
  }

  const books = booksResponse.map((book) => {
    const title = String(field(book, 'bookName') || '');
    const author = String(field(book, 'authorName') || '');
    const categories = field(book, 'categories');
    return {
      id: `${title}::${author}`,
      title,
      author,
      categories: Array.isArray(categories)
        ? categories.map((category) => String(category ?? '').trim())
        : [],
    };
  });

  const allCategories = field(response, 'allCategories');
  const categories = Array.isArray(allCategories)
    ? allCategories.map((category) => String(category ?? '').trim()).filter(Boolean)
    : books.flatMap((book) => book.categories).filter(Boolean);

  return {
    books,
    categories: [...new Set(categories)],
  };
}

export function adaptPublicSellBooks(response) {
  if (!Array.isArray(response)) {
    throw new Error('The BookHub server returned an invalid public book response.');
  }

  return response.map((book, index) => {
    const title = String(field(book, 'title') || '');
    const author = String(field(book, 'author') || '');
    const categories = field(book, 'categories');
    const category = Array.isArray(categories)
      ? categories.map((item) => String(item ?? '').trim()).find(Boolean) || ''
      : '';
    return {
      id: String(field(book, 'bookId') ?? `book-${index}`),
      title,
      author,
      category,
      summary: String(field(book, 'description') || ''),
    };
  });
}

export function adaptPublicSellBook(response) {
  let book = response;
  if (typeof book === 'string') {
    try {
      book = JSON.parse(book);
    } catch {
      throw new Error('The BookHub server returned an invalid public book details response.');
    }
  }
  if (!book || typeof book !== 'object' || Array.isArray(book)) {
    throw new Error('The BookHub server returned an invalid public book details response.');
  }

  const bookId = field(book, 'bookId');
  if (bookId == null) {
    throw new Error('The BookHub server returned book details without an ID.');
  }
  const categories = field(book, 'categories');
  return {
    bookId: String(bookId),
    title: String(field(book, 'title') || ''),
    author: String(field(book, 'author') || ''),
    url: String(field(book, 'url') || ''),
    description: String(field(book, 'description') || ''),
    digitalOrPhysical: String(field(book, 'digitalOrPhysical') || ''),
    categories: Array.isArray(categories)
      ? categories.map((category) => String(category ?? '').trim()).filter(Boolean)
      : [],
  };
}

// PUT /listed-books/{id} accepts the full status string, so keep each UI
// status distinct. The PATCH status endpoint only supports Active/Unlisted.
export function toBackendListingStatus(status) {
  switch (String(status || '').trim().toLowerCase()) {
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
      return 'Active';
  }
}

export function toDisplayListingStatus(status) {
  return toBackendListingStatus(status);
}

// The dedicated PATCH status endpoint only supports Active and Unlisted.
// Other UI statuses are persisted exactly through PUT /listed-books/{id}.
export function toPatchListingStatus(status) {
  const canonical = toBackendListingStatus(status);
  if (canonical === 'Active' || canonical === 'Unlisted') return canonical;
  return null;
}

export function toSellBookRequest(formData) {
  const bookCategory = String(formData.categoryName || '').trim();
  if (!bookCategory) {
    throw new Error('Please select a category.');
  }
  return {
    bookTitle: String(formData.title || '').trim(),
    bookCategory,
    authorName: String(formData.author || '').trim(),
    format: String(formData.digitalOrPhysical || 'Physical'),
    description: String(formData.description || '').trim(),
    salePrice: Math.round(Number(formData.price)),
    status: toBackendListingStatus(formData.status),
    rentCapability: Boolean(formData.rentCapability),
    quantity: Math.round(Number(formData.quantity)),
    rentPricePerWeek: formData.rentCapability
      ? Math.round(Number(formData.rentPricePerWeek))
      : 0,
    url:
      formData.digitalOrPhysical === 'Physical'
        ? null
        : String(formData.url || '').trim() || null,
  };
}

export function adaptPublishedSellBook(response, request) {
  const listingId =
    typeof response === 'number'
      ? response
      : field(response, 'listedBookId') ?? field(response, 'listingId');

  if (listingId == null) {
    throw new Error('The BookHub server did not return the new Listed_Book ID.');
  }

  return {
    listingId: String(listingId),
    title: request.bookTitle,
    author: request.authorName,
    categoryName: request.bookCategory,
    digitalOrPhysical: request.format,
    price: request.salePrice,
    quantity: request.quantity,
    status: toDisplayListingStatus(request.status),
    rentCapability: request.rentCapability,
    rentPricePerWeek: request.rentPricePerWeek,
  };
}

export function adaptUpdatedSellBook(listingId, request) {
  return {
    listingId: String(listingId),
    title: request.bookTitle,
    author: request.authorName,
    categoryName: request.bookCategory,
    description: request.description,
    digitalOrPhysical: request.format,
    price: request.salePrice,
    quantity: request.quantity,
    status: toDisplayListingStatus(request.status),
    rentCapability: request.rentCapability,
    rentPricePerWeek: request.rentPricePerWeek,
  };
}
