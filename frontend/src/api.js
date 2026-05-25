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
