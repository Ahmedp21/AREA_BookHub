export const DEFAULT_PAYMENT_METHOD = 'Card •• 4242';

export const PAYMENT_METHOD_OPTIONS = [
  'Card •• 4242',
  'AREA Desk Cash',
];

/**
 * Normalizes a payment method string to fit Transaction.Payment_Method (varchar(50)).
 */
export function normalizePaymentMethod(value) {
  const trimmed = String(value || DEFAULT_PAYMENT_METHOD).trim();
  return (trimmed || DEFAULT_PAYMENT_METHOD).slice(0, 50);
}
