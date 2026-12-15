function field(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

export function adaptSellBookCatalog(response) {
  if (!Array.isArray(response)) {
    throw new Error('The BookHub server returned an invalid book catalog response.');
  }

  return response.map((book) => {
    const title = String(field(book, 'bookName') || '');
    const author = String(field(book, 'authorName') || '');
    return {
      id: `${title}::${author}`,
      title,
      author,
    };
  });
}

export function toSellBookRequest(formData) {
  return {
    bookTitle: String(formData.title || '').trim(),
    bookCategory: String(formData.categoryName || '').trim(),
    authorName: String(formData.author || '').trim(),
    format: String(formData.digitalOrPhysical || 'Physical'),
    description: String(formData.description || '').trim(),
    salePrice: Math.round(Number(formData.price)),
    status: String(formData.status || 'Available'),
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
    status: request.status,
    rentCapability: request.rentCapability,
    rentPricePerWeek: request.rentPricePerWeek,
  };
}
