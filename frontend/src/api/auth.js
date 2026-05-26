import { apiClient } from './client';

export const login = (email, password) =>
  apiClient.post('/auth/login', { email, password });

export const register = (email, password) =>
  apiClient.post('/auth/register', { email, password });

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
