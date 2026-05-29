/**
 * Smoke tests against the running Docker deployment (http://localhost).
 * Run with: npx playwright test e2e/smoke.spec.js --base-url http://localhost
 */
import { test, expect } from '@playwright/test';

test.describe('Production smoke tests', () => {
  test('home page loads', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/transcriber/i);
    await expect(page.getByRole('heading').first()).toBeVisible();
  });

  test('login page renders form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Войти' })).toBeVisible();
  });

  test('register page renders form', async ({ page }) => {
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /создать аккаунт/i })).toBeVisible();
    await expect(page.locator('input[type="email"]')).toBeVisible();
  });

  test('help page renders', async ({ page }) => {
    await page.goto('/help');
    await expect(page.getByRole('heading', { name: /как пользоваться/i })).toBeVisible();
    await expect(page.getByText('Загрузка и обработка').first()).toBeVisible();
  });

  test('unauthenticated /dashboard redirects to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('backend API is reachable (returns 401 not 502)', async ({ page, baseURL }) => {
    // Retry up to 30 s — Spring Boot can take ~18 s to start after "docker compose up -d"
    await expect(async () => {
      const res = await page.request.get(`${baseURL}/api/user/profile`);
      expect(
        res.status(),
        `Got ${res.status()} — backend not ready yet (or "docker compose up -d" not running)`
      ).toBe(401);
    }).toPass({ timeout: 30_000 });
  });

  test('register → shows validation error on weak password', async ({ page }) => {
    await page.goto('/register');
    await page.locator('input[type="email"]').fill('test@example.com');
    await page.locator('input[type="password"]').first().fill('123');
    // Register.jsx requires both terms checkboxes to be checked before submitting
    await page.locator('input[type="checkbox"]').nth(0).check();
    await page.locator('input[type="checkbox"]').nth(1).check();
    await page.getByRole('button', { name: 'Создать аккаунт' }).click();
    // Either a client-side error or a server-side error message
    await expect(page.getByText(/пароль|ошибка|символов/i).first()).toBeVisible({ timeout: 5000 });
  });

  test('forgot password page renders', async ({ page }) => {
    await page.goto('/forgot-password');
    await expect(page.locator('input[type="email"]')).toBeVisible();
  });

  test('404 page renders for unknown routes', async ({ page }) => {
    await page.goto('/this-page-does-not-exist-xyz');
    // Should show a 404 / not found page (not a blank screen)
    await expect(page.getByText(/404|страница.*не существует|не существует/i).first()).toBeVisible({ timeout: 5000 });
  });
});
