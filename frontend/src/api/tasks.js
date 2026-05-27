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

export const shareTask = (taskId) =>
  apiClient.post(`/tasks/${taskId}/share`);

export const revokeShare = (taskId) =>
  apiClient.delete(`/tasks/${taskId}/share`);

export const getSharedTask = (shareToken) =>
  apiClient.get(`/tasks/shared/${shareToken}`);

export const renameTask = (taskId, displayName) =>
  apiClient.patch(`/tasks/${taskId}/rename`, { displayName });

export const saveTranscript = (taskId, data) =>
  apiClient.put(`/tasks/${taskId}/transcript`, {
    speakers: data.speakers,
    paragraphs: data.paragraphs,
    actionName: data._actionName || 'Save',
  });

export const getTranscriptHistory = (taskId) =>
  apiClient.get(`/tasks/${taskId}/history`);

export const getTranscriptVersion = (taskId, versionIndex) =>
  apiClient.get(`/tasks/${taskId}/history/${versionIndex}`);