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
