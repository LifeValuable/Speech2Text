import { apiClient } from './client';

// Initiate Prodamus checkout. Backend generates signed payment URL and returns { redirectUrl }.
export const createCheckout = (plan) =>
  apiClient.post('/billing/create-checkout', { plan });

// Cancel the current active Prodamus subscription. Backend calls Prodamus setActivity API.
export const cancelSubscription = () =>
  apiClient.post('/billing/cancel-subscription');

// Get a direct Prodamus subscription management URL (for the user to view receipts, update card, etc.)
export const getManageUrl = () =>
  apiClient.get('/billing/manage-url');
