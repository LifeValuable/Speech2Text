import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import useWordOperations from '../hooks/useWordOperations';

const makeParagraphs = () => [
  {
    speaker: 'SPEAKER_0',
    start: 0,
    end: 4,
    words: [
      { word: 'hello', start: 0, end: 1, confidence: 0.9 },
      { word: 'world', start: 1, end: 2, confidence: 0.8 },
      { word: 'foo',   start: 2, end: 3, confidence: 0.7 },
      { word: 'bar',   start: 3, end: 4, confidence: 0.6 },
    ],
  },
  {
    speaker: 'SPEAKER_1',
    start: 4,
    end: 6,
    words: [
      { word: 'bye', start: 4, end: 5, confidence: 0.95 },
      { word: 'now', start: 5, end: 6, confidence: 0.85 },
    ],
  },
];

const makeNames = () => ({ SPEAKER_0: 'Alice', SPEAKER_1: 'Bob' });

describe('useWordOperations', () => {
  let paragraphs;
  let speakerNames;
  let pushState;
  let saveDraft;
  let playerRef;

  beforeEach(() => {
    paragraphs = makeParagraphs();
    speakerNames = makeNames();
    pushState = vi.fn();
    saveDraft = vi.fn();
    playerRef = { current: { seek: vi.fn() } };
  });

  const setup = () =>
    renderHook(() =>
      useWordOperations(paragraphs, speakerNames, pushState, saveDraft, playerRef)
    );

  // ── handleWordEdit ──────────────────────────────────────────────────────────

  describe('handleWordEdit', () => {
    it('updates the word text and calls pushState + saveDraft', () => {
      const { result } = setup();

      act(() => result.current.handleWordEditFinish(0, 0, 'Hello'));

      expect(pushState).toHaveBeenCalledOnce();
      const [state, label] = pushState.mock.calls[0];
      expect(state.paragraphs[0].words[0].word).toBe('Hello');
      expect(label).toBe('Редактирование слова');
      expect(saveDraft).toHaveBeenCalledOnce();
    });

    it('does not push state when new text is empty/whitespace', () => {
      const { result } = setup();
      act(() => result.current.handleWordEditFinish(0, 0, '   '));
      expect(pushState).not.toHaveBeenCalled();
    });

    it('does not mutate the original paragraphs array', () => {
      const originalWord = paragraphs[0].words[0].word;
      const { result } = setup();
      act(() => result.current.handleWordEditFinish(0, 0, 'Changed'));
      expect(paragraphs[0].words[0].word).toBe(originalWord);
    });
  });

  // ── handleWordDelete ────────────────────────────────────────────────────────

  describe('handleWordDelete', () => {
    it('removes the word from the paragraph', () => {
      const { result } = setup();
      act(() => result.current.handleWordDelete(0, 1)); // remove 'world'

      expect(pushState).toHaveBeenCalledOnce();
      const [state] = pushState.mock.calls[0];
      expect(state.paragraphs[0].words).toHaveLength(3);
      expect(state.paragraphs[0].words.map(w => w.word)).not.toContain('world');
    });

    it('does not remove the last word in a paragraph', () => {
      const single = [{ ...paragraphs[1], words: [paragraphs[1].words[0]] }];
      const { result } = renderHook(() =>
        useWordOperations(single, speakerNames, pushState, saveDraft, playerRef)
      );
      act(() => result.current.handleWordDelete(0, 0));
      expect(pushState).not.toHaveBeenCalled();
    });
  });

  // ── handleWordEditStart / setEditingWord ────────────────────────────────────

  describe('handleWordEditStart', () => {
    it('sets editingWord to the given pi/wi', () => {
      const { result } = setup();
      act(() => result.current.handleWordEditStart(0, 2));
      expect(result.current.editingWord).toEqual({ pi: 0, wi: 2 });
    });

    it('handleWordEditFinish clears editingWord', () => {
      const { result } = setup();
      act(() => result.current.handleWordEditStart(0, 0));
      act(() => result.current.handleWordEditFinish(0, 0, 'Hi'));
      expect(result.current.editingWord).toBeNull();
    });
  });

  // ── handleWordPopupMergePrev ────────────────────────────────────────────────

  describe('handleWordPopupMergePrev', () => {
    it('merges current word with previous, combining text', () => {
      const { result } = setup();
      // Open popup on word index 1 ('world')
      act(() => result.current.setWordPopup({ pi: 0, wi: 1, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupMergePrev());

      expect(pushState).toHaveBeenCalledOnce();
      const [state] = pushState.mock.calls[0];
      // 'hello world' merged, paragraph now has 3 words
      expect(state.paragraphs[0].words).toHaveLength(3);
      expect(state.paragraphs[0].words[0].word).toBe('hello world');
      expect(state.paragraphs[0].words[0].start).toBe(0);
      expect(state.paragraphs[0].words[0].end).toBe(2);
    });

    it('does nothing when word is at index 0', () => {
      const { result } = setup();
      act(() => result.current.setWordPopup({ pi: 0, wi: 0, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupMergePrev());
      expect(pushState).not.toHaveBeenCalled();
    });
  });

  // ── handleWordPopupMergeNext ────────────────────────────────────────────────

  describe('handleWordPopupMergeNext', () => {
    it('merges current word with next, combining text', () => {
      const { result } = setup();
      act(() => result.current.setWordPopup({ pi: 0, wi: 0, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupMergeNext());

      const [state] = pushState.mock.calls[0];
      expect(state.paragraphs[0].words).toHaveLength(3);
      expect(state.paragraphs[0].words[0].word).toBe('hello world');
      expect(state.paragraphs[0].words[0].end).toBe(2);
    });

    it('does nothing when word is the last in paragraph', () => {
      const { result } = setup();
      act(() => result.current.setWordPopup({ pi: 0, wi: 3, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupMergeNext());
      expect(pushState).not.toHaveBeenCalled();
    });
  });

  // ── handleWordPopupSplit ────────────────────────────────────────────────────

  describe('handleWordPopupSplit', () => {
    it('splits a space-separated word into two words', () => {
      // Use a word with a space to guarantee a clean split
      const pars = [{ ...paragraphs[0], words: [{ word: 'hello world', start: 0, end: 2, confidence: 0.9 }] }];
      const { result } = renderHook(() =>
        useWordOperations(pars, speakerNames, pushState, saveDraft, playerRef)
      );
      act(() => result.current.setWordPopup({ pi: 0, wi: 0, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupSplit());

      const [state] = pushState.mock.calls[0];
      expect(state.paragraphs[0].words).toHaveLength(2);
      expect(state.paragraphs[0].words[0].word).toBe('hello');
      expect(state.paragraphs[0].words[1].word).toBe('world');
    });

    it('closes the popup after split', () => {
      const pars = [{ ...paragraphs[0], words: [{ word: 'ab cd', start: 0, end: 2, confidence: 0.9 }] }];
      const { result } = renderHook(() =>
        useWordOperations(pars, speakerNames, pushState, saveDraft, playerRef)
      );
      act(() => result.current.setWordPopup({ pi: 0, wi: 0, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupSplit());
      expect(result.current.wordPopup).toBeNull();
    });
  });

  // ── handleWordPopupDelete ───────────────────────────────────────────────────

  describe('handleWordPopupDelete', () => {
    it('removes the word at popup position', () => {
      const { result } = setup();
      act(() => result.current.setWordPopup({ pi: 0, wi: 1, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupDelete());

      const [state] = pushState.mock.calls[0];
      expect(state.paragraphs[0].words).toHaveLength(3);
      expect(state.paragraphs[0].words.map(w => w.word)).not.toContain('world');
    });

    it('does not remove the last remaining word', () => {
      const single = [{ speaker: 'A', start: 0, end: 1, words: [{ word: 'only', start: 0, end: 1 }] }];
      const { result } = renderHook(() =>
        useWordOperations(single, speakerNames, pushState, saveDraft, playerRef)
      );
      act(() => result.current.setWordPopup({ pi: 0, wi: 0, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupDelete());
      expect(pushState).not.toHaveBeenCalled();
    });
  });

  // ── handleWordPopupInsertAfter ──────────────────────────────────────────────

  describe('handleWordPopupInsertAfter', () => {
    it('inserts a new placeholder word after the current word', () => {
      const { result } = setup();
      act(() => result.current.setWordPopup({ pi: 0, wi: 0, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupInsertAfter());

      const [state] = pushState.mock.calls[0];
      expect(state.paragraphs[0].words).toHaveLength(5);
      expect(state.paragraphs[0].words[1].word).toBe('[new]');
      expect(state.paragraphs[0].words[1].start).toBe(1); // cur.end
    });

    it('advances the popup wi to the newly inserted word', () => {
      const { result } = setup();
      act(() => result.current.setWordPopup({ pi: 0, wi: 0, position: { x: 0, y: 0 } }));
      act(() => result.current.handleWordPopupInsertAfter());
      expect(result.current.wordPopup.wi).toBe(1);
    });
  });

  // ── handleSplitParagraph ────────────────────────────────────────────────────

  describe('handleSplitParagraph', () => {
    it('splits a paragraph into two at the given word index', () => {
      const { result } = setup();
      act(() => result.current.handleSplitParagraph(0, 2)); // split before 'foo'

      const [state] = pushState.mock.calls[0];
      expect(state.paragraphs).toHaveLength(3); // was 2, now 3
      expect(state.paragraphs[0].words.map(w => w.word)).toEqual(['hello', 'world']);
      expect(state.paragraphs[1].words.map(w => w.word)).toEqual(['foo', 'bar']);
    });

    it('does nothing when wi is 0 (cannot split at beginning)', () => {
      const { result } = setup();
      act(() => result.current.handleSplitParagraph(0, 0));
      expect(pushState).not.toHaveBeenCalled();
    });

    it('preserves the speaker on both resulting paragraphs', () => {
      const { result } = setup();
      act(() => result.current.handleSplitParagraph(0, 2));

      const [state] = pushState.mock.calls[0];
      expect(state.paragraphs[0].speaker).toBe('SPEAKER_0');
      expect(state.paragraphs[1].speaker).toBe('SPEAKER_0');
    });
  });
});
