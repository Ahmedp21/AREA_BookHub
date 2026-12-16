import { apiRequest, hasApiToken } from './apiClient.js';
import {
  adaptSystemAdminProfileResponse,
  toChangeSystemAdminPasswordRequest,
  toUpdateSystemAdminProfileRequest,
} from './systemAdminProfileAdapters.js';

const PROFILE_TOKEN_ERROR =
  'A backend System Admin session is required. Sign in again to manage your profile.';

async function profileRequest(path, options) {
  if (!hasApiToken()) throw new Error(PROFILE_TOKEN_ERROR);

  try {
    return await apiRequest(path, options);
  } catch (error) {
    if (
      error?.status === 403 &&
      error.message ===
        'This account is not authorized to access this Library Admin feature.'
    ) {
      const profileError = new Error(
        'This account is not authorized to access System Admin profile features.'
      );
      profileError.status = error.status;
      profileError.payload = error.payload;
      throw profileError;
    }
    throw error;
  }
}

export const systemAdminProfileService = {
  async getProfile() {
    const response = await profileRequest('/api/system-admin/profile');
    return adaptSystemAdminProfileResponse(response);
  },

  async updateProfile(updates) {
    const response = await profileRequest('/api/system-admin/profile', {
      method: 'PUT',
      body: toUpdateSystemAdminProfileRequest(updates),
    });
    return adaptSystemAdminProfileResponse(response);
  },

  changePassword(payload) {
    return profileRequest('/api/system-admin/profile/password', {
      method: 'PUT',
      body: toChangeSystemAdminPasswordRequest(payload),
    });
  },
};
