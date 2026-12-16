import { apiRequest, hasApiToken } from './apiClient.js';
import {
  adaptPublishedSellBook,
  adaptPublicSellBook,
  adaptPublicSellBooks,
  adaptSellBookCatalog,
  toSellBookRequest,
} from './sellBookAdapters.js';

const CLIENT_TOKEN_ERROR =
  'A backend Client session is required. Sign in with a Client account connected to the BookHub API.';

async function clientRequest(path, options) {
  if (!hasApiToken()) throw new Error(CLIENT_TOKEN_ERROR);

  try {
    return await apiRequest(path, options);
  } catch (error) {
    const roleMessages = {
      403: 'This account is not authorized to access Client selling features.',
      404: 'The requested BookHub selling resource was not found.',
    };
    const previousMessage =
      error.status === 403
        ? 'This account is not authorized to access this Library Admin feature.'
        : error.status === 404
          ? 'The requested Library Admin record was not found.'
          : '';

    if (previousMessage && error.message === previousMessage) {
      const clientError = new Error(roleMessages[error.status]);
      clientError.status = error.status;
      clientError.payload = error.payload;
      throw clientError;
    }

    throw error;
  }
}

export const sellBookService = {
  async getCatalog() {
    const response = await clientRequest('/api/sell-book/list');
    return adaptSellBookCatalog(response);
  },

  async getPublicBooks() {
    const response = await apiRequest('/api/books', { auth: false });
    return adaptPublicSellBooks(response);
  },

  async getPublicBookById(bookId) {
    const response = await apiRequest(`/api/books/${encodeURIComponent(bookId)}`, {
      auth: false,
    });
    return adaptPublicSellBook(response);
  },

  async publish(formData) {
    const request = toSellBookRequest(formData);
    const response = await clientRequest('/api/sell-book/published', {
      method: 'POST',
      body: request,
    });
    return adaptPublishedSellBook(response, request);
  },
};
