import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to all requests
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('lexsimplify_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      localStorage.removeItem('lexsimplify_token');
      localStorage.removeItem('lexsimplify_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth
export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post('/api/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/api/auth/login', data),
};

// Documents
export const documentsApi = {
  upload: (formData: FormData) =>
    api.post('/api/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: (page = 1, limit = 10) =>
    api.get(`/api/documents?page=${page}&limit=${limit}`),
  get: (id: number) =>
    api.get(`/api/documents/${id}`),
  delete: (id: number) => api.delete(`/api/documents/${id}`),
  reanalyze: (id: number) => api.post(`/api/documents/${id}/reanalyze`),
  export: (id: number) => api.get(`/api/documents/${id}/export`, { responseType: 'blob' }),
};

// Chat
export const chatApi = {
  send: (documentId: number, message: string) =>
    api.post(`/api/documents/${documentId}/chat`, { message }),
};
// User
export const userApi = {
  updateProfile: (data: { name: string }) =>
    api.patch('/api/user/profile', data),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.post('/api/user/change-password', data),
  savePreferences: (data: { email_on_complete?: boolean; weekly_summary?: boolean }) =>
    api.post('/api/user/notifications', data),
  clearAllDocuments: () => api.delete('/api/user/documents/all'),
  deleteAccount: () => api.delete('/api/user/account'),
};
