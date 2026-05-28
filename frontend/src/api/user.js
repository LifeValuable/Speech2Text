import { apiClient } from './client';

export const getProfile = () =>
  apiClient.get('/user/profile');

export const updateProfile = (name) =>
  apiClient.put('/user/profile', { name });

export const changePassword = (currentPassword, newPassword) =>
  apiClient.post('/user/change-password', { currentPassword, newPassword });

export const getSubscription = () =>
  apiClient.get('/user/subscription');

export const deleteAccount = () =>
  apiClient.delete('/user/me');

export const requestEmailChange = (email) =>
  apiClient.post('/user/change-email', { email });

export const confirmEmailChange = (token) =>
  apiClient.post('/user/confirm-email-change', { token });

export const getNotificationPreferences = () =>
  apiClient.get('/user/notifications');

export const updateNotificationPreferences = (emailNotificationsEnabled) =>
  apiClient.put('/user/notifications', { emailNotificationsEnabled });

export const exportUserData = () =>
  apiClient.get('/user/export', { responseType: 'blob' });

export const getUserQuota = () =>
  apiClient.get('/user/quota');

export const getGlossary = () =>
  apiClient.get('/user/glossary');

export const saveGlossary = (data) =>
  apiClient.put('/user/glossary', data);

export const getSessions = () =>
  apiClient.get('/user/sessions');

export const revokeSession = (sessionId) =>
  apiClient.delete(`/user/sessions/${sessionId}`);

export const revokeAllSessions = () =>
  apiClient.delete('/user/sessions');
