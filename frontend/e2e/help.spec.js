import { test, expect } from '@playwright/test';

test.describe('Help page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/help');
  });

  test('renders main heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /how to use|transcriber pro/i }).first()).toBeVisible();
  });

  test('sidebar navigation shows key sections', async ({ page }) => {
    // NAV_ITEMS labels: 'Upload & Processing', 'Editing Words', 'Managing Speakers', 'Export & Share'
    await expect(page.getByText('Upload & Processing').first()).toBeVisible();
    await expect(page.getByText('Editing Words').first()).toBeVisible();
    await expect(page.getByText('Export & Share').first()).toBeVisible();
    await expect(page.getByText('Dashboard').first()).toBeVisible();
    await expect(page.getByText('Account Settings').first()).toBeVisible();
  });

  test('first section (Upload & Processing) is visible on page load', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Upload & Processing' })).toBeVisible();
  });

  test('clicking nav item scrolls to that section', async ({ page }) => {
    // Click the "Export & Share" nav button
    await page.getByRole('button', { name: 'Export & Share' }).click();
    await expect(page.getByRole('heading', { name: 'Export & Share' })).toBeInViewport({ timeout: 2000 });
  });

  test('dashboard section exists', async ({ page }) => {
    await page.getByRole('button', { name: 'Dashboard' }).click();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeInViewport({ timeout: 2000 });
  });

  test('account settings section exists', async ({ page }) => {
    await page.getByRole('button', { name: 'Account Settings' }).click();
    await expect(page.getByRole('heading', { name: 'Account Settings' })).toBeInViewport({ timeout: 2000 });
  });

  test('keyboard shortcuts section is present', async ({ page }) => {
    await expect(page.getByText('Keyboard Shortcuts').first()).toBeVisible();
  });

  test('main content area renders', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Upload & Processing' })).toBeVisible();
  });
});
