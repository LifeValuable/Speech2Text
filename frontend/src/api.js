import axios from 'axios';

const apiClient = axios.create({
  baseURL: '/api',
});

export const uploadFile = (formData) =>
  apiClient.post('/tasks', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const getTaskStatus = (taskId) =>
  apiClient.get(`/tasks/${taskId}`);