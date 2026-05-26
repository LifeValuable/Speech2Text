import { apiClient } from './client';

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
