import { apiRequest, hasApiToken } from './apiClient.js';
import {
  adaptSystemAdminAdminsResponse,
  adaptSystemAdminClientResponse,
  adaptSystemAdminClientsResponse,
} from './systemAdminDirectoryAdapters.js';

const DIRECTORY_TOKEN_ERROR =
  'A backend System Admin session is required. Sign in again to manage directories.';

async function directoryRequest(path, options) {
  if (!hasApiToken()) throw new Error(DIRECTORY_TOKEN_ERROR);

  try {
    return await apiRequest(path, options);
  } catch (error) {
    if (
      error?.status === 403 &&
      error.message ===
        'This account is not authorized to access this Library Admin feature.'
    ) {
      const directoryError = new Error(
        'This account is not authorized to access System Admin directories.'
      );
      directoryError.status = error.status;
      directoryError.payload = error.payload;
      throw directoryError;
    }
    throw error;
  }
}

function encodeId(id) {
  if (!id) throw new Error('The directory record is missing its ID.');
  return encodeURIComponent(String(id));
}

export const systemAdminDirectoryService = {
  async getClients() {
    const response = await directoryRequest('/api/system-admin/clients');
    return adaptSystemAdminClientsResponse(response);
  },

  toggleClientStatus(clientId) {
    const id = encodeId(clientId);
    return directoryRequest(
      `/api/system-admin/clients/${id}/toggle-status`,
      { method: 'PUT' }
    ).then(adaptSystemAdminClientResponse);
  },

  deleteClient(clientId) {
    const id = encodeId(clientId);
    return directoryRequest(`/api/system-admin/clients/${id}`, {
      method: 'DELETE',
    });
  },

  async getLibraryAdmins() {
    const response = await directoryRequest(
      '/api/system-admin/clients/library-admins'
    );
    return adaptSystemAdminAdminsResponse(response, 'library');
  },

  async getHobbyHubAdmins() {
    const response = await directoryRequest(
      '/api/system-admin/clients/hobby-hub-admins'
    );
    return adaptSystemAdminAdminsResponse(response, 'hobby');
  },

  async getReadingSpaceAdmins() {
    const response = await directoryRequest(
      '/api/system-admin/clients/reading-space-admins'
    );
    return adaptSystemAdminAdminsResponse(response, 'reading');
  },

  updateAdminStatus(adminId, status) {
    const id = encodeId(adminId);
    const query = new URLSearchParams({ status });
    return directoryRequest(
      `/api/system-admin/clients/admins/${id}/status?${query.toString()}`,
      { method: 'PATCH' }
    );
  },
};
