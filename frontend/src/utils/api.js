import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  changePassword: (data) => api.put('/auth/change-password', data),
};

export const usersApi = {
  list: () => api.get('/users'),
  get: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  deactivate: (id) => api.delete(`/users/${id}`),
};

export const jobsApi = {
  list: (params) => api.get('/jobs', { params }),
  available: () => api.get('/jobs/available'),
  myJobs: () => api.get('/jobs/my'),
  get: (id) => api.get(`/jobs/${id}`),
  create: (data) => api.post('/jobs', data),
  update: (id, data) => api.put(`/jobs/${id}`, data),
  delete: (id) => api.delete(`/jobs/${id}`),
  claim: (id) => api.post(`/jobs/${id}/claim`),
  unclaim: (id) => api.post(`/jobs/${id}/unclaim`),
};

export const timesheetsApi = {
  list: (params) => api.get('/timesheets', { params }),
  stats: (params) => api.get('/timesheets/stats', { params }),
  get: (id) => api.get(`/timesheets/${id}`),
  create: (data) => api.post('/timesheets', data),
  update: (id, data) => api.put(`/timesheets/${id}`, data),
  delete: (id) => api.delete(`/timesheets/${id}`),
  submit: (id) => api.post(`/timesheets/${id}/submit`),
  approve: (id) => api.post(`/timesheets/${id}/approve`),
  reject: (id, reason) => api.post(`/timesheets/${id}/reject`, { reason }),
};

export default api;
