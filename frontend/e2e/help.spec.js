import { test, expect } from '@playwright/test';

test.describe('Help page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/help');
  });

  test('renders main heading', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /как пользоваться|transcriber pro/i }).first()).toBeVisible();
  });

  test('sidebar navigation shows key sections', async ({ page }) => {
    // NAV_ITEMS labels in Russian
    await expect(page.getByText('Загрузка и обработка').first()).toBeVisible();
    await expect(page.getByText('Редактирование слов').first()).toBeVisible();
    await expect(page.getByText('Экспорт и публикация').first()).toBeVisible();
    await expect(page.getByText('Панель управления').first()).toBeVisible();
    await expect(page.getByText('Настройки аккаунта').first()).toBeVisible();
  });

  test('first section (Upload & Processing) is visible on page load', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Загрузка и обработка' })).toBeVisible();
  });

  test('clicking nav item scrolls to that section', async ({ page }) => {
    // Click the "Экспорт и публикация" nav button
    await page.getByRole('button', { name: 'Экспорт и публикация' }).click();
    await expect(page.getByRole('heading', { name: 'Экспорт и публикация' })).toBeInViewport({ timeout: 2000 });
  });

  test('dashboard section exists', async ({ page }) => {
    await page.getByRole('button', { name: 'Панель управления' }).click();
    await expect(page.getByRole('heading', { name: 'Панель управления' })).toBeInViewport({ timeout: 2000 });
  });

  test('account settings section exists', async ({ page }) => {
    await page.getByRole('button', { name: 'Настройки аккаунта' }).click();
    await expect(page.getByRole('heading', { name: 'Настройки аккаунта' })).toBeInViewport({ timeout: 2000 });
  });

  test('keyboard shortcuts section is present', async ({ page }) => {
    await expect(page.getByText('Горячие клавиши').first()).toBeVisible();
  });

  test('main content area renders', async ({ page }) => {
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Загрузка и обработка' })).toBeVisible();
  });
});
