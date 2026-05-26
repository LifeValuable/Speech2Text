import { apiClient } from './client';

export const createCheckout = (plan) =>
  apiClient.post('/billing/create-checkout', { plan });
