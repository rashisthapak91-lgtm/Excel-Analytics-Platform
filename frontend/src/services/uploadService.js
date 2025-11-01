import api from './api';

const uploadService = {
  // Upload file
  uploadFile: async (file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);

    const config = {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total
        );
        if (onProgress) {
          onProgress(percentCompleted);
        }
      },
    };

    const response = await api.post('/upload', formData, config);
    return response.data;
  },

  // Get upload history
  getUploadHistory: async (params = {}) => {
    const response = await api.get('/upload/history', { params });
    return response.data;
  },

  // Get upload details
  getUploadDetails: async (uploadId) => {
    const response = await api.get(`/upload/${uploadId}`);
    return response.data;
  },

  // Delete upload
  deleteUpload: async (uploadId) => {
    const response = await api.delete(`/upload/${uploadId}`);
    return response.data;
  },

  // Get user statistics
  getUserStatistics: async () => {
    const response = await api.get('/users/statistics');
    return response.data;
  },
};

export default uploadService;
