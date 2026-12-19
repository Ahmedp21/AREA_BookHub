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
import {
  adaptClientCheckoutResponse,
  adaptClientReceipt,
  adaptClientReceiptsResponse,
  adaptClientRental,
  adaptClientRentalsResponse,
  adaptSoftCopyAccess,
  toClientCheckoutRequest,
  toCompleteCartPaymentRequest,
} from './clientLendingsAdapters.js';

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
    const [response, publicBooks] = await Promise.all([
      clientRequest('/api/ClientAccount/my-listings'),
      apiRequest('/api/books', { auth: false }).catch(() => null),
    ]);
    return adaptClientListingsResponse(response, publicBooks);
  },

  async getMyBookings() {
    const response = await clientRequest('/api/ClientAccount/my-bookings');
    return adaptClientBookingsResponse(response);
  },

  cancelHobbyBooking(bookingId) {
    const id = encodeURIComponent(bookingId);
    return clientRequest(`/api/ClientAccount/hobby-room-bookings/${id}/cancel`, {
      method: 'PATCH',
    });
  },

  async cancelReadingSpaceBooking(bookingId) {
    const id = encodeURIComponent(bookingId);
    try {
      return await clientRequest(
        `/api/ClientAccount/bookings/reading-space/${id}/cancel`,
        {
          method: 'PATCH',
        }
      );
    } catch (error) {
      const fallbackByStatus = {
        400: 'This booking cannot be cancelled.',
        401: 'Your session has expired. Please sign in again.',
        403: 'You are not authorized to cancel this booking.',
        404: 'Booking not found.',
        409: 'This booking can no longer be cancelled due to a schedule conflict.',
      };
      if (error?.status && fallbackByStatus[error.status] && !error.payload?.message) {
        const mapped = new Error(fallbackByStatus[error.status]);
        mapped.status = error.status;
        mapped.payload = error.payload;
        throw mapped;
      }
      throw error;
    }
  },

  async rescheduleReadingSpaceBooking(bookingId, payload) {
    const id = encodeURIComponent(bookingId);
    try {
      return await clientRequest(
        `/api/ClientAccount/bookings/reading-space/${id}/reschedule`,
        {
          method: 'PATCH',
          body: payload,
        }
      );
    } catch (error) {
      const fallbackByStatus = {
        400: 'Please check the rescheduled date, time, and reader count.',
        401: 'Your session has expired. Please sign in again.',
        403: 'You are not authorized to reschedule this booking.',
        404: 'Booking not found.',
        409: 'The selected reading space slot is no longer available.',
      };
      if (error?.status && fallbackByStatus[error.status] && !error.payload?.message) {
        const mapped = new Error(fallbackByStatus[error.status]);
        mapped.status = error.status;
        mapped.payload = error.payload;
        throw mapped;
      }
      throw error;
    }
  },

  updateHobbyBooking(bookingId, payload) {
    const id = encodeURIComponent(bookingId);
    return clientRequest(`/api/ClientAccount/hobby-room-bookings/${id}`, {
      method: 'PUT',
      body: payload,
    });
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

  async getRentals() {
    const response = await clientRequest('/api/client/lendings/rentals');
    return adaptClientRentalsResponse(response);
  },

  async renewRental(rentId, weeks = 1) {
    const id = encodeURIComponent(rentId);
    const normalizedWeeks = Math.max(1, Math.trunc(Number(weeks) || 1));
    const response = await clientRequest(
      `/api/client/lendings/rentals/${id}/renew?weeks=${normalizedWeeks}`,
      { method: 'PUT' }
    );
    return adaptClientRental(response);
  },

  async cancelRental(rentId) {
    const id = encodeURIComponent(rentId);
    const response = await clientRequest(
      `/api/client/lendings/rentals/${id}/cancel`,
      { method: 'PUT' }
    );
    return adaptClientRental(response);
  },

  async getSoftCopyAccess(rentId) {
    const id = encodeURIComponent(rentId);
    const response = await clientRequest(
      `/api/client/lendings/rentals/${id}/soft-copy`
    );
    return adaptSoftCopyAccess(response);
  },

  async getReceipts() {
    const response = await clientRequest('/api/client/lendings/receipts');
    return adaptClientReceiptsResponse(response);
  },

  async cancelLendingOrder(orderId) {
    const id = encodeURIComponent(orderId);
    const response = await clientRequest(
      `/api/client/lendings/orders/${id}/cancel`,
      { method: 'PUT' }
    );
    return adaptClientReceipt(response);
  },

  async completeCartPayment({ cartItems = [], paymentMethod }) {
    const body = toCompleteCartPaymentRequest({ cartItems, paymentMethod });
    try {
      const response = await clientRequest('/api/ClientAccount/cart/complete-payment', {
        method: 'POST',
        body,
      });
      const data = response?.data ?? response ?? {};
      return {
        message: response?.message || 'Checkout completed successfully.',
        orderId: data.orderId ?? null,
        rentIds: Array.isArray(data.rentIds) ? data.rentIds : [],
        paymentMethod: data.paymentMethod || body.paymentMethod,
        totalItems: Number(data.totalItems ?? 0),
        totalPrice: Number(data.totalPrice ?? 0),
      };
    } catch (error) {
      const rawMessage = String(error?.message || '').trim();
      const idMatch = /(?:listed book(?: with id)?|rental item)\s+#?(\d+)/i.exec(rawMessage);
      let friendly = rawMessage;
      if (idMatch) {
        const matchedItem = (Array.isArray(cartItems) ? cartItems : []).find(
          (item) => String(item?.listingId) === idMatch[1]
        );
        if (matchedItem?.title && !rawMessage.includes(matchedItem.title)) {
          friendly = `${matchedItem.title}: ${rawMessage}`;
        }
      }
      if (error?.status === 401) {
        friendly = 'Your session has expired. Please sign in again to complete payment.';
      } else if (error?.status === 403) {
        friendly = 'Only Client accounts can complete cart payment.';
      } else if (error?.status === 404 && !friendly) {
        friendly = 'One of the selected book listings is no longer available.';
      } else if (error?.status === 409 && !friendly) {
        friendly = 'One of the selected items is unavailable or out of stock.';
      } else if (!friendly) {
        friendly = 'Unable to complete payment. Please check your cart and try again.';
      }
      const wrapped = new Error(friendly);
      wrapped.status = error?.status;
      wrapped.payload = error?.payload;
      throw wrapped;
    }
  },

  async checkout(payload) {
    const body = toClientCheckoutRequest(payload);
    try {
      const response = await clientRequest('/api/client/lendings/checkout', {
        method: 'POST',
        body,
      });
      return adaptClientCheckoutResponse(response);
    } catch (error) {
      if (error?.status === 404 || error?.status === 405) {
        const missingError = new Error(
          'Payment & Transaction checkout endpoint (POST /api/client/lendings/checkout) is not available on the server yet. Database Order, Rent, and Transaction could not be recorded.'
        );
        missingError.status = error.status;
        throw missingError;
      }
      throw error;
    }
  },
};
