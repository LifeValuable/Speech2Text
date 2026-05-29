import { test, expect } from '@playwright/test';
import { injectAuth, injectAuthAndDraft, mockEditorRoutes, MOCK_TASK } from './helpers.js';

const EDITOR_URL = `/editor/${MOCK_TASK.id}`;

test.describe('Transcript Editor — basic render', () => {
  test.beforeEach(async ({ page }) => {
    // Inject auth + localStorage draft (gives editor "Alice"/"Bob" speaker names)
    await injectAuthAndDraft(page);
    await mockEditorRoutes(page);
  });

  test('renders words from transcript', async ({ page }) => {
    await page.goto(EDITOR_URL);
    await expect(page.getByText('Hello')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('world')).toBeVisible();
    await expect(page.getByText('Great')).toBeVisible();
  });

  test('renders speaker names from transcript', async ({ page }) => {
    await page.goto(EDITOR_URL);
    // Draft has Alice/Bob → shows in sidebar and paragraph headers
    await expect(page.getByText('Alice').first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Bob').first()).toBeVisible();
  });

  test('audio player is rendered', async ({ page }) => {
    await page.goto(EDITOR_URL);
    await expect(page.getByRole('button', { name: /воспроизвести|пауза/i })).toBeVisible({ timeout: 10000 });
  });

  test('undo button is disabled before any edits', async ({ page }) => {
    await page.goto(EDITOR_URL);
    await page.waitForSelector('text=Hello', { timeout: 10000 });
    const undoBtn = page.getByRole('button', { name: /отменить/i });
    await expect(undoBtn).toBeDisabled();
  });

  test('speakers sidebar shows Alice and Bob', async ({ page }) => {
    await page.goto(EDITOR_URL);
    await page.waitForSelector('text=Alice', { timeout: 10000 });
    // Sidebar renders inputs for renaming each speaker
    await expect(page.locator('input[value="Alice"]')).toBeVisible();
    await expect(page.locator('input[value="Bob"]')).toBeVisible();
  });
});

test.describe('Transcript Editor — word editing', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthAndDraft(page);
    await mockEditorRoutes(page);
  });

  test('editing a word enables undo button', async ({ page }) => {
    await page.goto(EDITOR_URL);
    await page.waitForSelector('text=Hello', { timeout: 10000 });

    await page.getByText('Hello').first().dblclick();

    // Wait for an edit input to appear with "Hello" as its value
    const editInput = page.locator('input[type="text"]').filter({ hasValue: /Hello/i }).first();
    await expect(editInput).toBeVisible({ timeout: 3000 });
    await editInput.fill('Hi');
    await editInput.press('Enter');

    await expect(page.getByRole('button', { name: /отменить/i })).toBeEnabled({ timeout: 5000 });
  });

  test('edited word text appears in transcript', async ({ page }) => {
    await page.goto(EDITOR_URL);
    await page.waitForSelector('text=Hello', { timeout: 10000 });

    await page.getByText('Hello').first().dblclick();
    const editInput = page.locator('input[type="text"]').filter({ hasValue: /Hello/i }).first();
    await expect(editInput).toBeVisible({ timeout: 3000 });
    await editInput.fill('Changed');
    await editInput.press('Enter');

    await expect(page.getByText('Changed')).toBeVisible({ timeout: 3000 });
  });

  test('undo restores previous word text', async ({ page }) => {
    await page.goto(EDITOR_URL);
    await page.waitForSelector('text=Hello', { timeout: 10000 });

    await page.getByText('Hello').first().dblclick();
    const editInput = page.locator('input[type="text"]').filter({ hasValue: /Hello/i }).first();
    await expect(editInput).toBeVisible({ timeout: 3000 });
    await editInput.fill('Changed');
    await editInput.press('Enter');

    await expect(page.getByText('Changed')).toBeVisible({ timeout: 3000 });
    await page.keyboard.press('Control+z');
    await expect(page.getByText('Hello')).toBeVisible({ timeout: 3000 });
  });
});

test.describe('Transcript Editor — search', () => {
  test.beforeEach(async ({ page }) => {
    await injectAuthAndDraft(page);
    await mockEditorRoutes(page);
  });

  test('search panel opens with Ctrl+F', async ({ page }) => {
    await page.goto(EDITOR_URL);
    await page.waitForSelector('text=Hello', { timeout: 10000 });
    await page.keyboard.press('Control+f');
    await expect(page.getByPlaceholder(/поиск/i).first()).toBeVisible({ timeout: 3000 });
  });

  test('search finds matching word and shows count', async ({ page }) => {
    await page.goto(EDITOR_URL);
    await page.waitForSelector('text=Hello', { timeout: 10000 });
    await page.keyboard.press('Control+f');
    const searchInput = page.getByPlaceholder(/поиск/i).first();
    await searchInput.fill('world');
    // Expect a match count like "1 / 1"
    await expect(page.getByText(/1\s*[\/]\s*1|1 match/i)).toBeVisible({ timeout: 3000 });
  });
});
