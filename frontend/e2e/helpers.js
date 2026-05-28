/** Shared mock data and helpers for E2E tests */

export const MOCK_TOKENS = {
  accessToken: 'mock-access-token',
  refreshToken: 'mock-refresh-token',
};

export const MOCK_PROFILE = {
  id: 1,
  email: 'test@example.com',
  username: 'testuser',
  isAdmin: false,
  emailVerified: true,
  subscription: { plan: 'FREE', minutesUsed: 5, minutesLimit: 30 },
};

export const MOCK_TASK = {
  id: 'task-123',
  originalFilename: 'interview.mp3',
  displayName: 'My Interview',
  status: 'COMPLETED',
  createdAt: '2026-05-01T10:00:00Z',
  durationSeconds: 120,
};

export const MOCK_TRANSCRIPT = {
  taskId: 'task-123',
  // speakers array is required by useDraft/useTranscriptEditor for color map and initialSpeakers
  speakers: ['SPEAKER_0', 'SPEAKER_1'],
  paragraphs: [
    {
      speaker: 'SPEAKER_0',
      start: 0,
      end: 5,
      words: [
        { word: 'Hello', start: 0, end: 1, confidence: 0.95 },
        { word: 'world', start: 1, end: 2, confidence: 0.87 },
        { word: 'this', start: 2, end: 3, confidence: 0.92 },
        { word: 'is', start: 3, end: 4, confidence: 0.98 },
        { word: 'a', start: 4, end: 4.5, confidence: 0.99 },
        { word: 'test', start: 4.5, end: 5, confidence: 0.91 },
      ],
    },
    {
      speaker: 'SPEAKER_1',
      start: 5,
      end: 9,
      words: [
        { word: 'Great', start: 5, end: 6, confidence: 0.88 },
        { word: 'interview', start: 6, end: 7.5, confidence: 0.76 },
        { word: 'thanks', start: 7.5, end: 9, confidence: 0.93 },
      ],
    },
  ],
  // speakerNames is not consumed by useDraft (it uses the `speakers` array).
  // To show "Alice"/"Bob" we inject a localStorage draft in editor tests.
  speakerNames: { SPEAKER_0: 'Alice', SPEAKER_1: 'Bob' },
  history: null,
};

/** Draft injected into localStorage so editor shows custom speaker names */
const EDITOR_DRAFT = {
  paragraphs: MOCK_TRANSCRIPT.paragraphs,
  speakerNames: { SPEAKER_0: 'Alice', SPEAKER_1: 'Bob' },
  savedAt: Date.now(),
};

/**
 * Inject mock auth tokens into localStorage before page load.
 * Call before page.goto().
 */
export async function injectAuth(page) {
  await page.addInitScript((tokens) => {
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
  }, MOCK_TOKENS);
}

/**
 * Inject auth tokens + an editor draft so the editor shows speaker names.
 */
export async function injectAuthAndDraft(page) {
  await page.addInitScript(({ tokens, taskId, draft }) => {
    localStorage.setItem('accessToken', tokens.accessToken);
    localStorage.setItem('refreshToken', tokens.refreshToken);
    localStorage.setItem(`draft_${taskId}`, JSON.stringify(draft));
  }, { tokens: MOCK_TOKENS, taskId: MOCK_TASK.id, draft: EDITOR_DRAFT });
}

export async function mockProfileRoute(page) {
  await page.route('**/api/user/profile', (route) =>
    route.fulfill({ json: MOCK_PROFILE })
  );
}

export async function mockRefreshRoute(page) {
  await page.route('**/api/auth/refresh', (route) =>
    route.fulfill({ json: MOCK_TOKENS })
  );
}

/**
 * Mock all routes needed for the Dashboard page.
 */
export async function mockDashboardRoutes(page, tasks = [MOCK_TASK]) {
  await mockProfileRoute(page);
  await mockRefreshRoute(page);
  await page.route('**/api/user/transcriptions**', (route) =>
    route.fulfill({
      json: { content: tasks, totalPages: 1, totalElements: tasks.length },
    })
  );
}

/**
 * Mock all routes needed for the Editor page.
 * Note: transcript GET and PUT share the same URL; we differentiate by method.
 */
export async function mockEditorRoutes(page) {
  await mockProfileRoute(page);
  await mockRefreshRoute(page);

  // Task status: GET /api/tasks/:id
  await page.route(`**/api/tasks/${MOCK_TASK.id}`, (route) =>
    route.fulfill({ json: { status: 'COMPLETED', taskId: MOCK_TASK.id } })
  );

  // Transcript: GET returns data, PUT returns ok
  await page.route(`**/api/tasks/${MOCK_TASK.id}/transcript`, (route) => {
    if (route.request().method() === 'GET') {
      route.fulfill({ json: MOCK_TRANSCRIPT });
    } else {
      route.fulfill({ json: { ok: true } });
    }
  });

  // Audio (return minimal buffer so blob URL creation works)
  await page.route(`**/api/tasks/${MOCK_TASK.id}/audio`, (route) =>
    route.fulfill({
      status: 200,
      body: Buffer.alloc(44, 0),
      headers: { 'content-type': 'audio/mpeg' },
    })
  );

  // History: useDraft expects { history: [] }
  await page.route(`**/api/tasks/${MOCK_TASK.id}/history`, (route) =>
    route.fulfill({ json: { history: [] } })
  );
}
