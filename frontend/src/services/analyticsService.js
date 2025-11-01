import api from './api';

const analyticsService = {
  // Generate chart
  generateChart: async (chartData) => {
    const response = await api.post('/analytics/generate', chartData);
    return response.data;
  },

  // Get user analyses
  getUserAnalyses: async (params = {}) => {
    const response = await api.get('/analytics/user', { params });
    return response.data;
  },

  // Get analysis details
  getAnalysisDetails: async (analysisId) => {
    const response = await api.get(`/analytics/${analysisId}`);
    return response.data;
  },

  // Update analysis
  updateAnalysis: async (analysisId, data) => {
    const response = await api.put(`/analytics/${analysisId}`, data);
    return response.data;
  },

  // Delete analysis
  deleteAnalysis: async (analysisId) => {
    const response = await api.delete(`/analytics/${analysisId}`);
    return response.data;
  },

  // Export chart
  exportChart: async (analysisId, format, dataUrl) => {
    const response = await api.post(`/analytics/${analysisId}/export`, {
      format,
      dataUrl,
    });
    return response.data;
  },
};

export default analyticsService;
