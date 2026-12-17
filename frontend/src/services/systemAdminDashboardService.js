import { apiRequest, hasApiToken } from './apiClient.js';
import { adaptSystemAdminDashboardResponse } from './systemAdminDashboardAdapters.js';

const DASHBOARD_TOKEN_ERROR =
  'A backend System Admin session is required. Sign in again to view the platform dashboard.';

export const systemAdminDashboardService = {
  async getDashboard() {
    if (!hasApiToken()) throw new Error(DASHBOARD_TOKEN_ERROR);

    try {
      const response = await apiRequest('/api/system-admin/clients/dashboard');
      return adaptSystemAdminDashboardResponse(response);
    } catch (error) {
      if (
        error?.status === 403 &&
        error.message ===
          'This account is not authorized to access this Library Admin feature.'
      ) {
        const dashboardError = new Error(
          'This account is not authorized to access the System Admin dashboard.'
        );
        dashboardError.status = error.status;
        dashboardError.payload = error.payload;
        throw dashboardError;
      }
      throw error;
    }
  },
};
