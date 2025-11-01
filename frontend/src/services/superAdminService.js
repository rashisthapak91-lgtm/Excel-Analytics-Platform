import api from './api';

const superAdminService = {
  // Get Super Admin dashboard data
  getDashboard: async () => {
    const response = await api.get('/super-admin/dashboard');
    return response.data;
  },

  // Get all users with enhanced filtering and sorting
  getUsers: async (params = {}) => {
    const response = await api.get('/super-admin/users', { params });
    return response.data;
  },

  // Get complete user details with all data
  getUserComplete: async (userId) => {
    const response = await api.get(`/super-admin/users/${userId}/complete`);
    return response.data;
  },

  // Get all files uploaded by a specific user
  getUserFiles: async (userId, params = {}) => {
    const response = await api.get(`/super-admin/users/${userId}/files`, { params });
    return response.data;
  },

  // Reset user password
  resetUserPassword: async (userId, newPassword) => {
    const response = await api.post(`/super-admin/users/${userId}/reset-password`, {
      newPassword
    });
    return response.data;
  },

  // Update user role
  updateUserRole: async (userId, role) => {
    const response = await api.put(`/super-admin/users/${userId}/role`, { role });
    return response.data;
  },

  // Perform bulk actions on users
  bulkUserActions: async (action, userIds) => {
    const response = await api.post('/super-admin/users/bulk-actions', {
      action,
      userIds
    });
    return response.data;
  },

  // Get platform analytics overview
  getAnalyticsOverview: async () => {
    const response = await api.get('/super-admin/analytics/overview');
    return response.data;
  },

  // Export user data
  exportUserData: async (userId, format = 'json') => {
    const response = await api.post('/super-admin/export/user-data', {
      userId,
      format
    }, {
      responseType: 'blob'
    });
    return response;
  },

  // Export platform report
  exportPlatformReport: async (startDate = null, endDate = null) => {
    const response = await api.post('/super-admin/export/platform-report', {
      startDate,
      endDate
    }, {
      responseType: 'blob'
    });
    return response;
  },

  // Get system health metrics
  getSystemHealth: async () => {
    const response = await api.get('/super-admin/system/health');
    return response.data;
  },

  // Register Super Admin
  registerSuperAdmin: async (userData) => {
    const response = await api.post('/auth/super-admin-register', userData);
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return response.data;
  }
};

export default superAdminService;
