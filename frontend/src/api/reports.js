import { apiClient } from './client';

export const submitBugReport = (formData) =>
  apiClient.post('/reports', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export const submitReview = (body) =>
  apiClient.post('/reviews', { body });

export const getApprovedReviews = (page = 0, size = 20) =>
  apiClient.get(`/reviews/approved?page=${page}&size=${size}`);

export const getRandomReviews = (limit = 3) =>
  apiClient.get(`/reviews/random?limit=${limit}`);

// Admin
export const getAdminReports = (page = 0, size = 20, status = '') =>
  apiClient.get(`/admin/reports?page=${page}&size=${size}&status=${encodeURIComponent(status)}`);

export const updateReportStatus = (reportId, status) =>
  apiClient.patch(`/admin/reports/${reportId}/status`, { status });

export const getReportScreenshotUrl = (reportId) =>
  `/api/admin/reports/${reportId}/screenshot`;

export const getAdminReviews = (page = 0, size = 20, status = '') =>
  apiClient.get(`/reviews/admin?page=${page}&size=${size}&status=${encodeURIComponent(status)}`);

export const updateReviewStatus = (reviewId, status) =>
  apiClient.patch(`/reviews/admin/${reviewId}/status`, { status });

export const deleteReview = (reviewId) =>
  apiClient.delete(`/reviews/admin/${reviewId}`);
