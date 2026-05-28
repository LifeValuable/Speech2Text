import { test, expect } from '@playwright/test';
import { injectAuth, mockDashboardRoutes, MOCK_TOKENS } from './helpers.js';

// Login page: Input component renders label+input in sibling divs, no htmlFor association
const emailInput = (page) => page.locator('input[type="email"]');
const passwordInput = (page) => page.locator('input[type="password"]').first();

test.describe('Login page', () => {
  test('renders email and password fields', async ({ page }) => {
    await page.goto('/login');
    await expect(emailInput(page)).toBeVisible();
    await expect(passwordInput(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  });

  test('shows error on invalid credentials', async ({ page }) => {
    await page.route('**/api/auth/login', (route) =>
      route.fulfill({ status: 401, json: { error: 'Invalid email or password.' } })
    );

    await page.goto('/login');
    await emailInput(page).fill('wrong@example.com');
    await passwordInput(page).fill('wrongpass');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByText(/invalid email or password/i)).toBeVisible();
  });

  test('shows email-not-verified error', async ({ page }) => {
    await page.route('**/api/auth/login', (route) =>
      route.fulfill({ status: 401, json: { error: 'Email not verified' } })
    );

    await page.goto('/login');
    await emailInput(page).fill('unverified@example.com');
    await passwordInput(page).fill('pass');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByText(/verify your email/i)).toBeVisible();
  });

  test('redirects to dashboard on successful login', async ({ page }) => {
    await page.route('**/api/auth/login', (route) =>
      route.fulfill({ json: MOCK_TOKENS })
    );
    await mockDashboardRoutes(page);

    await page.goto('/login');
    await emailInput(page).fill('test@example.com');
    await passwordInput(page).fill('password123');
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 8000 });
  });

  test('has link to register page', async ({ page }) => {
    await page.goto('/login');
    // Login.jsx text: "Create one"
    await expect(page.getByRole('link', { name: 'Create one' })).toBeVisible();
  });

  test('has link to forgot password', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('link', { name: /forgot password/i })).toBeVisible();
  });
});

test.describe('Register page', () => {
  test('renders registration form', async ({ page }) => {
    await page.goto('/register');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create account' })).toBeVisible();
  });

  test('shows check-email screen after successful registration', async ({ page }) => {
    await page.route('**/api/auth/register', (route) =>
      route.fulfill({ status: 200, json: {} })
    );

    await page.goto('/register');
    await page.locator('input[type="email"]').fill('new@example.com');
    await page.locator('input[type="password"]').first().fill('Password123!');
    await page.getByRole('button', { name: 'Create account' }).click();

    // Register.jsx shows "Check your email" heading on success
    await expect(page.getByText('Check your email')).toBeVisible({ timeout: 5000 });
  });
});

test.describe('Protected route redirect', () => {
  test('redirects unauthenticated user from /dashboard to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('authenticated user stays on /dashboard', async ({ page }) => {
    await injectAuth(page);
    await mockDashboardRoutes(page);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/dashboard/);
  });
});
