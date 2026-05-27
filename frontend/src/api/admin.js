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

export const setUserBlocked = (userId, blocked) =>
  apiClient.put(`/admin/users/${userId}/blocked`, { blocked });

export const overrideUserLimit = (userId, monthlyLimitOverride) =>
  apiClient.put(`/admin/users/${userId}/limit`, { monthlyLimitOverride });

export const deleteAdminUser = (userId) =>
  apiClient.delete(`/admin/users/${userId}`);

export const getAdminTasks = (page = 0, size = 20, status = '') =>
  apiClient.get(`/admin/tasks?page=${page}&size=${size}&status=${encodeURIComponent(status)}`);

export const retryAdminTask = (taskId) =>
  apiClient.post(`/admin/tasks/${taskId}/retry`);

export const cancelAdminTask = (taskId) =>
  apiClient.post(`/admin/tasks/${taskId}/cancel`);

export const getAdminDailyStats = (days = 30) =>
  apiClient.get(`/admin/metrics/daily?days=${days}`);

export const getAdminTopUsers = (limit = 10) =>
  apiClient.get(`/admin/metrics/top-users?limit=${limit}`);

export const getAdminNearLimit = () =>
  apiClient.get('/admin/metrics/near-limit');

export const getAdminConfig = () =>
  apiClient.get('/admin/config');

export const updateAdminConfig = (config) =>
  apiClient.put('/admin/config', config);

export const getAdminPlans = () =>
  apiClient.get('/admin/plans');

export const updateAdminPlan = (planId, data) =>
  apiClient.put(`/admin/plans/${planId}`, data);

// Deleted / soft-deleted accounts
export const getDeletedUsers = (page = 0, size = 20, search = '') =>
  apiClient.get(`/admin/deleted-users?page=${page}&size=${size}&search=${encodeURIComponent(search)}`);

export const restoreDeletedUser = (email) =>
  apiClient.post('/admin/deleted-users/restore', { email });

export const permanentlyBanEmail = (email, reason = '') =>
  apiClient.post('/admin/deleted-users/ban', { email, reason });

export const removeEmailBan = (email) =>
  apiClient.delete(`/admin/deleted-users/ban/${encodeURIComponent(email)}`);
