import { apiRequest, hasApiToken } from './apiClient.js';
import {
  mapBookedSlotsResponse,
  mapBookingConfirmationResponse,
  mapReadingSpacesResponse,
  toConfirmReadingSpaceBookingRequest,
} from './readingSpacesAdapters.js';

const CLIENT_TOKEN_ERROR =
  'A backend Client session is required to confirm a booking. Sign in with a Client account connected to the BookHub API.';

async function request(path, options) {
  try {
    return await apiRequest(path, options);
  } catch (error) {
    if (
      error.status === 403 &&
      error.message === 'This account is not authorized to access this Library Admin feature.'
    ) {
      const clientError = new Error(
        'A Client account is required to confirm a Reading Space booking.'
      );
      clientError.status = error.status;
      clientError.payload = error.payload;
      throw clientError;
    }
    throw error;
  }
}

export const readingSpacesService = {
  async getSpaces(fallbackSpaces = []) {
    const response = await request('/api/reading-spaces', { auth: false });
    return mapReadingSpacesResponse(response, fallbackSpaces);
  },

  async getAvailability(listingId, date) {
    const id = Number(listingId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new Error('The selected seating option has an invalid listing ID.');
    }
    const queryDate = String(date || '').slice(0, 10);
    const response = await request(
      `/api/reading-spaces/listings/${id}/availability?date=${encodeURIComponent(queryDate)}`,
      { auth: false }
    );
    return mapBookedSlotsResponse(response);
  },

  async confirmBooking(booking) {
    if (!hasApiToken()) throw new Error(CLIENT_TOKEN_ERROR);
    const requestBody = toConfirmReadingSpaceBookingRequest(booking);
    const response = await request('/api/reading-spaces/book/confirm-booking', {
      method: 'POST',
      body: requestBody,
    });
    return mapBookingConfirmationResponse(response, booking);
  },
};
