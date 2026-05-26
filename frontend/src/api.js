import axios from 'axios';

const apiClient = axios.create({ baseURL: '/api' });

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (res) => res,
  async (err) => {
    const originalRequest = err.config;
    const status = err.response?.status;

    if (status === 401 && !originalRequest._retry && !originalRequest.url?.startsWith('/auth/')) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          })
          .catch((e) => Promise.reject(e));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const storedRefreshToken = localStorage.getItem('refreshToken');
      if (!storedRefreshToken) {
        isRefreshing = false;
        localStorage.removeItem('accessToken');
        window.location.href = '/login';
        return Promise.reject(err);
      }

      try {
        const { data } = await axios.post('/api/auth/refresh', { refreshToken: storedRefreshToken });
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        processQueue(null, data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(err);
  }
);

export const login = (email, password) =>
  apiClient.post('/auth/login', { email, password });

export const register = (email, password) =>
  apiClient.post('/auth/register', { email, password });

// Anonymous: upload and poll
export const uploadFile = (formData, config = {}) =>
  apiClient.post('/tasks/public', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    ...config,
  });

export const uploadFileAuth = (formData, config = {}) =>
  apiClient.post('/tasks', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    ...config,
  });

export const getTaskStatus = (taskId) =>
  apiClient.get(`/tasks/public/${taskId}`);

export const getTaskStatusAuth = (taskId) =>
  apiClient.get(`/tasks/${taskId}`);

// Requires auth
export const getTranscript = (taskId) =>
  apiClient.get(`/tasks/${taskId}/transcript`);

export const getAudio = (taskId) =>
  apiClient.get(`/tasks/${taskId}/audio`, { responseType: 'blob' });

// Dashboard
export const getTranscriptions = (page = 0, size = 20) =>
  apiClient.get(`/user/transcriptions?page=${page}&size=${size}`);

export const getProfile = () =>
  apiClient.get('/user/profile');

export const deleteTask = (taskId) =>
  apiClient.delete(`/tasks/${taskId}`);

/* ─── Auth: password & verification ─────────────────── */
export const forgotPassword = (email) =>
  apiClient.post('/auth/forgot-password', { email });

export const resetPassword = (token, newPassword) =>
  apiClient.post('/auth/reset-password', { token, newPassword });

export const verifyEmail = (token) =>
  apiClient.get(`/auth/verify-email?token=${encodeURIComponent(token)}`);

export const resendVerification = (email) =>
  apiClient.post('/auth/resend-verification', { email });

export const logoutAll = () =>
  apiClient.post('/auth/logout-all');

export const googleAuthUrl = '/api/auth/oauth2/google';

/* ─── User account ──────────────────────────────────── */
export const updateProfile = (name) =>
  apiClient.put('/user/profile', { name });

export const changePassword = (currentPassword, newPassword) =>
  apiClient.post('/user/change-password', { currentPassword, newPassword });

export const getSubscription = () =>
  apiClient.get('/user/subscription');

export const deleteAccount = () =>
  apiClient.delete('/user/me');

/* ─── Billing ───────────────────────────────────────── */
export const createCheckout = (plan) =>
  apiClient.post('/billing/create-checkout', { plan });

/* ─── Admin ─────────────────────────────────────────── */
export const getAdminMetrics = () =>
  apiClient.get('/admin/metrics');

export const getAdminUsers = (page = 0, size = 20, search = '') =>
  apiClient.get(`/admin/users?page=${page}&size=${size}&search=${encodeURIComponent(search)}`);

export const getAdminUserDetail = (userId) =>
  apiClient.get(`/admin/users/${userId}`);

export const updateUserRole = (userId, role) =>
  apiClient.put(`/admin/users/${userId}/role`, { role });

export const updateUserPlan = (userId, plan) =>
  apiClient.put(`/admin/users/${userId}/plan`, { plan });

export const deleteAdminUser = (userId) =>
  apiClient.delete(`/admin/users/${userId}`);

export const getAdminTasks = (page = 0, size = 20, status = '') =>
  apiClient.get(`/admin/tasks?page=${page}&size=${size}&status=${encodeURIComponent(status)}`);

export const getAdminDailyStats = (days = 30) =>
  apiClient.get(`/admin/metrics/daily?days=${days}`);

export const getAdminTopUsers = (limit = 10) =>
  apiClient.get(`/admin/metrics/top-users?limit=${limit}`);

export const getAdminNearLimit = () =>
  apiClient.get('/admin/metrics/near-limit');
