import { test, expect } from '@playwright/test';
import { injectAuth, mockDashboardRoutes, MOCK_TASK, mockEditorRoutes } from './helpers.js';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuth(page);
    await mockDashboardRoutes(page);
  });

  test('shows task cards', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page.getByText('My Interview')).toBeVisible({ timeout: 8000 });
  });

  test('shows "Done" status badge on completed task', async ({ page }) => {
    await page.goto('/dashboard');
    // TaskCard.statusVariant: COMPLETED → label 'Done'
    await expect(page.getByText('Done').first()).toBeVisible({ timeout: 8000 });
  });

  test('shows upload prompt when no tasks', async ({ page }) => {
    await page.route('**/api/user/transcriptions**', (route) =>
      route.fulfill({ json: { content: [], totalPages: 0, totalElements: 0 } })
    );
    await page.goto('/dashboard');
    // Empty state shows something about uploading
    await expect(page.getByText(/upload|drag|transcription/i).first()).toBeVisible({ timeout: 8000 });
  });

  test('client-side search filters task names', async ({ page }) => {
    const tasks = [
      { ...MOCK_TASK, id: 'task-1', displayName: 'Alpha Recording' },
      { ...MOCK_TASK, id: 'task-2', displayName: 'Beta Session' },
    ];
    await page.route('**/api/user/transcriptions**', (route) =>
      route.fulfill({ json: { content: tasks, totalPages: 1, totalElements: 2 } })
    );

    await page.goto('/dashboard');
    await expect(page.getByText('Alpha Recording')).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('Beta Session')).toBeVisible();

    // Dashboard.jsx: <Input placeholder="Search by filename" ... />
    const searchInput = page.getByPlaceholder('Search by filename');
    await searchInput.fill('Alpha');

    await expect(page.getByText('Alpha Recording')).toBeVisible();
    await expect(page.getByText('Beta Session')).not.toBeVisible();
  });

  test('opens upload modal when clicking New Transcription button', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForSelector('text=My Interview', { timeout: 8000 });

    // Dashboard has a "New transcription" or similar button
    const uploadBtn = page.getByRole('button').filter({ hasText: /new transcription|upload/i }).first();
    await expect(uploadBtn).toBeVisible();
    await uploadBtn.click();

    // Upload modal appears with drag-and-drop area
    await expect(page.getByText(/drag|drop|upload/i).first()).toBeVisible({ timeout: 3000 });
  });

  test('navigates to editor when "Open" button is clicked', async ({ page }) => {
    await mockEditorRoutes(page);

    await page.goto('/dashboard');
    await page.waitForSelector('text=My Interview', { timeout: 8000 });

    // TaskCard renders <Button>Open</Button> for COMPLETED tasks
    await page.getByRole('button', { name: 'Open' }).first().click();

    await expect(page).toHaveURL(new RegExp(`editor/${MOCK_TASK.id}`), { timeout: 5000 });
  });
});
