function field(source, name) {
  if (!source || typeof source !== 'object') return undefined;
  const key = Object.keys(source).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? source[key] : undefined;
}

const COVER_PALETTES = [
  { tone: '#526B40', accent: '#DCE7CE' },
  { tone: '#3B2418', accent: '#E9A14B' },
  { tone: '#9B5B12', accent: '#F6D1A2' },
  { tone: '#5A3E2B', accent: '#D9B99A' },
  { tone: '#795640', accent: '#E3F3FF' },
  { tone: '#6F8F56', accent: '#F7F1E8' },
  { tone: '#B86C17', accent: '#FCF9F4' },
  { tone: '#4D91DB', accent: '#F2E8DA' },
];

function coverFor(id, title) {
  const text = `${id}:${title}`;
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 31 + text.charCodeAt(i)) % 9973;
  }
  return COVER_PALETTES[hash % COVER_PALETTES.length];
}

function dateOnly(value) {
  if (!value) return '';
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(String(value));
  if (match) return match[1];
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return String(value);
  return date.toISOString().slice(0, 10);
}

function formatDateLabel(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return String(value);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function adaptClientRental(rawRental) {
  if (!rawRental || typeof rawRental !== 'object') {
    throw new Error('The BookHub server returned an invalid rental record.');
  }
  const rentId = String(field(rawRental, 'rentId') ?? '');
  const title = String(field(rawRental, 'bookTitle') || 'Untitled');
  const cover = coverFor(rentId, title);
  const dailyStatus = String(field(rawRental, 'displayStatus') || '');
  const daysRemainingValue = field(rawRental, 'daysRemaining');

  return {
    rentKey: `api-rent-${rentId}`,
    rentId,
    source: 'api',
    listingId: String(field(rawRental, 'listedBookId') ?? ''),
    bookId: String(field(rawRental, 'bookId') ?? ''),
    title,
    author: String(field(rawRental, 'author') || ''),
    digitalOrPhysical: String(field(rawRental, 'format') || 'Physical'),
    providerName: String(field(rawRental, 'providerName') || 'AREA Library'),
    startDate: dateOnly(field(rawRental, 'startDate')),
    endDate: dateOnly(field(rawRental, 'endDate')),
    weeklyPrice: Number(field(rawRental, 'weeklyPrice') || 0),
    totalPrice: Number(field(rawRental, 'totalPrice') || 0),
    status: dailyStatus,
    displayStatus: dailyStatus,
    daysRemaining:
      daysRemainingValue == null ? null : Number(daysRemainingValue),
    hasSoftCopy: Boolean(field(rawRental, 'hasSoftCopy')),
    canOpenSoftCopy: Boolean(field(rawRental, 'canOpenSoftCopy')),
    canRenew: Boolean(field(rawRental, 'canRenew')),
    canCancel: Boolean(field(rawRental, 'canCancel')),
    rentCapability: Boolean(field(rawRental, 'canRenew')),
    coverTone: cover.tone,
    coverAccent: cover.accent,
  };
}

export function adaptClientRentalsResponse(response) {
  if (!Array.isArray(response)) {
    throw new Error('The BookHub server returned an invalid rentals response.');
  }
  return response.map(adaptClientRental);
}

export function adaptClientReceipt(rawReceipt) {
  if (!rawReceipt || typeof rawReceipt !== 'object') {
    throw new Error('The BookHub server returned an invalid receipt record.');
  }
  const orderId = String(field(rawReceipt, 'orderId') ?? '');
  const rawItems = field(rawReceipt, 'items');
  const items = (Array.isArray(rawItems) ? rawItems : []).map((rawItem) => {
    const softCopyUrl = String(field(rawItem, 'softCopyUrl') || '');
    return {
      orderItemId: String(field(rawItem, 'orderItemId') ?? ''),
      listingId: String(field(rawItem, 'listedBookId') ?? ''),
      bookId: '',
      title: String(field(rawItem, 'bookTitle') || ''),
      author: String(field(rawItem, 'author') || ''),
      digitalOrPhysical: softCopyUrl ? 'Digital' : 'Physical',
      quantity: Number(field(rawItem, 'quantity') || 0),
      unitPrice: Number(field(rawItem, 'unitPrice') || 0),
      softCopyUrl,
    };
  });

  const firstItem = items[0];
  const title = firstItem?.title || `Order #${orderId}`;
  const cover = coverFor(orderId, title);
  const paymentDate = field(rawReceipt, 'paymentDate');
  const paymentMethod = String(field(rawReceipt, 'paymentMethod') || '');
  const totalPrice = Number(field(rawReceipt, 'totalPrice') || 0);
  const status = String(field(rawReceipt, 'status') || '');
  const hasTransaction =
    Boolean(paymentDate) &&
    paymentMethod.trim() !== '' &&
    paymentMethod.trim().toLowerCase() !== 'unpaid';

  return {
    id: orderId,
    orderId,
    orderRef: orderId,
    source: 'api',
    kind: items.length > 0 ? 'Purchase' : 'Rent_Payment',
    itemCount: Number(field(rawReceipt, 'itemCount') ?? items.length),
    status,
    canCancel: Boolean(field(rawReceipt, 'canCancel')),
    canOpenSoftCopy: Boolean(field(rawReceipt, 'canOpenSoftCopy')),
    orderedDate: formatDateLabel(paymentDate),
    total: totalPrice,
    transaction: hasTransaction
      ? {
          paymentMethod,
          datetime: paymentDate,
          totalQuantity: Number(field(rawReceipt, 'itemCount') ?? items.length),
          totalPrice,
        }
      : null,
    items,
    title,
    author: firstItem?.author || (firstItem ? '' : 'AREA Transaction'),
    coverTone: cover.tone,
    coverAccent: cover.accent,
  };
}

export function adaptClientReceiptsResponse(response) {
  if (!Array.isArray(response)) {
    throw new Error('The BookHub server returned an invalid receipts response.');
  }
  return response.map(adaptClientReceipt);
}

export function adaptSoftCopyAccess(response) {
  if (!response || typeof response !== 'object') {
    throw new Error('The BookHub server returned invalid soft-copy access data.');
  }
  return {
    rentId: String(field(response, 'rentId') ?? ''),
    bookTitle: String(field(response, 'bookTitle') || ''),
    softCopyUrl: String(field(response, 'softCopyUrl') || ''),
    expiresOn: dateOnly(field(response, 'expiresOn')),
  };
}

function parseListedBookId(rawId, title) {
  const numeric = Number(rawId);
  if (!Number.isInteger(numeric) || numeric <= 0) {
    throw new Error(
      `Listing "${title || rawId || 'item'}" is missing a valid database listing ID.`
    );
  }
  return numeric;
}

export function toClientCheckoutRequest({
  cartItems = [],
  paymentMethod = 'Card •• 4242',
} = {}) {
  const normalizedMethod = String(paymentMethod || 'Card •• 4242')
    .trim()
    .slice(0, 50);

  const buyItems = [];
  const rentalItems = [];

  for (const item of Array.isArray(cartItems) ? cartItems : []) {
    if (item?.kind === 'book-buy') {
      const listedBookId = parseListedBookId(item.listingId, item.title);
      const quantity = Math.max(1, Math.trunc(Number(item.quantity || 1)));
      buyItems.push({ listedBookId, quantity });
    } else if (item?.kind === 'book-borrow') {
      const listedBookId = parseListedBookId(item.listingId, item.title);
      const weeks = Math.max(1, Math.trunc(Number(item.weeks || 2)));
      rentalItems.push({
        listedBookId,
        startDate: dateOnly(item.startDate) || null,
        endDate: dateOnly(item.endDate) || null,
        weeks,
      });
    }
  }

  if (buyItems.length === 0 && rentalItems.length === 0) {
    throw new Error('No book purchase or rental items found for checkout.');
  }

  return {
    paymentMethod: normalizedMethod || 'Card •• 4242',
    buyItems,
    rentalItems,
  };
}

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toCompleteCartPaymentRequest({
  cartItems = [],
  paymentMethod,
  todayIso = getTodayIsoDate(),
} = {}) {
  const normalizedMethod = String(paymentMethod || '').trim().slice(0, 50);
  if (!normalizedMethod) {
    throw new Error('Please select a payment method.');
  }

  const items = [];
  for (const item of Array.isArray(cartItems) ? cartItems : []) {
    if (item?.kind === 'book-buy') {
      const listedBookId = parseListedBookId(item.listingId, item.title);
      const quantity = Math.trunc(Number(item.quantity || 1));
      if (!Number.isFinite(quantity) || quantity < 1) {
        throw new Error(
          `Quantity for "${item.title || `item #${listedBookId}`}" must be at least 1.`
        );
      }
      items.push({
        listedBookId,
        type: 'Purchase',
        quantity,
      });
    } else if (item?.kind === 'book-borrow') {
      const listedBookId = parseListedBookId(item.listingId, item.title);
      const startDate = dateOnly(item.startDate);
      const endDate = dateOnly(item.endDate);
      const label = item.title || `listing #${listedBookId}`;

      if (!startDate || !endDate) {
        throw new Error(`Please select valid start and end dates for "${label}".`);
      }
      if (startDate < todayIso) {
        throw new Error(`Rental start date for "${label}" cannot be in the past.`);
      }
      if (endDate <= startDate) {
        throw new Error(`Rental end date for "${label}" must be after the start date.`);
      }

      items.push({
        listedBookId,
        type: 'Rent',
        startDate,
        endDate,
      });
    }
  }

  if (items.length === 0) {
    throw new Error('Your cart has no book purchase or rental items to pay for.');
  }

  return {
    paymentMethod: normalizedMethod,
    items,
  };
}

export function adaptClientCheckoutResponse(response) {
  if (!response || typeof response !== 'object') {
    throw new Error('The BookHub server returned an invalid checkout response.');
  }

  const rawOrders =
    field(response, 'orders') ??
    field(response, 'receipts') ??
    field(response, 'createdOrders') ??
    [];
  const rawRentals =
    field(response, 'rentals') ??
    field(response, 'createdRentals') ??
    [];

  return {
    createdOrders: Array.isArray(rawOrders) ? adaptClientReceiptsResponse(rawOrders) : [],
    createdRentals: Array.isArray(rawRentals) ? adaptClientRentalsResponse(rawRentals) : [],
  };
}
