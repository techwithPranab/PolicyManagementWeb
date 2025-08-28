import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  verifyToken: () => api.get('/auth/verify'),
};

// Policy API
export const policyAPI = {
  getPolicies: (params) => api.get('/policies', { params }),
  getPolicyById: (id) => api.get(`/policies/${id}`),
  createPolicy: (policyData) => api.post('/policies', policyData),
  updatePolicy: (id, policyData) => api.put(`/policies/${id}`, policyData),
};

// Premium API
export const premiumAPI = {
  payPremium: (paymentData) => api.post('/premium/pay', paymentData),
  getPremiumHistory: (policyId) => api.get(`/premium/history/${policyId}`),
  getUpcomingPremiums: () => api.get('/premium/upcoming'),
};

// Claims API
export const claimsAPI = {
  getClaims: (params) => api.get('/claims', { params }),
  getClaimById: (id) => api.get(`/claims/${id}`),
  submitClaim: (claimData) => api.post('/claims', claimData),
  updateClaim: (id, updates) => api.put(`/claims/${id}`, updates),
};

// Service Requests API
export const serviceAPI = {
  getServiceRequests: (params) => api.get('/service-request', { params }),
  submitServiceRequest: (requestData) => api.post('/service-request', requestData),
  updateServiceRequest: (id, updates) => api.put(`/service-request/${id}`, updates),
};

// Notifications API
export const notificationsAPI = {
  getNotifications: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

// Dashboard API
export const dashboardAPI = {
  getDashboardData: () => api.get('/dashboard'),
  getAnalytics: (params) => api.get('/dashboard/analytics', { params }),
};

// File upload API
export const fileAPI = {
  uploadDocument: (formData, onUploadProgress) => 
    api.post('/files/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress,
    }),
  downloadDocument: (fileId) => 
    api.get(`/files/download/${fileId}`, {
      responseType: 'blob',
    }),
};

// Utility functions
export const formatError = (error) => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.response?.data?.errors) {
    return error.response.data.errors.map(err => err.msg).join(', ');
  }
  if (error.message) {
    return error.message;
  }
  return 'An unexpected error occurred';
};

export const isNetworkError = (error) => {
  return !error.response && error.code === 'NETWORK_ERROR';
};

// Named export for components that import { api }
export { api };

export default api;
