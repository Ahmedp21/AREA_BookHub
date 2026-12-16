import { apiRequest, hasApiToken } from './apiClient.js';
import {
  toChangeClientPasswordRequest,
  toUpdateClientProfileRequest,
} from './clientAdapters.js';
import {
  adaptClientListingsResponse,
  toClientListingStatus,
} from './clientListingsAdapters.js';
import { adaptClientBookingsResponse } from './clientBookingsAdapters.js';

const CLIENT_TOKEN_ERROR =
  'A backend Client session is required. Sign in with a Client account connected to the BookHub API.';

async function clientRequest(path, options) {
  if (!hasApiToken()) throw new Error(CLIENT_TOKEN_ERROR);

  try {
    return await apiRequest(path, options);
  } catch (error) {
    if (
      error.status === 403 &&
      error.message === 'This account is not authorized to access this Library Admin feature.'
    ) {
      const clientError = new Error(
        'This account is not authorized to access Client account features.'
      );
      clientError.status = error.status;
      clientError.payload = error.payload;
      throw clientError;
    }
    throw error;
  }
}

export const clientService = {
  getOverview() {
    return clientRequest('/api/client/overview');
  },

  getProfile() {
    return clientRequest('/api/client/settings/profile');
  },

  updateProfile(updates) {
    return clientRequest('/api/client/settings/profile', {
      method: 'PUT',
      body: toUpdateClientProfileRequest(updates),
    });
  },

  updatePassword(payload) {
    return clientRequest('/api/client/settings/password', {
      method: 'PUT',
      body: toChangeClientPasswordRequest(payload),
    });
  },

  deleteAccount() {
    return clientRequest('/api/client/settings/account', { method: 'DELETE' });
  },

  async getMyListings() {
    const response = await clientRequest('/api/ClientAccount/my-listings');
    return adaptClientListingsResponse(response);
  },

  async getMyBookings() {
    const response = await clientRequest('/api/ClientAccount/my-bookings');
    return adaptClientBookingsResponse(response);
  },

  updateMyListingStatus(listingId, status) {
    const backendStatus = toClientListingStatus(status);
    const id = encodeURIComponent(listingId);
    const query = new URLSearchParams({ status: backendStatus });
    return clientRequest(
      `/api/ClientAccount/my-listings/${id}/status?${query.toString()}`,
      { method: 'PATCH' }
    );
  },

  deleteMyListing(listingId) {
    const id = encodeURIComponent(listingId);
    return clientRequest(`/api/ClientAccount/my-listings/${id}`, {
      method: 'DELETE',
    });
  },
};
