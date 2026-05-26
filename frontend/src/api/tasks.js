import { apiClient } from './client';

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

export const getTranscript = (taskId) =>
  apiClient.get(`/tasks/${taskId}/transcript`);

export const getAudio = (taskId) =>
  apiClient.get(`/tasks/${taskId}/audio`, { responseType: 'blob' });

export const getTranscriptions = (page = 0, size = 20) =>
  apiClient.get(`/user/transcriptions?page=${page}&size=${size}`);

export const deleteTask = (taskId) =>
  apiClient.delete(`/tasks/${taskId}`);
